#!/usr/bin/env python3
"""Aggiorna riservato/dati.json, il file cifrato del pannello riservato (riservato/index.html).

La chiave sta nella variabile MODELLO_CHIAVE (su GitHub un "secret", mai scritta nei file). Senza chiave non fa nulla. Il file contiene anche l'archivio
delle previsioni giorno per giorno: perdere la chiave significa perderlo. La previsione ufficiale e' gia' pubblica; qui ci sono i controlli e le varianti.
Non stampa risultati: i registri di GitHub Actions sono pubblici.
  pannello.py             aggiorna (la prima volta ricostruisce da luglio 2026: qualche minuto)
  pannello.py --cambia    nuova chiave: la vecchia in MODELLO_CHIAVE, la nuova in MODELLO_CHIAVE_NUOVA"""
import os
for x in('OPENBLAS_NUM_THREADS','MKL_NUM_THREADS','OMP_NUM_THREADS'):os.environ.setdefault(x,'1')
import base64,concurrent.futures as F,datetime as dt,gzip,json,sys
from cryptography.exceptions import InvalidTag
from cryptography.hazmat.primitives.ciphers.aead import AESGCM
from cryptography.hazmat.primitives.hashes import SHA256
from cryptography.hazmat.primitives.kdf.pbkdf2 import PBKDF2HMAC
import controllo as C,media as M
RIS=M.Q/'riservato'/'dati.json';GIRI=600000;MINIMA=16
b64=lambda b:base64.b64encode(b).decode()
def chiave(parola,sale,giri):return PBKDF2HMAC(SHA256(),32,sale,giri).derive(parola.encode('utf-8'))
def cifra(o,parola):
    sale,iv=os.urandom(16),os.urandom(12);x=gzip.compress(json.dumps(o,ensure_ascii=False,separators=(',',':')).encode('utf-8'),9)
    return dict(giri=GIRI,sale=b64(sale),iv=b64(iv),dati=b64(AESGCM(chiave(parola,sale,GIRI)).encrypt(iv,x,None)))
def decifra(j,parola):
    d=base64.b64decode;return json.loads(gzip.decompress(AESGCM(chiave(parola,d(j['sale']),j['giri'])).decrypt(d(j['iv']),d(j['dati']),None)))
def leggi(parola):
    try:return decifra(json.loads(RIS.read_text(encoding='utf-8')),parola)
    except InvalidTag:raise SystemExit("La chiave non apre l'archivio esistente: non lo sovrascrivo. Per cambiarla: python scripts/pannello.py --cambia")
def scrivi(o,parola):t=RIS.with_suffix('.tmp');t.write_text(json.dumps(cifra(o,parola))+'\n',encoding='utf-8',newline='\n');t.replace(RIS)   # mai un archivio scritto a meta'
def valida(p,quale='La chiave'):
    if len(p)<MINIMA:raise SystemExit(f"{quale} deve avere almeno {MINIMA} caratteri: il file cifrato e' pubblico e una chiave corta si indovina.")
def main():
    parola=os.environ.get('MODELLO_CHIAVE','').strip()
    if not parola:print('MODELLO_CHIAVE non impostata: pannello riservato non aggiornato');return
    valida(parola);oggi=dt.date.fromisoformat(json.loads((M.D/'previsione.json').read_text(encoding='utf-8'))['oggi']);A=leggi(parola)['archivio'] if RIS.exists() else dict(metodo=C.METODO,verifica=[],storia=C.ricostruisci(oggi))
    A=C.nuovo_metodo(A)
    with F.ProcessPoolExecutor(min(6,os.cpu_count() or 2)) as ex:A['verifica']=C.verifica(A['verifica'],oggi,ex,A.get('nato',''))
    A['storia']=C.completa([r for r in A['storia'] if r['data']!=str(oggi)])+[C.di_oggi(oggi)];g=C.giudizio(A['verifica']);av=C.avvisi(oggi,A['verifica'],A['storia'],g)
    with F.ProcessPoolExecutor(min(6,os.cpu_count() or 2)) as ex:A['svolte'],mese=C.svolte(A['storia'],A.get('svolte',{}),oggi,ex)
    scrivi(dict(data=str(oggi),ora=dt.datetime.now(dt.timezone.utc).isoformat(timespec='minutes'),metodi=C.METODI,varianti=C.VARIANTI,cambi=C.CAMBI,giudizio=g,avvisi=av,condizioni=C.condizioni(oggi,A['verifica'],A['storia'][-1]['var'],av),mese=mese,istituti=C.istituti(A['verifica'],oggi),archivio=A),parola)
    print(f"pannello riservato: {len(av)} avvisi, {len(A['verifica'])} sondaggi verificati, {len(A['storia'])} date, {RIS.stat().st_size//1024} KB")
def cambia():
    v,n=(os.environ.get(k,'').strip() for k in('MODELLO_CHIAVE','MODELLO_CHIAVE_NUOVA'));valida(n,'La nuova chiave');scrivi(leggi(v),n);print('chiave cambiata. Le versioni vecchie del file restano nella storia di git e si aprono ancora con la chiave vecchia.')
if __name__=='__main__':
    for x in(sys.stdout,sys.stderr):x.reconfigure(encoding='utf-8')
    cambia() if '--cambia' in sys.argv else main()
