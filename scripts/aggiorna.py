#!/usr/bin/env python3
"""Scarica i sondaggi nazionali di doppiacifra.it (Lorenzo Ruffino, licenza CC BY-NC 4.0) e li scrive in dati/.

sondaggi.csv   sondaggi dal 1 gennaio 2025: servono alla media di oggi
storico.csv    sondaggi degli ultimi 320 giorni prima di ogni elezione nazionale dal 2001: servono a misurare quanto sbagliano
elezioni.json  risultati ufficiali di quelle elezioni, con gli stessi nomi di lista dei sondaggi
fonte.json     quando e' stata letta la fonte e la loro media, per confronto

Se la fonte non risponde, cambia forma o perde sondaggi, si ferma e i file di prima restano come sono."""
import argparse,csv,datetime as dt,json,sys,urllib.request
from pathlib import Path
Q=Path(__file__).resolve().parent.parent;D=Q/'dati';BASE='https://doppiacifra.it/dati/';DAL='2025-01-01';PRIMA=320
for x in(sys.stdout,sys.stderr):x.reconfigure(encoding='utf-8')
CAMPI='codice istituto istituto_id committente inizio fine pubblicazione campione metodo valori'.split()

def leggi(nome,cartella=None):
    if cartella:return json.loads((Path(cartella)/nome).read_text(encoding='utf-8'))
    q=urllib.request.Request(BASE+nome,headers={'User-Agent':'Mozilla/5.0 (modello elettorale)','Accept':'application/json'})
    with urllib.request.urlopen(q,timeout=60) as r:return json.loads(r.read().decode('utf-8'))
def righe(d):
    ix={c:i for i,c in enumerate(d['colonne'])};out=[]
    for r in d['righe']:
        v={k:float(x) for k,x in d['valori'].get(r[0],{}).items() if x is not None};g=lambda c:r[ix[c]]
        try:i,f,p=(dt.date.fromisoformat(g(c)) for c in('data_inizio','data_fine','data_pubblicazione'))
        except(TypeError,ValueError):continue
        if not v or not i<=f or not 85<=sum(v.values())<=101.5 or not g('campione') or g('committente_partigiano'):continue
        if p<f:p=f                                                              # pubblicato prima di finire: data sbagliata alla fonte
        out.append(dict(codice=g('codice'),istituto=g('istituto'),istituto_id=g('istituto_id'),committente=g('committente') or '',inizio=str(i),fine=str(f),pubblicazione=str(p),campione=int(g('campione')),metodo=g('metodo') or '',valori=' '.join(f'{k}:{x:g}' for k,x in sorted(v.items(),key=lambda z:-z[1]))))
    return sorted(out,key=lambda r:(r['fine'],r['pubblicazione'],r['codice']))
def scrivi(f,R):
    with (D/f).open('w',newline='',encoding='utf-8') as o:w=csv.DictWriter(o,CAMPI,lineterminator='\n');w.writeheader();w.writerows(R)
def quante(f):
    return sum(1 for _ in csv.DictReader((D/f).open(encoding='utf-8'))) if (D/f).exists() else 0
def main():
    a=argparse.ArgumentParser();a.add_argument('--cartella',help='legge i JSON gia scaricati da qui, senza rete');a=a.parse_args()
    s,e,m=(leggi(n,a.cartella) for n in('sondaggi-nazionali.json','elezioni.json','media-oggi.json'))
    E=[dict(tipo=x['tipo'],data=x['data'],liste=[dict(id=r['id'],nome=r['lista'],risultato=r['risultato']) for r in x['risultati']]) for x in e]
    R=righe(s);ora=[r for r in R if r['fine']>=DAL];voti=[dt.date.fromisoformat(x['data']) for x in E]
    sto=[r for r in R if any(0<=(v-dt.date.fromisoformat(r['fine'])).days<=PRIMA for v in voti)]
    grandi={'fdi','pd','m5s','fi','lega','avs'}
    for r in ora[-20:]:
        if not grandi<={x.split(':')[0] for x in r['valori'].split()}:raise SystemExit(f"Sondaggio {r['codice']} senza uno dei partiti grandi: la fonte ha cambiato nomi? Non scrivo niente.")
    for f,n in(('sondaggi.csv',ora),('storico.csv',sto)):
        if len(n)<quante(f)*.97 or not n:raise SystemExit(f'{f}: {len(n)} sondaggi, prima erano {quante(f)}. Non scrivo niente.')
    prima=quante('sondaggi.csv');scrivi('sondaggi.csv',ora);scrivi('storico.csv',sto)
    (D/'elezioni.json').write_text(json.dumps(E,ensure_ascii=False,indent=0),encoding='utf-8')
    (D/'fonte.json').write_text(json.dumps(dict(letta=dt.datetime.now(dt.timezone.utc).isoformat(timespec='minutes'),aggiornata_al=m['aggiornata_al'],coalizioni={c['id']:c['media'] for c in m['coalizioni'] if c['media']},partiti={p['id']:p['media'] for p in m.get('partiti',[]) if p.get('media')}),ensure_ascii=False,indent=1),encoding='utf-8')
    print(f'sondaggi dal {DAL}: {len(ora)} ({len(ora)-prima:+d}), ultimo {ora[-1]["istituto"]} {ora[-1]["fine"]}; storici {len(sto)}; scartati {len(s["righe"])-len(R)} su {len(s["righe"])}')
if __name__=='__main__':main()
