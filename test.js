// «Con chi sei più d'accordo?»: le stesse domande di «Chi propone cosa» (dati/posizioni.json). Si confrontano solo le domande con un sì o un no da
// entrambe le parti; peso 1, +1 se il tema e' tra quelli scelti, +1 se la domanda ha la stella. Le posizioni «in parte o a condizioni» si mostrano ma
// non contano. Sotto MINIMO domande in comune il partito non entra in classifica e con meno di PARTITI in classifica il risultato non si mostra. Nulla viene salvato ne' esce dalla pagina.
const MINIMO=5,PARTITI=6,R={},W={},T={},ORDINE=['fdi','pd','m5s','fi','lega','avs','fn','az','iv','pe','nm'];let J,N=0;
const temaDi=q=>J.temi.findIndex(t=>t.domande.some(d=>d.q==q)),pos=(p,q)=>J.posizioni.find(x=>x.partito==p&&x.domanda==q),peso=q=>1+(T[temaDi(q)]?1:0)+(W[q]?1:0),detto=r=>r=='si'?'sì':r=='no'?'no':r=='cond'?'sì, ma solo in parte o a certe condizioni':'nessuna posizione trovata';
const testo=d=>d.testo.replace(/ \(«sì» =.*$/,'');                               // la precisazione tra parentesi serve a chi raccoglie le posizioni, non a chi risponde
function domande(){
  const sc=el('div',null,'card qscelta'),g=el('div',null,'gr');g.setAttribute('role','group');g.setAttribute('aria-label','Argomenti che contano di più');
  g.append(...J.temi.map((t,i)=>{const b=el('button',t.t);b.type='button';b.setAttribute('aria-pressed','false');b.onclick=()=>{T[i]=!T[i];b.setAttribute('aria-pressed',T[i]);risultato()};return b}));
  sc.append(el('h2','Quali argomenti contano di più per te?'),el('p','È facoltativo. Le domande degli argomenti scelti pesano di più; con la stella puoi segnare anche le singole domande.','m'),g);let k=0;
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
  const box=$('qmezzo'),x=Q[QI],n=Object.keys(R).length,k=classifica().ok.length,pronto=k>=PARTITI;$('qtac').replaceChildren(...Q.map((y,i)=>el('i',null,(R[y.d.q]?'si ':viste.has(y.d.q)?'sa ':'')+(i==QI?'ora':''))));$('qind').disabled=QI<=0;$('qris2').hidden=!pronto||!x;$('qsn').textContent=x?`${QI+1} di ${Q.length}`:'Fine delle domande';
  const c=el('div',null,'qcarta');
  if(QI==0&&!viste.size&&!Object.keys(R).length&&!mostra.temi){const g=el('div',null,'gr');g.append(...J.temi.map((t,i)=>{const b=el('button',t.t);b.type='button';b.setAttribute('aria-pressed',!!T[i]);b.onclick=()=>{document.querySelectorAll('.qscelta .gr button')[i].click();b.setAttribute('aria-pressed',!!T[i])};return b}));const h=el('h2','Quali argomenti contano di più per te?');h.id='qstit';h.tabIndex=-1;const v=el('button','Avanti','grande');v.type='button';v.onclick=()=>{mostra.temi=true;mostra(1)};$('qsn').textContent='Prima di iniziare';$('qtac').replaceChildren();c.append(h,el('p','Le domande degli argomenti scelti pesano di più. È facoltativo.','m'),g,v)}
  else if(x){const h=el('h2',testo(x.d));h.id='qstit';h.tabIndex=-1;const b=el('div',null,'qdue');[['si','Sì'],['no','No']].forEach(([v,s])=>{const y=el('button',s,'q'+v);y.type='button';y.setAttribute('aria-pressed',R[x.d.q]==v);y.onclick=()=>rispondi(v);b.append(y)});
    const a=el('button','Salta','qsalta'),st=el('button');a.type=st.type='button';a.onclick=()=>rispondi('');const m=()=>{st.textContent=W[x.d.q]?'★ Conta di più':'☆ Conta di più';st.setAttribute('aria-pressed',!!W[x.d.q])};m();st.onclick=()=>{x.li.querySelector('.qstella').click();m()};const e=el('div',null,'qaltro');e.append(a,st);c.append(el('p',x.t,'qtem'),h,b,e)}
  else{const h=el('h2',pronto?'Hai finito':'Servono altre risposte');h.id='qstit';h.tabIndex=-1;const v=el('button',pronto?'Vedi il risultato':'Torna alle domande saltate','grande');v.type='button';v.onclick=pronto?alRisultato:()=>{QI=Math.max(0,Q.findIndex(y=>!R[y.d.q]));mostra(-1)};c.append(h,el('p',pronto?`Hai risposto a ${n} domande su ${Q.length}. Puoi tornare indietro e cambiare idea.`:manca(n,k),'m'),v)}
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
const manca=(n,k)=>'Il risultato compare quando almeno sei partiti hanno cinque domande in comune con te, di solito dopo una decina di risposte.'+(n?` Per ora hai dato ${quanti(n,'risposta','risposte')} e ${k>1?`i partiti confrontabili sono ${k}`:k?'il partito confrontabile è uno solo':'nessun partito è ancora confrontabile'}.`:'');
function classifica(){
  const D=Object.entries(R),L=ORDINE.map(p=>{let a=0,t=0,u=0,n=0;const det=D.map(([q,v])=>{const y=pos(p,q),r=y?.posizione||'nd';if(r=='si'||r=='no'){const w=peso(q);t+=w;n++;if(r==v){a+=w;u++}}return{q,v,r}});return{p,det,n,u,pc:t?Math.round(100*a/t):0}});
  return{ok:L.filter(x=>x.n>=MINIMO).sort((a,b)=>b.pc-a.pc||b.n-a.n),pochi:L.filter(x=>x.n<MINIMO)}}
// il corpo dell'immagine da salvare: i primi tre come nella pagina, gli altri con le barre
async function classificaInCartolina({x,W,M,scrivi,arco,riga,simbolo},y,ok){
  const l=(W-2*M)/3,cy=y+156,su=-Math.PI/2,nome=(p,px,peso,max)=>{x.font=`${peso} ${px}px ${getComputedStyle(document.body).fontFamily}`;return P[p][x.measureText(P[p][0]).width>max?1:0]};
  for(const [i,q] of ok.slice(0,3).entries()){const X=M+l*(i+.5);arco('--trk',X,cy,98,0,7,22);arco(colore(q.p),X,cy,98,su,su+2*Math.PI*q.pc/100,22);await simbolo(q.p,X,cy,118);
    scrivi(q.pc+'%',X,cy+196,{px:78,p:600,f:'--serif',al:'center'});scrivi(nome(q.p,31,600,l-10),X,cy+242,{px:31,p:600,al:'center'});scrivi(`d’accordo ${quanti(q.u,'volta','volte')} su ${q.n}`,X,cy+280,{px:26,c:'--mut',al:'center'})}
  y=cy+346;scrivi('Gli altri partiti',M,y,{px:36,p:600,f:'--serif'});scrivi('volte d’accordo',W-M,y,{px:24,c:'--mut',al:'right'});y+=22;
  for(const q of ok.slice(3)){const c=y+34;await simbolo(q.p,M+22,c,44);scrivi(nome(q.p,30,400,340),M+62,c+10,{px:30});riga('--trk',478,860,c,22);riga(colore(q.p),478,478+382*q.pc/100,c,22);scrivi(q.pc+'%',962,c+11,{px:32,p:600,al:'right'});scrivi(`${q.u} su ${q.n}`,W-M,c+10,{px:27,c:'--mut',al:'right'});y+=66}
  return y+22}
function risultato(){
  const n=Object.keys(R).length,box=$('qris'),fatte=document.querySelectorAll('.qd.fatta,.qd.saltata').length;
  document.querySelectorAll('.qtema').forEach(s=>{const a=s.querySelectorAll('.qd').length,f=s.querySelectorAll('.qd.fatta,.qd.saltata').length;s.querySelector('.qconta').textContent=`${f} di ${a}`;s.classList.toggle('finito',a==f)});
  $('qfatte').textContent=fatte;$('qriemp').style.width=100*fatte/N+'%';const {ok,pochi}=classifica(),pronto=ok.length>=PARTITI;$('qvai').disabled=!pronto;$('qvai').textContent=pronto?'Vedi il risultato ↓':'Servono altre risposte';
  if(!pronto){box.replaceChildren(el('p',manca(n,ok.length),'m'));return}
  const aperti=new Set([...box.querySelectorAll('details[open]')].map(d=>d.dataset.p));
  // vicini al primo: quelli che una sola risposta diversa potrebbe mettere davanti (il peso di una domanda, su quelle in comune). Nominarne uno solo direbbe troppo
  const pari=ok.filter(x=>ok[0].pc-x.pc<=100/Math.min(x.n,ok[0].n)),t=el('div',null,'testa'),h=el('div'),b=el('button','Salva immagine');b.type='button';
  const nomi=pari.slice(0,3).map(x=>conArticolo('di',x.p)),frase=pari.length>3?'Più partiti hanno posizioni vicine alle tue':pari.length>1?`Le posizioni più vicine alle tue sono quelle ${nomi.slice(0,-1).join(', ')} e ${nomi.at(-1)}`:`Sei più d’accordo ${conArticolo('con',pari[0].p)}`,
    vicini=pari.length>1?`Tra ${'i primi '+(pari.length>3?pari.length:pari.length==2?'due':'tre')} la differenza è piccola: una sola risposta diversa può cambiare l’ordine.`:'';
  h.append(el('p',`In base alle tue ${n} risposte`,'m'),el('h2',frase),...(vicini?[el('p',vicini)]:[]));t.append(h,b);const podio=el('div',null,'qpodio');podio.append(...ok.slice(0,3).map(x=>{const d=el('div'),a=el('span',null,'qan');a.style.setProperty('--p',x.pc);a.style.setProperty('--c',colore(x.p));a.append(logo(P[x.p][0],colore(x.p)));d.append(a,el('b',x.pc+'%'),el('span',P[x.p][0]),el('small',`d’accordo ${quanti(x.u,'volta','volte')} su ${x.n}`,'m'));return d}));const sp=el('p',`La percentuale tiene conto solo delle domande su cui sia tu sia il partito avete detto un sì o un no. Accanto al nome trovi quante volte siete d’accordo. Apri un partito per vedere il confronto domanda per domanda.`,'m');
  const el_=ok.map(x=>{const d=el('details',null,'qr'),s=el('summary'),u=el('ul');d.dataset.p=x.p;d.open=aperti.has(x.p);s.append(logo(P[x.p][0],colore(x.p)),el('span',P[x.p][0]),el('small',`${x.u} su ${x.n}`),el('b',x.pc+'%'),(()=>{const b=el('i',null,'qb'),i=el('i');i.style.cssText=`width:${x.pc}%;background:${colore(x.p)}`;b.append(i);return b})());
    x.det.forEach(({q,v,r})=>{const y=pos(x.p,q),dq=J.temi.flatMap(t=>t.domande).find(z=>z.q==q),li=el('li',null,r==v?'si':r=='si'||r=='no'?'no':'nd');li.append(el('i',r==v?'✓':r=='si'||r=='no'?'✕':'–'),el('span',`${dq.nome}: tu ${detto(v)}, ${P[x.p][1]} ${detto(r)}. `));if(y?.url){const a=el('a','Fonte');a.href=y.url;a.target='_blank';a.rel='noopener';li.append(a)}u.append(li)});d.append(s,u);return d});
  const z=el('button','Ricomincia');z.type='button';z.onclick=()=>{[R,W,T].forEach(o=>Object.keys(o).forEach(k=>delete o[k]));viste.clear();mostra.temi=false;domande();schede();risultato();$('qgioco').scrollIntoView()};
  box.replaceChildren(t,podio,sp,...el_,...(pochi.length?[el('p',`Con meno di cinque domande in comune, e quindi fuori dalla classifica: ${pochi.map(x=>P[x.p][0]).join(', ')}.`,'m')]:[]),z);
  pulsantiCartolina(b,'con-chi-sono-d-accordo','Con chi sono più d’accordo?',()=>({scheda:'rosa',sopra:'Con chi sono più d’accordo?',titolo:frase.replace(/^Sei/,'Sono').replace('alle tue','alle mie'),sotto:`Ho risposto a ${quanti(n,'domanda','domande')} su ${N} del test sui programmi dei partiti.`,corpo:(k,y)=>classificaInCartolina(k,y,ok),
    note:`${vicini?vicini+' ':''}La percentuale conta solo le domande su cui sia io sia il partito diciamo sì o no${Object.keys(R).some(q=>peso(q)>1)?'; quelle che ho segnato come importanti pesano di più':''}. Non è un consiglio di voto. Simboli dei partiti: autori e licenze in fondo alla pagina del test.`,dove:'angrisanidj.github.io/modello-italia/test.html'}))}
(async()=>{
  const r=await fetch('dati/posizioni.json',{cache:'no-cache'});if(!r.ok)throw new Error('posizioni '+r.status);J=await r.json();await caricaLoghi;crediti($('loghi'),x=>x.oggi);N=J.temi.reduce((s,t)=>s+t.domande.length,0);
  document.querySelectorAll('.nq').forEach(e=>e.textContent=N);$('agg').textContent=pre('al',lungo(J.aggiornato));{const f=ORDINE.filter(p=>J.posizioni.filter(x=>x.partito==p&&['si','no'].includes(x.posizione)).length<MINIMO).map(p=>conArticolo('',p));if(f.length)$('esclusi').textContent=` Per ora ${f.length>1?`${f.slice(0,-1).join(', ')} e ${f.at(-1)} non hanno`:`${f[0]} non ha`} abbastanza posizioni chiare per entrarci.`}$('stato').hidden=true;$('tutto').hidden=false;domande();schede();comandiSchede();risultato();
  $('qvai').onclick=()=>{$('qris').scrollIntoView({block:'start'});$('qris').focus({preventScroll:true})};
  // la barra con l'avanzamento sta in basso solo mentre si scorrono le domande
  if('IntersectionObserver' in window){let d=false,f=false;const m=()=>{$('qbarra').classList.toggle('vis',d&&!f);document.body.classList.toggle('qconbarra',d&&!f)};new IntersectionObserver(([e])=>{d=e.isIntersecting;m()},{rootMargin:'0px 0px -35% 0px'}).observe($('qdom'));new IntersectionObserver(([e])=>{f=e.isIntersecting;m()},{rootMargin:'0px 0px -25% 0px'}).observe($('qris'))}
  let w=innerWidth;addEventListener('resize',()=>{if(innerWidth!=w){w=innerWidth;risultato()}});condividi('Con chi sei più d’accordo? Il test sui programmi dei partiti italiani')})().catch(async e=>{console.error(e);if(await riparti(e))return;$('tutto').classList.add('guasto');$('stato').textContent='Le domande non si sono caricate. Prova a ricaricare la pagina.'});
