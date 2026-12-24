#!/usr/bin/env python3
"""Media dei sondaggi, partito per partito, con effetto istituto. Stesso metodo del modello sulla Francia.

Per ogni partito: livello che cambia nel tempo + effetto istituto + errore di campionamento + errore residuo. Tutto gaussiano, soluzione esatta.
Variabilita' nel tempo, tra istituti e residua si stimano sui sondaggi stessi, con valori tipici di partenza per chi ne ha pochi.
Il margine riguarda la media dei sondaggi, NON il risultato del voto: un errore comune a tutti gli istituti qui non si vede (lo misura simula.py --taratura).
L'effetto istituto e' lo scarto dalla media degli istituti, non dal valore vero.

Scrive dati/medie.csv (un giorno per riga e partito) e dati/effetti_istituto.csv. partenza(), con_memoria() e nelle_aree() trasformano la media nella stima da cui parte la previsione."""
import os
for x in('OPENBLAS_NUM_THREADS','MKL_NUM_THREADS','OMP_NUM_THREADS'):os.environ.setdefault(x,'1')   # un processo per partito, un filo per processo
import argparse,concurrent.futures as F,csv,datetime as dt,itertools,sys
from pathlib import Path
import numpy as np
Q=Path(__file__).resolve().parent.parent;D=Q/'dati'
if __name__=='__main__':
    for x in(sys.stdout,sys.stderr):x.reconfigure(encoding='utf-8')
PARTITI='fdi pd m5s fi avs fn lega az iv pe nm sud-chiama-nord'.split()          # quelli che gli istituti sondano con regolarita'
MASSIMO=100000                                                                  # campioni piu' grandi di cosi' non esistono: errore di battitura

def carica(f):
    out=[]
    for r in csv.DictReader(f.open(encoding='utf-8')):
        i,a,p=(dt.date.fromisoformat(r[c]).toordinal() for c in('inizio','fine','pubblicazione'));v=dict((k,float(x)) for k,x in (z.split(':') for z in r['valori'].split()))
        n=int(r['campione'])
        if n<200 or n>MASSIMO:continue
        out.append(dict(id=r['codice'],ist=r['istituto_id'],nome=r['istituto'],t=(i+a)/2,al=a,pub=p,n=n,y=v,passo=.1 if any(round(x*10)%10 for x in v.values()) else 1.))
    return out
def scala(m):return (max(m,.5)*(100-max(m,.5)))**.5/10                         # errore tipico di una quota m, a meno del campione
class Curva:
    RW=np.geomspace(.012,.3,7);IST=np.geomspace(.08,.8,5);EXT=np.geomspace(.03,.5,4)
    TIPICI=(.05,.25,.12);LIBERTA=.8;ULTIMI=160                                 # la variabilita' si stima sugli ultimi ULTIMI sondaggi: la curva li usa tutti
    def __init__(s,t,y,ist,n,passo):
        s.t,s.y,s.ist=np.array(t,float),np.array(y,float),list(ist);s.n=len(s.t);s.m=float(s.y.mean());u=np.array(s.ist);s.u=(u[:,None]==u[None]).astype(float);s.t0=s.t.min();s.k=scala(float(np.median(s.y[-10:])))
        s.V=np.array([(10*scala(a))**2/b+p**2/12 for a,b,p in zip(s.y,n,passo)]);s.par=s.stima();s.Ki=np.linalg.inv(s.K(*s.par));s.a=s.Ki@(s.y-s.m)
    def liv(s,a,b,rw):return 900+(rw*s.k)**2*np.maximum(0,np.minimum.outer(a,b)-s.t0)
    def K(s,rw,ist,ext):return s.liv(s.t,s.t,rw)+(ist*s.k)**2*s.u+np.diag(s.V+(ext*s.k)**2)
    def stima(s):
        best=None;q=slice(-s.ULTIMI,None);A=s.liv(s.t[q],s.t[q],1.)-900;U=s.u[q,q];r=s.y[q]-s.m;V=s.V[q];I=np.arange(len(r))
        for p in itertools.product(s.RW,s.IST,s.EXT):
            K=900+p[0]**2*A+(p[1]*s.k)**2*U;K[I,I]+=V+(p[2]*s.k)**2;L=np.linalg.cholesky(K);z=np.linalg.solve(L,r);q=-.5*z@z-np.log(np.diag(L)).sum()-.5*sum((np.log(v/v0)/s.LIBERTA)**2 for v,v0 in zip(p,s.TIPICI))
            if best is None or q>best[0]:best=(q,p)
        return best[1]
    def media(s,t):
        t=np.atleast_1d(np.asarray(t,float));rw=s.par[0];k=s.liv(t,s.t,rw);v=900+(rw*s.k)**2*np.maximum(0,t-s.t0);return s.m+k@s.a,np.sqrt(np.maximum(1e-9,v-np.einsum('ij,jk,ik->i',k,s.Ki,k)))
    def istituto(s,i):
        x=(s.par[1]*s.k)**2;k=x*np.array([a==i for a in s.ist],float);return float(k@s.a),float(max(1e-9,x-k@s.Ki@k))**.5
def curva(O):
    """O: [(sondaggio, valore)]"""
    return Curva([p['t'] for p,_ in O],[v for _,v in O],[p['ist'] for p,_ in O],[p['n'] for p,_ in O],[p['passo'] for p,_ in O])
RECENTI,SPINTA,GIORNI_SPINTA=.5,.25,90                                          # scelti con i backtest di confronto.py e gara.py
FINESTRA,DIMEZZA=45,10
def ultimi5(O,t=None):return float(np.mean([v for _,v in sorted(O,key=lambda z:z[0]['al'])[-5:]]))
def recenti(O,t):
    """l'ultimo sondaggio di ogni istituto negli ultimi FINESTRA giorni, con un peso che si dimezza ogni DIMEZZA. Dal 24 dicembre 2026 al posto della media
    degli ultimi cinque: sulle elezioni passate sbaglia uguale, ma non salta a seconda di quali istituti sono appena usciti (gara.py)"""
    u={}
    for p,v in sorted(O,key=lambda z:z[0]['al']):
        if p['al']>=t-FINESTRA:u[p['ist']]=(p['al'],v)
    if len(u)<2:return ultimi5(O)
    w=np.array([.5**((t-a)/DIMEZZA) for a,_ in u.values()]);return float((w*np.array([v for _,v in u.values()])).sum()/w.sum())
def letture(k,O,t,riassunto=recenti):
    """Un partito alla data t, (senza, con) il movimento: meta' la curva k, meta' i sondaggi piu' recenti (riassunto); con: piu' un quarto del movimento degli ultimi 90 giorni"""
    c=k.media(np.arange(t-GIORNI_SPINTA,t+1))[0];eta=t-min(p['t'] for p,_ in O);w=min(GIORNI_SPINTA,eta)
    f=(1-RECENTI)*float(c[-1])+RECENTI*riassunto(O,t);return max(.1,f),max(.1,f+(SPINTA*float(c[-1]-c[-1-int(w)]) if w>=30 else 0.))
def partenza(L,aree):
    """Da dove parte la previsione del voto, per tutti i partiti insieme. L: [letture]. Dal 24 dicembre 2026 il movimento sposta i partiti dentro le due aree ma non il loro totale, come la memoria:
    sulle elezioni passate il distacco si prevede altrettanto bene, e cosi' la stima e' piu' stabile (revisione.py)"""
    f,m=zip(*L);return nelle_aree(m,f,aree)
GIORNI_MEMORIA,FRENO=60,2                                                       # il freno era 4 fino al 24 dicembre 2026: con 2 le liste sbagliano un po' meno (gara.py)
def con_memoria(m,errori,freno=FRENO):
    """Corregge la stima m con gli errori che i sondaggi hanno fatto sulla stessa lista nelle elezioni precedenti dello stesso tipo (politiche o
    europee), misurati sulle radici negli ultimi 60 giorni prima del voto. Un'elezione sola pesa 1/3, tre pesano 3/5: poche prove, poca correzione.
    E' l'effetto dei 5 Stelle, sottostimati in tutte le politiche dal 2013 e sopravvalutati in tutte le europee."""
    return max(.1,(m**.5+sum(errori)/(len(errori)+freno))**2) if errori else m
def area(lista,blocco):
    """area politica entro cui la memoria sposta voti: il M5S conta con il centrosinistra, com'e' oggi, in tutte le elezioni"""
    return 'csx' if lista=='m5s' else blocco if blocco in('cdx','csx') else None
def nelle_aree(m,prima,aree):
    """La memoria corregge i singoli partiti, non le coalizioni: dentro ogni area le stime corrette si riportano al totale che avevano prima.
    Sul passato migliora le liste quanto la correzione libera, che invece alzava un'area senza ridurre l'errore sul distacco tra le due.
    Le aree sono fisse, non cambiano con gli scenari: la stima di un partito e' una sola."""
    m,prima=np.array(m,float),np.array(prima,float)
    for a in{x for x in aree if x}:
        i=[j for j,x in enumerate(aree) if x==a];m[i]*=prima[i].sum()/m[i].sum()
    return m
def di_oggi(P,oggi,partiti=PARTITI):
    """{partito: Curva} con i sondaggi pubblicati fino a oggi"""
    P=[p for p in P if p['pub']<=oggi];S={c:[(p,p['y'][c]) for p in P if c in p['y']] for c in partiti};S={c:o for c,o in S.items() if len(o)>=8}
    with F.ProcessPoolExecutor(min(6,os.cpu_count() or 2)) as ex:return dict(zip(S,ex.map(curva,S.values())))
def main():
    a=argparse.ArgumentParser();a.add_argument('--oggi');a=a.parse_args();oggi=(dt.date.fromisoformat(a.oggi) if a.oggi else dt.date.today()).toordinal()
    P=carica(D/'sondaggi.csv');cur=di_oggi(P,oggi);nomi={p['ist']:p['nome'] for p in P};M=[];E=[]
    for c,k in cur.items():
        g=np.arange(int(k.t0),oggi+1);m,e=k.media(g)
        M+=[[dt.date.fromordinal(int(x)),c,f'{max(0,a):.2f}',f'{max(0,a-1.645*b):.2f}',f'{a+1.645*b:.2f}'] for x,a,b in zip(g,m,e)]
        for i in sorted(set(k.ist)):x,s=k.istituto(i);E.append([nomi[i],c,k.ist.count(i),f'{x:.2f}',f'{s:.2f}'])
        print(f'{c:18} {m[-1]:5.1f} ±{1.645*e[-1]:.1f}  {k.n} sondaggi, variabilita {k.par[0]:.3f} istituti {k.par[1]:.2f} residuo {k.par[2]:.2f}')
    for f,t,r in(('medie.csv',['data','partito','media','min90','max90'],M),('effetti_istituto.csv',['istituto','partito','sondaggi','effetto','errore'],E)):
        with (D/f).open('w',newline='',encoding='utf-8') as o:w=csv.writer(o,lineterminator='\n');w.writerow(t);w.writerows(r)
if __name__=='__main__':main()
