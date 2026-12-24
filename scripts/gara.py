#!/usr/bin/env python3
"""La gara del 24 dicembre 2026, da cui viene il modello di oggi. Stesse undici elezioni di confronto.py. Criteri scritti prima di vedere i numeri, in quest'ordine:
1. errore sulle elezioni passate non peggiore di prima, scegliendo il metodo su dieci elezioni e provandolo sull'undicesima («scelta onesta»);
2. forchette oneste: quelle al 90% devono contenere il risultato circa nove volte su dieci;
3. a parita' dei primi due, meno salti da un giorno all'altro; 4. a parita' di tutto, il metodo piu' semplice.
Le probabilita' di oggi non sono tra i criteri: si sono guardate a scelta fatta.

Esito. Stima: 320 combinazioni, nessuna riduce l'errore sul distacco in modo affidabile; correggere di piu' con gli errori passati riduce quello sulle liste (media.FRENO da 4 a 2), ma quasi tutto
il guadagno viene dal 2018 e dal 2019. Tra le regole che sbagliano uguale si e' scelta quella piu' stabile (media.recenti). Forchette: vanno allargate del 20% (taratura.LARGHEZZA).
Forme dell'errore: 24 qui, altre 29 con code e scambi tra i poli provate a parte; nella scelta onesta nessuna batte le altre, e sceglierle una per una peggiora. Gli errori opposti di M5S e centrosinistra valgono quanto gli errori indipendenti; a forza piena la forchetta del distacco e' troppo
stretta. Entrano a meta' forza (taratura.OPPOSTI) perche' il legame nel passato si vede: scelta di Daniele.
Serve cache/confronto.json (confronto.py --stime). Scrive dati/gara.json. Meno di un minuto."""
import collections as C,concurrent.futures as F,itertools,json,os,sys
for x in('OPENBLAS_NUM_THREADS','OMP_NUM_THREADS'):os.environ.setdefault(x,'1')
import numpy as np
import confronto as K,media as M,taratura as T
N=4000;PROC=min(4,os.cpu_count() or 2)
def dati():return json.loads(K.CACHE.read_text(encoding='utf-8'))
def stime(R,u,q,s,freno,ferma=False):
    """le stime con u come lettura dei sondaggi recenti, q il loro peso, s il peso del movimento a 90 giorni. ferma: il movimento non sposta il totale delle aree (media.partenza)"""
    X=[dict(data=r['data'],tipo=r['tipo'],giorni=r['giorni'],lista=r['lista'],blocco=r['blocco'],risultato=r['risultato'],senza_memoria=max(.1,(1-q)*r['stime']['gp']+q*r['stime'][u]+s*r['spinta']['90'])) for r in R];me={};per=C.defaultdict(list)
    if ferma:
        w=C.defaultdict(list)
        for r,x in zip(R,X):w[x['data'],x['giorni']].append((max(.1,(1-q)*r['stime']['gp']+q*r['stime'][u]),x))
        for v in w.values():
            for (_,x),y in zip(v,M.partenza([(f,x['senza_memoria']) for f,x in v],[M.area(x['lista'],x['blocco']) for _,x in v])):x['senza_memoria']=float(y)
    for x in X:
        c=(x['lista'],x['tipo'],x['data'])
        if c not in me:me[c]=list(T.memoria(X,*c).values())
        x['media']=M.con_memoria(x['senza_memoria'],me[c],freno);per[x['data'],x['giorni']].append(x)
    for v in per.values():
        for x,y in zip(v,M.nelle_aree([x['media'] for x in v],[x['senza_memoria'] for x in v],[M.area(x['lista'],x['blocco']) for x in v])):x['media']=float(y)
    return X,per
poli=lambda v,k:tuple(sum(x[k] for x in v if M.area(x['lista'],x['blocco'])==c) for c in('cdx','csx'))
# ---------- 1. la stima di partenza ----------
STIME=list(itertools.product(('ult5','ist30','rec','esp14'),(.25,.5,.75,1.),(0,.125,.25,.375),(1,2,4,8,99)))
OGGI=('rec',M.RECENTI,M.SPINTA,M.FRENO,True)                                    # la regola in uso: quella uscita dalla gara, con il movimento che non sposta i totali (revisione.py)
def errori(cf):
    R=dati();out={}
    for c in cf:
        X,per=stime(R,*c);li,di=C.defaultdict(list),C.defaultdict(list)
        for (e,_),v in per.items():
            li[e]+=[abs(x['media']-x['risultato']) for x in v if max(x['media'],x['risultato'])>=3];(a,b),(r,s)=poli(v,'media'),poli(v,'risultato');di[e].append(abs(a-b-r+s))
        out[c]=[[float(np.mean(z[e])) for e in sorted(li)] for z in(li,di)]
    return out
# ---------- 2. la forma dell'errore ----------
FORME=list(itertools.product((0.,-.25,-.5,-.75),(1.,1.1,1.15,1.2,1.25,1.3)))
def punti(t,x):h=1.06*t.std()*N**-.2;return float(np.log(np.exp(-.5*((t-x)/h)**2).mean()/h/2.5066+1e-4))
def forme(cf):
    X,per=stime(dati(),*OGGI);E=sorted({x['data'] for x in X});PAR={d:T.stima([x for x in X if x['data']!=d]) for d in E};out={}
    for c in cf:
        opp,larg=c;rng=np.random.default_rng(5);o=C.defaultdict(lambda:C.defaultdict(list))
        for (d,g),v in sorted(per.items()):
            a,b=(larg*x for x in PAR[d]);m=np.array([r['media'] for r in v]);S=T.quote(m,[r['blocco'] for r in v],a,b,g,-.3,N,rng,opp)
            ar=[M.area(r['lista'],r['blocco']) for r in v];A,B=(S[:,[j for j,x in enumerate(ar) if x==k]].sum(1) for k in('cdx','csx'));va,vb=poli(v,'risultato')
            for k,t,x in[*(('liste',S[:,j],r['risultato']) for j,r in enumerate(v) if max(r['media'],r['risultato'])>=1),('poli',A,va),('poli',B,vb),('distacco',A-B,va-vb)]:o[k][d].append((punti(t,x),abs(2*float((t<x).mean())-1)))
        out[c]={k:{q:[float(np.mean([f(z) for z in w[e]])) for e in E] for q,f in(('punti',lambda z:z[0]),('80',lambda z:100*(z[1]<=.8)),('90',lambda z:100*(z[1]<=.9)))} for k,w in o.items()}
    return out
def onesta(Y,b):
    """per ogni elezione il migliore sulle altre dieci: differenza da b, con l'intervallo al 90%"""
    n=Y.shape[1];s=np.array([Y[int(np.delete(Y,j,1).mean(1).argmin()),j]-Y[b,j] for j in range(n)]);q=np.quantile(s[np.random.default_rng(3).integers(0,n,(8000,n))].mean(1),[.05,.95]);return [round(float(x),3) for x in(s.mean(),*q)]
def main():
    with F.ProcessPoolExecutor(PROC) as ex:
        P={k:v for x in ex.map(errori,[(STIME+[OGGI])[i::PROC*4] for i in range(PROC*4)]) for k,v in x.items()};Q={k:v for x in ex.map(forme,[FORME[i::PROC*2] for i in range(PROC*2)]) for k,v in x.items()}
    L,Di=(np.array([P[c][i] for c in STIME]) for i in(0,1));prima=STIME.index(('ult5',.5,.25,4));ora=[np.array(x) for x in P[OGGI]];f=lambda c:{k:[round(float(np.mean(Q[c][k][q]))) for q in('80','90')] for k in Q[c]};tot=np.array([[-sum(Q[c][k]['punti'][e] for k in Q[c]) for e in range(11)] for c in FORME])
    o=dict(stime=len(STIME),forme=len(FORME),errore=[round(float(x.mean()),2) for x in(L[prima],ora[0])],distacco=[round(float(x.mean()),2) for x in(Di[prima],ora[1])],senza_due=round(float(np.sort(ora[0]-L[prima])[2:].mean()),2),onesta=dict(liste=onesta(L,prima),distacco=onesta(Di,prima),forme=(lambda m,a,b:[-m,-b,-a])(*onesta(tot,FORME.index((0.,1.))))),forchette={str(c):f(c) for c in((0.,1.),(0.,1.15),(-.5,1.2),(T.OPPOSTI,T.LARGHEZZA))})
    (M.D/'gara.json').write_text(json.dumps(o,ensure_ascii=False,indent=1)+'\n',encoding='utf-8',newline='\n');print(json.dumps(o,ensure_ascii=False,indent=1))
if __name__=='__main__':sys.stdout.reconfigure(encoding='utf-8');main()
