// «Come ha votato l'Italia»: politiche 1948-2022. I confini sono uno solo per tutte le elezioni (Comuni del 2022): ogni livello
// colora i Comuni con il colore del loro gruppo e traccia solo i bordi che separano due gruppi diversi.
if('scrollRestoration' in history)history.scrollRestoration='manual';
const S={a:'2022',cam:'camera',liv:'comuni',mod:'vince',lis:0,sel:null,com:null,cf:null,taglio:.5},FONTE='Elaborazione di Daniele Angrisani su dati del Ministero dell’Interno e dell’Istat';
const gruppo=(box,voci,scelto,f)=>box.replaceChildren(...voci.map(([k,t],i)=>{const b=el('button',t);b.type='button';b.setAttribute('aria-pressed',k==scelto);b.onclick=()=>{f(k);box.children[i]?.focus({preventScroll:true})};return b}));
// sul telefono i comandi della mappa sono due elenchi a tendina: con i pulsanti la mappa finiva fuori dal primo schermo
const comando=(box,voci,scelto,f)=>{if(!entro(560)){gruppo(box,voci,scelto,f);return}let s=box.querySelector('select');if(!s){s=el('select');s.setAttribute('aria-labelledby',box.getAttribute('aria-labelledby'));box.replaceChildren(s)}scelta(s,voci,scelto);s.onchange=()=>f(s.value)};
// nomi corti: si usano dove quello intero non entra. scritta sceglie la forma piu' lunga che sta in l pixel, misurata con il carattere vero
const SIGLE={'Democrazia Cristiana':'DC','Fronte Democratico Popolare':'Fronte Pop.','Unità Socialista':'US','Partito Comunista Italiano':'PCI','Partito Socialista Italiano':'PSI','Partito Nazionale Monarchico':'PNM','Movimento Sociale Italiano':'MSI','Partito Socialdemocratico (PSDI)':'PSDI','Partito Liberale Italiano':'PLI','PSI-PSDI Unificati (PSU)':'PSU','MSI-Destra Nazionale':'MSI','Partito Repubblicano Italiano':'PRI','Partito Democratico della Sinistra':'PDS','Rifondazione Comunista':'PRC','Forza Italia':'FI','Alleanza Nazionale':'AN','Partito Popolare Italiano':'PPI','Popolari per Prodi':'Popolari','Rinnovamento Italiano':'RI','Democratici di Sinistra':'DS','La Margherita':'DL','Il Popolo della Libertà':'PdL','Partito Democratico':'PD','Italia dei Valori':'IdV','Movimento 5 Stelle':'M5S','Scelta Civica':'SC','Fratelli d’Italia':'FdI','Azione - Italia Viva':'Az-IV','Blocco Nazionale':'Bl. Naz.','Progressisti':'Progr.','Polo delle Libertà':'Polo Lib.','Patto per l’Italia':'Patto It.','Polo del Buon Governo':'Polo B. G.','Polo per le Libertà':'Polo Lib.','Casa delle Libertà':'CdL','Insieme con l’Unione':'Insieme','Südtiroler Volkspartei':'SVP','Alleanza Verdi e Sinistra':'AVS','Lega Nord':'Lega','Altre liste':'Altre'};
const penna=document.createElement('canvas').getContext('2d'),scritta=(n,p,l,px)=>{penna.font=`600 ${px}px ${getComputedStyle(document.body).fontFamily}`;const q=num(p,0);return[`${n} ${q}`,`${SIGLE[n]||n} ${q}`,q].find(t=>penna.measureText(t).width+2<=l)||''};
// il testo sopra un colore: scuro o bianco, quello che si legge meglio
const lum=h=>rgb(h).map(v=>(v/=255)<=.03928?v/12.92:((v+.055)/1.055)**2.4).reduce((s,v,i)=>s+v*[.2126,.7152,.0722][i],0),sopra=h=>{const l=lum(h);return(l+.05)/(lum('#050c09')+.05)>1.05/(l+.05)?'#050c09':'#fff'};
const punto=(c,t)=>{const s=el('span'),i=el('i',null,'pt');i.style.setProperty('--c',c);s.append(i,t);return s},perc=(a,b)=>b?100*a/b:0;
// i colori della mappa seguono il tema: g dati mancanti, a righe del colore m perche' un grigio da solo somiglierebbe a una classe della scala, c la costa nelle mappe a scala, f fondo con cui si schiariscono (o si scuriscono) i colori delle liste, b confini, r regioni, v velo sulle altre regioni, s Comune scelto, a affluenza
const TINTE={scuro:{g:'#45524b',m:'#8ea398',c:'#7ba892',f:[32,32,34],b:'#0a1812',r:'#eaf5ef',v:'#0a1812b8',s:'#ffffff',a:'#8fe0b8'},chiaro:{g:'#c3cdc8',m:'#6f8078',c:'#6f8a7c',f:[252,253,252],b:'#ffffff',r:'#1c3328',v:'#eaf1eec4',s:'#06130c',a:'#0a6b41'}};
let TI,GRIGIO,FONDO;const tinte=()=>{TI=TINTE[document.documentElement.dataset.tema]||TINTE.scuro;GRIGIO=TI.g;FONDO=TI.f};tinte();
const apostrofi=s=>s.replace(/'/g,'’');let I,G,E,Q,E2=null,Q2=null;                                        // E2 e Q2: la seconda elezione, quando si confrontano due mappe
const archivio={};
const rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)),misto=(h,q)=>{const c=rgb(h);return'#'+c.map((v,i)=>Math.round(FONDO[i]+(v-FONDO[i])*q).toString(16).padStart(2,'0')).join('')};

// ---------- geometria ----------
function geometria(D){
  const A=D.archi.map(a=>{const p=new Float32Array(a.length);let x=0,y=0;for(let i=0;i<a.length;i+=2){x+=a[i];y+=a[i+1];p[i]=x;p[i+1]=y}return p}),n=D.comuni.length,own=D.archi.map(()=>[-1,-1]),box=new Float32Array(n*4);
  D.comuni.forEach((c,i)=>{let a=1e9,b=1e9,e=-1,f=-1;c[3].forEach(r=>r.forEach(k=>{const q=k<0?-k-1:k,o=own[q],p=A[q];if(o[0]<0)o[0]=i;else o[1]=i;for(let j=0;j<p.length;j+=2){a=Math.min(a,p[j]);e=Math.max(e,p[j]);b=Math.min(b,p[j+1]);f=Math.max(f,p[j+1])}}));box.set([a,b,e,f],i*4)});
  return{...D,A,own,box}}
function anello(P,r){let primo=true;r.forEach(k=>{const p=G.A[k<0?-k-1:k],n=p.length;if(k<0)for(let j=n-2;j>=0;j-=2){if(primo){P.moveTo(p[j],p[j+1]);primo=false}else P.lineTo(p[j],p[j+1])}else for(let j=0;j<n;j+=2){if(primo){P.moveTo(p[j],p[j+1]);primo=false}else P.lineTo(p[j],p[j+1])}});P.closePath()}
function dentro(i,x,y){let d=false;G.comuni[i][3].forEach(r=>r.forEach(k=>{const p=G.A[k<0?-k-1:k];for(let j=2;j<p.length;j+=2){const x1=p[j-2],y1=p[j-1],x2=p[j],y2=p[j+1];if((y1>y)!=(y2>y)&&x<(x2-x1)*(y-y1)/(y2-y1)+x1)d=!d}}));return d}
const trova=(x,y)=>{const b=G.box;for(let i=0;i<G.comuni.length;i++){const j=i*4;if(x>=b[j]&&x<=b[j+2]&&y>=b[j+1]&&y<=b[j+3]&&dentro(i,x,y))return i}return -1};

// ---------- gruppi: Comuni, province, regioni, circoscrizioni ----------
function raggruppa(){
  const n=G.comuni.length,riga=new Int32Array(n).fill(-1),padre=new Int32Array(n).fill(-1);E.i.forEach((c,r)=>riga[c]=r);[E.gen,E.ded].forEach(d=>Object.entries(d||{}).forEach(([a,b])=>{if(riga[a]<0)padre[a]=b}));
  const chiave=new Int32Array(n).fill(-1),L=S.liv,val=L=='province'?E.p:L=='circoscrizioni'?E.z:null;
  if(L=='comuni')for(let c=0;c<n;c++)chiave[c]=riga[c]>=0?c:padre[c]>=0&&riga[padre[c]]>=0?padre[c]:-1;
  else if(L=='regioni')for(let c=0;c<n;c++)chiave[c]=G.comuni[c][2];
  else{const voti={};for(let c=0;c<n;c++)if(riga[c]>=0){chiave[c]=val[riga[c]];const v=voti[G.comuni[c][1]]??={};v[chiave[c]]=(v[chiave[c]]||0)+1}
    for(let c=0;c<n;c++)if(chiave[c]<0){const q=padre[c]>=0&&riga[padre[c]]>=0?val[riga[padre[c]]]:Object.entries(voti[G.comuni[c][1]]||{}).sort((a,b)=>b[1]-a[1])[0]?.[0];if(q!=null)chiave[c]=+q}}
  const M=new Map();E.i.forEach((c,r)=>{const k=chiave[c];let g=M.get(k);if(!g)M.set(k,g={e:0,v:0,n:0,l:{}});g.e+=E.e[r];g.v+=E.v[r];g.n++;const f=E.l[r];for(let j=0;j<f.length;j+=2)g.l[f[j]]=(g.l[f[j]]||0)+f[j+1]});
  M.forEach((g,k)=>{g.o=Object.entries(g.l).map(([a,b])=>[+a,b]).sort((a,b)=>b[1]-a[1]);g.t=g.o.reduce((a,b)=>a+b[1],0);
    if(Object.keys(E.coal).length){const c={};g.o.forEach(([l,v])=>{const q=E.liste[l]?.k;c[q||'l'+l]=(c[q||'l'+l]||0)+v});g.c=Object.entries(c).sort((a,b)=>b[1]-a[1])}
    g.nome=L=='comuni'?G.comuni[k][0]:L=='province'?E.pr[k]:L=='regioni'?G.regioni[k].split('/')[0]:E.ci[k]});
  return{chiave,M,riga,padre}}
const lista=l=>E.liste[l]||{n:'Altre liste',c:'#98a59e'},voce=k=>k[0]=='l'&&!isNaN(+k.slice(1))?lista(+k.slice(1)):E.coal[k];
// quota da mostrare nelle mappe di una lista o dell'affluenza, e i limiti della scala
const quota=()=>S.mod=='affluenza'?g=>perc(g.v,g.e):g=>perc(g.l[S.lis]||0,g.t);
function scala(){const v=[...Q.M.values()].filter(g=>g.t).map(quota()).sort((a,b)=>a-b),q=x=>v[Math.floor(x*(v.length-1))]??0,b=S.mod=='affluenza'?Math.floor(q(.03)):0;return[b,Math.max(b+1,Math.ceil(q(.98)))]}
function colora(comune){
  const {M}=Q,C=new Map();let leg=[];
  if(S.mod=='vince'||S.mod=='coal'){const usati=new Map();M.forEach((g,k)=>{const [q,v]=S.mod=='coal'?g.c?.[0]||[]:g.o[0]||[];if(q==null){C.set(k,GRIGIO);return}const o=S.mod=='coal'?voce(q):lista(q),p=perc(v,g.t);usati.set(o.n,[o.c,(usati.get(o.n)?.[1]||0)+1]);C.set(k,misto(o.c,.5+.5*Math.round(4*Math.max(0,Math.min(1,(p-20)/35)))/4))});leg=[...usati].sort((a,b)=>b[1][1]-a[1][1]).slice(0,14).map(([n,[c,k]])=>[c,`${n} (${mil(k)})`])}
  else{const f=quota(),[b,a]=comune||scala(),col=S.mod=='affluenza'?TI.a:S.collista||lista(S.lis).c,N=6;
    const passo=(a-b)/N;M.forEach((g,k)=>{const x=f(g);C.set(k,!g.t?GRIGIO:x==0&&S.mod!='affluenza'?misto(col,.1):misto(col,.28+.72*Math.max(0,Math.min(N-1,Math.floor((x-b)/passo)))/(N-1)))});const d=passo<1?1:0;for(let i=0;i<N;i++)leg.push([misto(col,.28+.72*i/(N-1)),i==N-1?`oltre ${num(b+i*passo,d)}%`:i?`${num(b+i*passo,d)}–${num(b+(i+1)*passo,d)}%`:`meno di ${num(b+passo,d)}%`])}
  // sagome per colore e bordi tra i gruppi
  const F=new Map(),bordi=new Path2D(),reg=new Path2D(),costa=new Path2D(),{chiave}=Q;G.comuni.forEach((c,i)=>{const h=chiave[i]<0?GRIGIO:C.get(chiave[i])||GRIGIO;let p=F.get(h);if(!p)F.set(h,p=new Path2D());c[3].forEach(r=>anello(p,r))});
  const tratto=(P,p)=>{P.moveTo(p[0],p[1]);for(let j=2;j<p.length;j+=2)P.lineTo(p[j],p[j+1])};
  G.own.forEach(([a,b],k)=>{if(b<0){tratto(costa,G.A[k]);return}if(chiave[a]!=chiave[b])tratto(bordi,G.A[k]);if(G.comuni[a][2]!=G.comuni[b][2])tratto(reg,G.A[k])});
  if(Q.manca=[...chiave].some(k=>k<0))leg.push([GRIGIO,'Dati mancanti']);Q.F=F;Q.bordi=bordi;Q.reg=reg;Q.costa=S.mod=='vince'||S.mod=='coal'?null:costa;Q.leg=leg}
const legenda=(q,a)=>{const d=el('div',null,'leg orizz');if(a)d.append(el('b',a));d.append(...q.leg.map(([c,t])=>{const s=el('span',t,c==GRIGIO?'manca':'');s.style.setProperty('--c',c);s.style.setProperty('--r',TI.m);return s}));return d};
// le righe dei dati mancanti: larghe uguali a ogni ingrandimento; z e' la scala con cui si sta disegnando
function righeGrigie(x,z,d){const n=Math.round(6*d),c=el('canvas'),g=c.getContext('2d');c.width=c.height=n;g.fillStyle=GRIGIO;g.fillRect(0,0,n,n);g.strokeStyle=TI.m;g.lineWidth=n/3.4;for(const s of [-n,0,n]){g.beginPath();g.moveTo(s-1,n+1);g.lineTo(s+n+1,-1);g.stroke()}const p=x.createPattern(c,'repeat');p.setTransform(new DOMMatrix().scale(1/z));return p}

// ---------- disegno ----------
const V={k:1,x:0,y:0};let W=0,H=0,dpr=1;
const adatta=()=>{V.volo=0;S.regione=null;V.k=Math.min(W/G.W,H/G.H)*.97;V.x=(W-G.W*V.k)/2;V.y=(H-G.H*V.k)/2;V.min=V.k};
function dipingi(x,k,ox,oy,scala,Q_=Q){
  const Q=Q_;  x.setTransform(k*scala,0,0,k*scala,ox*scala,oy*scala);x.lineJoin='round';Q.F.forEach((p,c)=>{x.fillStyle=c==GRIGIO?righeGrigie(x,k*scala,scala):c;x.fill(p,'evenodd');x.strokeStyle=c==GRIGIO?TI.m:c;x.lineWidth=.7/k;x.stroke(p)});
  const z=k/(V.min||k);if(S.liv!='comuni'||z>2.5){x.strokeStyle=TI.b;x.lineWidth=(S.liv=='comuni'?.6:1.1)/k;x.stroke(Q.bordi)}if(S.liv=='comuni'||S.liv=='province'){x.strokeStyle=S.liv=='comuni'&&TI.f[0]<99?TI.b:TI.r;x.lineWidth=1.3/k;x.stroke(Q.reg)}if(Q.costa){x.strokeStyle=TI.c;x.lineWidth=.9/k;x.stroke(Q.costa)}}
// ridisegnare 7.900 Comuni a ogni movimento e' lento sul telefono: mentre la mappa si sposta si muove una foto dell'ultimo disegno, e quello vero si rifa' appena ci si ferma.
// Dove il disegno e' veloce (FOTO.ms basso), e nel confronto tra due mappe, si ridisegna sempre
const FOTO={c:document.createElement('canvas'),k:0,x:0,y:0,ms:0,buona:false,t:0};
function mossa(){
  if(!FOTO.buona||Q2||FOTO.ms<24){disegna();return}
  if(!attesa)attesa=requestAnimationFrame(()=>{attesa=0;const x=$('tela').getContext('2d'),q=V.k/FOTO.k;x.setTransform(1,0,0,1,0,0);x.clearRect(0,0,W*dpr,H*dpr);x.drawImage(FOTO.c,(V.x-FOTO.x*q)*dpr,(V.y-FOTO.y*q)*dpr,FOTO.c.width*q,FOTO.c.height*q)});
  clearTimeout(FOTO.t);FOTO.t=setTimeout(disegna,110)}
let attesa=0;const disegna=()=>{clearTimeout(FOTO.t);if(attesa)cancelAnimationFrame(attesa);attesa=requestAnimationFrame(()=>{attesa=0;const t0=performance.now(),c=$('tela'),x=c.getContext('2d');x.setTransform(1,0,0,1,0,0);x.clearRect(0,0,c.width,c.height);
  const scelto=(Q,s)=>{if(s==null||!Q.M.has(s))return;const p=new Path2D();G.own.forEach(([a,b],k)=>{const d=Q.chiave[a]==s,e=b>=0&&Q.chiave[b]==s;if(d!=e){const q=G.A[k];p.moveTo(q[0],q[1]);for(let j=2;j<q.length;j+=2)p.lineTo(q[j],q[j+1])}});x.strokeStyle=TI.s;x.lineWidth=2.4/V.k;x.stroke(p)};
  const spegni=()=>{if(S.regione==null||!fitte())return;x.fillStyle=TI.v;x.fill(ombra(S.regione))};
  if(!Q2){dipingi(x,V.k,V.x,V.y,dpr);spegni();scelto(Q,S.sel)}
  else{const m=S.taglio*W;[[Q,0,m,S.sel],[Q2,m,W-m,S.com!=null&&S.sel!=null?Q2.chiave[S.com]:null]].forEach(([q,a,l,s])=>{x.save();x.setTransform(dpr,0,0,dpr,0,0);x.beginPath();x.rect(a,0,l,H);x.clip();dipingi(x,V.k,V.x,V.y,dpr,q);spegni();scelto(q,s);x.restore()})}
  // la copia legge i punti disegnati: cosi' il tempo misurato e' quello vero, anche quando a disegnare e' la scheda grafica
  if(!Q2){const f=FOTO.c;if(f.width!=c.width||f.height!=c.height){f.width=c.width;f.height=c.height}const y=f.getContext('2d');y.clearRect(0,0,f.width,f.height);y.drawImage(c,0,0);Object.assign(FOTO,{k:V.k,x:V.x,y:V.y,buona:true});requestAnimationFrame(()=>FOTO.ms=performance.now()-t0)}
  const n=$('rnome'),u=S.liv=='comuni'?'un Comune':'una provincia';n.hidden=!fitte()||S.regione==null&&(!matchMedia('(pointer:coarse)').matches||V.k>V.min*1.01);if(!n.hidden)n.textContent=S.regione==null?'Tocca una regione per ingrandirla':`${nomeRegione(S.regione)}: tocca ${u}`;
  $('ztutta').hidden=V.k<=V.min*1.01;c.style.touchAction=V.k>V.min*1.01?'none':'pan-y'})};
function misura(){const c=$('tela');W=$('box').clientWidth;H=Math.round(Math.min(W*1.28,Math.max(460,Math.min(820,innerHeight*.86))));dpr=Math.min(2,devicePixelRatio||1);c.width=W*dpr;c.height=H*dpr;c.style.height=H+'px';adatta();disegna()}
const zoom=(f,x=W/2,y=H/2)=>{V.volo=0;const k=Math.max(V.min,Math.min(V.min*40,V.k*f));V.x=x-(x-V.x)*k/V.k;V.y=y-(y-V.y)*k/V.k;V.k=k;if(k==V.min)adatta();mossa()};
// sul telefono i Comuni sono troppo piccoli da toccare: il primo tocco ingrandisce la regione, il secondo sceglie il Comune (o la provincia)
const fitte=()=>S.liv=='comuni'||S.liv=='province',tutta=()=>{const k=Math.min(W/G.W,H/G.H)*.97;return{k,x:(W-G.W*k)/2,y:(H-G.H*k)/2}};
function vista(r){const b=[1e9,1e9,-1,-1];G.comuni.forEach((c,i)=>{if(c[2]!=r)return;for(let j=0;j<2;j++){b[j]=Math.min(b[j],G.box[i*4+j]);b[j+2]=Math.max(b[j+2],G.box[i*4+j+2])}});const k=Math.min(V.min*14,.92*Math.min(W/(b[2]-b[0]),H/(b[3]-b[1])));return{k,x:W/2-(b[0]+b[2])/2*k,y:H/2-(b[1]+b[3])/2*k}}
// da ingrandire se la regione e' ancora piccola, o se se ne tocca un'altra dopo averne aperta una; chi ha ingrandito da solo con due dita sceglie subito
const daAprire=r=>V.k<.8*vista(r).k||(S.regione!=null&&S.regione!=r&&V.k<=V.aperta*1.3);
function vola(a,fine){
  const da={k:V.k,x:V.x,y:V.y},io=V.volo=Math.random(),t0=performance.now(),ms=calmo.matches?0:380,cx=W/2,cy=H/2,centro=v=>[(cx-v.x)/v.k,(cy-v.y)/v.k],[ax,ay]=centro(da),[bx,by]=centro(a);
  const passo=()=>{if(V.volo!=io)return;const t=ms?Math.min(1,(performance.now()-t0)/ms):1,q=t*t*(3-2*t),k=da.k*(a.k/da.k)**q,z=a.k==da.k?q:(1/da.k-1/k)/(1/da.k-1/a.k);V.k=k;V.x=cx-(ax+(bx-ax)*z)*k;V.y=cy-(ay+(by-ay)*z)*k;if(t<1){mossa();requestAnimationFrame(passo)}else{Object.assign(V,a,{volo:0});fine?.();disegna()}};passo()}
function apriRegione(r){const a=vista(r);S.regione=r;V.aperta=a.k;S.sel=null;schedaRegione(r);vola(a)}
// le altre regioni restano visibili ma spente
const OMBRE=new Map();function ombra(r){if(!OMBRE.has(r)){const p=new Path2D();G.comuni.forEach(c=>{if(c[2]!=r)c[3].forEach(q=>anello(p,q))});OMBRE.set(r,p)}return OMBRE.get(r)}
function verso(i){V.volo=0;S.regione=null;const b=G.box.subarray(i*4,i*4+4),k=Math.max(V.min,Math.min(V.min*14,.3*Math.min(W/(b[2]-b[0]),H/(b[3]-b[1]))));V.k=k;V.x=W/2-(b[0]+b[2])/2*k;V.y=H/2-(b[1]+b[3])/2*k;disegna()}
function righe(g,n=5){return g.o.slice(0,n).map(([l,v])=>`${lista(l).n}: ${num(perc(v,g.t))}%`)}
function interazione(){
  const c=$('tela'),box=$('box'),D=new Map();let mosso=0,dist=0,giu=0,ultimo=null;const xy=e=>{const r=c.getBoundingClientRect();return[e.clientX-r.left,e.clientY-r.top]},sotto=e=>{const[x,y]=xy(e);return trova((x-V.x)/V.k,(y-V.y)/V.k)};
  c.addEventListener('pointerdown',e=>{V.volo=0;D.set(e.pointerId,xy(e));mosso=0;giu=e.timeStamp;if(D.size==2){const[a,b]=[...D.values()];dist=Math.hypot(a[0]-b[0],a[1]-b[1])}});
  c.addEventListener('pointermove',e=>{const p=xy(e);if(D.has(e.pointerId)){const o=D.get(e.pointerId);D.set(e.pointerId,p);mosso+=Math.abs(p[0]-o[0])+Math.abs(p[1]-o[1]);
      if(D.size==2){const[a,b]=[...D.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]);if(dist)zoom(d/dist,(a[0]+b[0])/2,(a[1]+b[1])/2);dist=d}else if(mosso>4&&V.k>V.min*1.01){if(!c.hasPointerCapture(e.pointerId))c.setPointerCapture(e.pointerId);box.classList.add('presa');V.x+=p[0]-o[0];V.y+=p[1]-o[1];mossa()}via(box);return}
    if(e.pointerType=='touch')return;const i=sotto(e),due=Q2&&xy(e)[0]>S.taglio*W,g=i<0?null:due?Q2.M.get(Q2.chiave[i]):Q.M.get(Q.chiave[i]);if(!g){if(i>=0)fumetto(box,e,[G.comuni[i][0],'Dati mancanti'],null);else via(box);return}fumetto(box,e,[g.nome+(Q2?`, ${due?S.cf:S.a}`:''),...(due?conE(()=>righe(g,4)):righe(g,4)),`Affluenza: ${num(perc(g.v,g.e))}%`],null)});
  const su=e=>{if(D.has(e.pointerId)&&e.type=='pointerup'&&mosso<8&&D.size==1){const i=sotto(e);if(i>=0&&e.pointerType=='touch'&&fitte()&&daAprire(G.comuni[i][2]))apriRegione(G.comuni[i][2]);else if(i>=0){S.com=i;S.sel=Q.chiave[i];scheda(i);disegna()}}D.delete(e.pointerId);dist=0;box.classList.remove('presa')};['pointerup','pointercancel'].forEach(t=>c.addEventListener(t,su));c.addEventListener('pointerleave',()=>via(box));
  // dopo un tocco il browser manda anche un clic, e mentre la regione si apre sotto il dito compare «Tutta l'Italia»: il clic la richiudeva subito. Annullando il touchend il clic non parte.
  // Con il clic spariscono anche il dblclick, quindi il doppio tocco si riconosce qui (se la regione si sta ancora aprendo la si lascia finire), e l'uscita dal campo di ricerca, che chiude la tastiera
  c.addEventListener('touchend',e=>{if(e.cancelable)e.preventDefault();const o=e.changedTouches[0];if(!e.cancelable||e.touches.length||mosso>=8){ultimo=null;return}document.activeElement?.blur();
    if(ultimo&&giu-ultimo.t<300&&Math.hypot(o.clientX-ultimo.x,o.clientY-ultimo.y)<40){ultimo=null;if(!V.volo){const[x,y]=xy(o);zoom(2,x,y)}}else ultimo={t:e.timeStamp,x:o.clientX,y:o.clientY}},{passive:false});
  // la rotella da sola fa scorrere la pagina; con Ctrl (o ⌘) ingrandisce la mappa. Il gesto a due dita del portatile arriva gia' con ctrlKey
  c.addEventListener('wheel',e=>{if(!e.ctrlKey&&!e.metaKey){const r=$('rot');r.textContent=`Per ingrandire tieni premuto ${/Mac/.test(navigator.platform)?'⌘':'Ctrl'} e gira la rotella`;r.classList.add('vis');clearTimeout(r._t);r._t=setTimeout(()=>r.classList.remove('vis'),1200);return}e.preventDefault();$('rot').classList.remove('vis');const[x,y]=xy(e);zoom(Math.exp(-e.deltaY*.0018),x,y)},{passive:false});c.addEventListener('dblclick',e=>{const[x,y]=xy(e);zoom(2,x,y)});
  $('zpiu').onclick=()=>zoom(1.8);$('zmeno').onclick=()=>zoom(1/1.8);$('ztutta').onclick=()=>{if(S.regione!=null){S.regione=null;if(S.sel==null)$('det').replaceChildren()}vola(tutta(),adatta)};
  cercaComune($('cerca'),$('rcom'),i=>{if(S.liv!='comuni'){S.liv='comuni';mappa()}S.com=i;S.sel=Q.chiave[i];verso(i);scheda(i)});cercaComune($('cerca2'),$('rcom2'),i=>storiaComune(i));
  document.addEventListener('pointerdown',e=>{if(!e.target.closest('.cerca'))document.querySelectorAll('.rcom').forEach(r=>r.replaceChildren())})}
const semplice=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();let NOMIC;
function cercaComune(q,r,scegli){
  q.oninput=()=>{NOMIC??=G.comuni.map(c=>semplice(c[0]));const t=semplice(q.value);if(t.length<2){r.replaceChildren();return}const a=[],b=[];NOMIC.forEach((n,i)=>{if(n.startsWith(t))a.push(i);else if(n.includes(' '+t))b.push(i)});a.sort((x,y)=>NOMIC[x].length-NOMIC[y].length);
    r.replaceChildren(...[...a,...b].slice(0,8).map(i=>{const x=el('button',`${G.comuni[i][0]} (${G.province[G.comuni[i][1]]})`);x.type='button';x.onclick=()=>{q.value=G.comuni[i][0];r.replaceChildren();scegli(i)};return x}))};
  q.addEventListener('keydown',e=>{if(e.key=='Enter'&&r.children.length){e.preventDefault();r.children[0].click()}})}
function barrette(g,n=99,min=0,coal=true){
  const b=el('div',null,'br');g.o.filter(([l,v])=>perc(v,g.t)>=min||l>=E.liste.length).sort((a,b)=>(a[0]>=E.liste.length)-(b[0]>=E.liste.length)).slice(0,n).forEach(([l,v])=>{const o=lista(l),t=el('div',null,'t'),i=el('i'),s=el('span'),z=el('b',num(perc(v,g.t))+'%');i.style.width=perc(v,g.o[0][1])+'%';i.style.setProperty('--c',o.c);t.append(i);const q=el('span',o.n);if(l<E.liste.length){s.className='cl';s.append(logo(o.n,o.c,+E.data.slice(0,4)))}s.append(q);if(coal&&o.k)q.append(' ',el('small',E.coal[o.k].n));z.append(' ',el('small',mil(v)));b.append(s,t,z)});return b}
// dal 1948 al 2013 si vota quasi sempre di domenica e lunedi'; in un giorno solo nel 1996, nel 2001 e dal 2018
const dueGiorni=d=>!['1996','2001','2018','2022'].includes(d.slice(0,4)),giorni=d=>dueGiorni(d)?lungo(d).replace(/^(\d+)\S*/,(_,g)=>`${g} e ${+g+1}`):lungo(d);
const nomeRegione=r=>G.regioni[r].split('/')[0];
// il risultato della regione aperta, sommando i suoi Comuni
function sommaRegione(r){const g={e:0,v:0,n:0,l:{}};E.i.forEach((c,j)=>{if(G.comuni[c][2]!=r)return;g.e+=E.e[j];g.v+=E.v[j];g.n++;const f=E.l[j];for(let q=0;q<f.length;q+=2)g.l[f[q]]=(g.l[f[q]]||0)+f[q+1]});g.o=Object.entries(g.l).map(([a,b])=>[+a,b]).sort((a,b)=>b[1]-a[1]);g.t=g.o.reduce((a,b)=>a+b[1],0);return g}
function schedaRegione(r){
  const uno=(a,n)=>{const g=sommaRegione(r),x=el('div');x.append(el('h3',nomeRegione(r)+(a?`, ${a}`:'')));if(!g.t)x.append(el('p','Mancano i dati.','m'));else x.append(el('p',`${a?'':`${mil(g.e)} elettori, ${mil(g.v)} votanti: a`}${a?'A':''}ffluenza ${num(perc(g.v,g.e))}%${a?'':`. Tocca ${S.liv=='comuni'?'un Comune':'una provincia'} sulla mappa per vederne il risultato.`}`,'m'),barrette(g,n,0,!a));return x};
  if(!Q2){$('det').replaceChildren(...uno('',6).childNodes);return}const c=el('div',null,'doppia');c.append(uno(S.a,5),conE(()=>uno(S.cf,5)));$('det').replaceChildren(c)}
function scheda(i){
  if(Q2){const d=$('det'),c=el('div',null,'doppia');[[S.a,Q,f=>f()],[S.cf,Q2,conE]].forEach(([a,q,f])=>{const g=q.M.get(q.chiave[i]),x=el('div');x.append(el('h3',`${g?g.nome:G.comuni[i][0]}, ${a}`));if(g)f(()=>x.append(el('p',`Affluenza ${num(perc(g.v,g.e))}%`,'m'),barrette(g,6,0,false)));else x.append(el('p','Mancano i dati.','m'));c.append(x)});d.replaceChildren(c,...versoStoria(i));return}
  const k=Q.chiave[i],g=Q.M.get(k),d=$('det');if(!g){d.replaceChildren(el('h3',G.comuni[i][0]),el('p',S.a<1954&&G.province[G.comuni[i][1]]=='Trieste'?'Nel 1948 e nel 1953 Trieste e i Comuni vicini facevano parte del Territorio libero di Trieste e non votarono per il Parlamento italiano.':E.manca.includes(i)?'L’archivio del Ministero non ha i dati di questo Comune per questa elezione.':'Non era un Comune a parte, e non sappiamo con sicurezza con quale votassero i suoi abitanti.','m'));return}
  const note=[];if(S.liv=='comuni'){note.push(`Provincia dell’epoca: ${E.pr[E.p[Q.riga[k]]]}.`);if(E.n[Q.riga[k]]>1)note.push(`Somma dei risultati di ${E.n[Q.riga[k]]} Comuni o parti di città dell’epoca.`);if(i!=k)note.push(`${G.comuni[i][0]} non era un Comune a parte, o l’archivio non lo riporta: ${E.gen[i]!=null?'secondo gli elenchi dell’Istat':'secondo una nostra deduzione dal numero degli elettori'}, votava con ${G.comuni[k][0]}, di cui si mostra il risultato.`)}else note.push(`Dati di ${quanti(mil(g.n),'Comune','Comuni')} di oggi.`);if(!g.t)note.push('Nessun voto valido.');
  d.replaceChildren(el('h3',S.liv=='comuni'&&i!=k?`${G.comuni[i][0]} (con ${g.nome})`:g.nome),el('p',`${mil(g.e)} elettori, ${mil(g.v)} votanti: affluenza ${num(perc(g.v,g.e))}%. ${note.join(' ')}`,'m'),barrette(g,10),...versoStoria(i))}

const versoStoria=i=>{if(S.liv!='comuni')return[];const b=el('button',`${G.comuni[i][0]}: tutte le elezioni dal 1948 ↓`,'vst');b.type='button';b.onclick=()=>storiaComune(i,true);return[b]};
// esegue f guardando la seconda elezione al posto della prima
function conE(f){const a=E,b=Q,l=S.lis;E=E2;Q=Q2;S.lis=E2.liste.findIndex(x=>x.n==S.nomelista);if(S.lis<0)S.lis=999;try{return f()}finally{E=a;Q=b;S.lis=l}}

// ---------- il tuo Comune ----------
const PROV={};let COM=null;
const chiaveComune=i=>`#comune~${semplice(G.comuni[i][0]).replace(/ /g,'-')}~${semplice(G.province[G.comuni[i][1]]).replace(/ /g,'-')}`;
// il disegno delle barre, largo W: lo usano la pagina e l'immagine da salvare, che sul telefono e' piu' larga dello schermo
function barreComune(i,W,g){
  const D=PROV[G.comuni[i][1]],R=D.comuni[i],anni=I.filter(x=>x.cam=='camera'),nome=G.comuni[i][0],st=W<560,L=st?38:52,A=st?44:74,P=st?30:32,H=anni.length*P+26,s=sv('svg',{viewBox:`0 0 ${W} ${H}`,role:'img','aria-label':`Il voto a ${nome} in ${anni.length} elezioni della Camera. I valori sono nella tabella.`}),dis=sv('g',{});
  s.append(sv('text',{x:W,y:14,'text-anchor':'end'},st?'Affl.':'Affluenza'),dis);const con=new Map(),primi={},righeT=[],viste=new Map();
  anni.forEach((x,j)=>{const a=x.data.slice(0,4),y=22+j*P,r=R[j];s.append(sv('text',{x:0,y:y+P/2+4,class:'n'},a));
    if(!r||r.length<4){const f=r?num(perc(r[1],r[0])):'';s.append(sv('text',{x:L,y:y+P/2+4},r?'Nessun voto valido':'Dati mancanti'));if(r)s.append(sv('text',{x:W,y:y+P/2+4,'text-anchor':'end',class:'n'},f+(st?'':'%')));righeT.push([a,r?f+'%':'–','–','–']);return}
    if(r[2]>=0)con.set(r[2],[...(con.get(r[2])||[]),a]);const w=W-L-A,aff=num(perc(r[1],r[0]));let X=L;const li=[];for(let k=3;k<r.length;k+=2)li.push([...D.liste[r[k]],r[k+1]/10]);li.forEach(([n,c,q])=>viste.set(n,[c,(viste.get(n)?.[1]||0)+q]));if(li[0])primi[li[0][0]]=(primi[li[0][0]]||0)+1;righeT.push([a,aff+'%',...[0,1].map(k=>li[k]?`${li[k][0]} ${num(li[k][2])}%`:'–')]);
    [...li,['Altre liste','var(--gri)',Math.max(0,100-li.reduce((u,v)=>u+v[2],0))]].forEach(([n,c,q])=>{const l=q/100*w;if(l<=0)return;dis.append(sv('rect',{x:X.toFixed(1),y:y+2,width:Math.max(0,l-1.5).toFixed(1),height:P-6,rx:2,fill:c}));const t=scritta(n,q,l-9,14);if(t)dis.append(sv('text',{x:(X+5).toFixed(1),y:y+P/2+4,class:n=='Altre liste'?'n':'sc',style:n=='Altre liste'?'':'fill:'+sopra(c)},t));X+=l});
    s.append(sv('text',{x:W,y:y+P/2+4,'text-anchor':'end',class:'n'},aff+(st?'':'%')));const z=sv('rect',{x:0,y,width:W,height:P,fill:'transparent'});z.style.cursor='pointer';tocca(z,e=>fumetto(g,e,[`${nome}, ${a}`,...li.map(([n,,q])=>`${n}: ${num(q)}%`),`Affluenza: ${aff}%`],null),()=>via(g));z.addEventListener('click',e=>{if(e.detail&&matchMedia('(pointer:coarse)').matches)return;S.com=i;S.liv='comuni';S.a=a;S.cf=null;carica().then(()=>{S.sel=Q.chiave[i];verso(i);scheda(i);$('mappa').scrollIntoView()})});s.append(z)});
  g.append(s);return{dis,con,primi,righeT,viste}}
async function storiaComune(i,scorri){
  const p=G.comuni[i][1],box=$('bcom');COM=i;try{if(!PROV[p]){const r=await fetch(`dati/storia/comuni/${p}.json`);if(!r.ok)throw new Error(p);PROV[p]=await r.json()}}catch(e){console.error(e);$('guco').textContent=`I dati di ${G.comuni[i][0]} non si sono caricati: controlla la connessione e riprova.`;$('guco').hidden=false;$('comune').scrollIntoView();return}
  if(COM!=i)return;$('guco').hidden=true;$('cerca2').value=G.comuni[i][0];$('ccom').hidden=false;const g=el('div',null,'g'),{dis,con,primi,righeT,viste}=barreComune(i,larga(box),g),nome=G.comuni[i][0],l=el('div',null,'leg orizz'),d=el('details');
  l.append(...[...viste].sort((a,b)=>b[1][1]-a[1][1]).slice(0,12).map(([n,[c]])=>{const x=el('span',n);x.style.setProperty('--c',c);return x}));d.append(el('summary','Mostra i dati in tabella'));tabella(d,['Anno','Affluenza','Prima lista','Seconda lista'],righeT.reverse(),'tcom');box._svelato=false;ridisegna(box,g,l,d);svela(box,dis);
  const v=Object.entries(primi).sort((a,b)=>b[1]-a[1]);$('tcom').textContent=nome;$('scom').textContent=`Provincia: ${G.province[p]}. ${v.length?`Più spesso al primo posto: ${v.slice(0,3).map(([n,k])=>`${n} (${quanti(k,'volta','volte')})`).join(', ')}.`:''} ${[...con].map(([c,a])=>`${a.length>1?`Dal ${a[0]} al ${a.at(-1)}`:`Nel ${a[0]}`} non era un Comune a parte, o l’archivio non lo riporta: si mostra il risultato di ${G.comuni[c][0]}.`).join(' ')}`;
  if(scorri)$('comune').scrollIntoView();if(scorri!==null)history.replaceState(null,'',chiaveComune(i))}
function comuneDalLink(){let h='';try{h=decodeURIComponent(location.hash)}catch{}return /^#comune~/.test(h)?G.comuni.findIndex((_,i)=>chiaveComune(i)==h):-1}

// ---------- dal 1948 al 2022 ----------
let gioco=0;const aspetta=ms=>new Promise(r=>setTimeout(r,ms));
const prendi=async k=>archivio[k]??=await fetch(`dati/storia/${k}.json`).then(r=>{if(!r.ok)throw new Error(k+' '+r.status);return r.json()}).then(j=>({...j,pr:j.pr.map(apostrofi)}));
function ferma(){if(!gioco)return;gioco=0;history.replaceState(null,'',`#${S.cam}-${S.a}`);$('gioca').textContent='▶ Dal 1948 al 2022';$('gioca').setAttribute('aria-pressed','false')}
async function gioca(){
  if(gioco){ferma();return}const io=gioco=Date.now(),A=I.filter(x=>x.cam=='camera').map(x=>x.data.slice(0,4));let j=A.indexOf(S.a);if(j==A.length-1)j=-1;S.cf=null;S.sel=null;$('gioca').textContent='❚❚ Ferma';$('gioca').setAttribute('aria-pressed','true');adatta();
  try{for(j++;j<A.length;j++){const via_=performance.now(),k=`${S.cam}-${A[j]}`;if(A[j+1])prendi(`${S.cam}-${A[j+1]}`).catch(()=>{});await prendi(k);if(gioco!=io)return;const v=$('velo'),c=$('tela');v.width=c.width;v.height=c.height;v.getContext('2d').drawImage(c,0,0);v.style.opacity=1;S.a=A[j];await carica();await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));if(!calmo.matches)v.animate([{opacity:1},{opacity:0}],{duration:650,easing:'ease-in-out'});v.style.opacity=0;await aspetta(Math.max(700,1900-(performance.now()-via_)));if(gioco!=io)return}}catch(e){console.error(e);$('nota').textContent='La mappa successiva non si è caricata. Riprova.'}finally{$('velo').style.opacity=0}ferma()}

// ---------- due elezioni a confronto ----------
function cursore(){const t=$('taglio');t.hidden=!Q2;$('annoA').textContent=S.a;$('annoB').hidden=!Q2;$('annoB').textContent=S.cf||'';if(!Q2)return;t.style.left=100*S.taglio+'%';t.setAttribute('aria-valuenow',Math.round(100*S.taglio));t.setAttribute('aria-valuetext',`${S.a} a sinistra, ${S.cf} a destra`)}
function trascina(){const t=$('taglio'),m=x=>{S.taglio=Math.max(.04,Math.min(.96,x));cursore();disegna()};let su=false;
  t.addEventListener('pointerdown',e=>{su=true;t.setPointerCapture(e.pointerId);e.preventDefault();t.focus({preventScroll:true})});t.addEventListener('pointermove',e=>{if(su){const r=$('box').getBoundingClientRect();m((e.clientX-r.left)/r.width)}});['pointerup','pointercancel'].forEach(k=>t.addEventListener(k,()=>su=false));
  t.addEventListener('keydown',e=>{const d={ArrowLeft:-.03,ArrowRight:.03,Home:-1,End:1}[e.key];if(d){e.preventDefault();m(S.taglio+d)}})}

// ---------- le mappe piccole in cima ----------
// una per elezione, allineate ai pulsanti degli anni, che fanno da didascalia: la lista piu' votata in ogni provincia di allora. I dati li prepara scripts/miniature.py;
// se non arrivano la fila non c'e' e il resto della pagina funziona lo stesso
let MINI=null;
function preparaMini(m){
  const A=m.archi.map(a=>{const p=[];let x=0,y=0;for(let i=0;i<a.length;i+=2)p.push([x+=a[i],y+=a[i+1]]);return p});
  MINI={...m,P:m.forme.map(f=>{const P=new Path2D();f.forEach(r=>{r.flatMap(k=>k<0?[...A[-k-1]].reverse():A[k]).forEach(([x,y],i)=>i?P.lineTo(x,y):P.moveTo(x,y));P.closePath()});return P})};
  const box=$('mini');box.append(...m.anni.filter(x=>x.cam=='camera').map(x=>{const b=el('button');b.type='button';b.dataset.a=x.a;b.append(el('canvas'),el('span',x.a));b.onclick=()=>{ferma();if(S.a==x.a)return;S.a=x.a;carica()};return b}));
  // per la tastiera la fila e' un comando solo: ci si entra una volta e si cambia anno con le frecce
  box.addEventListener('keydown',e=>{const d={ArrowLeft:-1,ArrowRight:1}[e.key],b=d&&box.children[[...box.children].indexOf(document.activeElement)+d];if(b){e.preventDefault();b.focus();b.click()}});
  // la legenda ha due versioni, Camera e Senato, una sopra l'altra: cosi' l'altezza non cambia e i pulsanti non si spostano sotto il dito
  $('legm').append(...['camera','senato'].map((c,i)=>{const d=el('div',null,'leg orizz');d.dataset.cam=c;d.append(...m.voci.filter((_,k)=>m.anni.some(x=>x.cam==c&&x.v.includes(k))).map(v=>{const [n,b]=v[1+i].split('|'),s=el('span');s.append(el('span',n,'lun'),el('span',b||n,'cor'));s.title=n;s.style.setProperty('--c',v[0]);return s}));return d}));
  $('fila').hidden=false;disponi();
  // sul computer la barra degli anni ripeterebbe gli anni scritti sotto le mappe: finche' si vedono le mappe mostra la legenda, poi gli anni
  if('IntersectionObserver' in window)new IntersectionObserver(([x])=>$('scelta').classList.toggle('conmini',x.isIntersecting),{rootMargin:'-60px 0px 0px 0px',threshold:.2}).observe(box)}
function mini(){
  if(!MINI)return;const box=$('mini');for(const d of $('legm').children){const no=d.dataset.cam!=S.cam;d.classList.toggle('via',no);d.setAttribute('aria-hidden',no)}
  const l=box.children[0].firstChild.clientWidth,nuovo=box.dataset.k!=`${S.cam} ${l}`;box.dataset.k=`${S.cam} ${l}`;
  for(const b of box.children){const a=b.dataset.a,x=MINI.anni.find(y=>y.cam==S.cam&&y.a==a);b.setAttribute('aria-pressed',a==S.a);b.classList.toggle('cf',a==S.cf);b.tabIndex=a==S.a?0:-1;if(!nuovo)continue;
    const c=b.firstChild,d=Math.max(2,Math.min(3,devicePixelRatio||1)),k=l*d/(MINI.W+30),g=c.getContext('2d');c.width=l*d;c.height=Math.round((MINI.H+30)*k);g.setTransform(k,0,0,k,15*k,15*k);g.lineJoin='round';g.lineWidth=1/k;
    MINI.P.forEach((p,i)=>{g.fillStyle=g.strokeStyle=x.v[i]=='-'?GRIGIO:MINI.voci[x.v[i]][0];g.fill(p,'evenodd');g.stroke(p)});
    const t=`${S.cam=='camera'?'Camera':'Senato'} ${a}: `+x.n.map(([n,q],i)=>`${n} ${i?'':'prima '}in ${i?q:quanti(q,'provincia','province')}`).join(', ');b.title=t;b.setAttribute('aria-label',t)}}

// ---------- pagina ----------
const anno=()=>I.find(x=>x.cam==S.cam&&x.data.slice(0,4)==S.a);
// sul telefono la mappa viene prima dei numeri riassuntivi, e le scelte che servono di rado stanno in un riquadro chiuso
const modo=()=>entro(560)?0:entro(999.98)?1:2;
function disponi(){
  const st=entro(560),o=$('opz');o.hidden=!st;if(modo()==2)$('scelta').prepend($('legm'));else $('mini').before($('legm'));
  if(st){$('box').append($('gioca'));o.append($('ccer'),$('lcf'),$('azm'))}
  else{$('azm').prepend($('gioca'));$('mappa').querySelector('.testa').append($('azm'));$('llis').after($('lcf'));if(modo()==2)$('mlat').prepend($('ccer'));else $('box').append($('ccer'))}}   // sul computer la ricerca sta accanto alla mappa; se manca lo spazio, nel suo angolo vuoto
function mappa(){
  if(S.cam=='senato'&&S.liv=='circoscrizioni')S.liv='regioni';const co=Object.keys(E.coal).length&&(!E2||Object.keys(E2.coal).length);if(S.mod=='coal'&&!co)S.mod='vince';if(S.lis>=E.liste.length)S.lis=0;
  comando($('liv'),[['comuni','Comuni'],['province','Province'],['regioni','Regioni'],...(S.cam=='camera'?[['circoscrizioni','Circoscrizioni']]:[])],S.liv,k=>{S.liv=k;S.sel=null;mappa()});
  comando($('mod'),[['vince','Lista più votata'],...(co?[['coal','Coalizione più votata']]:[]),['lista','Una lista'],['affluenza','Affluenza']],S.mod,k=>{S.mod=k;mappa()});
  $('llis').hidden=S.mod!='lista';scelta($('lis'),E.liste.map((l,i)=>[i,`${l.n} (${num(perc(E.tot[i],E.tot.reduce((a,b)=>a+b)))}%)`]),S.lis);$('lis').onchange=e=>{S.lis=+e.target.value;mappa()};
  S.nomelista=E.liste[S.lis]?.n;Q=raggruppa();
  if(E2){Q2=conE(()=>raggruppa());let k=null;if(S.mod=='lista'||S.mod=='affluenza'){const a=scala(),b=conE(()=>scala());k=[Math.min(a[0],b[0]),Math.max(a[1],b[1])]}colora(k);S.collista=lista(S.lis).c;conE(()=>colora(k));S.collista=null}else{Q2=null;colora()}
  // nel confronto i colori sono il doppio: sul computer vanno sotto la mappa, non accanto
  if(Q2&&modo()==2)$('box').after($('leg'),$('smap'),$('nota'));else $('det').before($('leg'),$('smap'),$('nota'));
  $('leg').replaceChildren(...(Q2&&(S.mod=='vince'||S.mod=='coal')?[legenda(Q,S.a),legenda(Q2,S.cf)]:[legenda(Q)]));cursore();
  scelta($('cfs'),[['','Nessuna'],...I.filter(x=>x.cam=='camera'&&x.data.slice(0,4)!=S.a).map(x=>[x.data.slice(0,4),x.data.slice(0,4)])],S.cf||'');$('cfs').onchange=()=>{ferma();S.cf=$('cfs').value||null;S.sel=null;$('det').replaceChildren();carica()};const T={comuni:'nei Comuni',province:'nelle province',regioni:'nelle regioni',circoscrizioni:'nelle circoscrizioni'}[S.liv],c=S.cam=='camera'?'Camera':'Senato';
  Q.titolo=`${c} ${S.a}${Q2?` e ${S.cf}`:''}: ${S.mod=='vince'?'la lista più votata':S.mod=='coal'?'la coalizione più votata':S.mod=='affluenza'?'l’affluenza':lista(S.lis).n} ${T}`;$('tmap').textContent=Q.titolo;
  $('smap').textContent=S.mod=='vince'||S.mod=='coal'?`Il colore è più intenso dove la ${S.mod=='coal'?'coalizione':'lista'} più votata ha una percentuale più alta. Tra parentesi, in ${{comuni:'quanti Comuni',province:'quante province',regioni:'quante regioni',circoscrizioni:'quante circoscrizioni'}[S.liv]} è prima.`:'Il colore è più intenso dove la percentuale è più alta.';
  const x=anno(),p=[];const nomi=E.manca.map(i=>G.comuni[i][0]),ig=x.vuoti-x.assenti;if(x.assenti)p.push(nomi.length==x.assenti&&nomi.length<4?`${nomi.length>1?`${nomi.slice(0,-1).join(', ')} e ${nomi.at(-1)} sono`:`${nomi[0]} è`} senza dati nell’archivio`:`${mil(x.assenti)} Comuni sono senza dati nell’archivio`);if(ig)p.push(ig==1?'1 Comune, che allora non esisteva, resta a righe grigie: non sappiamo con quale votasse':`${mil(ig)} Comuni, che allora non esistevano, restano a righe grigie: non sappiamo con quali votassero`);if(x.dedotti)p.push(x.dedotti==1?'1 Comune nato dopo il voto ha il risultato di quello da cui si è staccato':`${mil(x.dedotti)} Comuni nati dopo il voto hanno il risultato di quelli da cui si sono staccati`);if(S.mod=='coal'&&S.a=='1994')p.push('nel 1994 il centrodestra era diviso in due alleanze, Polo delle Libertà al Nord e Polo del Buon Governo altrove: qui le liste sono sommate');$('nota').textContent=p.length?(t=>t[0].toUpperCase()+t.slice(1))(p.join('; '))+'.':'';if(S.sel==null){if(S.regione!=null&&fitte())schedaRegione(S.regione);else $('det').replaceChildren()}disegna()}
function nazionale(){
  const t=E.tot.reduce((a,b)=>a+b),x=anno(),g={o:E.tot.map((v,i)=>[i,v]),t},reg=E.liste.map((l,i)=>[l,E.tot[i]]).sort((a,b)=>b[1]-a[1]);
  $('kpi').replaceChildren(...[['Prima lista',reg[0][0].n,num(perc(reg[0][1],t))+'% dei voti'],['Seconda lista',reg[1][0].n,num(perc(reg[1][1],t))+'% dei voti'],['Affluenza',num(perc(E.vo,E.el))+'%',`${mil(E.vo)} votanti`],[dueGiorni(E.data)?'Giorni del voto':'Giorno del voto',giorni(E.data).replace(/ \d{4}$/,''),`${S.cam=='camera'?'Camera dei deputati':'Senato della Repubblica'}, ${S.a}`]].map(([a,b,c])=>{const d=el('div');d.append(el('span',a),el('b',b),el('span',c));return d}));
  const alt=g.o.filter(([i,v])=>i<E.liste.length&&perc(v,t)<1),som=alt.reduce((a,b)=>a+b[1],0)+E.tot[E.liste.length];g.o=[...g.o.filter(([i,v])=>i<E.liste.length&&perc(v,t)>=1).sort((a,b)=>b[1]-a[1]),[E.liste.length,som]];
  $('snaz').textContent=`${S.cam=='camera'?'Camera':'Senato'}, ${giorni(E.data)}: le liste con almeno l’1% dei voti validi${S.a>=2006?', senza il voto all’estero':''}.`;$('bnaz').replaceChildren(barrette(g))}
function tempo(){
  const b=el('div',null,'st'),st=entro(560),px=st?12:13,largo=larga($('btempo'))-58;I.filter(x=>x.cam=='camera').forEach(x=>{const a=x.data.slice(0,4),q=el('button',a),r=el('div');q.type='button';q.onclick=()=>vai(a);let s=0;x.liste.filter(l=>perc(l.v,x.voti)>=4).forEach(l=>{const p=perc(l.v,x.voti),v=scritta(l.n,p,p/100*(largo-14)-(st?8:12),px),i=el('i',v);s+=p;i.dataset.n=l.n;i.style.cssText=`--c:${l.c};color:${sopra(l.c)};flex:${p} 0 0;${v?'':'padding:0'}`;r.append(i)});tocca(r,e=>fumetto(b,e,[`Camera ${a}`,...x.liste.filter(l=>perc(l.v,x.voti)>=2).sort((u,v)=>v.v-u.v).slice(0,9).map(l=>`${l.n}: ${num(perc(l.v,x.voti))}%`),`Affluenza: ${num(perc(x.vo,x.el))}%`],null),()=>via(b));const va=scritta('Altre liste',100-s,(100-s)/100*(largo-14)-(st?8:12),px),i=el('i',va);i.style.cssText=`--c:var(--gri);color:var(--fg);flex:${100-s} 0 0;${va?'':'padding:0'}`;r.append(i);r.tabIndex=0;r.setAttribute('role','button');r.setAttribute('aria-expanded',false);r.setAttribute('aria-label',`Camera ${a}: apri l’elenco delle liste`);const apri=n=>{via(b);apriAnno(x,r,n)};r.onclick=e=>apri(e.target.closest('i')?.dataset.n??'');r.onkeydown=e=>{if(e.key=='Enter'||e.key==' '){e.preventDefault();apri(null)}};b.append(q,r)});$('btempo').replaceChildren(b);
  const t=$('btutte');t.replaceChildren();const C=I.filter(x=>x.cam=='camera').reverse(),f=(x,i)=>{const l=[...x.liste].sort((a,b)=>b.v-a.v)[i];const n=el('span',l.n,'lun'),s=el('span',SIGLE[l.n]||l.n,'cor'),r=punto(l.c,n);r.append(s,' ',el('span',num(perc(l.v,x.voti))+'%','pq'));r.title=l.n;return r};
  tabella(t,['Anno','Affluenza','Camera, prima lista','Camera, seconda lista','Senato, prima lista'],C.map(x=>[x.data.slice(0,4),num(perc(x.vo,x.el))+'%',f(x,0),f(x,1),f(I.find(y=>y.cam=='senato'&&y.data==x.data),0)]),'t1');[['Affluenza','Affl.'],['Camera, prima lista','Camera, prima'],['Camera, seconda lista','Camera, seconda'],['Senato, prima lista','Senato, prima']].forEach(([a,c],i)=>t.querySelectorAll('th')[i+1].replaceChildren(el('span',a,'lun'),el('span',c,'cor')));t.querySelectorAll('tbody tr').forEach((r,i)=>{r.dataset.a=C[i].data.slice(0,4);r.onclick=()=>vai(r.dataset.a)})}
// un anno del grafico aperto: tutte le sue liste con simbolo e voti, ognuna porta alla sua mappa. n: la lista toccata ('' = le altre, sotto il 4%; null = nessuna)
function apriAnno(x,r,n){
  const b=r.parentNode,c=b.querySelector('.stx'),stesso=c?.dataset.a==x.data&&(c.dataset.n==(n??'')||n==null);c?.remove();b.querySelectorAll('[aria-expanded]').forEach(d=>d.setAttribute('aria-expanded',false));if(stesso)return;
  const a=x.data.slice(0,4),d=el('div',null,'stx'),t=el('div',null,'testa'),m=el('button',`Mappa del ${a}`),g=el('div',null,'stl'),L=[...x.liste].sort((u,v)=>v.v-u.v),resto=100-L.reduce((s,l)=>s+perc(l.v,x.voti),0);d.dataset.a=x.data;d.dataset.n=n??'';r.setAttribute('aria-expanded',true);
  m.type='button';m.onclick=()=>{S.cam='camera';S.cf=null;S.mod='vince';vai(a)};t.append(el('h3',`Camera, ${giorni(x.data)}`),m);
  g.append(...L.map(l=>{const p=perc(l.v,x.voti),k=el('button');k.type='button';k.style.setProperty('--c',l.c);k.append(logo(l.n,l.c,+a),el('span',l.n),el('b',num(p)+'%'));k.title=`${l.n}: mostra la mappa`;if(n===l.n||(n===''&&p<4))k.className='scelta1';k.onclick=()=>mappaLista(a,l.n);return k}));
  d.append(t,el('p',`Affluenza ${num(perc(x.vo,x.el))}%. Tocca una lista per vedere sulla mappa dove era più votata.`,'m'),g);if(resto>=.05)d.append(el('p',`Liste più piccole, tutte insieme: ${num(resto)}%.`,'m'));r.after(d);d.scrollIntoView({block:'nearest'})}
function mappaLista(a,n){ferma();S.cam='camera';S.cf=null;S.a=a;carica().then(ok=>{if(ok===false)return;S.mod='lista';S.lis=Math.max(0,E.liste.findIndex(l=>l.n==n));mappa();$('mappa').scrollIntoView()})}
const vai=a=>{ferma();S.a=a;carica().then(ok=>{if(ok!==false)$('mappa').scrollIntoView()})};
// se un'elezione non si carica (rete assente) si torna a quella che si vede gia', e lo si dice accanto agli anni
let VISTA=null;
// sotto i 1000 px l'anno si sceglie da una tendina con le frecce: la fila degli anni non entra e niente deve scorrere di lato
function passo(){const A=I.filter(x=>x.cam=='camera').map(x=>x.data.slice(0,4)),i=A.indexOf(S.a),vai=a=>{ferma();S.a=a;carica()};scelta($('asel'),A.map(a=>[a,a]),S.a);$('asel').onchange=()=>vai($('asel').value);
  [['aprima',-1],['adopo',1]].forEach(([n,d])=>{const b=$(n);b.setAttribute('aria-disabled',!A[i+d]);b.onclick=()=>{if(A[i+d])vai(A[i+d])}})}
async function carica(){
  const k=`${S.cam}-${S.a}`;gruppo($('anni'),I.filter(x=>x.cam=='camera').map(x=>x.data.slice(0,4)).map(a=>[a,a]),S.a,a=>{S.a=a;carica()});passo();gruppo($('cam'),[['camera','Camera'],['senato','Senato']],S.cam,c=>{S.cam=c;carica()});
  if(!archivio[k]){$('stato').textContent='Caricamento dei dati…';$('stato').hidden=false}
  if(S.cf==S.a)S.cf=null;const c2=S.cf&&`${S.cam}-${S.cf}`;let due=null;
  try{await prendi(k);if(c2)due=await prendi(c2)}catch(e){if(!VISTA)throw e;console.error(e);if(k!=`${S.cam}-${S.a}`)return false;const no=archivio[k]?S.cf:S.a;[S.cam,S.a,S.cf]=VISTA;await carica();$('guai').textContent=`I dati del ${no} non si sono caricati: controlla la connessione e riprova.`;$('guai').hidden=false;return false}
  if(k!=`${S.cam}-${S.a}`||(S.cf&&`${S.cam}-${S.cf}`)!=(c2||null))return;const prima=E;E2=due;E=archivio[k];VISTA=[S.cam,S.a,S.cf];$('guai').hidden=true;if(prima!=E)S.lis=0;if(S.liv!='comuni')S.sel=null;$('stato').hidden=true;$('tutto').hidden=false;mini();if(!W)misura0();nazionale();mappa();if(S.sel!=null&&S.liv=='comuni')scheda(S.sel);if(!gioco)history.replaceState(null,'',`#${k}${S.cf?'-'+S.cf:''}`)}
function misura0(){Q=raggruppa();colora();misura()}
async function figura(){
  await document.fonts?.ready;const w=1200,c=el('canvas'),x=c.getContext('2d'),st=getComputedStyle(document.documentElement),v=k=>st.getPropertyValue(k).trim();
  // prima la legenda: le sue righe decidono quanto e' alta l'immagine, altrimenti finiva addosso alla fonte
  x.font=`400 22px ${v('--sans')}`;let X=50,Y=1450;const voci=(Q2?[...new Map([...Q.leg,...Q2.leg].map(([c,t])=>[c+t.replace(/ \([\d.]+\)$/,''),[c,t.replace(/ \([\d.]+\)$/,'')]])).values()]:Q.leg).slice(0,14).map(([q,t])=>{const l=x.measureText(t).width+50;if(X+l>w-40){X=50;Y+=34}const r=[q,t,X,Y];X+=l;return r}),h=Math.max(1600,Y+90);c.width=w;c.height=h;x.fillStyle=v('--bg');x.fillRect(0,0,w,h);['#009246','#fff','#ce2b37'].forEach((q,i)=>{x.fillStyle=q;x.fillRect(i*w/3,0,w/3+1,10)});
  x.fillStyle=v('--fg');let d=46;do{x.font=`600 ${d}px ${v('--serif')}`;d-=2}while(x.measureText(Q.titolo).width>w-100&&d>24);x.fillText(Q.titolo,50,80);
  const k=Math.min((w-60)/G.W,1270/G.H),m=V.min;V.min=k;const ox=(w-G.W*k)/2;if(!Q2)dipingi(x,k,ox,110,1);else{const z=(S.taglio*W-V.x)/V.k*k+ox,q=Math.max(ox+60,Math.min(w-ox-60,z));[[Q,0,q],[Q2,q,w-q]].forEach(([y,a,l])=>{x.save();x.setTransform(1,0,0,1,0,0);x.beginPath();x.rect(a,100,l,1320);x.clip();dipingi(x,k,ox,110,1,y);x.restore()});x.setTransform(1,0,0,1,0,0);x.fillStyle=v('--fg');x.fillRect(q-1.5,110,3,1300);x.font=`600 44px ${v('--serif')}`;x.fillText(S.a,50,1400);x.fillText(S.cf,w-140,1400)}V.min=m;x.setTransform(1,0,0,1,0,0);x.font=`400 22px ${v('--sans')}`;voci.forEach(([q,t,X,Y])=>{x.fillStyle=q==GRIGIO?righeGrigie(x,1,1.4):q;x.fillRect(X,Y-17,20,20);x.strokeStyle=v('--line2');x.lineWidth=1;x.strokeRect(X,Y-17,20,20);x.fillStyle=v('--fg');x.fillText(t,X+28,Y)});x.fillStyle=v('--mut');x.font=`400 19px ${v('--sans')}`;x.fillText(FONTE,50,h-24);return new Promise(ok=>c.toBlob(ok,'image/png'))}
(async()=>{
  const piccole=fetch('dati/storia/miniature.json').then(r=>r.ok?r.json():null).catch(()=>null),[i,g]=await Promise.all(['indice','confini'].map(n=>fetch(`dati/storia/${n}.json`).then(r=>{if(!r.ok)throw new Error(n);return r.json()})));I=i;g.comuni.forEach(c=>c[0]=apostrofi(c[0]));['province','regioni'].forEach(k=>g[k]=g[k].map(apostrofi));G=geometria(g);const m=location.hash.match(/^#(camera|senato)-(\d{4})(?:-(\d{4}))?$/),cl=comuneDalLink(),c_=a=>a&&I.some(x=>x.data.startsWith(a));if(m&&c_(m[2])){S.cam=m[1];S.a=m[2];if(c_(m[3]))S.cf=m[3]}
  await caricaLoghi;crediti($('loghi'),x=>x.dal&&x.dal<=2022);disponi();{const m=await piccole;if(m)preparaMini(m)}await carica();tempo();schede('skn',[['naz-qui','Questa elezione'],['naz-tempo','Dal 1948 al 2022',tempo],['naz-tutte','Elenco delle elezioni']]);interazione();trascina();$('gioca').onclick=gioca;document.addEventListener('pointerdown',e=>{if(gioco&&e.target.closest('#scelta,#mini,.modi,.cerca,#lcf,#btempo,#btutte'))ferma()},true);if(cl>=0)storiaComune(cl,true);const b=$('imap');conIcona(b,'scarica');b.onclick=async()=>{b.disabled=true;try{await consegna(await figura(),`mappa-${S.cam}-${S.a}-${S.liv}`,Q.titolo)}catch(e){console.error(e);mostraEsito(b,'Non riuscito')}b.disabled=false};pulsanteCopia(b,'Copia immagine',figura);
  document.addEventListener('tema',()=>{tinte();$('mini').dataset.k='';mini();FOTO.buona=false;mappa();tempo();if(COM!=null)storiaComune(COM,null)});
  let w=innerWidth,MODO=modo();addEventListener('resize',()=>{if(innerWidth!=w){const era=MODO;w=innerWidth;clearTimeout(misura.t);misura.t=setTimeout(()=>{MODO=modo();if(era!=MODO){disponi();mappa()}mini();misura();tempo();if(COM!=null)storiaComune(COM,null)},150)}});{const b=$('icom');conIcona(b,'scarica');const f=()=>[`${G.comuni[COM][0]}: il voto dal 1948`,`Camera dei deputati, liste sopra il 3%. ${$('scom').textContent}`,[['',(()=>{const g=$('fuori');g.replaceChildren();barreComune(COM,900,g);return g.querySelector('svg')})()]],FONTE];b.onclick=async()=>{b.disabled=true;try{await salvaImmagine('comune-'+semplice(G.comuni[COM][0]).replace(/ /g,'-'),...f())}catch(e){console.error(e);mostraEsito(b,'Non riuscito')}b.disabled=false};pulsanteCopia(b,'Copia immagine',()=>immagine(...f()));$('lcom').onclick=async()=>{const u=location.href.split('#')[0]+chiaveComune(COM);let m='Link copiato';if(matchMedia('(pointer:coarse)').matches&&navigator.share){try{await navigator.share({title:G.comuni[COM][0]+': il voto dal 1948',url:u});return}catch(e){if(e.name=='AbortError')return}}try{await navigator.clipboard.writeText(u)}catch{m='Copia a mano: '+u}$('ecom').textContent=m}}condividi('Come ha votato l’Italia dal 1948')})().catch(e=>{console.error(e);$('stato').hidden=false;$('tutto').classList.add('guasto');$('stato').textContent='I dati non si sono caricati. Prova a ricaricare la pagina.'});
