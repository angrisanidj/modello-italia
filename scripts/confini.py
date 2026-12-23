#!/usr/bin/env python3
"""Confini dei Comuni al 1 gennaio 2022 (ISTAT, versione generalizzata, licenza CC BY 4.0) semplificati per la pagina delle mappe.

I confini sono spezzati in archi comuni a due Comuni: ognuno e' semplificato una volta sola, quindi non restano buchi, e la pagina puo' disegnare
province, regioni e circoscrizioni tracciando solo gli archi che dividono due gruppi. Coordinate UTM 32 in unita' di 100 metri, a differenze.
Scrive dati/storia/confini.json. Si lancia a mano."""
import collections as C,io,json,struct,sys,zipfile
from pathlib import Path
import numpy as np
Q=Path(__file__).resolve().parent.parent;U=Q/'dati'/'storia';TOLL=260.
def dbf(b):
    n,h,l=struct.unpack('<IHH',b[4:12]);c=[];p=32
    while b[p]!=13:c.append((b[p:p+11].split(b'\0')[0].decode(),b[p+16]));p+=32
    out=[]
    for i in range(n):
        q=h+i*l+1;r={}
        for k,w in c:r[k]=b[q:q+w].decode('utf-8','replace').strip();q+=w
        out.append(r)
    return out
def shp(b):
    p=100;out=[]
    while p<len(b):
        l=struct.unpack('>i',b[p+4:p+8])[0]*2;q=p+8;t=struct.unpack('<i',b[q:q+4])[0]
        if t:
            np_,npt=struct.unpack('<2i',b[q+36:q+44]);parti=list(struct.unpack(f'<{np_}i',b[q+44:q+44+4*np_]))+[npt];P=np.frombuffer(b,'<f8',npt*2,q+44+4*np_).reshape(-1,2);out.append([P[a:z] for a,z in zip(parti,parti[1:])])
        else:out.append([])
        p+=8+l
    return out
def dp(P,tol):
    tieni=np.zeros(len(P),bool);tieni[[0,-1]]=True;pila=[(0,len(P)-1)]
    while pila:
        a,b=pila.pop()
        if b-a<2:continue
        d=P[b]-P[a];v=P[a+1:b]-P[a];L=np.hypot(*d);h=np.abs(d[0]*v[:,1]-d[1]*v[:,0])/L if L>0 else np.hypot(v[:,0],v[:,1]);i=int(h.argmax())
        if h[i]>tol:tieni[a+1+i]=True;pila+=[(a,a+1+i),(a+1+i,b)]
    return P[tieni]
def area(P):x,y=P[:,0],P[:,1];return abs(np.dot(x[:-1],y[1:])-np.dot(x[1:],y[:-1]))/2
def leggi():
    z=zipfile.ZipFile(Q/'cache/confini/Limiti01012022_g.zip');b='Limiti01012022_g/Com01012022_g/Com01012022_g_WGS84';return dbf(z.read(b+'.dbf')),shp(z.read(b+'.shp'))
def archi():
    """(anagrafe, [[anelli di archi]] , {arco: punti}); indice negativo -i-1 = arco percorso al contrario"""
    A,G=leggi();T=[]
    for g in G:
        g=[np.round(r).astype(np.int64) for r in g];g=[r[np.r_[True,(np.diff(r,axis=0)!=0).any(1)]] for r in g];ar=[area(r.astype(float)) for r in g];m=max(ar);T.append([r for r,a in zip(g,ar) if a>=min(m,4e5) and len(r)>3])
    vic=C.defaultdict(set)
    for g in T:
        for r in g:
            k=[tuple(p) for p in r.tolist()]
            for a,b in zip(k,k[1:]):vic[a].add(b);vic[b].add(a)
    nodi={p for p,v in vic.items() if len(v)!=2};ID={};punti=[];anelli=[]
    for g in T:
        out=[]
        for r in g:
            k=[tuple(p) for p in r.tolist()][:-1];n=[i for i,p in enumerate(k) if p in nodi]
            if not n:n=[k.index(min(k))]                                         # isola o enclave: nessun nodo, si parte sempre dallo stesso punto
            pez=[];
            for a,b in zip(n,n[1:]+[n[0]+len(k)]):pez.append([k[i%len(k)] for i in range(a,b+1)])
            o=[]
            for q in pez:
                q=tuple(q);inv=q[::-1]
                if q in ID:o.append(ID[q])
                elif inv in ID:o.append(-ID[inv]-1)
                else:ID[q]=len(punti);punti.append(np.array(q,float));o.append(ID[q])
            out.append(o)
        anelli.append(out)
    return A,anelli,punti
def main():
    A,anelli,punti=archi();S=[]
    for p in punti:
        if (p[0]==p[-1]).all():m=int(np.hypot(*(p-p[0]).T).argmax());s=np.vstack([dp(p[:m+1],TOLL/3),dp(p[m:],TOLL/3)[1:]])
        else:s=dp(p,TOLL)
        S.append(s)
    x0=min(s[:,0].min() for s in S);y1=max(s[:,1].max() for s in S);x1=max(s[:,0].max() for s in S);y0=min(s[:,1].min() for s in S);out=[]
    for s in S:
        q=np.round(np.column_stack([s[:,0]-x0,y1-s[:,1]])/100).astype(int);d=np.vstack([q[:1],np.diff(q,axis=0)]);out.append(d.ravel().tolist())
    import storia_leggi as SL
    assert len(A)==len(SL.OGGI);ix={int(r[0]):i for i,r in enumerate(SL.OGGI)};com=[None]*len(A)
    PR=sorted({r[2] for r in SL.OGGI});RE=SL.REGIONI
    for a,g in zip(A,anelli):
        i=ix[int(a['PRO_COM'])];r=SL.OGGI[i];com[i]=[r[1],PR.index(r[2]),RE.index(r[3]),g]
    U.mkdir(parents=True,exist_ok=True);f=U/'confini.json';f.write_text(json.dumps(dict(W=int((x1-x0)/100)+1,H=int((y1-y0)/100)+1,province=PR,regioni=RE,archi=out,comuni=com),ensure_ascii=False,separators=(',',':')),encoding='utf-8')
    # chi confina con chi, per dedurre da quale Comune si e' staccato un Comune nato dopo il 1948
    di=C.defaultdict(set);v=C.defaultdict(set)
    for i,c in enumerate(com):
        for r in c[3]:
            for k in r:di[k if k>=0 else -k-1].add(i)
    for s in di.values():
        for a in s:v[a]|=s-{a}
    (Q/'cache'/'istat'/'vicini.json').write_text(json.dumps([sorted(v[i]) for i in range(len(com))]),encoding='utf-8')
    print(len(com),'Comuni',len(out),'archi',sum(len(a)//2 for a in out),'punti',f.stat().st_size//1024,'KB; senza vicini',sum(not v[i] for i in range(len(com))),'archi di bordo',sum(len(s)==1 for s in di.values()))
if __name__=='__main__':
    for x in(sys.stdout,sys.stderr):x.reconfigure(encoding='utf-8')
    main()
