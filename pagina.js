// pagina principale: legge dati/pubblico.json e disegna previsione, medie, prova sul passato e ricostruzione
if('scrollRestoration' in history)history.scrollRestoration='manual';
const FONTE='Modello di Daniele Angrisani · sondaggi: doppiacifra (CC BY-NC 4.0)';
const gruppo=(box,voci,scelto,f)=>box.replaceChildren(...voci.map(([k,t],i)=>{const b=el('button',t);b.type='button';b.setAttribute('aria-pressed',k==scelto);b.onclick=()=>{f(k);box.children[i].focus()};return b}));
const salva=(id,nome,dati)=>{const b=$(id);conIcona(b,'scarica');const fa=()=>{const [t,s,x]=dati();return[t,s,x,FONTE]};b.onclick=async()=>{b.disabled=true;try{await salvaImmagine(nome,...fa())}catch(e){console.error(e);mostraEsito(b,'Non riuscito')}b.disabled=false};pulsanteCopia(b,'Copia immagine',()=>immagine(...fa()))};
const NOMI=Object.fromEntries(Object.entries(P).map(([k,v])=>[k,v[1]])),blocco=k=>B[k]?.[0]||P[k]?.[0]||(k=='altri'?'Altri':k);
const con=(c,t)=>{const s=el('span',null,'con'),i=el('i',null,'pt');i.style.setProperty('--c',c);s.append(i,t);return s};
const su=n=>n==1?'una simulazione':`${n} simulazioni`;
let J;const S={sc:'base',le:'180-2026',qu:'voto',per:'12',pg:null,n:20};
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
  $('csc').textContent=`${J.scenari.scenari[S.sc].nome} · ${S.le=='180-2026'?'legge in vigore':'senza premio'} · ${S.qu=='voto'?'il giorno del voto':'se si votasse oggi'}`;
  $('cat').textContent=n>=60?`In ${su(n)} su 100 nessuna coalizione ha la maggioranza in tutte e due le Camere. Il ${primo} ce la fa in ${m}, il ${altro} in ${q}.`:Math.abs(a-b)<=6?`Testa a testa: il ${primo} ha la maggioranza in ${su(m)} su 100, il ${altro} in ${q}. In ${n} non ce l’ha nessuno.`:`Il ${primo} è avanti: ha la maggioranza in ${su(m)} su 100. Il ${altro} ce l’ha in ${q}, nessuno in ${n}.`}

function previsione(){
  const R=ora(),sce=J.scenari.scenari[S.sc],K=Object.keys(R.coalizioni);campo(R);
  $('scn').textContent=sce.testo;
  const forc=(id,campo,max,riga,passo)=>forchette($(id),K.filter(k=>R.coalizioni[k][campo]&&k!='altri').map(k=>{const v=R.coalizioni[k][campo];return{nome:B[k]?.[0]=='Movimento 5 Stelle'?'M5S':B[k]?.[0]=='Futuro Nazionale'?'Futuro Naz.':blocco(k),c:colore(k),min90:v[1],max90:v[2],mediana:v[0],fumetto:[blocco(k),`in media ${num(v[0],campo=='voti'?1:0)}`,`nove volte su dieci: da ${num(v[1],campo=='voti'?1:0)} a ${num(v[2],campo=='voti'?1:0)}`]}}),{min:0,max,riga,passo});
  forc('cv','voti',60,S.le=='180-2026'?42:null,20);forc('cc','camera',250,201,50);forc('cs','senato',125,101,25);
  const w=R.senza_premio_perche;$('perche').textContent=(S.le=='180-2026'&&w?`Quando il premio non scatta i motivi più frequenti sono due: nessuna coalizione arriva al 42% (${num(w.sotto42,0)} simulazioni su 100) oppure le due Camere hanno un primo classificato diverso (${num(w.divise,0)} su 100). La linea tratteggiata indica la soglia del premio nel primo grafico, la maggioranza negli altri due.`:'La linea tratteggiata indica la maggioranza.');
  const t=$('par');t.replaceChildren();const f=(v,d)=>{const s=el('span',num(v[0],d)+' ');s.append(el('small',`(${num(v[1],d)}–${num(v[2],d)})`));return s};
  tabella(t,['Lista','Voti %','Camera','Senato','Entra'],Object.entries(R.liste).sort((a,b)=>b[1].voti[0]-a[1].voti[0]).map(([k,v])=>[conLogo(k),f(v.voti,1),f(v.camera,0),f(v.senato,0),pct(v.entra)]),'t1');
  const x=$('lex');x.replaceChildren();tabella(x,['Maggioranza in 100 simulazioni','Centrodestra','Nessuno','Centrosinistra'],[['180-2026','Con il premio (legge in vigore)'],['senza-premio','Senza premio']].map(([l,n])=>{const q=J.risultati[`${S.sc}|${l}|${S.qu}`].maggioranza,z=J.risultati[`${S.sc}|${l}|${S.qu}`].nessuna;return[n,pct(q.cdx).replace('%',''),pct(z).replace('%',''),pct(q.csx).replace('%','')]}))}
function comandi(){
  scelta($('sc'),Object.entries(J.scenari.scenari).map(([k,v])=>[k,v.nome]),S.sc);$('sc').onchange=e=>{S.sc=e.target.value;previsione()};
  const dis=()=>{gruppo($('le'),[['180-2026','In vigore'],['senza-premio','Senza premio']],S.le,k=>{S.le=k;dis();previsione()});gruppo($('qu'),[['voto','Giorno del voto'],['oggi','Oggi']],S.qu,k=>{S.qu=k;dis();previsione()})};dis()}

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
  const V=J.prova,d=V.vicina;S.pg??=d;gruppo($('pg'),[[d,`${d} giorni prima, quasi come oggi`],[16,'16 giorni prima']],S.pg,k=>{S.pg=+k;prova()});
  const R=V.coalizioni.filter(x=>x.g==S.pg),x=v=>Math.max(0,Math.min(100,(v-10)/50*100)),box=el('div',null,'pv');
  R.forEach(r=>{const t=el('div',null,'t'),i=el('i'),u=el('u');t.style.setProperty('--c',colore(r.b));i.style.left=x(r.a)+'%';i.style.width=x(r.z)-x(r.a)+'%';u.style.left=x(r.v)+'%';t.append(i,u);t.title=`Forchetta da ${num(r.a)} a ${num(r.z)}; risultato ${num(r.v)}`;const b=el('b',num(r.v)+'%');if(!r.ok)b.className='fuori';box.append(el('span',`${r.e}, ${r.b=='cdx'?'centrodestra':'centrosinistra'}`),t,b)});
  $('prova').replaceChildren(box);const ok=R.filter(r=>r.ok).length,E=V.distanze.find(z=>z.giorni==S.pg);
  $('provat').textContent=`A ${S.pg} giorni dal voto la forchetta ha contenuto il risultato ${ok} volte su ${R.length}${ok<R.length?' (in giallo i casi in cui non l’ha fatto)':''}. Il risultato è la somma delle sole liste già presenti nei sondaggi a quella data: per questo può essere più basso di quello ufficiale della coalizione. In media le coalizioni si sono allontanate dalla nostra stima di ${num(E.errore_coalizioni)} punti.`;
  const t=$('dist');t.replaceChildren();tabella(t,['Giorni al voto','Coalizioni','Liste','Liste: media degli ultimi cinque sondaggi','Elezioni'],V.distanze.map(z=>[String(z.giorni),num(z.errore_coalizioni),num(z.errore_medio),num(z.errore_grezza),String(z.elezioni)]));
  $('distn').textContent=`In punti percentuali. La nostra media non è più precisa di quella semplice degli ultimi cinque sondaggi: serve a misurare l’incertezza, non a correggere errori comuni a tutti gli istituti. Abbiamo provato anche a prevedere chi avrebbe avuto il premio, con le regole di oggi, nelle politiche dal 2006 al 2022: le probabilità del modello hanno fatto meglio della scelta secca del favorito (indice di errore ${num(V.brier,2)} contro ${num(V.secco,2)}; tirando a caso, ${num(V.caso,2)}), ma sono solo cinque elezioni e nel 2006 il modello avrebbe sbagliato.`}
function ricostruzione(){
  const b=$('ric'),N={cdx:'Centrodestra',csx:'Centrosinistra',m5s:'M5S',monti:'Monti',azIv:'Azione-IV',az:'Azione-IV',aziv:'Azione-IV',leu:'LeU',udc:'UDC',sa:'Sin. Arcobaleno'};b.replaceChildren();
  tabella(b,['Elezione','Premio','Seggi alla Camera','Seggi al Senato'],J.ricostruzione.map(r=>{const K=Object.entries(r.coalizioni).filter(([,v])=>v[0]+v[1]>0).sort((a,b)=>b[1][0]-a[1][0]),f=i=>{const s=el('span',null,'el');K.filter(([,v])=>v[i]).slice(0,4).forEach(([k,v])=>s.append(con(colore(k),`${N[k]||blocco(k)} ${v[i]}`)));return s};
    return[String(r.anno),r.premio?con(colore(r.premio),blocco(r.premio)):'Nessuno',f(0),f(1)]}),'tric')}

async function via_(){
  const r=await fetch('dati/pubblico.json',{cache:'no-cache'});if(!r.ok)throw new Error('dati '+r.status);J=await r.json();await caricaLoghi;crediti($('loghi'),x=>x.oggi);
  const C=J.calendario;$('dv').textContent=lungo(C.voto);
  const a=$('agg');a.replaceChildren();[['Ultimo aggiornamento',lungo(J.oggi)],['Ultimo sondaggio',lungo(J.ultimo_sondaggio)]].forEach(([k,v])=>{const s=el('span',k+': ');s.append(el('b',v));a.append(s)});
  $('fatti').replaceChildren(...[['Giorni al 30 maggio'.replace('30 maggio',gm(C.voto,{day:'numeric',month:'long'})),J.giorni,C.ufficiale?'data ufficiale':'data non ufficiale'],['Per la maggioranza','201 e 101','deputati e senatori'],['Per il premio','42%','in entrambe le Camere'],['Sondaggi usati',mil(J.sondaggi),'dal gennaio 2025']].map(([k,v,n])=>{const d=el('div');d.append(el('span',k),el('b',v),el('span',n));return d}));
  $('tutto').hidden=false;comandi();const tutto=()=>{previsione();media();prova();ricostruzione();if($('dso').open)elenco();if($('dis').open)istituti()};tutto();
  $('dso').addEventListener('toggle',()=>$('dso').open&&elenco());$('dis').addEventListener('toggle',()=>$('dis').open&&istituti());
  salva('im1','maggioranza',()=>['Chi avrà la maggioranza?',$('cat').textContent+' '+$('csc').textContent+'.',[['',$('campo').querySelector('svg')]]]);
  salva('im2','media-sondaggi',()=>['La media dei sondaggi',`Intenzioni di voto alle politiche, aggiornate al ${lungo(J.oggi)}.`,[['',$('med').querySelector('svg')]]]);
  let w=innerWidth;addEventListener('resize',()=>{if(innerWidth!=w){w=innerWidth;clearTimeout(via_.t);via_.t=setTimeout(tutto,150)}});condividi('Chi avrà la maggioranza nel prossimo Parlamento?');if(location.hash)document.getElementById(location.hash.slice(1))?.scrollIntoView()}
via_().catch(e=>{console.error(e);$('agg').textContent='I dati non si sono caricati. Prova a ricaricare la pagina.'});
