"""Voti per Comune di tutte le politiche dal 1948 al 2022, agganciati ai Comuni del 1 gennaio 2022 (quelli dei confini usati per le mappe).

1. nome nel file del Ministero -> Comune esistente quel giorno (elenchi ISTAT per data, comuni_istat.py). Il codice catastale segue il Comune anche se cambia provincia;
2. Comune di allora -> Comune del 2022: lo stesso, oppure quello in cui e' confluito (elenco ISTAT dei soppressi, dal 1865);
3. Comune del 2022 che allora non esisteva -> il Comune da cui e' nato, se l'elenco ISTAT lo dice. Altrimenti resta vuoto e la pagina lo scrive.
Quello che non si aggancia conta nei totali nazionali ma non sulla mappa: quanto pesa e' in ogni file."""
import collections as C,csv,difflib,glob,io,json,re,unicodedata,zipfile
from pathlib import Path
Q=Path(__file__).resolve().parent.parent;B=Q/'cache'/'ministero';I=Q/'cache'/'istat'
DATE='19480418 19530607 19580525 19630428 19680519 19720507 19760620 19790603 19830626 19870614 19920405 19940327 19960421 20010513 20060409 20080413 20130224 20180304 20220925'.split()
def leggi(f):
    b=Path(f).read_bytes()
    try:t=b.decode('utf-8-sig')
    except UnicodeDecodeError:t=b.decode('latin-1')
    return csv.DictReader(io.StringIO(t),delimiter=';')
def num(x):
    x=(x or '0').strip().strip('"');return int(float(x.replace(',','.') or 0))
def norma(s):
    s=unicodedata.normalize('NFD',s.upper());s=''.join(c for c in s if unicodedata.category(c)!='Mn');s=re.sub(r'\bS\.','SAN ',s);s=re.sub(r"[^A-Z0-9]+",' ',s).strip();s=re.sub(r"\bSANT? A ",'SANT A',s);return s.replace(' ','').replace('J','I').replace('Y','I')
def file(cam,d):
    k=B/f'{cam}-{d}';F=[x for x in glob.glob(str(k/'**'/'*'),recursive=True) if x.lower().endswith(('.txt','.csv'))];n=lambda x:Path(x).name.lower()
    if d<'2006':return [x for x in F if re.fullmatch(rf'{cam}-{d}(_proporzionale)?\.txt',n(x))]
    if d<'2018':return [x for x in F if re.match(rf'{cam}_(italia|vaosta)',n(x))]
    if d<'2022':return [x for x in F if 'livcomune' in n(x)]
    return [x for x in F if 'livcomune' in n(x) and 'scrutini' not in n(x)]
CITTA='ROMA|MILANO|NAPOLI|TORINO|PALERMO|GENOVA|BOLOGNA|FIRENZE|BARI|CATANIA|VENEZIA|VERONA|MESSINA|TRIESTE|PERUGIA|FOGGIA|FERRARA|CAGLIARI|SALERNO|PADOVA|REGGIO CALABRIA|TARANTO|MODENA|PARMA'
PALERMO={'ALTARELLO','BOCCADIFALCO','MONDELLO','VALDESI','PALLAVICINO','MOLO','UDITORE','ZISA','TRIBUNALI','PALAZZO REALE','CUBA','BRANCACCIO','MEZZOMONREALE','ORETO','VILLAGRAZIA','SFERRACAVALLO','TOMMASO NATALE',"MONTE PIETA'",'CHIAVELLI','SANTA MARIA DI GESU','CIACULLI','ROMAGNOLO','ACQUA DEI CORSARI','BANDITA','SETTECANNOLI'}
QUARTIERI=PALERMO|{'CENTRO URBANO','VILLAGGI','DUOMO','SAN MARCO','TRIBUNALE','BORGO'}   # Senato 1953 in Sicilia: Palermo, Messina e altre citta' quartiere per quartiere
def citta(com,coll):
    """le citta' divise in piu' collegi tornano una sola"""
    c=re.sub(r'\s+\d+$','',com.upper().strip());m=re.match(r'PARTE DI |PARTE DEL ',c)
    if m:return re.sub(r'^PARTE (DI|DEL) COMUNE (DI )?','',c)
    m=re.match(rf'({CITTA})(?: CENTRO(?: STORICO)?$| - )',c)
    if m:return m[1]
    if c in QUARTIERI:                                                          # il collegio porta il nome della citta'
        if c in PALERMO:return 'PALERMO'
        x=re.sub(r'[ -]*(\d+|I+)$','',coll.upper().strip())
        return x if x else c
    return c
def voti(cam,d):
    """{(circoscrizione, provincia o collegio, Comune): dict(e, v, l=Counter(lista))}"""
    O={};visti=set();cand=C.defaultdict(dict);PL=C.Counter();scr={}
    def riga(k):return O.setdefault(k,dict(e=0,v=0,l=C.Counter()))
    for f in file(cam,d):
        sep=Path(f).name
        for r in leggi(f):
            g=lambda *n:next((r[x] for x in n if x in r and r[x] is not None),'')
            circ=g('CIRCOSCRIZIONE','CIRC-REG','REGIONE') or "VALLE D'AOSTA";com=g('COMUNE').strip();pr=g('PROVINCIA');coll=g('COLLEGIO','COLLEGIOUNINOMINALE','COLLUNINOM')
            com=citta(com,coll);k=(circ.strip().upper(),pr.strip().upper(),com.upper());o=riga(k);h=(k,coll,sep)
            if h not in visti:visti.add(h);o['e']+=num(g('ELETTORI','ELETTORI_TOTALI','ELETTORITOT'));o['v']+=num(g('VOTANTI','VOTANTI_TOTALI','VOTANTITOT'))
            li=g('LISTA','DESCRLISTA','CONTRASSEGNO').strip();v=num(g('VOTI_LISTA','VOTILISTA','TOTVOTI'))
            if d>='2018' and ('VOTI_CANDIDATO' in r or 'VOTICANDIDATO' in r):    # voti al solo candidato: divisi tra le sue liste come fa la legge, collegio per collegio
                c=(circ,coll,g('COGNOME'),g('NOME'));x=cand[c].setdefault(k,[num(g('VOTI_CANDIDATO','VOTICANDIDATO')),C.Counter()]);x[1][li]+=v;PL[c,li]+=v
            else:o['l'][li]+=v
    T=C.Counter()
    for (c,l),v in PL.items():T[c]+=v
    per=C.defaultdict(dict)
    for (c,l),v in PL.items():per[c][l]=v
    for c,x in cand.items():
        for k,(tot,l) in x.items():
            resto=max(0,tot-sum(l.values()))
            for li,v in l.items():O[k]['l'][li]+=v
            if resto:
                for li,p in per[c].items():O[k]['l'][li]+=resto*p/T[c] if T[c] else 0
                if not T[c]:O[k]['l'][li]+=resto
    if cam=='camera' and '1994'<=d<'2002':                                      # in Valle d'Aosta c'era solo il collegio uninominale: i voti sono dei candidati
        for x,cosa in(('Cand','l'),('Scr','e')):
            for r in leggi(glob.glob(str(B/f'{cam}-{d}'/f'*Uninom_{x}*'))[0]):
                if 'AOSTA' not in r['circ'].upper():continue
                o=riga(("VALLE D'AOSTA",'',r['comune'].upper()))
                if cosa=='l':o['l'][r['descrcontrass']]+=num(r['TOTVOTI'])
                else:o['e']+=num(r['elettoritot']);o['v']+=num(r['NUMVOTANTITOTALI'])
    if d=='20220925':                                                           # Valle d'Aosta e Trentino al Senato: elettori e votanti sono in un file a parte
        for f in glob.glob(str(B/f'{cam}-{d}'/'*crutini.csv')):
            for r in leggi(f):
                r={k.upper():v for k,v in r.items()};k=((r.get('REGIONE') or "VALLE D'AOSTA").upper(),'',(r.get('COMUNE') or r.get('DENOMINAZIONE')).upper())
                if k in O:O[k]['e']+=num(r.get('NUMELETTORI') or r.get('ELETTORITOTALI'));O[k]['v']+=num(r.get('VOTANTITOT') or r.get('VOTANTITOTALI'))
    return {k:o for k,o in O.items() if o['e'] or o['v'] or sum(o['l'].values())}   # righe tutte a zero: dati mancanti, non un Comune senza elettori
# ---------- Comuni ----------
def elenco(data):return json.loads((I/f'comuni-{data}.json').read_text(encoding='utf-8'))
OGGI=elenco('2022-01-01');CAT22={r[4]:i for i,r in enumerate(OGGI)};REGIONI=sorted({r[3] for r in OGGI})
def _soppressi():
    z=zipfile.ZipFile(I/'soppressi.zip');n=next(x for x in z.namelist() if x.endswith('.csv'));R=list(csv.reader(io.StringIO(z.read(n).decode('latin-1')),delimiter=';'))[1:];out=C.defaultdict(list)
    for r in R:
        if len(r)>8 and r[6].count('/')==2:g,m,a=r[6].split('/');out[norma(r[4]),r[1]].append((f'{a}-{m:0>2}-{g:0>2}',norma(r[8]),r[10] or r[1],r[5]))
    z=zipfile.ZipFile(I/'variazioni.zip');n=next(x for x in z.namelist() if x.endswith('.csv'));nati={};nomi={}
    for r in list(csv.reader(io.StringIO(z.read(n).decode('latin-1')),delimiter=';'))[1:]:
        if r[1].strip()=='CS' and norma(r[5])!=norma(r[9]):nati.setdefault(norma(r[5]),[]).append((r[0],norma(r[9])))
        if r[1].strip()=='CD':nomi.setdefault(norma(r[5]),norma(r[9]))
    return out,nati,nomi
SOPP,NATI,NOMI=_soppressi()
NATI.setdefault(norma('Santa Maria la Carità'),[]).append(('1978',norma('Gragnano')))   # l'elenco ISTAT non lo dice e i soli elettori indicherebbero Castellammare
N22=C.defaultdict(list)
for i,r in enumerate(OGGI):
    for x in{norma(r[1]),norma(r[5])}:N22[x].append(i)
# nomi del Ministero che nessun elenco riconosce: (nome, regione) -> Comune del 2022
ALIAS={k:v for k,v in {('SAN BARTOLOMEO V.C.','Lombardia'):'San Bartolomeo Val Cavargna',('SAN NAZZARO V.C.','Lombardia'):'San Nazzaro Val Cavargna',('VENARIA','Piemonte'):'Venaria Reale',("VIALE D'ASTI",'Piemonte'):'Viale',('CAMAGNA','Piemonte'):'Camagna Monferrato',('CERRINA','Piemonte'):'Cerrina Monferrato',('CERRETO DELLE LANGHE','Piemonte'):'Cerretto Langhe',
 ('ZEME LOMELLINA','Lombardia'):'Zeme',('MONTICELLO','Lombardia'):'Monticello Brianza',('OLGIATE CALCO','Lombardia'):'Olgiate Molgora',('BRACCA DI COSTA SERINA','Lombardia'):'Bracca',('ALME CON VILLA','Lombardia'):'Almè',("ALME' CON VILLA",'Lombardia'):'Almè',('VANZANO CON S CARLO','Piemonte'):'Vanzone con San Carlo',
 ('MACCAGNO','Lombardia'):'Maccagno con Pino e Veddasca',('RO FERRARESE','Emilia-Romagna'):'Riva del Po',('PAGANICO','Lazio'):'Paganico Sabino',('BASTIA','Umbria'):'Bastia Umbra',('PORTO CIVITANOVA','Marche'):'Civitanova Marche',('PORTOCIVITANOVA','Marche'):'Civitanova Marche',('BAGNI DI CASCIANA','Toscana'):'Casciana Terme Lari',
 ('PASIANO','Friuli-Venezia Giulia'):'Pasiano di Pordenone',('SESSANO DEL MOLISE','Molise'):'Sessano del Molise',('SAN FELICE','Trentino-Alto Adige/Südtirol'):'Senale-San Felice',('SENALE','Trentino-Alto Adige/Südtirol'):'Senale-San Felice',('SIAMANNA-SIAPICCIA','Sardegna'):'Siamanna',('LAINO BRUZIO','Calabria'):'Laino Borgo',
 ('BARBARANO VICENTINO','Veneto'):'Barbarano Mossano',('MOSSANO','Veneto'):'Barbarano Mossano',('SALETTO','Veneto'):'Borgo Veneto',('MEGLIADINO SAN FIDENZIO','Veneto'):'Borgo Veneto',("SANTA MARGHERITA D'ADIGE",'Veneto'):'Borgo Veneto',('LIVO TN','Trentino-Alto Adige/Südtirol'):'Livo',('MONTEFALCONE DAL SANNIO','Molise'):'Montefalcone nel Sannio',('CANTALUPO DEL SANNIO','Molise'):'Cantalupo nel Sannio',('MACCHIA VALFORTE','Molise'):'Macchia Valfortore'}.items()}
def alias(nome,R):
    for g in R:
        v=ALIAS.get((nome,g))
        if v:
            k=next((i for i in N22.get(norma(v),[]) if OGGI[i][3]==g),None)
            if k is not None:return k
def verso_oggi(nome,data,reg,giro=0):
    """indice 2022 del Comune in cui e' confluito 'nome' dopo 'data'"""
    if giro>6:return None
    c=[i for i in N22.get(nome,[]) if OGGI[i][3]==reg]
    if c and giro:return c[0]
    s=sorted(x for (n,_),v in SOPP.items() if n==nome for x in v if x[0]>=data)
    for g,n2,_,_ in s:
        if n2==nome:continue
        k=verso_oggi(n2,g,reg,giro+1)
        if k is not None:return k
    if nome in NOMI:return verso_oggi(NOMI[nome],data,reg,giro+1)
    return c[0] if c else None
def regione(x):
    x=norma(re.sub(r'\s*\d+$','',x.split('/')[0]));return next((r for r in REGIONI if norma(r.split('/')[0]) in(x,x.replace('ABRUZZIEMOLISE','ABRUZZO'))),None)
def aggancia(O,data):
    """({indice 2022: [chiavi]}, {indice 2022: provincia di allora}, non agganciati, {indice 2022: indice genitore})"""
    E=elenco(data);per_p=C.defaultdict(list);per_r=C.defaultdict(list);tutti=C.defaultdict(list)
    for r in E:
        for x in{norma(r[1]),norma(r[5]),norma(r[5].split('/')[0])}:per_p[x,norma(r[2].split('/')[0])].append(r);per_r[x,r[3]].append(r);tutti[x].append(r)
    alt=C.defaultdict(list)                                                     # altri nomi, da tutte le date
    for f in I.glob('comuni-*.json'):
        for r in json.loads(f.read_text(encoding='utf-8')):
            if r[4]:alt[norma(r[1])].append(r)
    cat={r[4]:r for r in E};pos={};prov={};male=[];usati=C.Counter();nomi_reg=C.defaultdict(list)
    for x,r in per_r:nomi_reg[r].append(x)
    def di_allora(i,nome,p):
        """provincia di quel giorno per un Comune trovato con ALIAS: quella dell'elenco ISTAT, quella scritta nel file, oppure quella che allora aveva piu' Comuni della provincia di oggi"""
        if OGGI[i][4] in cat:return cat[OGGI[i][4]][2]
        if per_r.get((norma(nome),OGGI[i][3])):return per_r[norma(nome),OGGI[i][3]][0][2]
        n=next((r[2] for r in E if p and norma(r[2].split('/')[0])==norma(p)),None);return n or C.Counter(cat[r[4]][2] for r in OGGI if r[2]==OGGI[i][2] and r[4] in cat).most_common(1)[0][0]
    prc=C.defaultdict(C.Counter)                                                # regioni piu' probabili di ogni circoscrizione
    for k in O:
        for r in tutti.get(norma(k[2]),[])[:1]:prc[k[0]][r[3]]+=1
    for k in O:
        x=norma(k[2]);R=[regione(k[0])] if regione(k[0]) else [r for r,q in prc[k[0]].most_common() if q>.12*sum(prc[k[0]].values())];c=per_p.get((x,norma(k[1])),[]) if k[1] else []
        c=c or [r for g in R for r in per_r.get((x,g),[])]
        if not c:
            y=[r for r in alt.get(x,[]) if not R or r[3] in R];c=[cat[r[4]] for r in y if r[4] in cat][:1] or y[:1]
            c=c or (tutti[x] if len(tutti.get(x,[]))==1 else [])               # per ultimo: un omonimo di un'altra regione ingannerebbe (Calliano, Asti e Trento)
        if not c and alias(k[2],R) is None:
            z=[(difflib.SequenceMatcher(None,x,n).ratio(),n,g) for g in R for n in nomi_reg[g] if n[:1]==x[:1] or n[-4:]==x[-4:]];z=max(z,default=(0,))
            if z[0]>=.84 or (z[0] and len(x)>=9 and (z[1].startswith(x) or x.startswith(z[1])) and len(z[1])>=6):c=per_r[z[1],z[2]]
        i=alias(k[2],R)
        if i is not None:pos.setdefault(i,[]).append(k);prov.setdefault(i,di_allora(i,k[2],k[1]));continue
        if not c:male.append(k);continue
        r=c[0];i=CAT22.get(r[4])
        if i is None or not r[4]:i=verso_oggi(norma(r[1]),data,r[3])
        if i is None:male.append(k);continue
        pos.setdefault(i,[]).append(k);prov[i]=r[2] if norma(r[1])==norma(OGGI[i][1]) or i not in prov else prov[i]
    gen={};manca=set()
    for i,r in enumerate(OGGI):
        if i in pos:continue
        if r[4] in cat:manca.add(i);continue                                     # il Comune esisteva: e' il file del Ministero a non averlo
        n=norma(r[1])
        for p in [p for a,p in NATI.get(n,[]) if a>=data[:4]]:
            j=next((j for j in N22.get(p,[]) if OGGI[j][3]==r[3] and j in pos),None)
            if j is not None and j!=i:gen[i]=j;break
    return pos,prov,male,gen,manca
def deduci(serie):
    """serie: [(data, {indice: elettori}, gen, manca)] in ordine di tempo. Per i Comuni non ancora nati di cui l'ISTAT non dice l'origine: il vicino i cui elettori
    calano, quando nasce il nuovo, di almeno meta' degli elettori del nuovo. Restituisce {data: {indice: genitore dedotto}}"""
    V=json.loads((I/'vicini.json').read_text(encoding='utf-8'));out={}
    for q,(data,E,gen,manca) in enumerate(serie):
        out[data]={};fut=serie[q+1:]
        for i in range(len(OGGI)):
            if i in E or i in gen or i in manca:continue
            f=next((x for x in fut if i in x[1]),None);prima=None
            if not f:continue
            prima=[x for x in serie[:serie.index(f)] if x[0]>=data][-1]         # l'ultima elezione senza il nuovo Comune
            tot0,tot1=sum(prima[1].values()),sum(f[1].values());cre=tot1/tot0;b=None
            for j in V[i]:
                if j in prima[1] and j in f[1] and j in E:
                    calo=prima[1][j]*cre-f[1][j]
                    if calo>=.5*f[1][i] and (b is None or abs(calo-f[1][i])<b[0]):b=(abs(calo-f[1][i]),j)
            if b:out[data][i]=b[1]
    return out
