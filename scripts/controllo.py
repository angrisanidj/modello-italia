#!/usr/bin/env python3
"""Come sta andando il modello, per il pannello riservato (scripts/pannello.py). Non cambia nulla nella previsione: misura e avvisa.

Due domande diverse, da non mescolare:
1. chi anticipa meglio i SONDAGGI (verifica, giudizio): ogni sondaggio si confronta con cio' che quattro modi di leggere i sondaggi si aspettavano
   GIORNI giorni prima del suo inizio, con i soli sondaggi gia' pubblicati. L'abitudine dell'istituto e' tolta a tutti allo stesso modo.
   La correzione per gli errori passati qui non c'e' apposta: serve a prevedere il voto, che i sondaggi sbagliano, e contro i sondaggi perderebbe sempre;
2. quanto cambia la PREVISIONE con un altro metodo (varianti): la stessa simulazione, con stime di partenza diverse. Chi aveva ragione lo dira' il voto.

Sondaggi vicini vedono la stessa campagna: il margine del caso si calcola tra blocchi di GIORNI giorni, al 95% e corretto per i tre confronti. Sotto
MIN_SONDAGGI o MIN_BLOCCHI nessuna indicazione. Soglie degli avvisi scritte prima di guardare i numeri. ric=1: riga ricostruita dopo, non prevista allora."""
import concurrent.futures as F,csv,datetime as dt,json,os
import calendario as CAL,media as M,segnali as SG,simula as S
import numpy as np
D=M.D;INIZIO=dt.date(2026,7,1);GIORNI=14;MINIMO=3.;MIN_SONDAGGI=15;MIN_BLOCCHI=4
T95=(0,38.19,7.65,4.86,3.96,3.53,3.29,3.13,3.02,2.93,2.87,2.82,2.78,2.75,2.72,2.69)
METODI=dict(stima='La nostra stima, senza la correzione per il voto',curva='La nostra media, da sola',ultimi='Media semplice degli ultimi cinque sondaggi',ferma='Metà e metà, senza seguire il movimento')
VARIANTI=dict(ufficiale='Previsione ufficiale',senza='Senza la correzione per gli errori passati',libera='Con la correzione che sposta anche le coalizioni',ultimi='Media semplice degli ultimi cinque sondaggi',onda='Con una spinta ai partiti in crescita',governo='Con il recupero di chi governa',cinque='La regola usata fino al 24 dicembre 2026')
# quando il metodo ufficiale cambia si cambia METODO: il pannello rifa' da solo le parti ricostruite (nuovo_metodo) e lascia com'erano quelle pubblicate allora. CAMBI finisce nella pagina
METODO='2026-12-24.2'                                                         # il secondo cambiamento dello stesso giorno
CAMBI=[dict(data='2026-12-24',testo='Corretti due errori nel calcolo del Senato e cambiato il metodo: al posto degli ultimi cinque sondaggi conta l’ultimo di ogni istituto, la correzione per gli errori passati è più forte, il movimento degli ultimi tre mesi sposta i partiti ma non il totale delle coalizioni, le forchette sono più larghe e gli errori di PD e Movimento 5 Stelle tendono a essere opposti. Le date ricostruite usano già queste regole; quelle pubblicate prima restano com’erano.')]
# due modelli ombra: provati sul passato e non adottati (confronto.py, 23 dicembre 2026), si seguono solo nel pannello. onda: +20% della crescita dall'ultima elezione nazionale,
# per chi e' sopra il 3%. governo: tra 90 e 180 giorni dal voto il distacco si e' spostato in media di 2,8 punti verso chi governava (8 elezioni): meta' a chi governa, meta' tolta all'altra area
ONDA=.2;GOVERNO=('fdi','lega','fi','nm');RECUPERO=2.8;QUANDO=(90,180)
def ombre(L,m,b,giorni):
    pr={r['id']:r['risultato'] for r in max((e for e in J('elezioni.json')),key=lambda e:e['data'])['liste']};o=np.array([y+ONDA*max(0,y-pr[l]) if y>=3 and pr.get(l) else y for l,y in zip(L,b)]);out=dict(onda=o)
    if QUANDO[0]<=giorni<=QUANDO[1]:
        g=np.array(m,float)
        for i,s in((np.array([l in GOVERNO for l in L]),1),(np.array([M.area(l,S.AREA.get(l))=='csx' for l in L]),-1)):g[i]*=1+s*RECUPERO/2/g[i].sum()
        out['governo']=g
    return out
def J(n):return json.loads((D/n).read_text(encoding='utf-8'))
def nome(l):return dict(fdi='Fratelli d’Italia',pd='Partito Democratico',m5s='Movimento 5 Stelle',fi='Forza Italia',avs='Alleanza Verdi e Sinistra',fn='Futuro Nazionale',lega='Lega',az='Azione',iv='Italia Viva',pe='+Europa',nm='Noi Moderati').get(l,l.replace('-',' ').capitalize())
def it(x,d=1,segno=False):
    s=f'{abs(x):.{d}f}'.replace('.',',');return ('+' if x>0 else '−' if x<0 else '')+s if segno else ('−' if x<0 else '')+s
ultimi5=M.ultimi5
# ---------- 1. sondaggi nuovi contro attese ----------
def attese(a):
    """le righe di tutti i sondaggi con lo stesso giorno di partenza g: le curve si calcolano una volta sola"""
    P,g,nuovi=a;prima=[p for p in P if p['pub']<=g];K={}
    for l in M.PARTITI:
        O=[(p,p['y'][l]) for p in prima if l in p['y']]
        if len(O)<8 or max(p['al'] for p,_ in O)<g-45:continue
        k=M.curva(O);m,e=k.media(g);u=ultimi5(O);c=float(m[0]);f,s=M.letture(k,O,g);K[l]=(k,float(e[0]),dict(stima=s,curva=max(.1,c),ultimi=u,ferma=f))
    for (_,_,v),x in zip(K.values(),M.partenza([(v['ferma'],v['stima']) for _,_,v in K.values()],[M.area(l,S.AREA.get(l)) for l in K]) if K else []):v['stima']=float(x)
    out=[]
    for p in nuovi:
        r={}
        for l,(k,e,v) in K.items():
            if l not in p['y']:continue
            h,eh=k.istituto(p['ist']);rw,_,ext=k.par;m=max(.1,v['stima']+h);sd=((10*M.scala(max(m,.5)))**2/p['n']+p['passo']**2/12+(ext*k.k)**2+e*e+eh*eh+(rw*k.k)**2*max(0,p['t']-g))**.5
            r[l]=[p['y'][l],*(round(max(.1,v[q]+h),2) for q in METODI),round(sd,2)]
        if len(r)>=5:out.append(dict(id=p['id'],ist=p['nome'],al=str(dt.date.fromordinal(p['al'])),pub=str(dt.date.fromordinal(p['pub'])),y=r))
    return out
def nuovo_metodo(A):
    """se dall'ultimo giro e' cambiato il metodo, toglie cio' che era ricostruito, che verra' rifatto con le regole di oggi. Le righe nate in diretta non si toccano"""
    if A.get('metodo')==METODO:return A
    A['nato']=max([A.get('nato','')]+[r['pub'] for r in A['verifica'] if r['ric']]);A['verifica']=[r for r in A['verifica'] if not r['ric']];v=[r for r in A['storia'] if r['ric']];A['metodo']=METODO
    if v:
        with F.ProcessPoolExecutor(min(6,os.cpu_count() or 2)) as ex:n=[dict(r,ric=1) for r in ex.map(varianti,[(dt.date.fromisoformat(r['data']),5000,()) for r in v])]
        A['storia']=sorted(n+[r for r in A['storia'] if not r['ric']],key=lambda r:r['data'])
    return A
def verifica(righe,oggi,ex,nato=''):
    """le righe gia' in archivio non si ricalcolano; ric=1 se il sondaggio e' uscito prima che il pannello esistesse (nato)"""
    P=[p for p in M.carica(D/'sondaggi.csv') if p['pub']<=oggi.toordinal()];gia={r['id'] for r in righe};g={}
    for p in P:
        if p['al']>=INIZIO.toordinal() and p['id'] not in gia:g.setdefault(int(2*p['t']-p['al'])-GIORNI,[]).append(p)
    nuove=[r for x in ex.map(attese,[(P,k,v) for k,v in sorted(g.items())]) for r in x];prima=not righe and not nato
    nato=max([nato]+[x['pub'] for x in righe if x['ric']])
    for r in nuove:r['ric']=int(prima or r['pub']<=nato)
    return sorted(righe+nuove,key=lambda r:(r['al'],r['id']))
def errore(r,i):
    v=[abs(x[0]-x[1+i]) for x in r['y'].values() if x[1]>=MINIMO];return float(np.mean(v)) if len(v)>=4 else None
def giudizio(righe):
    X=[(r,[errore(r,i) for i in range(len(METODI))]) for r in righe];X=[(r,e) for r,e in X if e[0] is not None];n=len(X)
    if not n:return dict(sondaggi=0,stato='pochi',metodi=[],giorni=GIORNI,minimo=[MIN_SONDAGGI,MIN_BLOCCHI*GIORNI//7])
    E=np.array([e for _,e in X]);t=np.array([dt.date.fromisoformat(r['al']).toordinal() for r,_ in X]);W=(t.max()-t)//GIORNI;u=np.unique(W);out=[]
    for i,(k,no) in enumerate(METODI.items()):
        d=E[:,i]-E[:,0];m=float(d.mean());q=[(d[W==w]-m).sum() for w in u];b=len(u);mar=(sum(x*x for x in q)*b/max(1,b-1))**.5/n*T95[min(b-1,len(T95)-1)] if i and b>1 else 0.
        out.append(dict(id=k,nome=no,errore=round(float(E[:,i].mean()),3),differenza=round(m,3),margine=round(float(mar),3),meglio=int((d<0).sum())))
    meglio=min(out[1:],key=lambda x:x['differenza']);pochi=n<MIN_SONDAGGI or len(u)<MIN_BLOCCHI
    stato='pochi' if pochi else 'altro' if meglio['differenza']<-meglio['margine'] else 'stima' if all(x['differenza']>x['margine'] for x in out[1:]) else 'pari'
    d=[abs(x[0]-x[1])<=1.645*x[-1] for r,_ in X for x in r['y'].values() if x[1]>=MINIMO];return dict(sondaggi=n,ricostruiti=sum(r['ric'] for r,_ in X),dal=min(r['al'] for r,_ in X),stato=stato,migliore=meglio['id'],metodi=out,dentro=round(100*float(np.mean(d)),1),giorni=GIORNI,minimo=[MIN_SONDAGGI,MIN_BLOCCHI*GIORNI//7])
# ---------- 2. la stessa previsione con altre stime di partenza ----------
def vecchia(P,L,t,oggi):
    """la stima ufficiale fino al 24 dicembre 2026: ultimi cinque sondaggi, correzione piu' debole, movimento che sposta anche i totali"""
    o=oggi.toordinal();b=[]
    for l in L:O=[(p,p['y'][l]) for p in P if l in p['y']];b.append(M.letture(M.curva(O),O,o,ultimi5)[1])
    return M.nelle_aree([M.con_memoria(y,list(t['memoria'].get(l,{}).values()),4) for l,y in zip(L,b)],b,[M.area(l,S.AREA.get(l)) for l in L])
def scatto(P,L,oggi):
    """la sentinella: di quanto il distacco (Campo Largo meno centrodestra) sarebbe diverso leggendo gli ultimi cinque sondaggi al posto dell'ultimo di ogni istituto, a parita' di tutto il resto.
    Non si usa la differenza dalla regola di prima: quella comprende anche il movimento dei 90 giorni sui totali, che resta fermo per mesi e non dice se i sondaggi corrono"""
    o=oggi.toordinal();s=0.
    for l in L:
        k={'csx':1,'cdx':-1}.get(M.area(l,S.AREA.get(l)),0)
        if k:O=[(p,p['y'][l]) for p in P if l in p['y']];s+=k*M.RECENTI*(ultimi5(O)-M.recenti(O,o))
    return s
def varianti(x):
    """{variante: {p: [cdx, csx, nessuna], v: [voti cdx, voti csx], liste}} per la data del voto usata in pagina, alleanze di base, legge in vigore"""
    oggi,n,solo=x;P,L,m,medie,b=S.dati(oggi);t=J('taratura.json');sc=J('scenari.json');sc=sc['scenari'][sc['base']];sc=dict(sc,coalizioni={k:w for k,v in sc['coalizioni'].items() for w in [[l for l in v if l in L]] if w})
    lib=np.array([M.con_memoria(y,list(t['memoria'].get(l,{}).values())) for l,y in zip(L,b)]);ul=np.array([ultimi5([(p,p['y'][l]) for p in P if l in p['y']]) for l in L]);out={};q,g=next(iter(CAL.date(CAL.leggi(),oggi).items()));tv=dict(t,a=t['a']/t['larghezza'],b=t['b']/t['larghezza'],opposti=0)
    for k,v in dict(ufficiale=m,senza=b,libera=lib,ultimi=ul,**ombre(L,m,b,g),cinque=vecchia(P,L,t,oggi) if 'cinque' not in solo else None).items():
        if k in solo:continue
        nomi,o=S.corri(v,L,sc,[S.G.L['attiva']],tv if k=='cinque' else t,g,J('regioni.json'),n);o=o[S.G.L['attiva']];vo=[float(o['qc'][:,nomi.index(c)].mean()) for c in('cdx','csx')];out[k]=dict(p=list(S.accordo(*(round(z,1) for z in S.esiti(nomi,o)),*vo,n)[:3]),v=[round(z,1) for z in vo],liste={l:round(float(y),2) for l,y in zip(L,v)})
    return dict(data=str(oggi),quando=q,var=out,scatto=round(scatto(P,L,oggi),2))
def di_oggi(oggi):
    """la riga ufficiale e' quella pubblicata, non un secondo calcolo"""
    V=J('previsione.json');r=varianti((oggi,10000,('ufficiale',)));q=r['quando'];x=V['risultati'][f"{J('scenari.json')['base']}|{V['legge']}|{q}"];r['var']=dict(ufficiale=dict(p=[x['maggioranza']['cdx'],x['maggioranza']['csx'],x['nessuna']],v=[x['coalizioni'][c]['voti'][0] for c in('cdx','csx')],liste=V['partenza']),**r['var']);return dict(r,ric=0)
def ricostruisci(oggi):
    v=[oggi-dt.timedelta(7*i) for i in range(1,200)];v=[d for d in v if d>=INIZIO]
    with F.ProcessPoolExecutor(min(6,os.cpu_count() or 2)) as ex:return [dict(r,ric=1) for r in ex.map(varianti,[(d,5000,()) for d in reversed(v)])]
def completa(storia):
    """aggiunge alle date gia' in archivio i modelli nati dopo, con i soli sondaggi noti allora; quelli gia' salvati non si toccano. r['dopo']: i modelli aggiunti cosi'"""
    m=[r for r in storia if {'onda','cinque'}-set(r['var'])]
    if m:
        with F.ProcessPoolExecutor(min(6,os.cpu_count() or 2)) as ex:
            for r,x in zip(m,ex.map(varianti,[(dt.date.fromisoformat(r['data']),5000,tuple(r['var'])) for r in m])):
                n=[k for k in x['var'] if k not in r['var']];r['var'].update({k:x['var'][k] for k in n});r['dopo']=sorted({*r.get('dopo',[]),*n})
    return storia
# ---------- 3. avvisi ----------
TESTA=6;SALTO=10;STRANO=3.;FERMI=10
SENTINELLA,PER=.5,5                                                            # limiti scritti il 24 dicembre 2026: da luglio non sarebbe mai scattata (differenza media 0,2 punti, massima 0,8 per pochi giorni)
def vince(p):return 'testa a testa' if abs(p[0]-p[1])<=TESTA else 'il centrodestra' if p[0]>p[1] else 'il Campo Largo'
def avvisi(oggi,righe,storia,g):
    """livello: 'int' da guardare subito, 'att' da tenere d'occhio, 'ok' informazione"""
    A=[];vecchie=[r for r in storia if (oggi-dt.date.fromisoformat(r['data'])).days>=7][-1:];u=storia[-1]['var'];q=u['ufficiale']['p'];giorno=lambda d:(oggi-dt.date.fromisoformat(d)).days
    for k in('senza','libera','ultimi'):
        p=u[k]['p'];s=max(abs(p[0]-q[0]),abs(p[1]-q[1]))
        diversa=lambda w:vince(w[k]['p'])!=vince(w['ufficiale']['p']) or max(abs(w[k]['p'][i]-w['ufficiale']['p'][i]) for i in(0,1))>=SALTO
        nota=bool(vecchie) and diversa(vecchie[0]['var'])                     # c'era gia' una settimana fa: si ricorda, non si grida ogni giorno
        if diversa(u):A.append(dict(livello='ok' if nota else 'int' if vince(p)!=vince(q) and s>=SALTO else 'att',titolo='Differenza tra metodi già nota' if nota else 'Da questa settimana un altro metodo dà un risultato diverso',testo=f"{VARIANTI[k]}: {it(p[1],0)} simulazioni su 100 al Campo Largo e {it(p[0],0)} al centrodestra; l’ufficiale dice {it(q[1],0)} e {it(q[0],0)}. Il risultato dipende dal metodo, non solo dai sondaggi.",fare='Guarda la scheda Modelli per capire che cosa cambia. Se scrivi della previsione, di’ che il risultato dipende anche dal metodo.'))
    v=[r for r in storia if giorno(r['data'])>=7]
    if v:
        w=v[-1]['var']['ufficiale']['p'];s=q[1]-w[1];z=q[0]-w[0]
        if max(abs(s),abs(z))>=SALTO:A.append(dict(livello='att',titolo='La previsione si è mossa in fretta',testo=f"Dal {v[-1]['data'][8:]}/{v[-1]['data'][5:7]} il Campo Largo è passato da {it(w[1],0)} a {it(q[1],0)} simulazioni su 100, il centrodestra da {it(w[0],0)} a {it(q[0],0)}.",fare='Nella scheda Oggi guarda quali partiti si sono mossi, poi nella scheda Sondaggi se lo dicono più istituti o uno solo.'))
    for r in righe:
        if giorno(r['pub'])>14:continue
        for l,x in r['y'].items():
            z=(x[0]-x[1])/x[-1]
            if x[1]>=MINIMO and abs(z)>=STRANO:A.append(dict(livello='att',titolo=f"{r['ist']} si stacca su {nome(l)}",testo=f"Nel sondaggio chiuso il {r['al'][8:]}/{r['al'][5:7]} è al {it(x[0])}%; ci aspettavamo {it(x[1])}%, già contando le abitudini dell’istituto.",fare='Controlla che il dato sia giusto alla fonte. Un caso isolato pesa poco nella media: non serve fare altro.'))
    # gli ultimi cinque sondaggi si muovono subito, la previsione con qualche giorno di calma: se per PER giorni di fila restano lontane, forse qualcosa si muove davvero
    d=[r['scatto'] for r in storia if giorno(r['data'])<PER+2 and 'scatto' in r and not r['ric']][-PER:]
    if len(d)==PER and (min(d)>SENTINELLA or max(d)<-SENTINELLA):A.append(dict(livello='att',titolo='I sondaggi si muovono più in fretta della previsione',testo=f"Da {PER} giorni gli ultimi cinque sondaggi, da soli, vedono il {'Campo Largo' if d[-1]>0 else 'centrodestra'} più avanti di {it(abs(d[-1]))} punti nel distacco rispetto all’ufficiale.",fare='Se lo dicono più istituti, la previsione si sposterà da sola nei prossimi giorni. Se succede spesso, chiedi di rivedere quanto in fretta reagisce il metodo.'))
    ult=max((r['pub'] for r in righe),default=None)
    if ult and giorno(ult)>FERMI:A.append(dict(livello='att',titolo='Nessun sondaggio nuovo',testo=f'L’ultimo è uscito {giorno(ult)} giorni fa: la previsione vale quanto valeva allora.',fare='Nelle feste è normale. Altrimenti controlla che doppiacifra si legga ancora.'))
    if g['stato']=='altro':A.append(dict(livello='int',titolo='Un altro metodo anticipa meglio i sondaggi',testo=f"{METODI[g['migliore']]}: la differenza supera il margine del caso. Prima di cambiare, rifare la prova sulle elezioni passate.",fare='Chiedi di rifare la prova sul passato con questo metodo. Si cambia solo se migliora anche lì.'))
    if g['sondaggi']>=MIN_SONDAGGI and g['dentro']<80:A.append(dict(livello='int',titolo='Margini troppo stretti',testo=f"Solo {it(g['dentro'],0)} valori su 100 sono caduti nel margine che doveva contenerne 90.",fare='Chiedi di ricontrollare la taratura: la previsione potrebbe essere troppo sicura di sé.'))
    return sorted(A,key=lambda a:('int','att','ok').index(a['livello']))
# ---------- 4. a che punto siamo per la previsione finale, e i segnali di svolta ----------
VICINO,NUOVI,DENTRO=60,40,85
def condizioni(oggi,righe,u,av):
    """[dict(ok, testo, ora)]: che cosa deve essere vero prima di pubblicare «Il risultato che prevediamo». Decide Daniele, qui si controlla soltanto. u: le varianti di oggi, av: gli avvisi"""
    c,f=CAL.leggi(),J('finale.json');g=CAL.date(c,oggi).get('voto',0);T=min(J('test.json')['distanze'],key=lambda x:abs(x['giorni']-g));q=100*T['dentro_liste']
    N=[abs(x[0]-x[1])<=1.645*x[-1] for r in righe if not r['ric'] for x in r['y'].values() if x[1]>=MINIMO];n=sum(not r['ric'] for r in righe);d=100*float(np.mean(N)) if N else 0.
    e={k:vince(u[k]['p']) for k in('ufficiale','senza','libera','ultimi')};altri=[k for k in e if e[k]!=e['ufficiale']]
    return [dict(ok=c['ufficiale'],testo='La data del voto è ufficiale',ora='' if c['ufficiale'] else 'per ora è un’ipotesi'),
        dict(ok=f['legge_certa'],testo='La legge elettorale è certa',ora='' if f['legge_certa'] else f['perche_legge']),
        dict(ok=f['alleanze_certe'],testo='Le alleanze sono definitive',ora='' if f['alleanze_certe'] else f['perche_alleanze']),
        dict(ok=g<=VICINO,testo=f'Mancano al massimo {VICINO} giorni al voto',ora=f'ora {g}'),
        dict(ok=q>=DENTRO,testo=f'Nelle elezioni passate, a questa distanza, almeno {DENTRO} liste su 100 sono finite nella forchetta',ora=f'ora {it(q,0)}'),
        dict(ok=n>=NUOVI and d>=DENTRO,testo=f'Almeno {NUOVI} sondaggi nuovi confrontati, con {DENTRO} valori su 100 nel margine',ora=f'ora {n}'+(f', con {it(d,0)} valori su 100' if n else ': quelli prima del pannello sono ricostruiti e non contano')),
        dict(ok=not altri,testo='I modelli principali indicano lo stesso esito',ora='' if not altri else 'non ancora: con l’ufficiale '+{'testa a testa':'è un testa a testa'}.get(e['ufficiale'],'è avanti '+e['ufficiale'])+f', con altri {len(altri)} no' if len(altri)>1 else 'non ancora: uno dà un esito diverso'),
        dict(ok=not any(a['livello']=='int' for a in av),testo='Nessun avviso da guardare subito',ora='')]
def svolte(storia,gia,oggi,ex):
    """{data: [segnali]} per ogni data dell'archivio, con cio' che si sapeva allora; le date gia' controllate non si rifanno. E il movimento degli ultimi 30 giorni"""
    m=[r['data'] for r in storia if r['data'] not in gia and r['data']!=str(oggi)];gg=lambda d:dt.date.fromisoformat(d).toordinal();O=oggi.toordinal()
    ora,prima,*v=ex.map(SG.passo,[('nota',O),('nota',O-SG.GIORNI),*(('trova',gg(d)) for d in m)]);S_=lambda q:[dict(s,prima=round(s['prima'],1),ora=round(s['ora'],1)) for s in q]
    out={**gia,**{d:S_(x) for d,x in zip(m,v)},str(oggi):S_(SG.trova(ora,prima,SG.area))};R=lambda x:{k:round(y,2) for k,y in x.items()}
    return out,dict(ora=R(ora),prima=R(prima),aree=[R(SG.aree(x,SG.area)) for x in(prima,ora)],giorni=SG.GIORNI,prova=J('segnali.json'))
def istituti(righe,oggi):
    """ultimi 90 giorni: quanto si scosta ogni istituto da cio' che ci si aspettava da lui, e verso quale area pende di solito"""
    e={}
    for r in csv.DictReader((D/'effetti_istituto.csv').open(encoding='utf-8')):
        a=M.area(r['partito'],S.AREA.get(r['partito']))
        if a:e.setdefault(r['istituto'],dict(cdx=0.,csx=0.))[a]+=float(r['effetto'])
    out=[]
    for n in sorted({r['ist'] for r in righe}):
        v=[x for r in righe if r['ist']==n and (oggi-dt.date.fromisoformat(r['al'])).days<=90 for x in [errore(r,0)] if x is not None]
        if v:out.append(dict(nome=n,sondaggi=len(v),errore=round(float(np.mean(v)),2),pende=round(e[n]['csx']-e[n]['cdx'],1) if n in e else None))
    return sorted(out,key=lambda x:-x['sondaggi'])
