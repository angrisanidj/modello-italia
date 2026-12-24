"""Simboli dei partiti: immagini/loghi/*.webp e dati/loghi.json.

A mano, quando cambia un simbolo o la tabella qui sotto. Prima si cerca su Wikimedia Commons, tra i file con licenza libera o di pubblico
dominio. Se manca, si usa quello che sta su Wikipedia (prefisso it: o en:): e' un marchio non libero, mostrato in piccolo solo per
identificare la lista (scelta di Daniele, 23 dicembre 2026), e nei crediti e' segnato a parte. Se un partito chiede di toglierlo, si toglie
la riga e si rilancia. Un simbolo entra solo se vale per la lista e per gli anni indicati: nel dubbio resta un cerchio colorato.
Serve Pillow, che non e' in requirements.txt perche' il giro automatico non usa questo script."""
import hashlib,html,io,json,re,sys,time,urllib.error,urllib.parse,urllib.request
from pathlib import Path
from PIL import Image,ImageChops,ImageDraw
R=Path(__file__).resolve().parent.parent;C=R/'cache'/'loghi';OUT=R/'immagini'/'loghi';LATO=112
# lista (il nome usato nelle pagine), file su Commons, primo e ultimo anno, se e' il simbolo di oggi, nota
T=[('Movimento 5 Stelle','MoVimento 5 Stelle logo.png',2013,2013,0),('Movimento 5 Stelle','Five Star Movement.svg',2018,2018,0),('Movimento 5 Stelle','M5S logo 2050.svg',2022,2022,1),
('Partito Democratico','PartitoDemocratico logo.png',2008,2018,1),('Partito Democratico','Partito Democratico 2022.png',2022,2022,0),
('Forza Italia','Forza Italia - Electoral logo (Italy, 1994).svg',1994,1994,0),('Forza Italia','Forza Italia - Electoral logo (Italy, 1996).svg',1996,1996,0),('Forza Italia','Forza Italia - logo (Italy, 1993-2009).svg',2001,2006,0),('Forza Italia','FI circle.jpg',2018,2018,1),('Forza Italia','Forza Italia 2022 electoral logo.png',2022,2022,0),
('Lega','LpSP Political Logo.png',2018,2022,0),('Noi Moderati','Noi Moderati - logo (Italy, 2024).svg',0,0,1),('Noi con l’Italia / Noi Moderati','Logo Noi con l\'Italia.svg',2018,2018,0),
('Azione','Azionelogo2022.jpg',0,0,1),('+Europa','Più Europa con Emma Bonino.png',2018,2022,1),
('Democrazia Cristiana','Democrazia Cristiana - Logo elettorale.svg',1948,1963,0),('Democrazia Cristiana','DC Party Logo (1968-1992).svg',1968,1992,0),
('Fronte Democratico Popolare','FDP-Fronte Democratico Popolare logo (1947-1948).svg',1948,1948,0),('Unità Socialista','Unita Socialista.jpg',1948,1948,0),('Blocco Nazionale','Blocco Nazionale.jpg',1948,1948,0),
('Partito Socialdemocratico (PSDI)','Logo of the PSDI (1948-1966) (1969-1983).svg',1953,1979,0),('Partito Socialdemocratico (PSDI)','Logo of the PSDI (1983-1992).svg',1983,1992,0),
('Partito Repubblicano Italiano','Partito Repubblicano Italiano - logo colored (Italy, 1946).svg',1948,1992,0,'l’edera, nel disegno del 1946'),
('Movimento Sociale Italiano','Movimento Sociale Italiano logo (1946-1953).png',1948,1948,0),('Movimento Sociale Italiano','Movimento Sociale Italiano logo (1953-1958).png',1953,1953,0),('Movimento Sociale Italiano','Msi 1958-1972.png',1958,1968,0),('Movimento Sociale Italiano','Msi 1972-1995.png',1972,1972,0),
('MSI-Destra Nazionale','MSI logo 1976.png',1976,1976,0),('MSI-Destra Nazionale','Msi 1972-1995.png',1979,1992,0),
('Partito Comunista Italiano','PCI logo (1951-1991)2.png',1953,1987,0),
('Partito Socialista Italiano','Partito Socialista Italiano (1947-1966;1969-1971).svg',1953,1963,0),('Partito Socialista Italiano','Partito Socialista Italiano (1971-1978).svg',1972,1976,0),('Partito Socialista Italiano','Logo of PSI (1978-1987).svg',1979,1983,0),('Partito Socialista Italiano','PSI logo (1987-1992).png',1987,1987,0),('Partito Socialista Italiano','Partito Socialista Italiano (1990-1993).png',1992,1992,0),('Partito Socialista Italiano','PSI logo (1993-1994).jpg',1994,1994,0),
('Partito Liberale Italiano','Logo of the PLI (1949-1979).svg',1953,1976,0),('Partito Liberale Italiano','Logo of PLI (1979-1994).svg',1979,1992,0),
('PSI-PSDI Unificati (PSU)','Logo of PSU (1966-1969).svg',1968,1968,0),('PSIUP','Partito Socialista Italiano di Unità Proletaria logo.svg',1968,1972,0),
('Democrazia Proletaria','Democrazia Proletaria.png',1976,1987,0),('PdUP','Partito di Unità Proletaria logo.svg',1979,1979,0),('Partito Pensionati','Partito pensionati.svg',1992,2006,0),
('Rifondazione Comunista','PRC logo (1991-1998).jpg',1992,1996,0),('Rifondazione Comunista','it:Rifondazione Comunista (1999-2004).svg',2001,2001,0),('Rifondazione Comunista','PRC logo (2004-2011).png',2006,2006,0),('Partito Popolare Italiano','Italian People\'s Party logo (1994).jpg',1994,1994,0),('Patto Segni','Patto Segni logo (1994).png',1994,1994,0),
('Progressisti','Alleanza dei Progressisti.svg',1994,1994,0),('Polo per le Libertà','Polo per le Libertà.svg',1996,1996,0),('Popolari per Prodi','POPOLARI PER PRODI.gif',1996,1996,0),('Rinnovamento Italiano','Logo Rinnovamento Italiano (Italia,1996-1999).svg',1996,1996,0),
('CCD-CDU','Biancofiore CCD CDU.svg',2001,2001,0),('Democrazia Europea','Logo of European Democracy.svg',2001,2001,0),('Casa delle Libertà','Casa delle Libertà.svg',2001,2001,0),('Comunisti Italiani','PdCI 2004.png',2006,2006,0),
('UDC','Logo UDC 2006-2008.svg',2006,2006,0),('UDC','Unione di Centro-Casini Presidente.svg',2008,2008,0),('UDC','Unione di Centro.svg',2013,2013,0),('Il Popolo della Libertà','Il Popolo della Libertà Berlusconi presidente.svg',2008,2013,0),
('Scelta Civica','Con Monti per l\'Italia.svg',2013,2013,0),('Liberi e Uguali','Free and Equal (Italy) logo.svg',2018,2018,0),('Potere al Popolo','Potere al Popolo! - Logo (Italy, 2017).svg',2018,2018,0),
('Italexit','Italexit logo (2022–2023).svg',2022,2022,0),('Unione Popolare','People\'s Union (Italy) Logo 2022 election.png',2022,2022,0),('Sud chiama Nord','Sud chiama Nord.png',0,0,1),
# marchi non liberi, da Wikipedia
('Partito Monarchico Popolare','en:Partito Monarchico Popolare (emblem).png',1958,1958,0),
('Fratelli d’Italia','it:Fratelli d\'Italia (2012).png',2013,2013,0),('Fratelli d’Italia','it:Fratelli d\'Italia (2017).svg',2018,2022,1),('Alleanza Verdi e Sinistra','en:Logo of the Greens and Left Alliance.svg',2022,2022,1,'versione attuale'),
('Italia Viva','it:Italia Viva logo elettorale.svg',0,0,1),('Futuro Nazionale','it:Futuro-Nazionale-logo.svg',0,0,1),('Azione - Italia Viva','en:Azione Italia Viva.png',2022,2022,0),('Italia Sovrana e Popolare','en:Logo of the Sovereign and Popular Italy.png',2022,2022,0),
('Partito Democratico della Sinistra','it:Partito Democratico della Sinistra.svg',1992,1996,0),('Democratici di Sinistra','it:Logo Democratici di Sinistra.svg',2001,2006,0),
('Alleanza Nazionale','it:Alleanza Nazionale.svg',1994,2001,0),('Alleanza Nazionale','en:Logo AN 2006.png',2006,2006,0),('La Margherita','it:Logo Margherita 2001.gif',2001,2001,0),('La Margherita','it:La Margherita.svg',2006,2006,0),
('L’Ulivo','it:Simbolo L\'Ulivo.jpg',1996,2001,0),('L’Ulivo','en:Logo Ulivo 2006.png',2006,2006,0),('Lega Nord','it:Lega Nord.svg',2001,2013,0),
('Italia dei Valori','it:Logo Italia dei Valori (2001).png',2001,2001,0),('Italia dei Valori','it:Logo Italia dei Valori (2005).png',2006,2006,0),('Italia dei Valori','it:Simbolo IdV.png',2008,2008,0),
('Verdi','it:Lista verde (Italia,1986-1990).svg',1987,1987,0),('Verdi','it:Verdi (politica).svg',1992,1996,0),('Verdi','it:Verdi (politica).png',2006,2006,0),('Partito Radicale','it:Partito Radicale.svg',1976,1987,0),('Lista Pannella','it:Lista Marco Pannella 1994.jpg',1994,1994,0),('Lista Pannella','it:Lista Emma Bonino - Simbolo (Italia, 2001).png',2001,2001,0,'Lista Emma Bonino'),
('La Rete','it:Logo La Rete - Movimento per la Democrazia.png',1992,1994,0),('Alleanza Democratica','it:Alleanza Democratica (Italia).svg',1994,1994,0),('Patto per l’Italia','en:Patto per l\'Italia logo.png',1994,1994,0),('Polo del Buon Governo','en:Logo of the Pole of Good Government.svg',1994,1994,0),
('Fiamma Tricolore','it:Fiamma Tricolore (1995).png',1996,2001,0),('La Rosa nel Pugno','en:LA ROSA NEL PUGNO.jpg',2006,2006,0),('Popolari-UDEUR','it:UDEUR.svg',2006,2006,0),('Insieme con l’Unione','en:Insieme.PNG',2006,2006,0),
('La Sinistra l’Arcobaleno','en:SINISTRA ARCOBALENO.jpg',2008,2008,0),('La Destra','it:La Destra.PNG',2008,2008,0),('Movimento per l’Autonomia','it:Movimento per le Autonomie.jpg',2008,2008,0),
('Sinistra Ecologia Libertà','it:Sinistra Ecologia Libertà.svg',2013,2013,0),('Rivoluzione Civile','it:Rivoluzione Civile.svg',2013,2013,0),('Fare per Fermare il Declino','it:Logo Fare per fermare il declino.png',2013,2013,0)]
# simboli forniti da Daniele, in immagini/loghi/originali: di questi non conosciamo un file su Commons o Wikipedia
PROPRI=[('Lega','lega-italia-federale-2026.png',2027,2027,1,'simbolo presentato al congresso di ottobre 2026'),('Partito Nazionale Monarchico','stella-e-corona.png',1948,1958),('Monarchici (PDIUM)','stella-e-corona.png',1963,1968),('Lista Pannella','lista-pannella-sgarbi-1996.png',1996,1996),('CCD-CDU','ccd-cdu-1996.png',1996,1996),('Il Girasole','il-girasole-2001.png',2001,2001)]
# contrassegni ufficiali visti nell'archivio storico delle elezioni del Ministero dell'Interno (elezionistorico.interno.gov.it), abbinati alle liste per numero di voti; ritagliati in originali/ministero
MINISTERO=[('Südtiroler Volkspartei', 'sudtiroler-volkspartei-1948.png', 1948, 1948), ('Südtiroler Volkspartei', 'sudtiroler-volkspartei-1953.png', 1953, 1992), ('Südtiroler Volkspartei', 'sudtiroler-volkspartei-1994.png', 1994, 1994),
    ('Südtiroler Volkspartei', 'sudtiroler-volkspartei-2001.png', 2001, 2001), ('Südtiroler Volkspartei', 'sudtiroler-volkspartei-2006.png', 2006, 2006), ('Südtiroler Volkspartei', 'sudtiroler-volkspartei-2008.png', 2008, 2008),
    ('Südtiroler Volkspartei', 'sudtiroler-volkspartei-2013.png', 2013, 2013), ('Südtiroler Volkspartei', 'sudtiroler-volkspartei-2018.png', 2018, 2018), ('Südtiroler Volkspartei', 'sudtiroler-volkspartei-2022.png', 2022, 2022),
    ('SVP con il centrosinistra', 'svp-con-il-centrosinistra-1996.png', 1996, 1996), ('SVP con il centrosinistra', 'svp-con-il-centrosinistra-2001.png', 2001, 2001), ('Partito dei Contadini', 'partito-dei-contadini-1948.png', 1948, 1948),
    ('Unione Socialista Indipendente', 'unione-socialista-indipendente-1953.png', 1953, 1953), ('Unità Popolare', 'unita-popolare-1953.png', 1953, 1953), ('Alleanza Democratica Nazionale', 'alleanza-democratica-nazionale-1953.png', 1953, 1953),
    ('PRI-Radicali', 'pri-radicali-1958.png', 1958, 1958), ('Comunità', 'comunita-1958.png', 1958, 1958), ('Il Manifesto', 'il-manifesto-1972.png', 1972, 1972),
    ('Nuova Sinistra Unita', 'nuova-sinistra-unita-1979.png', 1979, 1979), ('Democrazia Nazionale', 'democrazia-nazionale-1979.png', 1979, 1979), ('Partito Pensionati', 'partito-pensionati-1983.png', 1983, 1983),
    ('Liga Veneta', 'liga-veneta-1987.png', 1987, 1987), ('Lega Lombarda', 'lega-nord-1987.png', 1987, 1987), ('Lega Nord', 'lega-nord-1992.png', 1992, 1992),
    ('Lega Nord', 'lega-nord-1994.png', 1994, 1994), ('Lega Nord', 'lega-nord-1996.png', 1996, 1996), ('Partito Sardo d’Azione', 'partito-sardo-d-azione-1987.png', 1987, 1987),
    ('Lista Pannella', 'lista-pannella-1992.png', 1992, 1992), ('Lista Referendum', 'lista-referendum-1992.png', 1992, 1992), ('Caccia Pesca Ambiente (CPA)', 'cpa-1992.png', 1992, 1992),
    ('Socialdemocrazia', 'socialdemocrazia-1994.png', 1994, 1994), ('Socialista', 'socialista-1996.png', 1996, 1996), ('Comunisti Italiani', 'comunisti-italiani-2001.png', 2001, 2001),
    ('Nuovo PSI', 'nuovo-psi-2001.png', 2001, 2001), ('Nuovo PSI', 'nuovo-psi-2006.png', 2006, 2006), ('Alternativa Sociale Mussolini', 'alternativa-sociale-mussolini-2006.png', 2006, 2006),
    ('Fiamma Tricolore', 'fiamma-tricolore-2006.png', 2006, 2006), ('I Socialisti', 'i-socialisti-2006.png', 2006, 2006), ('Partito Socialista', 'partito-socialista-2008.png', 2008, 2008),
    ('Partito Comunista dei Lavoratori', 'partito-comunista-dei-lavoratori-2008.png', 2008, 2008), ('Sinistra Critica', 'sinistra-critica-2008.png', 2008, 2008), ('La Destra', 'la-destra-2013.png', 2013, 2013),
    ('Centro Democratico', 'centro-democratico-2013.png', 2013, 2013), ('Futuro e Libertà', 'futuro-e-liberta-2013.png', 2013, 2013), ('Grande Sud - MPA', 'grande-sud-mpa-2013.png', 2013, 2013),
    ('Grande Sud', 'grande-sud-2013.png', 2013, 2013), ('Il Megafono', 'il-megafono-2013.png', 2013, 2013), ('CasaPound', 'casapound-2018.png', 2018, 2018),
    ('Il Popolo della Famiglia', 'il-popolo-della-famiglia-2018.png', 2018, 2018), ('Italia Europa Insieme', 'italia-europa-insieme-2018.png', 2018, 2018), ('Civica Popolare Lorenzin', 'civica-popolare-lorenzin-2018.png', 2018, 2018),
    ('Italia agli Italiani', 'italia-agli-italiani-2018.png', 2018, 2018), ('Noi con l’Italia / Noi Moderati', 'noi-con-l-italia-noi-moderati-2022.png', 2022, 2022), ('Sud chiama Nord', 'sud-chiama-nord-2022.png', 2022, 2022),
    ('Vita', 'vita-2022.png', 2022, 2022), ('Impegno Civico', 'impegno-civico-2022.png', 2022, 2022), ('Unità Socialista-PRI', 'unita-socialista-pri-1948.png', 1948, 1948),
    ('MSI-Monarchici', 'msi-monarchici-1958.png', 1958, 1958), ('MSI-Monarchici', 'msi-monarchici-1963.png', 1963, 1963), ('MSI-Monarchici', 'msi-monarchici-1968.png', 1968, 1968),
    ('PCI-PSI', 'pci-psi-1958.png', 1958, 1958), ('DC-PRI', 'dc-pri-1963.png', 1963, 1963), ('PCI-PSIUP', 'pci-psiup-1968.png', 1968, 1972),
    ('PCI-PSIUP-Partito Sardo d’Azione', 'pci-psiup-partito-sardo-d-azione-1972.png', 1972, 1972), ('PLI-PRI-PSDI', 'pli-pri-psdi-1976.png', 1976, 1983), ('PLI-PRI', 'pli-pri-1983.png', 1983, 1983),
    ('PSI-PSDI-Radicali', 'psi-psdi-radicali-1987.png', 1987, 1987), ('Per la Calabria', 'per-la-calabria-1992.png', 1992, 1992), ('La Lega Casalinghe-Pensionati', 'la-lega-cas-pens-1992.png', 1992, 1992),
    ('Polo delle Libertà', 'polo-delle-liberta-1994.png', 1994, 1994), ('Lega Alpina Lumbarda', 'lega-alpina-lumbarda-1994.png', 1994, 1994), ('Forza Italia-CCD', 'fi-ccd-1994.png', 1994, 1994),
    ('Progressisti (Rifondazione)', 'progressisti-rifondazione-1996.png', 1996, 1996), ('L’Ulivo-Partito Sardo d’Azione', 'l-ulivo-partito-sardo-d-azione-1996.png', 1996, 1996), ('Alleanza Lombarda Autonomia', 'alleanza-lombarda-autonomia-2001.png', 2001, 2001),
    ('Liga Fronte Veneto', 'liga-fronte-veneto-2001.png', 2001, 2001)]
PIENI={'LpSP Political Logo.png','Blocco Nazionale.jpg'}                                   # rettangolari per scelta del partito: niente fondo bianco tondo
AUTORI={'PartitoDemocratico logo.png':'Nicola Storto','Forza Italia - Electoral logo (Italy, 1994).svg':'Cesare Priori, vettoriale di Bruce The Deus'}   # dove il testo di Commons e' confuso
LIBERE=re.compile(r'^(Public domain|CC0|CC BY(-SA)? [\d.]+)$')
H={'User-Agent':'party-symbols/1.0 (python-urllib)'}
def scarica(u,dati=None):
    assert re.match(r'https://((commons|upload|thumb)\.wikimedia|(it|en)\.wikipedia)\.org/',u),u
    for t in range(3):
        try:return urllib.request.urlopen(urllib.request.Request(u,data=dati,headers=H),timeout=25).read(5_000_000)
        except urllib.error.HTTPError as e:
            if e.code!=429 or t==2:raise
            time.sleep(min(30,int(e.headers.get('Retry-After') or 20))+2)
pul=lambda x:re.sub(r'\s+',' ',html.unescape(re.sub(r'<[^>]+>','',x or ''))).strip()
SITO={'':'commons.wikimedia','it:':'it.wikipedia','en:':'en.wikipedia'}
def informazioni(nomi):
    o={}
    for pre,sito in SITO.items():
        n_=[n[len(pre):] for n in nomi if (n[:3] if n[:3] in SITO else '')==pre]
        for a in range(0,len(n_),45):
            k=dict(action='query',titles='|'.join('File:'+n for n in n_[a:a+45]),prop='imageinfo|categories',cllimit=500,iiprop='url|extmetadata|sha1',iiurlwidth=250,iiextmetadatafilter='LicenseShortName|LicenseUrl|Artist',format='json',formatversion=2)
            j=json.loads(scarica(f'https://{sito}.org/w/api.php',urllib.parse.urlencode(k).encode()));time.sleep(1.5)
            for p in j['query']['pages']:
                if not p.get('imageinfo'):sys.exit(f"non c'e' piu' su {sito}: {p['title']}")
                i=p['imageinfo'][0];e={k:v.get('value') for k,v in (i.get('extmetadata') or {}).items()};n=p['title'].split(':',1)[1];d=dict(mini=i.get('thumburl') or i['url'],pagina=i['descriptionurl'],sha=i['sha1'])
                if any(re.search('deletion requests',c['title'],re.I) for c in p.get('categories',[])):sys.exit(f'richiesta di cancellazione aperta: {n}')
                if pre:o[pre+n]=dict(d,autore='Wikipedia in '+('italiano' if pre=='it:' else 'inglese'),licenza='marchio del partito',licenza_url='',libero=False);continue
                if not LIBERE.match(e.get('LicenseShortName','')):sys.exit(f"licenza non prevista: {n}: {e.get('LicenseShortName')}")
                x=pul(e.get('Artist'));x=re.sub(r'^(Unknown ?(author)?)+$|^$','autore non indicato',x,flags=re.I);x=x if len(x)<=80 else x[:x.rfind(' ',0,80)]+'…'
                o[n]=dict(d,autore=AUTORI.get(n,x),licenza=e['LicenseShortName'].replace('Public domain','pubblico dominio'),licenza_url=(e.get('LicenseUrl') or '').replace('http:','https:'),libero=True)
    return o
def tondo(im,pieno):
    """Fondo bianco tondo sotto i simboli trasparenti, angoli tolti a quelli con il fondo pieno."""
    im=im.convert('RGBA')
    if pieno:im.thumbnail((LATO,LATO),Image.LANCZOS);return im
    a=im.getchannel('A');w,h=im.size;ang=[a.getpixel(p) for p in((0,0),(w-1,0),(0,h-1),(w-1,h-1))]
    if min(ang)>200:                                                # quadrato pieno: si toglie il bordo bianco, poi si taglia il cerchio
        b=ImageChops.difference(im.convert('RGB'),Image.new('RGB',im.size,'white')).convert('L').point(lambda v:255 if v>24 else 0).getbbox();im=im.crop(b)
        s=max(im.size);q=Image.new('RGBA',(s,s),'white');q.paste(im,((s-im.width)//2,(s-im.height)//2),im);stretto=1
    else:
        im=im.crop(a.point(lambda v:255 if v>40 else 0).getbbox());w,h=im.size;s=max(w,h)
        # gia' tondo se tocca i quattro lati e lascia vuoti gli angoli; altrimenti si rimpicciolisce per stare nel cerchio
        g=im.getchannel('A');k=s//20;gia=abs(w-h)<=s*.04 and all(g.getpixel(p)<40 for p in((k,k),(w-1-k,k),(k,h-1-k),(w-1-k,h-1-k))) and all(g.crop(z).getextrema()[1]>120 for z in((w//2-k,0,w//2+k,k),(w//2-k,h-k,w//2+k,h),(0,h//2-k,k,h//2+k),(w-k,h//2-k,w,h//2+k)))
        stretto=1 if gia else .5*2/((w*w+h*h)**.5)*s*.96
        q=Image.new('RGBA',(s,s),'white');z=im.resize((max(1,round(w*stretto)),max(1,round(h*stretto))),Image.LANCZOS);q.paste(z,((s-z.width)//2,(s-z.height)//2),z)
    m=Image.new('L',(q.width*4,q.width*4),0);ImageDraw.Draw(m).ellipse((2,2,q.width*4-3,q.width*4-3),fill=255);q.putalpha(m.resize(q.size,Image.LANCZOS));return q.resize((LATO,LATO),Image.LANCZOS)
def main():
    C.mkdir(parents=True,exist_ok=True);OUT.mkdir(parents=True,exist_ok=True);nomi=list(dict.fromkeys(t[1] for t in T));I=informazioni(nomi);L={};file={}
    for n in nomi:
        i=I[n];p=C/f"{i['sha']}.bin"
        if not p.exists():p.write_bytes(scarica(i['mini']));time.sleep(.6)
        f=re.sub(r'[^a-z0-9]+','-',__import__('unicodedata').normalize('NFKD',n.rsplit('.',1)[0]).encode('ascii','ignore').decode().lower()).strip('-')+('' if I[n]['libero'] else '-m')+'.webp'
        if f in {x for x,_ in file.values()}:f=f[:-5]+'-'+n.rsplit('.',1)[1].lower()+'.webp'    # stesso nome, estensione diversa
        assert f not in {x for x,_ in file.values()},f
        tondo(Image.open(io.BytesIO(p.read_bytes())),n in PIENI).save(OUT/f,'WEBP',quality=88,method=6);file[n]=(f,hashlib.sha256((OUT/f).read_bytes()).hexdigest()[:8])
    for l,n,dal,al,oggi,*nota in T:
        i=I[n];L.setdefault(l,[]).append(dict(file=file[n][0],v=file[n][1],dal=dal,al=al,oggi=bool(oggi),autore=i['autore'],licenza=i['licenza'],licenza_url=i['licenza_url'],pagina=i['pagina'],libero=i['libero'],**({'nota':nota[0]} if nota else {})))
    for l,n,dal,al,*x in PROPRI:                                    # in fondo, se servono: 1 se e' il simbolo di oggi, nota
        f=n[:-4]+'-m.webp';im=Image.open(OUT/'originali'/n).convert('RGBA')
        if max(im.getpixel((0,0))[:3])>60 or im.getpixel((0,0))[3]<40:im=tondo(im,False)                    # fondo chiaro: come gli altri; con gli angoli neri si ritaglia il cerchio
        else:im=im.crop((2,2,im.width-2,im.height-2));m=Image.new('L',(im.width*4,im.height*4),0);ImageDraw.Draw(m).ellipse((4,4,m.width-5,m.height-5),fill=255);im.putalpha(m.resize(im.size,Image.LANCZOS))
        im.resize((LATO,LATO),Image.LANCZOS).save(OUT/f,'WEBP',quality=88,method=6);v=hashlib.sha256((OUT/f).read_bytes()).hexdigest()[:8];file[f]=(f,v)
        L.setdefault(l,[]).append(dict(file=f,v=v,dal=dal,al=al,oggi=bool(x and x[0]),autore='autore non indicato',licenza='marchio del partito',licenza_url='',pagina='',libero=False,**({'nota':x[1]} if len(x)>1 else {})))
    for l,n,dal,al in MINISTERO:
        f='min-'+n[:-4]+'.webp';Image.open(OUT/'originali'/'ministero'/n).resize((LATO,LATO),Image.LANCZOS).save(OUT/f,'WEBP',quality=88,method=6);v=hashlib.sha256((OUT/f).read_bytes()).hexdigest()[:8];file[f]=(f,v)
        assert not any(x['dal']<=al and dal<=x['al'] for x in L.get(l,[])),(l,dal)
        L.setdefault(l,[]).append(dict(file=f,v=v,dal=dal,al=al,oggi=False,autore='archivio del Ministero dell’Interno',licenza='marchio del partito',licenza_url='',pagina='https://elezionistorico.interno.gov.it/',libero=False))
    for v in OUT.glob('*.webp'):
        if v.name not in {f for f,_ in file.values()}:v.unlink()
    (R/'dati'/'loghi.json').write_text(json.dumps(dict(fonte='Wikimedia Commons, Wikipedia e archivio elettorale del Ministero dell’Interno',loghi=L),ensure_ascii=False,indent=1),'utf-8',newline='\n')
    print(len(file),'simboli per',len(L),'liste;',round(sum(v.stat().st_size for v in OUT.glob('*.webp'))/1024),'KB')
if __name__=='__main__':main()
