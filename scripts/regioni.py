#!/usr/bin/env python3
"""Dove sono forti i partiti: indice regionale (quota nella regione / quota nazionale) per dividere il voto nazionale tra le 18 regioni. Serve al Senato.

Meta' politiche 2022, meta' europee 2024. Futuro Nazionale non ha mai votato: il suo indice e' a meta' strada tra le preferenze prese da Vannacci
alle europee 2024 (allora candidato della Lega in tutte le circoscrizioni) e una distribuzione uguale ovunque. E' un'ipotesi, scritta nella pagina.
L'errore tipico si misura prevedendo il Senato 2022 con gli indici del 2018. Si lancia a mano: dati/regioni.json non cambia fino al prossimo voto nazionale."""
import collections as C,csv,glob,json,re,sys
import numpy as np
import legge as G
D,REG=G.D,G.REGIONI
def norma(s):return re.sub('[^a-z]','',s.lower().replace('emilia romagna','emilia-romagna'))
NR={norma(r):i for i,r in enumerate(REG)}
LISTE24={'fdi':"FRATELLI D'ITALIA",'pd':'PARTITO DEMOCRATICO','m5s':'MOVIMENTO 5','fi':'FORZA ITALIA','lega':'LEGA','avs':'ALLEANZA VERDI','az':'AZIONE','sue':"STATI UNITI D'EUROPA",'lib':"LIBERTA"}
def europee():
    V=C.defaultdict(lambda:np.zeros(18));tot=np.zeros(18);cart=str(G.Q/'cache/ministero/Europee-20240609/Europee-20240609')+'/'
    for r in csv.DictReader(open(cart+'EUROPEE_SCRUTINI&LISTE_ITALIA_LivComune.csv',encoding='latin-1'),delimiter=';'):
        i=NR.get(norma(r['DESCREGIONE']))
        if i is None:continue
        n=int(r['NUMVOTI'] or 0);tot[i]+=n;d=r['DESCLISTA'].upper()
        for k,x in LISTE24.items():
            if d.startswith(x):V[k][i]+=n;break
    van=np.zeros(18)
    for f in glob.glob(cart+'Europee_Preferenze_Circ*_LivComune.csv'):
        for r in csv.DictReader(open(f,encoding='latin-1'),delimiter=';'):
            i=NR.get(norma(r['REGIONE']))
            if r['COGNOME'].strip().upper()=='VANNACCI' and i is not None:van[i]+=int(r['PREFERENZE'] or 0)
    return V,tot,van
def indice(v,tot):return (v/tot)/(v.sum()/tot.sum())
def main():
    P=json.loads((D/'politiche.json').read_text(encoding='utf-8'))
    def pol(a):
        p=P[a];M=np.array([p['senato'][r] for r in REG],float);return {l:M[:,i] for i,l in enumerate(p['liste'])},M.sum(1)
    v22,t22=pol('2022');v18,t18=pol('2018');e,te,van=europee();print('preferenze Vannacci nelle 18 regioni',int(van.sum()),'| liste 2024',{k:round(100*x.sum()/te.sum(),1) for k,x in e.items()})
    due=lambda a,b:(indice(v22[a],t22)+indice(e[b],te))/2
    I={k:due(k,k) for k in('fdi','pd','m5s','fi','lega','avs')};I['az']=due('aziv','az');I['iv']=due('aziv','sue');I['pe']=due('pe','sue');I['nm']=indice(v22['nm'],t22);I['sud-chiama-nord']=indice(np.maximum(v22['scn'],1),t22);I['fn']=(indice(van,te)+1)/2
    err=[]                                                                       # quanto sbaglia l'indice vecchio: 2018 -> 2022
    for l in('lega','fi','pd','m5s','fdi'):
        n=v22[l].sum()/t22.sum();stima=indice(v18[l],t18)*n;stima*=n*t22.sum()/(stima*t22).sum();err+=list(np.log((v22[l]/t22)/stima))
        print(l,'errore tipico',round(float(np.std(err[-18:])),3))
    r=float(np.std(err));print('rumore regionale (logaritmo)',round(r,3));print({k:dict(zip([x[:4] for x in REG],np.round(v,2))) for k,v in I.items() if k in('fn','lega')})
    a=P['2022']['aosta_trentino']['camera'];ta=sum(a.values());naz={k:v22[k].sum()/t22.sum() for k in v22};q=lambda k:round(a.get(k,0)/ta/naz[k],2)   # Valle d'Aosta e Trentino-Alto Adige, politiche 2022
    at=dict(voti=ta,indici={**{k:q(k) for k in('fdi','lega','fi','nm','pd','avs','pe','m5s')},'az':q('aziv'),'iv':q('aziv'),'sud-chiama-nord':0,'fn':1});print('Aosta e Trentino',at)
    (D/'regioni.json').write_text(json.dumps(dict(aosta_trentino=at,regioni=REG,voti=[int(x) for x in t22],rumore=round(r,3),indici={k:[round(float(x),3) for x in v] for k,v in I.items()}),ensure_ascii=False,indent=1),encoding='utf-8')
if __name__=='__main__':
    for x in(sys.stdout,sys.stderr):x.reconfigure(encoding='utf-8')
    main()
