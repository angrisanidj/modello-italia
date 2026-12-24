#!/usr/bin/env python3
"""Backtest: quale modo di leggere i sondaggi avrebbe previsto meglio le elezioni nazionali dal 2001?

Primo passo (--stime): per ogni elezione, distanza dal voto e lista, le stime di tutti i modelli candidati con i soli sondaggi gia' pubblicati
quel giorno. Finiscono in cache/confronto.json: ci vuole circa un minuto.
Secondo passo: gara tra i modelli. Il punteggio e' sempre su un'elezione che non e' servita a scegliere nulla:
- ogni modello ha le sue bande d'errore (a, b), stimate sulle altre elezioni;
- «scelta onesta»: per ogni elezione si sceglie il modello migliore sulle altre dieci e lo si prova su quella esclusa. Se questa scelta non batte
  il modello semplice, i vantaggi visti nella tabella sono fortuna: con undici elezioni e decine di modelli qualcuno vince sempre per caso.
Ogni elezione pesa uguale. --forma prova la forma dell'errore (code, crescita nel tempo, legame tra alleati); --regole le correzioni pensate per i
partiti in ascesa, e scrive dati/confronto.json, che la pagina racconta."""
import argparse,collections as C,concurrent.futures as F,csv,datetime as dt,itertools,json,os,sys
import media as M,taratura as T
import numpy as np
D=M.D;CACHE=M.Q/'cache'/'confronto.json';DIST=(16,30,60,90,120,150,180,240,300,360)
# chi era al governo un mese prima del voto (liste, non singoli ministri); governi tecnici o di quasi tutti: nessuno
GOVERNO={'2001-05-13':'csx','2004-06-12':'cdx','2006-04-09':'cdx','2008-04-13':'csx','2009-06-06':'cdx','2014-05-25':'csx','2018-03-04':'csx','2024-06-09':'cdx'}
def esp(O,t,h):
    p=np.array([.5**((t-q['t'])/h)*q['n']**.5 for q,_ in O]);return float((p*np.array([v for _,v in O])).sum()/p.sum())
def ultimi(O,k):return float(np.mean([v for _,v in sorted(O,key=lambda z:z[0]['al'])[-k:]]))
def per_istituto(O,t,giorni):
    u={}
    for q,v in sorted(O,key=lambda z:z[0]['al']):
        if q['al']>=t-giorni:u[q['ist']]=v
    return float(np.mean(list(u.values()))) if len(u)>=2 else ultimi(O,5)
def una(x):
    data,g,P,prima=x;L=T.liste()[data];t=dt.date.fromisoformat(data).toordinal()-g;P=[p for p in P if t-T.FINESTRA<=p['al'] and p['pub']<=t];out=[]
    ris={r['id']:r['risultato'] for e in json.loads((D/'elezioni.json').read_text(encoding='utf-8')) if e['data']==data for r in e['liste']}
    if len(P)<T.MINIMI or t-max(p['al'] for p in P)>30:return out
    for l,(b,regola) in L['liste'].items():
        O=[(p,q) for p in P for q in [T.valore(p['y'],regola)] if q]
        if len(O)<T.MINIMI or sum(p['al']>=t-45 for p,_ in O)<3 or l not in ris:continue
        k=M.curva(O);c=k.media(np.arange(t-120,t+1))[0];eta=t-min(p['t'] for p,_ in O)
        s=dict(gp=float(c[-1]),gp30=float(c[-31:].mean()),gp60=float(c[-61:].mean()),ult5=ultimi(O,5),ult10=ultimi(O,10),ist30=per_istituto(O,t,30),ist60=per_istituto(O,t,60),rec=M.recenti(O,t),**{f'esp{h}':esp(O,t,h) for h in(7,14,30,60,120)})
        out.append(dict(data=data,tipo=L['tipo'],giorni=g,lista=l,blocco=b,risultato=ris[l],sondaggi=len(O),prima=T.valore(prima,regola) or None,spinta={w:float(c[-1]-c[-1-int(min(w,eta))]) if eta>=min(w,30) else 0. for w in(30,60,90,120)},stime={a:round(max(.1,v),3) for a,v in s.items()}))
    return out
def stime():
    P=M.carica(D/'storico.csv');E=sorted(json.loads((D/'elezioni.json').read_text(encoding='utf-8')),key=lambda e:e['data']);lav=[]
    for i,e in enumerate(E):
        if e['data'] not in T.liste():continue
        v=dt.date.fromisoformat(e['data']).toordinal();p=[x for x in P if v-600<x['al']<v];prima={r['id']:r['risultato'] for r in E[i-1]['liste']} if i else {}
        lav+=[(e['data'],g,p,prima) for g in DIST]
    with F.ProcessPoolExecutor(min(8,os.cpu_count() or 2)) as ex:R=[r for x in ex.map(una,sorted(lav,key=lambda x:x[1])) for r in x]
    CACHE.parent.mkdir(exist_ok=True);CACHE.write_text(json.dumps(R),encoding='utf-8');print(len(R),'stime',C.Counter((r['giorni']) for r in R));return R
# ---------- candidati: come si passa dalla media dei sondaggi alla previsione ----------
def applica(r,base,verso_prima=0,spinta=0,mesi=60,governo=0,forma=1):
    """verso_prima: quanto si torna verso il risultato dell'elezione precedente, in proporzione alla distanza (peso a 360 giorni)
    spinta: si prolunga (>0) o si smorza (<0) il movimento degli ultimi 'mesi' giorni; governo: punti in % che perde chi governa, ogni 100 giorni; forma: esponente"""
    m=sum(r['stime'][b] for b in base.split('+'))/len(base.split('+'));q=r['giorni']/360
    m+=spinta*r['spinta'][str(mesi)]
    if r['prima']:m+=verso_prima*q*(r['prima']-m)
    if GOVERNO.get(r['data'])==r['blocco']:m*=1-governo*r['giorni']/1e4
    return max(.1,m)**forma*(10**(1-forma))
BASI=['gp','gp30','gp60','ult5','ult10','ist30','ist60','esp7','esp14','esp30','esp60','esp120','gp+ult5','gp+esp30','ist30+esp14']
def candidati():
    c=[dict(base=b) for b in BASI];
    for b in('gp','ult5','esp14','esp30'):
        c+=[dict(base=b,verso_prima=x) for x in(.15,.3,.5)]+[dict(base=b,spinta=x) for x in(-.5,-.25)]+[dict(base=b,spinta=x,mesi=w) for x in(.25,.5,.75,1.) for w in(30,60,90,120)]+[dict(base=b,governo=x) for x in(1.5,3,5)]+[dict(base=b,forma=x) for x in(.94,.97,1.03,1.06)]
    return c
nome=lambda c:c['base']+''.join(f' {k}={v}' for k,v in c.items() if k!='base')
def prepara(R,c):return R if c is None else [dict(data=r['data'],giorni=r['giorni'],lista=r['lista'],blocco=r['blocco'],risultato=r['risultato'],media=applica(r,**c)) for r in R]
def medie_el(v,d):return {e:float(np.mean([x for x,k in zip(v,d) if k==e])) for e in sorted(set(d))}
def punti(R,c):
    """per elezione: punteggio logaritmico delle liste e delle coalizioni con bande stimate sulle altre, ed errori medi"""
    X=prepara(R,c);d=[r['data'] for r in X];E=sorted(set(d));o={k:{} for k in('log','errore','coal','logcoal')};per=C.defaultdict(lambda:[0,0])
    for r in X:
        if r['blocco'] in('cdx','csx'):p=per[r['data'],r['giorni'],r['blocco']];p[0]+=r['media'];p[1]+=r['risultato']
    K=[dict(data=k[0],giorni=k[1],media=v[0],risultato=v[1]) for k,v in per.items()]
    for e in E:
        a,b=T.stima([r for r in X if r['data']!=e]);p=[r for r in X if r['data']==e];o['log'][e]=float(np.mean(T.lt(np.array([T.z(r) for r in p]),np.sqrt(a*a+b*b*np.array([r['giorni'] for r in p])/100))))
        o['errore'][e]=float(np.mean([abs(r['media']-r['risultato']) for r in p if max(r['media'],r['risultato'])>=3]))
        q=[r for r in K if r['data']==e];a,b=T.stima([r for r in K if r['data']!=e]);o['coal'][e]=float(np.mean([abs(r['media']-r['risultato']) for r in q]));o['logcoal'][e]=float(np.mean(T.lt(np.array([T.z(r) for r in q]),np.sqrt(a*a+b*b*np.array([r['giorni'] for r in q])/100))))
    return o
def lavoro(x):return punti(*x)
# ---------- le regole provate per l'effetto 5 Stelle 2018 e Fratelli d'Italia 2022 ----------
REGOLE=[('curva','La nostra media dei sondaggi, da sola',{}),('ultimi','La media semplice degli ultimi cinque sondaggi',{}),('nuova','Una via di mezzo: metà la nostra media, metà l’ultimo sondaggio di ogni istituto, più un quarto del movimento degli ultimi 90 giorni',{}),
    ('memoria','La via di mezzo, correggendo ogni partito con gli errori passati',dict(memoria=1)),('aree','La stessa regola, ma movimento e correzione spostano voti solo tra alleati, non tra coalizioni (la regola scelta)',dict(memoria=1,aree=1,ferma=1)),('cinque','La regola usata fino al 24 dicembre 2026: gli ultimi cinque sondaggi e una correzione più debole',dict(memoria=1,aree=1,freno=4)),('onda','La via di mezzo, premiando chi è cresciuto dalle elezioni precedenti',dict(onda=.2)),
    ('prima','La via di mezzo, premiando solo il partito più cresciuto',dict(top=.2)),('opposizione','La via di mezzo, premiando chi è all’opposizione',dict(opp=.03)),('salita','La via di mezzo, ma seguendo solo i movimenti in salita',dict(salita=.25))]
def con_regola(R,k,q):
    """le regole valgono per qualunque lista: scriverne una apposta per due casi gia' noti non sarebbe una prova"""
    base=lambda r:r['stime']['gp'] if k=='curva' else r['stime']['ult5'] if k=='ultimi' else max(.1,(r['stime']['gp']+r['stime']['ult5' if k=='cinque' else 'rec'])/2+.25*r['spinta']['90'])
    X=[dict(data=r['data'],tipo=r['tipo'],giorni=r['giorni'],lista=r['lista'],blocco=r['blocco'],risultato=r['risultato'],senza_memoria=base(r),media=base(r)) for r in R];per=C.defaultdict(list)
    for r,x in zip(R,X):per[r['data'],r['giorni']].append((r,x))
    if q.get('ferma'):                                                          # il movimento non sposta il totale delle aree (media.partenza)
        for v in per.values():
            for (_,x),y in zip(v,M.partenza([(max(.1,x['media']-.25*r['spinta']['90']),x['media']) for r,x in v],[M.area(x['lista'],x['blocco']) for _,x in v])):x['media']=x['senza_memoria']=float(y)
    for v in per.values():
        t=max((z for z in v if z[0]['prima']),key=lambda z:z[1]['media']-z[0]['prima'],default=(None,None))[1]
        for r,x in v:
            m=x['media']
            if r['prima'] and m>=3:x['media']+=(q.get('onda',0)+(q.get('top',0) if x is t else 0))*max(0,m-r['prima'])
            if GOVERNO.get(r['data'],r['blocco'])!=r['blocco']:x['media']*=1+q.get('opp',0)
            x['media']+=q.get('salita',0)*max(0,r['spinta']['90'])
            if q.get('memoria'):x['media']=M.con_memoria(m,list(T.memoria(X,x['lista'],x['tipo'],x['data']).values()),q.get('freno',M.FRENO))
        if q.get('aree'):
            for (_,x),y in zip(v,M.nelle_aree([x['media'] for _,x in v],[x['senza_memoria'] for _,x in v],[M.area(x['lista'],x['blocco']) for _,x in v])):x['media']=float(y)
    return X
def una_regola(x):
    R,k,q=x;return forma((con_regola(R,k,q),None,(.5,8,1.,-.3)))
def regole(R):
    """scrive dati/confronto.json: differenza di punteggio e di errore dalla media semplice degli ultimi cinque sondaggi, con l'intervallo che si ha ripescando le elezioni a caso"""
    with F.ProcessPoolExecutor(min(8,os.cpu_count() or 2)) as ex:P=list(ex.map(una_regola,[(R,k,q) for k,_,q in REGOLE]))
    E=sorted(P[0]['liste']);rng=np.random.default_rng(3);ix=rng.integers(0,len(E),(20000,len(E)));err=[];out=[]
    for k,_,q in REGOLE:
        X=con_regola(R,k,q);err.append(np.array([np.mean([abs(x['media']-x['risultato']) for x in X if x['data']==e and max(x['media'],x['risultato'])>=3]) for e in E]))
    tot=np.array([[p['liste'][e]+p['coalizioni'][e] for e in E] for p in P])
    for i,(k,n,_) in enumerate(REGOLE):
        d=tot[i]-tot[1];de=err[i]-err[1];b=np.quantile(d[ix].mean(1),[.05,.95]);be=np.quantile(de[ix].mean(1),[.05,.95])
        out.append(dict(id=k,nome=n,errore=round(float(err[i].mean()),2),diff_errore=[round(float(x),2) for x in(de.mean(),*be)],punteggio=[round(float(x),3) for x in(d.mean(),*b)],meglio=int((de<0).sum())));print(out[-1])
    (D/'confronto.json').write_text(json.dumps(dict(elezioni=E,distanze=DIST,altri_modelli=len(candidati()),forme=192,regole=out),ensure_ascii=False,indent=1)+'\n',encoding='utf-8')
def gara(R,dal,al):
    R=[r for r in R if dal<=r['giorni']<=al];Cn=candidati()
    with F.ProcessPoolExecutor(min(8,os.cpu_count() or 2)) as ex:P=list(ex.map(lavoro,[(R,c) for c in Cn]))
    E=sorted(P[0]['log']);tot=lambda p,e:p['log'][e]+p['logcoal'][e];m=lambda p,k:float(np.mean(list(p[k].values())))
    tab=sorted([dict(modello=nome(c),punti=float(np.mean([tot(p,e) for e in E])),**{k:m(p,k) for k in p}) for c,p in zip(Cn,P)],key=lambda x:-x['punti'])
    print(f'\n== {dal}-{al} giorni, {len(E)} elezioni, {len(Cn)} modelli\n{"":30} punti   liste  coal. | errore liste, coalizioni')
    for x in tab[:12]+[x for x in tab if x['modello'] in('gp','ult5') and x not in tab[:12]]:print(f"{x['modello']:30} {x['punti']:+.3f}  {x['log']:+.3f} {x['logcoal']:+.3f} | {x['errore']:.2f}  {x['coal']:.2f}")
    i0=[nome(c) for c in Cn].index('gp');sc={}
    for e in E:
        i=max(range(len(Cn)),key=lambda j:np.mean([tot(P[j],x) for x in E if x!=e]));sc[e]=i
    rng=np.random.default_rng(3);o={}
    for rif in('gp','ult5','esp14'):
        j=[nome(c) for c in Cn].index(rif);v=np.array([tot(P[sc[e]],e)-tot(P[j],e) for e in E]);er=np.array([P[sc[e]]['coal'][e]-P[j]['coal'][e] for e in E]);b=v[rng.integers(0,len(v),(20000,len(v)))].mean(1)
        o[rif]=dict(differenza=float(v.mean()),da=float(np.quantile(b,.05)),a=float(np.quantile(b,.95)),coalizioni=float(er.mean()));print(f"scelta onesta contro {rif}: {v.mean():+.3f} [{o[rif]['da']:+.3f}; {o[rif]['a']:+.3f}], errore coalizioni {er.mean():+.2f}")
    print('scelti:',{e:nome(Cn[i]) for e,i in sc.items()})
    return dict(dal=dal,al=al,elezioni=E,modelli=tab,onesta=o,scelti={e:nome(Cn[i]) for e,i in sc.items()},per_elezione={nome(c):{k:p[k] for k in p} for c,p in zip(Cn,P)})
# ---------- la forma dell'errore ----------
def adatta(R,lam,gl,k,ab):
    """a e b che spiegano meglio gli errori di R: scarto sulla scala m^lam, varianza a^2 + b^2*(giorni/100)^k, code di Student con gl gradi.
    a e b sono in unita' confrontabili tra scale: lo stesso valore da' lo stesso scarto in punti per una lista al 10%"""
    import math
    m=np.array([r['media'] for r in R]);v=np.array([r['risultato'] for r in R]);g=(np.array([r['giorni'] for r in R])/100)**k;n=C.Counter(r['data'] for r in R);w=np.array([1/n[r['data']] for r in R])
    u=2*10**.5*lam*10**(lam-1);z=(v**lam-m**lam)/u;q0=math.lgamma((gl+1)/2)-math.lgamma(gl/2)-.5*math.log(gl*math.pi);jac=np.log(lam*v**(lam-1)/u)
    f=lambda a,b,i=slice(None):q0-.5*np.log(a*a+b*b*g[i])-(gl+1)/2*np.log1p(z[i]**2/(a*a+b*b*g[i])/gl)+jac[i]
    if ab:return f(*ab)
    best=max(((float((w*f(a,b)).sum()),a,b) for a in np.arange(.10,.60,.03) for b in np.arange(0,.61,.03)));return best[1],best[2]
def simula(m,bl,a,b,g,lam,gl,k,rho,n,rng):
    K=np.eye(len(m))
    for i,j in itertools.combinations(range(len(m)),2):
        if bl[i]==bl[j]:K[i,j]=K[j,i]=max(rho,-.9/max(1,bl.count(bl[i])-1))
    e=rng.standard_normal((n,len(m)))@np.linalg.cholesky(K).T*np.sqrt(gl/rng.chisquare(gl,(n,1)))*(a*a+b*b*(g/100)**k)**.5*2*10**.5*lam*10**(lam-1)
    f=lambda m,e:np.maximum(0,np.maximum(m,.05)**lam+e)**(1/lam);x=f(max(.5,100-m.sum()),rng.standard_normal(n)*np.sqrt(gl/rng.chisquare(gl,n))*(a*a+b*b*(g/100)**k)**.5*2*10**.5*lam*10**(lam-1));S=f(m,e)
    return 100*S/(S.sum(1)+x)[:,None]                                           # le quote sommano a 100 con le liste minori, come nella previsione (taratura.quote)
def forma(x):
    R,c,(lam,gl,k,rho)=x;X=prepara(R,c);E=sorted({r['data'] for r in X});per=C.defaultdict(list);rng=np.random.default_rng(5);o={q:{} for q in('liste','coalizioni','dentro','dentro_coal')}
    for r in X:per[r['data'],r['giorni']].append(r)
    for e in E:
        ab=adatta([r for r in X if r['data']!=e],lam,gl,k,None);p=[r for r in X if r['data']==e];o['liste'][e]=float(adatta(p,lam,gl,k,ab).mean());L=[];d=[];dc=[]
        for (q,g),v in per.items():
            if q!=e:continue
            bl=[r['blocco'] for r in v];S=simula(np.array([r['media'] for r in v]),bl,*ab,g,lam,gl,k,rho,4000,rng);ve=np.array([r['risultato'] for r in v]);z=np.quantile(S,[.05,.95],axis=0);d+=list((z[0]<=ve)&(ve<=z[1]))
            A,B=(S[:,[j for j,y in enumerate(bl) if y==t]].sum(1) for t in('cdx','csx'));va,vb=(sum(r['risultato'] for r in v if r['blocco']==t) for t in('cdx','csx'))
            for t,t0 in((A,va),(B,vb),(A-B,va-vb)):                              # le due coalizioni e il distacco, che decide chi vince
                h=1.06*t.std()*len(t)**-.2;L.append(np.log(np.exp(-.5*((t-t0)/h)**2).mean()/h/2.5066+1e-6));y=np.quantile(t,[.05,.95]);dc.append(y[0]<=t0<=y[1])
        o['coalizioni'][e]=float(np.mean(L));o['dentro'][e]=float(np.mean(d));o['dentro_coal'][e]=float(np.mean(dc))
    return o
def forme(R,dal,al):
    R=[r for r in R if dal<=r['giorni']<=al];G=[(b,(lam,gl,k,rho)) for b in(dict(base='gp'),dict(base='gp',spinta=.5,mesi=90)) for lam in(.35,.5,.7,1.) for gl in(4,8,30) for k in(.5,1.) for rho in(-.45,-.3,-.15,0.)]
    with F.ProcessPoolExecutor(min(8,os.cpu_count() or 2)) as ex:P=list(ex.map(forma,[(R,*g) for g in G],chunksize=4))
    E=sorted(P[0]['liste']);m=lambda p,k:float(np.mean(list(p[k].values())));tot=lambda p,e:p['liste'][e]+p['coalizioni'][e];ix=sorted(range(len(G)),key=lambda i:-np.mean([tot(P[i],e) for e in E]));og=[i for i,g in enumerate(G) if g[0]==dict(base='gp') and g[1]==(.5,8,1.,-.3)][0]
    print(f'\n== forma dell\'errore, {dal}-{al} giorni ({len(G)} casi): media | scala, gradi, tempo, legame | punti liste coalizioni | dentro il 90%: liste, coalizioni')
    for i in ix[:12]+[og]:print('*' if i==og else ' ',nome(G[i][0]),G[i][1],f"{np.mean([tot(P[i],e) for e in E]):+.3f} {m(P[i],'liste'):+.3f} {m(P[i],'coalizioni'):+.3f} | {m(P[i],'dentro'):.2f} {m(P[i],'dentro_coal'):.2f}")
    for j,q in enumerate(('scala','gradi','tempo','legame')):print(q,{v:round(max(float(np.mean([tot(P[i],e) for e in E])) for i in range(len(G)) if G[i][1][j]==v),3) for v in sorted({g[1][j] for g in G})})
    sc={e:max(range(len(G)),key=lambda i:np.mean([tot(P[i],x) for x in E if x!=e])) for e in E};v=np.array([tot(P[sc[e]],e)-tot(P[og],e) for e in E]);b=v[np.random.default_rng(3).integers(0,len(v),(20000,len(v)))].mean(1)
    print(f'scelta onesta contro il modello di oggi: {v.mean():+.3f} [{np.quantile(b,.05):+.3f}; {np.quantile(b,.95):+.3f}]',dict(zip([e[:4] for e in E],v.round(2))));print('scelti',C.Counter(str((nome(G[i][0]),G[i][1])) for i in sc.values()))
if __name__=='__main__':
    for x in(sys.stdout,sys.stderr):x.reconfigure(encoding='utf-8')
    a=argparse.ArgumentParser();a.add_argument('--stime',action='store_true');a.add_argument('--regole',action='store_true');a.add_argument('--forma',type=int,nargs=2,metavar=('DAL','AL'));a=a.parse_args()
    if a.stime:stime()
    elif a.regole:regole(json.loads(CACHE.read_text(encoding='utf-8')))
    elif a.forma:forme(json.loads(CACHE.read_text(encoding='utf-8')),*a.forma)
    else:
        R=json.loads(CACHE.read_text(encoding='utf-8'));o=[gara(R,*x) for x in((16,360),(120,360))];(CACHE.parent/'gara.json').write_text(json.dumps(o),encoding='utf-8')
