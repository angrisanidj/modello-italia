// «Quanto ne sai di politica italiana?»: dieci domande diverse a ogni partita. Le domande vengono da dati/quiz.json (scripts/quiz.py); quelle sui partiti di oggi
// nascono qui da dati/posizioni.json, cosi' restano aggiornate da sole. Il browser ricorda le domande viste e il record (localStorage.quiz): nulla esce dalla pagina.
const TEMI={ele:'Elezioni e mappe',sim:'Simboli',pre:'Presidenti della Repubblica',ist:'Istituzioni',sto:'Storia',par:'Partiti di oggi'},MISTO={ele:2,map:1,sim:1,pre:1,foto:1,ist:2,sto:1,par:1},N=10;
// come si completa «Quale di questi partiti è favorevole…»: senza la frase la domanda non si fa
const FRASI={F1:'a una patrimoniale o a un contributo sui grandi patrimoni',F2:'a introdurre o estendere la flat tax',F3:'a ridurre ancora l’Irpef per il ceto medio',F4:'a un salario minimo fissato per legge',F5:'a dare più possibilità di andare in pensione prima',F6:'a reintrodurre il reddito di cittadinanza o un reddito minimo contro la povertà',
  E1:'a tornare a produrre energia nucleare in Italia',E2:'alla costruzione del Ponte sullo Stretto di Messina',E3:'a superare lo stop europeo alla vendita di auto termiche dal 2035',I1:'a mantenere o moltiplicare i centri per i migranti in Albania e in altri Paesi fuori dall’Unione europea',I2:'a rendere più facile ottenere la cittadinanza italiana',I3:'a un piano di «remigrazione»',
  D1:'a una legge nazionale che regoli e permetta il suicidio assistito o il fine vita',D2:'al matrimonio tra persone dello stesso sesso',D3:'alla legalizzazione della cannabis',D4:'al premierato, cioè all’elezione diretta del presidente del Consiglio',
  X1:'a continuare a inviare armi all’Ucraina',X2:'a portare la spesa per la difesa al 5% del Pil',X3:'al riconoscimento dello Stato di Palestina',X4:'a una difesa comune europea',X5:'a tornare a comprare gas dalla Russia'};
let D=new Map(),PAR=[],M=null,G=null,tema='',SFIDA=null,FOTO=[];
let MEM={v:{},n:0,m:0};try{const x=JSON.parse(localStorage.quiz);if(x?.v)MEM=x}catch{}
const ricorda=()=>{try{localStorage.quiz=JSON.stringify(MEM)}catch{}};
const mescola=a=>{for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const impronta=s=>{let h=2166136261;for(const c of s)h=Math.imul(h^c.charCodeAt(0),16777619);h^=h>>>15;h=Math.imul(h,2246822507);return(h^h>>>13)>>>0};
// ---------- le domande sui partiti ----------
// codice: domanda, «s» favorevole o «n» contrario, partito giusto («F4n-lega»). I tre partiti sbagliati dipendono solo dal codice: chi riceve una sfida trova la stessa domanda
const sicura=y=>!/Non abbiamo trovato una dichiarazione/.test(y.nota||'');               // la posizione viene solo dal programma comune: qui non basta
function diPartito(cod,J){
  const [,q,v,p]=cod.match(/^(\w\d)([sn])-(\w+)$/)||[],lato=v=='s'?'si':'no',y=J.posizioni.find(x=>x.partito==p&&x.domanda==q);if(!FRASI[q]||y?.posizione!=lato||!P[p]||!sicura(y))return null;
  const altri=J.posizioni.filter(x=>x.domanda==q&&x.posizione==(lato=='si'?'no':'si')&&P[x.partito]&&sicura(x)).map(x=>x.partito).sort((a,b)=>impronta(cod+a)-impronta(cod+b)).slice(0,3);if(altri.length<3)return null;
  return{id:cod,k:q,a:'par',t:`Quale di questi partiti è ${lato=='si'?'favorevole':'contrario'} ${FRASI[q]}?`,r:[p,...altri].map(x=>P[x][0]),s:`«${y.citazione}». ${y.nota||''}`.trim(),u:y.url,f:`${y.fonte}, ${lungo(y.data)}`}}
// ---------- la scelta delle dieci ----------
// prima le domande mai viste, poi quelle viste da piu' tempo
const pesca=(l,n)=>mescola([...l]).sort((a,b)=>(MEM.v[a.k||a.id]||0)-(MEM.v[b.k||b.id]||0)).slice(0,n);
const gruppo=k=>k=='par'?PAR.map(x=>x[Math.floor(Math.random()*x.length)]):[...D.values()].filter(x=>k=='foto'?x.foto:x.a==k&&!x.foto);
function nuove(t){
  if(!t)return mescola(Object.entries(MISTO).flatMap(([k,n])=>pesca(gruppo(k),n)));
  if(t=='ele')return mescola([...pesca(gruppo('ele'),7),...pesca(gruppo('map'),3)]);
  if(t=='pre')return mescola([...pesca(gruppo('pre'),6),...pesca(gruppo('foto'),4)]);
  return mescola(pesca(gruppo(t),N))}
const ordine=d=>d.o?[...d.o].map(Number):mescola(d.r.map((_,i)=>i));               // i numeri vanno dal piu' piccolo, il resto a caso
function parti(l,sfida){G={l:l.map(d=>({d,o:ordine(d),x:null})),i:0,t:tema,sfida};l.forEach(d=>{if(d.simbolo||d.foto)new Image().src=figura(d)});apri()}
const figura=d=>d.foto?'immagini/presidenti/'+d.foto:'immagini/loghi/'+d.simbolo,giuste=()=>G.l.filter(x=>x.x===0).length;
// ---------- la partita ----------
function apri(){const d=$('qsch');if(!d.open)d.showModal();document.body.classList.add('fermo');G.i<G.l.length?mostra():fine(true)}
const entra=c=>{const b=$('qmezzo');b.replaceChildren(c);b.scrollTop=0;if(!calmo.matches)c.animate([{opacity:0,transform:'translateX(32px)'},{opacity:1,transform:'none'}],{duration:220,easing:'ease-out'});c.querySelector('h2').focus({preventScroll:true})};
const tacche=()=>$('qtac').replaceChildren(...G.l.map((x,i)=>el('i',null,(x.x==null?'':x.x?'no ':'si ')+(i==G.i?'ora':''))));
const titolo=t=>{const h=el('h2',t);h.id='qstit';h.tabIndex=-1;return h};
function mappa(a){
  const m=M.anni.find(x=>x.cam=='camera'&&x.a==a),f=document.createDocumentFragment(),c=el('canvas'),g=c.getContext('2d'),k=.7,leg=el('div',null,'leg');c.width=(M.W+30)*k;c.height=(M.H+30)*k;g.setTransform(k,0,0,k,15*k,15*k);g.lineJoin='round';g.lineWidth=2;
  M.P??=(()=>{const A=M.archi.map(a=>{const p=[];let x=0,y=0;for(let i=0;i<a.length;i+=2)p.push([x+=a[i],y+=a[i+1]]);return p});return M.forme.map(f=>{const p=new Path2D();f.forEach(r=>{r.flatMap(k=>k<0?[...A[-k-1]].reverse():A[k]).forEach(([x,y],i)=>i?p.lineTo(x,y):p.moveTo(x,y));p.closePath()});return p})})();
  const dis=()=>M.P.forEach((p,i)=>{g.fillStyle=g.strokeStyle=m.v[i]=='-'?(document.documentElement.dataset.tema=='chiaro'?'#c3cdc8':'#4a5a52'):M.voci[m.v[i]][0];g.fill(p,'evenodd');g.stroke(p)});dis();document.addEventListener('tema',()=>c.isConnected&&dis());
  // le liste con una provincia sola non servono a riconoscere l'anno
  const n=i=>[...m.v].filter(x=>x==i).length;leg.append(...M.voci.map((v,i)=>[v,n(i)]).filter(([,q])=>q>1).sort((a,b)=>b[1]-a[1]).map(([v])=>{const s=el('span',v[1].split('|')[0]);s.style.setProperty('--c',v[0]);return s}));
  c.setAttribute('role','img');c.setAttribute('aria-label','Mappa delle province italiane, ognuna con il colore della lista più votata');f.append(c,leg);return f}
function mostra(){
  const {d,o}=G.l[G.i],c=el('div',null,'qcarta'),r=el('div',null,'qrisp'),e=el('div',null,'qesito');e.setAttribute('role','status');$('qsn').textContent=`Domanda ${G.i+1} di ${G.l.length}`;tacche();
  if(d.mappa||d.simbolo||d.foto){c.classList.add('config');const f=el('figure',null,'qfig');if(d.mappa)f.append(mappa(d.mappa));else{const i=el('img',null,d.foto?'foto':'simb');i.alt=d.foto?'Ritratto del Presidente da riconoscere':'Simbolo da riconoscere';i.width=d.foto?400:112;i.height=d.foto?500:112;i.src=figura(d);f.append(i)}c.append(f)}
  const b=o.map(i=>{const y=el('button',d.r[i]);y.type='button';y.dataset.i=i;y.onclick=()=>rispondi(i);return y});r.append(...b);r.setAttribute('role','group');r.setAttribute('aria-labelledby','qstit');
  const h=el('div');h.append(el('p',TEMI[d.a=='map'?'ele':d.a],'qtem'),titolo(d.t));c.append(h,r,e);entra(c)}
function rispondi(i){
  const x=G.l[G.i],{d}=x;if(x.x!=null)return;x.x=i;MEM.v[d.k||d.id]=++MEM.n;ricorda();tacche();
  $('qmezzo').querySelectorAll('.qrisp button').forEach(b=>{const k=+b.dataset.i;b.disabled=true;if(!k){b.classList.add('ok');b.setAttribute('aria-label',d.r[k]+', risposta giusta')}else if(k==i){b.classList.add('ko');b.setAttribute('aria-label',d.r[k]+', la tua risposta, sbagliata')}});
  const e=$('qmezzo').querySelector('.qesito'),p=el('p'),v=el('button',G.i+1<G.l.length?'Avanti':'Vedi com’è andata','grande');p.append(el('strong',i?`No. Risposta giusta: ${d.r[0]}.`:'Giusto!'),' '+d.s,fonte(d));v.type='button';v.onclick=()=>{G.i++;G.i<G.l.length?mostra():fine()};e.append(p,v);
  if(!i&&!calmo.matches)$('qmezzo').querySelector('.ok').animate([{transform:'scale(1)'},{transform:'scale(1.04)'},{transform:'scale(1)'}],{duration:260});
  v.focus({preventScroll:true});const box=$('qmezzo'),giu=e.getBoundingClientRect().bottom-box.getBoundingClientRect().bottom;if(giu>0)box.scrollBy({top:giu+8,behavior:calmo.matches?'auto':'smooth'})}
function fonte(d){const s=el('small','Fonte: '),a=el('a',d.f.replace(/^Foto: /,''));if(d.f.startsWith('Foto: '))s.textContent='Foto: ';a.href=d.u;a.target='_blank';a.rel='noopener';s.append(a);return s}
// ---------- la fine: l'aula con dieci seggi ----------
const ESITI=[[10,'Dieci su dieci: il Quirinale ti aspetta','Un punteggio da Presidente della Repubblica.'],[8,'Hai i numeri per Palazzo Chigi','Con una maggioranza così, il governo è tuo.'],[6,'Il tuo seggio a Montecitorio è sicuro','La maggioranza c’è, e avanza anche qualche voto.'],[4,'Sei ancora in campagna elettorale','La maggioranza è vicina: ti manca poco.'],[1,'Questa volta resti all’opposizione','Ma le prossime elezioni sono già qui: basta un tocco.'],[0,'Scheda bianca','Peggio di così non può andare. Riprovi?']];
function aula(p,subito){
  const s=sv('svg',{viewBox:'0 0 400 208',class:'qaula',role:'img','aria-label':`${p} risposte giuste su ${G.l.length}`}),n=G.l.length,xy=(r,a)=>`${200-r*Math.cos(a)} ${196-r*Math.sin(a)}`;
  G.l.forEach((x,i)=>{const a=Math.PI*(i+.06)/n,b=Math.PI*(i+.94)/n,q=sv('path',{d:`M${xy(188,a)}A188 188 0 0 1 ${xy(188,b)}L${xy(112,b)}A112 112 0 0 0 ${xy(112,a)}Z`});s.append(q);
    if(x.x===0){const su=()=>q.setAttribute('class','on'+(p==n?i<3?' v':i<7?' b':' r':''));subito?su():setTimeout(su,150+i*110)}});
  const t=sv('text',{x:200,y:164},p);s.append(t,sv('text',{x:200,y:192,class:'su'},`su ${n}`));if(!subito)contaFino(t,0,p,150+n*110);return s}
// la stessa aula nell'immagine da salvare
function aulaInCartolina({x,W,scrivi,tinta},y){
  const p=giuste(),n=G.l.length,X=W/2,Y=y+468;
  G.l.forEach((d,i)=>{const a=Math.PI*(i+.06)/n,b=Math.PI*(i+.94)/n,su=d.x===0,c=!su?'--trk':p<n?'--acc':i<3?'--verde':i<7?'#fff':'--rosso';x.beginPath();x.arc(X,Y,412,Math.PI+a,Math.PI+b);x.arc(X,Y,246,Math.PI+b,Math.PI+a,true);x.closePath();x.fillStyle=tinta(c);x.fill();x.strokeStyle=tinta(su&&c!='#fff'?c:'--line2');x.lineWidth=2;x.stroke()});
  scrivi(String(p),X,Y-70,{px:190,p:600,f:'--serif',al:'center'});scrivi(`su ${n}`,X,Y-8,{px:44,c:'--mut',al:'center'});return scrivi(p<n?'Tu sai fare meglio?':'Ci riesci anche tu?',X,Y+92,{px:44,p:600,f:'--serif',al:'center'})+58}
const link=()=>`${document.querySelector('link[rel=canonical]').href}#sfida~${G.l.map(x=>x.d.id).join('.')}~${giuste()}`;
function fine(rivista){
  const p=giuste(),n=G.l.length,subito=rivista||calmo.matches,[,t,sotto]=ESITI.find(x=>p>=x[0]),c=el('div',null,'qfine'),b=el('div',null,'qpuls'),nuovo=!rivista&&p>MEM.m&&!G.sfida;if(!G.finita){G.finita=true;MEM.m=Math.max(MEM.m,p);ricorda()}
  $('qsn').textContent=G.sfida?'La sfida':G.t?TEMI[G.t]:'Risultato';tacche();const A=aula(p,subito);c.append(A,titolo(t));
  if(G.sfida){const q=G.sfida.p;c.append(el('p',p>q?`Hai vinto la sfida, ${p} a ${q}!`:p==q?`Pareggio, ${p} a ${q}.`:`Questa volta vince chi ti ha sfidato, ${q} a ${p}.`,'vinta'))}
  else if(nuovo&&MEM.partite)c.append(el('p','È il tuo nuovo record!','vinta'));
  if(!rivista){MEM.partite=(MEM.partite||0)+1;ricorda()}
  c.append(el('p',sotto,'m'));
  const altre=el('button','Altre dieci domande','grande'),sf=el('button','Sfida un amico'),im=el('button','Salva immagine');[altre,sf,im].forEach(x=>x.type='button');altre.onclick=()=>{via_();parti(nuove(tema))};
  sf.onclick=async()=>{const testo=`Ho fatto ${p} su ${n} nel quiz sulla politica italiana ${G.l.map(x=>x.x?'🟥':'🟩').join('')} Riesci a fare meglio con le stesse domande?`;
    if(navigator.share&&matchMedia('(pointer:coarse)').matches){try{await navigator.share({text:testo,url:link()});return}catch(e){if(e.name=='AbortError')return}}
    sf._testo='Sfida un amico';try{await navigator.clipboard.writeText(testo+' '+link());mostraEsito(sf,'Sfida copiata: incollala')}catch(e){console.error(e);mostraEsito(sf,'Copia non riuscita')}};
  b.append(altre,sf,im);c.append(b);pulsantiCartolina(im,'quiz-politica-italiana','Quanto ne so di politica italiana?',()=>({scheda:'giallo',sopra:'Quanto ne so di politica italiana?',titolo:t.replace('Hai i','Ho i').replace('Il tuo','Il mio').replace('ti aspetta','mi aspetta').replace('Sei ancora','Sono ancora').replace('volta resti','volta resto'),sotto:`${p} ${p==1?'risposta giusta':'risposte giuste'} su ${n}.`,corpo:aulaInCartolina,dove:'angrisanidj.github.io/modello-italia/quiz.html'}));
  const r=el('details'),l=el('ol',null,'qriv');r.append(el('summary','Rivedi le risposte'),l);l.append(...G.l.map(({d,x})=>{const li=el('li',null,x?'':'si'),q=el('div'),s=el('p');s.append(...(x?['Hai risposto ',el('b',d.r[x]),', era ']:['']),el('b',d.r[0]),'. ',d.s,fonte(d));q.append(el('span',d.mappa?`${d.t.replace('?','')} (mappa)?`:d.t),s);li.append(el('i',x?'✕':'✓'),q);return li}));c.append(r);
  entra(c);comandi();if(!rivista)setTimeout(()=>{if($('qsch').open&&G.finita)festa(p)},subito?0:900)}
// ---------- la festa ----------
// da sei in su i coriandoli tricolori, da otto le Frecce Tricolori, con dieci tutti e due. Con «riduci movimento» non parte nulla: resta l'aula accesa
let FESTA=null;const via_=()=>{if(FESTA){cancelAnimationFrame(FESTA.id);FESTA.c.remove();FESTA=null}};
function festa(p){
  via_();if(calmo.matches||p<6)return;const c=el('canvas',null,'qfesta'),g=c.getContext('2d'),W=innerWidth,H=innerHeight,s=Math.min(2,devicePixelRatio||1),chiaro=document.documentElement.dataset.tema=='chiaro',TRI=['#009246',chiaro?'#d3dcd7':'#ffffff','#ce2b37'],voli=p>=8,pezzi=p<8||p==10,z=Math.max(.62,Math.min(1.1,W/900));
  c.setAttribute('aria-hidden','true');c.width=W*s;c.height=H*s;g.scale(s,s);$('qsch').append(c);
  const K=pezzi?Array.from({length:Math.round(Math.min(180,70+W/9))},(_,i)=>({x:Math.random()*W,y:-20-Math.random()*H*.8,v:.16+Math.random()*.16,l:Math.random()*6.3,q:.002+Math.random()*.003,a:6+Math.random()*6,b:TRI[i%3]})):[];
  // dieci aerei come nella pattuglia vera: nove a rombo e il solista in coda
  const F=voli?[[0,0],[1,-1],[1,1],[2,-2],[2,0],[2,2],[3,-1],[3,1],[4,0],[5.4,0]]:[],rotta=u=>{const v=1-u;return[W*(-.25*v*v+.9*u*v+1.3*u*u),H*(.6*v*v+1.05*u*v+.06*u*u)]},DUR=2600,SCIA=1500;
  const quadro=t=>{const f=FESTA;if(!f)return;f.t0??=t;const e=t-f.t0;g.clearRect(0,0,W,H);
    if(voli){const testa=Math.min(1.12,e/DUR),coda=Math.max(0,(e-SCIA)/DUR);
      // ogni colore e' una striscia sola che sfuma verso la coda: a pezzetti si vedrebbero le giunture
      if(coda<testa){const a=rotta(coda)[0],b=rotta(testa)[0],pt=Array.from({length:41},(_,i)=>{const u=coda+(testa-coda)*i/40,[x,y]=rotta(u),[x2,y2]=rotta(u+.01),d=Math.hypot(x2-x,y2-y)||1;return{x,y,nx:-(y2-y)/d,ny:(x2-x)/d,la:(15+(e-u*DUR)/70)*z}});
        TRI.forEach((k,j)=>{const f=g.createLinearGradient(a,0,b,0);f.addColorStop(0,k+'00');f.addColorStop(1,k+'d0');g.fillStyle=f;g.beginPath();pt.forEach((q,i)=>{const m=(j-1.5)*q.la;g[i?'lineTo':'moveTo'](q.x+q.nx*m,q.y+q.ny*m)});[...pt].reverse().forEach(q=>{const m=(j-.5)*q.la;g.lineTo(q.x+q.nx*m,q.y+q.ny*m)});g.fill()})}
      const u=e/DUR;if(u<1.25){const [x,y]=rotta(u),[x2,y2]=rotta(u+.01),a=Math.atan2(y2-y,x2-x);g.save();g.translate(x,y);g.rotate(a);g.fillStyle=chiaro?'#31443a':'#e8f1fb';F.forEach(([ax,ay])=>{const X=-ax*19*z,Y=ay*15*z,q=z;g.beginPath();g.moveTo(X+11*q,Y);g.lineTo(X-1*q,Y-1.6*q);g.lineTo(X-6*q,Y-7*q);g.lineTo(X-5*q,Y-1.4*q);g.lineTo(X-9*q,Y-3*q);g.lineTo(X-9*q,Y+3*q);g.lineTo(X-5*q,Y+1.4*q);g.lineTo(X-6*q,Y+7*q);g.lineTo(X-1*q,Y+1.6*q);g.fill()});g.restore()}}
    let vivi=0;K.forEach(k=>{const y=k.y+e*k.v*(H/800+.4);if(y>H+20)return;vivi++;g.globalAlpha=Math.min(1,Math.max(0,(H-y)/120));g.save();g.translate(k.x+Math.sin(k.l+e*.0018)*22,y);g.rotate(k.l+e*k.q);g.scale(1,Math.cos(k.l+e*.006));g.fillStyle=k.b;g.fillRect(-k.a/2,-k.a/3,k.a,k.a*.66);g.restore()});
    g.globalAlpha=1;if(vivi||voli&&e<DUR*1.2+SCIA)f.id=requestAnimationFrame(quadro);else via_()};
  FESTA={c};FESTA.id=requestAnimationFrame(quadro)}
// ---------- la pagina ----------
const segna=()=>[...$('qtemi').children].forEach(x=>x.setAttribute('aria-pressed',x.dataset.k==tema));
function comandi(){
  const aperta=G&&!G.finita,b=$('qinizia');b.textContent=aperta?'Continua la partita':SFIDA?'Accetta la sfida':MEM.partite?'Gioca ancora':'Inizia';
  $('qrec').textContent=MEM.partite?`Il tuo record è ${MEM.m} su ${N}, in ${quanti(MEM.partite,'partita','partite')}.`:'Bastano due minuti.';
  $('qsfida').hidden=!SFIDA;$('qarg').hidden=!!SFIDA||!!aperta;if(SFIDA)$('qsfida').textContent=`Ti hanno sfidato: ${SFIDA.p} su ${SFIDA.l.length}. Le domande sono le stesse, nello stesso ordine.`}
function leggiSfida(J){
  const m=location.hash.match(/^#sfida~([\w.-]+)~(\d+)$/);SFIDA=null;if(m){const l=[...new Set(m[1].split('.'))].slice(0,N).map(k=>D.get(k)||diPartito(k,J)).filter(Boolean),p=+m[2];if(l.length>=N/2)SFIDA={l,p:Math.min(p,l.length)}}
  comandi()}
(async()=>{
  const [Q,J,mm,F]=await Promise.all(['quiz','posizioni','storia/miniature','presidenti'].map(async x=>{const r=await fetch(`dati/${x}.json`,{cache:'no-cache'});if(!r.ok)throw new Error(x+' '+r.status);return r.json()}));await caricaLoghi;
  M=mm;FOTO=F;Q.domande.forEach(d=>D.set(d.id,d));
  // una voce per domanda e per lato, con dentro le varianti: un partito giusto diverso ogni volta
  PAR=Object.keys(FRASI).map(q=>['s','n'].flatMap(v=>Object.keys(P).map(p=>diPartito(`${q}${v}-${p}`,J)).filter(Boolean))).filter(x=>x.length);
  const usati=new Set(Q.domande.filter(d=>d.simbolo).map(d=>d.simbolo.split('?')[0]));crediti($('loghi'),x=>usati.has(x.file));$('fotoc').append(...F.map(x=>{const l=el('li',x.nome+': '),a=el('a',x.autore);a.href=x.pagina;l.append(a,', '+x.licenza);return l}));
  $('qquante').textContent=`più di ${Math.floor((D.size+PAR.length)/10)*10}`;
  $('qtemi').append(...[['','Tutti gli argomenti'],...Object.entries(TEMI)].map(([k,n])=>{const b=el('button',n);b.type='button';b.setAttribute('aria-pressed',k==tema);b.dataset.k=k;b.onclick=()=>{tema=k;segna()};return b}));
  $('qinizia').onclick=()=>{if(G&&!G.finita)return apri();if(SFIDA){const s=SFIDA;SFIDA=null;history.replaceState(null,'',location.pathname);tema='';segna();return parti(s.l,s)}parti(nuove(tema))};
  $('qchiudi').onclick=()=>$('qsch').close();$('qsch').addEventListener('close',()=>{via_();document.body.classList.remove('fermo');comandi();$('qinizia').focus({preventScroll:true})});
  $('qsch').addEventListener('keydown',e=>{const k='1234'.indexOf(e.key);if(k<0||e.ctrlKey||e.metaKey||e.altKey)return;const b=$('qmezzo').querySelectorAll('.qrisp button')[k];if(b&&!b.disabled){e.preventDefault();b.click()}});
  addEventListener('hashchange',()=>{if(location.hash.startsWith('#sfida~')){if($('qsch').open)$('qsch').close();G=null;leggiSfida(J);scrollTo({top:0})}});
  $('stato').hidden=true;$('tutto').hidden=false;leggiSfida(J);condividi('Quanto ne sai di politica italiana? Dieci domande sempre diverse')})().catch(async e=>{console.error(e);if(await riparti(e))return;$('tutto').classList.add('guasto');$('stato').textContent='Le domande non si sono caricate. Prova a ricaricare la pagina.'});
