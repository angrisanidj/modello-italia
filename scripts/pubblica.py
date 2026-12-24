#!/usr/bin/env python3
"""Raccoglie in dati/pubblico.json quello che serve alla pagina principale: previsione, medie, sondaggi, prova sulle elezioni passate, ricostruzione.
Le cento simulazioni da mostrare pesano piu' di tutto il resto: li' dentro ci sono solo quelle della previsione di partenza, le altre in dati/ipotesi, un file per ogni
ipotesi sulle alleanze, che la pagina scarica quando serve. `impronta` dice se i file sono dello stesso calcolo."""
import csv,datetime as dt,hashlib,json,sys
from pathlib import Path
from simula import BLOCCO,SENATO,RUMORE_COLLEGIO
from taratura import legami
D=Path(__file__).resolve().parent.parent/'dati'
def j(n):return json.loads((D/n).read_text(encoding='utf-8'))
def righe(n):return list(csv.DictReader((D/n).open(encoding='utf-8')))
NOMI={'2001-05-13':'Politiche 2001','2004-06-12':'Europee 2004','2006-04-09':'Politiche 2006','2008-04-13':'Politiche 2008','2009-06-06':'Europee 2009','2013-02-24':'Politiche 2013','2014-05-25':'Europee 2014','2018-03-04':'Politiche 2018','2019-05-26':'Europee 2019','2022-09-25':'Politiche 2022','2024-06-09':'Europee 2024'}
def main():
    V,T,R,L,C,S,PL,F,TA,CF=(j(x+'.json') for x in('previsione','test','ricostruzione','legge','calendario','scenari','prova_legge','fonte','taratura','confronto'));oggi=dt.date.fromisoformat(V['oggi'])
    M=righe('medie.csv');date=sorted({r['data'] for r in M});par=list(dict.fromkeys(r['partito'] for r in M));v={(r['data'],r['partito']):float(r['media']) for r in M}
    tieni=[d for i,d in enumerate(date) if (oggi-dt.date.fromisoformat(d)).days%7==0];serie={p:[round(v[d,p],2) if (d,p) in v else None for d in tieni] for p in par}
    E=[];sette=str(oggi-dt.timedelta(7));nuovi=0
    for r in reversed(righe('sondaggi.csv')):
        nuovi+=sette<r['pubblicazione']<=V['oggi'];y={a.split(':')[0]:float(a.split(':')[1]) for a in r['valori'].split()};E.append([r['fine'],r['istituto'],r['committente'],int(r['campione'] or 0),{k:x for k,x in y.items() if k in par}])
    # prova: alla distanza piu' vicina a quella di ogni data possibile e a 16 giorni
    vicine={k:min((x['giorni'] for x in T['distanze']),key=lambda g:abs(g-v)) for k,v in V['giorni'].items()};dist={16,*vicine.values()};prova=dict(distanze=T['distanze'],vicine=vicine,coalizioni=[dict(e=NOMI[x['data']],data=x['data'],g=x['giorni'],b=x['blocco'],m=x['media'],v=x['vero'],a=x['min'],z=x['max'],ok=x['dentro']) for x in T['coalizioni'] if x['giorni'] in dist],
        premio=[dict(anno=x['data'][:4],g=x['giorni'],p=x['p'],vero=x['vero']) for x in PL['casi'] if x['giorni'] in dist],brier=PL['brier'],secco=PL['brier_secco'],caso=PL['brier_ignoranza'],elezioni=[NOMI[d] for d in TA['elezioni']])
    # l'effetto dei partiti in ascesa: sondaggi, nostra stima e risultato in quattro casi, a 16 e a 150 giorni; e gli scarti da provare con «metti alla prova»
    er={(r['lista'],r['data'][:4],int(r['giorni'])):r for r in righe('errori_storici.csv')};casi=[('m5s','2013'),('m5s','2018'),('m5s','2022'),('fdi','2022')]
    prova['ascesa']=[dict(l=l,anno=a,**{f'g{g}':[float(er[l,a,g][k]) for k in('curva','media')] for g in(150,16)},v=float(er[l,a,16]['risultato'])) for l,a in casi]
    prova['regole']=CF['regole'];GA=j('gara.json');prova['gara']=dict(stime=GA['stime'],forme=GA['forme'],senza_due=GA['senza_due'],forchette=GA['forchette'][str((TA['opposti'],TA['larghezza']))]);prova['altri']=j('metodi.json');prova['pesi']=[{k:m[k] for k in('id','nome','errore','meglio')} for m in j('pesi.json')['metodi']];finale=j('finale.json')['mostra'];simula=dict(errori={})
    # «se si ripetesse l'errore del 2018 o del 2022»: per ogni data possibile, gli sbagli dei sondaggi su tutte le liste alla stessa distanza dal voto, sulle radici come in media.con_memoria.
    # Si riparte dalla stima senza memoria: quella corretta contiene gia' una parte degli stessi errori. sposta = differenza dalla stima di partenza; allora = punti sbagliati quella volta
    for k in V['giorni']:
        g=vicine[k];simula['errori'][k]={}
        for a in('2018','2022'):
            q={l:er[l,a,g] for l in V['partenza'] if (l,a,g) in er};simula['errori'][k][a]=dict(giorni=g,sposta={l:round(max(.3,(V['senza_memoria'][l]**.5+float(r['risultato'])**.5-float(r['senza_memoria'])**.5)**2)-V['partenza'][l],1) for l,r in q.items()},allora={l:round(float(r['risultato'])-float(r['senza_memoria']),1) for l,r in q.items()})
    # quello che serve a motore.js per rifare il conto nel browser: gli stessi numeri usati da simula.py
    X=j('regioni.json');sp=j('speciali.json');motore=dict(regioni=dict(seggi=[L['regioni'][r] for r in L['regioni']],voti=X['voti'],rumore=X['rumore'],indici=[X['indici'].get(l,[1]*18) for l in V['ordine']],at=[X['aosta_trentino']['indici'].get(l,.7) for l in V['ordine']],voti_at=X['aosta_trentino']['voti']),
        speciali={k:sp[k] for k in('quote_2022','camera','senato','estero_camera','estero_senato')},errori=[TA['a'],TA['b'],TA['legame'],TA['gradi']],legami=legami([BLOCCO.get(l,l) for l in V['ordine']],TA['legame'],TA['opposti']).round(5).tolist(),seggi=L['seggi'],rumori=[SENATO,RUMORE_COLLEGIO]);assert list(L['regioni'])==X['regioni']
    ist={}
    for r in righe('effetti_istituto.csv'):
        if int(r['sondaggi'])>=5:ist.setdefault(r['istituto'],{})[r['partito']]=[float(r['effetto']),float(r['errore']),int(r['sondaggi'])]
    reg=righe('registro.csv');K=['oggi','ordine','giorni','simulazioni','ultimo_sondaggio','sondaggi','medie','partenza','risultati','minori','alleati']
    O=dict({k:V[k] for k in K},fonte=F['aggiornata_al'],calendario=C,scenari=S,legge=L['leggi'],serie=dict(date=tieni,partiti=serie),elenco=E,prova=prova,istituti=ist,ricostruzione=[{k:x[k] for k in('anno','premio','quote','coalizioni','senza_premio')} for x in R],simula=simula,finale=finale,motore=motore,nuovi=nuovi,ricostruiti=max((r['data'] for r in reg if r['ricostruita']=='1'),default=None),registro=[[r['data'],r['quando'],float(r['magg_cdx']),float(r['magg_csx']),float(r['nessuna'])] for r in reg if r['voto']==(C['voto'] if r['quando']=='voto' else C['ipotesi'][r['quando']]['data'])])
    # le cento simulazioni: nel file principale quelle da cui parte la pagina, e per tutte quante finiscono in ogni esito (Campo Largo, nessuno, centrodestra)
    ip=O['impronta']=hashlib.sha256(json.dumps(V['risultati'],sort_keys=True).encode()).hexdigest()[:10];parte=f"{S['base']}|{L['attiva']}|{next(iter(V['giorni']))}";ris={};per={}
    for k,r in V['risultati'].items():
        r=dict(r);c=r.pop('campione');s,le,q=k.split('|');r['cento']=[sum(x[4]==e for x in c) for e in 'bna'];per.setdefault(s,{})[f'{le}|{q}']=c;ris[k]=r|(dict(campione=c) if k==parte else {})
    O['risultati']=ris;cart=D/'ipotesi';cart.mkdir(exist_ok=True)
    for f in cart.glob('*.json'):
        if f.stem not in per:f.unlink()
    for s,c in per.items():(cart/f'{s}.json').write_text(json.dumps(dict(impronta=ip,campioni=c),separators=(',',':')),encoding='utf-8',newline='\n')
    f=D/'pubblico.json';f.write_text(json.dumps(O,ensure_ascii=False,separators=(',',':')),encoding='utf-8',newline='\n');print(f.stat().st_size//1024,'KB',len(E),'sondaggi',len(tieni),'date',vicine,len(ist),'istituti')
if __name__=='__main__':
    for x in(sys.stdout,sys.stderr):x.reconfigure(encoding='utf-8')
    main()
