// funzioni comuni alle pagine (base: comune.js del modello Francia)
// sempre l'ultima versione: GitHub Pages lascia l'HTML dieci minuti nella memoria del browser. Si chiede la pagina al server
// (convalidando la copia in memoria) e, se il suo numero di versione (scripts/versioni.py) e' diverso, si ricarica una volta sola
(()=>{const m=document.querySelector('meta[name=versione]'),u=location.href.split('#')[0];if(!m||!/^https?:$/.test(location.protocol))return;
  fetch(u,{cache:'no-cache'}).then(r=>r.ok?r.text():'').then(t=>{const v=t.match(/<meta name="versione" content="(\w+)">/)?.[1];if(!v||v==m.content)return;
    try{const k='versione:'+location.pathname;if(sessionStorage[k]==v)return;sessionStorage[k]=v}catch{return}location.reload()}).catch(()=>{})})();
// partiti: nome, sigla, colore. I colori sono nomi di variabili
// (valori in cima a comune.css, uno per il tema chiaro e uno per lo scuro): scuriti o schiariti quanto basta per leggersi sul fondo
// lo schermo e' largo al massimo n? Come nei fogli di stile: innerWidth sbaglia se, girando il telefono, qualcosa allarga per un attimo la pagina
const entro=n=>matchMedia(`(max-width:${n}px)`).matches;
const P={fdi:['Fratelli d’Italia','FdI'],pd:['Partito Democratico','PD'],m5s:['Movimento 5 Stelle','M5S'],fi:['Forza Italia','FI'],lega:['Lega','Lega'],avs:['Alleanza Verdi e Sinistra','AVS'],fn:['Futuro Nazionale','FN'],az:['Azione','Azione'],iv:['Italia Viva','IV'],pe:['+Europa','+Europa'],nm:['Noi Moderati','NM'],'sud-chiama-nord':['Sud chiama Nord','ScN']};
for(const k in P)P[k].push(`var(--p-${k})`);
const B={cdx:['Centrodestra','var(--p-fdi)'],csx:['Campo Largo','var(--p-pd)'],nessuno:['Nessuno','var(--no)'],az:['Azione','var(--p-az)'],fn:['Futuro Nazionale','var(--p-fn)'],m5s:['Movimento 5 Stelle','var(--p-m5s)']};
const COL=Object.fromEntries(Object.entries(P).map(([k,v])=>[k,v[2]])),TRATTO={fn:'8 4',az:'3 4'};
const colore=c=>COL[c]||B[c]?.[1]||'var(--alt)';
const $=i=>document.getElementById(i),el=(t,x,c)=>{const e=document.createElement(t);if(x!=null)e.textContent=x;if(c)e.className=c;return e};
const sv=(t,a,x)=>{const e=document.createElementNS('http://www.w3.org/2000/svg',t);for(const k in a)e.setAttribute(k,a[k]);if(x!=null)e.textContent=x;return e};
// simboli dei partiti (dati/loghi.json, preparato da scripts/loghi.py): dal nome della lista e dall'anno al file. Dove manca un simbolo
// sicuro resta un cerchio del colore della lista: mai il simbolo di un altro partito o di un'altra epoca
const BASE=document.documentElement.dataset.base||'';   // il pannello riservato sta in una cartella sua
let LOGHI={};const caricaLoghi=fetch(BASE+'dati/loghi.json',{cache:'no-cache'}).then(r=>r.ok?r.json():{loghi:{}}).then(j=>LOGHI=j.loghi).catch(()=>{});
function logo(nome,c,anno){const l=(LOGHI[nome]||[]).find(x=>anno?anno>=x.dal&&anno<=x.al:x.oggi),v=el('i',null,'lg vuoto');v.style.setProperty('--c',c);if(!l)return v;
  const i=el('img',null,'lg');i.alt='';i.width=i.height=28;const u=`${BASE}immagini/loghi/${l.file}?v=${l.v}`;let prove=0;i.onerror=()=>{if(prove++)i.replaceWith(v);else setTimeout(()=>i.src=u+'&r=1',1200)};i.src=u;return i}   // un caricamento fallito si riprova una volta: poi resta il cerchio
function crediti(box,scegli){const f=new Map();Object.entries(LOGHI).forEach(([n,a])=>a.filter(scegli).forEach(x=>f.set(x.file,[n,x])));
  box.replaceChildren(...[...f.values()].sort((a,b)=>b[1].libero-a[1].libero||a[0].localeCompare(b[0],'it')).map(([n,x])=>{const l=el('li',`${n}${x.nota?` (${x.nota})`:''}: `),a=el(x.pagina?'a':'span',x.autore);if(x.pagina)a.href=x.pagina;l.append(a,', ');const z=el(x.licenza_url?'a':'span',x.licenza);if(x.licenza_url)z.href=x.licenza_url;l.append(z);return l}))}
const num=(x,d=1)=>Number(x).toLocaleString('it-IT',{minimumFractionDigits:d,maximumFractionDigits:d,useGrouping:'always'});const mil=x=>Number(x).toLocaleString('it-IT',{useGrouping:'always'});   // 'always': in italiano Intl non mette il punto nei numeri di quattro cifre (1414)
const gm=(d,o={day:'numeric',month:'short'})=>new Date(d+'T12:00').toLocaleDateString('it-IT',o).replace(/^1 /,'1º '),lungo=d=>gm(d,{day:'numeric',month:'long',year:'numeric'});
const pre=(p,d)=>/^(8|11) /.test(d)?({al:"all’",dal:"dall’",Dal:"Dall’",del:"dell’",il:"l’"})[p]+d:p+' '+d;        // al 7, all'8
const pct=x=>x<1?'<1%':x>99?'>99%':Math.round(x)+'%';
const conPerc=(p,x,d=1)=>{const t=num(x,d)+'%',i=/^(1|8|11|8\d)[,%]/.test(t)?0:/^0/.test(t)?1:2;return{il:['l’','lo ','il '],al:['all’','allo ','al ']}[p][i]+t};
const larga=box=>Math.max(260,Math.min(1080,box.clientWidth||880));
// classe «sche»: sul telefono ogni riga diventa una scheda con il nome sopra ogni numero, perche' tante colonne non entrano e niente deve scorrere di lato
function tabella(box,testa,righe,classe){
  const t=el('table',null,classe),h=el('tr');testa.forEach(x=>h.append(el('th',x)));const a=el('thead');a.append(h);
  const b=el('tbody');righe.forEach(r=>{const tr=el('tr');r.forEach((x,i)=>{const q=el('td');q.append(x??'');q.dataset.l=testa[i];tr.append(q)});b.append(tr)});
  t.append(a,b);const w=el('div',null,'w');w.append(t);box.append(w)}
function scelta(s,voci,v){s.replaceChildren(...voci.map(([k,n])=>{const o=el('option',n);o.value=k;return o}));s.value=v}
function barre(box,righe){
  const b=el('div',null,'b');
  righe.forEach(([n,v])=>{const t=el('div',null,'t'),i=el('i');i.style.width=v+'%';t.append(i);b.append(el('span',n),t,el('b',pct(v)))});
  box.replaceChildren(b)}
function fumetto(g,e,righe,alto=0){
  let t=g.querySelector('.tip');if(!t){t=el('div',null,'tip');g.append(t)}
  t.hidden=false;t.replaceChildren(...righe.map((x,i)=>{const d=el('div',x);if(!i)d.style.fontWeight=600;return d}));
  const r=g.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top;
  t.style.top=(alto===null?y+14:alto)+'px';t.style.left=Math.max(0,Math.min(r.width-t.offsetWidth,x>r.width/2?x-t.offsetWidth-14:x+14))+'px'}
const via=g=>{const t=g.querySelector('.tip');if(t)t.hidden=true};
// fumetti: col mouse seguono il puntatore, col dito restano fino al tocco successivo
const tocca=(e,mostra,chiudi)=>{['pointermove','pointerdown'].forEach(k=>e.addEventListener(k,mostra));e.addEventListener('pointerleave',o=>{if(o.pointerType!='touch')chiudi()})};
document.addEventListener('pointerdown',()=>document.querySelectorAll('.tip').forEach(t=>t.hidden=true),true);
// ridisegna senza richiudere «Mostra i dati in tabella»
const ridisegna=(box,...n)=>{const a=[...box.querySelectorAll('details')].map(d=>d.open);box.replaceChildren(...n);box.querySelectorAll('details').forEach((d,i)=>{if(a[i])d.open=true})};
// la differenza tra due numeri come si leggono in pagina, gia' arrotondati: da 7,2 a 7,2 e' zero anche se sotto ci sono centesimi diversi
const scarto=(a,b,k=1)=>(Math.round(a*10**k)-Math.round(b*10**k))/10**k;
// il nome del partito con la preposizione e l'articolo, se lo vuole: «con la Lega», «del Partito Democratico», «di Forza Italia»; con '' solo l'articolo
const conArticolo=(p,k)=>({con:['con il ','con la ','con '],di:['del ','della ','di '],'':['il ','la ','']})[p][k=='pd'||k=='m5s'?0:k=='lega'?1:2]+P[k][0];
const quanti=(n,uno,molti)=>`${n} ${n=='1'?uno:molti}`;                              // anche '1' scritto come testo
const su100=x=>x<1?'<1':x>99?'>99':String(Math.round(x));
// ---------- tema ----------
// come il dispositivo, chiaro o scuro: la scelta resta nel browser (localStorage.aspetto). Il primo colore lo mette lo script in cima a ogni pagina, cosi' non c'e' un lampo; qui ci sono
// i comandi e i cambiamenti. Chi disegna su canvas (le mappe) ascolta l'evento «tema». Il pannello riservato resta scuro
const ASPETTO={scuro:matchMedia('(prefers-color-scheme:dark)'),fisso:!!document.documentElement.dataset.base,scelta:'sistema',
  applica(){if(this.fisso)return;const d=document.documentElement,t=this.scelta!='sistema'?this.scelta:this.scuro.matches?'scuro':'chiaro',nuovo=d.dataset.tema!=t;d.dataset.tema=t;document.querySelector('meta[name=theme-color]')?.setAttribute('content',t=='scuro'?'#0a1812':'#0c3a28');
    document.querySelectorAll('.temi button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.t==this.scelta));if(nuovo)document.dispatchEvent(new Event('tema'))},
  scegli(t){this.scelta=t;try{t=='sistema'?localStorage.removeItem('aspetto'):localStorage.aspetto=t}catch{}this.applica()},
  // tre pulsanti con l'icona; nomi: anche la parola, dove c'e' posto
  comandi(nomi){const g=el('div',null,'temi'+(nomi?' nomi':''));g.setAttribute('role','group');g.setAttribute('aria-label','Colori della pagina');
    g.append(...[['sistema','Sistema','Come il tuo dispositivo','<rect x="3" y="4.5" width="18" height="12" rx="2"/><path d="M8.5 20h7M12 16.5V20"/>'],['chiaro','Chiaro','Tema chiaro','<circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6 7 7M17 17l1.4 1.4M18.4 5.6 17 7M7 17l-1.4 1.4"/>'],['scuro','Scuro','Tema scuro','<path d="M20 14.2A8.2 8.2 0 0 1 9.8 4a8.2 8.2 0 1 0 10.2 10.2Z"/>']].map(([t,n,d,i])=>{const b=el('button');b.type='button';b.dataset.t=t;b.title=d;b.innerHTML=`<svg viewBox="0 0 24 24" aria-hidden="true">${i}</svg>`;if(nomi)b.append(el('span',n));else b.setAttribute('aria-label',d);b.setAttribute('aria-pressed',t==this.scelta);b.onclick=()=>this.scegli(t);return b}));return g}};
try{const t=localStorage.aspetto;if(t=='chiaro'||t=='scuro')ASPETTO.scelta=t}catch{}
ASPETTO.applica();ASPETTO.scuro.addEventListener?.('change',()=>ASPETTO.applica());
addEventListener('beforeprint',()=>{const d=document.documentElement;if(ASPETTO.fisso||d.dataset.tema=='chiaro')return;d.dataset.tema='chiaro';document.dispatchEvent(new Event('tema'))});addEventListener('afterprint',()=>ASPETTO.applica());
// ---------- movimento ----------
// tutto cio' che si muove parte da un gesto del lettore, o una volta sola quando un grafico entra nello schermo; se il sistema chiede meno movimento non si muove nulla,
// a meno che il lettore non lo accenda con il comando in fondo al menu «Sezioni» (resta nel suo browser)
const calmo={matches:false,sistema:matchMedia('(prefers-reduced-motion:reduce)'),leggi(){let v;try{v=localStorage.movimento}catch{}this.matches=v?v=='no':this.sistema.matches;document.documentElement.classList.toggle('calmo',this.matches)},cambia(){try{localStorage.movimento=this.matches?'si':'no'}catch{}this.leggi()}};calmo.leggi();calmo.sistema.addEventListener?.('change',()=>calmo.leggi());
function contaFino(e,da,a,ms=600,scrivi=x=>Math.round(x)){if(calmo.matches||document.hidden||da==a){e.textContent=scrivi(a);return}const t0=performance.now(),k=e._conta=(e._conta||0)+1,passo=t=>{if(e._conta!=k)return;const q=Math.min(1,(t-t0)/ms);e.textContent=scrivi(da+(a-da)*(1-(1-q)**3));if(q<1)requestAnimationFrame(passo)};requestAnimationFrame(passo);setTimeout(()=>{if(e._conta==k)e.textContent=scrivi(a)},ms+200)}
function svela(box,e){
  if(calmo.matches||box._svelato||!('IntersectionObserver' in window)||!e.animate)return;e.style.opacity=0;
  new IntersectionObserver(([x],o)=>{if(!x.isIntersecting)return;o.disconnect();box._svelato=true;e.style.opacity='';e.animate([{clipPath:'inset(0 100% 0 0)'},{clipPath:'inset(0 0 0 0)'}],{duration:900,easing:'cubic-bezier(.3,.6,.3,1)'})},{rootMargin:'0px 0px -12% 0px'}).observe(box)}
// ---------- grafici ----------
// emiciclo: blocchi [{k,nome,c,n,tipo}] da sinistra a destra; tipo 'premio' = anello (con lo stesso k del partito a cui va), 'sede' = piu' chiaro. I posti restano gli stessi e cambiano colore
const POSTI={};
function posti(tot){
  if(POSTI[tot])return POSTI[tot];const F=tot>250?9:6,R=227,r0=tot>250?114:124,raggi=Array.from({length:F},(_,i)=>r0+(R-r0)*i/(F-1)),s=raggi.reduce((a,b)=>a+b),q=raggi.map(r=>r/s*tot),n=q.map(Math.floor);
  q.map((x,i)=>[x-n[i],i]).sort((a,b)=>b[0]-a[0]).slice(0,tot-n.reduce((a,b)=>a+b)).forEach(([,i])=>n[i]++);const p=[];
  n.forEach((k,i)=>{for(let j=0;j<k;j++){const a=Math.PI*(1-j/(k-1));p.push({a,x:250+raggi[i]*Math.cos(a),y:248-raggi[i]*Math.sin(a)})}});
  p.sort((u,v)=>v.a-u.a||u.y-v.y);p.r=Math.min((R-r0)/(F-1)*.42,Math.PI*r0/(n[0]-1)*.42);return POSTI[tot]=p}
// dentro i seggi dei partiti, fuori un arco per ogni coalizione (g, con nome gn e colore gc; insieme: ne fanno parte piu' liste). La tacca in alto e' la meta' dell'aula:
// l'arco che la supera ha la maggioranza
const ARCO=241;
function emiciclo(box,{tot,magg,blocchi,testi,titolo}){
  let g=box._em;const p=posti(tot);
  if(!g){const s=sv('svg',{viewBox:'0 0 500 258',role:'img'}),ar=sv('g',{});s.append(ar,sv('line',{x1:250,x2:250,y1:0,y2:tot>250?142:132,stroke:'var(--mut)','stroke-dasharray':'3 4',opacity:.55}));const c=p.map(q=>{const e=sv('circle',{cx:q.x.toFixed(1),cy:q.y.toFixed(1),r:p.r.toFixed(1),class:'sg'});e.style.setProperty('--d',Math.round((1-q.a/Math.PI)*260)+'ms');s.append(e);return e});
    const t=[sv('text',{x:240,y:218,'text-anchor':'end',class:'en'}),sv('text',{x:260,y:218,class:'en'}),sv('text',{x:250,y:242,'text-anchor':'middle',class:'em'})];s.append(...t);
    const l=el('div',null,'chgr'),w=el('div',null,'g'),q=el('div',null,'chips coal');w.append(s);box.replaceChildren(...(titolo?[el('h3',titolo)]:[]),q,w,l);g=box._em={s,c,t,l,q,ar,r:p.r}}
  let i=0;const chi=[],gruppi=[];blocchi.forEach(b=>{const k=b.g||b.k,da=i;for(let k=0;k<b.n&&i<tot;k++,i++){const e=g.c[i];e.setAttribute('fill',b.c);e.setAttribute('r',(g.r*(b.tipo=='sede'?.58:1)).toFixed(1));e.setAttribute('fill-opacity',b.tipo=='premio'?.18:1);e.setAttribute('stroke',b.tipo?b.c:'none');e.setAttribute('stroke-width',b.tipo=='premio'?1.6:0);chi[i]=b}
    if(i==da)return;let u=gruppi.at(-1);if(u?.k!=k)gruppi.push(u={k,da,nome:b.gn||b.nome,c:b.gc||b.c,insieme:b.insieme});u.a=i});
  const lato=i=>i<=0?Math.PI:i>=tot?0:(p[i-1].a+p[i].a)/2,xy=a=>`${(250+ARCO*Math.cos(a)).toFixed(1)} ${(248-ARCO*Math.sin(a)).toFixed(1)}`;
  g.ar.replaceChildren(...gruppi.map(u=>{const a=lato(u.da),b=lato(u.a),v=Math.min(.012,(a-b)*.25),e=sv('path',{d:`M${xy(a-(u.da?v:0))}A${ARCO} ${ARCO} 0 0 1 ${xy(b+(u.a<tot?v:0))}`,fill:'none',stroke:u.c,'stroke-width':5,class:'ar'});u.e=e;return e}));
  const [a,b]=testi;g.t[0].textContent=a.n;g.t[0].style.fill=a.c;g.t[1].textContent=b.n;g.t[1].style.fill=b.c;g.t[2].textContent='Maggioranza '+magg;
  g.s.setAttribute('aria-label',`${titolo||''}: ${a.nome} ${a.n}, ${b.nome} ${b.n}, maggioranza ${magg}. ${blocchi.filter(x=>x.n).map(x=>`${x.nome}${x.tipo=='premio'?', seggi del premio':''} ${x.n}`).join(', ')}`);
  // scelta: una lista (k, dentro il suo gruppo) o una coalizione intera (solo g)
  const attenua=q=>{const mia=b=>!q||(b.g||b.k)==q.g&&(!q.k||b.k==q.k);g.c.forEach((e,j)=>e.classList.toggle('giu',!chi[j]||!mia(chi[j])));gruppi.forEach(u=>u.e.classList.toggle('giu',!blocchi.some(b=>b.n&&(b.g||b.k)==u.k&&mia(b))));
    tasti().forEach(e=>{const x=e._q;e.classList.toggle('spenta',!!q&&(x.g!=q.g||!!(q.k&&x.k&&x.k!=q.k)))})};let fisso=null;
  const tasti=()=>[...g.q.children,...g.l.querySelectorAll('.chip')],tasto=(x,q,classe,c,nome,n,premio)=>{const e=el('button',null,'chip '+classe);e.type='button';e.style.setProperty('--c',c);e.append(el('i'),el('span',nome),el('b',n));if(premio)e.append(el('small',`(${premio})`));e._q=q;e.title=x.nome;e.setAttribute('aria-pressed','false');
    e.onclick=()=>{fisso=fisso==q?null:q;tasti().forEach(y=>y.setAttribute('aria-pressed',y==e&&!!fisso));attenua(fisso)};e.onpointerenter=v=>{if(v.pointerType=='mouse')attenua(q)};e.onpointerleave=v=>{if(v.pointerType=='mouse')attenua(fisso)};return e};
  g.q.replaceChildren(...gruppi.filter(u=>u.insieme).map(u=>tasto(u,{g:u.k},'arco',u.c,u.nome,u.a-u.da)));
  // sotto, una pastiglia per partito, divise per coalizione: le pastiglie di ogni gruppo sommano al suo totale. Tra parentesi i seggi del premio
  const somma=v=>v.reduce((s,x)=>s+x.n,0),insieme=gruppi.filter(u=>u.insieme),soli=gruppi.filter(u=>!u.insieme);
  const riquadro=(nome,c,us)=>{const bl=blocchi.filter(b=>b.n&&us.some(u=>u.k==(b.g||b.k))),d=el('div'),h=el('p'),v=el('div',null,'chips'),voci=[],pr=somma(bl.filter(b=>b.tipo=='premio'));d.style.setProperty('--c',c);
    bl.forEach(b=>{let x=voci.find(y=>y.k==b.k);if(!x)voci.push(x={...b,n:0,p:0});x.n+=b.n;if(b.tipo=='premio')x.p+=b.n});voci.sort((x,y)=>(x.tipo=='sede')-(y.tipo=='sede')||(x.k=='premio')-(y.k=='premio')||y.n-x.n);
    h.append(el('b',nome),` ${quanti(somma(bl),'seggio','seggi')}${pr?`, di cui ${pr} dal premio${voci.some(x=>x.p&&x.k!='premio')?' (tra parentesi, una nostra ipotesi)':''}`:''}`);v.append(...voci.map(x=>tasto(x,{k:x.k,g:x.g||x.k},x.tipo=='sede'?'sede':x.k=='premio'?'premio':'',x.c,x.sigla||x.nome,x.n,x.k!='premio'&&x.p)));d.append(h,v);return d};
  g.l.replaceChildren(...insieme.map(u=>riquadro(u.nome,u.c,[u])),...(soli.length?[riquadro('Fuori dalle due coalizioni','var(--no)',soli)]:[]));attenua(null)}
function linee(box,date,serie,nomi,{max,min=0,dec=1,punti,scelti,cambia,evidenzia}={}){
  const W=larga(box),H=W<500?360:300,L=W<500?30:34,R=W<500?100:112,T=10,B=26,tutti=Object.keys(serie),ids=tutti.filter(c=>!scelti||scelti.has(c)),t=date.map(d=>+new Date(d+'T12:00'));
  punti=(punti||[]).filter(q=>ids.includes(q.c)&&+new Date(q.d+'T12:00')>=t[0]);max??=Math.ceil(Math.max(10,...ids.flatMap(c=>serie[c].filter(v=>v!=null)),...punti.map(q=>q.v))/10)*10;
  const x=v=>L+(v-t[0])/Math.max(1,t.at(-1)-t[0])*(W-L-R),y=v=>T+(1-(v-min)/(max-min))*(H-T-B);
  const s=sv('svg',{viewBox:`0 0 ${W} ${H}`,role:'img','aria-label':'Andamento nel tempo. I valori sono nella tabella.'});
  const passo=max-min>50?20:10;
  for(let v=min;v<=max;v+=passo)s.append(sv('line',{x1:L,x2:W-R,y1:y(v),y2:y(v),stroke:'var(--line)'}),sv('text',{x:L-6,y:y(v)+4,'text-anchor':'end'},v+(v+passo>max?'%':'')));
  const n=Math.min(date.length,W<500?3:6);
  // le date sull'asse sono equidistanti nel tempo, non nell'elenco: l'andamento e' rado all'inizio e quotidiano alla fine
  for(let i=0;i<n;i++){const v=n>1?t[0]+Math.round(i*(t.at(-1)-t[0])/(n-1)/864e5)*864e5:t[0];s.append(sv('text',{x:x(v),y:H-6,'text-anchor':i?'middle':'start'},gm(new Date(v).toISOString().slice(0,10))))}
  // i punti dei sondaggi schiariscono quando sono piu' fitti di oggi sul telefono (1,75 per pixel): ad aprile, con quattro sondaggi al giorno, coprirebbero le linee
  const fitto=Math.min(1,Math.sqrt(1.75*Math.max(1,W-L-R)/Math.max(1,punti.length)));
  const dis=sv('g',{}),gp={};s.append(dis);ids.forEach(c=>dis.append(gp[c]=sv('g',{'data-c':c})));
  punti.forEach(q=>gp[q.c].append(sv('circle',{cx:x(+new Date(q.d+'T12:00')),cy:y(q.v),r:(W<500?2.1:2.6)*(fitto<.6?.8:1),fill:colore(q.c),opacity:(W<500?.4:.5)*fitto})));
  const capi=[];
  ids.forEach(c=>{
    let d='',p=false;serie[c].forEach((v,i)=>{if(v==null){p=false;return}d+=(p?'L':'M')+x(t[i]).toFixed(1)+' '+y(v).toFixed(1);p=true});
    const gl=sv('g',{'data-c':c});dis.append(gl);if(punti.length)gl.append(sv('path',{d,fill:'none',stroke:'var(--card)','stroke-width':5,opacity:.6,'stroke-linejoin':'round','stroke-linecap':'round'}));   // un bordo scuro stacca la linea dai punti
    gl.append(sv('path',{d,fill:'none',stroke:colore(c),'stroke-width':2,'stroke-dasharray':TRATTO[c]||'none','stroke-linejoin':'round','stroke-linecap':'round'}));
    const v=serie[c].at(-1);if(v!=null){gl.append(sv('circle',{cx:x(t.at(-1)),cy:y(v),r:4,fill:colore(c),stroke:'var(--bg)','stroke-width':2}));capi.push({c,v,y:y(v)})}});
  capi.sort((a,b)=>a.y-b.y);for(let i=1;i<capi.length;i++)capi[i].y=Math.max(capi[i].y,capi[i-1].y+15);
  for(let i=capi.length-1,lim=H-B;i>=0;i--){capi[i].y=Math.min(capi[i].y,lim);lim=capi[i].y-15}
  capi.forEach(k=>s.append(sv('text',{x:W-R+10,y:k.y+4,class:'n','data-c':k.c},`${nomi[k.c]} ${num(k.v,dec)}`)));
  const cur=sv('line',{y1:T,y2:H-B,stroke:'var(--mut)',visibility:'hidden'});s.append(cur);const g=el('div',null,'g');g.append(s);
  tocca(s,e=>{
    const r=s.getBoundingClientRect(),v=(e.clientX-r.left)/r.width*W;let k=0;t.forEach((q,i)=>{if(Math.abs(x(q)-v)<Math.abs(x(t[k])-v))k=i});
    cur.setAttribute('x1',x(t[k]));cur.setAttribute('x2',x(t[k]));cur.setAttribute('visibility','visible');
    fumetto(g,e,[lungo(date[k]),...ids.filter(c=>serie[c][k]!=null).sort((a,b)=>serie[b][k]-serie[a][k]).map(c=>`${nomi[c]}: ${num(serie[c][k],dec)}%`)])},()=>{via(g);cur.setAttribute('visibility','hidden')});
  // tocca un nome: resta in primo piano solo quella linea; un altro tocco le riporta tutte
  if(!ids.includes(box._ev))box._ev=null;const mostra=k=>s.querySelectorAll('[data-c]').forEach(e=>e.classList.toggle('giu',!!k&&e.dataset.c!=k));
  const pr=el('div',null,'chips linee');if(evidenzia){pr.setAttribute('role','group');pr.setAttribute('aria-label','Metti in evidenza');pr.append(...ids.map(c=>{const b=el('button',null,'chip');b.type='button';b.style.setProperty('--c',colore(c));b.append(el('i'),el('span',nomi[c]));const v=()=>{b.setAttribute('aria-pressed',box._ev==c)};v();b.onclick=()=>{box._ev=box._ev==c?null:c;[...pr.children].forEach((y,i)=>y.setAttribute('aria-pressed',ids[i]==box._ev));mostra(box._ev)};b.onpointerenter=e=>{if(e.pointerType=='mouse')mostra(c)};b.onpointerleave=e=>{if(e.pointerType=='mouse')mostra(box._ev)};return b}));mostra(box._ev)}svela(box,dis);
  const l=el('div',null,'l');tutti.forEach(c=>{const q=el(cambia?'label':'span',nomi[c]);q.style.setProperty('--c',colore(c));if(TRATTO[c])q.className='tr';if(cambia){const i=el('input');i.type='checkbox';i.checked=ids.includes(c);i.disabled=i.checked&&ids.length==1;i.onchange=()=>{cambia(c,i.checked);box.querySelectorAll('.l input')[tutti.indexOf(c)]?.focus()};q.prepend(i)}l.append(q)});
  const d=el('details');d.append(el('summary','Mostra i dati in tabella'));
  tabella(d,['Data',...ids.map(c=>nomi[c])],date.map((q,i)=>[gm(q),...ids.map(c=>serie[c][i]==null?'–':num(serie[c][i],dec))]).reverse(),ids.length>4?'sche':'');
  ridisegna(box,...(cambia?[l]:evidenzia?[pr]:[]),g,d)}

// forchette: righe {nome,min90,min50,mediana,max50,max90,nota}; una riga {titolo,c} fa da intestazione a quelle che seguono. valori: il numero centrale scritto in una colonna a destra ('interi' = senza decimali)
function forchette(box,righe,{min=0,max,riga,passo=10,segno,L=112,valori}={}){
  let H=0;const alte=righe.map((r,i)=>{const p=r.titolo?i?32:24:r.sotto?26:34,y=H;H+=p;return[y,p]});H+=26;
  const W=larga(box),R=valori?50:16;max??=Math.ceil(Math.max(...righe.map(r=>r.max90))/10)*10;
  const x=v=>L+(v-min)/(max-min)*(W-L-R),s=sv('svg',{viewBox:`0 0 ${W} ${H}`,role:'img','aria-label':righe.filter(r=>!r.titolo).map(r=>(r.fumetto||[r.nome]).filter(Boolean).join(', ')).join('; ')}),g=el('div',null,'g');
  for(let v=min;v<=max;v+=passo)s.append(sv('line',{x1:x(v),x2:x(v),y1:0,y2:H-22,stroke:'var(--line)'}),sv('text',{x:x(v),y:H-6,'text-anchor':'middle'},(segno&&v>0?'+':'')+String(v).replace('-','−')));
  if(riga!=null)s.append(sv('line',{x1:x(riga),x2:x(riga),y1:0,y2:H-22,stroke:'var(--mut)','stroke-width':1.5,'stroke-dasharray':'6 4'}));
  const dis=sv('g',{}),sopra=sv('g',{});s.append(dis,sopra);
  righe.forEach((r,i)=>{
    const [y0,P]=alte[i],y=y0+P/2;if(r.titolo){const t=sv('text',{x:0,y:y0+P-8,class:'n ti'},r.titolo);t.style.setProperty('--c',r.c);s.insertBefore(t,dis);return}s.insertBefore(sv('text',{x:0,y:y+4,class:'n'},r.nome),dis);dis.append(sv('line',{x1:x(r.min90),x2:x(r.max90),y1:y,y2:y,stroke:r.c||'var(--bar)','stroke-width':valori?6:3,'stroke-linecap':'round',opacity:r.spento?.45:.9}));
    if(r.min50!=null)dis.append(sv('line',{x1:x(r.min50),x2:x(r.max50),y1:y,y2:y,stroke:'var(--bar)','stroke-width':10,'stroke-linecap':'round'}));
    // un pallino coprirebbe le forchette corte: una tacca le lascia vedere, piu' sottile e senza bordo se la barra e' cortissima
    const corta=x(r.max90)-x(r.min90)<16,l=corta?2:5;dis.append(valori?sv('rect',{x:x(r.mediana)-l/2,y:y-9,width:l,height:18,rx:l/2.5,fill:'var(--fg)',stroke:corta?'none':'var(--card)','stroke-width':1.5}):sv('circle',{cx:x(r.mediana),cy:y,r:5,fill:r.spento?'var(--card)':'var(--fg)',stroke:r.spento?'var(--mut)':'var(--bg)','stroke-width':2}));
    if(valori)s.insertBefore(sv('text',{x:W,y:y+4,class:'n va','text-anchor':'end'},num(r.mediana,valori=='interi'?0:1)),dis);
    const z=sv('rect',{x:0,y:y0,width:W,height:P,fill:'transparent'});
    tocca(z,e=>fumetto(g,e,r.fumetto||[r.nome,`centrale ${num(r.mediana)}`,`90%: da ${num(r.min90)} a ${num(r.max90)}`,...(r.min50!=null?[`50%: da ${num(r.min50)} a ${num(r.max50)}`]:[]),...(r.nota?[r.nota]:[])],null),()=>via(g));sopra.append(z)});
  g.append(s);box.replaceChildren(g);svela(box,dis)}


// barre orizzontali in SVG (servono anche per le immagini): righe {nome,c,v,nota,testo}
function colonnine(box,righe,max){
  const W=larga(box),P=W<500?38:34,L=W<500?104:150,R=W<500?104:150,H=righe.length*P,s=sv('svg',{viewBox:`0 0 ${W} ${H}`,role:'img','aria-label':righe.map(r=>`${r.nome} ${r.testo} ${r.nota||''}`).join('; ')});max??=Math.max(...righe.map(r=>r.v));const dis=sv('g',{});
  righe.forEach((r,i)=>{const y=i*P+P/2,w=Math.max(2,r.v/max*(W-L-R));s.append(sv('text',{x:0,y:y+5,class:'n'},r.nome),sv('rect',{x:L,y:y-8,width:W-L-R,height:16,rx:3,fill:'var(--trk)'}),sv('text',{x:W-R+12,y:y+5,class:'n'},r.testo),sv('text',{x:W,y:y+5,'text-anchor':'end'},r.nota||''));dis.append(sv('rect',{x:L,y:y-8,width:w,height:16,rx:3,fill:r.c}))});s.append(dis);
  box.classList.add('g');box.replaceChildren(s);svela(box,dis);return s}

// i voti previsti come si scrivono. Arrotondati uguali: si dice una volta sola quanto, e chi e' avanti per meno di un decimo (piu'). Se le probabilita' indicano davvero l'altra coalizione (succede senza premio, vedi simula.accordo) e i voti sono quasi uguali,
// si dicono uguali: due riquadri vicini non devono mai dare avanti due coalizioni diverse
function votiPrevisti(R){const a=R.coalizioni.csx.voti[0],b=R.coalizioni.cdx.voti[0],d=(R.maggioranza.csx||0)-(R.maggioranza.cdx||0),e=R.distacco||0;return num(a)==num(b)?{testa:num(a)+'%',piu:e*d>0&&Math.abs(e)>=.01?e>0?'Campo Largo':'centrodestra':null}:(a-b)*d<0&&Math.abs(a-b)<1?{testa:num((a+b)/2,0)+'%'}:{csx:num(a)+'%',cdx:num(b)+'%'}}
// «Il risultato che prevediamo»: in pagina solo se Daniele lo accende (dati/finale.json), nel pannello come anteprima. Sempre alleanze, legge e data di partenza
function risultatoFinale(box,J){
  const R=J.risultati[`${J.scenari.base}|180-2026|${Object.keys(J.giorni)[0]}`],c=R.coalizioni,q=[R.maggioranza.csx||0,R.maggioranza.cdx||0,R.nessuna||0],L=Object.entries(R.liste).filter(([,v])=>v.voti[0]>=1).sort((a,b)=>b[1].voti[0]-a[1].voti[0]),v=k=>`${num(c[k].voti[0])}% (tra ${num(c[k].voti[1],0)} e ${num(c[k].voti[2],0)})`;
  const chi=q[2]>Math.max(q[0],q[1])?'L’esito più probabile è un Parlamento senza maggioranza':Math.abs(q[0]-q[1])<=6?'Sulla maggioranza è un testa a testa':`La maggioranza più probabile è quella del ${q[0]>q[1]?'Campo Largo':'centrodestra'}`,g=el('div');
  const V=votiPrevisti(R);
  box.replaceChildren(el('p',`${V.testa?`Campo Largo e centrodestra sono quasi alla pari, circa il ${V.testa} dei voti a testa${V.piu?`, con il ${V.piu} avanti di meno di un decimo di punto`:''}`:`Campo Largo al ${v('csx')}, centrodestra al ${v('cdx')}`}. ${chi}: su 100 simulazioni ${su100(q[0])} al Campo Largo, ${su100(q[1])} al centrodestra, ${su100(q[2])} a nessuno.`),g,el('p',`È la nostra previsione per il voto ${pre('del',lungo(J.calendario.voto))}, non la media dei sondaggi. Il punto è il valore centrale; il risultato vero dovrebbe cadere dentro la linea colorata circa nove volte su dieci. Il tratteggio è la soglia del 3%.`,'m'));
  forchette(g,L.map(([k,x])=>({nome:P[k][1],c:colore(k),mediana:x.voti[0],min90:x.voti[1],max90:x.voti[2],fumetto:[P[k][0],`al centro ${num(x.voti[0])}%`,`nove volte su dieci: da ${num(x.voti[1])} a ${num(x.voti[2])}%`]})),{min:0,max:Math.ceil(Math.max(...L.map(([,x])=>x.voti[2]))/10)*10,riga:3})}

// ---------- date e caricamento ----------
// attiva, silenzio, votato, scaduto: le stesse regole di scripts/calendario.py, controllate qui con l'orologio del lettore perche' la pagina puo' essere stata preparata prima
function faseVoto(C,adesso=new Date()){
  const roma=s=>new Date(s+(s.slice(5,10)>='03-28'&&s.slice(5,10)<'10-31'?'+02:00':'+01:00')),date=[C.voto,...(C.ufficiale?[]:Object.values(C.ipotesi).map(x=>x.data))];
  if(!C.ufficiale)return date.some(d=>adesso<roma(d+'T00:00'))?'attiva':'scaduto';
  if(adesso>=roma(C.chiusura||C.voto+'T23:00'))return'votato';
  return adesso>=+roma(C.voto+'T00:00')-15*864e5?'silenzio':'attiva'}
// file vecchi e nuovi mescolati nella memoria del browser (subito dopo un caricamento): si riscaricano e la pagina riparte, una volta sola
async function riparti(e){if(!['TypeError','ReferenceError'].includes(e.name))return false;try{if(Date.now()-(sessionStorage.riparto||0)<6e5)return false;sessionStorage.riparto=Date.now()}catch{return false}
  await Promise.allSettled([location.pathname,...[...document.querySelectorAll('script[src],link[rel=stylesheet]')].map(x=>x.src||x.href).filter(u=>u.startsWith(location.origin))].map(u=>fetch(u,{cache:'reload'})));location.reload();return true}

// ---------- immagini da salvare ----------
// manda a capo un testo. Con pari, o se l'ultima riga resterebbe con una parola o due, le righe diventano lunghe quasi uguali
function aCapo(x,testo,largo,pari){
  const fai=w=>{const r=[];testo.trim().split(/ +/).forEach(p=>{const u=r.at(-1);if(u!=null&&x.measureText(u+' '+p).width<w)r[r.length-1]=u+' '+p;else r.push(p)});return r},t=fai(largo),n=t.length;if(n<2||!pari&&x.measureText(t[n-1]).width>largo*.3)return t;
  let a=largo/2,b=largo;for(let i=0;i<9;i++){const m=(a+b)/2,r=fai(m);if(r.length>n||r.some(q=>x.measureText(q).width>m))a=m;else b=m}return fai(b)}
// blocchi: [[titolo o '', svg, voci]]; voci: la legenda sotto il disegno, [{c,t}]. Il disegno deve stare nella pagina, anche nascosto: fuori il browser non ne conosce i colori e
// uscivano barre nere (segnalato il 27 dicembre 2026), percio' ci si ferma. Il colore e i caratteri si copiano dentro l'immagine, che fuori dalla pagina non li troverebbe.
// Un grafico preso dal riquadro verde scuro (.notte) porta con se' anche quel fondo: le sue scritte sono chiare
async function immagine(titolo,sotto,blocchi,fonte){
  if(blocchi.some(([,s])=>!s.isConnected))throw new Error('immagine: il disegno non sta nella pagina');
  await document.fonts?.ready;const W=1600,M=70,C=getComputedStyle(blocchi[0]?.[1]?.closest('.notte')||document.documentElement),v=k=>C.getPropertyValue(k).trim(),cv=el('canvas'),x=cv.getContext('2d'),n=blocchi.length,col=n>4?3:n>1?2:1,w=(W-2*M-(col-1)*50)/col;
  const im=await Promise.all(blocchi.map(([,s])=>new Promise((ok,no)=>{const k=s.cloneNode(true),a=[s,...s.querySelectorAll('*')],b=[k,...k.querySelectorAll('*')];a.forEach((e,i)=>{const c=getComputedStyle(e);['fill','stroke','stroke-width','stroke-dasharray','opacity','fill-opacity','font','text-anchor','visibility'].forEach(p=>b[i].style.setProperty(p,c.getPropertyValue(p)));if(e.classList.contains('scelto'))b[i].style.stroke='none'});
    const te=a.flatMap((e,i)=>{if(e.tagName!='text')return[];b[i].remove();const c=getComputedStyle(e);return[{t:e.textContent,x:+e.getAttribute('x'),y:+e.getAttribute('y'),al:c.textAnchor,f:c.fill,p:c.fontWeight,g:parseFloat(c.fontSize),ff:c.fontFamily}]});   // le scritte si disegnano sul canvas: dentro l'SVG il carattere della pagina non c'e'
    const [,,lw,lh]=s.getAttribute('viewBox').split(' ').map(Number),h=w*lh/lw;k.setAttribute('width',w);k.setAttribute('height',h);k.setAttribute('xmlns','http://www.w3.org/2000/svg');const i=new Image;i.onload=()=>ok({i,h,te,z:w/lw});i.onerror=no;i.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(new XMLSerializer().serializeToString(k))})));
  const tinta=c=>c.replace(/^var\((.+)\)$/,(_,k)=>v(k)),fl=()=>x.font=`400 26px ${v('--sans')}`;fl();
  const leg=blocchi.map(([,,voci=[]])=>{let X=0,r=0;const L=voci.map(({c,t})=>{const l=x.measureText(t).width+30;if(X&&X+l>w){X=0;r++}const q={c,t,X,r};X+=l+26;return q});L.h=L.length?(r+1)*38+22:0;return L});
  const alt=[];for(let r=0;r<Math.ceil(n/col);r++)alt.push(Math.max(...im.slice(r*col,r*col+col).map((q,i)=>q.h+leg[r*col+i].h))+(blocchi[r*col][0]?44:0)+36);
  x.font=`400 27px ${v('--sans')}`;const righe=aCapo(x,sotto,W-2*M);
  const su=150+righe.length*36;cv.width=W;cv.height=su+alt.reduce((a,b)=>a+b,0)+70;x.fillStyle=v('--bg');x.fillRect(0,0,W,cv.height);['#009246','#fff','#ce2b37'].forEach((c,i)=>{x.fillStyle=c;x.fillRect(i*W/3,0,W/3+1,12)});
  x.fillStyle=v('--fg');x.font=`600 50px ${v('--serif')}`;x.fillText(titolo,M,96);x.fillStyle=v('--mut');x.font=`400 27px ${v('--sans')}`;righe.forEach((r,i)=>x.fillText(r,M,142+i*36));
  let y=su;alt.forEach((h,r)=>{for(let k=0;k<col;k++){const j=r*col+k;if(!im[j])break;const X=M+k*(w+50),d=blocchi[j][0]?44:0;if(d){x.fillStyle=v('--fg');x.font=`600 28px ${v('--sans')}`;x.fillText(blocchi[j][0],X,y+26)}x.drawImage(im[j].i,X,y+d,w,im[j].h);im[j].te.forEach(q=>{x.font=`${q.p} ${q.g*im[j].z}px ${q.ff}`;x.fillStyle=q.f;x.textAlign={middle:'center',end:'right'}[q.al]||'left';x.fillText(q.t,X+q.x*im[j].z,y+d+q.y*im[j].z)});x.textAlign='left';fl();leg[j].forEach(q=>{const Y=y+d+im[j].h+44+q.r*38;x.fillStyle=tinta(q.c);x.beginPath();x.arc(X+q.X+10,Y-9,10,0,7);x.fill();x.fillStyle=v('--fg');x.fillText(q.t,X+q.X+30,Y)})}y+=h});
  x.fillStyle=v('--mut');x.font=`400 23px ${v('--sans')}`;x.fillText(fonte,M,cv.height-32);
  return new Promise(ok=>cv.toBlob(ok,'image/png'))}
// la cartolina: l'immagine del Test e del Quiz, da mandare agli amici. Sempre nei colori chiari, come le immagini per i social, perche' chi la riceve non ha scelto un tema.
// scheda: 'rosa' o 'giallo'; corpo(k,y) disegna sotto la fascia e dice dove finisce. Si disegna su un foglio lungo, che alla fine si taglia
async function cartolina({scheda,sopra,titolo,sotto,corpo,note,dove}){
  await document.fonts?.ready;const W=1200,M=64,g=el('i',null,'giorno'),nuovo=h=>{const c=el('canvas');c.width=W;c.height=h;return c},foglio=nuovo(2400),x=foglio.getContext('2d');document.body.append(g);
  try{
    const C=getComputedStyle(g),v=k=>C.getPropertyValue(k).trim(),tinta=c=>c.startsWith('--')?v(c):c.replace(/^var\((.+)\)$/,(_,k)=>v(k));
    // scrive e restituisce la base dell'ultima riga; con max va a capo
    const scrivi=(t,X,y,{px=30,p=400,f='--sans',c='--fg',al='left',max=0,pari}={})=>{x.font=`${p} ${px}px ${v(f)}`;x.fillStyle=tinta(c);x.textAlign=al;const r=max?aCapo(x,t,max,pari):[t],a=Math.round(px*(f=='--serif'?1.12:1.35));r.forEach((q,i)=>x.fillText(q,X,y+i*a));return y+(r.length-1)*a};
    const rett=(c,X,y,w,h)=>{x.fillStyle=tinta(c);x.fillRect(X,y,w,h)},arco=(c,X,y,r,a,b,l)=>{x.strokeStyle=tinta(c);x.lineWidth=l;x.beginPath();x.arc(X,y,r,a,b);x.stroke()},riga=(c,a,b,y,l)=>{x.strokeStyle=tinta(c);x.lineWidth=l;x.lineCap='round';x.beginPath();x.moveTo(a+l/2,y);x.lineTo(Math.max(a+l/2,b-l/2)+.01,y);x.stroke();x.lineCap='butt'};
    // il simbolo del partito, o il suo cerchio se manca o non arriva in tre secondi. Niente decode(): in una scheda in secondo piano non finisce mai
    const simbolo=async(p,X,y,d)=>{const i=logo(P[p][0],colore(p));if(i.tagName=='IMG'&&!i.complete)await new Promise(ok=>{i.addEventListener('load',ok);setTimeout(ok,3000)});if(i.naturalWidth)x.drawImage(i,X-d/2,y-d/2,d,d);else{x.fillStyle=tinta(colore(p));x.beginPath();x.arc(X,y,d/3,0,7);x.fill()}};
    rett('--bg',0,0,W,2400);
    // la fascia si colora quando si sa quanto e' alta: prima si misura il titolo
    const c2=`--${scheda}2`,testa=()=>{let y=scrivi(sopra,M,76,{px:30,p:600,c:c2});y=scrivi(titolo,M,y+70,{px:62,p:600,f:'--serif',c:c2,max:W-2*M,pari:true});return scrivi(sotto,M,y+54,{px:30,c:c2,max:W-2*M})},h=testa()+42;rett('--'+scheda,0,0,W,h);testa();
    ['--verde','#fff','--rosso'].forEach((c,i)=>rett(c,i*W/3,0,W/3+1,12));
    let y=await corpo({x,W,M,scrivi,tinta,arco,riga,simbolo},h);if(note)y=scrivi(note,M,y+34,{px:24,c:'--mut',max:W-2*M})+38;
    rett('--barra',0,y,W,88);['--verde','#fff','--rosso'].forEach((c,i)=>rett(c,M+i*12,y+32,12,24));scrivi('Modello Italia',M+52,y+56,{px:36,p:600,f:'--serif',c:'#fff'});const l=x.measureText('Modello Italia').width;scrivi('Daniele Angrisani',M+68+l,y+55,{px:25,c:'#cfe0d6'});scrivi(dove,W-M,y+55,{px:25,c:'#cfe0d6',al:'right'});
    const cv=nuovo(Math.round(y+88));cv.getContext('2d').drawImage(foglio,0,0);return await new Promise(ok=>cv.toBlob(ok,'image/png'))}
  finally{g.remove()}}
// «Salva immagine» e «Copia immagine» per una cartolina
function pulsantiCartolina(b,nome,titolo,fare){conIcona(b,'scarica');b.onclick=async()=>{b.disabled=true;try{await consegna(await cartolina(fare()),nome,titolo)}catch(e){console.error(e);mostraEsito(b,'Non riuscito')}b.disabled=false};pulsanteCopia(b,'Copia immagine',()=>cartolina(fare()))}
const salvaImmagine=async(nome,titolo,sotto,blocchi,fonte)=>consegna(await immagine(titolo,sotto,blocchi,fonte),nome,titolo);
// sul telefono il menu di condivisione, altrimenti lo scaricamento del file
async function consegna(blob,nome,titolo){
  const f=new File([blob],nome+'.png',{type:'image/png'});
  if(matchMedia('(pointer:coarse)').matches&&navigator.canShare?.({files:[f]})){try{await navigator.share({files:[f],title:titolo});return}catch(e){if(e.name=='AbortError')return}}
  const a=el('a');a.href=URL.createObjectURL(blob);a.download=f.name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)}
// «Copia immagine» accanto al pulsante che la salva: la stessa immagine va negli appunti. L'oggetto per gli appunti nasce subito,
// dentro il clic, con l'immagine ancora da disegnare: Safari rifiuta la copia se arriva dopo un'attesa. Senza appunti per immagini il pulsante non c'e'.
// sul telefono i due pulsanti diventano una pillola azzurra in due parti, icona e parole brevi («Salva immagine», «Copia»): il testo intero resta per i lettori di schermo e l'esito si legge al posto della parola
const SIMBOLI={scarica:'<path d="M12 4v10.5M7.5 10 12 14.5 16.5 10"/><path d="M5 19.5h14"/>',salva:'<path d="M12 3v12M7.5 7.5 12 3l4.5 4.5"/><path d="M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7"/>',copia:'<rect x="8.5" y="8.5" width="12" height="12" rx="2"/><path d="M15.5 8.5V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v7.5a2 2 0 0 0 2 2h2.5"/>'};
function conIcona(b,tipo){if(b._testo)return;b._testo=b.textContent;b.innerHTML=`<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${SIMBOLI[tipo]}</svg>`;const co=el('span',tipo=='copia'?'Copia':b._testo.trim().replace('l’',''),'co');co.setAttribute('aria-hidden','true');b.append(el('span',b._testo,'tx'),co);b.classList.add('icb')}
function mostraEsito(b,m){const t=b.querySelector('.tx')||b;clearTimeout(b._fine);t.textContent=m;b.classList.add('esito');b._fine=setTimeout(()=>{t.textContent=b._testo||m;b.classList.remove('esito')},2000)}
// ---------- condivisione: in fondo alla pagina (#cond, se c'e') e in una barra fissa ----------
// sul computer largo la barra sta sotto l'indice, sempre visibile; altrove in basso, dopo la testata e finche' non si vede quella in fondo:
// si nasconde mentre si scorre verso il basso, perche' copriva il testo, e ricompare appena si torna su.
// Il pannello non la chiama.
const RETI={X:'M18.9 3H22l-6.8 7.7L23 21h-6.2l-4.9-6.4L6.3 21H3.2l7.3-8.3L1 3h6.4l4.4 5.9L18.9 3Zm-1.1 16h1.7L6.5 4.9H4.7L17.8 19Z',Threads:'M12.186 24h-.007c-3.581-.024-6.334-1.205-8.184-3.509C2.35 18.44 1.5 15.586 1.472 12.01v-.017c.03-3.579.879-6.43 2.525-8.482C5.845 1.205 8.6.024 12.18 0h.014c2.746.02 5.043.725 6.826 2.098 1.677 1.29 2.858 3.13 3.509 5.467l-2.04.569c-1.104-3.96-3.898-5.984-8.304-6.015-2.91.022-5.11.936-6.54 2.717C4.307 6.504 3.616 8.914 3.589 12c.027 3.086.718 5.496 2.057 7.164 1.43 1.783 3.631 2.698 6.54 2.717 2.623-.02 4.358-.631 5.8-2.045 1.647-1.613 1.618-3.593 1.09-4.798-.31-.71-.873-1.3-1.634-1.75-.192 1.352-.622 2.446-1.284 3.272-.886 1.102-2.14 1.704-3.73 1.79-1.202.065-2.361-.218-3.259-.801-1.063-.689-1.685-1.74-1.752-2.964-.065-1.19.408-2.285 1.33-3.082.88-.76 2.119-1.207 3.583-1.291a13.853 13.853 0 0 1 3.02.142c-.126-.742-.375-1.332-.75-1.757-.513-.586-1.308-.883-2.359-.89h-.029c-.844 0-1.992.232-2.721 1.32L7.734 7.847c.98-1.454 2.568-2.256 4.478-2.256h.044c3.194.02 5.097 1.975 5.287 5.388.108.046.216.094.321.142 1.49.7 2.58 1.761 3.154 3.07.797 1.82.871 4.79-1.548 7.158-1.85 1.81-4.094 2.628-7.277 2.65Zm1.003-11.69c-.242 0-.487.007-.739.021-1.836.103-2.98.946-2.916 2.143.067 1.256 1.452 1.839 2.784 1.767 1.224-.065 2.818-.543 3.086-3.71a10.5 10.5 0 0 0-2.215-.221z',Facebook:'M13.5 21v-7h2.4l.4-3h-2.8V9.2c0-.9.3-1.5 1.6-1.5H16V5c-.4-.1-1.4-.1-2.3-.1-2.3 0-3.8 1.4-3.8 4V11H7.5v3h2.4v7h3.6z',LinkedIn:'M6.2 8.4A1.9 1.9 0 1 1 6.2 4.6a1.9 1.9 0 0 1 0 3.8zM4.8 9.8h2.9v9.4H4.8V9.8zm4.8 0h2.8v1.3h.1c.4-.7 1.4-1.6 2.9-1.6 3.1 0 3.7 2 3.7 4.7v5h-2.9v-4.4c0-1 0-2.3-1.4-2.3s-1.6 1.1-1.6 2.2v4.5H9.6V9.8z',Telegram:'M20.4 4.6 3.7 11c-1.1.4-1.1 1 .2 1.4l4.2 1.3 1.6 5.1c.2.6.4.8.9.8.4 0 .6-.2.9-.5l2.3-2.2 4.7 3.5c.9.5 1.5.2 1.7-.8l2.9-13.5c.3-1.2-.4-1.8-1.4-1.5Z',WhatsApp:'M20.5 12A8.5 8.5 0 0 1 7.7 19.4L3 20.8l1.5-4.5A8.5 8.5 0 1 1 20.5 12Zm-4.8 2.3c-.3-.1-1.6-.8-1.9-.9-.3-.1-.5-.1-.7.1l-.5.7c-.2.2-.4.2-.7.1-1.8-.9-3-2.6-3.2-2.9-.2-.3 0-.5.1-.7l.3-.4.2-.4c.1-.2 0-.5 0-.7l-.8-1.8c-.2-.5-.4-.4-.7-.4h-.6c-.2 0-.6.1-.9.4-.3.3-1.1 1.1-1.1 2.7s1.1 3.2 1.3 3.4c.2.2 2.2 3.4 5.3 4.6.7.3 1.3.5 1.8.6.8.2 1.5.2 2 .1.6-.1 1.6-.7 1.8-1.4.2-.7.2-1.3.2-1.4 0-.1-.1-.2-.4-.3Z',link:'M10 13a5 5 0 0 1 0-7l1.5-1.5a5 5 0 0 1 7 7L17 13 M14 11a5 5 0 0 1 0 7L12.5 19.5a5 5 0 0 1-7-7L7 11'};
function iconaRete(n){const s=sv('svg',{viewBox:'0 0 24 24','aria-hidden':'true'});if(n=='altro'){s.setAttribute('class','tratto');s.innerHTML=SIMBOLI.salva}else{s.append(sv('path',{d:RETI[n]}));if(n=='link')s.setAttribute('class','tratto')}return s}
function condividi(testo=document.title){
  const url=document.querySelector('link[rel=canonical]')?.href||location.href.split('#')[0],u=encodeURIComponent(url),t=encodeURIComponent(testo);
  const veste=(e,n,nome)=>{e.title=nome;e.setAttribute('aria-label',nome);e.append(iconaRete(n));e.classList.add('r-'+n.toLowerCase());return e};
  const voci=esito=>{
    const c=veste(el('button'),'link','Copia il link');c.type='button';c.onclick=async()=>{let m='Link copiato';try{await navigator.clipboard.writeText(url)}catch{m='Copia a mano: '+url}esito.textContent=m;clearTimeout(esito._f);esito._f=setTimeout(()=>esito.textContent='',m.length>20?6000:2500)};
    const r=[['X',`https://x.com/intent/post?text=${t}&url=${u}`],['Threads',`https://www.threads.net/intent/post?text=${t}%20${u}`],['Facebook',`https://www.facebook.com/sharer/sharer.php?u=${u}`],['LinkedIn',`https://www.linkedin.com/sharing/share-offsite/?url=${u}`],['Telegram',`https://t.me/share/url?url=${u}&text=${t}`],['WhatsApp',`https://api.whatsapp.com/send?text=${t}%20${u}`]]
      .map(([n,h])=>{const a=veste(el('a'),n,'Condividi su '+n);a.className+=' bot';a.href=h;a.target='_blank';a.rel='noopener noreferrer';return a});
    return [...r,c]};
  if($('cond'))$('cond').replaceChildren(...voci($('conde')));
  let f=$('condf');
  if(!f){
    f=el('aside',null,'condf');f.id='condf';f.setAttribute('aria-label','Condividi la pagina');document.body.append(f);document.body.classList.add('conbarra');
    const g=el('div',null,'condg'),e=el('p',null,'condesito');e.setAttribute('role','status');const l=el('p','Condividi','condl');l.setAttribute('aria-hidden','true');f.append(l,g,e);   // il titolo si vede solo sotto l'indice
    if(navigator.share)f.classList.add('nat');
    // in basso compare dopo la testata e sparisce quando si vede la condivisione in fondo alla pagina
    const testa=document.querySelector('header'),fondo=$('cond'),stato={testa:!!testa,fondo:false,giu:false};
    const aggiorna=()=>{const v=!stato.testa&&!stato.fondo&&!stato.giu;f.classList.toggle('vis',v);document.body.classList.toggle('condsu',v)};
    // y0 e' il punto piu' lontano raggiunto nel verso di adesso: per cambiare verso servono 8 px scendendo e 30 salendo, cosi' un dito che trema non la fa lampeggiare.
    // i limiti tolgono il rimbalzo dell'iPhone in cima e in fondo alla pagina.
    const dove=()=>Math.max(0,Math.min(scrollY,document.documentElement.scrollHeight-innerHeight));let y0=dove();
    addEventListener('scroll',()=>{const y=dove();if(stato.giu?y>y0:y<y0)y0=y;else if(Math.abs(y-y0)>(stato.giu?30:8)){stato.giu=!stato.giu;y0=y;aggiorna()}},{passive:true});
    if('IntersectionObserver' in window){
      if(testa)new IntersectionObserver(([x])=>{stato.testa=x.isIntersecting;aggiorna()}).observe(testa);
      if(fondo)new IntersectionObserver(([x])=>{stato.fondo=x.isIntersecting;aggiorna()}).observe(fondo)}
    else{stato.testa=false;aggiorna()}}
  const g=f.querySelector('.condg'),e=f.querySelector('.condesito'),v=voci(e);
  if(navigator.share){const n=veste(el('button'),'altro','Condividi con…');n.type='button';n.onclick=()=>navigator.share({title:testo,text:testo,url}).catch(()=>{});v.unshift(n)}
  g.replaceChildren(...v)}
const puoCopiare=!!(window.ClipboardItem&&navigator.clipboard?.write&&isSecureContext);
function pulsanteCopia(b,testo,fare){
  if(!puoCopiare)return;let c=b._copia;
  if(!c){c=el('button',testo);c.type='button';c.className=b.className;conIcona(c,'copia');const w=el('span',null,'azioni');b.before(w);w.append(b,c);b._copia=c}
  c.onclick=async()=>{c.disabled=true;let m='Copiata';try{await navigator.clipboard.write([new ClipboardItem({'image/png':fare()})])}catch(e){console.error(e);m='Non riuscita'}
    mostraEsito(c,m);c.disabled=false}}

// ---------- sezioni che si aprono ----------
// sul telefono le sezioni segnate con «piega» partono chiuse: si vede il titolo e un tocco le apre
document.querySelectorAll('section.piega').forEach(s=>{const h=s.querySelector('h2');if(!h)return;const b=el('button',h.textContent,'pieg');b.type='button';h.dataset.menu=h.textContent;const m=v=>{s.classList.toggle('chiusa',!v);b.setAttribute('aria-expanded',v)};b.onclick=()=>{if(matchMedia('(max-width:700px)').matches)m(s.classList.contains('chiusa'))};s.apri=()=>m(true);h.replaceChildren(b);m(false)});
// un collegamento a una sezione chiusa la apre; data-scheda dice anche quale scheda mostrare
document.addEventListener('click',e=>{const a=e.target.closest?.('a[href^="#"]'),h=a?.getAttribute('href');if(a?.dataset.scheda)$(a.dataset.scheda+'-t')?.click();if(h?.length>1)document.getElementById(h.slice(1))?.closest('.chiusa')?.apri?.()});
// ---------- schede ----------
// piu' contenuti nello stesso riquadro, uno alla volta. voci: [[id del pannello, titolo, funzione che lo ridisegna]]: un grafico disegnato mentre e' nascosto non conosce la sua larghezza
function schede(id,voci){
  const b=$(id);voci=voci.filter(([k])=>$(k));if(!b||!voci.length)return;b.setAttribute('role','tablist');b.setAttribute('aria-label',b.closest('section')?.querySelector('h2')?.textContent||'Schede');
  const apri=(i,su)=>{voci.forEach(([k],j)=>{const t=b.children[j];$(k).hidden=j!=i;t.setAttribute('aria-selected',j==i);t.tabIndex=j==i?0:-1});if(su){voci[i][2]?.();b.children[i].focus({preventScroll:true})}};
  b.replaceChildren(...voci.map(([k,n],i)=>{const t=el('button',n),p=$(k);t.type='button';t.id=k+'-t';t.setAttribute('role','tab');t.setAttribute('aria-controls',k);p.setAttribute('role','tabpanel');p.setAttribute('aria-labelledby',t.id);t.onclick=()=>apri(i,true);return t}));
  b.onkeydown=e=>{const i=[...b.children].indexOf(document.activeElement),n=voci.length,k={ArrowRight:(i+1)%n,ArrowLeft:(i+n-1)%n,Home:0,End:n-1}[e.key];if(i>=0&&k!=null){e.preventDefault();apri(k,true)}};apri(0)}
// ---------- menu in alto ----------
// le pagine sono scritte nell'HTML; qui si aggiungono l'elenco delle sezioni (dai titoli della pagina) e il ritorno al punto da cui si era partiti
(()=>{const m=$('menu');if(!m)return;m.classList.add('notte');$('mse').before(ASPETTO.comandi());document.querySelector('.sopra')?.append(ASPETTO.comandi());const b=$('mse'),p=$('mpan'),casa=[...m.querySelectorAll('a')].filter(a=>a.getAttribute('href')=='./');
  const qui=location.pathname.replace(/index\.html$/,'').endsWith('/'),dalla=!qui&&document.referrer&&new URL(document.referrer,location.href).origin==location.origin&&/\/(index\.html)?$/.test(new URL(document.referrer).pathname);
  casa.forEach(a=>a.addEventListener('click',e=>{if(e.ctrlKey||e.metaKey||e.shiftKey)return;if(qui){e.preventDefault();scrollTo({top:0})}else if(dalla&&history.length>1){e.preventDefault();history.back()}}));
  const chiudi=()=>{p.hidden=true;b.setAttribute('aria-expanded','false')};
  // le sezioni della pagina, dai titoli; quella che si sta leggendo e' l'ultima passata sotto il menu
  const sezioni=()=>[...document.querySelectorAll('main h1[data-menu],main h2')].filter(h=>h.offsetParent&&(h.id=='altre-t'||!h.closest('nav,details'))),qui_=S=>{if(innerHeight+scrollY>=document.documentElement.scrollHeight-4)return S.at(-1);let o=S[0];S.forEach(h=>{if((h.closest('.card')&&!h.closest('section:not(.card)')?h.closest('.card'):h).getBoundingClientRect().top<=140)o=h});return o},
    voce=(h,dopo)=>{const a=el('a',h.dataset.menu||h.textContent);a.href='#';a.onclick=e=>{e.preventDefault();dopo?.();h.closest('.chiusa')?.apri?.();(h.closest('section,.card')||h).scrollIntoView();h.tabIndex=-1;h.focus({preventScroll:true})};return a},
    muovi=()=>{const a=el('button','Animazioni','muovi'),v=el('b');a.type='button';const m=()=>{v.textContent=calmo.matches?'spente':'accese';a.setAttribute('aria-pressed',!calmo.matches);a.style.cssText='background:none;color:var(--fg)'};a.append(v);m();a.onclick=()=>{calmo.cambia();m()};return a};
  b.onclick=()=>{if(!p.hidden){chiudi();return}
    const S=sezioni(),ora=qui_(S);p.replaceChildren(...S.map(h=>{const a=voce(h,chiudi);if(h==ora)a.setAttribute('aria-current','true');return a}),ASPETTO.comandi(true),muovi());p.hidden=false;b.setAttribute('aria-expanded','true');window.chiudiIpotesi?.()};
  // sul computer l'indice sta sempre a sinistra, al posto del pulsante «Sezioni» (comune.css, #indice): segue la lettura e si aggiorna quando una parte compare o sparisce
  const ind=el('nav');ind.id='indice';ind.setAttribute('aria-label','Indice della pagina');const li=el('div');ind.append(el('p','In questa pagina'),li,muovi());m.after(ind);document.body.classList.add('conindice');let H=[],giro=0;
  const segna=()=>{const o=qui_(H);[...li.children].forEach((a,i)=>{if(H[i]==o){if(!a.hasAttribute('aria-current')){a.setAttribute('aria-current','true');if(li.scrollHeight>li.clientHeight)li.scrollTop=a.offsetTop-li.clientHeight/2}}else a.removeAttribute('aria-current')})},
    aggiorna=()=>{giro=0;if(!ind.offsetParent&&getComputedStyle(ind).display=='none')return;const N=sezioni();if(N.length!=H.length||N.some((h,i)=>h!=H[i]||li.children[i].textContent!=(h.dataset.menu||h.textContent))){H=N;li.replaceChildren(...H.map(h=>voce(h)));ind.classList.toggle('poche',H.length<2)}segna()},poi=()=>{giro||=requestAnimationFrame(aggiorna)};
  addEventListener('scroll',poi,{passive:true});addEventListener('resize',poi);if('ResizeObserver' in window){new ResizeObserver(poi).observe(document.querySelector('main'));new ResizeObserver(()=>document.body.style.setProperty('--if',ind.getBoundingClientRect()[ind.matches('.poche')?'top':'bottom']+'px')).observe(ind)}poi();
  document.addEventListener('pointerdown',e=>{if(!m.contains(e.target))chiudi()});m.addEventListener('keydown',e=>{if(e.key=='Escape'){chiudi();b.focus()}});window.chiudiSezioni=chiudi;
  const su=()=>m.classList.toggle('su',scrollY>8);addEventListener('scroll',su,{passive:true});su()})();
