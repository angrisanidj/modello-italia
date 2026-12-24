#!/usr/bin/env python3
"""Dai sondaggi ai seggi: molte elezioni simulate, ognuna con un errore possibile dei sondaggi, contate con la legge.

Per ogni scenario di alleanze (dati/scenari.json), ogni legge (dati/legge.json) e ogni data (le ipotesi di dati/calendario.json, e 'se si votasse oggi'):
1. stima di partenza dai sondaggi di oggi (media.partenza, con_memoria e nelle_aree) + errore storico (taratura.py), tanto piu' grande quanto piu' il voto e' lontano;
2. voto del Senato = voto della Camera piu' una differenza piccola (dal 2021 votano le stesse persone);
3. voti per regione con gli indici di regioni.py;
4. Valle d'Aosta, Trentino-Alto Adige ed Estero: voti 2022 spostati quanto si e' spostata l'Italia (dati/speciali.json);
5. seggi con legge.py.
Gli elettori non cambiano idea quando cambiano le alleanze: e' la semplificazione piu' forte, ed e' scritta nella pagina.

Scrive dati/previsione.json. Con --prova scrive dati/prova_legge.json: che cosa avrebbe detto il modello prima delle politiche 2006-2022 sul premio della legge nuova."""
import argparse,concurrent.futures as F,csv,datetime as dt,json,os,sys
import numpy as np
import calendario as CAL,legge as G,media as M,taratura as T
D=G.D;N=20000;PEZZO=2500;REG=G.REGIONI
J=lambda f:json.loads((D/f).read_text(encoding='utf-8'))
SENATO=.05                                                                      # differenza Camera-Senato, sulle radici (se ne usa meta': 0,025, cioe' 0,22 punti per una lista al 20%). Nel 2022, unica elezione con gli stessi elettori nelle due Camere,
                                                                                # lo scarto e' stato 0,024 tra tutte le liste e 0,013 tra quelle sopra il 4%. Fino al 24 dicembre 2026 era .10 per uno scambio di unita'
SPECIALI=J('speciali.json');RUMORE_COLLEGIO=.10

def voti(m,bl,t,giorni,n,rng):
    """[n, liste+1] quote Camera e Senato che sommano a 100; l'ultima colonna e' chi non e' in elenco"""
    S=T.estrai(m,bl,t['a'],t['b'],giorni,t['legame'],n,rng,t['opposti'],True);altri=max(.5,100-m.sum());S=np.column_stack([S,T.estrai(np.array([altri]),['altri'],t['a'],t['b'],giorni,0,n,rng,0,True)])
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
        PC,PS=voti(m,bl,t,giorni,PEZZO,rng);sp=speciali(PC,L,coal,nomi,rng);at=R['aosta_trentino']
        # il voto nazionale comprende Valle d'Aosta e Trentino-Alto Adige (circa il 2%): la' le liste nazionali valgono di meno, per via degli autonomisti
        AT=PC[:,:-1]*np.array([at['indici'].get(l,.7) for l in L])*at['voti']/100;TA=at['voti']-AT.sum(1);tot=w+at['voti']
        VC=np.maximum(0,PC[:,:-1]/100*tot-AT);TC=tot-VC.sum(1)-AT.sum(1)
        # anche al Senato si tolgono prima i voti di quelle due regioni: nelle altre 18 le quote sono quelle che, sommate a loro, danno il totale nazionale
        V=per_regione(100*(PS/100*tot-np.column_stack([AT,TA]))/w,L,R,rng)
        VR=V[:,:,:-1];TS=V[:,:,-1].sum(1)+TA
        for k in leggi:
            o=G.assegna(VC,VR,coal,G.regole(k),sp['camera'][0][:,:-1],sp['senato'][0][:,:-1],TC,TS,AT,AT);g=len(nomi)
            sc=np.stack([o['camera'][:,coal==i].sum(1) for i in range(g)],1)+o['premio_camera'];ss=np.stack([o['senato'][:,coal==i].sum(1) for i in range(g)],1)+o['premio_senato']
            z=np.zeros((PEZZO,1),int);sc=np.column_stack([sc,z])+sp['camera'][0]+sp['camera'][1];ss=np.column_stack([ss,z])+sp['senato'][0]+sp['senato'][1]
            assert (sc.sum(1)==400).all() and (ss.sum(1)==200).all(),(k,sc.sum(1).min(),ss.sum(1).min())
            out[k].append(dict(PC=PC[:,:-1],sc=sc,ss=ss,premio=o['premio'],lc=o['camera'],ls=o['senato'],qc=o['quota_camera'],qs=o['quota_senato'],dentro=o['liste_camera'],xc=sum(sp['camera']),xs=sum(sp['senato'])))
    return nomi,{k:{x:np.concatenate([d[x] for d in v]) for x in v[0]} for k,v in out.items()}
BLOCCO=dict(fdi='cdx',lega='cdx',fi='cdx',nm='cdx',pd='csx',avs='csx',pe='csx',iv='csx')   # chi si scambia voti piu' facilmente. M5S e Futuro Nazionale da soli: nelle elezioni usate per la taratura non erano in coalizione
AREA=BLOCCO|{'sud-chiama-nord':'cdx'}                                              # entro queste aree la memoria degli errori sposta voti senza cambiare il totale (media.nelle_aree)
def banda(x,d=1):q=np.quantile(x,[.05,.95]);return [round(float(np.mean(x)),d),round(float(q[0]),d),round(float(q[1]),d)]
def decimi(conti,n):
    """percentuali con un decimale che sommano sempre a 100 (resti piu' alti)"""
    q=np.array(conti)*1000/n;c=np.floor(q+1e-9).astype(int)
    for i in np.argsort(-(q-c),kind='stable')[:1000-c.sum()]:c[i]+=1
    return [int(x)/10 for x in c]
def accordo(a,b,ness,va,vb,n):
    """(prob. cdx, prob. csx, nessuna, pari). Chi e' avanti lo dicono i voti, non arrotondati: se le probabilita' indicano l'altra coalizione per una differenza che n simulazioni non
    distinguono dal caso (tre errori standard, circa 2 punti con 20.000), le due si pubblicano uguali. Se la differenza e' piu' grande resta, perche' e' vera"""
    if (a-b)*(va-vb)>=0 or abs(a-b)>300*((a+b)/100/n)**.5:return a,b,ness,False
    x=round(10*(a+b))//2;return x/10,x/10,(1000-2*x)/10,True
def riassunto(nomi,L,o,campione=100):
    MC,MS=G.L['seggi']['camera']['maggioranza'],G.L['seggi']['senato']['maggioranza'];n=len(o['sc']);p=lambda x:round(100*float(np.mean(x)),1);mag=(o['sc'][:,:-1]>=MC)&(o['ss'][:,:-1]>=MS)
    *mg,ness=decimi([int(mag[:,i].sum()) for i in range(len(nomi))]+[int((~mag.any(1)).sum())],n)
    a,b=nomi.index('cdx'),nomi.index('csx');mg[a],mg[b],ness,pari=accordo(mg[a],mg[b],ness,*(float(o['qc'][:,i].mean()) for i in(a,b)),n)
    r=dict(distacco=round(float(o['qc'][:,b].mean()-o['qc'][:,a].mean()),3),premio={c:p(o['premio']==i) for i,c in enumerate(nomi)},pari=pari,maggioranza=dict(zip(nomi,mg)),nessuna=ness,
      prima={c:p(o['qc'].argmax(1)==i) for i,c in enumerate(nomi)},
      coalizioni={c:dict(voti=banda(o['qc'][:,i]),camera=banda(o['sc'][:,i],0),senato=banda(o['ss'][:,i],0)) for i,c in enumerate(nomi)}|{'altri':dict(camera=banda(o['sc'][:,-1],0),senato=banda(o['ss'][:,-1],0))},
      liste={l:dict(voti=banda(o['PC'][:,j]),camera=banda(o['lc'][:,j],0),senato=banda(o['ls'][:,j],0),entra=p(o['lc'][:,j]>0)) for j,l in enumerate(L)})
    r['premio']['nessuno']=p(o['premio']<0)
    # i seggi delle due coalizioni secondo l'esito: con il premio stanno in due gruppi lontani, e la media di tutte cadrebbe dove non si finisce quasi mai
    r['esiti']={k:{c:dict(camera=banda(o['sc'][g,i],0),senato=banda(o['ss'][g,i],0)) for c,i in(('csx',b),('cdx',a))} for k,g in(('csx',mag[:,b]),('cdx',mag[:,a]),('nessuno',~mag.any(1))) if g.sum()>=n/100}
    # cento simulazioni da mostrare: ogni esito ne ha quante gliene spettano (resti piu' alti), prese a distanza regolare dal piu' favorevole al csx al piu' favorevole al cdx
    e=np.where(mag[:,a],0,np.where(mag[:,b],1,2));q=np.bincount(e,minlength=3)*campione/n;c=np.floor(q).astype(int)
    for i in np.argsort(-(q-c),kind='stable')[:campione-c.sum()]:c[i]+=1
    if pari:x=int(mg[a]*campione/100+.5);c=np.array([x,x,campione-2*x])                 # alla pari anche tra i cento punti
    v=o['sc'][:,a]-o['sc'][:,b];d=[]
    for i in range(3):
        g=np.flatnonzero(e==i);g=g[np.argsort(v[g],kind='stable')];d+=list(g[((np.arange(c[i])+.5)*len(g)/max(1,c[i])).astype(int)]) if c[i] else []
    d=sorted(d,key=lambda i:v[i])
    r['campione']=[[int(o['sc'][i,a]),int(o['sc'][i,b]),int(o['ss'][i,a]),int(o['ss'][i,b]),'a' if mag[i,a] else 'b' if mag[i,b] else 'n',
        o['lc'][i].tolist(),o['ls'][i].tolist(),o['xc'][i].tolist(),o['xs'][i].tolist(),int(o['premio'][i])] for i in d]   # per l'emiciclo: seggi di ogni lista alla Camera e al Senato, eletti in Valle d'Aosta, Trentino-Alto Adige ed Estero per coalizione (l'ultimo: gli altri), chi ha il premio
    r['senza_premio_perche']=dict(sotto42=p((o['premio']<0)&(np.maximum(o['qc'].max(1),o['qs'].max(1))<42)),divise=p((o['premio']<0)&(o['qc'].argmax(1)!=o['qs'].argmax(1))))
    return r
def lavoro(x):
    s,sc,quando,m,L,leggi,t,g,R,n=x;nomi,o=corri(m,L,sc,leggi,t,g,R,n);return {f'{s}|{k}|{quando}':riassunto(nomi,L,o[k]) for k in leggi}
def esiti(nomi,o):
    """probabilita' di maggioranza in tutte e due le Camere: cdx, csx, nessuno"""
    mag=(o['sc']>=G.L['seggi']['camera']['maggioranza'])&(o['ss']>=G.L['seggi']['senato']['maggioranza']);a,b=(100*float(np.mean(mag[:,nomi.index(c)])) for c in('cdx','csx'));return [a,b,100-a-b]
# ---------- «metti alla prova»: una lista prende piu' o meno voti di quanto dicono i sondaggi, le altre cedono o guadagnano in proporzione ----------
PASSI=(-6,-3,0,3,6);MOSSE=['fdi','pd','m5s','fi','lega','avs','fn','az']
def spostata(m,j,d):
    q=m.copy();q[j]=max(.3,m[j]+d);r=(100-q[j])/(100-m[j]);q[np.arange(len(m))!=j]*=r;return q
def mossa(x):
    s,sc,quando,m,L,leggi,t,g,R,l,d=x;nomi,o=corri(spostata(m,L.index(l),d) if d else m,L,sc,leggi,t,g,R,PEZZO);return (s,quando,l,d),{k:esiti(nomi,o[k]) for k in leggi}
def griglia(S,dt_,m,L,leggi,t,R,risultati,ex):
    """{scenario|legge|quando: {lista: [[cdx, csx, nessuno] per ogni passo]}}. Bastano 2.500 simulazioni: contano le differenze, e i numeri a caso sono gli stessi per ogni passo"""
    q=dict(ex.map(mossa,[(s,sc,k,m,L,leggi,t,g,R,l,d) for s,sc in S.items() for k,g in dt_ for l,d in [(None,0)]+[(l,d) for l in MOSSE if l in L for d in PASSI if d]],chunksize=8));out={}
    for s in S:
        for k,_ in dt_:
            for le in leggi:
                r=risultati[f'{s}|{le}|{k}'];vero=np.array([r['maggioranza']['cdx'],r['maggioranza']['csx'],r['nessuna']]);z=np.array(q[s,k,None,0][le]);o={}
                for l in MOSSE:
                    if l not in L:continue
                    v=np.array([vero+(np.array(q[s,k,l,d][le])-z if d else 0) for d in PASSI]).clip(0,100);o[l]=(100*v/v.sum(1,keepdims=True)).round(1).tolist()
                out[f'{s}|{le}|{k}']=o
    return out
# ---------- se cadesse l'obbligo di raccogliere tante firme ----------
# e' una delle questioni davanti alla Corte Costituzionale: con piu' liste minori sulla scheda, quelle che non seguiamo una per una prenderebbero qualche voto in piu',
# tolto a tutti in proporzione, e il 42% del premio sarebbe piu' lontano. Quanti voti in piu' e' un'ipotesi: un punto. Stessi numeri a caso della previsione
MINORI=1
def con_minori(x):
    s,sc,quando,m,L,leggi,t,g,R,n=x;nomi,o=corri(m*(1-MINORI/m.sum()),L,sc,leggi,t,g,R,n);z={}
    for k in leggi:r=riassunto(nomi,L,o[k]);z[f'{s}|{k}|{quando}']=[r['maggioranza']['cdx'],r['maggioranza']['csx'],r['nessuna']]
    return z
# ---------- gli alleati troppo piccoli per essere seguiti uno per uno ----------
# scenari.json, "alleati": liste sondate da pochi istituti che stanno in una coalizione o ci vanno. Contarle nella previsione sul passato peggiorava la stima (revisione.py): restano un esempio,
# uguale per le due parti. Prendono i voti dei sondaggi ridotti come e' successo in passato (resa), e per ogni parte contano come una lista sola
CASI_ALLEATI={'csx':('csx',),'cdx':('cdx',),'tutti':('csx','cdx')}
def voti_alleati(P,oggi):
    o={};resa=J('revisione.json')['alleati']['resa']
    for c,v in J('scenari.json')['alleati'].items():
        s=0
        for x in v:
            O=[(p,sum(p['y'][i] for i in x['id'] if i in p['y'])) for p in P if any(i in p['y'] for i in x['id'])]
            if len({p['ist'] for p,_ in O if p['al']>=oggi-M.FINESTRA})>=2:s+=M.recenti(O,oggi)
        o[c]=dict(sondaggi=round(s,1),voti=round(s*resa,1))
    return o
def con_alleati(x):
    s,sc,quando,m,L,leggi,t,g,R,n,A=x;z={};piu=(t['a']**2+t['b']**2*g/100)*T.GL/(T.GL-2)  # di quanto l'errore sulle radici alza in media ogni lista: tolto, l'esempio vale proprio i voti che dichiara
    for caso,parti in CASI_ALLEATI.items():
        q=[c for c in parti if A[c]['voti']>0]
        if len(q)<len(parti):continue
        sc2=dict(sc,coalizioni={c:v+(['alleati-'+c] if c in q else []) for c,v in sc['coalizioni'].items()});nomi,o=corri(np.append(m,[max(.05,A[c]['voti']-piu) for c in q]),L+['alleati-'+c for c in q],sc2,leggi,t,g,R,n)
        for k in leggi:r=riassunto(nomi,L+['alleati-'+c for c in q],o[k]);z.setdefault(f'{s}|{k}|{quando}',{})[caso]=[r['maggioranza']['cdx'],r['maggioranza']['csx'],r['nessuna']]
    return z
def dati(oggi):
    P=M.carica(D/'sondaggi.csv');cur=M.di_oggi(P,oggi.toordinal());L=[l for l in M.PARTITI if l in cur];P=[p for p in P if p['pub']<=oggi.toordinal()]
    t=J('taratura.json')['memoria'];ar=[M.area(l,AREA.get(l)) for l in L];b=M.partenza([M.letture(cur[l],[(p,p['y'][l]) for p in P if l in p['y']],oggi.toordinal()) for l in L],ar);m=M.nelle_aree([M.con_memoria(x,list(t.get(l,{}).values())) for l,x in zip(L,b)],b,ar);return P,L,m,{l:float(cur[l].media(oggi.toordinal())[0][0]) for l in L},b
def registra(righe):
    """dati/registro.csv: una riga per giorno e per data del voto, con le alleanze di base e la legge in vigore. ricostruita=1: calcolata dopo, con i soli sondaggi noti quel giorno"""
    f=D/'registro.csv';v={(r['data'],r['quando']):r for r in csv.DictReader(f.open(encoding='utf-8'))} if f.exists() else {}
    for r in righe:v[r['data'],r['quando']]=r
    with f.open('w',newline='',encoding='utf-8') as x:w=csv.DictWriter(x,list(righe[0]),lineterminator='\n');w.writeheader();w.writerows(v[k] for k in sorted(v))
def riga(oggi,quando,voto,b,ricostruita=0):
    return dict(data=str(oggi),quando=quando,voto=voto,legge=G.L['attiva'],magg_cdx=b['maggioranza']['cdx'],magg_csx=b['maggioranza']['csx'],nessuna=b['nessuna'],premio_cdx=b['premio']['cdx'],premio_csx=b['premio']['csx'],voti_cdx=b['coalizioni']['cdx']['voti'][0],voti_csx=b['coalizioni']['csx']['voti'][0],ricostruita=ricostruita)
def confronta():
    """cache/griglia.json: gli spostamenti di «metti alla prova» rifatti qui, per controllare motore.js con prova_motore.mjs. Serve solo dopo un cambiamento del metodo o della legge, non ogni giorno"""
    V=J('previsione.json');oggi=dt.date.fromisoformat(V['oggi']);_,L,m,*_=dati(oggi);t=J('taratura.json');R=J('regioni.json');part={l:round(float(x),2) for l,x in zip(L,m)}
    if part!=V['partenza']:sys.exit('i sondaggi o il metodo sono cambiati dopo l\'ultima previsione: prima si lancia simula.py')
    with F.ProcessPoolExecutor(min(8,os.cpu_count() or 2)) as ex:g=griglia(J('scenari.json')['scenari'],[('voto',V['giorni']['voto'])] if 'voto' in V['giorni'] else list(V['giorni'].items()),m,L,list(G.L['leggi']),t,R,V['risultati'],ex)
    f=D.parent/'cache'/'griglia.json';f.parent.mkdir(exist_ok=True);f.write_text(json.dumps(dict(oggi=V['oggi'],partenza=part,passi=PASSI,griglia=g)),encoding='utf-8');print(len(g),'ipotesi in cache/griglia.json')
def quale(cal,k):return cal['voto'] if k=='voto' else cal['ipotesi'][k]['data']
def principale(oggi,n):
    cal=CAL.leggi();fase=CAL.fase(cal,dt.datetime.combine(oggi,dt.time(12)))
    if fase!='attiva':sys.exit(f'fase «{fase}»: nessuna previsione (vedi calendario.py)')
    P,L,m,medie,base=dati(oggi);t=J('taratura.json');R=J('regioni.json');S=J('scenari.json');leggi=list(G.L['leggi']);giorni=CAL.date(cal,oggi)
    out=dict(oggi=str(oggi),giorni=giorni,simulazioni=n,ultimo_sondaggio=max(str(dt.date.fromordinal(p['al'])) for p in P),sondaggi=len(P),medie={l:round(x,2) for l,x in medie.items()},partenza={l:round(float(x),2) for l,x in zip(L,m)},senza_memoria={l:round(float(x),2) for l,x in zip(L,base)},legge=G.L['attiva'],ordine=L,risultati={})
    quando=[*giorni.items(),('oggi',0)];lav=[(s,sc,q,m,L,leggi,t,g,R,n) for s,sc in S['scenari'].items() for q,g in quando]
    with F.ProcessPoolExecutor(min(8,os.cpu_count() or 2)) as ex:
        for x in ex.map(lavoro,lav):out['risultati'].update(x)
        minori={k:v for x in ex.map(con_minori,lav) for k,v in x.items()};A=voti_alleati(P,oggi.toordinal());alleati={k:v for x in ex.map(con_alleati,[(*x[:-1],n//2,A) for x in lav]) for k,v in x.items()}
    out['minori']=dict(piu=MINORI,risultati=minori)
    out['alleati']=dict(resa=J('revisione.json')['alleati']['resa'],voti=A,risultati=alleati)
    for s in S['scenari']:
        for k in giorni:r=out['risultati'][f'{s}|{G.L["attiva"]}|{k}'];print(f"{s:9} {k:9} maggioranza {r['maggioranza']} nessuna {r['nessuna']}",{c:(v.get('voti'),v['camera'],v['senato']) for c,v in r['coalizioni'].items() if c in('cdx','csx')})
    (D/'previsione.json').write_text(json.dumps(out,ensure_ascii=False,separators=(',',':')),encoding='utf-8')
    registra([riga(oggi,k,quale(cal,k),out['risultati'][f"{S['base']}|{G.L['attiva']}|{k}"]) for k in giorni]);return out
def passato(x):
    oggi,n=x;cal=CAL.leggi();P,L,m,*_=dati(oggi);S=J('scenari.json');sc=S['scenari'][S['base']];sc=dict(sc,coalizioni={k:[l for l in v if l in L] for k,v in sc['coalizioni'].items()});sc['coalizioni']={k:v for k,v in sc['coalizioni'].items() if v};o=[]
    for k,g in CAL.date(cal,oggi).items():
        nomi,r=corri(m,L,sc,[G.L['attiva']],J('taratura.json'),g,J('regioni.json'),n);o.append(riga(oggi,k,quale(cal,k),riassunto(nomi,L,r[G.L['attiva']]),1))
    return o
def andamento(dal,n):
    """ricostruisce una data a settimana da 'dal' a ieri. Da rilanciare se cambiano le alleanze di base, la legge, le date del voto o il metodo"""
    (D/'registro.csv').unlink(missing_ok=True);ieri=dt.date.today()-dt.timedelta(1);v=[ieri-dt.timedelta(7*i) for i in range(200)];v=[(d,n) for d in v if d>=dal];
    with F.ThreadPoolExecutor(4) as ex:righe=[r for x in ex.map(passato,v) for r in x]
    registra(righe);print(len(righe),'righe dal',dal)
def prova():
    """prima di ogni politica dal 2006: probabilita' del premio con la legge nuova, con errori stimati sulle altre elezioni, contro la ricostruzione"""
    R=[dict(r,giorni=int(r['giorni']),media=float(r['media']),grezza=float(r['grezza']),risultato=float(r['risultato'])) for r in csv.DictReader((D/'errori_storici.csv').open(encoding='utf-8'))];ric={str(x['anno']):x for x in J('ricostruzione.json')};rng=np.random.default_rng(7);out=[];tar=J('taratura.json');leg=tar['legame']
    for d in sorted({r['data'] for r in R}):
        if d[:4] not in ric:continue
        a,b=(T.LARGHEZZA*x for x in T.stima([r for r in R if r['data']!=d]));diff=.15 if d>'2021' else .6    # prima del 2021 al Senato si votava da 25 anni: le due Camere potevano differire di piu'
        for g in T.DISTANZE:
            v=[r for r in R if r['data']==d and r['giorni']==g]
            if not v:continue
            bl=[r['blocco'] for r in v];S=T.quote(np.array([r['media'] for r in v]),bl,a,b,g,leg,20000,rng,tar['opposti']);noti=sorted(set(bl));C=np.stack([S[:,[j for j,x in enumerate(bl) if x==k]].sum(1) for k in noti],1);Z=C+rng.standard_normal(C.shape)*diff
            i,j=C.argmax(1),Z.argmax(1);si=(i==j)&(C.max(1)>=42)&(Z.max(1)>=42);p={k:float(np.mean(si&(i==noti.index(k)))) if k in noti else 0. for k in('cdx','csx')};p['nessuno']=1-p['cdx']-p['csx']
            med={k:sum(r['media'] for r in v if r['blocco']==k) for k in noti};cima=max(med,key=med.get);secco=cima if med[cima]>=42 else 'nessuno';vero=ric[d[:4]]['premio'] or 'nessuno';bri=lambda q:sum((q.get(k,0)-(k==vero))**2 for k in('cdx','csx','nessuno'))
            out.append(dict(data=d,giorni=g,p={k:round(100*x,1) for k,x in p.items()},vero=vero,medie={k:round(x,1) for k,x in med.items() if k in('cdx','csx')},brier=round(bri(p),3),brier_secco=round(bri({secco:1}),3)));print(d,g,out[-1]['p'],'->',vero,'| secco',secco)
    m=lambda k:round(float(np.mean([np.mean([r[k] for r in out if r['data']==d]) for d in {r['data'] for r in out}])),3)
    x=dict(casi=out,brier=m('brier'),brier_secco=m('brier_secco'),brier_ignoranza=round(2/3,3));print({k:v for k,v in x.items() if k!='casi'});(D/'prova_legge.json').write_text(json.dumps(x,ensure_ascii=False),encoding='utf-8')
if __name__=='__main__':
    for x in(sys.stdout,sys.stderr):x.reconfigure(encoding='utf-8')
    a=argparse.ArgumentParser();a.add_argument('--oggi');a.add_argument('--prova',action='store_true');a.add_argument('--griglia',action='store_true',help='i numeri con cui prova_motore.mjs controlla motore.js');a.add_argument('--n',type=int,default=N);a.add_argument('--andamento',metavar='DAL',help='ricostruisce dati/registro.csv da questa data');a=a.parse_args()
    prova() if a.prova else confronta() if a.griglia else andamento(dt.date.fromisoformat(a.andamento),a.n) if a.andamento else principale(dt.date.fromisoformat(a.oggi) if a.oggi else dt.date.today(),a.n)
