#!/usr/bin/env python3
"""Quanto sbagliano i sondaggi italiani: stima di partenza calcolata come la nostra (media.letture, partenza, con_memoria e nelle_aree) a 16-360 giorni da ogni elezione nazionale dal 2001, contro il risultato.

Solo sondaggi gia' pubblicati quel giorno. Negli ultimi 15 giorni la legge vieta di pubblicarne: 16 e' la distanza minima possibile.
Errore sulle radici delle quote: varianza = (a^2 + b^2 * giorni/100) * LARGHEZZA^2, code di Student. a, b e il legame tra partiti dello stesso blocco ('insieme')
si stimano sempre SENZA l'elezione da prevedere, e si guarda se le bande al 90% contengono il risultato il 90% delle volte.

Scrive dati/errori_storici.csv, dati/taratura.json (valori usati dalla previsione, con tutte le elezioni) e dati/test.json (il controllo)."""
import argparse,collections as C,concurrent.futures as F,csv,datetime as dt,itertools,json,math,os,sys
import media as M
import numpy as np
Q,D=M.Q,M.D
DISTANZE=(16,30,60,90,120,150,180,240,300,360);GL=8;FINESTRA=200;MINIMI=4
# scelte il 24 dicembre 2026 con gara.py, criteri fissati prima. LARGHEZZA: con undici elezioni a e b vengono un po' piccoli, e le bande al 90% contenevano il risultato 86 volte su 100;
# allargate del 20% lo contengono 90 volte. OPPOSTI: legame tra gli errori del M5S e quelli del centrosinistra. PD e M5S hanno sbagliato in direzioni opposte in quattro elezioni su sei
# (nel 2014 quasi solo il PD, nel 2022 nessuno dei due): a forza piena il modello diventa troppo sicuro sul distacco tra i due poli, percio' se ne usa circa meta'
LARGHEZZA,OPPOSTI=1.2,-.25
# legame tra liste dello stesso blocco. Fisso dal 24 dicembre 2026: scelto dal punteggio dei soli blocchi (senza M5S) diventava -0,45, che sul distacco tra i due poli vale quanto -0,3
# ma dal 2013 contiene il risultato 78 volte su 100 invece di 85
LEGAME=-.3
def liste():return {k:v for k,v in json.loads((D/'liste_storiche.json').read_text(encoding='utf-8')).items() if k!='nota'}
def valore(y,regola):
    """'a|b+c': a se c'e', altrimenti b+c; di una somma basta la prima voce"""
    for alt in regola.split('|'):
        k=alt.split('+')
        if k[0] in y:return sum(y.get(x,0) for x in k)
def una(x):
    data,g,P=x;L=liste()[data];v=dt.date.fromisoformat(data).toordinal();T=v-g;P=[p for p in P if T-FINESTRA<=p['al'] and p['pub']<=T];ris={r['id']:r['risultato'] for e in json.loads((D/'elezioni.json').read_text(encoding='utf-8')) if e['data']==data for r in e['liste']};out=[];LE=[]
    if len(P)<MINIMI or T-max(p['al'] for p in P)>30:return out
    for l,(b,regola) in L['liste'].items():
        O=[(p,q) for p in P for q in [valore(p['y'],regola)] if q]
        rec=[(p,q) for p,q in O if p['al']>=T-45]
        if len(O)<MINIMI or len(rec)<3 or l not in ris:continue                 # lista non ancora sondata: a quella distanza non esisteva
        k=M.curva(O);LE.append(M.letture(k,O,T));ult=[q for p,q in sorted(O,key=lambda z:z[0]['al'])[-5:]]
        out.append(dict(data=data,tipo=L['tipo'],giorni=g,lista=l,blocco=b,media=0.,senza_memoria=0.,curva=round(max(.1,float(k.media(T)[0][0])),2),grezza=round(float(np.mean(ult)),2),risultato=ris[l],sondaggi=len(O)))
    if out:
        for r,m in zip(out,M.partenza(LE,[M.area(r['lista'],r['blocco']) for r in out])):r['senza_memoria']=round(float(m),2)
    return out
def memoria(R,lista,tipo,prima_di='9999'):
    """{elezione: errore medio dei sondaggi sulla lista negli ultimi 60 giorni, sulle radici}, solo elezioni dello stesso tipo e gia' avvenute"""
    d=C.defaultdict(list)
    for r in R:
        if r['lista']==lista and r['tipo']==tipo and r['data']<prima_di and r['giorni']<=M.GIORNI_MEMORIA:d[r['data']].append(r['risultato']**.5-r['senza_memoria']**.5)
    return {k:float(np.mean(v)) for k,v in d.items()}
def errori():
    P=M.carica(D/'storico.csv');lav=[]
    for e in liste():
        v=dt.date.fromisoformat(e).toordinal();p=[x for x in P if v-600<x['al']<v];lav+=[(e,g,p) for g in DISTANZE]
    with F.ProcessPoolExecutor(min(8,os.cpu_count() or 2)) as ex:R=[r for x in ex.map(una,sorted(lav,key=lambda x:x[1])) for r in x]
    R.sort(key=lambda r:(r['data'],r['giorni'],-r['risultato']))
    for r in R:r['media']=round(M.con_memoria(r['senza_memoria'],list(memoria(R,r['lista'],r['tipo'],r['data']).values())),2)
    per=C.defaultdict(list)
    for r in R:per[r['data'],r['giorni']].append(r)
    for v in per.values():
        for r,x in zip(v,M.nelle_aree([r['media'] for r in v],[r['senza_memoria'] for r in v],[M.area(r['lista'],r['blocco']) for r in v])):r['media']=round(float(x),2)
    with (D/'errori_storici.csv').open('w',newline='',encoding='utf-8') as o:w=csv.DictWriter(o,list(R[0]),lineterminator='\n');w.writeheader();w.writerows(R)
    return R
# ---------- verosimiglianza ----------
def lt(z,s):return math.lgamma((GL+1)/2)-math.lgamma(GL/2)-.5*math.log(GL*math.pi)-np.log(s)-(GL+1)/2*np.log1p((z/s)**2/GL)
def z(r):return r['risultato']**.5-r['media']**.5
def stima(R):
    """ogni elezione pesa uguale, qualunque sia il numero di liste e di distanze misurate"""
    e=np.array([z(r) for r in R]);g=np.array([r['giorni'] for r in R])/100;n=C.Counter(r['data'] for r in R);w=np.array([1/n[r['data']] for r in R]);best=None
    for a,b in itertools.product(np.arange(.10,.62,.02),np.arange(0,.62,.02)):
        q=float((w*lt(e,np.sqrt(a*a+b*b*g))).sum())
        if best is None or q>best[0]:best=(q,(round(float(a),2),round(float(b),2)))
    return best[1]
def legami(bl,rho,opposti=0):
    """quanto gli errori delle liste vanno insieme: rho nello stesso blocco, opposti tra M5S e centrosinistra. Se i valori chiesti non stanno insieme si prende la matrice possibile piu' vicina"""
    k=len(bl);K=np.eye(k)
    for i,j in itertools.combinations(range(k),2):
        if bl[i]==bl[j]:K[i,j]=K[j,i]=max(rho,-.9/max(1,bl.count(bl[i])-1))
        elif {bl[i],bl[j]}=={'m5s','csx'}:K[i,j]=K[j,i]=opposti
    e,U=np.linalg.eigh(K)
    if e.min()<.02:K=U@np.diag(np.maximum(e,.02))@U.T;s=np.sqrt(np.diag(K));K=K/np.outer(s,s)
    return K
def estrai(m,bl,a,b,g,rho,n,rng,opposti=0,coppie=False):
    """[n, liste] risultati possibili: errori sulle radici, legati tra liste (legami). coppie: a ogni estrazione segue quella con gli errori di segno contrario, cosi' il caso
    sposta meno le probabilita' a parita' di simulazioni"""
    k=len(m);q=n//2 if coppie else n;z=rng.standard_normal((q,k));x=rng.chisquare(GL,(q,1))
    if coppie:assert n%2==0;z=np.concatenate([z,-z]);x=np.concatenate([x,x])
    e=z@np.linalg.cholesky(legami(bl,rho,opposti)).T*np.sqrt(GL/x)*(a*a+b*b*g/100)**.5
    return np.maximum(0,np.sqrt(np.maximum(m,.05))+e)**2
def quote(m,bl,a,b,g,rho,n,rng,opposti=0):
    """[n, liste+1] quote che sommano a 100, come quelle della previsione (simula.voti); l'ultima colonna e' chi non e' in elenco. Ogni prova sul passato passa da qui: con le sole
    estrazioni di `estrai` la somma varia, e le forchette delle coalizioni vengono circa un quinto piu' larghe di quelle pubblicate (errore corretto il 24 dicembre 2026)"""
    S=np.column_stack([estrai(m,bl,a,b,g,rho,n,rng,opposti),estrai(np.array([max(.5,100-m.sum())]),['altri'],a,b,g,0,n,rng)]);return 100*S/S.sum(1,keepdims=True)
def controllo(R,rhos=(-.45,-.3,-.15,0,.15,.3)):
    """ogni elezione prevista con le altre dieci"""
    rng=np.random.default_rng(1);per=C.defaultdict(list)
    for r in R:per[r['data'],r['giorni']].append(r)
    date=sorted({r['data'] for r in R});par={d:stima([r for r in R if r['data']!=d]) for d in date};B={x:[] for x in rhos};L=[]
    for (d,g),v in per.items():
        a,b=(LARGHEZZA*x for x in par[d]);m=np.array([r['media'] for r in v]);bl=[r['blocco'] for r in v];ve=np.array([r['risultato'] for r in v])
        for x in rhos:
            S=quote(m,bl,a,b,g,x,20000,rng,OPPOSTI)
            for k in('cdx','csx'):
                i=[j for j,c in enumerate(bl) if c==k]
                if len(i)>1:
                    t=S[:,i].sum(1);t0=ve[i].sum();q=np.quantile(t,[.05,.95]);h=1.06*t.std()*len(t)**-.2;B[x].append(dict(data=d,giorni=g,blocco=k,media=float(m[i].sum()),vero=float(t0),min=float(q[0]),max=float(q[1]),dentro=bool(q[0]<=t0<=q[1]),log=float(np.log(np.exp(-.5*((t-t0)/h)**2).mean()/h/2.5066+1e-9))))
            if x==0:
                q=np.quantile(S,[.05,.95],axis=0);L+=[dict(r,min=float(q[0,j]),max=float(q[1,j]),dentro=bool(q[0,j]<=ve[j]<=q[1,j])) for j,r in enumerate(v)]
    return par,B,L
def main():
    a=argparse.ArgumentParser();a.add_argument('--rileggi',action='store_true',help='usa errori_storici.csv gia calcolato');a=a.parse_args()
    if a.rileggi:R=[dict(r,giorni=int(r['giorni']),media=float(r['media']),senza_memoria=float(r['senza_memoria']),curva=float(r['curva']),grezza=float(r['grezza']),risultato=float(r['risultato'])) for r in csv.DictReader((D/'errori_storici.csv').open(encoding='utf-8'))]
    else:R=errori()
    par,B,L=controllo(R);media=lambda v:float(np.mean(list(v)))
    def per_el(X,f):                                                            # media delle medie per elezione
        d=C.defaultdict(list)
        for x in X:d[x['data']].append(f(x))
        return media(map(media,d.values()))
    log={x:per_el(v,lambda r:r['log']) for x,v in B.items()};ab=stima(R)
    rho=LEGAME
    print('a,b con tutte:',ab,'| senza una:',par);print('legame nel blocco, punteggio fuori campione:',{k:round(v,3) for k,v in log.items()},'| usato',rho)
    T=[]
    for g in DISTANZE:
        l=[r for r in L if r['giorni']==g];c=[r for r in B[rho] if r['giorni']==g];gr=[r for r in l if r['risultato']>=3 or r['media']>=3]
        T.append(dict(giorni=g,elezioni=len({r['data'] for r in l}),liste=len(l),errore_medio=per_el(gr,lambda r:abs(r['risultato']-r['media'])),errore_grezza=per_el(gr,lambda r:abs(r['risultato']-r['grezza'])),errore_curva=per_el(gr,lambda r:abs(r['risultato']-r['curva'])),dentro_liste=media(r['dentro'] for r in l),coalizioni=len(c),errore_coalizioni=per_el(c,lambda r:abs(r['vero']-r['media'])),dentro_coalizioni=media(r['dentro'] for r in c)));print({k:round(v,3) for k,v in T[-1].items()})
    print('liste dentro il 90%:',round(media(r['dentro'] for r in L),3),'coalizioni:',{x:round(media(r['dentro'] for r in v),3) for x,v in B.items()})
    for r in sorted(B[rho],key=lambda r:(r['data'],r['giorni'])):
        if r['giorni'] in(16,150) :print(r['data'],r['giorni'],r['blocco'],round(r['media'],1),'vero',round(r['vero'],1),f"[{r['min']:.1f}-{r['max']:.1f}]",'' if r['dentro'] else 'FUORI')
    (D/'taratura.json').write_text(json.dumps(dict(a=round(ab[0]*LARGHEZZA,3),b=round(ab[1]*LARGHEZZA,3),larghezza=LARGHEZZA,legame=rho,opposti=OPPOSTI,gradi=GL,elezioni=sorted({r['data'] for r in R}),memoria={l:{k:round(x,3) for k,x in v.items()} for l in M.PARTITI for v in [memoria(R,l,'politiche')] if v},fatta=str(dt.date.today())),indent=1),encoding='utf-8')
    t=lambda r:{k:(round(v,2) if isinstance(v,float) else v) for k,v in r.items()}
    (D/'test.json').write_text(json.dumps(dict(distanze=[{k:(round(v,3) if isinstance(v,float) else v) for k,v in x.items()} for x in T],coalizioni=[t(r) for r in B[rho]],liste=[t(r) for r in L]),ensure_ascii=False),encoding='utf-8')
if __name__=='__main__':
    for x in(sys.stdout,sys.stderr):x.reconfigure(encoding='utf-8')
    main()
