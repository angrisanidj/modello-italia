// «Con chi sei più d'accordo?»: le stesse domande di «Chi propone cosa» (dati/posizioni.json). Si confrontano solo le domande con un sì o un no da
// entrambe le parti; peso 1, +1 se il tema e' tra quelli scelti, +1 se la domanda ha la stella. Le posizioni «in parte o a condizioni» si mostrano ma
// non contano. Sotto MINIMO domande in comune il partito non entra in classifica. Nulla viene salvato ne' esce dalla pagina.
const MINIMO=5,R={},W={},T={},ORDINE=['fdi','pd','m5s','fi','lega','avs','fn','az','iv','pe','nm'];let J,N=0;
const temaDi=q=>J.temi.findIndex(t=>t.domande.some(d=>d.q==q)),pos=(p,q)=>J.posizioni.find(x=>x.partito==p&&x.domanda==q),peso=q=>1+(T[temaDi(q)]?1:0)+(W[q]?1:0),detto=r=>r=='si'?'sì':r=='no'?'no':r=='cond'?'sì, in parte o a condizioni':'nessuna posizione';
const testo=d=>d.testo.replace(/ \(«sì» =.*$/,'');                               // la precisazione tra parentesi serve a chi raccoglie le posizioni, non a chi risponde
function domande(){
  const sc=el('div',null,'card qscelta'),g=el('div',null,'gr');g.setAttribute('role','group');g.setAttribute('aria-label','Temi che contano di più');
  g.append(...J.temi.map((t,i)=>{const b=el('button',t.t);b.type='button';b.setAttribute('aria-pressed','false');b.onclick=()=>{T[i]=!T[i];b.setAttribute('aria-pressed',T[i]);risultato()};return b}));
  sc.append(el('h2','Quali temi contano di più per te?'),el('p','È facoltativo. Le domande dei temi scelti pesano di più; con la stella puoi segnare anche le singole domande.','m'),g);let k=0;
  $('qdom').replaceChildren(sc,...J.temi.map((t,i)=>{const s=el('section',null,'qtema'),h=el('div',null,'qth'),h2=el('h2',t.t),o=el('ol',null,'qlista');h2.id='qh'+i;s.setAttribute('aria-labelledby',h2.id);h.append(h2,el('span',null,'qconta'));s.append(h,o);
    t.domande.forEach(d=>{k++;const li=el('li',null,'qd'),p=el('p'),c=el('div',null,'qc'),b3=el('div',null,'gr qsn'),x=el('button','☆','qstella');p.id='qt-'+d.q;p.append(el('span',String(k),'qn'),el('span',testo(d)));b3.setAttribute('role','group');b3.setAttribute('aria-labelledby',p.id);
      [['si','Sì'],['no','No'],['','Salta']].forEach(([v,s])=>{const b=el('button',s);b.type='button';b.setAttribute('aria-pressed','false');b.onclick=()=>{if(v)R[d.q]=v;else delete R[d.q];[...b3.children].forEach(y=>y.setAttribute('aria-pressed',y==b));li.classList.toggle('fatta',!!v);li.classList.toggle('saltata',!v);risultato()};b3.append(b)});
      x.type='button';x.title='Conta di più per me';x.setAttribute('aria-label',`Conta di più per me: ${testo(d)}`);x.setAttribute('aria-pressed','false');x.onclick=()=>{W[d.q]=!W[d.q];x.setAttribute('aria-pressed',W[d.q]);x.textContent=W[d.q]?'★':'☆';risultato()};
      c.append(b3,x);li.append(p,c);o.append(li)});return s}))}
// ---------- una domanda alla volta ----------
// la scheda a tutto schermo non tiene dati suoi: preme i pulsanti dell'elenco, che resta l'unica fonte delle risposte
let Q=[],QI=-1;const viste=new Set();
const quale=()=>{const i=Q.findIndex(x=>!viste.has(x.d.q)&&!R[x.d.q]);return i<0?Q.length:i};   // la prima ancora da vedere, o la fine
function apriSchede(i){QI=i??quale();const d=$('qsch');if(!d.open)d.showModal();document.body.classList.add('fermo');mostra(0)}
function chiudiSchede(){$('qsch').close()}
function rispondi(v){const x=Q[QI];if(!x)return;x.li.querySelectorAll('.qsn button')[{si:0,no:1,'':2}[v]].click();viste.add(x.d.q);QI++;mostra(1)}
function mostra(verso){
  const box=$('qmezzo'),x=Q[QI],n=Object.keys(R).length;$('qtac').replaceChildren(...Q.map((y,i)=>el('i',null,(R[y.d.q]?'si ':viste.has(y.d.q)?'sa ':'')+(i==QI?'ora':''))));$('qind').disabled=QI<=0;$('qris2').hidden=n<MINIMO||!x;$('qsn').textContent=x?`${QI+1} di ${Q.length}`:'Finito';
  const c=el('div',null,'qcarta');
  if(QI==0&&!viste.size&&!Object.keys(R).length&&!mostra.temi){const g=el('div',null,'gr');g.append(...J.temi.map((t,i)=>{const b=el('button',t.t);b.type='button';b.setAttribute('aria-pressed',!!T[i]);b.onclick=()=>{document.querySelectorAll('.qscelta .gr button')[i].click();b.setAttribute('aria-pressed',!!T[i])};return b}));const h=el('h2','Quali temi contano di più per te?');h.id='qstit';h.tabIndex=-1;const v=el('button','Avanti','grande');v.type='button';v.onclick=()=>{mostra.temi=true;mostra(1)};$('qsn').textContent='Prima di iniziare';$('qtac').replaceChildren();c.append(h,el('p','Le domande dei temi scelti pesano di più. È facoltativo.','m'),g,v)}
  else if(x){const h=el('h2',testo(x.d));h.id='qstit';h.tabIndex=-1;const b=el('div',null,'qdue');[['si','Sì'],['no','No']].forEach(([v,s])=>{const y=el('button',s,'q'+v);y.type='button';y.setAttribute('aria-pressed',R[x.d.q]==v);y.onclick=()=>rispondi(v);b.append(y)});
    const a=el('button','Salta','qsalta'),st=el('button');a.type=st.type='button';a.onclick=()=>rispondi('');const m=()=>{st.textContent=W[x.d.q]?'★ Conta di più':'☆ Conta di più';st.setAttribute('aria-pressed',!!W[x.d.q])};m();st.onclick=()=>{x.li.querySelector('.qstella').click();m()};const e=el('div',null,'qaltro');e.append(a,st);c.append(el('p',x.t,'qtem'),h,b,e)}
  else{const h=el('h2',n>=MINIMO?'Hai finito':'Servono almeno cinque risposte');h.id='qstit';h.tabIndex=-1;const v=el('button',n>=MINIMO?'Vedi il risultato':'Torna alle domande saltate','grande');v.type='button';v.onclick=n>=MINIMO?alRisultato:()=>{QI=Math.max(0,Q.findIndex(y=>!R[y.d.q]));mostra(-1)};c.append(h,el('p',n>=MINIMO?`Hai risposto a ${n} domande su ${Q.length}. Puoi tornare indietro e cambiare idea.`:`Per ora ${n==1?'ne hai data una':n?'ne hai date '+n:'non ne hai data nessuna'}.`,'m'),v)}
  box.replaceChildren(c);if(verso&&!calmo.matches)c.animate([{opacity:0,transform:`translateX(${40*verso}px)`},{opacity:1,transform:'none'}],{duration:220,easing:'ease-out'});c.querySelector('h2').focus({preventScroll:true});box.scrollTop=0}
function alRisultato(){chiudiSchede();$('qris').scrollIntoView({block:'start'});$('qris').focus({preventScroll:true})}
function schede(){
  Q=J.temi.flatMap((t,i)=>t.domande.map((d,j)=>({d,t:t.t,li:document.querySelectorAll('.qlista')[i].children[j]})));
  $('qinizia').textContent=viste.size||Object.keys(R).length?'Continua':'Inizia'}
function comandiSchede(){
  $('qinizia').onclick=()=>apriSchede();$('qchiudi').onclick=chiudiSchede;$('qris2').onclick=alRisultato;$('qind').onclick=()=>{QI=Math.max(0,QI-1);mostra(-1)};
  $('qelenco').onclick=()=>{const v=$('qdom').hidden;$('qdom').hidden=!v;$('qelenco').setAttribute('aria-expanded',v);$('qelenco').textContent=v?'Nascondi l’elenco':'Vedi tutte le domande insieme'};
  $('qsch').addEventListener('close',()=>{document.body.classList.remove('fermo');$('qinizia').textContent=viste.size||Object.keys(R).length?'Continua':'Inizia';$('qinizia').focus({preventScroll:true})});
  $('qsch').addEventListener('keydown',e=>{if(e.ctrlKey||e.metaKey||e.altKey||!Q[QI]||!$('qmezzo').querySelector('.qdue'))return;const k=e.key.toLowerCase();if(k=='s')rispondi('si');else if(k=='n')rispondi('no');else if(k=='arrowleft'&&QI>0)$('qind').click();else return;e.preventDefault()})}
function classifica(){
  const D=Object.entries(R),L=ORDINE.map(p=>{let a=0,t=0,u=0,n=0;const det=D.map(([q,v])=>{const y=pos(p,q),r=y?.posizione||'nd';if(r=='si'||r=='no'){const w=peso(q);t+=w;n++;if(r==v){a+=w;u++}}return{q,v,r}});return{p,det,n,u,pc:t?Math.round(100*a/t):0}});
  return{ok:L.filter(x=>x.n>=MINIMO).sort((a,b)=>b.pc-a.pc||b.n-a.n),pochi:L.filter(x=>x.n<MINIMO)}}
function risultato(){
  const n=Object.keys(R).length,box=$('qris'),fatte=document.querySelectorAll('.qd.fatta,.qd.saltata').length;
  document.querySelectorAll('.qtema').forEach(s=>{const a=s.querySelectorAll('.qd').length,f=s.querySelectorAll('.qd.fatta,.qd.saltata').length;s.querySelector('.qconta').textContent=`${f} di ${a}`;s.classList.toggle('finito',a==f)});
  $('qfatte').textContent=fatte;$('qriemp').style.width=100*fatte/N+'%';const pronto=n>=MINIMO;$('qvai').disabled=!pronto;$('qvai').textContent=pronto?'Vedi il risultato ↓':`Ancora ${quanti(MINIMO-n,'risposta','risposte')}`;
  if(!pronto){box.replaceChildren(el('p',`Il risultato compare dopo almeno cinque risposte${n?`: ne ${n==1?'hai data una':'hai date '+n}`:''}.`,'m'));return}
  const {ok,pochi}=classifica(),aperti=new Set([...box.querySelectorAll('details[open]')].map(d=>d.dataset.p));
  if(!ok.length){box.replaceChildren(el('p','Nessun partito ha ancora abbastanza domande in comune con le tue risposte: prova a rispondere ad altre.','m'));return}
  const pari=ok.filter(x=>x.pc==ok[0].pc),t=el('div',null,'testa'),h=el('div'),b=el('button','Salva immagine'),righe=()=>ok.map(x=>({nome:P[x.p][1],c:colore(x.p),v:x.pc,testo:x.pc+'%',nota:`${x.u} su ${x.n}`}));b.type='button';
  const nomi=pari.map(x=>P[x.p][0]),frase=pari.length>1?`Sei d’accordo allo stesso modo con ${nomi.slice(0,-1).join(', ')} e ${nomi.at(-1)}`:`Sei più d’accordo con ${nomi[0]}`;
  h.append(el('p',`Sulle tue ${n} risposte`,'m'),el('h2',frase));t.append(h,b);const podio=el('div',null,'qpodio');podio.append(...ok.slice(0,3).map(x=>{const d=el('div'),a=el('span',null,'qan');a.style.setProperty('--p',x.pc);a.style.setProperty('--c',colore(x.p));a.append(logo(P[x.p][0],colore(x.p)));d.append(a,el('b',x.pc+'%'),el('span',P[x.p][0]),el('small',`d’accordo ${quanti(x.u,'volta','volte')} su ${x.n}`,'m'));return d}));const g=el('div'),sp=el('p',`La percentuale conta solo le domande a cui avete risposto entrambi con un sì o un no; a destra, quante volte siete d’accordo. Apri un partito per vedere il confronto domanda per domanda.`,'m');
  const el_=ok.map(x=>{const d=el('details',null,'qr'),s=el('summary'),u=el('ul');d.dataset.p=x.p;d.open=aperti.has(x.p);s.append(logo(P[x.p][0],colore(x.p)),el('span',P[x.p][0]),el('b',x.pc+'%'));
    x.det.forEach(({q,v,r})=>{const y=pos(x.p,q),dq=J.temi.flatMap(t=>t.domande).find(z=>z.q==q),li=el('li',null,r==v?'si':r=='si'||r=='no'?'no':'nd');li.append(el('i',r==v?'✓':r=='si'||r=='no'?'✕':'–'),el('span',`${dq.nome}: tu ${detto(v)}, ${P[x.p][1]} ${detto(r)}. `));if(y?.url){const a=el('a','Fonte');a.href=y.url;a.target='_blank';a.rel='noopener';li.append(a)}u.append(li)});d.append(s,u);return d});
  const z=el('button','Ricomincia');z.type='button';z.onclick=()=>{[R,W,T].forEach(o=>Object.keys(o).forEach(k=>delete o[k]));viste.clear();mostra.temi=false;domande();schede();risultato();$('qgioco').scrollIntoView()};
  box.replaceChildren(t,podio,g,sp,...el_,...(pochi.length?[el('p',`Con meno di ${MINIMO} domande in comune, e quindi fuori dalla classifica: ${pochi.map(x=>P[x.p][0]).join(', ')}.`,'m')]:[]),z);colonnine(g,righe(),100);
  conIcona(b,'scarica');const fa=()=>['Con chi sono più d’accordo?',`${frase.replace(/^Sei/,'Sono')}. Ho risposto a ${n} domande su ${N} del test sui programmi dei partiti. Non è un consiglio di voto.`,[['',g.querySelector('svg')]],'angrisanidj.github.io/modello-italia · test di Daniele Angrisani'];
  b.onclick=async()=>{b.disabled=true;try{await salvaImmagine('con-chi-sono-d-accordo',...fa())}catch(e){console.error(e);mostraEsito(b,'Non riuscito')}b.disabled=false};pulsanteCopia(b,'Copia immagine',()=>immagine(...fa()))}
(async()=>{
  const r=await fetch('dati/posizioni.json',{cache:'no-cache'});if(!r.ok)throw new Error('posizioni '+r.status);J=await r.json();await caricaLoghi;crediti($('loghi'),x=>x.oggi);N=J.temi.reduce((s,t)=>s+t.domande.length,0);
  document.querySelectorAll('.nq').forEach(e=>e.textContent=N);$('agg').textContent=lungo(J.aggiornato);{const f=ORDINE.filter(p=>J.posizioni.filter(x=>x.partito==p&&['si','no'].includes(x.posizione)).length<MINIMO).map(p=>P[p][0]);if(f.length)$('esclusi').textContent=` Per ora ${f.join(', ')} ${f.length>1?'non hanno':'non ha'} abbastanza posizioni chiare per comparire.`}$('stato').hidden=true;$('tutto').hidden=false;domande();schede();comandiSchede();risultato();
  $('qvai').onclick=()=>{$('qris').scrollIntoView({block:'start'});$('qris').focus({preventScroll:true})};
  // la barra con l'avanzamento sta in basso solo mentre si scorrono le domande
  if('IntersectionObserver' in window){let d=false,f=false;const m=()=>{$('qbarra').classList.toggle('vis',d&&!f);document.body.classList.toggle('qconbarra',d&&!f)};new IntersectionObserver(([e])=>{d=e.isIntersecting;m()},{rootMargin:'0px 0px -35% 0px'}).observe($('qdom'));new IntersectionObserver(([e])=>{f=e.isIntersecting;m()},{rootMargin:'0px 0px -25% 0px'}).observe($('qris'))}
  let w=innerWidth;addEventListener('resize',()=>{if(innerWidth!=w){w=innerWidth;risultato()}});condividi('Con chi sei più d’accordo? Il test sui programmi dei partiti italiani')})().catch(async e=>{console.error(e);if(await riparti(e))return;$('stato').textContent='Le domande non si sono caricate. Prova a ricaricare la pagina.'});
