"""Simboli dei partiti da Wikimedia Commons, solo con licenza libera o di pubblico dominio: immagini/loghi/*.webp e dati/loghi.json.

A mano, quando cambia un simbolo o la tabella qui sotto. Un simbolo entra solo se vale per la lista e per gli anni indicati: nel dubbio
si lascia fuori e la pagina mostra un cerchio colorato. Quelli che stanno solo su Wikipedia non sono liberi e non si usano.
Serve Pillow, che non e' in requirements.txt perche' il giro automatico non usa questo script."""
import hashlib,html,io,json,re,sys,time,urllib.error,urllib.parse,urllib.request
from pathlib import Path
from PIL import Image,ImageChops,ImageDraw
R=Path(__file__).resolve().parent.parent;C=R/'cache'/'loghi';OUT=R/'immagini'/'loghi';LATO=112
# lista (il nome usato nelle pagine), file su Commons, primo e ultimo anno, se e' il simbolo di oggi, nota
T=[('Movimento 5 Stelle','MoVimento 5 Stelle logo.png',2013,2013,0),('Movimento 5 Stelle','Five Star Movement.svg',2018,2018,0),('Movimento 5 Stelle','M5S logo 2050.svg',2022,2022,1),
('Partito Democratico','PartitoDemocratico logo.png',2008,2018,1),('Partito Democratico','Partito Democratico 2022.png',2022,2022,0),
('Forza Italia','Forza Italia - Electoral logo (Italy, 1994).svg',1994,1994,0),('Forza Italia','Forza Italia - Electoral logo (Italy, 1996).svg',1996,1996,0),('Forza Italia','Forza Italia - logo (Italy, 1993-2009).svg',2001,2006,0),('Forza Italia','FI circle.jpg',2018,2018,1),('Forza Italia','Forza Italia 2022 electoral logo.png',2022,2022,0),
('Lega','LpSP Political Logo.png',2018,2022,1),('Noi Moderati','Noi Moderati - logo (Italy, 2024).svg',0,0,1),('Noi con l’Italia / Noi Moderati','Logo Noi con l\'Italia.svg',2018,2018,0),
('Azione','Azionelogo2022.jpg',0,0,1),('+Europa','Più Europa con Emma Bonino.png',2018,2022,1),
('Democrazia Cristiana','Democrazia Cristiana - Logo elettorale.svg',1948,1963,0),('Democrazia Cristiana','DC Party Logo (1968-1992).svg',1968,1992,0),
('Fronte Democratico Popolare','FDP-Fronte Democratico Popolare logo (1947-1948).svg',1948,1948,0),('Unità Socialista','Unita Socialista.jpg',1948,1948,0),
('Partito Socialdemocratico (PSDI)','Logo of the PSDI (1948-1966) (1969-1983).svg',1953,1979,0),('Partito Socialdemocratico (PSDI)','Logo of the PSDI (1983-1992).svg',1983,1992,0),
('Partito Repubblicano Italiano','Partito Repubblicano Italiano - logo colored (Italy, 1946).svg',1948,1992,0,'l’edera, nel disegno del 1946'),
('Movimento Sociale Italiano','Movimento Sociale Italiano logo (1946-1953).png',1948,1948,0),('Movimento Sociale Italiano','Movimento Sociale Italiano logo (1953-1958).png',1953,1953,0),('Movimento Sociale Italiano','Msi 1958-1972.png',1958,1968,0),('Movimento Sociale Italiano','Msi 1972-1995.png',1972,1972,0),
('MSI-Destra Nazionale','MSI logo 1976.png',1976,1976,0),('MSI-Destra Nazionale','Msi 1972-1995.png',1979,1992,0),
('Partito Comunista Italiano','PCI logo (1951-1991)2.png',1953,1987,0),
('Partito Socialista Italiano','Partito Socialista Italiano (1947-1966;1969-1971).svg',1953,1963,0),('Partito Socialista Italiano','Partito Socialista Italiano (1971-1978).svg',1972,1976,0),('Partito Socialista Italiano','Logo of PSI (1978-1987).svg',1979,1983,0),('Partito Socialista Italiano','PSI logo (1987-1992).png',1987,1987,0),('Partito Socialista Italiano','Partito Socialista Italiano (1990-1993).png',1992,1992,0),('Partito Socialista Italiano','PSI logo (1993-1994).jpg',1994,1994,0),
('Partito Liberale Italiano','Logo of the PLI (1949-1979).svg',1953,1976,0),('Partito Liberale Italiano','Logo of PLI (1979-1994).svg',1979,1992,0),
('PSI-PSDI Unificati (PSU)','Logo of PSU (1966-1969).svg',1968,1968,0),('PSIUP','Partito Socialista Italiano di Unità Proletaria logo.svg',1968,1972,0),
('Democrazia Proletaria','Democrazia Proletaria.png',1983,1987,0),('PdUP','Partito di Unità Proletaria logo.svg',1979,1979,0),('Partito Pensionati','Partito pensionati.svg',2006,2006,0),
('Rifondazione Comunista','Rifondazione Comunista.svg',2006,2006,0),('Partito Popolare Italiano','Italian People\'s Party logo (1994).jpg',1994,1994,0),('Patto Segni','Patto Segni logo (1994).png',1994,1994,0),
('Progressisti','Alleanza dei Progressisti.svg',1994,1994,0),('Polo per le Libertà','Polo per le Libertà.svg',1996,1996,0),('Popolari per Prodi','POPOLARI PER PRODI.gif',1996,1996,0),('Rinnovamento Italiano','Logo Rinnovamento Italiano (Italia,1996-1999).svg',1996,1996,0),
('CCD-CDU','Biancofiore CCD CDU.svg',2001,2001,0),('Democrazia Europea','Logo of European Democracy.svg',2001,2001,0),('Casa delle Libertà','Casa delle Libertà.svg',2001,2001,0),('Comunisti Italiani','PdCI 2004.png',2006,2006,0),
('UDC','Logo UDC 2006-2008.svg',2006,2006,0),('UDC','Unione di Centro-Casini Presidente.svg',2008,2008,0),('Il Popolo della Libertà','Il Popolo della Libertà Berlusconi presidente.svg',2008,2013,0),
('Scelta Civica','Con Monti per l\'Italia.svg',2013,2013,0),('Liberi e Uguali','Free and Equal (Italy) logo.svg',2018,2018,0),('Potere al Popolo','Potere al Popolo! - Logo (Italy, 2017).svg',2018,2018,0),
('Italexit','Italexit logo (2022–2023).svg',2022,2022,0),('Unione Popolare','People\'s Union (Italy) Logo 2022 election.png',2022,2022,0)]
PIENI={'LpSP Political Logo.png'}                                   # rettangolari per scelta del partito: niente fondo bianco tondo
AUTORI={'PartitoDemocratico logo.png':'Nicola Storto','Forza Italia - Electoral logo (Italy, 1994).svg':'Cesare Priori, vettoriale di Bruce The Deus'}   # dove il testo di Commons e' confuso
LIBERE=re.compile(r'^(Public domain|CC0|CC BY(-SA)? [\d.]+)$')
H={'User-Agent':'party-symbols/1.0 (python-urllib)'}
def scarica(u,dati=None):
    assert re.match(r'https://(commons|upload|thumb)\.wikimedia\.org/',u),u
    for t in range(3):
        try:return urllib.request.urlopen(urllib.request.Request(u,data=dati,headers=H),timeout=25).read(5_000_000)
        except urllib.error.HTTPError as e:
            if e.code!=429 or t==2:raise
            time.sleep(min(30,int(e.headers.get('Retry-After') or 20))+2)
pul=lambda x:re.sub(r'\s+',' ',html.unescape(re.sub(r'<[^>]+>','',x or ''))).strip()
def informazioni(nomi):
    o={}
    for a in range(0,len(nomi),45):
        k=dict(action='query',titles='|'.join('File:'+n for n in nomi[a:a+45]),prop='imageinfo|categories',cllimit=500,iiprop='url|extmetadata|sha1',iiurlwidth=250,iiextmetadatafilter='LicenseShortName|LicenseUrl|Artist',format='json',formatversion=2)
        j=json.loads(scarica('https://commons.wikimedia.org/w/api.php',urllib.parse.urlencode(k).encode()))
        assert not j.get('continue',{}).get('iicontinue'),'risposta incompleta'
        for p in j['query']['pages']:
            if not p.get('imageinfo'):sys.exit(f"non c'e' piu' su Commons: {p['title']}")
            i=p['imageinfo'][0];e={k:v.get('value') for k,v in i['extmetadata'].items()};n=p['title'][5:]
            if not LIBERE.match(e.get('LicenseShortName','')):sys.exit(f"licenza non prevista: {n}: {e.get('LicenseShortName')}")
            if any(re.search('deletion requests',c['title'],re.I) for c in p.get('categories',[])):sys.exit(f'richiesta di cancellazione aperta su Commons: {n}')
            x=pul(e.get('Artist'));x=re.sub(r'^(Unknown ?(author)?)+$|^$','autore non indicato',x,flags=re.I);x=x if len(x)<=80 else x[:x.rfind(' ',0,80)]+'…'
            o[n]=dict(mini=i.get('thumburl') or i['url'],pagina=i['descriptionurl'],sha=i['sha1'],autore=AUTORI.get(n,x),licenza=e['LicenseShortName'].replace('Public domain','pubblico dominio'),licenza_url=(e.get('LicenseUrl') or '').replace('http:','https:'))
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
        f=re.sub(r'[^a-z0-9]+','-',__import__('unicodedata').normalize('NFKD',n.rsplit('.',1)[0]).encode('ascii','ignore').decode().lower()).strip('-')+'.webp'
        tondo(Image.open(io.BytesIO(p.read_bytes())),n in PIENI).save(OUT/f,'WEBP',quality=88,method=6);file[n]=(f,hashlib.sha256((OUT/f).read_bytes()).hexdigest()[:8])
    for l,n,dal,al,oggi,*nota in T:
        i=I[n];L.setdefault(l,[]).append(dict(file=file[n][0],v=file[n][1],dal=dal,al=al,oggi=bool(oggi),autore=i['autore'],licenza=i['licenza'],licenza_url=i['licenza_url'],pagina=i['pagina'],**({'nota':nota[0]} if nota else {})))
    for v in OUT.glob('*.webp'):
        if v.name not in {f for f,_ in file.values()}:v.unlink()
    (R/'dati'/'loghi.json').write_text(json.dumps(dict(fonte='Wikimedia Commons',loghi=L),ensure_ascii=False,indent=1),'utf-8',newline='\n')
    print(len(file),'simboli per',len(L),'liste;',round(sum(v.stat().st_size for v in OUT.glob('*.webp'))/1024),'KB')
if __name__=='__main__':main()
