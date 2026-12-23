// «Chi propone cosa»: una riga per tema, una colonna per partito. Ogni simbolo apre la frase originale con la fonte
let TEMI;   // temi e domande stanno in dati/posizioni.json, con le posizioni
const ORD=['fdi','lega','fi','nm','fn','az','iv','pe','pd','m5s','avs'],SEG={si:['✓','Favorevole'],no:['✕','Contrario'],cond:['~','Favorevole, in parte o a condizioni'],nd:['–','Nessuna posizione trovata']},NAT={programma:'Programma',bozza:'Bozza o documento preparatorio',manifesto:'Manifesto'};
const segno=p=>{const i=el('i',SEG[p][0],'seg '+(p=='cond'?'mezzo':p));i.style.fontStyle='normal';return i};let D,T='',aperta=null;
function dettaglio(p,k,nome){
  const r=D.find(x=>x.partito==p&&x.domanda==k),d=el('div',null,'det'),c=el('p',null,'cap');c.append(segno(r.posizione),logo(P[p][0],P[p][2]),`${P[p][0]}: ${nome}`);d.style.width=$('griglia').clientWidth+'px';
  if(r.posizione=='nd'){d.replaceChildren(c,el('p','Non abbiamo trovato una frase del 2026 abbastanza chiara. Non vuol dire che il partito sia contrario.','m'));return d}
  const f=el('p',null,'m'),a=el('a',r.fonte||'Fonte');a.href=r.url;a.target='_blank';a.rel='noopener';f.append(a,`, ${lungo(r.data)}.`);const n=[r.condizione?`Favorevole, ${r.condizione}.`:'',r.nota||''].filter(Boolean).join(' ');
  d.replaceChildren(c,el('blockquote',`«${r.citazione.replace(/[«“]/g,'“').replace(/[»”]/g,'”')}»`),...(n?[el('p',n)]:[]),f);return d}
function griglia(){
  $('te').replaceChildren(...[['','Tutti'],...TEMI.map(([t])=>[t,t])].map(([k,t])=>{const b=el('button',t);b.type='button';b.setAttribute('aria-pressed',k==T);b.onclick=()=>{T=k;aperta=null;griglia()};return b}));
  const t=el('table',null,'griglia'),h=el('tr');h.append(el('th','Tema'));ORD.forEach(p=>{const x=el('th');x.append(logo(P[p][0],P[p][2]),P[p][1]);x.title=P[p][0];h.append(x)});const a=el('thead');a.append(h);const b=el('tbody');
  TEMI.filter(([x])=>!T||x==T).forEach(([x,q])=>{const s=el('tr',null,'sez'),z=el('th',x);s.append(z);const v=el('td');v.colSpan=ORD.length;s.append(v);b.append(s);
    Object.entries(q).forEach(([k,n])=>{const r=el('tr');r.append(el('th',n));ORD.forEach(p=>{const y=D.find(o=>o.partito==p&&o.domanda==k),c=el('td'),u=el('button',null,'pos'),pos=y?.posizione||'nd';u.type='button';u.append(segno(pos));u.setAttribute('aria-label',`${P[p][0]}, ${n}: ${SEG[pos][1]}`);u.setAttribute('aria-expanded',aperta==p+k);
      u.onclick=()=>{const era=aperta==p+k;b.querySelectorAll('[aria-expanded=true]').forEach(e=>e.setAttribute('aria-expanded',false));b.querySelector('.rdet')?.remove();aperta=era?null:p+k;if(era)return;u.setAttribute('aria-expanded',true);
        const q=el('tr',null,'rdet'),z=el('td');z.colSpan=ORD.length+1;z.setAttribute('aria-live','polite');z.append(dettaglio(p,k,n));q.append(z);r.after(q);z.scrollIntoView({block:'nearest',inline:'nearest'})};c.append(u);r.append(c)});b.append(r)})});
  t.append(a,b);$('griglia').replaceChildren(t)}
(async()=>{
  const r=await fetch('dati/posizioni.json',{cache:'no-cache'});if(!r.ok)throw new Error(r.status);const J=await r.json();await caricaLoghi;crediti($('loghi'),x=>x.oggi);D=J.posizioni;$('agg').textContent=lungo(J.aggiornato);TEMI=J.temi.map(t=>[t.t,Object.fromEntries(t.domande.map(d=>[d.q,d.nome]))]);$('stato').hidden=true;$('tutto').hidden=false;griglia();
  $('doc').replaceChildren(...J.documenti.map(x=>{const d=el('div'),a=el('a',x.titolo);a.href=x.url;a.target='_blank';a.rel='noopener';const s=el('strong',x.partito=='campo_largo'?'Centrosinistra':P[x.partito][0]),p=el('p'),q=el('p',`${NAT[x.natura]||x.natura}, ${lungo(x.data)}`,'m');p.append(a);d.append(s,p,q);return d}),(()=>{const d=el('div');d.append(el('strong','Fratelli d’Italia, Lega, Forza Italia, Noi Moderati, Italia Viva e +Europa'),el('p','Non abbiamo trovato un programma proprio per il 2027: le posizioni vengono da interventi e interviste.','m'));return d})());
  condividi('I programmi dei partiti: chi propone cosa')})().catch(async e=>{console.error(e);if(await riparti(e))return;$('stato').textContent='I dati non si sono caricati. Prova a ricaricare la pagina.'});
