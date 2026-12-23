#!/usr/bin/env python3
"""Come sarebbero andate le politiche 2006-2022 con la legge 180/2026: stessi voti, stesse coalizioni, regole nuove. In dati/ricostruzione.json.
Limite da dire sempre: con regole diverse partiti ed elettori si sarebbero comportati diversamente. E' una conversione, non una storia alternativa.
I seggi per regione sono quelli di oggi (400 deputati, 200 senatori, censimento 2021); Valle d'Aosta, Trentino-Alto Adige ed estero restano fuori dal conto."""
import json,sys
import numpy as np,legge as G
sys.stdout.reconfigure(encoding='utf-8')
P=json.loads((G.D/'politiche.json').read_text(encoding='utf-8'))
# seggi veri di allora, solo per confronto (Camera su 630 fino al 2018, 400 dal 2022; Senato su 315 e 200), estero e regioni autonome compresi
def prepara(a):
    p=P[str(a)];co=list(dict.fromkeys(p['coalizioni']));coal=np.array([co.index(k) for k in p['coalizioni']]);C=np.array([p['camera'][r] for r in G.REGIONI],float);S=np.array([p['senato'][r] for r in G.REGIONI],float)
    def fuori(cam):
        """voti di Valle d'Aosta e Trentino-Alto Adige per lista; quelli dei simboli comuni vanno alla lista piu' grande della coalizione: contano solo per la somma"""
        v=np.zeros(len(coal));alt=0
        for l,x in p['aosta_trentino'][cam].items():
            if l in p['liste']:v[p['liste'].index(l)]+=x
            elif l[0]=='+':m=[i for i in range(len(coal)) if co[coal[i]]==l[1:]];v[max(m,key=lambda i:C[:,i].sum())]+=x
            else:alt+=x
        return v,alt
    ac,xc=fuori('camera');as_,xs=fuori('senato')
    return p,co,coal,dict(VC=C[:,:-1].sum(0)[None],VR=S[None,:,:-1],coal=coal,TC=np.array([C[:,-1].sum()+xc]),TS=np.array([S[:,-1].sum()+xs]),ATC=ac[None],ATS=as_[None])
# eletti veri del centrodestra nel 2022 in Valle d'Aosta e Trentino-Alto Adige: contano per il tetto. Negli altri anni il tetto non c'entra o e' superato comunque
ELETTI_AT={2022:{'cdx':(3,3)}}
def anno(a,legge=None):
    p,co,coal,k=prepara(a);at=[np.array([[ELETTI_AT.get(a,{}).get(c,(0,0))[i] for c in co]]) for i in(0,1)];o=G.assegna(**k,R=G.regole(legge),at_c=at[0],at_s=at[1]);w=int(o['premio'][0])
    return dict(anno=a,premio=co[w] if w>=0 else None,quote={c:[round(float(o['quota_camera'][0,i]),2),round(float(o['quota_senato'][0,i]),2)] for i,c in enumerate(co)},
        camera={l:int(x) for l,x in zip(p['liste'],o['camera'][0]) if x},senato={l:int(x) for l,x in zip(p['liste'],o['senato'][0]) if x},di={l:c for l,c in zip(p['liste'],p['coalizioni'])},
        tetto=[bool(o['tetto_camera'][0]),bool(o['tetto_senato'][0])],eletti_at=ELETTI_AT.get(a,{}),coalizioni={c:[int(o['camera'][0][coal==i].sum()+o['premio_camera'][0,i]),int(o['senato'][0][coal==i].sum()+o['premio_senato'][0,i])] for i,c in enumerate(co)})
if __name__=='__main__':
    O=[anno(a) for a in(2006,2008,2013,2018,2022)]
    for o in O:
        o['senza_premio']=anno(o['anno'],'senza-premio')['coalizioni'];assert sum(x[0] for x in o['coalizioni'].values())==384 and sum(x[1] for x in o['coalizioni'].values())==189
        print(o['anno'],'premio:',o['premio'],'tetto',o['tetto'],{k:(o['quote'][k],v) for k,v in o['coalizioni'].items() if sum(v)},'senza',{k:v for k,v in o['senza_premio'].items() if sum(v)})
    (G.D/'ricostruzione.json').write_text(json.dumps(O,ensure_ascii=False,indent=1)+'\n',encoding='utf-8',newline='\n')
