// pagina principale: legge dati/pubblico.json e disegna previsione, medie, prova sul passato e ricostruzione
if('scrollRestoration' in history)history.scrollRestoration='manual';
const FONTE='Modello di Daniele Angrisani · sondaggi: doppiacifra (CC BY-NC 4.0)';
const gruppo=(box,voci,scelto,f)=>box.replaceChildren(...voci.map(([k,t],i)=>{const b=el('button',t);b.type='button';b.setAttribute('aria-pressed',k==scelto);b.onclick=()=>{f(k);box.children[i].focus()};return b}));
const salva=(id,nome,dati)=>{const b=$(id);conIcona(b,'scarica');const fa=()=>{const [t,s,x]=dati();return[t,s,x,FONTE]};b.onclick=async()=>{b.disabled=true;try{await salvaImmagine(nome,...fa())}catch(e){console.error(e);mostraEsito(b,'Non riuscito')}b.disabled=false};pulsanteCopia(b,'Copia immagine',()=>immagine(...fa()))};
const NOMI=Object.fromEntries(Object.entries(P).map(([k,v])=>[k,v[1]])),blocco=k=>B[k]?.[0]||P[k]?.[0]||(k=='altri'?'Altri':k);
const con=(c,t)=>{const s=el('span',null,'con'),i=el('i',null,'pt');i.style.setProperty('--c',c);s.append(i,t);return s};
const su=n=>n==1?'una simulazione':`${n} simulazioni`;
let J;const S={sc:'base',le:'180-2026',qu:'voto',per:'12',pg:null,n:20,ul:0,mp:'m5s',md:0};
const dataDi=q=>q=='voto'?J.calendario.voto:J.calendario.ipotesi[q]?.data,vq=()=>J.giorni[S.qu]!=null?S.qu:Object.keys(J.giorni)[0];   // vq: la data scelta, o la prima se si guarda «se si votasse oggi»
const breveData=d=>gm(d,{day:'numeric',month:'long'}),nomeData=q=>q=='oggi'?'Se si votasse oggi':q=='voto'?gm(J.calendario.voto,{day:'numeric',month:'long'}):'Scadenza naturale';
const seg=(d,k=1)=>Math.abs(d)<.5/10**k?num(0,k):(d>0?'+':'−')+num(Math.abs(d),k);
const ora=()=>J.risultati[`${S.sc}|${S.le}|${S.qu}`];

// ---------- cento simulazioni ----------
// ogni riga del campione: seggi di cdx e csx alla Camera e al Senato, e chi ha la maggioranza in tutte e due (o nessuno)
function esito(c){return c[4]=='n'?'nessuno':c[4]=='a'?'cdx':c[4]=='b'?'csx':'nessuno'}
const conLogo=k=>{const s=el('span',null,'cl');s.append(logo(P[k]?.[0]||k,colore(k)),el('span',P[k]?.[0]||k));return s};
function conta(R){const g={cdx:[],nessuno:[],csx:[]};R.campione.forEach(c=>g[esito(c)].push(c));return g}
function campo(R){
  const box=$('campo'),W=larga(box),st=W<560,g=conta(R),r=st?4.6:7.5,p=st?12.5:21,cw=W/3,per=Math.max(4,Math.floor((cw-(st?10:40))/p)),alt=Math.max(...Object.values(g).map(v=>Math.ceil(v.length/per)));
  const T=st?62:78,H=T+alt*p+6,s=sv('svg',{viewBox:`0 0 ${W} ${H}`,role:'img','aria-label':Object.entries(g).map(([k,v])=>`${k=='nessuno'?'Nessuna maggioranza':B[k][0]}: ${v.length} simulazioni su 100`).join('; ')}),f=el('div',null,'g');
  Object.entries(g).forEach(([k,v],i)=>{const x0=i*cw+(i?st?6:20:0);
    s.append(sv('text',{x:x0,y:14,class:'cz'},k=='nessuno'?(st?'Nessuno':'Nessuna maggioranza'):B[k][0]),sv('text',{x:x0,y:st?48:60,class:'cp'},v.length));
    v.sort((a,b)=>(b[0]-b[1])*(k=='csx'?-1:1)-(a[0]-a[1])*(k=='csx'?-1:1)).forEach((c,j)=>{const q=sv('circle',{cx:x0+r+j%per*p,cy:T+r+Math.floor(j/per)*p,r,fill:B[k][1]});
      tocca(q,e=>fumetto(f,e,[k=='nessuno'?'Nessuna maggioranza':`Maggioranza al ${B[k][0].toLowerCase()}`,`Camera: centrodestra ${c[0]}, centrosinistra ${c[1]}`,`Senato: centrodestra ${c[2]}, centrosinistra ${c[3]}`],null),()=>via(f));s.append(q)})});
  f.append(s);box.replaceChildren(f);
  const a=g.cdx.length,b=g.csx.length,n=g.nessuno.length,primo=a>b?'centrodestra':'centrosinistra',m=Math.max(a,b),q=Math.min(a,b),altro=a>b?'centrosinistra':'centrodestra';
  $('csc').textContent=`${J.scenari.scenari[S.sc].nome} · ${S.le=='180-2026'?'legge in vigore':'senza premio'} · ${S.qu=='oggi'?'se si votasse oggi':'voto il '+lungo(dataDi(S.qu))}`;
  $('cat').textContent=n>=60?`In ${su(n)} su 100 nessuna coalizione ha la maggioranza in tutte e due le Camere. Il ${primo} ce la fa in ${m}, il ${altro} in ${q}.`:Math.abs(a-b)<=6?`Testa a testa: il ${primo} ha la maggioranza in ${su(m)} su 100, il ${altro} in ${q}. In ${n} non ce l’ha nessuno.`:`Il ${primo} è avanti: ha la maggioranza in ${su(m)} su 100. Il ${altro} ce l’ha in ${q}, nessuno in ${n}.`}

// quanto conta la data: la stessa ipotesi con un'altra data del voto. Senza questa riga, quando i numeri arrotondati coincidono, sembra che il comando non funzioni
function effettoData(R){
  const k=S.qu=='voto'?(J.giorni.scadenza!=null?'scadenza':'oggi'):'voto',A=J.risultati[`${S.sc}|${S.le}|${k}`],n=$('cdata');if(!A||!J.giorni[k]&&k!='oggi'){n.textContent='';return}
  const t=r=>{const g=conta(r);return['csx','cdx','nessuno'].map(c=>g[c].length)},a=t(R),b=t(A),f=(r,q)=>`tra ${num(r.coalizioni.cdx.voti[1])} e ${num(r.coalizioni.cdx.voti[2])}% ${q=='oggi'?'se si votasse oggi':pre('il',lungo(dataDi(q)))}`,uguali=Math.max(...a.map((x,i)=>Math.abs(x-b[i])))<2;
  const elenco=`${b[0]} per il centrosinistra, ${b[1]} per il centrodestra, ${b[2]} senza maggioranza`;
  const lontano=(J.giorni[k]||0)>(J.giorni[S.qu]||0),v=(lontano?R:A).senza_premio_perche,l=(lontano?A:R).senza_premio_perche;                    // v: la data piu' vicina delle due, l: la piu' lontana
  const perche=uguali&&S.le=='180-2026'&&v&&l&&v.sotto42<l.sotto42&&v.divise>l.divise?` Anche i casi senza maggioranza restano simili, perché due effetti si compensano: con il voto più vicino è più raro che nessuna coalizione arrivi al 42% (${num(v.sotto42,0)} simulazioni su 100 invece di ${num(l.sotto42,0)}), ma è più facile che le due Camere premino coalizioni diverse (${num(v.divise,0)} invece di ${num(l.divise,0)}).`:'';
  n.textContent=`${k=='oggi'?'Se si votasse oggi':`Con il voto ${pre('il',lungo(dataDi(k)))}`} i numeri sarebbero ${uguali?'quasi gli stessi: ':''}${elenco}. Più il voto è lontano, più i sondaggi possono sbagliare, ${uguali?'ma in tutte e due le direzioni: cambia la forchetta dei voti più del risultato':'e il vantaggio di oggi conta meno'}. Il centrodestra, per esempio, nove volte su dieci sta ${f(lontano?R:A,lontano?S.qu:k)} e ${f(lontano?A:R,lontano?k:S.qu)}.${perche}`}

function previsione(){
  const R=ora(),sce=J.scenari.scenari[S.sc],K=Object.keys(R.coalizioni);campo(R);effettoData(R);fatti();tappe();mettiAllaProva();andamento();prova();
  $('scn').textContent=sce.testo;
  const forc=(id,campo,max,riga,passo)=>forchette($(id),K.filter(k=>R.coalizioni[k][campo]&&k!='altri').map(k=>{const v=R.coalizioni[k][campo];return{nome:B[k]?.[0]=='Movimento 5 Stelle'?'M5S':B[k]?.[0]=='Futuro Nazionale'?'Futuro Naz.':blocco(k),c:colore(k),min90:v[1],max90:v[2],mediana:v[0],fumetto:[blocco(k),`in media ${num(v[0],campo=='voti'?1:0)}`,`nove volte su dieci: da ${num(v[1],campo=='voti'?1:0)} a ${num(v[2],campo=='voti'?1:0)}`]}}),{min:0,max,riga,passo});
  forc('cv','voti',60,S.le=='180-2026'?42:null,20);forc('cc','camera',250,201,50);forc('cs','senato',125,101,25);
  const w=R.senza_premio_perche;$('perche').textContent=(S.le=='180-2026'&&w?`Quando il premio non scatta i motivi più frequenti sono due: nessuna coalizione arriva al 42% (${num(w.sotto42,0)} simulazioni su 100) oppure le due Camere hanno un primo classificato diverso (${num(w.divise,0)} su 100). La linea tratteggiata indica la soglia del premio nel primo grafico, la maggioranza negli altri due.`:'La linea tratteggiata indica la maggioranza.');
  const t=$('par');t.replaceChildren();const f=(v,d)=>{const s=el('span',num(v[0],d)+' ');s.append(el('small',`(${num(v[1],d)}–${num(v[2],d)})`));return s};
  tabella(t,['Lista','Voti %','Camera','Senato','Entra'],Object.entries(R.liste).sort((a,b)=>b[1].voti[0]-a[1].voti[0]).map(([k,v])=>[conLogo(k),f(v.voti,1),f(v.camera,0),f(v.senato,0),pct(v.entra)]),'t1');
  const x=$('lex');x.replaceChildren();tabella(x,['Maggioranza in 100 simulazioni','Centrodestra','Nessuno','Centrosinistra'],[['180-2026','Con il premio (legge in vigore)'],['senza-premio','Senza premio']].map(([l,n])=>{const q=J.risultati[`${S.sc}|${l}|${S.qu}`].maggioranza,z=J.risultati[`${S.sc}|${l}|${S.qu}`].nessuna;return[n,pct(q.cdx).replace('%',''),pct(z).replace('%',''),pct(q.csx).replace('%','')]}))}
function comandi(){
  scelta($('sc'),Object.entries(J.scenari.scenari).map(([k,v])=>[k,v.nome]),S.sc);$('sc').onchange=e=>{S.sc=e.target.value;previsione()};
  const dis=()=>{gruppo($('le'),[['180-2026','In vigore'],['senza-premio','Senza premio']],S.le,k=>{S.le=k;dis();previsione()});gruppo($('qu'),[...Object.keys(J.giorni),'oggi'].map(k=>[k,nomeData(k)]),S.qu,k=>{S.qu=k;S.pg=null;dis();previsione()})};dis()}

// ---------- sondaggi ----------
function media(){
  gruppo($('per'),[['3','Tre mesi'],['12','Un anno'],['0','Dal 2025']],S.per,k=>{S.per=k;media()});
  const D=J.serie.date,da=S.per=='0'?0:Math.max(0,D.length-1-Math.round(+S.per*4.35)),ids=Object.keys(J.serie.partiti).filter(p=>J.serie.partiti[p].at(-1)>=3||p=='iv');
  linee($('med'),D.slice(da),Object.fromEntries(ids.map(p=>[p,J.serie.partiti[p].slice(da)])),NOMI,{punti:J.elenco.flatMap(e=>ids.filter(p=>e[4][p]!=null).map(p=>({d:e[0],c:p,v:e[4][p]}))),max:35});
  const i=D.length-1,k=i-4,box=$('var');$('vn').textContent=`La media di oggi e la differenza, in punti, rispetto al ${lungo(D[k])}. Sotto il mezzo punto la variazione può essere casuale.`;box.replaceChildren();
  tabella(box,['Lista','Media di oggi','Un mese prima','Differenza'],Object.entries(J.medie).sort((a,b)=>b[1]-a[1]).map(([p,v])=>{const q=J.serie.partiti[p]?.[k],d=q==null?null:v-q,z=d==null?'–':Math.abs(d)<.05?'0,0':(d>0?'+':'−')+num(Math.abs(d)),e=el(Math.abs(d)>=.5?'b':'span',z);return[conLogo(p),num(v)+'%',q==null?'–':num(q)+'%',e]}))}
function elenco(){
  const I=[...new Set(J.elenco.map(e=>e[1]))].sort((a,b)=>a.localeCompare(b,'it'));if(!$('fi').options.length){scelta($('fi'),[['','Tutti gli istituti'],...I.map(x=>[x,x])],'');$('fi').onchange=()=>{S.n=20;elenco()};$('altri').onclick=()=>{S.n+=40;elenco()}}
  const v=J.elenco.filter(e=>!$('fi').value||e[1]==$('fi').value),ids=['fdi','pd','m5s','fi','lega','avs','fn','az','iv','pe','nm'],b=$('elenco');b.replaceChildren();$('fn').textContent=`${mil(v.length)} sondaggi, dal più recente.`;
  tabella(b,['Fine rilevazione','Istituto','Campione',...ids.map(p=>NOMI[p])],v.slice(0,S.n).map(e=>[gm(e[0],{day:'numeric',month:'short',year:'numeric'}),e[1],e[3]?mil(e[3]):'–',...ids.map(p=>e[4][p]==null?'–':num(e[4][p]))]),'t2');$('altri').hidden=v.length<=S.n}
function istituti(){
  if(!$('ip').options.length){scelta($('ip'),Object.keys(NOMI).filter(p=>Object.values(J.istituti).some(x=>x[p])).map(p=>[p,P[p][0]]),'fdi');$('ip').onchange=istituti}
  const p=$('ip').value,R=Object.entries(J.istituti).filter(([,x])=>x[p]).sort((a,b)=>b[1][p][0]-a[1][p][0]).map(([n,x])=>{const[v,e,k]=x[p];return{nome:n,c:colore(p),min90:v-1.645*e,max90:v+1.645*e,mediana:v,fumetto:[n,`${v>0?'+':v<0?'−':''}${num(Math.abs(v))} punti rispetto agli altri`,`${k} sondaggi`]}}),m=Math.ceil(Math.max(1,...R.map(r=>Math.max(Math.abs(r.min90),Math.abs(r.max90)))));
  forchette($('ist'),R,{min:-m,max:m,riga:0,passo:1,segno:true,L:128})}

// ---------- prova sulle elezioni passate ----------
function prova(){
  const V=J.prova,d=V.vicine[vq()];S.pg??=d;gruppo($('pg'),[[d,`${d} giorni prima, quasi come oggi`],[16,'16 giorni prima']],S.pg,k=>{S.pg=+k;prova()});
  const R=V.coalizioni.filter(x=>x.g==S.pg),x=v=>Math.max(0,Math.min(100,(v-10)/50*100)),box=el('div',null,'pv');
  R.forEach(r=>{const t=el('div',null,'t'),i=el('i'),u=el('u');t.style.setProperty('--c',colore(r.b));i.style.left=x(r.a)+'%';i.style.width=x(r.z)-x(r.a)+'%';u.style.left=x(r.v)+'%';t.append(i,u);t.title=`Forchetta da ${num(r.a)} a ${num(r.z)}; risultato ${num(r.v)}`;const b=el('b',num(r.v)+'%');if(!r.ok)b.className='fuori';box.append(el('span',`${r.e}, ${r.b=='cdx'?'centrodestra':'centrosinistra'}`),t,b)});
  $('prova').replaceChildren(box);const ok=R.filter(r=>r.ok).length,E=V.distanze.find(z=>z.giorni==S.pg);
  $('provat').textContent=`A ${S.pg} giorni dal voto la forchetta ha contenuto il risultato ${ok} volte su ${R.length}${ok<R.length?' (in giallo i casi in cui non l’ha fatto)':''}. Il risultato è la somma delle sole liste già presenti nei sondaggi a quella data: per questo può essere più basso di quello ufficiale della coalizione. In media le coalizioni si sono allontanate dalla nostra stima di ${num(E.errore_coalizioni)} punti.`;
  const t=$('dist');t.replaceChildren();tabella(t,['Giorni al voto','Coalizioni','Liste','Liste: ultimi cinque sondaggi','Elezioni'],V.distanze.map(z=>[String(z.giorni),num(z.errore_coalizioni),num(z.errore_medio),num(z.errore_grezza),String(z.elezioni)]));
  $('distn').textContent=`In punti percentuali. La terza colonna è l’errore della nostra stima, la quarta quello di una semplice media degli ultimi cinque sondaggi. Abbiamo provato anche a prevedere chi avrebbe avuto il premio, con le regole di oggi, nelle politiche dal 2006 al 2022: le probabilità del modello hanno fatto meglio della scelta secca del favorito (indice di errore ${num(V.brier,2)} contro ${num(V.secco,2)}; tirando a caso, ${num(V.caso,2)}), ma sono solo cinque elezioni e nel 2006 il modello avrebbe sbagliato.`}
function ricostruzione(){
  const b=$('ric'),N={cdx:'Centrodestra',csx:'Centrosinistra',m5s:'M5S',monti:'Monti',azIv:'Azione-IV',az:'Azione-IV',aziv:'Azione-IV',leu:'LeU',udc:'UDC',sa:'Sin. Arcobaleno'};b.replaceChildren();
  tabella(b,['Elezione','Premio','Seggi alla Camera','Seggi al Senato'],J.ricostruzione.map(r=>{const K=Object.entries(r.coalizioni).filter(([,v])=>v[0]+v[1]>0).sort((a,b)=>b[1][0]-a[1][0]),f=i=>{const s=el('span',null,'el');K.filter(([,v])=>v[i]).slice(0,4).forEach(([k,v])=>s.append(con(colore(k),`${N[k]||blocco(k)} ${v[i]}`)));return s};
    return[String(r.anno),r.premio?con(colore(r.premio),blocco(r.premio)):'Nessuno',f(0),f(1)]}),'tric')}

function confronto(){
  const V=J.prova,b=$('reg');b.replaceChildren();
  tabella(b,['Come si leggono i sondaggi','Errore medio','Differenza'],V.regole.map(r=>[r.id=='aree'?el('b',r.nome):r.nome,num(r.errore,2),r.id=='ultimi'?'–':`${seg(r.diff_errore[0],2)} (da ${seg(r.diff_errore[1],2)} a ${seg(r.diff_errore[2],2)})`]),'treg');
  const m=V.regole.find(r=>r.id=='aree'),u=V.regole.find(r=>r.id=='ultimi');
  $('regn').textContent=`Punti di errore per lista, in media su undici elezioni e dieci distanze dal voto, da 16 a 360 giorni. La differenza è rispetto alla semplice media degli ultimi cinque sondaggi; tra parentesi, i limiti entro cui cade nove volte su dieci se si ripescano a caso le elezioni. Solo la correzione con gli errori passati riduce l’errore in modo riconoscibile: ${num(m.errore,2)} punti invece di ${num(u.errore,2)}. Per i singoli partiti le sue due versioni valgono uguale. Abbiamo scelto quella che non sposta il totale delle coalizioni: l’altra dava al centrosinistra circa un punto in più, senza che nelle elezioni passate il distacco tra le due aree fosse previsto meglio. È un guadagno piccolo, e in parte può essere fortuna, perché l’abbiamo scelta dopo averne provate molte. Sulla domanda più importante, chi prende il premio, non cambia quasi nulla.`;
  const A=V.altri.metodi,g=k=>A.find(r=>r.id==k),c=$('alt');c.replaceChildren();
  tabella(c,['Metodo','Errore medio','Differenza da oggi'],A.map(r=>[r.id=='oggi'?el('b',r.nome):r.nome,num(r.errore,2),r.id=='oggi'?'–':r.id.startsWith('inc')?'nessuna':`${seg(r.diff_errore[0],2)} (da ${seg(r.diff_errore[1],2)} a ${seg(r.diff_errore[2],2)})`]),'treg');
  $('altn').textContent=`Provati il 23 dicembre 2026 sulle stesse undici elezioni, con l’elenco deciso prima di vedere i risultati. Qui la differenza è rispetto alla regola di oggi. Quasi tutti danno lo stesso errore o uno più grande. Correggere di più con gli errori passati lo ridurrebbe, a ${num(g('memforte').errore,2)} o ${num(g('memscelta').errore,2)} punti, ma il guadagno viene soprattutto da Partito Democratico e Movimento 5 Stelle nel 2018 e nel 2019: senza le due elezioni più favorevoli scende a ${num(Math.abs(g('memforte').senza_due),2)} e ${num(Math.abs(g('memscelta').senza_due),2)} punti. E se per ogni elezione si sceglie il metodo andato meglio nelle altre dieci, il vantaggio sparisce quasi del tutto. Gli ultimi due non cambiano la stima, solo la larghezza della forchetta, e non la rendono più precisa in modo riconoscibile.`;
  const a=$('asc');a.replaceChildren();const f=v=>`${num(v[0])} → ${num(v[1])}`;
  tabella(a,['Politiche','Cinque mesi prima','16 giorni prima','Risultato'],V.ascesa.map(x=>[conLogo2(x.l,x.anno),f(x.g150),f(x.g16),el('b',num(x.v)+'%')]),'tasc')}
const conLogo2=(k,a)=>{const s=conLogo(k);s.lastChild.textContent=`${P[k][1]} ${a}`;return s};

// ---------- ultimo sondaggio, partenza, andamento ----------
function ultimo(){
  const E=J.elenco,v=E.slice(0,20);if(!$('ul').options.length){scelta($('ul'),v.map((e,i)=>[i,`${e[1]}, ${gm(e[0])}`]),0);$('ul').onchange=()=>{S.ul=+$('ul').value;ultimo()}}
  const e=E[S.ul],prec=E.slice(S.ul+1).find(x=>x[1]==e[1]),K=Object.entries(e[4]).sort((a,b)=>b[1]-a[1]);
  $('uln').textContent=`Rilevazione chiusa il ${lungo(e[0])}${e[3]?`, ${mil(e[3])} interviste`:''}${e[2]?`, per ${e[2]}`:''}. ${prec?`A destra la differenza, in punti, dal sondaggio precedente dello stesso istituto (${lungo(prec[0])}): fino a due punti può essere solo il caso.`:'È il primo sondaggio di questo istituto nel nostro archivio.'}`;
  colonnine($('ulg'),K.map(([k,x])=>({nome:P[k][1],c:colore(k),v:x,testo:num(x)+'%',nota:prec?.[4][k]!=null?seg(x-prec[4][k]):''})))}
function partenza(){
  const b=$('ptz');b.replaceChildren();
  tabella(b,['Lista','Media dei sondaggi','Stima di partenza','Differenza'],Object.entries(J.partenza).sort((a,b)=>b[1]-a[1]).map(([k,v])=>{const d=v-J.medie[k];return[conLogo(k),num(J.medie[k])+'%',num(v)+'%',el(Math.abs(d)>=.5?'b':'span',seg(d))]}))}
const righeRegistro=()=>J.registro.filter(r=>r[1]==vq());
function andamento(){
  const R=righeRegistro(),box=$('andg');if(R.length<2){$('and').hidden=true;return}
  const N={cdx:'Centrodestra',csx:'Centrosinistra',nessuno:'Nessuno'};linee(box,R.map(r=>r[0]),{cdx:R.map(r=>r[2]),csx:R.map(r=>r[3]),nessuno:R.map(r=>r[4])},N,{max:100,dec:0});
  $('andn').textContent=`Quante simulazioni su 100 danno la maggioranza in entrambe le Camere, con il voto il ${lungo(dataDi(vq()))}, le alleanze di oggi e la legge in vigore. ${J.ricostruiti?`I valori fino al ${lungo(J.ricostruiti)} sono ricostruiti: a ogni data abbiamo rifatto il calcolo con i soli sondaggi già pubblicati.`:''}`;
  settimana(R)}
function settimana(R){
  const u=R.at(-1),lim=new Date(+new Date(u[0]+'T12:00')-7*864e5).toISOString().slice(0,10),q=R.filter(r=>r[0]<=lim).at(-1),box=$('set');if(!q){box.hidden=true;return}box.hidden=false;
  const D=J.serie.date,k=D.findLastIndex(d=>d<=lim),mossi=Object.entries(J.medie).map(([p,v])=>[p,v-(J.serie.partiti[p]?.[k]??v)]).filter(([,d])=>Math.abs(d)>=.3).sort((a,b)=>Math.abs(b[1])-Math.abs(a[1]));
  const li=(...x)=>{const l=el('li');l.append(...x);return l},voce=(n,a,b)=>`${n}: ${Math.round(a)} simulazioni su 100, erano ${Math.round(b)}.`;
  $('setl').replaceChildren(li(J.nuovi?`${quanti(J.nuovi,'nuovo sondaggio','nuovi sondaggi')}.`:'Nessun nuovo sondaggio.'),li(voce('Maggioranza al centrosinistra',u[3],q[3])),li(voce('Maggioranza al centrodestra',u[2],q[2])),li(mossi.length?`Nella media si sono mossi di più: ${mossi.slice(0,3).map(([p,d])=>`${P[p][0]} (${seg(d)})`).join(', ')}.`:'Nella media nessun partito si è mosso di più di tre decimi.'));
  $('setd').textContent=`Rispetto al ${lungo(q[0])}. Con le alleanze di oggi e la legge in vigore. Variazioni di pochi punti sono normali e non indicano un vero cambiamento.`}

// ---------- «metti alla prova» ----------
function mettiAllaProva(){
  const V=J.simula,k=`${S.sc}|${S.le}|${vq()}`,G=V.griglia[k],L=Object.keys(G);if(!G[S.mp])S.mp=L[0];
  if(!$('mpl').options.length){scelta($('mpl'),L.map(p=>[p,P[p][0]]),S.mp);$('mpl').onchange=()=>{S.mp=$('mpl').value;mostra()};$('mpr').oninput=()=>{S.md=+$('mpr').value;mostra()};$('mpz').onclick=()=>{S.md=0;mostra()};
    $('mpes').prepend(...V.esempi.map(([p,a,d])=>{const b=el('button',`${P[p][1]} come nel ${a} (${seg(d)})`);b.type='button';b.onclick=()=>{S.mp=p;S.md=d;mostra()};b.dataset.p=p;b.dataset.d=d;return b}))}
  const mostra=()=>{
    const T=V.griglia[`${S.sc}|${S.le}|${vq()}`][S.mp],i=Math.max(0,V.passi.findLastIndex((p,j)=>p<=S.md&&j<V.passi.length-1)),q=(S.md-V.passi[i])/(V.passi[i+1]-V.passi[i]),v=T[i].map((x,j)=>x+(T[i+1][j]-x)*q),o=T[V.passi.indexOf(0)],base=V.partenza[S.mp],nu=Math.max(.3,base+S.md);
    $('mpl').value=S.mp;$('mpr').value=S.md;$('mpv').textContent=S.md?`${seg(S.md)} punti`:'Nessuna variazione';$('mpr').setAttribute('aria-valuetext',$('mpv').textContent);$('mpz').disabled=!S.md;[...$('mpes').children].forEach(b=>b.dataset.p&&b.setAttribute('aria-pressed',b.dataset.p==S.mp&&+b.dataset.d==S.md));
    $('mpd').textContent=lungo(dataDi(vq()));const b=el('div',null,'b lungo');[['Centrodestra','cdx',0],['Centrosinistra','csx',1],['Nessuna maggioranza','nessuno',2]].forEach(([n,c,j])=>{const t=el('div',null,'t'),x=el('i'),u=el('u'),z=el('b',pct(v[j]).replace('%',''));x.style.width=v[j]+'%';x.style.setProperty('--c',colore(c));u.style.left=o[j]+'%';t.append(x,u);if(Math.round(v[j])!=Math.round(o[j]))z.append(el('small',` (${Math.round(o[j])})`));b.append(el('span',n),t,z)});$('mpg').replaceChildren(b);
    $('mpf').textContent=S.md?`Se ${P[S.mp][0]} valesse il ${num(nu)}% invece del ${num(base)}%, il centrosinistra avrebbe la maggioranza in ${su(Math.round(v[1]))} su 100 (ora ${Math.round(o[1])}), il centrodestra in ${Math.round(v[0])} (ora ${Math.round(o[0])}).`:`Questi sono i numeri della previsione. ${P[S.mp][0]} parte dal ${num(base)}%.`};
  mostra()}

// ---------- date e fatti ----------
function fatti(){
  const C=J.calendario,q=vq(),box=$('fatti');box.replaceChildren(...[[`Giorni al ${breveData(dataDi(q))}`,J.giorni[q],C.ufficiale?'data ufficiale':q=='voto'?'data non ufficiale':'scadenza naturale'],['Per la maggioranza','201 e 101','deputati e senatori'],['Per il premio','42%','in entrambe le Camere'],['Sondaggi usati',mil(J.sondaggi),'dal gennaio 2025']].map(([k,v,n])=>{const d=el('div');d.append(el('span',k),el('b',v),el('span',n));return d}))}
function tappe(){
  const C=J.calendario,q=vq(),V=C.tappe.filter(t=>!t.solo||t.solo==q),h=el('li',null,'pros');
  const voci=[...V,{data:dataDi(q),quando:lungo(dataDi(q)),titolo:C.ufficiale?'Si vota':`Il voto, secondo l’ipotesi scelta`,testo:C.ufficiale?'La data è ufficiale.':q=='voto'?'È la data di cui si parla di più, ma non è ufficiale.':'La prima domenica dopo la fine della legislatura. È una data di comodo: in autunno si potrebbe votare fino al 22 dicembre.',pros:true}].sort((a,b)=>a.data.localeCompare(b.data));
  $('tap').replaceChildren(...voci.map(t=>{const l=el('li',null,(t.pros?'pros':'')+(t.data<J.oggi?' fatta':'')),b=el('b',t.quando),d=el('div'),p=el('p',t.testo+' ');if(t.fonte){const a=el('a','Fonte');a.href=t.fonte;a.target='_blank';a.rel='noopener';p.append(a)}d.append(el('strong',t.titolo),p);l.append(b,d);return l}))}

const TESTI={
  silenzio:['La previsione è sospesa fino al voto','Nei quindici giorni prima delle elezioni la legge vieta di diffondere sondaggi, anche se fatti prima. Per questo la previsione, la media e l’elenco dei sondaggi tornano visibili solo dopo la chiusura dei seggi. I programmi dei partiti, il test e le mappe restano consultabili.'],
  votato:['Si è votato: la previsione è conclusa','La previsione non viene più aggiornata e non è più mostrata. Restano l’ultima media calcolata, tutti i sondaggi raccolti e le verifiche sulle elezioni passate.'],
  scaduto:['La previsione è sospesa','Le date del voto che avevamo ipotizzato sono passate e non ne conosciamo ancora una nuova. La previsione riprenderà quando sarà nota. Intanto resta la media dei sondaggi.']};
async function via_(){
  const r=await fetch('dati/pubblico.json',{cache:'no-cache'});if(!r.ok)throw new Error('dati '+r.status);J=await r.json();await caricaLoghi;crediti($('loghi'),x=>x.oggi);
  const C=J.calendario,F=faseVoto(C);S.qu=Object.keys(J.giorni)[0]||'oggi';
  const a=$('agg');a.replaceChildren();[['Ultimo aggiornamento',lungo(J.oggi)],['Ultimo sondaggio',lungo(J.ultimo_sondaggio)]].forEach(([k,v])=>{const s=el('span',k+': ');s.append(el('b',v));a.append(s)});
  const vecchi=Math.floor((Date.now()-new Date(J.oggi+'T12:00'))/864e5);if(F=='attiva'&&vecchi>3)a.append(el('span',`Attenzione: i dati non si aggiornano da ${vecchi} giorni.`,'att'));
  if(F!='attiva'){                                                                // niente previsione: si tolgono le parti che la mostrano, e nei giorni del divieto anche i sondaggi
    const [t,x]=TESTI[F];$('tit').textContent=t;$('intro').textContent=x;document.title=t;const via=['scelte','scn','kpi','fatti','mpc','and','set','s1','s2','s4','s8','ptzc'];if(F=='silenzio')via.push('s3','s5','s6','s7','appr','agg');via.forEach(i=>$(i).remove())}
  else{const v=C.ipotesi.scadenza;$('dv').textContent=lungo(C.voto);if(C.ufficiale){$('dvt').textContent='Si vota il ';$('dvn').textContent='.'}else $('dvn').textContent=`, la data di cui si parla di più in questi giorni. Con il comando «Quando si vota» puoi passare alla scadenza naturale della legislatura (${lungo(v.data)}).`}
  $('tutto').hidden=false;if(F=='attiva')comandi();
  const tutto=()=>{if(F=='attiva'){previsione();partenza()}else if(F!='silenzio')prova();if(F!='silenzio'){media();ultimo();confronto();ricostruzione();if($('dso').open)elenco();if($('dis').open)istituti()}};tutto();
  if(F!='silenzio'){$('dso').addEventListener('toggle',()=>$('dso').open&&elenco());$('dis').addEventListener('toggle',()=>$('dis').open&&istituti());
    salva('im2','media-sondaggi',()=>['La media dei sondaggi',`Intenzioni di voto alle politiche, aggiornate al ${lungo(J.oggi)}.`,[['',$('med').querySelector('svg')]]]);
    salva('im3','ultimo-sondaggio',()=>[`Il sondaggio ${J.elenco[S.ul][1]} del ${lungo(J.elenco[S.ul][0])}`,$('uln').textContent,[['',$('ulg').querySelector('svg')]]])}
  if(F=='attiva'){salva('im1','maggioranza',()=>['Chi avrà la maggioranza?',$('cat').textContent+' '+$('csc').textContent+'.',[['',$('campo').querySelector('svg')]]]);
    salva('im4','andamento',()=>['Come è cambiata la previsione',$('andn').textContent,[['',$('andg').querySelector('svg')]]])}
  let w=innerWidth;addEventListener('resize',()=>{if(innerWidth!=w){w=innerWidth;clearTimeout(via_.t);via_.t=setTimeout(tutto,150)}});condividi(F=='attiva'?'Chi avrà la maggioranza nel prossimo Parlamento?':$('tit').textContent);if(location.hash)document.getElementById(location.hash.slice(1))?.scrollIntoView()}
via_().catch(async e=>{console.error(e);if(await riparti(e))return;$('agg').textContent='I dati non si sono caricati. Prova a ricaricare la pagina.'});
