#!/usr/bin/env python3
"""Le diciannove mappe piccole in cima a 'Come ha votato l'Italia': la lista piu' votata in ogni provincia dell'epoca, Camera e Senato.

Scrive dati/storia/miniature.json. Si lancia a mano dopo storia.py, se cambiano risultati, confini o colori.
I Comuni che in tutte le elezioni hanno avuto lo stesso colore diventano una sola sagoma, semplificata: a queste misure un Comune e' piu' piccolo di un punto."""
import collections as C,json,pathlib,sys
Q=pathlib.Path(__file__).resolve().parent.parent;U=Q/'dati'/'storia'
# le voci della legenda: chiave, colore, nome per la Camera e per il Senato (dopo la barra quello corto, per il telefono), colori delle liste che ne fanno parte (quelli di storia.py)
VOCI=[('dc','#9fc3ee','Democrazia Cristiana|DC','Democrazia Cristiana|DC',['#9fc3ee']),
 ('sin','#d42a35','Fronte Popolare, PCI, PDS, DS','Fronte Popolare, PCI, PDS, Progressisti, DS|Fronte Popolare, PCI, PDS, DS',['#d42a35','#dd4a3c']),
 ('pd','#e4663c','Ulivo e PD','Ulivo e PD',['#e4663c','#d8794f']),
 ('fi','#4f9ae8','Forza Italia e PdL|FI e PdL','Centrodestra unito, Forza Italia, PdL|Centrodestra unito, FI, PdL',['#4f9ae8','#4f8fe0','#4b7fd8','#3a6fc4']),
 ('an','#3f62c9','AN e Fratelli d’Italia|AN e FdI','AN e Fratelli d’Italia|AN e FdI',['#3a5bb8','#3f62c9']),
 ('lega','#35a35a','Lega','Lega',['#35a35a']),('m5s','#f3c824','Movimento 5 Stelle|M5S','Movimento 5 Stelle|M5S',['#f3c824']),
 ('svp','#d3b650','Südtiroler Volkspartei|SVP','Südtiroler Volkspartei|SVP',['#d3b650']),('altre','#98a59e','Altre liste','Altre liste',[])]
DOVE={c:i for i,v in enumerate(VOCI) for c in v[4]};ALTRE=len(VOCI)-1
PASSO,TOLLERANZA,MINIMA=10,32,9000                                                 # griglia, scarto ammesso dai confini veri, area sotto cui un'isola non si disegna (unita' di confini.json, larga 9.988)
leggi=lambda n:json.loads((U/f'{n}.json').read_text(encoding='utf-8'))
def vincitori(E,G):
    """per ogni Comune di oggi la voce di chi e' primo nella sua provincia di allora, -1 se non si sa; e quante province ha vinto ogni lista. Stesse regole di raggruppa() in risultati.js"""
    n=len(G['comuni']);riga={c:r for r,c in enumerate(E['i'])};padre={int(a):b for d in(E['gen'],E['ded']) for a,b in d.items() if int(a) not in riga}
    V=C.defaultdict(C.Counter);voti=C.defaultdict(C.Counter)
    for r,c in enumerate(E['i']):
        l=E['l'][r];voti[G['comuni'][c][1]][E['p'][r]]+=1
        for j in range(0,len(l),2):V[E['p'][r]][l[j]]+=l[j+1]
    L=E['liste'];primo={p:max(sorted(v),key=v.get) for p,v in V.items() if v};voce=lambda k:DOVE.get(L[k]['c'],ALTRE) if k<len(L) else ALTRE;fuori=[]
    for c in range(n):
        p=E['p'][riga[c]] if c in riga else E['p'][riga[padre[c]]] if padre.get(c) in riga else next(iter(q for q,_ in voti[G['comuni'][c][1]].most_common(1)),None)
        fuori.append(voce(primo[p]) if p in primo else -1)
    nomi=C.Counter(L[k]['n'] if k<len(L) else 'Altre liste' for k in primo.values());return fuori,nomi.most_common(),{L[k]['n']:VOCI[voce(k)][0] for k in primo.values() if k<len(L)}
def semplifica(p,t):
    """Douglas-Peucker; un anello chiuso si divide nel punto piu' lontano dall'inizio"""
    if p[0]==p[-1] and len(p)>3:
        m=max(range(len(p)),key=lambda i:(p[i][0]-p[0][0])**2+(p[i][1]-p[0][1])**2);return semplifica(p[:m+1],t)[:-1]+semplifica(p[m:],t)
    tieni={0,len(p)-1};pila=[(0,len(p)-1)]
    while pila:
        a,b=pila.pop();(x1,y1),(x2,y2)=p[a],p[b];dx,dy=x2-x1,y2-y1;l=(dx*dx+dy*dy)**.5 or 1;d,m=max(((abs(dx*(y1-p[i][1])-dy*(x1-p[i][0]))/l,i) for i in range(a+1,b)),default=(0,0))
        if d>t:tieni.add(m);pila+=[(a,m),(m,b)]
    return[p[i] for i in sorted(tieni)]
def sagome(G,unita):
    A=[]
    for a in G['archi']:
        x=y=0;p=[]
        for i in range(0,len(a),2):x+=a[i];y+=a[i+1];p.append((x,y))
        A.append(p)
    lati=C.defaultdict(list)                                                       # arco -> (sagoma, verso)
    for c,u in zip(G['comuni'],unita):
        for r in c[3]:
            for k in r:q=-k-1 if k<0 else k;lati[q].append((u,k>=0))
    vivi={q:l for q,l in lati.items() if len({u for u,_ in l})>1 or len(l)==1};nodi=C.defaultdict(list)
    for q in vivi:nodi[A[q][0]].append(q);nodi[A[q][-1]].append(q)
    lato=lambda q:frozenset(u for u,_ in vivi[q]);passa=lambda v,q:len(nodi[v])==2 and nodi[v][0]!=nodi[v][1] and len({lato(x) for x in nodi[v]})==1
    catene=[];di={}                                                                # arco -> (catena, stesso verso)
    for q0 in vivi:
        if q0 in di:continue
        # si torna indietro fino a un incrocio, poi si percorre la catena
        q,v,visti=q0,A[q0][0],{q0}
        while passa(v,q):
            n=next(x for x in nodi[v] if x!=q)
            if n in visti:break
            visti.add(n);v=A[n][0] if A[n][-1]==v else A[n][-1];q=n
        i=len(catene);punti=[v];via=q
        while True:
            dritto=A[via][0]==punti[-1];di[via]=(i,dritto);punti+=(A[via] if dritto else A[via][::-1])[1:];v=punti[-1]
            if not passa(v,via):break
            n=next(x for x in nodi[v] if x!=via)
            if n in di:break
            via=n
        catene.append(punti)
    corte=[]
    for p in catene:
        s=[(round(x/PASSO),round(y/PASSO)) for x,y in semplifica(p,TOLLERANZA)];corte.append([s[0]]+[b for a,b in zip(s,s[1:]) if a!=b])
    pezzi=C.defaultdict(set)
    for q,l in vivi.items():
        for u,verso in l:i,d=di[q];pezzi[u].add((i,d==verso))
    S={}
    for u,z in pezzi.items():
        da=C.defaultdict(list);anelli=[]
        for i,d in z:da[catene[i][0 if d else -1]].append((i,d))
        while any(da.values()):
            v0=v=next(k for k,x in da.items() if x);r=[]
            while da[v]:
                i,d=da[v].pop();r.append(i if d else -i-1);v=catene[i][-1 if d else 0]
                if v==v0:break
            P=[p for k in r for p in(catene[k] if k>=0 else catene[-k-1][::-1])];area=abs(sum(a[0]*b[1]-b[0]*a[1] for a,b in zip(P,P[1:]+P[:1])))/2
            if area>=MINIMA:anelli.append(r)
        S[u]=anelli
    usate=sorted({(-k-1 if k<0 else k) for a in S.values() for r in a for k in r});ix={k:i for i,k in enumerate(usate)}
    delta=lambda p:[w for a,b in zip([(0,0)]+p,p) for w in(b[0]-a[0],b[1]-a[1])]
    return[delta(corte[k]) for k in usate],{u:[[ix[k] if k>=0 else -ix[-k-1]-1 for k in r] for r in a] for u,a in S.items()}
def main():
    G,I=leggi('confini'),leggi('indice');R=[];chi={}
    for x in I:v,nomi,m=vincitori(leggi(f"{x['cam']}-{x['data'][:4]}"),G);R.append((x,v,nomi));chi.update({(k,x['cam']):w for k,w in m.items()})
    storie=list(zip(*(v for _,v,_ in R)));num={s:i for i,s in enumerate(sorted(set(storie)))};archi,S=sagome(G,[num[s] for s in storie]);vive=[s for s in num if S.get(num[s])]
    j=dict(W=round(G['W']/PASSO),H=round(G['H']/PASSO),voci=[[v[1],v[2],v[3]] for v in VOCI],archi=archi,forme=[S[num[s]] for s in vive],
      anni=[dict(cam=x['cam'],a=x['data'][:4],v=''.join('-' if s[k]<0 else str(s[k]) for s in vive),n=[list(z) for z in nomi]) for k,(x,_,nomi) in enumerate(R)])
    f=U/'miniature.json';f.write_text(json.dumps(j,ensure_ascii=False,separators=(',',':')),encoding='utf-8')
    print(f.stat().st_size//1024,'KB,',len(vive),'sagome,',len(archi),'confini,',sum(len(a) for a in archi)//2,'punti')
    for i,v in enumerate(VOCI):print(' ',v[0]+':',', '.join(sorted({k for (k,_),w in chi.items() if w==v[0]})))
if __name__=='__main__':
    sys.stdout.reconfigure(encoding='utf-8');main()
