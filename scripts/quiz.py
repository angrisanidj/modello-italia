#!/usr/bin/env python3
"""«Quanto ne sai di politica italiana?»: prepara dati/quiz.json per quiz.html.

    python scripts/quiz.py             controlla le domande scritte a mano, ricava le altre dai nostri dati e scrive dati/quiz.json
    python scripts/quiz.py verifica    ricontrolla sulla pagina della fonte la citazione di ogni domanda scritta a mano: non cambia niente
    python scripts/quiz.py foto        scarica da Wikimedia Commons i ritratti dei Presidenti (immagini/presidenti, dati/presidenti.json)

Si lancia a mano. Le domande scritte a mano stanno in dati/quiz_domande.json, una per riga: la prima risposta e' quella giusta, `c` e' la frase della
fonte che la prova (non va in pagina). Mappe, risultati e simboli vengono dai dati del sito: se la risposta scritta qui non torna con i dati, lo script si ferma.
Le domande sui partiti di oggi non sono qui: le crea quiz.js da dati/posizioni.json, cosi' seguono da sole le posizioni aggiornate."""
import collections as C,concurrent.futures as F,hashlib,html,io,json,re,sys,time,unicodedata,urllib.parse,urllib.request
from pathlib import Path
Q=Path(__file__).resolve().parent.parent;D=Q/'dati';sys.stdout.reconfigure(encoding='utf-8')
leggi=lambda p:json.loads((D/p).read_text(encoding='utf-8'))
num=lambda x,d=1:f'{x:.{d}f}'.replace('.',',')
UA={'User-Agent':'controllo-fonti/1.0','Accept-Language':'it'}                      # Wikipedia vuole un nome vero, non quello di un browser
# ---------- Presidenti: ritratto su Commons e anni
PRESIDENTI=[('Enrico De Nicola','Enrico De Nicola (cropped).jpg','1948','1948'),('Luigi Einaudi','Luigi Einaudi 1948 portrait.jpg','1948','1955'),('Giovanni Gronchi','Giovanni Gronchi hq (cropped).jpg','1955','1962'),
 ('Antonio Segni','Antonio Segni Official 1962.jpg','1962','1964'),('Giuseppe Saragat','Giuseppe Saragat (cropped).jpg','1964','1971'),('Giovanni Leone','Giovanni Leone Official.jpg','1971','1978'),
 ('Sandro Pertini','Sandro Pertini Official.jpg','1978','1985'),('Francesco Cossiga','Cossiga Francesco.jpg','1985','1992'),('Oscar Luigi Scalfaro','Oscar Luigi Scalfaro portrait.jpg','1992','1999'),
 ('Carlo Azeglio Ciampi','Ciampi ritratto.jpg','1999','2006'),('Giorgio Napolitano','Presidente Napolitano.jpg','2006','2015'),('Sergio Mattarella','Sergio Mattarella Presidente della Repubblica Italiana.jpg','2015','')]
NOTE={'Enrico De Nicola':'Capo provvisorio dello Stato dal 1946, fu Presidente della Repubblica dal 1º gennaio al maggio 1948.','Sergio Mattarella':'È Presidente dal 2015: nel 2022 è stato eletto per la seconda volta.','Giorgio Napolitano':'Fu Presidente dal 2006 al 2015, il primo eletto due volte.'}
def prendi(u,n=30_000_000):
    for t in range(3):
        try:
            with urllib.request.urlopen(urllib.request.Request(u,headers=UA),timeout=25) as r:return r.read(n)
        except urllib.error.HTTPError as e:
            if e.code!=429 or t==2:raise
            time.sleep(min(20,int(e.headers.get('Retry-After') or 10))+1)
def foto():
    from PIL import Image
    k=dict(action='query',titles='|'.join('File:'+p[1] for p in PRESIDENTI),prop='imageinfo',iiprop='url|extmetadata',iiurlwidth=640,iiextmetadatafilter='LicenseShortName|LicenseUrl|Artist|Attribution',format='json',formatversion=2)
    I={p['title'].split(':',1)[1]:p['imageinfo'][0] for p in json.loads(prendi('https://commons.wikimedia.org/w/api.php?'+urllib.parse.urlencode(k)))['query']['pages']};dove=Q/'immagini'/'presidenti';dove.mkdir(exist_ok=True);R=[]
    for nome,f,da,a in PRESIDENTI:
        i=I[f];m={x:re.sub(r'\s+',' ',html.unescape(re.sub(r'<[^>]+>',' ',v['value']))).strip() for x,v in i['extmetadata'].items()};lic=m['LicenseShortName']
        if lic not in('Attribution','Public domain'):sys.exit(f'{nome}: licenza non prevista, {lic}')
        im=Image.open(io.BytesIO(prendi(i.get('thumburl') or i['url']))).convert('RGB');w,h=im.size;t=min(h,round(w*5/4));l=min(w,round(t*4/5));im=im.crop(((w-l)//2,0,(w-l)//2+l,t));im=im.resize((400,500),Image.LANCZOS)   # 4:5, si taglia in basso: il volto sta in alto
        s='-'.join(nome.lower().split())+'.webp';b=io.BytesIO();im.save(b,'WEBP',quality=80,method=6);(dove/s).write_bytes(b.getvalue())
        chi=m.get('Artist','');chi='Presidenza della Repubblica' if lic=='Attribution' else 'autore non indicato' if re.search('unknown',chi,re.I) or not chi else chi
        R.append(dict(nome=nome,file=s,v=hashlib.sha256(b.getvalue()).hexdigest()[:8],da=da,a=a,autore=chi,licenza='uso libero citando la fonte' if lic=='Attribution' else 'pubblico dominio',pagina=i['descriptionurl']));print(nome,w,h,len(b.getvalue())//1024,'KB',lic);time.sleep(1.2)
    (D/'presidenti.json').write_text('[\n'+',\n'.join(json.dumps(x,ensure_ascii=False) for x in R)+'\n]\n',encoding='utf-8',newline='\n')
# ---------- domande scritte a mano
def norma(s):s=unicodedata.normalize('NFKD',s.lower());return re.sub(r'[^a-z0-9]+','',''.join(c for c in s if not unicodedata.combining(c)))
def verifica():
    import posizioni as P
    R=leggi('quiz_domande.json');U=sorted({r['u'].split('~')[0] if 'wiki' not in r['u'] else r['u'] for r in R});B={};memoria=Q/'cache'/'pagine';memoria.mkdir(parents=True,exist_ok=True)
    def una(u):
        f=memoria/(hashlib.sha1(u.encode()).hexdigest()[:16]+'.bin')
        if f.exists() and '--rete' not in sys.argv:return f.read_bytes()
        try:
            if 'wikipedia' not in u:return P.prendi(u)
            b=prendi(u);f.write_bytes(b);time.sleep(.3);return b
        except Exception as e:print('  non letta:',u,e)
    with F.ThreadPoolExecutor(3) as ex:B=dict(zip(U,ex.map(una,U)))
    T={u:norma(P.testo(re.sub(rb'(?s)<(script|style)\b.*?</\1>',b' ',b) if b[:4]!=b'%PDF' else b)) for u,b in B.items() if b};male=0
    for r in R:
        u=r['u'].split('~')[0] if 'wiki' not in r['u'] else r['u'];z=[norma(x) for x in r['c'].split('…') if norma(x)]
        if not z or u not in T or not all(x in T[u] for x in z):male+=1;print('  da rivedere',r['id'],'|',r['c'] or 'manca la citazione','|',u)
    print(f'citazioni ritrovate: {len(R)-male} su {len(R)}')
# ---------- domande dai dati del sito
SIGLE={'Partito Democratico della Sinistra':'Partito Democratico della Sinistra','Partito Socialdemocratico (PSDI)':'Partito Socialdemocratico'}
nome=lambda n:SIGLE.get(n,n)
# simboli: solo quelli con licenza libera. [domanda «di chi», risposta, altre]
CHI=[('democrazia-cristiana-logo-elettorale.webp','Democrazia Cristiana',['Partito Liberale Italiano','Partito Repubblicano Italiano','Partito Nazionale Monarchico'],'Lo scudo crociato con la scritta «Libertas» era già il simbolo del Partito Popolare di don Luigi Sturzo.'),
 ('fdp-fronte-democratico-popolare-logo-1947-1948.webp','Fronte Democratico Popolare',['Partito Repubblicano Italiano','Unità Socialista','Movimento Sociale Italiano'],'Nel 1948 il volto di Garibaldi univa comunisti e socialisti in una lista sola.'),
 ('partito-repubblicano-italiano-logo-colored-italy-1946.webp','Partito Repubblicano Italiano',['Federazione dei Verdi','Partito Liberale Italiano','Partito dei Contadini'],'L’edera è il simbolo dei repubblicani, che la usano ancora oggi.'),
 ('logo-of-the-psdi-1948-1966-1969-1983.webp','Partito Socialdemocratico',['Partito Socialista Italiano','Partito Comunista Italiano','Partito Repubblicano Italiano'],'Il sole che sorge era il simbolo del PSDI, nato da una scissione dei socialisti nel 1947.')]
ANNO=[('blocco-nazionale.webp',1948,'Il Blocco Nazionale univa i liberali e il Fronte dell’Uomo Qualunque.'),('logo-of-psu-1966-1969.webp',1968,'Socialisti e socialdemocratici si erano uniti nel 1966. Si divisero di nuovo nel 1969.'),
 ('partito-di-unita-proletaria-logo.webp',1979,'Pochi anni dopo il PdUP confluì nel Partito Comunista Italiano.'),
 ('psi-logo-1993-1994.webp',1994,'Furono le ultime elezioni politiche del vecchio PSI, che si sciolse pochi mesi dopo.'),('patto-segni-logo-1994.webp',1994,'Il Patto Segni era la lista di Mario Segni, promotore dei referendum elettorali del 1991 e del 1993.'),
 ('alleanza-dei-progressisti.webp',1994,'I Progressisti riunivano il PDS, Rifondazione Comunista, i Verdi e altri partiti di sinistra.'),('polo-per-le-liberta.webp',1996,'Il Polo per le Libertà era il centrodestra di Silvio Berlusconi, senza la Lega Nord. Vinse l’Ulivo.'),
 ('logo-rinnovamento-italiano-italia-1996-1999.webp',1996,'Lamberto Dini era il presidente del Consiglio uscente. La sua lista era alleata con l’Ulivo.'),('popolari-per-prodi.webp',1996,'Popolari per Prodi riuniva il Partito Popolare e altre liste di centro alleate con l’Ulivo.'),
 ('logo-of-european-democracy.webp',2001,'Democrazia Europea era guidata da Sergio D’Antoni, ex segretario della CISL.'),('casa-delle-liberta.webp',2001,'La Casa delle Libertà era la coalizione di Silvio Berlusconi, che vinse le elezioni.',2006),
 ('movimento-5-stelle-logo.webp',2013,'Fu la prima elezione politica del Movimento. Sotto le stelle c’era l’indirizzo del blog di Beppe Grillo.'),('con-monti-per-l-italia.webp',2013,'Scelta Civica era la lista di Mario Monti, presidente del Consiglio uscente.'),
 ('free-and-equal-italy-logo.webp',2018,'Liberi e Uguali era guidata da Pietro Grasso, presidente del Senato uscente.'),('potere-al-popolo-logo-italy-2017.webp',2018,'Potere al Popolo era nato pochi mesi prima, da un centro sociale di Napoli.'),
 ('m5s-logo-2050.webp',2022,'Il 2050 è l’anno entro cui l’Unione europea vuole raggiungere la neutralità climatica.'),('people-s-union-italy-logo-2022-election.webp',2022,'Unione Popolare era guidata da Luigi de Magistris, ex sindaco di Napoli.')]
# il partito piu' votato in un Comune: (Comune, come si scrive in pagina, anno, risposta attesa, nota)
CITTA=[('Reggio di Calabria','a Reggio Calabria',1972,'Movimento Sociale Italiano','Due anni prima la città si era ribellata alla scelta di Catanzaro come capoluogo.'),('Milano','a Milano',1992,'Lega Nord',''),('Milano','a Milano',1983,'Partito Comunista Italiano',''),
 ('Torino','a Torino',1992,'Democrazia Cristiana','Dal 1963 al 1987 era stato sempre primo il PCI.'),('Napoli','a Napoli',1976,'Partito Comunista Italiano','L’anno prima il comunista Maurizio Valenzi era diventato sindaco.'),('Bolzano','a Bolzano',1987,'MSI-Destra Nazionale',''),
 ('Firenze','a Firenze',1948,'Democrazia Cristiana','Dal 1963 al 1987, invece, arrivò sempre primo il PCI.'),('Predappio','a Predappio',1976,'Partito Comunista Italiano','Nel paese dove nacque Mussolini la sinistra e il centrosinistra arrivarono sempre primi, dal 1948 al 2013.'),('Roma','a Roma',1994,'Alleanza Nazionale',''),
 ('Bari','a Bari',1994,'Alleanza Nazionale',''),('Verona','a Verona',1996,'Lega Nord',''),('Genova','a Genova',2018,'Movimento 5 Stelle','È la città di Beppe Grillo.'),('Perugia','a Perugia',2022,'Fratelli d’Italia','Dal 1963 al 2018 erano arrivati sempre primi partiti di sinistra o di centrosinistra.'),
 ('Trento','a Trento',2018,'Partito Democratico',''),('Venezia','a Venezia',1983,'Partito Comunista Italiano',''),('Palermo','a Palermo',2018,'Movimento 5 Stelle',''),('Varese','a Varese',1994,'Lega Nord','')]
semplice=lambda s:re.sub(r'[^a-z0-9]+','-',''.join(c for c in unicodedata.normalize('NFD',s.lower()) if not unicodedata.combining(c))).strip('-')
SITO='risultati.html'
def dai_dati():
    I=leggi('storia/indice.json');CAM=[x for x in I if x['cam']=='camera'];ANNI=[int(x['data'][:4]) for x in CAM];K=dict(zip(ANNI,CAM));N=[]
    quota=lambda a,n:next((100*z['v']/K[a]['voti'] for z in K[a]['liste'] if z['n']==n),0);aff=lambda a:100*K[a]['vo']/K[a]['el'];primi=lambda a:sorted(K[a]['liste'],key=lambda z:-z['v'])
    def d(i,a,t,r,s,u=SITO,f='I nostri dati: archivio del Ministero dell’Interno',**k):
        r=[str(x) for x in r];assert len(set(r))==4,(i,r);N.append(dict(id=i,a=a,t=t,r=r,s=s,u=u,f=f,**k))
    vicini=lambda a,vale:[x for x in sorted(ANNI,key=lambda x:(abs(ANNI.index(x)-ANNI.index(a)),x)) if x!=a and vale(x)]
    # mappe: tre anni diversi abbastanza da distinguersi, e diversi fra loro
    M=leggi('storia/miniature.json');V={int(x['a']):x for x in M['anni'] if x['cam']=='camera'};div=lambda a,b:sum(x!=y for x,y in zip(V[a]['v'],V[b]['v']))/len(V[a]['v'])
    for a in ANNI:
        o=[]
        for x in vicini(a,lambda x:div(a,x)>=.12):
            if len(o)<3 and all(div(x,y)>.02 for y in o):o.append(x)
        n=[z for z in V[a]['n'] if z[0]!='Altre liste' and z[1]>1][:4];d(f'm{a}','map','In che anno l’Italia ha votato così per la Camera?',[a]+o,'Prime per numero di province: '+', '.join(f'{nome(x)} ({y})' for x,y in n)+'.',f'{SITO}#camera-{a}',mappa=a)
    # risultati nazionali: la risposta si calcola, quella scritta serve da controllo
    def ch(vero,scritto):
        if vero!=scritto:sys.exit(f'i dati dicono {vero}, la domanda {scritto}')
        return scritto
    sotto=lambda k:next(a for a in ANNI if aff(a)<k);meglio=lambda *n:max(ANNI,key=lambda a:sum(quota(a,x) for x in n))
    def r_(i,a,t,s):p=primi(a);d(i,'ele',t,[nome(z['n']) for z in p if z['n']!='Altre liste'][:4],s or f'Le prime due liste: {nome(p[0]["n"])} {num(100*p[0]["v"]/K[a]["voti"])}%, {nome(p[1]["n"])} {num(100*p[1]["v"]/K[a]["voti"])}%.',f'{SITO}#camera-{a}')
    r_('n1',1994,'Quale lista fu la più votata alla Camera nel 1994?','');r_('n2',1996,'Quale lista fu la più votata alla Camera nel 1996?','');r_('n3',1976,'Quale partito fu il più votato alla Camera nel 1976?','');r_('n4',2018,'Quale lista fu la più votata alla Camera nel 2018?','')
    d('n5','ele','In quali elezioni politiche l’affluenza scese per la prima volta sotto l’80%?',[ch(sotto(80),2013),1994,2001,2018],f'Votò il {num(aff(2013))}% degli elettori. Nel 2008 era ancora l’{num(aff(2008))}%.',f'{SITO}#camera-2013')
    d('n6','ele','In quali elezioni politiche l’affluenza scese per la prima volta sotto il 90%?',[ch(sotto(90),1983),1968,1976,1994],f'Votò l’{num(aff(1983))}% degli elettori. Il massimo, vicino al 94%, è degli anni Cinquanta.',f'{SITO}#camera-1983')
    ch(round(aff(2022)),64);d('n7','ele','Quanti elettori su cento votarono alle politiche del 2022?',['64','55','73','81'],f'È l’affluenza più bassa di sempre alle politiche: {num(aff(2022))}% in Italia.',f'{SITO}#camera-2022')
    d('n8','ele','In quali elezioni la Democrazia Cristiana ebbe il risultato migliore?',[ch(meglio('Democrazia Cristiana'),1948),1958,1976,1987],f'Prese il {num(quota(1948,"Democrazia Cristiana"))}% dei voti alla Camera. Erano le prime elezioni politiche della Repubblica.',f'{SITO}#camera-1948')
    d('n9','ele','In quali elezioni il Partito Comunista Italiano ebbe il risultato migliore?',[ch(meglio('Partito Comunista Italiano'),1976),1953,1968,1987],f'Prese il {num(quota(1976,"Partito Comunista Italiano"))}% alla Camera, ma la DC restò davanti con il {num(quota(1976,"Democrazia Cristiana"))}%.',f'{SITO}#camera-1976')
    d('n10','ele','In quali elezioni la Democrazia Cristiana scese per la prima volta sotto il 30%?',[ch(next(a for a in ANNI if quota(a,'Democrazia Cristiana')<30),1992),1976,1983,1987],f'Prese il {num(quota(1992,"Democrazia Cristiana"))}%. Furono le sue ultime elezioni politiche.',f'{SITO}#camera-1992')
    ch(round(quota(2018,'Fratelli d’Italia')),4);d('n11','ele','Quanto prese Fratelli d’Italia nel 2018, quattro anni prima di diventare il primo partito?',['Circa il 4%','Circa il 2%','Circa il 10%','Circa il 17%'],f'Passò dal {num(quota(2018,"Fratelli d’Italia"))}% al {num(quota(2022,"Fratelli d’Italia"))}% del 2022.',f'{SITO}#camera-2022-2018')
    ch(0<quota(2013,'Movimento 5 Stelle')-quota(2013,'Partito Democratico')<1,True);d('n12','ele','Quanti punti di distacco ci furono tra Movimento 5 Stelle e Partito Democratico alla Camera nel 2013?',['Meno di 1','Circa 3','Circa 6','Circa 10'],f'In Italia il Movimento 5 Stelle prese il {num(quota(2013,"Movimento 5 Stelle"))}%, il Partito Democratico il {num(quota(2013,"Partito Democratico"))}%.',f'{SITO}#camera-2013')
    persi=(next(z['v'] for z in K[2018]['liste'] if z['n']=='Movimento 5 Stelle')-next(z['v'] for z in K[2022]['liste'] if z['n']=='Movimento 5 Stelle'))/1e6;ch(round(persi),6);d('n13','ele','Quanti voti perse il Movimento 5 Stelle tra il 2018 e il 2022?',['Circa 6 milioni','Circa 1 milione','Circa 3 milioni','Circa 9 milioni'],f'Alla Camera passò dal {num(quota(2018,"Movimento 5 Stelle"))}% al {num(quota(2022,"Movimento 5 Stelle"))}%.',f'{SITO}#camera-2022-2018')
    # citta'
    G=leggi('storia/confini.json');dove={c[0]:i for i,c in enumerate(G['comuni'])};S={}
    for j,(c,come,a,atteso,nota) in enumerate(CITTA,1):
        E=S.setdefault(a,leggi(f'storia/camera-{a}.json'));r=E['i'].index(dove[c]);l=E['l'][r];L=E['liste'];v=sorted(((l[k+1],L[l[k]]['n'] if l[k]<len(L) else 'Altre liste') for k in range(0,len(l),2)),reverse=True);v=[z for z in v if z[1]!='Altre liste'][:4];t=E['v'][r];ch(v[0][1].replace("'",'’'),atteso)
        d(f'c{j}','ele',f'Quale lista fu la più votata {come} alle politiche del {a}?',[nome(n) for _,n in v],f'Le prime due: {nome(v[0][1])} {num(100*v[0][0]/t)}%, {nome(v[1][1])} {num(100*v[1][0]/t)}%.'+(' '+nota if nota else ''),f'{SITO}#comune~{semplice(c)}~{semplice(G["province"][G["comuni"][dove[c]][1]])}')
        if 100*(v[0][0]-v[1][0])/t<1:print('  distacco sotto un punto:',c,a)
    # simboli
    X={}
    for n,l in leggi('loghi.json')['loghi'].items():
        for x in l:X.setdefault(x['file'],[n,x,[]])[2].append((x['dal'],x['al']))
    def libero(f):
        n,x,anni=X[f]
        if not x['libero']:sys.exit(f'{f}: simbolo senza licenza libera')
        return n,x,anni
    for j,(f,giusta,altre,s) in enumerate(CHI,1):n,x,_=libero(f);d(f'g{j}','sim','Di quale partito era questo simbolo?',[giusta]+altre,s,x['pagina'],'Wikimedia Commons',simbolo=f"{f}?v={x['v']}")
    for j,(f,a,s,*no) in enumerate(ANNO,1):
        n,x,anni=libero(f);assert any(p<=a<=q for p,q in anni),f;o=vicini(a,lambda y:y not in no and not any(p<=y<=q for p,q in anni));d(f'a{j}','sim','In quali elezioni politiche si vide questo simbolo?',[a]+o[:3],s,x['pagina'],'Wikimedia Commons',simbolo=f"{f}?v={x['v']}")
    # ritratti dei Presidenti
    R=leggi('presidenti.json')
    for j,p in enumerate(R):
        al=sorted((k for k in range(len(R)) if k!=j),key=lambda k:(abs(k-j),k))[:3];d(f'f{j+1}','pre','Chi è questo Presidente della Repubblica?',[p['nome']]+[R[k]['nome'] for k in al],NOTE.get(p['nome'],f"Fu Presidente dal {p['da']} al {p['a']}."),p['pagina'],'Foto: '+p['autore'],foto=f"{p['file']}?v={p['v']}")
    return N
def ordina(r):                                                                  # risposte fatte di numeri: in pagina vanno dal piu' piccolo al piu' grande
    k=[re.search(r'\d+(,\d+)?',re.sub(r'(?<=\d)\.(?=\d{3})','',x)) for x in r]
    return ''.join(map(str,sorted(range(4),key=lambda i:float(k[i][0].replace(',','.'))))) if all(k) else ''
def prepara():
    M=leggi('quiz_domande.json');N=dai_dati();T=[{k:v for k,v in x.items() if k!='c'} for x in M]+N;ids=[x['id'] for x in T]
    if len(ids)!=len(set(ids)):sys.exit('codici ripetuti')
    for x in T:
        o=x.get('o') or ordina(x['r'])
        if o:x['o']=o
        if len(x['r'])!=4 or len(set(x['r']))!=4:sys.exit(f"{x['id']}: servono quattro risposte diverse")
        if not x['t'].endswith('?') or "'" in x['t']+x['s']+''.join(x['r']):sys.exit(f"{x['id']}: punto interrogativo o apostrofo")
        if len(x['t'])>130 or len(x['s'])>240:sys.exit(f"{x['id']}: testo troppo lungo ({len(x['t'])}, {len(x['s'])})")
    (D/'quiz.json').write_text('{"domande":[\n'+',\n'.join(json.dumps(x,ensure_ascii=False,separators=(',',':')) for x in T)+'\n]}\n',encoding='utf-8',newline='\n')
    print(len(T),'domande:',', '.join(f'{k} {v}' for k,v in C.Counter(x['a'] for x in T).items()),f'({(D/"quiz.json").stat().st_size//1024} KB)')
if __name__=='__main__':{'foto':foto,'verifica':verifica}.get(sys.argv[1] if len(sys.argv)>1 else '',prepara)()
