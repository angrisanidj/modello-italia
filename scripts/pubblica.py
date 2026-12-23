#!/usr/bin/env python3
"""Raccoglie in dati/pubblico.json quello che serve alla pagina principale: previsione, medie, sondaggi, prova sulle elezioni passate, ricostruzione."""
import csv,datetime as dt,json,sys
from pathlib import Path
D=Path(__file__).resolve().parent.parent/'dati'
def j(n):return json.loads((D/n).read_text(encoding='utf-8'))
def righe(n):return list(csv.DictReader((D/n).open(encoding='utf-8')))
NOMI={'2001-05-13':'Politiche 2001','2004-06-12':'Europee 2004','2006-04-09':'Politiche 2006','2008-04-13':'Politiche 2008','2009-06-06':'Europee 2009','2013-02-24':'Politiche 2013','2014-05-25':'Europee 2014','2018-03-04':'Politiche 2018','2019-05-26':'Europee 2019','2022-09-25':'Politiche 2022','2024-06-09':'Europee 2024'}
def main():
    V,T,R,L,C,S,PL,F,TA=(j(x+'.json') for x in('previsione','test','ricostruzione','legge','calendario','scenari','prova_legge','fonte','taratura'));oggi=dt.date.fromisoformat(V['oggi'])
    M=righe('medie.csv');date=sorted({r['data'] for r in M});par=list(dict.fromkeys(r['partito'] for r in M));v={(r['data'],r['partito']):float(r['media']) for r in M}
    tieni=[d for i,d in enumerate(date) if (oggi-dt.date.fromisoformat(d)).days%7==0];serie={p:[round(v[d,p],2) if (d,p) in v else None for d in tieni] for p in par}
    E=[];
    for r in reversed(righe('sondaggi.csv')):
        y={a.split(':')[0]:float(a.split(':')[1]) for a in r['valori'].split()};E.append([r['fine'],r['istituto'],r['committente'],int(r['campione'] or 0),{k:x for k,x in y.items() if k in par}])
    # prova: a 150-180 giorni dal voto, come adesso, e a 16 giorni; solo coalizioni e liste, con i risultati veri
    dist=min((x['giorni'] for x in T['distanze']),key=lambda g:abs(g-V['giorni']));prova=dict(distanze=T['distanze'],vicina=dist,coalizioni=[dict(e=NOMI[x['data']],data=x['data'],g=x['giorni'],b=x['blocco'],m=x['media'],v=x['vero'],a=x['min'],z=x['max'],ok=x['dentro']) for x in T['coalizioni'] if x['giorni'] in(16,dist)],
        premio=[dict(anno=x['data'][:4],g=x['giorni'],p=x['p'],vero=x['vero']) for x in PL['casi'] if x['giorni'] in(16,dist)],brier=PL['brier'],secco=PL['brier_secco'],caso=PL['brier_ignoranza'],elezioni=[NOMI[d] for d in TA['elezioni']])
    ist={}
    for r in righe('effetti_istituto.csv'):
        if int(r['sondaggi'])>=5:ist.setdefault(r['istituto'],{})[r['partito']]=[float(r['effetto']),float(r['errore']),int(r['sondaggi'])]
    reg=righe('registro.csv');K=['oggi','giorni','simulazioni','ultimo_sondaggio','sondaggi','medie','risultati']
    O=dict({k:V[k] for k in K},fonte=F['aggiornata_al'],calendario=C,scenari=S,legge=L['leggi'],serie=dict(date=tieni,partiti=serie),elenco=E,prova=prova,istituti=ist,ricostruzione=[{k:x[k] for k in('anno','premio','quote','coalizioni','senza_premio')} for x in R],registro=[[r['data'],r['legge'],float(r['premio_cdx']),float(r['premio_csx']),float(r['nessuna'])] for r in reg])
    f=D/'pubblico.json';f.write_text(json.dumps(O,ensure_ascii=False,separators=(',',':')),encoding='utf-8',newline='\n');print(f.stat().st_size//1024,'KB',len(E),'sondaggi',len(tieni),'date',dist,len(ist),'istituti')
if __name__=='__main__':
    for x in(sys.stdout,sys.stderr):x.reconfigure(encoding='utf-8')
    main()
