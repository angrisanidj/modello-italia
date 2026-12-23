#!/usr/bin/env python3
"""Dai sondaggi ai seggi: molte elezioni simulate, ognuna con un errore possibile dei sondaggi, contate con la legge.

Per ogni scenario di alleanze (dati/scenari.json), ogni legge (dati/legge.json) e due date (il voto, e 'se si votasse oggi'):
1. media dei sondaggi di oggi (media.py) + errore storico (taratura.py), tanto piu' grande quanto piu' il voto e' lontano;
2. voto del Senato = voto della Camera piu' una differenza piccola (dal 2021 votano le stesse persone);
3. voti per regione con gli indici di regioni.py;
4. Valle d'Aosta, Trentino-Alto Adige ed Estero: voti 2022 spostati quanto si e' spostata l'Italia (dati/speciali.json);
5. seggi con legge.py.
Gli elettori non cambiano idea quando cambiano le alleanze: e' la semplificazione piu' forte, ed e' scritta nella pagina.

Scrive dati/previsione.json. Con --prova scrive dati/prova_legge.json: che cosa avrebbe detto il modello prima delle politiche 2006-2022 sul premio della legge nuova."""
import argparse,concurrent.futures as F,csv,datetime as dt,json,os,sys
import numpy as np
import legge as G,media as M,taratura as T
D=G.D;N=20000;PEZZO=2500;REG=G.REGIONI
J=lambda f:json.loads((D/f).read_text(encoding='utf-8'))
SENATO=.10                                                                      # differenza Camera-Senato, sulle radici: nel 2022 le liste principali distavano in media 0,1 punti
SPECIALI=J('speciali.json');RUMORE_COLLEGIO=.10

def voti(m,bl,t,giorni,n,rng):
    """[n, liste+1] quote Camera e Senato che sommano a 100; l'ultima colonna e' chi non e' in elenco"""
    S=T.estrai(m,bl,t['a'],t['b'],giorni,t['legame'],n,rng);altri=max(.5,100-m.sum());S=np.column_stack([S,T.estrai(np.array([altri]),['altri'],t['a'],t['b'],giorni,0,n,rng)])
    Z=np.maximum(0,np.sqrt(S)+rng.standard_normal(S.shape)*SENATO*.5)**2
    return 100*S/S.sum(1,keepdims=True),100*Z/Z.sum(1,keepdims=True)
def per_regione(P,L,R,rng):
    """[n, 18, liste] voti: indici regionali con rumore, corretti finche' tornano sia il totale di ogni lista sia quello di ogni regione"""
    I=np.array([R['indici'].get(l,[1]*18) for l in L]+[[1]*18]).T;w=np.array(R['voti'],float);W=w/w.sum()
    X=np.maximum(P,1e-6)[:,None,:]*I[None]*W[None,:,None]*np.exp(rng.standard_normal((len(P),18,I.shape[1]))*R['rumore'])
    for _ in range(12):
        X*=(np.maximum(P,1e-6)/X.sum(1))[:,None,:];X*=(100*W[None]/X.sum(2))[:,:,None]
    return X*w.sum()/100
def speciali(P,L,coal,nomi,rng):
    """seggi in Valle d'Aosta, Trentino-Alto Adige ed Estero: {camera: (aosta-trentino, estero), senato: ...}, ognuno [n, coalizioni + altri]"""
    ix={l:i for i,l in enumerate(L)};q=lambda *k:sum(P[:,ix[x]] for x in k if x in ix);di=lambda l:coal[ix[l]] if l in ix else None;g=len(nomi);n=len(P);r=SPECIALI['quote_2022']
    f={'cdx':q('fdi','lega','fi','nm')/r['cdx'],'csx':q('pd','avs','pe')/r['csx'],'m5s':q('m5s')/r['m5s']}
    def gruppi(v):
        """voti di ogni coalizione dello scenario nel collegio + le liste locali, con rumore"""
        X=np.zeros((n,g+4));tot=sum(v.values())
        X[:,di('fdi')]+=v.get('cdx',0)*f['cdx'];X[:,di('pd')]+=v.get('csx',0)*f['csx'];X[:,di('m5s')]+=v.get('m5s',0)*f['m5s']
        X[:,di('az')]+=v.get('az',0)*q('az')/r['az'];X[:,di('iv')]+=v.get('az',0)*q('iv')/r['az'];X[:,di('fn')]+=tot*q('fn')/100
        for j,k in enumerate(('svp','aut','maie','usei')):X[:,g+j]=v.get(k,0)
        return X*np.exp(rng.standard_normal(X.shape)*RUMORE_COLLEGIO)
    out={}
    for c in('camera','senato'):
        A=np.zeros((n,g+1),int);tn=0
        for nome,v in SPECIALI[c].items():
            X=gruppi(v);a=np.minimum(X.argmax(1),g);A[np.arange(n),a]+=1
            if nome!="Valle d'Aosta":tn=tn+X
        if c=='camera':s=G.resti(tn,3)[0];A[:,:g]+=s[:,:g];A[:,g]+=s[:,g:].sum(1)
        E=np.zeros((n,g+1),int)
        for v in SPECIALI['estero_'+c]:s=G.resti(gruppi(v),4)[0];E[:,:g]+=s[:,:g];E[:,g]+=s[:,g:].sum(1)
        out[c]=(A,E)
    return out
def corri(m,L,scen,leggi,t,giorni,R,n=N,seme=2027):
    """{legge: risultati} per uno scenario. Le stesse elezioni simulate per tutte le leggi: le differenze dipendono solo dalla legge"""
    nomi=list(scen['coalizioni']);di={l:i for i,(c,v) in enumerate(scen['coalizioni'].items()) for l in v};coal=np.array([di[l] for l in L]);bl=[BLOCCO.get(l,l) for l in L];rng=np.random.default_rng(seme);out={k:[] for k in leggi}
    w=np.array(R['voti'],float).sum()
    for _ in range(n//PEZZO):
        PC,PS=voti(m,bl,t,giorni,PEZZO,rng);sp=speciali(PC,L,coal,nomi,rng);V=per_regione(PS,L,R,rng);at=R['aosta_trentino']
        # il voto nazionale comprende Valle d'Aosta e Trentino-Alto Adige (circa il 2%): la' le liste nazionali valgono di meno, per via degli autonomisti
        AT=PC[:,:-1]*np.array([at['indici'].get(l,.7) for l in L])*at['voti']/100;TA=at['voti']-AT.sum(1);tot=w+at['voti']
        VC=np.maximum(0,PC[:,:-1]/100*tot-AT);TC=tot-VC.sum(1)-AT.sum(1)
        VR=V[:,:,:-1];TS=V[:,:,-1].sum(1)+TA
        for k in leggi:
            o=G.assegna(VC,VR,coal,G.regole(k),sp['camera'][0][:,:-1],sp['senato'][0][:,:-1],TC,TS,AT,AT);g=len(nomi)
            sc=np.stack([o['camera'][:,coal==i].sum(1) for i in range(g)],1)+o['premio_camera'];ss=np.stack([o['senato'][:,coal==i].sum(1) for i in range(g)],1)+o['premio_senato']
            z=np.zeros((PEZZO,1),int);sc=np.column_stack([sc,z])+sp['camera'][0]+sp['camera'][1];ss=np.column_stack([ss,z])+sp['senato'][0]+sp['senato'][1]
            assert (sc.sum(1)==400).all() and (ss.sum(1)==200).all(),(k,sc.sum(1).min(),ss.sum(1).min())
            out[k].append(dict(PC=PC[:,:-1],sc=sc,ss=ss,premio=o['premio'],lc=o['camera'],ls=o['senato'],qc=o['quota_camera'],qs=o['quota_senato'],dentro=o['liste_camera']))
    return nomi,{k:{x:np.concatenate([d[x] for d in v]) for x in v[0]} for k,v in out.items()}
BLOCCO=dict(fdi='cdx',lega='cdx',fi='cdx',nm='cdx',pd='csx',avs='csx',pe='csx',iv='csx')   # chi si scambia voti piu' facilmente. M5S e Futuro Nazionale da soli: nelle elezioni usate per la taratura non erano in coalizione
def banda(x,d=1):q=np.quantile(x,[.05,.95]);return [round(float(np.mean(x)),d),round(float(q[0]),d),round(float(q[1]),d)]
def riassunto(nomi,L,o,campione=100):
    MC,MS=G.L['seggi']['camera']['maggioranza'],G.L['seggi']['senato']['maggioranza'];n=len(o['sc']);p=lambda x:round(100*float(np.mean(x)),1);mag=(o['sc'][:,:-1]>=MC)&(o['ss'][:,:-1]>=MS)
    r=dict(premio={c:p(o['premio']==i) for i,c in enumerate(nomi)},maggioranza={c:p(mag[:,i]) for i,c in enumerate(nomi)},nessuna=p(~mag.any(1)),
      prima={c:p(o['qc'].argmax(1)==i) for i,c in enumerate(nomi)},
      coalizioni={c:dict(voti=banda(o['qc'][:,i]),camera=banda(o['sc'][:,i],0),senato=banda(o['ss'][:,i],0)) for i,c in enumerate(nomi)}|{'altri':dict(camera=banda(o['sc'][:,-1],0),senato=banda(o['ss'][:,-1],0))},
      liste={l:dict(voti=banda(o['PC'][:,j]),camera=banda(o['lc'][:,j],0),senato=banda(o['ls'][:,j],0),entra=p(o['lc'][:,j]>0)) for j,l in enumerate(L)})
    r['premio']['nessuno']=p(o['premio']<0);a,b=nomi.index('cdx'),nomi.index('csx')
    # cento simulazioni da mostrare: ogni esito ne ha quante gliene spettano (resti piu' alti), prese a distanza regolare dal piu' favorevole al csx al piu' favorevole al cdx
    e=np.where(mag[:,a],0,np.where(mag[:,b],1,2));q=np.bincount(e,minlength=3)*campione/n;c=np.floor(q).astype(int)
    for i in np.argsort(-(q-c),kind='stable')[:campione-c.sum()]:c[i]+=1
    v=o['sc'][:,a]-o['sc'][:,b];d=[]
    for i in range(3):
        g=np.flatnonzero(e==i);g=g[np.argsort(v[g],kind='stable')];d+=list(g[((np.arange(c[i])+.5)*len(g)/max(1,c[i])).astype(int)]) if c[i] else []
    d=sorted(d,key=lambda i:v[i])
    r['campione']=[[int(o['sc'][i,a]),int(o['sc'][i,b]),int(o['ss'][i,a]),int(o['ss'][i,b]),'a' if mag[i,a] else 'b' if mag[i,b] else 'n'] for i in d]
    r['senza_premio_perche']=dict(sotto42=p((o['premio']<0)&(np.maximum(o['qc'].max(1),o['qs'].max(1))<42)),divise=p((o['premio']<0)&(o['qc'].argmax(1)!=o['qs'].argmax(1))))
    return r
def lavoro(x):
    s,sc,quando,m,L,leggi,t,g,R,n=x;nomi,o=corri(m,L,sc,leggi,t,g,R,n);return {f'{s}|{k}|{quando}':riassunto(nomi,L,o[k]) for k in leggi}
def principale(oggi,n):
    P=M.carica(D/'sondaggi.csv');cur=M.di_oggi(P,oggi.toordinal());L=[l for l in M.PARTITI if l in cur];m=np.array([max(.1,float(cur[l].media(oggi.toordinal())[0][0])) for l in L]);t=J('taratura.json');R=J('regioni.json');cal=J('calendario.json');S=J('scenari.json')
    giorni=max(0,(dt.date.fromisoformat(cal['voto'])-oggi).days);leggi=list(G.L['leggi']);out=dict(oggi=str(oggi),giorni=giorni,simulazioni=n,ultimo_sondaggio=max(str(dt.date.fromordinal(p['al'])) for p in P if p['pub']<=oggi.toordinal()),
      sondaggi=sum(p['pub']<=oggi.toordinal() for p in P),medie={l:round(float(x),2) for l,x in zip(L,m)},legge=G.L['attiva'],risultati={})
    lav=[(s,sc,q,m,L,leggi,t,g,R,n) for s,sc in S['scenari'].items() for q,g in(('voto',giorni),('oggi',0))]
    with F.ProcessPoolExecutor(min(4,os.cpu_count() or 2)) as ex:
        for x in ex.map(lavoro,lav):out['risultati'].update(x)
    for s in S['scenari']:
        r=out['risultati'][f'{s}|{G.L["attiva"]}|voto'];print(f"{s:9} premio {r['premio']} | maggioranza {r['maggioranza']} nessuna {r['nessuna']}");print('   ',{c:(v.get('voti'),v['camera'],v['senato']) for c,v in r['coalizioni'].items()})
    (D/'previsione.json').write_text(json.dumps(out,ensure_ascii=False,separators=(',',':')),encoding='utf-8')
    f=D/'registro.csv';righe={r['data']:r for r in csv.DictReader(f.open(encoding='utf-8'))} if f.exists() else {};b=out['risultati'][f"{S['base']}|{G.L['attiva']}|voto"]
    righe[str(oggi)]=dict(data=str(oggi),legge=G.L['attiva'],premio_cdx=b['premio']['cdx'],premio_csx=b['premio']['csx'],magg_cdx=b['maggioranza']['cdx'],magg_csx=b['maggioranza']['csx'],nessuna=b['nessuna'],voti_cdx=b['coalizioni']['cdx']['voti'][0],voti_csx=b['coalizioni']['csx']['voti'][0])
    with f.open('w',newline='',encoding='utf-8') as x:w=csv.DictWriter(x,list(next(iter(righe.values()))),lineterminator='\n');w.writeheader();w.writerows(righe[k] for k in sorted(righe))
    return out
def prova():
    """prima di ogni politica dal 2006: probabilita' del premio con la legge nuova, con errori stimati sulle altre elezioni, contro la ricostruzione"""
    R=[dict(r,giorni=int(r['giorni']),media=float(r['media']),grezza=float(r['grezza']),risultato=float(r['risultato'])) for r in csv.DictReader((D/'errori_storici.csv').open(encoding='utf-8'))];ric={str(x['anno']):x for x in J('ricostruzione.json')};rng=np.random.default_rng(7);out=[];leg=J('taratura.json')['legame']
    for d in sorted({r['data'] for r in R}):
        if d[:4] not in ric:continue
        a,b=T.stima([r for r in R if r['data']!=d]);diff=.15 if d>'2021' else .6    # prima del 2021 al Senato si votava da 25 anni: le due Camere potevano differire di piu'
        for g in T.DISTANZE:
            v=[r for r in R if r['data']==d and r['giorni']==g]
            if not v:continue
            bl=[r['blocco'] for r in v];S=T.estrai(np.array([r['media'] for r in v]),bl,a,b,g,leg,20000,rng);noti=sorted(set(bl));C=np.stack([S[:,[j for j,x in enumerate(bl) if x==k]].sum(1) for k in noti],1);Z=C+rng.standard_normal(C.shape)*diff
            i,j=C.argmax(1),Z.argmax(1);si=(i==j)&(C.max(1)>=42)&(Z.max(1)>=42);p={k:float(np.mean(si&(i==noti.index(k)))) if k in noti else 0. for k in('cdx','csx')};p['nessuno']=1-p['cdx']-p['csx']
            med={k:sum(r['media'] for r in v if r['blocco']==k) for k in noti};cima=max(med,key=med.get);secco=cima if med[cima]>=42 else 'nessuno';vero=ric[d[:4]]['premio'] or 'nessuno';bri=lambda q:sum((q.get(k,0)-(k==vero))**2 for k in('cdx','csx','nessuno'))
            out.append(dict(data=d,giorni=g,p={k:round(100*x,1) for k,x in p.items()},vero=vero,medie={k:round(x,1) for k,x in med.items() if k in('cdx','csx')},brier=round(bri(p),3),brier_secco=round(bri({secco:1}),3)));print(d,g,out[-1]['p'],'->',vero,'| secco',secco)
    m=lambda k:round(float(np.mean([np.mean([r[k] for r in out if r['data']==d]) for d in {r['data'] for r in out}])),3)
    x=dict(casi=out,brier=m('brier'),brier_secco=m('brier_secco'),brier_ignoranza=round(2/3,3));print({k:v for k,v in x.items() if k!='casi'});(D/'prova_legge.json').write_text(json.dumps(x,ensure_ascii=False),encoding='utf-8')
if __name__=='__main__':
    for x in(sys.stdout,sys.stderr):x.reconfigure(encoding='utf-8')
    a=argparse.ArgumentParser();a.add_argument('--oggi');a.add_argument('--prova',action='store_true');a.add_argument('--n',type=int,default=N);a=a.parse_args()
    prova() if a.prova else principale(dt.date.fromisoformat(a.oggi) if a.oggi else dt.date.today(),a.n)
