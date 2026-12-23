#!/usr/bin/env python3
"""Dai voti ai seggi con la legge 9 ottobre 2026, n. 180 (Gazzetta Ufficiale n. 235 del 9 ottobre 2026).

E' l'unico file che conosce le regole: se la legge cambia (Corte costituzionale, Parlamento) si aggiunge una voce in dati/legge.json,
si cambia "attiva" e, solo se cambia il meccanismo e non i numeri, si interviene qui. Tutto il resto non sa niente della legge.

Camera, art. 83 d.P.R. 361/1957:
- soglie, primo posto e 42% si misurano su tutta Italia, Valle d'Aosta e Trentino-Alto Adige compresi (comma 1-sexies);
- i seggi si dividono sui voti delle altre 18 regioni (lettera d-bis): 314 con il premio, 384 senza; quozienti interi e piu' alti resti;
- tetto di 220, contando gli eletti in Valle d'Aosta e Trentino-Alto Adige: oltre, il vincitore scende a 150 meno quegli eletti e gli altri si dividono il resto (1-ter).
Senato, art. 16-bis d.lgs. 533/1993: soglie nazionali, seggi divisi regione per regione (154 con il premio, 189 senza), tetto di 113: i seggi in piu' si
tolgono dove il vincitore li ha presi con i resti piu' piccoli, poi dove e' piu' debole, e vanno al miglior resto non usato tra gli altri (1-ter).
Il premio (70 e 35) c'e' solo se la stessa coalizione e' prima in tutte e due le Camere con almeno il 42% in tutte e due.
Un premio di un'altra misura (premio-dimezzato, un esempio nostro) dichiara in "premio_regioni" quanti seggi toglie a ogni regione al Senato: quelli di oggi in proporzione, con i resti piu' alti.
Non sono simulati i collegi plurinominali: decidono CHI viene eletto e dove, non quanti seggi ha ogni lista.

Lavora su molti casi insieme: ogni riga dei voti e' un'elezione (vera o simulata)."""
import json
from pathlib import Path
import numpy as np
Q=Path(__file__).resolve().parent.parent;D=Q/'dati'
L=json.loads((D/'legge.json').read_text(encoding='utf-8'));REGIONI=list(L['regioni']);SEGGI=np.array([L['regioni'][r][0] for r in REGIONI]);PREMIO=np.array([L['regioni'][r][1] for r in REGIONI])
def regole(nome=None):return L['leggi'][nome or L['attiva']]

def resti(V,S):
    """quozienti interi e piu' alti resti. V [casi, gruppi] voti (0 = escluso), S seggi (numero o uno per caso).
    Restituisce seggi, resti, e chi ha avuto un seggio con il resto. A parita' di resto vince la cifra piu' alta."""
    V=np.floor(np.asarray(V,float));S=np.broadcast_to(np.asarray(S,int),V.shape[:1]);q=np.floor(V.sum(1)/np.maximum(S,1));q=np.maximum(q,1)[:,None]
    n=np.floor(V/q).astype(int);r=V-n*q;manca=S-n.sum(1)
    o=np.argsort(-(r+V*1e-12)-np.where(V>0,0,-1e18),axis=1,kind='stable');pos=np.empty_like(o);np.put_along_axis(pos,o,np.arange(V.shape[1])[None],1)
    piu=(pos<np.maximum(manca,0)[:,None])&(V>0);n=n+piu
    for i in np.flatnonzero(n.sum(1)!=S):                                       # quoziente troncato: puo' assegnare un seggio di troppo (o i gruppi sono meno dei seggi rimasti)
        k=n[i].sum()-S[i]
        if V[i].sum()<=0:n[i]=0;continue
        while k>0:
            j=min((j for j in range(V.shape[1]) if n[i,j]>0),key=lambda j:r[i,j]);n[i,j]-=1;k-=1
        while k<0:
            for j in o[i]:
                if V[i,j]>0 and k<0:n[i,j]+=1;k+=1
    return n,r,piu
def ammesse(P,coal,R,PR=None):
    """P [casi, liste] percentuali nazionali; coal: indice della coalizione di ogni lista. (coalizioni ammesse, liste ammesse).
    PR [casi, regioni, liste]: al Senato basta anche il 20% in una regione"""
    n=coal.max()+1;tre=P>=R['soglia_lista']
    if PR is not None:tre=tre|(PR>=R['soglia_regione_senato']).any(1)
    C=np.stack([P[:,coal==k].sum(1) for k in range(n)],1);dim=np.bincount(coal,minlength=n);ok=np.zeros_like(C,bool);li=np.zeros_like(P,bool)
    for k in range(n):
        m=coal==k
        if dim[k]==1:ok[:,k]=tre[:,m][:,0];li[:,m]=tre[:,m]
        else:
            ok[:,k]=(C[:,k]>=R['soglia_coalizione'])&tre[:,m].any(1);a=tre[:,m].copy()
            if R['ripescaggio']:
                w=np.where(a,-1.,P[:,m]);j=w.argmax(1);i=np.arange(len(P));a[i,j]|=w[i,j]>0
            li[:,m]=a&ok[:,[k]]
    return C,ok,li
def assegna(VC,VR,coal,R,at_c=None,at_s=None,TC=None,TS=None,ATC=None,ATS=None):
    """VC [casi, liste]: voti Camera nelle 18 regioni; VR [casi, 18, liste]: voti Senato per regione; coal: coalizione di ogni lista (chi corre da solo ha un numero suo).
    ATC, ATS [casi, liste]: voti in Valle d'Aosta e Trentino-Alto Adige, TC, TS: altri voti validi (liste non elencate): contano per le soglie, non per i seggi.
    at_c, at_s [casi, coalizioni]: eletti in Valle d'Aosta e Trentino-Alto Adige, solo per il tetto (non sono sommati ai risultati).
    Una coalizione rimasta sotto il 10%: le sue liste sopra il 3% corrono da sole, in quella Camera (vedi 'sciolte')."""
    VC=np.floor(np.asarray(VC,float));VR=np.floor(np.asarray(VR,float));coal=np.asarray(coal);n=len(VC);g=coal.max()+1;z=np.zeros
    ATC=z(VC.shape) if ATC is None else ATC;ATS=z(VC.shape) if ATS is None else ATS;TC=z(n) if TC is None else TC;TS=z(n) if TS is None else TS;at_c=z((n,g),int) if at_c is None else at_c;at_s=z((n,g),int) if at_s is None else at_s
    NC=VC+ATC;NS=VR.sum(1)+ATS;PC=100*NC/(NC.sum(1)+TC)[:,None];PS=100*NS/(NS.sum(1)+TS)[:,None]
    CC,okC,liC=ammesse(PC,coal,R);CS,okS,liS=ammesse(PS,coal,R,100*VR/np.maximum(VR.sum(2),1)[:,:,None])
    # --- il premio
    a,b=np.where(okC,CC,-1).argmax(1),np.where(okS,CS,-1).argmax(1);i=np.arange(n)
    premio=bool(R['premio'])&(a==b)&(CC[i,a]>=R['soglia_premio'])&(CS[i,b]>=R['soglia_premio']);vince=np.where(premio,a,-1)
    # --- Camera
    tot=L['seggi']['camera']['italia'];cif=np.stack([VC[:,coal==k].sum(1) for k in range(g)],1)*okC;S=np.where(premio,tot-R['premio_camera'],tot);sc,_,_=resti(cif,S)
    oltre=premio&(sc[i,a]+at_c[i,a]+R['premio_camera']>R['tetto_camera'])
    if oltre.any():
        o=np.flatnonzero(oltre);suoi=R['tetto_camera']-R['premio_camera']-at_c[o,a[o]];altri=cif[o].copy();altri[np.arange(len(o)),a[o]]=0
        x,_,_=resti(altri,tot-R['premio_camera']-suoi);x[np.arange(len(o)),a[o]]=suoi;sc[o]=x
    camera=dentro(sc,VC*liC,coal)
    kc=sciolte(CC,PC,coal,R)
    for c in np.flatnonzero(kc.any(1)):camera[c],sc[c]=a_mano(VC[c],cif[c],kc[c],coal,int(S[c]),0 if not premio[c] else int(a[c]),bool(oltre[c]),R,at_c[c])
    # --- Senato
    ks=sciolte(CS,PS,coal,R,(100*VR/np.maximum(VR.sum(2),1)[:,:,None]).max(1));PSR=np.array(R.get('premio_regioni',PREMIO));assert PSR.sum()==R['premio_senato'];ss=np.zeros((n,len(REGIONI),g),int);re=np.zeros(ss.shape);pi=np.zeros(ss.shape,bool)
    CR=np.stack([VR[:,:,coal==k].sum(2) for k in range(g)],2)*okS[:,None,:]
    if ks.any():                                                                 # le liste di coalizioni sciolte diventano gruppi in piu', in fondo
        CR=np.concatenate([CR,VR*ks[:,None,:]],2);ss,re,pi=z(CR.shape,int),z(CR.shape),z(CR.shape,bool)
    for k in range(len(REGIONI)):ss[:,k],re[:,k],pi[:,k]=resti(CR[:,k],np.where(premio,SEGGI[k]-PSR[k],SEGGI[k]).astype(int))
    tolti=np.where(premio,ss[i,:,a].sum(1)+at_s[i,a]+R['premio_senato']-R['tetto_senato'],0)
    for c in np.flatnonzero(tolti>0):togli(ss[c],re[c],pi[c],CR[c],VR[c].sum(1),a[c],int(tolti[c]))
    senato=np.zeros(VC.shape,int)
    for k in range(len(REGIONI)):senato+=dentro(ss[:,k,:g],VR[:,k]*liS,coal)
    if ks.any():senato+=ss[:,:,g:].sum(1)
    pc=np.zeros((n,g),int);ps=pc.copy();pc[i[premio],a[premio]]=R['premio_camera'];ps[i[premio],a[premio]]=R['premio_senato']
    return dict(camera=camera,senato=senato,premio=vince,premio_camera=pc,premio_senato=ps,tetto_camera=oltre,tetto_senato=tolti>0,quota_camera=CC,quota_senato=CS,liste_camera=liC,liste_senato=liS)
def sciolte(C,P,coal,R,PR=None):
    """[casi, liste]: liste ammesse da sole perche' la loro coalizione non arriva al 10%"""
    dim=np.bincount(coal,minlength=coal.max()+1);giu=(C<R['soglia_coalizione'])&(dim>1);s=P>=R['soglia_lista']
    if PR is not None:s=s|(PR>=R['soglia_regione_senato'])
    return giu[:,coal]&s
def a_mano(V,cif,k,coal,S,a,oltre,R,at):
    """Camera, un solo caso con una coalizione sciolta: coalizioni ammesse e liste rimaste sole insieme. (seggi per lista, seggi per coalizione)"""
    g=len(cif);x=np.concatenate([cif,V*k])[None]
    if oltre:
        suoi=R['tetto_camera']-R['premio_camera']-at[a];x[0,a]=0;n=resti(x,S-suoi)[0][0];n[a]=suoi
    else:n=resti(x,S)[0][0]
    tot=np.zeros(len(V),int)+n[g:]
    for c in np.flatnonzero(n[:g]):
        m=np.flatnonzero(coal==c)
        if len(m)==1:tot[m[0]]=n[c];continue
        q=100*V[m]/V.sum();am=q>=R['soglia_lista']
        if R['ripescaggio'] and (~am).any():am[np.where(am,-1,q).argmax()]=True
        tot[m]=resti((V[m]*am)[None],n[c])[0][0]
    return tot,n[:g]
def dentro(sc,V,coal):
    """seggi di ogni coalizione divisi tra le sue liste ammesse"""
    out=np.zeros(V.shape,int)
    for k in range(sc.shape[1]):
        m=np.flatnonzero(coal==k)
        if len(m)==1:out[:,m[0]]=sc[:,k];continue
        if not len(m) or not sc[:,k].any():continue
        c=np.flatnonzero(sc[:,k]>0);x,_,_=resti(V[np.ix_(c,m)],sc[c,k]);out[np.ix_(c,m)]=x
    return out
def togli(ss,re,pi,CR,tot,a,k):
    """un solo caso: tetto del Senato, comma 1-ter. Modifica ss sul posto"""
    def via(r):
        ss[r,a]-=1;lib=[j for j in range(ss.shape[1]) if j!=a and CR[r,j]>0 and not pi[r,j]];tutti=[j for j in range(ss.shape[1]) if j!=a and CR[r,j]>0]
        if lib:j=max(lib,key=lambda j:re[r,j]);pi[r,j]=True
        elif tutti:j=max(tutti,key=lambda j:CR[r,j])
        else:ss[r,a]+=1;return False
        ss[r,j]+=1;return True
    fatte=set()
    for r in sorted((r for r in range(len(ss)) if pi[r,a]),key=lambda r:re[r,a]):
        if k<=0:return
        if via(r):k-=1;fatte.add(r)
    ordine=sorted(range(len(ss)),key=lambda r:CR[r,a]/max(tot[r],1));giro=0
    while k>0 and giro<40:
        prima=k
        for r in ordine:
            if k<=0:return
            if r in fatte or ss[r,a]<=1:continue
            if via(r):k-=1
        fatte=set();giro+=1
        if prima==k and giro>1:return
