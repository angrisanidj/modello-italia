#!/usr/bin/env python3
"""Prepara i dati della pagina 'Come ha votato l'Italia': politiche 1948-2022, Camera e Senato, Comune per Comune.

Scrive dati/storia/<camera|senato>-AAAA.json e dati/storia/indice.json. Prima servono comuni_istat.py e confini.py. Si lancia a mano.
I nomi delle liste sono quelli dei file del Ministero, resi leggibili; i colori sono una nostra scelta, per famiglia politica."""
import collections as C,concurrent.futures as F,json,re,sys
import storia_leggi as S,risultati as R
U=S.Q/'dati'/'storia'
# (espressione, chiave, nome, colore). Vale la prima che si trova; i colori delle liste non elencate sono grigi
L=[(r"^DC$",'dc','Democrazia Cristiana','#9fc3ee'),(r"^PCI$",'pci','Partito Comunista Italiano','#d42a35'),(r"^FR\.DEM|^SOCIALCOMUNISTI",'fdp','Fronte Democratico Popolare','#d42a35'),(r"^PCI-PSIUP$",'pcipsiup','PCI-PSIUP','#d42a35'),(r"^PCI-PSIUP-PS\.D",'pcipsdaz','PCI-PSIUP-Partito Sardo d’Azione','#c24a5c'),(r"^PCI-PSI",'pcipsi','PCI-PSI','#cc4a5a'),
 (r"^PDS$",'pds','Partito Democratico della Sinistra','#dd4a3c'),(r"^DEMOCRATICI SINISTRA",'ds','Democratici di Sinistra','#dd4a3c'),(r"^RIFONDAZIONE",'prc','Rifondazione Comunista','#b3123a'),(r"^COMUNISTI IT",'pdci','Comunisti Italiani','#c8324f'),(r"^PSI$",'psi','Partito Socialista Italiano','#f0849f'),(r"^PSU$",'psu','PSI-PSDI Unificati (PSU)','#f0849f'),
 (r"^PSI-PSDI-PR",'psipsdi','PSI-PSDI-Radicali','#e79bb4'),(r"^PSIUP$",'psiup','PSIUP','#a83248'),(r"^PSDI$",'psdi','Partito Socialdemocratico (PSDI)','#f7b5a0'),(r"^UNITA' SOCIALISTA",'us','Unità Socialista','#f7b5a0'),(r"^UNITA' SOC\.-PRI",'uspri','Unità Socialista-PRI','#cfc08a'),(r"^PRI-P\.RAD",'prirad','PRI-Radicali','#63b56a'),(r"^PRI$",'pri','Partito Repubblicano Italiano','#63b56a'),
 (r"^PLI$",'pli','Partito Liberale Italiano','#efcb4a'),(r"^BLOCCO NAZ",'bn','Blocco Nazionale','#efcb4a'),(r"^MSI-PDIUM|^PART\.NAZ\.MON-MSI",'msimon','MSI-Monarchici','#94795a'),(r"^MSI$",'msi','Movimento Sociale Italiano','#a5835b'),(r"^MSI-DN",'msidn','MSI-Destra Nazionale','#a5835b'),(r"^P\.NAZ\.MON",'pnm','Partito Nazionale Monarchico','#7e8be0'),(r"^P\.MONARCHICO POP",'pmp','Partito Monarchico Popolare','#5f6fd0'),(r"^PDIUM",'pdium','Monarchici (PDIUM)','#7e8be0'),(r"^CONTADINI MON",'cm','Contadini Monarchici','#97a0dc'),(r"^DN-CD",'dncd','Democrazia Nazionale','#8d7a66'),
 (r"^P\.?RAD|^P\.RAD$",'rad','Partito Radicale','#e8a13a'),(r"^PANNELLA|^LISTA PANNELLA",'pan','Lista Pannella','#e8a13a'),(r"^DEM\.PROL",'dp','Democrazia Proletaria','#a83248'),(r"^PDUP",'pdup','PdUP','#a83248'),(r"^NUOVA SIN",'nsu','Nuova Sinistra Unita','#a83248'),(r"^MANIFESTO",'man','Il Manifesto','#a83248'),
 (r"^COMUNITA",'com','Comunità','#74c6b0'),(r"^PPST|^SVP$|^SVP - PATT$|^SUDTIROLER|^SVP - INSIEME",'svp','Südtiroler Volkspartei','#d3b650'),(r"^L'UNIONE SVP|^SVP-L'ULIVO|^L'ABETE|^SVP - PATT - PD",'svpcsx','SVP con il centrosinistra','#dc9a58'),(r"^PD - SVP",'pdsvp','PD-SVP','#e4663c'),(r"^PS D'AZ|^PARTITO SARDO",'psdaz','Partito Sardo d’Azione','#c9a27a'),
 (r"^LEGA LOMBARDA|^LEGA NORD",'lega','Lega Nord','#35a35a'),(r"^LIGA VENETA",'liga','Liga Veneta','#5cb878'),(r"^LEGA PER SALVINI PREM\.-",'cdxat','Centrodestra','#4b7fd8'),(r"^LEGA PER SALVINI|^LEGA$",'lega','Lega','#35a35a'),
 (r"^LISTA VERDE|^FEDERAZIONE DEI VERDI|^FED\.DEI VERDI",'verdi','Verdi','#7fcf6a'),(r"^LA RETE",'rete','La Rete','#d98a55'),(r"^P\.POPOLARE IT",'ppi','Partito Popolare Italiano','#c7d6ee'),(r"^PATTO SEGNI",'segni','Patto Segni','#a9bcd8'),(r"^PATTO PER L'ITALIA",'patto','Patto per l’Italia','#c7d6ee'),(r"^ALLEANZA DEMOCRATICA",'ad','Alleanza Democratica','#d3a08c'),
 (r"^FORZA ITALIA",'fi','Forza Italia','#4f9ae8'),(r"^ALLEANZA NAZIONALE",'an','Alleanza Nazionale','#3a5bb8'),(r"^CCD-CDU",'ccdcdu','CCD-CDU','#b9cbe6'),(r"^UNIONE DI CENTRO",'udc','UDC','#b9cbe6'),(r"^PROGRESSISTI \(1996",'prc96','Progressisti (Rifondazione)','#b3123a'),(r"^PROGRESSISTI",'prog','Progressisti','#dd4a3c'),
 (r"^POLO DELLE LIB",'polo','Polo delle Libertà','#4f9ae8'),(r"^POLO BUON",'pbg','Polo del Buon Governo','#3a6fc4'),(r"^POLO PER LE LIB",'ppl','Polo per le Libertà','#4b7fd8'),(r"^CASA DELLE LIB",'cdl','Casa delle Libertà','#4b7fd8'),(r"^POP-SVP",'prodi','Popolari per Prodi','#e6b5a4'),(r"^RINNOVAMENTO",'dini','Rinnovamento Italiano','#d9cba0'),(r"^MOV\.SOC\.TRIC|^FIAMMA",'ft','Fiamma Tricolore','#7d6750'),
 (r"^L'ULIVO-PS",'ulivops','L’Ulivo-Partito Sardo d’Azione','#d8794f'),(r"^L'ULIVO",'ulivo','L’Ulivo','#e4663c'),(r"^LA MARGHERITA|^DL\.LA MARG",'dl','La Margherita','#8ccf74'),(r"^LISTA DI PIETRO|^DI PIETRO",'idv','Italia dei Valori','#e8a13a'),(r"^DEMOCRAZIA EUR",'de','Democrazia Europea','#a9bcd8'),(r"^IL GIRASOLE",'gir','Il Girasole','#d6cf55'),(r"^NUOVO PSI|^DEM\.CRIST",'npsi','Nuovo PSI','#f0849f'),
 (r"^LA ROSA NEL",'rnp','La Rosa nel Pugno','#f0849f'),(r"^U\.D\.EUR",'udeur','Popolari-UDEUR','#e6b5a4'),(r"^INSIEME CON",'insu','Insieme con l’Unione','#7fcf6a'),(r"^IL POPOLO DELLA LIBERTA' - LEGA",'cdxat','Centrodestra','#4b7fd8'),(r"^IL POPOLO DELLA LIB",'pdl','Il Popolo della Libertà','#4f8fe0'),(r"^PARTITO DEMOCRATICO|^PD-UV",'pd','Partito Democratico','#e4663c'),(r"^LA SINISTRA L'A",'sa','La Sinistra l’Arcobaleno','#b3123a'),(r"^LA DESTRA",'destra','La Destra','#7d6750'),(r"^MOVIMENTO PER L'AUT",'mpa','Movimento per l’Autonomia','#6fb7c9'),
 (r"^MOVIMENTO 5",'m5s','Movimento 5 Stelle','#f3c824'),(r"^SCELTA CIVICA|^CON MONTI",'sc','Scelta Civica','#a9bcd8'),(r"^SINISTRA ECOL",'sel','Sinistra Ecologia Libertà','#b3334f'),(r"^RIVOLUZIONE CIV",'rc','Rivoluzione Civile','#e8893a'),(r"^FRATELLI D'IT",'fdi','Fratelli d’Italia','#3f62c9'),(r"^FARE PER",'fare','Fare per Fermare il Declino','#c86a4a'),
 (r"^LIBERI E UG",'leu','Liberi e Uguali','#b3334f'),(r"^\+EUROPA",'pe','+Europa','#e9d25a'),(r"^NOI CON L'IT|^NOI MODERATI",'nm','Noi con l’Italia / Noi Moderati','#b9cbe6'),(r"^POTERE AL POPOLO",'pap','Potere al Popolo','#a3204a'),(r"^CASAPOUND",'cp','CasaPound','#7d6750'),(r"^AZIONE - ITALIA",'aziv','Azione - Italia Viva','#cc62b8'),(r"^ALLEANZA VERDI",'avs','Alleanza Verdi e Sinistra','#6fbf5f'),(r"^ITALEXIT",'itx','Italexit','#6fa8b8'),
 (r"^UNIONE POPOLARE CON",'up','Unione Popolare','#a3204a'),(r"^ITALIA SOVRANA",'isp','Italia Sovrana e Popolare','#b05a4a'),(r"^SUD CHIAMA",'scn','Sud chiama Nord','#e39b4a'),(r"^CAMPOBASE",'csxat','Centrosinistra con Azione - Italia Viva','#e4663c'),(r"^IMPEGNO CIV",'ic','Impegno Civico','#c98a9a'),(r"^IL MEGAFONO",'meg','Il Megafono','#d8794f'),
 (r"^UV|^UNIONE VALD|^L\.VALLE|^VALLEE D|^POUR VAL|^DEM\.POP|^FEDERALISMO",'uv','Autonomisti valdostani','#b594e0'),(r"^AUT\.?\s?LIB|^AUTONOMIE LIB",'ald','Autonomie Liberté Démocratie','#d58fd0'),(r"^IND",'ind','Indipendenti','#9aa5bd'),(r"^PART\.NAZ\.PENS|^PARTITO PENS",'pens','Partito Pensionati','#b7a3c9')]
L=[(re.compile(a),b,c,d) for a,b,c,d in L]
FI={'DC-PRI':'DC-PRI','DC-PSDI':'DC-PSDI','DC-UV-RV-PSDI':'DC-Union Valdôtaine-PSDI','DC-RV-UV-UVP-PRI':'DC-Union Valdôtaine-PRI','P.CONTADINI D\'ITALIA':'Partito dei Contadini','UN.SOCIAL.INDIP.':'Unione Socialista Indipendente','UNITA\'POPOLARE':'Unità Popolare','ALL.DEMOC.NAZIONALE':'Alleanza Democratica Nazionale',
    # nomi che la regola qui sotto scriverebbe male: accenti persi nel file, sigle, parole straniere
    "FUTURO E LIBERTA'":'Futuro e Libertà',"ALL.MUNICIPALITA'":'All. Municipalità','UNITA DELLA SINISTRA':'Unità della Sinistra','UNION FUR SUD TIROL':'Union für Südtirol','UNION VALDOTAINE PROGRESSISTE':'Union Valdôtaine Progressiste','POUR L?AUTONOMIE ? PER L?AUTONOMIA':'Pour l’Autonomie - Per l’Autonomia','POUR TOUS PER TUTTI PE TCHEUT':'Pour Tous Per Tutti Pe Tcheut','CPA':'Caccia Pesca Ambiente (CPA)','LA LEGA CAS-PENS.':'La Lega Casalinghe-Pensionati','FI-CCD':'Forza Italia-CCD','USCS':'USCS','MIR - MODERATI IN RIVOLUZIONE':'MIR - Moderati in Rivoluzione','MPA - PARTITO DEI SICILIANI':'MPA - Partito dei Siciliani','GRANDE SUD - MPA':'Grande Sud - MPA','ITALIA AGLI ITALIANI':'Italia agli Italiani'}
def leggibile(n):
    n=n.strip().rstrip('!')
    if n in FI:return FI[n]
    x=re.sub(r'\.(?=[^\W\d_])','. ',n.replace('?','–').title().replace("'S ","'s "));x=re.sub(r"\b(Di|Del|Della|Delle|Dei|E|Per|Con|A|Il|La|In|D'|L')\b",lambda m:m[0].lower() if m.start() else m[0],x);return re.sub(r"\b(Pci|Psi|Dc|Pri|Pli|Psdi|Msi|Pdup|Pr|Uv|Uvp|Rv|Pd|Svp|Udc|Cas)\b",lambda m:m[0].upper(),x).replace("'",'’')
# circoscrizioni: maiuscole sbagliate dalla regola delle liste, accenti e lettere persi nei file del Ministero
LUOGHI=[('-la Spezia','-La Spezia'),('Reggio Nell’','Reggio nell’'),('S_Dtirol','Südtirol'),('Forli’','Forlì'),('Ravenna-Forli','Ravenna-Forlì'),('Caltanisetta','Caltanissetta'),('/Sudtirol','/Südtirol'),('Trentino Alto Adige','Trentino-Alto Adige'),('Friuli Venezia Giulia','Friuli-Venezia Giulia'),('Emilia Romagna','Emilia-Romagna')]
def luogo(n):
    x=leggibile(n)
    for a,b in LUOGHI:x=x.replace(a,b)
    return x
def famiglia(n):
    m=re.sub(r'\s+',' ',n.upper().strip())
    for r,k,nome,col in L:
        if r.search(m):return k,nome,col
    return m,leggibile(n),'#8d99b3'
ALLORA={('lega',1987):'Lega Lombarda'}                                             # nomi cambiati in seguito: la Lega Nord e' nata dopo il 1987
COAL={'csx':('Centrosinistra','#e4663c'),'cdx':('Centrodestra','#4b7fd8'),'patto':('Patto per l’Italia','#c7d6ee'),'monti':('Con Monti per l’Italia','#a9bcd8')}
VECCHIE={1994:dict(fi='cdx',lega='cdx',an='cdx',pds='csx',prc='csx',verdi='csx',psi='csx',rete='csx',ad='csx',ppi='patto',segni='patto'),1996:dict(pds='csx',prodi='csx',dini='csx',verdi='csx',fi='cdx',an='cdx',ccdcdu='cdx'),2001:dict(ds='csx',dl='csx',gir='csx',pdci='csx',svp='csx',fi='cdx',an='cdx',lega='cdx',ccdcdu='cdx',npsi='cdx')}
def coalizione(a,cam,n,k):
    if a<2006:return VECCHIE.get(a,{}).get(k) if cam=='camera' else None
    c=next((x for x,t in R.COMUNI[a].items() if any(n.strip().startswith(y) for y in t)),None);q=R.quale(a,n)
    c=c or (q[0] if q else None);return c if c in COAL else None
def una(x):
    cam,d=x;a=int(d[:4]);data=f'{d[:4]}-{d[4:6]}-{d[6:]}';O=S.voti(cam,d);pos,prov,male,gen,manca=S.aggancia(O,data)
    T=C.Counter();W=C.Counter();FA={};CO={}
    for o in O.values():
        z=C.Counter()
        for n,v in o['l'].items():k,nome,col=famiglia(n);nome=ALLORA.get((k,a),nome);z[k]+=v;FA.setdefault(k,(nome,col));CO[k]=CO.get(k) or coalizione(a,cam,n,k)
        o['l']=z;T.update(z)
        if z:W[max(z,key=z.get)]+=1
    tot=sum(T.values());tieni=[k for k,v in T.most_common() if v/tot>=.004 or W[k]>1];ix={k:i for i,k in enumerate(tieni)};al=len(tieni)
    pr=sorted({p for p in prov.values()});pi={p:i for i,p in enumerate(pr)};cn=lambda k:re.sub(r'\s+',' ',k[0]) if cam=='camera' else None;ci=sorted({cn(k) for ks in pos.values() for k in ks} - {None});ci_=lambda k:ci.index(cn(k)) if cam=='camera' else -1
    I=sorted(pos);righe=[]
    for i in I:
        z=C.Counter();e=v=0;circ=C.Counter()
        for k in pos[i]:
            o=O[k];e+=o['e'];v+=o['v'];circ[k]+=o['v']
            for l,q in o['l'].items():z[ix.get(l,al)]+=q
        f=[];[f.extend((l,round(q))) for l,q in sorted(z.items(),key=lambda y:-y[1]) if round(q)>0];righe.append((i,pi[prov[i]],ci_(circ.most_common(1)[0][0]),e,v,len(pos[i]),f))
    fuori=sum(sum(O[k]['l'].values()) for k in male);E=dict(cam=cam,data=data,liste=[dict(n=FA[k][0],c=FA[k][1],**({'k':CO[k]} if CO.get(k) else {})) for k in tieni],coal={k:dict(n=v[0],c=v[1]) for k,v in COAL.items() if k in CO.values()},
      tot=[round(T[k]) for k in tieni]+[round(tot-sum(T[k] for k in tieni))],el=sum(o['e'] for o in O.values()),vo=sum(o['v'] for o in O.values()),pr=pr,ci=[luogo(c) for c in ci],i=[r[0] for r in righe],p=[r[1] for r in righe],**({'z':[r[2] for r in righe]} if cam=='camera' else {}),e=[r[3] for r in righe],v=[r[4] for r in righe],n=[r[5] for r in righe],l=[r[6] for r in righe],gen=gen,manca=sorted(manca),fuori=dict(voti=round(fuori),comuni=len(male)))
    return x,E,[k[2] for k in male]
def main():
    U.mkdir(parents=True,exist_ok=True);lav=[(c,d) for c in('camera','senato') for d in S.DATE];sel=sys.argv[1:]
    with F.ProcessPoolExecutor(6) as ex:Z={x:(E,m) for x,E,m in ex.map(una,[l for l in lav if not sel or l[1][:4] in sel])}
    ind=[]
    for c in('camera','senato'):
        K=[x for x in Z if x[0]==c];ded=S.deduci([(x[1],{i:e for i,e in zip(Z[x][0]['i'],Z[x][0]['e'])},Z[x][0]['gen'],set(Z[x][0]['manca'])) for x in K])
        for x in K:
            E,m=Z[x];E['ded']=ded[x[1]];reg=C.defaultdict(C.Counter)
            for i,f in zip(E['i'],E['l']):
                for l,q in zip(f[::2],f[1::2]):reg[S.REGIONI.index(S.OGGI[i][3])][l]+=q
            f=U/f'{c}-{x[1][:4]}.json';f.write_text(json.dumps(E,ensure_ascii=False,separators=(',',':')),encoding='utf-8');s=sum(E['tot']);vuoti=len(S.OGGI)-len(E['i'])-len(E['gen'])-len(E['ded'])
            ind.append(dict(cam=c,data=E['data'],el=E['el'],vo=E['vo'],voti=s,liste=[dict(l,v=v) for l,v in zip(E['liste'],E['tot']) if v/s>=.01],reg=[reg[r].most_common(1)[0][0] if r in reg else -1 for r in range(20)],col=[l['c'] for l in E['liste']],vuoti=vuoti,assenti=len(E['manca']),dedotti=len(E['ded'])+len(E['gen']),fuori=round(100*E['fuori']['voti']/s,3)))
            print(c,x[1][:4],f.stat().st_size//1024,'KB affluenza',round(100*E['vo']/E['el'],1),'fuori',ind[-1]['fuori'],'% vuoti',vuoti,[(l['n'][:18],round(100*v/s,1)) for l,v in list(zip(E['liste'],E['tot']))[:4]],m[:5])
    if not sel:(U/'indice.json').write_text(json.dumps(ind,ensure_ascii=False,separators=(',',':')),encoding='utf-8')
if __name__=='__main__':
    for x in(sys.stdout,sys.stderr):x.reconfigure(encoding='utf-8')
    main()
