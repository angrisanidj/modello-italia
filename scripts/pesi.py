#!/usr/bin/env python3
"""Pesare i sondaggi per l'affidabilita' dell'istituto e per la distanza: dieci modi contro la regola di oggi. Elenco scritto il 23 dicembre 2026 prima di vedere i risultati.

L'affidabilita' segue la formula pubblicata da doppiacifra (doppiacifra.it/sondaggisti, CC BY-NC 4.0), rifatta per ogni voto con le sole elezioni precedenti.
Differenza dichiarata: qui contano solo politiche ed europee, loro usano anche regionali e referendum. 'oggidc' usa i pesi che pubblicano oggi, che conoscono gia'
i risultati: non si puo' adottare, serve a vedere quanto si guadagnerebbe al massimo. Serve cache/confronto.json. Scrive dati/pesi.json. A mano, mezzo minuto.
Esito: nessuno adottato. L'affidabilita' non sposta l'errore, il peso ai piu' recenti lo alza.
  pesi.py          prova tutto
  pesi.py --pesi   mostra soltanto i pesi degli istituti per l'ultima elezione"""
import os
for x in('OPENBLAS_NUM_THREADS','OMP_NUM_THREADS'):os.environ[x]='1'
import sys,json,time,datetime as dt,collections as C,concurrent.futures as F,urllib.request as U
import numpy as np,media as M,taratura as T,confronto as K,metodi as X
OGGI='oggi'
# nome: (pesi degli istituti, meta' che oggi e' la media degli ultimi cinque: None = ultimi cinque, numero = dimezzamento in giorni, 'dist' = 7 giorni vicino al voto, 30 a un anno)
METODI={OGGI:(None,None,'La regola usata fino al 24 dicembre 2026'),
    'dc':('dc',None,'Pesi di affidabilità con la formula di doppiacifra'),
    'dcforte':('forte',None,'Gli stessi pesi, molto più marcati'),
    'rec7':(None,7,'I sondaggi più recenti contano di più: il peso si dimezza in 7 giorni'),
    'rec14':(None,14,'Lo stesso, dimezzando in 14 giorni'),
    'rec30':(None,30,'Lo stesso, dimezzando in 30 giorni'),
    'recdist':(None,'dist','Vicino al voto contano gli ultimi giorni, lontano gli ultimi mesi'),
    'rec14dc':('dc',14,'Affidabilità di doppiacifra e peso ai più recenti, insieme'),
    'recdistdc':('dc','dist','Affidabilità e distanza dal voto, insieme'),
    'recdistforte':('forte','dist','Lo stesso, con pesi molto più marcati'),
    'oggidc':('oggidc',None,'I pesi pubblicati oggi, che conoscono già i risultati (non adottabile)')}
def elezioni():return {e['data']:{r['id']:r['risultato'] for r in e['liste']} for e in json.loads((M.D/'elezioni.json').read_text(encoding='utf-8'))}
giorno=lambda d:dt.date.fromisoformat(d).toordinal()
def prove(P):
    """{elezione: {istituto: (scarto dalla media degli altri, errore medio di tutti)}}: scarto quadratico medio sui partiti sopra l'1%, peso pieno fino a 16 giorni dal voto, un quarto a 30"""
    out={}
    for e,ris in elezioni().items():
        if e not in T.liste():continue
        v=giorno(e);per=C.defaultdict(list)
        for p in P:
            g=v-p['al']
            if not 0<g<=45:continue
            z=[q-ris[l] for l,(b,r) in T.liste()[e]['liste'].items() if ris.get(l,0)>=1 for q in [T.valore(p['y'],r)] if q]
            if len(z)>=4:per[p['ist']].append((.5**(max(0,g-16)/7),float(np.mean(np.square(z)))**.5))
        r={i:sum(w*x for w,x in q)/sum(w for w,_ in q) for i,q in per.items()}
        if len(r)>=3:m=float(np.mean(list(r.values())));out[e]={i:(max(-1.5,min(1.5,x-m)),m) for i,x in r.items()}
    return out
def pesi(PR,e,forte=False):
    """i pesi noti prima del voto e. forte: meno prudenza e differenze al quadrato"""
    E=[x for x in PR if x<e]
    if not E:return {}
    u=giorno(max(E));d=C.defaultdict(list);den=sum(.5**((u-giorno(x))/365.25/3.5) for x in E);med=sum(.5**((u-giorno(x))/365.25/3.5)*next(iter(PR[x].values()))[1] for x in E)/den
    for x in E:
        w=.5**((u-giorno(x))/365.25/3.5)*(1. if T.liste()[x]['tipo']=='politiche' else .6)
        for i,(s,_) in PR[x].items():d[i].append((w,s))
    o={}
    for i,q in d.items():n=sum(w for w,_ in q);s=sum(w*y for w,y in q)/n*n/(n+(1 if forte else 4));o[i]=min(2,max(.3,(med/max(.2,med+s))**(4 if forte else 2)))
    return o
class Pesata(M.Curva):
    """la curva di media.py: il rumore di ogni sondaggio si divide per il peso dell'istituto"""
    def __init__(s,O,W):
        s.w=np.array([W.get(p['ist'],1.) for p,_ in O]);super().__init__([p['t'] for p,_ in O],[v for _,v in O],[p['ist'] for p,_ in O],[p['n'] for p,_ in O],[p['passo'] for p,_ in O])
    def K(s,rw,ist,ext):return s.liv(s.t,s.t,rw)+(ist*s.k)**2*s.u+np.diag((s.V+(ext*s.k)**2)/s.w)
    def stima(s):
        best=None;q=slice(-s.ULTIMI,None);A=s.liv(s.t[q],s.t[q],1.)-900;Z=s.u[q,q];r=s.y[q]-s.m;V=s.V[q];w=s.w[q];I=np.arange(len(r))
        for p in M.itertools.product(s.RW,s.IST,s.EXT):
            Kk=900+p[0]**2*A+(p[1]*s.k)**2*Z;Kk[I,I]+=(V+(p[2]*s.k)**2)/w;L=np.linalg.cholesky(Kk);z=np.linalg.solve(L,r);g=-.5*z@z-np.log(np.diag(L)).sum()-.5*sum((np.log(v/v0)/s.LIBERTA)**2 for v,v0 in zip(p,s.TIPICI))
            if best is None or g>best[0]:best=(g,p)
        return best[1]
def medie(O,t,g,W):
    """la seconda meta' della stima, per ogni modo di pesare"""
    o={};u=sorted(O,key=lambda z:z[0]['al'])[-5:];w=np.array([W.get(p['ist'],1.) for p,_ in u]);o['None']=float((w*np.array([v for _,v in u])).sum()/w.sum())
    for h in(14,'dist',7,30):
        k=7+23*g/360 if h=='dist' else h;w=np.array([.5**((t-p['t'])/k)*p['n']**.5*W.get(p['ist'],1.) for p,_ in O]);o[str(h)]=float((w*np.array([v for _,v in O])).sum()/w.sum())
    return o
def una(x):
    data,g,l,regola,P,WW=x;t=giorno(data)-g;O=[(p,q) for p in P if t-T.FINESTRA<=p['al'] and p['pub']<=t for q in [T.valore(p['y'],regola)] if q];o={'':dict(m=medie(O,t,g,{}))}
    for k,W in WW.items():
        c=Pesata(O,W).media(np.arange(t-120,t+1))[0];eta=t-min(p['t'] for p,_ in O);o[k]=dict(gp=float(c[-1]),sp=float(c[-1]-c[-1-int(min(90,eta))]) if eta>=30 else 0.,m=medie(O,t,g,W))
    return o
def base(r,k):
    w,h,_=METODI[k];s=r['stime'];n=r['nuove'][w or ''];gp,sp=(n['gp'],n['sp']) if w else (s['gp'],r['spinta']['90'])
    return max(.1,(gp+(n['m'][str(h)] if w or h else s['ult5']))/2+.25*sp)
X.base=base                                                                     # il resto della prova (correzione, aree, margini, punteggi) e' quello di metodi.py
def oggidc():return {i['id']:i['peso'] for i in json.loads(U.urlopen('https://doppiacifra.it/v1/istituti',timeout=30).read())['dati']}
def main():
    t0=time.time();P=M.carica(M.D/'storico.csv');PR=prove(P);NOW=oggidc()
    if '--pesi' in sys.argv:
        for i,w in sorted(pesi(PR,'2100-01-01').items(),key=lambda x:-x[1]):print(f"{i:24}{w:.3f}  marcato {pesi(PR,'2100-01-01',True)[i]:.2f}  doppiacifra oggi {NOW.get(i,'-')}")
        return
    R=json.loads(K.CACHE.read_text(encoding='utf-8'));lav=[]
    for r in R:e=r['data'];v=giorno(e);lav.append((e,r['giorni'],r['lista'],T.liste()[e]['liste'][r['lista']][1],[p for p in P if v-600<p['al']<v],dict(dc=pesi(PR,e),forte=pesi(PR,e,True),oggidc=NOW)))
    with F.ProcessPoolExecutor(min(8,os.cpu_count() or 2)) as ex:
        for r,n in zip(R,ex.map(una,lav,chunksize=6)):r['nuove']=n
        print('controllo ultimi cinque:',max(abs(r['nuove']['']['m']['None']-r['stime']['ult5']) for r in R),round(time.time()-t0),'s',flush=True);Q=dict(zip(METODI,ex.map(X.valuta,[(R,k) for k in METODI])))
    E=sorted(Q[OGGI]['errore']);ix=np.random.default_rng(3).integers(0,len(E),(20000,len(E)));f=lambda k,c:np.array([Q[k][c][e] for e in E]);pt=lambda k:f(k,'liste')+f(k,'coal');out=[]
    print(f"{'metodo':14}errore  diff  [90%]            meglio | punteggio diff [90%]     | totale distacco")
    for k,(_,_,no) in METODI.items():
        d=f(k,'errore')-f(OGGI,'errore');s=pt(k)-pt(OGGI);q=np.quantile(d[ix].mean(1),[.05,.95]);u=np.quantile(s[ix].mean(1),[.05,.95])
        print(f"{k:14}{f(k,'errore').mean():.3f} {d.mean():+.3f} [{q[0]:+.3f};{q[1]:+.3f}] {int((d<-1e-9).sum()):2}/{len(E)} | {s.mean():+.3f} [{u[0]:+.3f};{u[1]:+.3f}] | {f(k,'tot').mean():.2f} {f(k,'dist').mean():.2f}  {no}")
        out.append(dict(id=k,nome=no,errore=round(float(f(k,'errore').mean()),2),diff_errore=[round(float(x),3)+0. for x in(d.mean(),*q)],punteggio=[round(float(x),3) for x in(s.mean(),*u)],distacco=round(float(f(k,'dist').mean()),2),meglio=int((d<-1e-9).sum()),per_elezione={e:round(float(x),3) for e,x in zip(E,d)}))
    print('per elezione:',{k:[round(float(x),2) for x in f(k,'errore')-f(OGGI,'errore')] for k in METODI if k!=OGGI})
    # vicino e lontano dal voto
    for a,b in((16,60),(90,180),(240,360)):
        r=[x for x in R if a<=x['giorni']<=b];o={}
        for k in METODI:
            v=X.stime(R,k);h=C.defaultdict(list)
            for x in v:
                if a<=x['giorni']<=b and max(x['media'],x['risultato'])>=3:h[x['data']].append(abs(x['media']-x['risultato']))
            o[k]=round(float(np.mean([np.mean(y) for y in h.values()])),3)
        print(f'{a}-{b} giorni',o)
    (M.D/'pesi.json').write_text(json.dumps(dict(elezioni=E,metodi=out),ensure_ascii=False,indent=1)+'\n',encoding='utf-8');print(round(time.time()-t0),'s')
if __name__=='__main__':sys.stdout.reconfigure(encoding='utf-8');main()
