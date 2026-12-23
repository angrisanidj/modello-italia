#!/usr/bin/env python3
"""Segnali di svolta: che cosa e' cambiato davvero nei sondaggi in 30 giorni, con cio' che si sapeva allora e non con la media ricalcolata dopo. Solo nel pannello riservato.

  partito   una lista si e' mossa di almeno 1,5 punti (0,8 o un quinto del suo peso, se e' piccola)
  distacco  la distanza tra centrodestra e centrosinistra (con il M5S) e' cambiata di almeno 3 punti
  sorpasso  l'area che era dietro ora e' avanti di almeno un punto
  premio    un'area ha passato la soglia del premio, in su o in giu', di almeno mezzo punto
  soglia    una lista ha passato lo sbarramento del 3%, in su o in giu', di almeno 0,3 punti
I limiti sono stati scritti il 23 dicembre 2026, prima di vedere la prova. Un segnale dice dove guardare e non cambia la previsione.
  segnali.py    ripete la prova sulle undici elezioni dal 2001 (dati/errori_storici.csv) e scrive dati/segnali.json"""
import collections as C,csv,json,sys
import media as M,simula as S
GIORNI=30;DISTACCO,AVANTI,OLTRE,SOPRA=3.,1.,.5,.3;SBARRAMENTO=3.;PREMIO=42.
def mossa(m):return min(1.5,max(.8,.2*m))
def aree(m,area):
    o=dict(cdx=0.,csx=0.)
    for l,v in m.items():
        if area(l) in o:o[area(l)]+=v
    return o
def trova(ora,prima,area):
    """[dict(tipo, chi, prima, ora)]: ora e prima sono {lista: media dei sondaggi}"""
    out=[];c=[l for l in ora if l in prima]
    for l in c:
        a,b=prima[l],ora[l]
        if abs(b-a)>=mossa(a):out.append(dict(tipo='partito',chi=l,prima=a,ora=b))
        if (a<SBARRAMENTO and b>=SBARRAMENTO+SOPRA) or (a>=SBARRAMENTO and b<=SBARRAMENTO-SOPRA):out.append(dict(tipo='soglia',chi=l,prima=a,ora=b))
    A,B=(aree({l:m[l] for l in c},area) for m in(prima,ora));a,b=A['csx']-A['cdx'],B['csx']-B['cdx']
    if a*b<0 and abs(b)>=AVANTI:out.append(dict(tipo='sorpasso',chi='csx' if b>0 else 'cdx',prima=a,ora=b))
    elif abs(b-a)>=DISTACCO:out.append(dict(tipo='distacco',chi='csx' if b>a else 'cdx',prima=a,ora=b))
    for k in A:
        if (A[k]<PREMIO and B[k]>=PREMIO+OLTRE) or (A[k]>=PREMIO and B[k]<=PREMIO-OLTRE):out.append(dict(tipo='premio',chi=k,prima=A[k],ora=B[k]))
    return out
def area(l):return M.area(l,S.AREA.get(l))
def nota(o):
    """{lista: media} come si calcolava il giorno o, con i soli sondaggi pubblicati fino ad allora"""
    P=[p for p in M.carica(M.D/'sondaggi.csv') if p['pub']<=o];out={}
    for l in M.PARTITI:
        O=[(p,p['y'][l]) for p in P if l in p['y']]
        if len(O)>=8 and max(p['al'] for p,_ in O)>=o-45:out[l]=float(M.curva(O).media(o)[0][0])
    return out
def passo(x):k,o=x;return nota(o) if k=='nota' else trova(nota(o),nota(o-GIORNI),area)
def confermato(s,vero):
    """al voto il cambiamento c'era ancora? Movimenti: almeno meta' e' rimasta. Sorpassi e soglie: stesso lato"""
    if s['tipo'] in('partito','distacco'):return (vero-s['prima'])*(1 if s['ora']>s['prima'] else -1)>=abs(s['ora']-s['prima'])/2
    lim=dict(sorpasso=0.,premio=PREMIO,soglia=SBARRAMENTO)[s['tipo']];return (vero-lim)*(s['ora']-lim)>0
def prova():
    X=C.defaultdict(dict);V=C.defaultdict(dict);AR={}
    for r in csv.DictReader((M.D/'errori_storici.csv').open(encoding='utf-8')):d=r['data'];X[d,int(r['giorni'])][r['lista']]=float(r['curva']);V[d][r['lista']]=float(r['risultato']);AR[d,r['lista']]=M.area(r['lista'],r['blocco'])
    out=[]
    for d in sorted(V):
        ar=lambda l:AR.get((d,l))
        for g in(150,120,90,60,30):
            if (d,g) not in X or (d,g+GIORNI) not in X:continue
            c=[l for l in X[d,g] if l in X[d,g+GIORNI]];v=aree({l:V[d][l] for l in c},ar)
            for s in trova(X[d,g],X[d,g+GIORNI],ar):
                vero=V[d][s['chi']] if s['tipo'] in('partito','soglia') else v[s['chi']] if s['tipo']=='premio' else v['csx']-v['cdx'];out.append(dict(s,data=d,giorni=g,vero=vero,ok=confermato(s,vero)))
    return out,sum((d,g+GIORNI) in X for d,g in X if g in(150,120,90,60,30))
if __name__=='__main__':
    sys.stdout.reconfigure(encoding='utf-8');R,n=prova()
    for r in R:print(r['data'],f"{r['giorni']:3} giorni  {r['tipo']:9}{r['chi']:26}{r['prima']:6.1f} -> {r['ora']:5.1f}  voto {r['vero']:5.1f}  {'confermato' if r['ok'] else 'rientrato'}")
    T={}
    for t in('partito','distacco','sorpasso','premio','soglia'):
        q=[r for r in R if r['tipo']==t];T[t]=dict(casi=len(q),confermati=sum(r['ok'] for r in q),episodi=len({(r['data'],r['chi']) for r in q}),elezioni=len({r['data'] for r in q}))
    print(n,'mesi controllati',json.dumps(T));(M.D/'segnali.json').write_bytes((json.dumps(dict(mesi=n,tipi=T),ensure_ascii=False,indent=1)+'\n').encode())
