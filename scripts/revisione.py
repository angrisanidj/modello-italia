#!/usr/bin/env python3
"""Le prove fatte il 24 dicembre 2026 dopo una revisione avversaria del modello. Soglie scritte prima dei risultati; stesse undici elezioni di confronto.py.

movimento: il quarto di movimento degli ultimi 90 giorni deve spostare anche i totali delle due aree, o solo i partiti al loro interno? Soglia per decidere: 0,15 punti
  sull'errore del distacco tra 90 e 180 giorni, in almeno 7 elezioni su 11. Nessuna delle due versioni la supera: a parita', per la regola scritta
  prima, vince quella piu' semplice e stabile. Dal 24 dicembre 2026 il movimento non sposta piu' i totali (media.partenza); le altre due prove partono da questa stima.
alleati: aggiungere alla coalizione gli alleati troppo piccoli per essere seguiti uno per uno (ALLEATI: chi c'era davvero al voto)? Soglia: errore sul totale giu' di 0,3 punti in tre
  elezioni su quattro. Non passa: l'errore sale. `resa` e' quanto hanno preso liste cosi' rispetto ai sondaggi degli ultimi due mesi: la usa l'esempio della pagina (simula.con_alleati).
due_passi: estrarre prima l'errore sul totale di ogni area e poi quello sulla divisione tra le liste, al posto dei legami fissi? Soglie: forchette al 90% giuste tra 86 e 94 volte su 100 e
  punteggio migliore in 7 elezioni su 11. Non passa. `molti_alleati`: errore vero diviso errore previsto sul totale di un'area, dove i legami tolgono almeno il 45% della
  varianza (come oggi) e dove ne tolgono meno: sotto 1 vuol dire che la forchetta non era stretta.
Serve cache/confronto.json (confronto.py --stime). Scrive dati/revisione.json. Meno di un minuto."""
import collections as C,datetime as dt,json,sys
import numpy as np
import confronto as K,media as M,taratura as T
D=M.D;N=6000
ALLEATI={'2006-04-09':dict(csx=['partito-pensionati','i-socialisti','lista-consumatori','partito-socialdemocratico-italiano'],cdx=['nuovo-psi','movimento-sociale-fiamma-tricolore','partito-repubblicano-italiano','riformatori-liberali','partito-liberale-italiano','movimento-idea-sociale','movimento-per-l-autonomia']),
 '2008-04-13':dict(csx=[],cdx=['democrazia-cristiana-per-le-autonomie','alternativa-sociale','riformatori-liberali']),
 '2013-02-24':dict(csx=['centro-democratico|alleanza-per-l-italia','partito-socialista-italiano'],cdx=['grande-sud','movimento-per-l-autonomia','partito-pensionati']),
 '2018-03-04':dict(csx=['civica-popolare|alternativa-popolare','insieme|partito-socialista-italiano|europa-verde'],cdx=['unione-di-centro']),
 '2022-09-25':dict(csx=['impegno-civico'],cdx=['noi-con-l-italia','coraggio-italia','unione-di-centro'])}
COPRE={'unione-di-centro':('noi-con-l-italia','nm'),'noi-con-l-italia':('nm',),'coraggio-italia':('nm',)}   # gia' dentro una lista stimata
def stime(aree):
    """le stime di partenza del passato. aree: il movimento sposta i partiti ma non il totale delle aree"""
    per=C.defaultdict(list);X=[];me={}
    for r in json.loads(K.CACHE.read_text(encoding='utf-8')):
        b=(1-M.RECENTI)*r['stime']['gp']+M.RECENTI*r['stime']['rec'];x=dict({k:r[k] for k in('data','tipo','giorni','lista','blocco','risultato')},ferma=max(.1,b),senza_memoria=max(.1,b+M.SPINTA*r['spinta']['90']),area=M.area(r['lista'],r['blocco']));X.append(x);per[x['data'],x['giorni']].append(x)
    riporta=lambda k,prima:[x.__setitem__(k,float(y)) for v in per.values() for x,y in zip(v,M.nelle_aree([x[k] for x in v],[x[prima] for x in v],[x['area'] for x in v]))]
    if aree:riporta('senza_memoria','ferma')
    for x in X:
        c=(x['lista'],x['tipo'],x['data'])
        if c not in me:me[c]=list(T.memoria(X,*c).values())
        x['media']=M.con_memoria(x['senza_memoria'],me[c])
    riporta('media','senza_memoria');return X,per
tot=lambda v,k,a:sum(x[k] for x in v if x['area']==a)
distanze={'90-180':lambda g:90<=g<=180,'16-60':lambda g:g<=60,'tutte':lambda g:True}
def movimento(S):
    o={}
    for n,(_,per) in S.items():
        di,li=C.defaultdict(list),C.defaultdict(list)
        for (e,g),v in per.items():di[e].append((g,abs(tot(v,'media','csx')-tot(v,'media','cdx')-tot(v,'risultato','csx')+tot(v,'risultato','cdx'))));li[e].append((g,float(np.mean([abs(x['media']-x['risultato']) for x in v if max(x['media'],x['risultato'])>=3]))))
        o[n]={k:{q:np.array([np.mean([y for g,y in z[e] if f(g)]) for e in sorted(z)]) for q,f in distanze.items()} for k,z in(('distacco',di),('liste',li))}
    return {k:{q:dict(con=round(float(o['con'][k][q].mean()),2),senza=round(float(o['senza'][k][q].mean()),2),meglio_senza=int((o['senza'][k][q]<o['con'][k][q]-.005).sum())) for q in distanze} for k in('distacco','liste')}
def minori(P,d,g,stimate):
    t=dt.date.fromisoformat(d).toordinal()-g;P=[p for p in P if t-M.FINESTRA<=p['al'] and p['pub']<=t];o={}
    for b,L in ALLEATI.get(d,{}).items():
        o[b]={}
        for k in L:
            O=[(p,x) for p in P for x in [T.valore(p['y'],k)] if x]
            if not set(COPRE.get(k,()))&stimate and len({p['ist'] for p,_ in O})>=2:o[b][k]=M.recenti(O,t)
    return o
def alleati(per):
    P=M.carica(D/'storico.csv');EL={e['data']:{r['id']:r['risultato'] for r in e['liste']} for e in json.loads((D/'elezioni.json').read_text(encoding='utf-8'))};H=T.liste();out=C.defaultdict(list);resa=C.defaultdict(list)
    for (d,g),v in per.items():
        if d not in ALLEATI:continue
        m=minori(P,d,g,{x['lista'] for x in v})
        for b in m:
            for k,x in m[b].items():
                if g<=M.GIORNI_MEMORIA and k.split('|')[0] in EL[d]:resa[d,k].append((EL[d][k.split('|')[0]],x))
        if not any(m[b] for b in m):continue
        vero={b:sum(EL[d].get(i,0) for i in {l for l,(x,_) in H[d]['liste'].items() if x==b}|{z for k in ALLEATI[d][b] for z in k.split('|')}) for b in('cdx','csx')};ba={b:sum(x['media'] for x in v if x['blocco']==b) for b in vero}
        out[d].append((g,*(float(np.mean([abs(ba[b]+q*sum(m[b].values())-vero[b]) for b in vero])) for q in(0,1))))
    E=sorted(out);z=lambda f:np.array([np.mean([[a,b] for g,a,b in out[e] if f(g)],0) for e in E if any(f(g) for g,*_ in out[e])])
    r={k:np.mean(x,0) for k,x in resa.items()};print('voti presi e sondaggi',{f'{d[:4]} {k.split("|")[0]}':x.round(2).tolist() for (d,k),x in r.items()})
    return dict({q:dict(elezioni=len(x),senza=round(float(x[:,0].mean()),2),con=round(float(x[:,1].mean()),2),meglio_con=int((x[:,1]<x[:,0]-.005).sum())) for q,f in distanze.items() for x in [z(f)]},resa=round(float(sum(x[0] for x in r.values())/sum(x[1] for x in r.values())),2),liste=len(r))
def parametri(X,togli):
    """(a, b) del totale di area, della divisione dentro l'area e delle liste fuori dalle aree, senza l'elezione da prevedere"""
    per=C.defaultdict(list);A,B=[],[]
    for x in X:
        if x['data']!=togli:per[x['data'],x['giorni'],x['area']].append(x)
    for (d,g,a),v in per.items():
        if a is None:continue
        m,r=(sum(x[k] for x in v) for k in('media','risultato'));A.append(dict(data=d,giorni=g,media=m,risultato=r))
        if len(v)>1:B+=[dict(data=d,giorni=g,media=x['media'],risultato=x['risultato']*m/r) for x in v]
    return T.stima(A),T.stima(B),T.stima([x for x in X if x['data']!=togli])
def due_passi(m,ar,P,g,n,rng):
    s=[T.LARGHEZZA*(a*a+b*b*g/100)**.5 for a,b in P];m=np.append(m,max(.5,100-m.sum()));ar=[*ar,None];x=np.sqrt(T.GL/rng.chisquare(T.GL,(n,1)));S=np.empty((n,len(m)))
    for a in('cdx','csx'):
        i=[j for j,z in enumerate(ar) if z==a]
        if i:t=np.maximum(0,m[i].sum()**.5+rng.standard_normal((n,1))*x*s[0])**2;q=np.maximum(1e-3,np.sqrt(m[i])+rng.standard_normal((n,len(i)))*x*s[1])**2;S[:,i]=q/q.sum(1,keepdims=True)*t
    i=[j for j,z in enumerate(ar) if z is None];S[:,i]=np.maximum(0,np.sqrt(np.maximum(m[i],.05))+rng.standard_normal((n,len(i)))*x*s[2])**2
    return 100*S/S.sum(1,keepdims=True)
def punti(t,x):h=1.06*t.std()*len(t)**-.2;return float(np.log(np.exp(-.5*((t-x)/h)**2).mean()/h/2.5066+1e-4))
def incertezza(X,per):
    E=sorted({x['data'] for x in X});PA={d:parametri(X,d) for d in E};O={n:C.defaultdict(lambda:C.defaultdict(list)) for n in('oggi','due_passi')};z=C.defaultdict(list);rng=np.random.default_rng(5)
    for (d,g),v in sorted(per.items()):
        m=np.array([x['media'] for x in v]);ar=[x['area'] for x in v];bl=[x['blocco'] for x in v];a0,b0=tot(v,'risultato','csx'),tot(v,'risultato','cdx');K_=T.legami(bl,T.LEGAME,T.OPPOSTI)
        for n in O:
            Q=T.quote(m,bl,*(T.LARGHEZZA*x for x in PA[d][2]),g,T.LEGAME,N,rng,T.OPPOSTI) if n=='oggi' else due_passi(m,ar,PA[d],g,N,rng);I={c:[j for j,x in enumerate(ar) if x==c] for c in('csx','cdx')};A,B=(Q[:,I[c]].sum(1) for c in('csx','cdx'))
            for k,t,x in[*(('liste',Q[:,j],r['risultato']) for j,r in enumerate(v) if max(r['media'],r['risultato'])>=1),('csx',A,a0),('cdx',B,b0),('distacco',A-B,a0-b0)]:O[n][k][d].append((punti(t,x),abs(2*float((t<x).mean())-1)<=.9))
            if n=='oggi':
                for c,t,x in(('csx',A,a0),('cdx',B,b0)):
                    i=I[c]
                    if len(i)>1:w=np.sqrt(m[i]);z[d,c].append((float(w@K_[np.ix_(i,i)]@w/(w@w)),(x-t.mean())/t.std()))
    q=lambda n,k,i:np.array([np.mean([y[i] for y in O[n][k][e]]) for e in E]);dif=sum(q('due_passi',k,0)-q('oggi',k,0) for k in('liste','csx','cdx','distacco'));Z=[(np.mean([a for a,_ in y]),np.mean([b*b for _,b in y])) for y in z.values()];r=lambda f:round(float(np.mean([b for a,b in Z if f(a)])**.5),2)
    return dict(dentro90={n:{k:round(100*float(q(n,k,1).mean())) for k in('liste','csx','cdx','distacco')} for n in O},punteggio=round(float(dif.mean()),3),meglio=int((dif>0).sum()),molti_alleati=r(lambda a:a<.55),pochi_alleati=r(lambda a:a>=.55))
def main():
    S={'con':stime(False),'senza':stime(True)};o=dict(movimento=movimento(S),alleati=alleati(S['senza'][1]),due_passi=incertezza(*S['senza']));(D/'revisione.json').write_text(json.dumps(o,ensure_ascii=False,indent=1)+'\n',encoding='utf-8',newline='\n');print(json.dumps(o,ensure_ascii=False,indent=1))
if __name__=='__main__':sys.stdout.reconfigure(encoding='utf-8');main()
