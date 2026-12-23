// «Come ha votato l'Italia»: politiche 1948-2022. I confini sono uno solo per tutte le elezioni (comuni del 2022): ogni livello
// colora i comuni con il colore del loro gruppo e traccia solo i bordi che separano due gruppi diversi.
if('scrollRestoration' in history)history.scrollRestoration='manual';
const S={a:'2022',cam:'camera',liv:'comuni',mod:'vince',lis:0,sel:null},FONTE='Elaborazione di Daniele Angrisani su dati del Ministero dell’Interno e dell’Istat';
const gruppo=(box,voci,scelto,f)=>box.replaceChildren(...voci.map(([k,t],i)=>{const b=el('button',t);b.type='button';b.setAttribute('aria-pressed',k==scelto);b.onclick=()=>{f(k);box.children[i]?.focus({preventScroll:true})};return b}));
const punto=(c,t)=>{const s=el('span'),i=el('i',null,'pt');i.style.setProperty('--c',c);s.append(i,t);return s},perc=(a,b)=>b?100*a/b:0,GRIGIO='#45524b',FONDO=[32,32,34];
let I,G,E,Q;const archivio={};
const rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)),misto=(h,q)=>{const c=rgb(h);return'#'+c.map((v,i)=>Math.round(FONDO[i]+(v-FONDO[i])*q).toString(16).padStart(2,'0')).join('')};

// ---------- geometria ----------
function geometria(D){
  const A=D.archi.map(a=>{const p=new Float32Array(a.length);let x=0,y=0;for(let i=0;i<a.length;i+=2){x+=a[i];y+=a[i+1];p[i]=x;p[i+1]=y}return p}),n=D.comuni.length,own=D.archi.map(()=>[-1,-1]),box=new Float32Array(n*4);
  D.comuni.forEach((c,i)=>{let a=1e9,b=1e9,e=-1,f=-1;c[3].forEach(r=>r.forEach(k=>{const q=k<0?-k-1:k,o=own[q],p=A[q];if(o[0]<0)o[0]=i;else o[1]=i;for(let j=0;j<p.length;j+=2){a=Math.min(a,p[j]);e=Math.max(e,p[j]);b=Math.min(b,p[j+1]);f=Math.max(f,p[j+1])}}));box.set([a,b,e,f],i*4)});
  return{...D,A,own,box}}
function anello(P,r){let primo=true;r.forEach(k=>{const p=G.A[k<0?-k-1:k],n=p.length;if(k<0)for(let j=n-2;j>=0;j-=2){if(primo){P.moveTo(p[j],p[j+1]);primo=false}else P.lineTo(p[j],p[j+1])}else for(let j=0;j<n;j+=2){if(primo){P.moveTo(p[j],p[j+1]);primo=false}else P.lineTo(p[j],p[j+1])}});P.closePath()}
function dentro(i,x,y){let d=false;G.comuni[i][3].forEach(r=>r.forEach(k=>{const p=G.A[k<0?-k-1:k];for(let j=2;j<p.length;j+=2){const x1=p[j-2],y1=p[j-1],x2=p[j],y2=p[j+1];if((y1>y)!=(y2>y)&&x<(x2-x1)*(y-y1)/(y2-y1)+x1)d=!d}}));return d}
const trova=(x,y)=>{const b=G.box;for(let i=0;i<G.comuni.length;i++){const j=i*4;if(x>=b[j]&&x<=b[j+2]&&y>=b[j+1]&&y<=b[j+3]&&dentro(i,x,y))return i}return -1};

// ---------- gruppi: comuni, province, regioni, circoscrizioni ----------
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
function colora(){
  const {M}=Q,C=new Map();let leg=[];
  if(S.mod=='vince'||S.mod=='coal'){const usati=new Map();M.forEach((g,k)=>{const [q,v]=S.mod=='coal'?g.c?.[0]||[]:g.o[0]||[];if(q==null){C.set(k,GRIGIO);return}const o=S.mod=='coal'?voce(q):lista(q),p=perc(v,g.t);usati.set(o.n,[o.c,(usati.get(o.n)?.[1]||0)+1]);C.set(k,misto(o.c,.5+.5*Math.round(4*Math.max(0,Math.min(1,(p-20)/35)))/4))});leg=[...usati].sort((a,b)=>b[1][1]-a[1][1]).slice(0,14).map(([n,[c,k]])=>[c,`${n} (${mil(k)})`])}
  else{const f=S.mod=='affluenza'?g=>perc(g.v,g.e):g=>perc(g.l[S.lis]||0,g.t),v=[...M.values()].filter(g=>g.t).map(f).sort((a,b)=>a-b),q=x=>v[Math.floor(x*(v.length-1))]??0,b=S.mod=='affluenza'?Math.floor(q(.03)):0,a=Math.max(b+1,Math.ceil(q(.98))),col=S.mod=='affluenza'?'#7fc4ff':lista(S.lis).c,N=6;
    const passo=(a-b)/N;M.forEach((g,k)=>{const x=f(g);C.set(k,!g.t?GRIGIO:x==0&&S.mod!='affluenza'?misto(col,.03):misto(col,.12+.88*Math.max(0,Math.min(N-1,Math.floor((x-b)/passo)))/(N-1)))});const d=passo<1?1:0;for(let i=0;i<N;i++)leg.push([misto(col,.12+.88*i/(N-1)),i==N-1?`oltre ${num(b+i*passo,d)}%`:i?`${num(b+i*passo,d)}–${num(b+(i+1)*passo,d)}%`:`meno di ${num(b+passo,d)}%`])}
  // sagome per colore e bordi tra i gruppi
  const F=new Map(),bordi=new Path2D(),reg=new Path2D(),{chiave}=Q;G.comuni.forEach((c,i)=>{const h=chiave[i]<0?GRIGIO:C.get(chiave[i])||GRIGIO;let p=F.get(h);if(!p)F.set(h,p=new Path2D());c[3].forEach(r=>anello(p,r))});
  const tratto=(P,p)=>{P.moveTo(p[0],p[1]);for(let j=2;j<p.length;j+=2)P.lineTo(p[j],p[j+1])};
  G.own.forEach(([a,b],k)=>{if(b<0)return;if(chiave[a]!=chiave[b])tratto(bordi,G.A[k]);if(G.comuni[a][2]!=G.comuni[b][2])tratto(reg,G.A[k])});
  if(Q.manca=[...chiave].some(k=>k<0))leg.push([GRIGIO,'Dati mancanti']);Q.F=F;Q.bordi=bordi;Q.reg=reg;Q.leg=leg;$('leg').replaceChildren(...leg.map(([c,t])=>{const s=el('span',t);s.style.setProperty('--c',c);return s}))}

// ---------- disegno ----------
const V={k:1,x:0,y:0};let W=0,H=0,dpr=1;
const adatta=()=>{V.k=Math.min(W/G.W,H/G.H)*.97;V.x=(W-G.W*V.k)/2;V.y=(H-G.H*V.k)/2;V.min=V.k};
function dipingi(x,k,ox,oy,scala){
  x.setTransform(k*scala,0,0,k*scala,ox*scala,oy*scala);x.lineJoin='round';Q.F.forEach((p,c)=>{x.fillStyle=c;x.fill(p,'evenodd');x.strokeStyle=c;x.lineWidth=.7/k;x.stroke(p)});
  const z=k/(V.min||k);if(S.liv!='comuni'||z>2.5){x.strokeStyle='#0a1812';x.lineWidth=(S.liv=='comuni'?.6:1.1)/k;x.stroke(Q.bordi)}if(S.liv=='comuni'||S.liv=='province'){x.strokeStyle=S.liv=='comuni'?'#0a1812':'#eaf5ef';x.lineWidth=1.3/k;x.stroke(Q.reg)}}
let attesa=0;const disegna=()=>{if(attesa)return;attesa=requestAnimationFrame(()=>{attesa=0;const c=$('tela'),x=c.getContext('2d');x.setTransform(1,0,0,1,0,0);x.clearRect(0,0,c.width,c.height);dipingi(x,V.k,V.x,V.y,dpr);
  if(S.sel!=null&&Q.M.has(S.sel)){const p=new Path2D();G.own.forEach(([a,b],k)=>{const d=Q.chiave[a]==S.sel,e=b>=0&&Q.chiave[b]==S.sel;if(d!=e){const q=G.A[k];p.moveTo(q[0],q[1]);for(let j=2;j<q.length;j+=2)p.lineTo(q[j],q[j+1])}});x.strokeStyle='#fff';x.lineWidth=2.4/V.k;x.stroke(p)}
  $('ztutta').hidden=V.k<=V.min*1.01;c.style.touchAction=V.k>V.min*1.01?'none':'pan-y'})};
function misura(){const c=$('tela');W=$('box').clientWidth;H=Math.round(Math.min(W*1.28,Math.max(460,Math.min(820,innerHeight*.86))));dpr=Math.min(2,devicePixelRatio||1);c.width=W*dpr;c.height=H*dpr;c.style.height=H+'px';adatta();disegna()}
const zoom=(f,x=W/2,y=H/2)=>{const k=Math.max(V.min,Math.min(V.min*40,V.k*f));V.x=x-(x-V.x)*k/V.k;V.y=y-(y-V.y)*k/V.k;V.k=k;if(k==V.min)adatta();disegna()};
function verso(i){const b=G.box.subarray(i*4,i*4+4),k=Math.max(V.min,Math.min(V.min*14,.3*Math.min(W/(b[2]-b[0]),H/(b[3]-b[1]))));V.k=k;V.x=W/2-(b[0]+b[2])/2*k;V.y=H/2-(b[1]+b[3])/2*k;disegna()}
function righe(g,n=5){return g.o.slice(0,n).map(([l,v])=>`${lista(l).n}: ${num(perc(v,g.t))}%`)}
function interazione(){
  const c=$('tela'),box=$('box'),D=new Map();let mosso=0,dist=0;const xy=e=>{const r=c.getBoundingClientRect();return[e.clientX-r.left,e.clientY-r.top]},sotto=e=>{const[x,y]=xy(e);return trova((x-V.x)/V.k,(y-V.y)/V.k)};
  c.addEventListener('pointerdown',e=>{D.set(e.pointerId,xy(e));mosso=0;if(D.size==2){const[a,b]=[...D.values()];dist=Math.hypot(a[0]-b[0],a[1]-b[1])}});
  c.addEventListener('pointermove',e=>{const p=xy(e);if(D.has(e.pointerId)){const o=D.get(e.pointerId);D.set(e.pointerId,p);mosso+=Math.abs(p[0]-o[0])+Math.abs(p[1]-o[1]);
      if(D.size==2){const[a,b]=[...D.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]);if(dist)zoom(d/dist,(a[0]+b[0])/2,(a[1]+b[1])/2);dist=d}else if(mosso>4&&V.k>V.min*1.01){if(!c.hasPointerCapture(e.pointerId))c.setPointerCapture(e.pointerId);box.classList.add('presa');V.x+=p[0]-o[0];V.y+=p[1]-o[1];disegna()}via(box);return}
    if(e.pointerType=='touch')return;const i=sotto(e),g=i<0?null:Q.M.get(Q.chiave[i]);if(!g){if(i>=0)fumetto(box,e,[G.comuni[i][0],'Dati mancanti'],null);else via(box);return}fumetto(box,e,[g.nome,...righe(g,4),`Affluenza: ${num(perc(g.v,g.e))}%`],null)});
  const su=e=>{if(D.has(e.pointerId)&&e.type=='pointerup'&&mosso<8&&D.size==1){const i=sotto(e);if(i>=0){S.sel=Q.chiave[i];scheda(i);disegna()}}D.delete(e.pointerId);dist=0;box.classList.remove('presa')};['pointerup','pointercancel'].forEach(t=>c.addEventListener(t,su));c.addEventListener('pointerleave',()=>via(box));
  c.addEventListener('wheel',e=>{if(!e.ctrlKey&&V.k<=V.min*1.01&&e.deltaY>0)return;e.preventDefault();const[x,y]=xy(e);zoom(Math.exp(-e.deltaY*.0018),x,y)},{passive:false});c.addEventListener('dblclick',e=>{const[x,y]=xy(e);zoom(2,x,y)});
  $('zpiu').onclick=()=>zoom(1.8);$('zmeno').onclick=()=>zoom(1/1.8);$('ztutta').onclick=()=>{adatta();disegna()};
  const q=$('cerca'),r=$('rcom'),nm=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim(),nomi=G.comuni.map(c=>nm(c[0]));
  q.oninput=()=>{const t=nm(q.value);if(t.length<2){r.replaceChildren();return}const a=[],b=[];nomi.forEach((n,i)=>{if(n.startsWith(t))a.push(i);else if(n.includes(' '+t))b.push(i)});a.sort((x,y)=>nomi[x].length-nomi[y].length);r.replaceChildren(...[...a,...b].slice(0,8).map(i=>{const x=el('button',`${G.comuni[i][0]} (${G.province[G.comuni[i][1]]})`);x.type='button';x.onclick=()=>{q.value=G.comuni[i][0];r.replaceChildren();if(S.liv!='comuni'){S.liv='comuni';mappa()}S.sel=Q.chiave[i];verso(i);scheda(i)};return x}))};
  document.addEventListener('pointerdown',e=>{if(!e.target.closest('.cerca'))r.replaceChildren()})}
function barrette(g,n=99,min=0,coal=true){
  const b=el('div',null,'br');g.o.filter(([l,v])=>perc(v,g.t)>=min||l>=E.liste.length).sort((a,b)=>(a[0]>=E.liste.length)-(b[0]>=E.liste.length)).slice(0,n).forEach(([l,v])=>{const o=lista(l),t=el('div',null,'t'),i=el('i'),s=el('span'),z=el('b',num(perc(v,g.t))+'%');i.style.width=perc(v,g.o[0][1])+'%';i.style.setProperty('--c',o.c);t.append(i);const q=el('span',o.n);if(l<E.liste.length){s.className='cl';s.append(logo(o.n,o.c,+E.data.slice(0,4)))}s.append(q);if(coal&&o.k)q.append(el('small',E.coal[o.k].n));z.append(el('small',mil(v)));b.append(s,t,z)});return b}
function scheda(i){
  const k=Q.chiave[i],g=Q.M.get(k),d=$('det');if(!g){d.replaceChildren(el('h3',G.comuni[i][0]),el('p',S.a<1954&&G.province[G.comuni[i][1]]=='Trieste'?'Nel 1948 e nel 1953 Trieste e i comuni vicini facevano parte del Territorio libero e non votarono per il Parlamento italiano.':E.manca.includes(i)?'L’archivio del Ministero non ha i dati di questo comune per questa elezione.':'Non era ancora un comune, e non sappiamo con sicurezza con quale votassero i suoi abitanti.','m'));return}
  const note=[];if(S.liv=='comuni'){note.push(`Provincia dell’epoca: ${E.pr[E.p[Q.riga[k]]]}.`);if(E.n[Q.riga[k]]>1)note.push(`Somma dei risultati di ${E.n[Q.riga[k]]} comuni o parti di città dell’epoca.`);if(i!=k)note.push(`${G.comuni[i][0]} non era ancora un comune, o l’archivio non lo riporta a parte: ${E.gen[i]!=null?'secondo gli elenchi dell’Istat':'secondo una nostra deduzione dal numero degli elettori'} votava con ${G.comuni[k][0]}, di cui si mostra il risultato.`)}else note.push(`${mil(g.n)} comuni di oggi.`);
  d.replaceChildren(el('h3',S.liv=='comuni'&&i!=k?`${G.comuni[i][0]} (con ${g.nome})`:g.nome),el('p',`${mil(g.e)} elettori, ${mil(g.v)} votanti: affluenza ${num(perc(g.v,g.e))}%. ${note.join(' ')}`,'m'),barrette(g,10))}

// ---------- pagina ----------
const anno=()=>I.find(x=>x.cam==S.cam&&x.data.slice(0,4)==S.a);
function mappa(){
  if(S.cam=='senato'&&S.liv=='circoscrizioni')S.liv='regioni';const co=Object.keys(E.coal).length;if(S.mod=='coal'&&!co)S.mod='vince';if(S.lis>=E.liste.length)S.lis=0;
  gruppo($('liv'),[['comuni','Comuni'],['province','Province'],['regioni','Regioni'],...(S.cam=='camera'?[['circoscrizioni','Circoscrizioni']]:[])],S.liv,k=>{S.liv=k;S.sel=null;mappa()});
  gruppo($('mod'),[['vince','Lista più votata'],...(co?[['coal','Coalizione più votata']]:[]),['lista','Una lista'],['affluenza','Affluenza']],S.mod,k=>{S.mod=k;mappa()});
  $('llis').hidden=S.mod!='lista';scelta($('lis'),E.liste.map((l,i)=>[i,`${l.n} (${num(perc(E.tot[i],E.tot.reduce((a,b)=>a+b)))}%)`]),S.lis);$('lis').onchange=e=>{S.lis=+e.target.value;mappa()};
  Q=raggruppa();colora();const T={comuni:'nei comuni',province:'nelle province',regioni:'nelle regioni',circoscrizioni:'nelle circoscrizioni'}[S.liv],c=S.cam=='camera'?'Camera':'Senato';
  Q.titolo=`${c} ${S.a}: ${S.mod=='vince'?'la lista più votata':S.mod=='coal'?'la coalizione più votata':S.mod=='affluenza'?'l’affluenza':lista(S.lis).n} ${T}`;$('tmap').textContent=Q.titolo;
  $('smap').textContent=S.mod=='vince'||S.mod=='coal'?`Il colore è più intenso dove il primo classificato ha una quota più alta. Tra parentesi, in quanti ${S.liv=='comuni'?'comuni':'territori'} è primo.`:'Il colore è più intenso dove la percentuale è più alta.';
  const x=anno(),p=[];if(x.assenti)p.push(`${mil(x.assenti)} comuni sono senza dati nell’archivio`);if(x.dedotti)p.push(`${mil(x.dedotti)} comuni nati dopo il voto hanno il risultato di quello da cui si sono staccati`);if(S.mod=='coal'&&S.a=='1994')p.push('nel 1994 il centrodestra era diviso in due alleanze, Polo delle Libertà al Nord e Polo del Buon Governo altrove: qui le liste sono sommate');$('nota').textContent=p.length?(t=>t[0].toUpperCase()+t.slice(1))(p.join('; '))+'.':'';if(S.sel==null)$('det').replaceChildren();disegna()}
function nazionale(){
  const t=E.tot.reduce((a,b)=>a+b),x=anno(),g={o:E.tot.map((v,i)=>[i,v]),t},reg=E.liste.map((l,i)=>[l,E.tot[i]]).sort((a,b)=>b[1]-a[1]);
  $('kpi').replaceChildren(...[['Prima lista',reg[0][0].n,num(perc(reg[0][1],t))+'% dei voti'],['Seconda lista',reg[1][0].n,num(perc(reg[1][1],t))+'% dei voti'],['Affluenza',num(perc(E.vo,E.el))+'%',`${mil(E.vo)} votanti`],['Data del voto',lungo(E.data).replace(/ \d{4}$/,''),`${S.cam=='camera'?'Camera dei deputati':'Senato della Repubblica'}, ${S.a}`]].map(([a,b,c])=>{const d=el('div');d.append(el('span',a),el('b',b),el('span',c));return d}));
  const alt=g.o.filter(([i,v])=>i<E.liste.length&&perc(v,t)<1),som=alt.reduce((a,b)=>a+b[1],0)+E.tot[E.liste.length];g.o=[...g.o.filter(([i,v])=>i<E.liste.length&&perc(v,t)>=1).sort((a,b)=>b[1]-a[1]),[E.liste.length,som]];
  $('snaz').textContent=`${S.cam=='camera'?'Camera':'Senato'}, ${lungo(E.data)}: le liste con almeno l’1% dei voti validi${S.a>=2006?', senza il voto all’estero':''}.`;$('bnaz').replaceChildren(barrette(g))}
function tempo(){
  const b=el('div',null,'st');I.filter(x=>x.cam=='camera').forEach(x=>{const a=x.data.slice(0,4),q=el('button',a),r=el('div');q.type='button';q.onclick=()=>vai(a);let s=0;x.liste.filter(l=>perc(l.v,x.voti)>=4).forEach(l=>{const p=perc(l.v,x.voti),i=el('i',p>=6?`${l.n} ${num(p,0)}`:'');s+=p;i.style.cssText=`--c:${l.c};flex:${p} 0 0;${p<6?'padding:0':''}`;i.title=`${l.n}: ${num(p)}%`;r.append(i)});const i=el('i','');if(100-s>=6)i.append(el('span',100-s>=9.5?'Altre liste ':'Altre ','lun'),num(100-s,0));i.style.cssText=`--c:#45524b;color:var(--fg);flex:${100-s} 0 0;${100-s<6?'padding:0':''}`;i.title=`Altre liste: ${num(100-s)}%`;r.append(i);b.append(q,r)});$('btempo').replaceChildren(b);
  const t=$('btutte');t.replaceChildren();const C=I.filter(x=>x.cam=='camera').reverse(),f=(x,i)=>{const l=[...x.liste].sort((a,b)=>b.v-a.v)[i];return punto(l.c,`${l.n} ${num(perc(l.v,x.voti))}%`)};
  tabella(t,['Anno','Affluenza','Camera, prima lista','Camera, seconda lista','Senato, prima lista'],C.map(x=>[x.data.slice(0,4),num(perc(x.vo,x.el))+'%',f(x,0),f(x,1),f(I.find(y=>y.cam=='senato'&&y.data==x.data),0)]),'t1');t.querySelectorAll('tbody tr').forEach((r,i)=>{r.dataset.a=C[i].data.slice(0,4);r.onclick=()=>vai(r.dataset.a)})}
const vai=a=>{S.a=a;carica().then(()=>$('mappa').scrollIntoView())};
async function carica(){
  const k=`${S.cam}-${S.a}`;gruppo($('anni'),I.filter(x=>x.cam=='camera').map(x=>x.data.slice(0,4)).map(a=>[a,a]),S.a,a=>{S.a=a;carica()});gruppo($('cam'),[['camera','Camera'],['senato','Senato']],S.cam,c=>{S.cam=c;carica()});
  if(!archivio[k]){$('stato').textContent='Caricamento dei dati…';$('stato').hidden=false;const r=await fetch(`dati/storia/${k}.json`);if(!r.ok)throw new Error(k+' '+r.status);archivio[k]=await r.json()}
  if(k!=`${S.cam}-${S.a}`)return;const prima=E;E=archivio[k];if(prima!=E)S.lis=0;if(S.liv!='comuni')S.sel=null;$('stato').hidden=true;$('tutto').hidden=false;const b=$('anni').querySelector('[aria-pressed=true]');if(b)$('anni').scrollLeft=b.offsetLeft-$('anni').offsetLeft-$('anni').clientWidth/2+30;if(!W)misura0();nazionale();mappa();if(S.sel!=null&&S.liv=='comuni')scheda(S.sel);history.replaceState(null,'',`#${k}`)}
function misura0(){Q=raggruppa();colora();misura()}
async function figura(){
  await document.fonts?.ready;const w=1200,h=1600,c=el('canvas'),x=c.getContext('2d');c.width=w;c.height=h;const st=getComputedStyle(document.documentElement),v=k=>st.getPropertyValue(k).trim();x.fillStyle='#0a1812';x.fillRect(0,0,w,h);['#009246','#fff','#ce2b37'].forEach((q,i)=>{x.fillStyle=q;x.fillRect(i*w/3,0,w/3+1,10)});
  x.fillStyle='#f3f9f5';let d=46;do{x.font=`600 ${d}px ${v('--serif')}`;d-=2}while(x.measureText(Q.titolo).width>w-100&&d>24);x.fillText(Q.titolo,50,80);
  const k=Math.min((w-60)/G.W,(h-330)/G.H),m=V.min;V.min=k;dipingi(x,k,(w-G.W*k)/2,110,1);V.min=m;x.setTransform(1,0,0,1,0,0);x.font=`400 22px ${v('--sans')}`;let X=50,Y=h-150;Q.leg.slice(0,12).forEach(([q,t])=>{const l=x.measureText(t).width+50;if(X+l>w-40){X=50;Y+=34}x.fillStyle=q;x.fillRect(X,Y-17,20,20);x.fillStyle='#f3f9f5';x.fillText(t,X+28,Y);X+=l});x.fillStyle='#b6cec2';x.font=`400 19px ${v('--sans')}`;x.fillText(FONTE,50,h-24);return new Promise(ok=>c.toBlob(ok,'image/png'))}
(async()=>{
  const [i,g]=await Promise.all(['indice','confini'].map(n=>fetch(`dati/storia/${n}.json`).then(r=>{if(!r.ok)throw new Error(n);return r.json()})));I=i;G=geometria(g);const m=location.hash.match(/^#(camera|senato)-(\d{4})$/);if(m&&I.some(x=>x.data.startsWith(m[2]))){S.cam=m[1];S.a=m[2]}
  await caricaLoghi;crediti($('loghi'),x=>x.dal);await carica();tempo();interazione();const b=$('imap');conIcona(b,'scarica');b.onclick=async()=>{b.disabled=true;try{await consegna(await figura(),`mappa-${S.cam}-${S.a}-${S.liv}`,Q.titolo)}catch(e){console.error(e);mostraEsito(b,'Non riuscito')}b.disabled=false};pulsanteCopia(b,'Copia immagine',figura);
  let w=innerWidth;addEventListener('resize',()=>{if(innerWidth!=w){w=innerWidth;clearTimeout(misura.t);misura.t=setTimeout(misura,150)}});condividi('Come ha votato l’Italia dal 1948')})().catch(e=>{console.error(e);$('stato').hidden=false;$('stato').textContent='I dati non si sono caricati. Prova a ricaricare la pagina.'});
