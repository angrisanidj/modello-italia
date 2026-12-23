#!/usr/bin/env python3
"""Risultati ufficiali delle politiche 2006-2022 (Ministero dell'Interno, Eligendo), per lista e per regione, in dati/politiche.json.
Servono alla ricostruzione con la nuova legge e alla distribuzione regionale dei voti. File grezzi in cache/ministero (fuori da git).
Le coalizioni sono quelle vere di allora. Ogni totale di coalizione e' confrontato con la percentuale ufficiale: se non torna, si ferma."""
import collections as C,csv,json,sys
from legge import Q,D,REGIONI
for x in(sys.stdout,sys.stderr):x.reconfigure(encoding='utf-8')
B=Q/'cache'/'ministero'
def leggi(f):
    b=(B/f).read_bytes()
    try:t=b.decode('utf-8-sig')
    except UnicodeDecodeError:t=b.decode('latin-1')
    return list(csv.DictReader(t.splitlines(),delimiter=';'))
def n(x):return int(float((x or '0').strip().replace('.','').replace(',','.') or 0))
AT={'TRENTINO-ALTO ADIGE',"VALLE D'AOSTA"}
def regione(x):
    x=x.upper().strip().split('/')[0];x=x[:-2] if x[-2:-1]==' ' and x[-1].isdigit() else x;x=x.replace('EMILIA ROMAGNA','EMILIA-ROMAGNA').replace('FRIULI VENEZIA','FRIULI-VENEZIA').replace('TRENTINO ALTO','TRENTINO-ALTO')
    return x if x in AT else next(r for r in REGIONI if r.upper()==x)
# parole che riconoscono la lista -> id. L'ordine conta: vale la prima che si trova
S={2022:[('cdx',{'fdi':"FRATELLI D'ITALIA",'lega':'LEGA PER SALVINI','fi':'FORZA ITALIA','nm':'NOI MODERATI'}),('csx',{'pd':'PARTITO DEMOCRATICO','avs':'ALLEANZA VERDI','pe':'+EUROPA','ic':'IMPEGNO CIVICO'}),
  ('m5s',{'m5s':'MOVIMENTO 5'}),('aziv',{'aziv':'AZIONE - ITALIA VIVA'}),('italexit',{'italexit':'ITALEXIT'}),('up',{'up':'UNIONE POPOLARE'}),('isp',{'isp':'ITALIA SOVRANA'}),('scn',{'scn':'SUD CHIAMA'})],
 2018:[('cdx',{'lega':'LEGA','fi':'FORZA ITALIA','fdi':"FRATELLI D'ITALIA",'nci':"NOI CON L'ITALIA"}),('csx',{'pd':'PARTITO DEMOCRATICO','pe':'+EUROPA','insieme':'ITALIA EUROPA INSIEME','cp':'CIVICA POPOLARE','svp':'SVP'}),
  ('m5s',{'m5s':'MOVIMENTO 5'}),('leu',{'leu':'LIBERI E UGUALI'}),('pap',{'pap':'POTERE AL POPOLO'}),('casapound',{'casapound':'CASAPOUND'})],
 2013:[('csx',{'pd':'PARTITO DEMOCRATICO','sel':'SINISTRA ECOLOGIA','cd':'CENTRO DEMOCRATICO','svp':'SVP','megafono':'IL MEGAFONO','psi':'PARTITO SOCIALISTA ITALIANO','moderati':'=MODERATI'}),
  ('cdx',{'pdl':'IL POPOLO DELLA LIBERTA','lega':'LEGA NORD','fdi':"FRATELLI D'ITALIA",'destra':'LA DESTRA','gsud':'GRANDE SUD','mir':'MIR -','pens':'PARTITO PENSIONATI','intesa':'INTESA POPOLARE','equa':'LIBERI PER UNA','mpa':'MPA -','cantiere':'CANTIERE POPOLARE','tasse':'BASTA TASSE'}),
  ('monti',{'sc':'SCELTA CIVICA','sc_':'CON MONTI','udc':'UNIONE DI CENTRO','fli':'FUTURO E LIBERTA'}),('m5s',{'m5s':'MOVIMENTO 5'}),('rc',{'rc':'RIVOLUZIONE CIVILE'}),('fare',{'fare':'FARE PER FERMARE'})],
 2008:[('cdx',{'pdl':'IL POPOLO DELLA LIBERTA','lega':'LEGA NORD','mpa':"MOVIMENTO PER L'AUTONOMIA"}),('csx',{'pd':'PARTITO DEMOCRATICO','idv':'DI PIETRO'}),('udc',{'udc':'UNIONE DI CENTRO'}),('sa',{'sa':"LA SINISTRA L'ARCOBALENO"}),('destra',{'destra':'LA DESTRA'})],
 2006:[('csx',{'ulivo':"L'ULIVO",'ds':'DEMOCRATICI SINISTRA','dl':'DL.LA MARGHERITA','prc':'RIFONDAZIONE COMUNISTA','rnp':'LA ROSA NEL PUGNO','pdci':'COMUNISTI ITALIANI','idv':'DI PIETRO','verdi':'FEDERAZIONE DEI VERDI','udeur':'U.D.EUR','insieme':"INSIEME CON L'UNIONE",'pens':'PARTITO PENSIONATI','svp':'=SVP','socialisti':'I SOCIALISTI','consumatori':'LISTA CONSUMATORI','ala':'ALLEANZA LOMBARDA','lfv':'LIGA FRONTE VENETO','psdi':'PSDI','mre':'REPUBBLICANI EUROPEI'}),
  ('cdx',{'fi':'FORZA ITALIA','an':'ALLEANZA NAZIONALE','udc':'UNIONE DI CENTRO','lega':'LEGA NORD','dc':'DEM.CRIST.','as':'ALTERNATIVA SOCIALE','ft':'FIAMMA TRICOLORE','noeuro':'NO EURO','pu':'PENSIONATI UNITI','ambienta':'AMBIENTA','pli':'P.LIBERALE','sos':'S.O.S.','pri':'=PRI','nsic':'NUOVA SICILIA','patto':'PATTO PER LA SICILIA','pce':'PATTO CRIST','rif':'RIFORMATORI LIBERALI'})]}
# solo nei collegi di Valle d'Aosta e Trentino-Alto Adige: simboli comuni, da attribuire alla coalizione intera
COMUNI={2022:{'cdx':['LEGA PER SALVINI PREM.'],'csx':['CAMPOBASE','PARTITO DEMOCRATICO - +EUROPA']},2018:{},2013:{'csx':['SVP - PATT - PD','PD - SVP',"AUTONOMIE LIBERTE'"],'cdx':[]},2008:{'csx':['SVP - INSIEME','AUT.LIB.']},2006:{'csx':["L'UNIONE",'AUT.LIB.'],'cdx':["CASA DELLE LIBERTA'",'FI-AN']}}
UFFICIALI={2022:dict(c=dict(cdx=43.79,csx=26.13,m5s=15.43,aziv=7.79),s=dict(cdx=44.02,csx=25.99)),2018:dict(c=dict(cdx=37.0,csx=22.86,m5s=32.68),s=dict(cdx=37.5,csx=22.99,m5s=32.22)),2013:dict(c=dict(csx=29.55,cdx=29.18,m5s=25.56,monti=10.56),s=dict(csx=31.63,cdx=30.72,m5s=23.79)),
 2008:dict(c=dict(cdx=46.81,csx=37.55),s=dict(cdx=47.32,csx=38.01)),2006:dict(c=dict(csx=49.81,cdx=49.74),s=dict(cdx=50.21,csx=48.96))}
def quale(a,nome):
    nome=nome.strip()
    for k,l in S[a]:
        for i,t in l.items():
            if (nome==t[1:]) if t[0]=='=' else nome.startswith(t):return k,i.strip('_')
    return None
def righe(a):
    """(camera, regione, lista, voti)"""
    out=[];d={2022:'20220925',2018:'20180304',2013:'20130224',2008:'20080413',2006:'20060409'}[a]
    if a==2022:                                                                  # nei file i voti dati al solo candidato non sono ripartiti: si dividono tra le sue liste, collegio per collegio, come fa la legge
        for cam,f in(('c','camera-20220925/camera2022_Italia_LivComune.csv'),('s','senato-20220925/Senato_Italia_LivComune.csv')):
            L=C.Counter();cand={}
            for r in leggi(f):
                k=(r['CIRC-REG'],r['COLLUNINOM'],r['COGNOME'],r['NOME']);L[k,r['DESCRLISTA']]+=n(r['VOTILISTA']);cand[k,r['COMUNE']]=n(r['VOTICANDIDATO'])
            T=C.Counter();V=C.Counter()
            for (k,_),v in cand.items():T[k]+=v
            for (k,_),v in L.items():V[k]+=v
            for (k,l),v in L.items():out.append((cam,k[0],l,v*T[k]/V[k] if V[k] else 0))
        for cam,f in(('c','camera-20220925/camera2022_VAosta_LivComune.csv'),('s','senato-20220925/Senato_VAosta&Trentino_LivComune.csv')):
            for r in leggi(f):out.append((cam,r['REGIONE'],r['CONTRASSEGNO'],n(r['TOTVOTI'])))
    elif a==2018:
        for cam,f,g in(('c','camera-20180304/Camera2018_Liste_Italia_Liv_Circ.txt','CIRCOSCRIZIONE'),('s','senato-20180304/Senato2018_Liste_Italia_Liv_Reg.txt','REGIONE')):
            for r in leggi(f):out.append((cam,r[g],r['LISTA'],n(r['VOTILISTA'])))
        for cam,f in(('c','camera-20180304/Camera2018_VAosta_CandidCollUninom.txt'),('s','senato-20180304/Senato2018_VAosta_CandidCollUninom.txt')):
            for r in leggi(f):out.append((cam,"VALLE D'AOSTA",r['LISTA'],n(r['TOTVOTI'])))
    else:
        for r in leggi(f'camera-{d}/camera_italia-{d}.txt'):out.append(('c',r['CIRCOSCRIZIONE'],r['LISTA'],n(r.get('VOTI_LISTA') or r.get('VOTILISTA'))))
        for r in leggi(f'camera-{d}/camera_vaosta-{d}.txt'):out.append(('c',"VALLE D'AOSTA",r['LISTA'],n(r['VOTI_LISTA'])))
        for r in leggi(f'senato-{d}/senato_italia-{d}.txt'):out.append(('s',r['REGIONE'],r['LISTA'],n(r['VOTI_LISTA'])))
        for r in leggi(f'senato-{d}/senato_vaosta_trentino'+('_' if a==2008 else '-')+f'{d}.txt'):out.append(('s',r['REGIONE'],r['LISTA'],n(r['VOTI_LISTA'])))
    return out
def anno(a):
    V={'c':C.defaultdict(C.Counter),'s':C.defaultdict(C.Counter)};lis=C.OrderedDict()
    for k,l in S[a]:
        for i in l:lis.setdefault(i.strip('_'),k)
    for cam,g,l,v in righe(a):
        r=regione(g);q=quale(a,l)
        if r in AT:                                                              # qui conta la coalizione: serve solo per soglie e 42%
            com=next((k for k,t in COMUNI[a].items() if any(l.startswith(x) for x in t)),None);V[cam][r]['+'+com if com else (q[1] if q else 'altri')]+=v
        else:V[cam][r][q[1] if q else 'altri']+=v
    for cam in 'cs':                                                             # controllo sulle percentuali ufficiali: solo la parte d'Italia che le comprende
        senza=AT if cam=='s' else {"VALLE D'AOSTA"};T=C.Counter()
        if a==2018 and cam=='s':senza={"VALLE D'AOSTA"}
        for r,c in V[cam].items():
            if r in senza:continue
            for l,v in c.items():T['altri' if l=='altri' else (l[1:] if l[0]=='+' else lis[l])]+=v
        s=sum(T.values())
        for k,x in UFFICIALI[a][cam].items():
            y=100*T[k]/s;print(f"{a} {'Camera' if cam=='c' else 'Senato'} {k}: {y:.2f} (ufficiale {x})",'' if abs(y-x)<.12 else '  <-- NON TORNA')
            if abs(y-x)>.35:raise SystemExit('Totale di coalizione diverso da quello ufficiale')
    liste=list(lis);tab=lambda cam:{r:[round(V[cam][r][l]) for l in liste]+[round(V[cam][r]['altri'])] for r in REGIONI}
    def fuori(cam):
        o={}
        for r in AT:
            for l,v in V[cam][r].items():o[l]=o.get(l,0)+round(v)
        return o
    return dict(liste=liste,coalizioni=[lis[l] for l in liste],camera=tab('c'),senato=tab('s'),aosta_trentino=dict(camera=fuori('c'),senato=fuori('s')))
if __name__=='__main__':
    O={str(a):anno(a) for a in S};(D/'politiche.json').write_text(json.dumps(O,ensure_ascii=False,separators=(',',':'))+'\n',encoding='utf-8',newline='\n')
