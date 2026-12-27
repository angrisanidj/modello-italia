// «Chi propone cosa»: una riga per tema, una colonna per partito. Ogni simbolo apre la frase originale con la fonte
let TEMI;   // temi e domande stanno in dati/posizioni.json, con le posizioni
const ORD=['fdi','lega','fi','nm','fn','az','iv','pe','pd','m5s','avs'],SEG={si:['✓','Favorevole'],no:['✕','Contrario'],cond:['~','Favorevole, ma solo in parte o a certe condizioni'],nd:['–','Nessuna posizione trovata']},NAT={programma:'Programma',bozza:'Bozza o documento preparatorio',manifesto:'Manifesto'};
const segno=p=>{const i=el('i',SEG[p][0],'seg '+(p=='cond'?'mezzo':p));i.style.fontStyle='normal';return i};let D,T='',C='',COAL={},aperta=null;
function dettaglio(p,k,nome){
  const r=D.find(x=>x.partito==p&&x.domanda==k)||{posizione:'nd'},d=el('div',null,'det'),c=el('p',null,'cap');c.append(segno(r.posizione),logo(P[p][0],P[p][2]),`${P[p][0]}: ${nome}`);d.style.width=$('griglia').clientWidth+'px';
  if(r.posizione=='nd'){d.replaceChildren(c,el('p','Non abbiamo trovato una frase del 2026 abbastanza chiara. Non vuol dire che il partito sia contrario.','m'));return d}
  const f=el('p',null,'m'),a=el('a',r.fonte||'Fonte');a.href=r.url;a.target='_blank';a.rel='noopener';f.append(a,`, ${lungo(r.data)}.`);const n=[r.condizione?`Favorevole, ma ${r.condizione}.`:'',r.nota||''].filter(Boolean).join(' ').replace(/'/g,'’');
  d.replaceChildren(c,el('blockquote',`«${r.citazione.replace(/[«“]/g,'“').replace(/[»”]/g,'”')}»`),...(n?[el('p',n)]:[]),f);return d}
// ---------- due partiti a confronto ----------
// si confrontano solo i si' e i no netti, come nel test; «in parte o a condizioni» e «nessuna posizione» restano a parte
let DUE=['fdi','pd'];
function confronto(){
  $('dsc').replaceChildren(...ORD.map(p=>{const b=el('button',null,'dsim');b.type='button';b.append(logo(P[p][0],P[p][2]),el('span',P[p][1]));b.title=P[p][0];b.setAttribute('aria-pressed',DUE.includes(p));b.onclick=()=>{DUE=DUE.includes(p)?DUE.filter(x=>x!=p):[...DUE.slice(-1),p];confronto();$('dsc').children[ORD.indexOf(p)].focus({preventScroll:true})};return b}));
  const box=$('dris');if(DUE.length<2){box.replaceChildren(el('p',DUE.length?`Scegli un altro partito da confrontare ${conArticolo('con',DUE[0])}.`:'Scegli due partiti.','m'));return}
  const [a,b]=DUE,pos=(p,q)=>D.find(o=>o.partito==p&&o.domanda==q)?.posizione||'nd',G={si:[],no:[],altro:[]},netto=x=>x=='si'||x=='no';
  TEMI.forEach(([,q])=>Object.entries(q).forEach(([k,n])=>{const x=pos(a,k),y=pos(b,k);G[netto(x)&&netto(y)?x==y?'si':'no':'altro'].push([k,n,x,y])}));
  const tot=G.si.length+G.no.length,h=el('h3',tot?G.si.length?`Stessa posizione in ${quanti(G.si.length,'tema','temi')} su ${tot}`:`Nessuna posizione in comune su ${quanti(tot,'tema','temi')}`:'Nessun tema su cui confrontarli'),br=el('div',null,'dbar');br.setAttribute('aria-hidden','true');
  [['si',G.si.length],['no',G.no.length]].forEach(([c,n])=>{if(n){const i=el('i',null,c);i.style.flex=n;br.append(i)}});
  const parte=(t,k)=>{if(!G[k].length)return[];const s=el('div',null,'dgr'),c=el('div',null,'driga dcapo');c.append(el('b',`${t} (${G[k].length})`),...[a,b].map(p=>{const l=logo(P[p][0],P[p][2]);l.title=P[p][0];return l}));s.append(c,...G[k].map(([q,n,x,y])=>{const r=el('div',null,'driga');r.append(el('span',n));let ap=null;[[a,x],[b,y]].forEach(([p,v])=>{const u=el('button',null,'pos');u.type='button';u.append(segno(v));u.setAttribute('aria-label',`${P[p][0]}, ${n}: ${SEG[v][1]}`);u.setAttribute('aria-expanded',false);u.onclick=()=>{r.querySelectorAll('.pos').forEach(e=>e.setAttribute('aria-expanded',false));r.querySelector('.det')?.remove();if(ap==p){ap=null;return}ap=p;u.setAttribute('aria-expanded',true);const d=dettaglio(p,q,n);d.style.width='';r.append(d)};r.append(u)});return r}));return[s]};
  box.replaceChildren(h,el('p',`${P[a][0]} e ${P[b][0]}. ${tot?`Contano solo i temi in cui entrambi hanno detto un sì o un no netto. ${G.altro.length?(G.altro.length==1?'Un altro tema non si può':`Altri ${G.altro.length} temi non si possono`)+' confrontare.':''}`:''}`,'m'),br,...parte('D’accordo','si'),...parte('In disaccordo','no'),...(G.altro.length?[(()=>{const d=el('details');d.append(el('summary',`Non confrontabili (${G.altro.length})`),...parte('Almeno uno dei due non ha detto né un sì né un no netto','altro'));return d})()]:[]))}
// le coalizioni sono quelle di oggi (dati/scenari.json); chi corre da solo sta insieme. Sul telefono undici colonne non entrano: con «Tutti» la tabella diventa un elenco (sfilata), un tema alla volta con chi e' a favore e chi e' contrario
const GRUPPI=[['','Tutti'],['cdx','Centrodestra'],['csx','Campo Largo'],['soli','Fuori dalle coalizioni']],dentro=p=>!C||(C=='soli'?!COAL.cdx.includes(p)&&!COAL.csx.includes(p):COAL[C].includes(p));
// pulsanti; sul telefono una tendina, perche' niente deve scorrere di lato
const comando=(box,voci,scelto,f)=>{if(entro(560)){let s=box.querySelector('select');if(!s){s=el('select');s.setAttribute('aria-labelledby',box.getAttribute('aria-labelledby'));box.replaceChildren(s)}scelta(s,voci,scelto);s.onchange=()=>f(s.value);return}
  box.replaceChildren(...voci.map(([k,t],i)=>{const b=el('button',t);b.type='button';b.setAttribute('aria-pressed',k==scelto);b.onclick=()=>{f(k);box.children[i]?.focus({preventScroll:true})};return b}))};
function griglia(){
  const V=ORD.filter(dentro);comando($('co'),GRUPPI,C,k=>{C=k;aperta=null;griglia()});
  comando($('te'),[['','Tutti'],...TEMI.map(([t])=>[t,t])],T,k=>{T=k;aperta=null;griglia()});
  if(aElenco(V.length)){sfilata(V);return}
  const t=el('table',null,'griglia'),h=el('tr');h.append(el('th','Tema'));V.forEach(p=>{const x=el('th');x.append(logo(P[p][0],P[p][2]),P[p][1]);x.title=P[p][0];h.append(x)});const a=el('thead');a.append(h);const b=el('tbody');
  TEMI.filter(([x])=>!T||x==T).forEach(([x,q])=>{const s=el('tr',null,'sez'),z=el('th',x);s.append(z);const v=el('td');v.colSpan=V.length;s.append(v);b.append(s);
    Object.entries(q).forEach(([k,n])=>{const r=el('tr');r.append(el('th',n));V.forEach(p=>{const y=D.find(o=>o.partito==p&&o.domanda==k),c=el('td'),u=el('button',null,'pos'),pos=y?.posizione||'nd';u.type='button';u.append(segno(pos));u.setAttribute('aria-label',`${P[p][0]}, ${n}: ${SEG[pos][1]}`);u.setAttribute('aria-expanded',aperta==p+k);
      u.onclick=()=>{const era=aperta==p+k;b.querySelectorAll('[aria-expanded=true]').forEach(e=>e.setAttribute('aria-expanded',false));b.querySelector('.rdet')?.remove();aperta=era?null:p+k;if(era)return;u.setAttribute('aria-expanded',true);
        const q=el('tr',null,'rdet'),z=el('td');z.colSpan=V.length+1;z.setAttribute('aria-live','polite');z.append(dettaglio(p,k,n));q.append(z);r.after(q);z.scrollIntoView({block:'nearest',inline:'nearest'})};c.append(u);r.append(c)});b.append(r)})});
  t.append(a,b);t.style.minWidth=250+55*V.length+'px';$('griglia').replaceChildren(t);intera()}
// l'elenco prende il posto della tabella sul telefono e ovunque la tabella non entri: niente deve scorrere di lato
function aElenco(n){return entro(560)||$('griglia').clientWidth<250+55*n}
// l'elenco: per ogni tema i simboli di chi e' a favore, di chi lo e' in parte e di chi e' contrario. Ogni simbolo apre la frase, come i segni della tabella
function sfilata(V){
  const f=el('div',null,'sfil');TEMI.filter(([x])=>!T||x==T).forEach(([x,q])=>{f.append(el('h3',x,'sfh'));
    Object.entries(q).forEach(([k,n])=>{const s=el('div',null,'sft'),g={si:[],cond:[],no:[],nd:[]};V.forEach(p=>g[D.find(o=>o.partito==p&&o.domanda==k)?.posizione||'nd'].push(p));s.append(el('b',n));
      [['si','A favore'],['cond','In parte'],['no','Contrari']].forEach(([z,t])=>{if(!g[z].length)return;const r=el('div',null,'sfr'),c=el('span',null,'sfc'),l=el('span',null,'sfl');c.append(segno(z),z=='no'&&g[z].length==1?'Contrario':t);
        l.append(...g[z].map(p=>{const u=el('button',null,'pos');u.type='button';u.append(logo(P[p][0],P[p][2]));u.title=P[p][0];u.setAttribute('aria-label',`${P[p][0]}, ${n}: ${SEG[z][1]}`);u.setAttribute('aria-expanded',aperta==p+k);
          u.onclick=()=>{const era=aperta==p+k;f.querySelectorAll('[aria-expanded=true]').forEach(e=>e.setAttribute('aria-expanded',false));f.querySelector('.det')?.remove();aperta=era?null:p+k;if(era)return;u.setAttribute('aria-expanded',true);const d=dettaglio(p,k,n);d.style.width='';d.setAttribute('aria-live','polite');r.after(d);d.scrollIntoView({block:'nearest'})};return u}));r.append(c,l);s.append(r)});
      if(g.nd.length)s.append(el('p',`Nessuna posizione trovata: ${g.nd.map(p=>P[p][1]).join(', ')}.`,'sfn'));f.append(s)})});
  $('griglia').replaceChildren(f);$('griglia').classList.remove('intera')}
// se la tabella non scorre di lato l'intestazione puo' restare ferma in alto (programmi.css, .intera)
function intera(){const g=$('griglia'),t=g.querySelector('table');if(t)g.classList.toggle('intera',parseFloat(t.style.minWidth)<=g.clientWidth);const d=g.querySelector('.rdet .det');if(d){d.style.width=0;d.style.width=g.clientWidth+'px'}}
// girando il telefono la frase aperta resta aperta, anche se la tabella diventa elenco o il contrario
addEventListener('resize',()=>{if(!D)return;const g=$('griglia');if(!!$('co').querySelector('select')==entro(560)&&!g.querySelector('table')==aElenco(ORD.filter(dentro).length)){intera();return}
  const a=aperta;griglia();if(a){aperta=null;g.querySelector('.pos[aria-expanded=true]')?.click()}});
(async()=>{
  const r=await fetch('dati/posizioni.json',{cache:'no-cache'});if(!r.ok)throw new Error(r.status);const J=await r.json(),sc=await(await fetch('dati/scenari.json',{cache:'no-cache'})).json();COAL=sc.scenari[sc.base].coalizioni;await caricaLoghi;crediti($('loghi'),x=>x.oggi);D=J.posizioni;$('agg').textContent=pre('al',lungo(J.aggiornato));TEMI=J.temi.map(t=>[t.t,Object.fromEntries(t.domande.map(d=>[d.q,d.nome]))]);$('stato').hidden=true;$('tutto').hidden=false;griglia();confronto();
  $('doc').replaceChildren(...J.documenti.map(x=>{const d=el('div'),a=el('a',x.titolo.replace(/'/g,'’'));a.href=x.url;a.target='_blank';a.rel='noopener';const s=el('strong',x.partito=='campo_largo'?'Campo Largo':P[x.partito][0]),p=el('p'),q=el('p',`${NAT[x.natura]||x.natura}, ${lungo(x.data)}`,'m');p.append(a);d.append(s,p,q);return d}),(()=>{const d=el('div');d.append(el('strong','Fratelli d’Italia, Lega, Forza Italia, Noi Moderati, Italia Viva e +Europa'),el('p','Non abbiamo trovato un loro programma per il 2027: le posizioni vengono da interventi e interviste.','m'));return d})());
  condividi('I programmi dei partiti: chi propone cosa')})().catch(async e=>{console.error(e);if(await riparti(e))return;$('tutto').classList.add('guasto');$('stato').textContent='I dati non si sono caricati. Prova a ricaricare la pagina.'});
