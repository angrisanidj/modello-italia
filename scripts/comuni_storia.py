#!/usr/bin/env python3
"""La storia elettorale di ogni comune, per la scheda «Il tuo comune dal 1948» della pagina delle mappe: un file per provincia di oggi, cosi' il lettore scarica solo il suo.
Legge dati/storia/camera-AAAA.json (storia.py) e scrive dati/storia/comuni/<numero della provincia>.json:
  {liste: [[nome, colore], ...], comuni: {indice: [per ogni elezione: null se mancano i dati, oppure [elettori, votanti, comune con cui votava o -1, lista, millesimi, lista, millesimi, ...]]}}. Solo i primi tre: nessun voto valido
Le liste sotto il 3% sono lasciate fuori: la pagina le somma in «Altre liste». Si lancia a mano dopo storia.py."""
import json
from pathlib import Path
D=Path(__file__).resolve().parent.parent/'dati'/'storia';leggi=lambda n:json.loads((D/n).read_text(encoding='utf-8'))
def main():
    G=leggi('confini.json');anni=[x['data'][:4] for x in leggi('indice.json') if x['cam']=='camera'];n=len(G['comuni']);righe=[[] for _ in range(n)]
    for a in anni:
        E=leggi(f'camera-{a}.json');riga={c:r for r,c in enumerate(E['i'])};padre={int(k):v for d in(E.get('ded') or {},E.get('gen') or {}) for k,v in d.items()}
        for c in range(n):
            r,con=riga.get(c),-1
            if r is None:con=padre.get(c,-1);r=riga.get(con)
            f=E['l'][r] if r is not None else [];t=sum(f[1::2])
            if not t:righe[c].append([E['e'][r],E['v'][r],con,[]] if r is not None else None);continue
            v=sorted(((q,l) for l,q in zip(f[::2],f[1::2]) if l<len(E['liste']) and q/t>=.03),reverse=True);righe[c].append([E['e'][r],E['v'][r],con,[(E['liste'][l]['n'],E['liste'][l]['c'],round(1000*q/t)) for q,l in v]])
    U=D/'comuni';U.mkdir(exist_ok=True);tot=0
    for p in range(len(G['province'])):
        ix={};com={}
        for c in range(n):
            if G['comuni'][c][1]!=p:continue
            com[c]=[x and x[:3]+[y for a,b,q in x[3] for y in(ix.setdefault((a,b),len(ix)),q)] for x in righe[c]]
        s=json.dumps(dict(liste=[list(k) for k in ix],comuni=com),ensure_ascii=False,separators=(',',':'));(U/f'{p}.json').write_text(s,encoding='utf-8',newline='\n');tot+=len(s)
    print(len(G['province']),'province',tot//1024,'KB',sum(x is None for r in righe for x in r),'dati mancanti su',n*len(anni))
if __name__=='__main__':main()
