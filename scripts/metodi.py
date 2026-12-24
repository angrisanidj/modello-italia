#!/usr/bin/env python3
"""Quattordici metodi nuovi contro la regola di oggi, sulle stesse elezioni di confronto.py. Elenco e criteri scritti il 23 dicembre 2026 prima di vedere i risultati.

Per ogni elezione le correzioni usano solo elezioni precedenti; a, b e i fattori d'incertezza si stimano senza l'elezione provata.
Serve cache/confronto.json (confronto.py --stime). Scrive dati/metodi.json, che la pagina racconta. Esito: nessuno adottato quel giorno.
Due correggono di piu' gli errori passati e sbagliano meno, ma il guadagno viene soprattutto da PD e M5S nel 2018 e nel 2019. Il 24 dicembre la prova rifatta su 320 combinazioni (gara.py)
ha portato ad adottare la prima. «oggi» qui e' la regola di allora: ultimi cinque sondaggi e freno 4, scritta dentro questo file."""
import os
for x in('OPENBLAS_NUM_THREADS','OMP_NUM_THREADS'):os.environ[x]='1'
import sys,json,math,time,datetime as dt,collections as C,concurrent.futures as F
import numpy as np,media as M,taratura as T,confronto as K
OGGI='oggi'
METODI=[(OGGI,'La regola usata fino al 24 dicembre 2026'),
    ('ist30','L’ultimo sondaggio di ogni istituto, tutti con lo stesso peso'),
    ('qualita','Lo stesso, dando più peso agli istituti che in passato hanno sbagliato meno'),
    ('casa','Lo stesso, togliendo a ogni istituto la sua tendenza passata a favorire un’area'),
    ('mediana','Il valore centrale tra gli ultimi sondaggi degli istituti'),
    ('mix','La media di quattro modi diversi di leggere i sondaggi'),
    ('lontano','Dare più peso alla media di lungo periodo quando il voto è lontano'),
    ('spintalunga','Seguire di più i movimenti quando il voto è lontano'),
    ('memrec','Dare più peso agli errori delle elezioni più recenti'),
    ('mem2','Usare per le politiche anche gli errori delle europee, e viceversa'),
    ('memforte','Correggere di più con gli errori passati'),
    ('memscelta','Decidere quanto correggere in base alle elezioni precedenti'),
    ('prima','Avvicinare la stima al risultato precedente quando il voto è lontano'),
    ('incnuovi','Stessa stima, più incertezza per i partiti senza elezioni precedenti'),
    ('incmossa','Stessa stima, più incertezza per i partiti che si muovono in fretta')]
def ist_storia(P,EL,LI):
    """errori finali degli istituti, elezione per elezione"""
    out=[]
    for e,ris in EL.items():
        if e not in LI:continue
        v=dt.date.fromisoformat(e).toordinal();u={}
        for p in sorted([p for p in P if v-60<=p['al']<v],key=lambda p:p['al']):u[p['ist']]=p
        riga={}
        for i,p in u.items():
            z=[];ar=C.Counter();av=C.Counter()
            for l,(b,r) in LI[e]['liste'].items():
                q=T.valore(p['y'],r)
                if not q or l not in ris:continue
                z.append(q**.5-ris[l]**.5);a=M.area(l,b)
                if a:ar[a]+=q;av[a]+=ris[l]
            if len(z)>=4:riga[i]=(float(np.mean(np.square(z))**.5),{a:math.log(ar[a]/av[a]) for a in ar})
        if len(riga)>=3:
            m=np.mean([math.log(x[0]) for x in riga.values()]);ma={a:np.mean([x[1].get(a,0) for x in riga.values()]) for a in('cdx','csx')}
            for i,(q,d) in riga.items():out.append((e,i,math.log(q)-m,{a:d.get(a,ma[a])-ma[a] for a in ma}))
    return out
def pesi(ST,e):
    d=C.defaultdict(list)
    for x in ST:
        if x[0]<e:d[x[1]].append(x)
    f=lambda n:n/(n+2)
    return {i:(math.exp(-2*f(len(v))*np.mean([x[2] for x in v])),{a:f(len(v))*np.mean([x[3][a] for x in v]) for a in('cdx','csx')},len(v)) for i,v in d.items()}
def letture(R):
    P=M.carica(M.D/'storico.csv');E=json.loads((M.D/'elezioni.json').read_text(encoding='utf-8'));EL={e['data']:{r['id']:r['risultato'] for r in e['liste']} for e in E};LI=T.liste();ST=ist_storia(P,EL,LI);copre=[]
    for e in sorted({r['data'] for r in R}):
        W=pesi(ST,e);v=dt.date.fromisoformat(e).toordinal();PE=[p for p in P if v-600<p['al']<v]
        for r in(r for r in R if r['data']==e):
            t=v-r['giorni'];O=[(p,q) for p in PE if t-T.FINESTRA<=p['al'] and p['pub']<=t for q in [T.valore(p['y'],LI[e]['liste'][r['lista']][1])] if q];u={}
            for p,q in sorted(O,key=lambda z:z[0]['al']):
                if p['al']>=t-30:u[p['ist']]=q
            s=r['stime'];a=M.area(r['lista'],r['blocco'])
            if len(u)>=2:
                i=list(u);q=np.array([u[x] for x in i]);w=np.array([W[x][0] if x in W else 1. for x in i]);h=np.array([math.exp(-W[x][1][a]) if x in W and a else 1. for x in i]);s['n_ist']=float(q.mean());s['n_qual']=float((w*q).sum()/w.sum());s['n_casa']=float((h*q).mean());s['n_med']=float(np.median(q));copre.append(np.mean([x in W for x in i]))
            else:s['n_ist']=s['n_qual']=s['n_casa']=s['n_med']=s['ult5']
    print('sondaggi di istituti con almeno un precedente:',round(float(np.mean(copre)),2),'| elezioni con pesi:',len({x[0] for x in ST}));return R,ST
def base(r,k):
    s=r['stime'];sp=r['spinta'];q=r['giorni']/360
    u={'ist30':'n_ist','qualita':'n_qual','casa':'n_casa','mediana':'n_med'}.get(k,'ult5');m=(s['gp']+s[u])/2+.25*sp['90']
    if k=='mix':m=(s['gp']+s['ult5']+s['n_ist']+s['esp30'])/4+.25*sp['90']
    if k=='lontano':m=(1-.5*q)*m+.5*q*(s['gp60']+s['esp60'])/2
    if k=='spintalunga':m=(s['gp']+s['ult5'])/2+.5*q*sp['90']
    if k=='prima' and r['prima']:m+=.3*q*(r['prima']-m)
    return max(.1,m)
def corr(m,err,freno):                                                          # err: [(errore, peso)]
    w=sum(p for _,p in err);return max(.1,(m**.5+sum(e*p for e,p in err)/(w+freno))**2) if err else m
def stime(R,k):
    X=[dict(data=r['data'],tipo=r['tipo'],giorni=r['giorni'],lista=r['lista'],blocco=r['blocco'],risultato=r['risultato'],senza_memoria=base(r,k),spinta=r['spinta']['90']) for r in R];anno=lambda d:dt.date.fromisoformat(d).toordinal()/365.25
    me={}
    def err(x):
        c=(x['lista'],x['tipo'],x['data'])
        if c not in me:
            v=[(e,.5**((anno(x['data'])-anno(d))/8) if k=='memrec' else 1.) for d,e in T.memoria(X,x['lista'],x['tipo'],x['data']).items()]
            if k=='mem2':v+=[(e,.5) for e in T.memoria(X,x['lista'],'europee' if x['tipo']=='politiche' else 'politiche',x['data']).values()]
            me[c]=v
        return me[c]
    def applica(freno):
        per=C.defaultdict(list)
        for x in X:x['media']=corr(x['senza_memoria'],err(x),freno(x['data']) if callable(freno) else freno);per[x['data'],x['giorni']].append(x)
        for v in per.values():
            for x,y in zip(v,M.nelle_aree([x['media'] for x in v],[x['senza_memoria'] for x in v],[M.area(x['lista'],x['blocco']) for x in v])):x['media']=float(y)
        return errori(X)
    if k=='memscelta':
        G=(1,2,4,8,16);tab={g:applica(g) for g in G};E=sorted(tab[4]);sc={e:min(G,key=lambda g:np.mean([tab[g][q] for q in E if q<e])) if E.index(e)>=3 else 4 for e in E};print('freno scelto',sc);applica(lambda e:sc[e])
    else:applica({'memforte':2}.get(k,4))
    for x in X:x['nuovo']=not err(x)
    return X
def errori(X):
    d=C.defaultdict(list)
    for x in X:
        if max(x['media'],x['risultato'])>=3:d[x['data']].append(abs(x['media']-x['risultato']))
    return {e:float(np.mean(v)) for e,v in d.items()}
A_=np.arange(.10,.60,.03);B_=np.arange(0,.61,.03);GL,RHO=8,-.3;Q0=math.lgamma((GL+1)/2)-math.lgamma(GL/2)-.5*math.log(GL*math.pi)
def valuta(x):
    R,k=x;X=stime(R,k);E=sorted({r['data'] for r in X});m=np.array([r['media'] for r in X]);v=np.array([r['risultato'] for r in X]);g=np.array([r['giorni'] for r in X])/100;D=np.array([r['data'] for r in X]);n=C.Counter(D);w=np.array([1/n[d] for d in D]);z=v**.5-m**.5;jac=-.5*np.log(v)-math.log(2)
    if k=='incnuovi':fat=np.array([r['nuovo'] for r in X],float);GR=[0,.15,.3,.5,.8]
    elif k=='incmossa':fat=np.minimum(1.5,np.array([abs(r['spinta']) for r in X])/np.maximum(1,m)**.5);GR=[0,.3,.6,1.,1.5]
    else:fat=np.zeros(len(X));GR=[0]
    Lg={(a,b,c):Q0-.5*np.log(s2)-(GL+1)/2*np.log1p(z*z/s2/GL)+jac for c in GR for a in A_ for b in B_ for s2 in [(a*a+b*b*g)*(1+c*fat)**2]};ks=list(Lg);TT=np.array([[float((w*Lg[q])[D==e].sum()) for e in E] for q in ks]);rng=np.random.default_rng(5);o=C.defaultdict(dict);o['errore']=errori(X)
    for ie,e in enumerate(E):
        a,b,c=ks[int(np.argmax(TT.sum(1)-TT[:,ie]))];o['par'][e]=(round(a,2),round(b,2),c);o['liste'][e]=TT[ks.index((a,b,c)),ie];L=[];dg=[];dt_=[];de=[];br=[]
        for gg in sorted({r['giorni'] for r in X if r['data']==e}):
            i=[j for j,r in enumerate(X) if r['data']==e and r['giorni']==gg];bl=[X[j]['blocco'] for j in i];KK=np.eye(len(i))
            for p in range(len(i)):
                for q in range(p):
                    if bl[p]==bl[q]:KK[p,q]=KK[q,p]=max(RHO,-.9/max(1,bl.count(bl[p])-1))
            sd=(a*a+b*b*gg/100)**.5*(1+c*fat[i]);Sm=np.maximum(0,np.maximum(m[i],.05)**.5+(rng.standard_normal((4000,len(i)))@np.linalg.cholesky(KK).T)*np.sqrt(GL/rng.chisquare(GL,(4000,1)))*sd)**2;alt=np.maximum(0,max(.5,100-m[i].sum())**.5+rng.standard_normal((4000,1))*np.sqrt(GL/rng.chisquare(GL,(4000,1)))*(a*a+b*b*gg/100)**.5)**2;Sm=100*Sm/(Sm.sum(1,keepdims=True)+alt);q=np.quantile(Sm,[.05,.95],axis=0);de+=list((q[0]<=v[i])&(v[i]<=q[1]))
            co=lambda M_,t,m5:M_[...,[j for j,y in enumerate(i) if bl[j]==t or (m5 and X[y]['lista']=='m5s' and t=='csx')]].sum(-1)
            t0=[(co(Sm,'cdx',0),co(v[i],'cdx',0)),(co(Sm,'csx',0),co(v[i],'csx',0))]
            for t,x0 in t0+[(t0[0][0]-t0[1][0],t0[0][1]-t0[1][1])]:h=1.06*t.std()*len(t)**-.2;L.append(np.log(np.exp(-.5*((t-x0)/h)**2).mean()/h/2.5066+1e-6))
            for t in('cdx','csx'):dt_.append(abs(co(m[i],t,1)-co(v[i],t,1)))
            dg.append(abs((co(m[i],'cdx',1)-co(m[i],'csx',1))-(co(v[i],'cdx',1)-co(v[i],'csx',1))))
        o['coal'][e]=float(np.mean(L));o['tot'][e]=float(np.mean(dt_));o['dist'][e]=float(np.mean(dg));o['dentro'][e]=float(np.mean(de))
    return {a:dict(b) for a,b in o.items()}
def main():
    t=time.time();R=json.loads(K.CACHE.read_text(encoding='utf-8'));R,ST=letture(R)
    with F.ProcessPoolExecutor(min(8,os.cpu_count() or 2)) as ex:P=dict(zip([k for k,_ in METODI],ex.map(valuta,[(R,k) for k,_ in METODI])))
    E=sorted(P[OGGI]['errore']);ix=np.random.default_rng(3).integers(0,len(E),(20000,len(E)));f=lambda k,c:np.array([P[k][c][e] for e in E]);pt=lambda k:f(k,'liste')+f(k,'coal');nn=len(METODI)-1;al=.05/nn
    print(f'{len(E)} elezioni; margini al 90% e, tra quadre, corretti per {nn} metodi\n');print(f"{'metodo':12}errore  diff  [90%]            meglio | punteggio diff [90%]          {{corretto}}        | totale  distacco | dentro")
    out=[]
    for k,no in METODI:
        d=f(k,'errore')-f(OGGI,'errore');s=pt(k)-pt(OGGI);q=np.quantile(d[ix].mean(1),[.05,.95]);u=np.quantile(s[ix].mean(1),[.05,.95,al,1-al]);print(f"{k:12}{f(k,'errore').mean():.3f} {d.mean():+.3f} [{q[0]:+.3f};{q[1]:+.3f}] {int((d<-1e-9).sum()):2}/11 | {s.mean():+.3f} [{u[0]:+.3f};{u[1]:+.3f}] {{{u[2]:+.3f};{u[3]:+.3f}}} | {f(k,'tot').mean():.2f}  {f(k,'dist').mean():.2f} | {f(k,'dentro').mean():.3f}  {no}")
        out.append(dict(id=k,nome=no,errore=round(float(f(k,'errore').mean()),2),diff_errore=[round(float(x),2)+0. for x in(d.mean(),*q)],punteggio=[round(float(x),3) for x in(s.mean(),*u[:2])],meglio=int((d<-1e-9).sum()),senza_due=round(float(np.sort(d)[2:].mean()),2)))
    ks=[k for k,_ in METODI];sc={};v=[];er=[]
    for j,e in enumerate(E):
        a=[i for i in range(len(E)) if i!=j];b=max(ks,key=lambda k:pt(k)[a].mean());sc[e]=b;v.append(pt(b)[j]-pt(OGGI)[j]);er.append(f(b,'errore')[j]-f(OGGI,'errore')[j])
    v=np.array(v);q=np.quantile(v[ix].mean(1),[.05,.95]);print(f'\nscelta onesta contro oggi: punteggio {v.mean():+.3f} [{q[0]:+.3f};{q[1]:+.3f}], errore {np.mean(er):+.3f}');print(sc);print('istituti:',{i:n for i,n in C.Counter(x[1] for x in ST).most_common(12)});(M.D/'metodi.json').write_text(json.dumps(dict(elezioni=E,metodi=out,scelta_onesta=dict(punteggio=[round(float(x),3) for x in(v.mean(),*q)],errore=round(float(np.mean(er)),3))),ensure_ascii=False,indent=1)+'\n',encoding='utf-8');print(round(time.time()-t),'s')
if __name__=='__main__':sys.stdout.reconfigure(encoding='utf-8');main()
