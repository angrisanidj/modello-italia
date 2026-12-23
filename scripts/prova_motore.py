#!/usr/bin/env python3
"""Elezioni a caso, contate con legge.py, da confrontare con motore.js (vedi prova_motore.mjs). Comprende i casi difficili: coalizioni sotto il 10%, tetti, liste vicine al 3%."""
import json,sys
import numpy as np
import legge as G
def main():
    rng=np.random.default_rng(5);S=json.loads((G.D/'scenari.json').read_text(encoding='utf-8'))['scenari'];R=json.loads((G.D/'regioni.json').read_text(encoding='utf-8'));w=np.array(R['voti'],float);out=[]
    LI=['fdi','pd','m5s','fi','lega','avs','fn','az','iv','pe','nm','sud-chiama-nord'];base=np.array([28,18,15,7,6,6,6,3.3,2.3,1.5,1.1,1.1])
    for tipo,rumore in(('vicini',.25),('lontani',.9),('piccoli',.6)):
        for s,sc in S.items():
            di={l:i for i,v in enumerate(sc['coalizioni'].values()) for l in v};coal=np.array([di[l] for l in LI]);g=coal.max()+1;n=60;m=base.copy()
            if tipo=='piccoli':m[[1,2]]=[2,2.5];m[5]=2.6                              # il centrosinistra sta intorno al 10%
            P=m*np.exp(rng.standard_normal((n,12))*rumore);P=100*P/(P.sum(1,keepdims=True)+rng.uniform(1,5,(n,1)))
            VC=P/100*w.sum();VR=P[:,None,:]/100*w[None,:,None]*np.exp(rng.standard_normal((n,18,12))*.3);AT=P*rng.uniform(3000,6000,(n,1));TC=rng.uniform(2e5,9e5,n);TS=rng.uniform(2e5,9e5,n);atc=rng.integers(0,4,(n,g));ats=rng.integers(0,4,(n,g))
            for k in G.L['leggi']:
                o=G.assegna(VC,VR,coal,G.regole(k),atc,ats,TC,TS,AT,AT)
                for i in range(n):out.append(dict(tipo=tipo,legge=k,coal=coal.tolist(),VC=VC[i].tolist(),VR=VR[i].tolist(),AT=AT[i].tolist(),TC=TC[i],TS=TS[i],atc=atc[i].tolist(),ats=ats[i].tolist(),premio=int(o['premio'][i]),camera=o['camera'][i].tolist(),senato=o['senato'][i].tolist()))
    json.dump(out,sys.stdout)
if __name__=='__main__':main()
