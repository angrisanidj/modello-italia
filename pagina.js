// pagina principale: legge dati/pubblico.json e disegna previsione, medie, prova sul passato e ricostruzione
if('scrollRestoration' in history)history.scrollRestoration='manual';
const FONTE='Modello di Daniele Angrisani · sondaggi: doppiacifra (CC BY-NC 4.0)';
const gruppo=(box,voci,scelto,f)=>box.replaceChildren(...voci.map(([k,t],i)=>{const b=el('button',t);b.type='button';b.setAttribute('aria-pressed',k==scelto);b.onclick=()=>{f(k);box.children[i].focus()};return b}));
const salva=(id,nome,dati)=>{const b=$(id);conIcona(b,'scarica');const fa=()=>{const [t,s,x]=dati();return[t,s,x,`${FONTE} · dati ${pre('al',lungo(J.oggi))}`]};b.onclick=async()=>{b.disabled=true;try{await salvaImmagine(nome,...fa())}catch(e){console.error(e);mostraEsito(b,'Non riuscito')}b.disabled=false};pulsanteCopia(b,'Copia immagine',()=>immagine(...fa()))};
const inFrase=k=>k=='csx'?B[k][0]:B[k][0].toLowerCase();   // «Campo Largo» e' un nome proprio, «centrodestra» no
const NOMI=Object.fromEntries(Object.entries(P).map(([k,v])=>[k,v[1]])),blocco=k=>B[k]?.[0]||P[k]?.[0]||(k=='altri'?'Altri':k);
const con=(c,t)=>{const s=el('span',null,'con'),i=el('i',null,'pt');i.style.setProperty('--c',c);s.append(i,t);return s};
// perche' il premio non scatta: a e b sono le simulazioni su 100 dei due motivi. Quello che non capita mai non si elenca
const motivi=(a,b)=>{const s=n=>`(${quanti(n,'simulazione','simulazioni')} su 100)`,x='nessuna coalizione arriva al 42%',y='la coalizione più votata non è la stessa nelle due Camere';
  return a&&b?`Quando il premio non scatta, i motivi più frequenti sono due: ${x} ${s(a)} oppure ${y} (${b} su 100). `:a||b?`Quando il premio non scatta, il motivo è quasi sempre uno solo: ${a?x:y} ${s(a||b)}. `:''};
const su=n=>n==1?'una simulazione':`${n} simulazioni`;
let J;const S={sc:'base',le:'180-2026',qu:'voto',per:'12',pg:null,n:20,ul:0,cs:null,mv:{}};
const dataDi=q=>q=='voto'?J.calendario.voto:J.calendario.ipotesi[q]?.data,vq=()=>J.giorni[S.qu]!=null?S.qu:Object.keys(J.giorni)[0];   // vq: la data scelta, o la prima se si guarda «se si votasse oggi»
// le leggi tra cui scegliere (dati/legge.json): nome nei comandi e nelle frasi. «Dimezzato» e' un esempio nostro di premio ridotto dalla Corte
const LEGGI={'180-2026':['In vigore','legge in vigore'],'premio-dimezzato':['Premio dimezzato (esempio)','premio dimezzato'],'senza-premio':['Senza premio','senza premio']},conPremio=()=>J.legge[S.le].premio;
const breveData=d=>gm(d,{day:'numeric',month:'long'}),nomeData=q=>q=='oggi'?'Se si votasse oggi':q=='voto'?gm(J.calendario.voto,{day:'numeric',month:'long'}):'Scadenza naturale';
const seg=(d,k=1)=>Math.abs(d)<.5/10**k?num(0,k):(d>0?'+':'−')+num(Math.abs(d),k);
const ora=()=>J.risultati[`${S.sc}|${S.le}|${S.qu}`];

// ---------- cambiare ipotesi ----------
// dati/pubblico.json ha i risultati di tutte le ipotesi (`cento`: quante simulazioni su 100 vanno a Campo Largo, nessuno, centrodestra) ma le cento simulazioni solo di quella
// di partenza: le altre stanno in dati/ipotesi, un file per ogni alleanza, e si scaricano quando servono. S cambia solo dopo, cosi' la pagina non mostra mai mezza ipotesi
async function serve(o){
  const q=J.giorni[o.qu]!=null?o.qu:Object.keys(J.giorni)[0];if([o.qu,q].every(k=>J.risultati[`${o.sc}|${o.le}|${k}`].campione))return;
  const leggi=(u,c)=>fetch(u,{cache:c}).then(r=>{if(!r.ok)throw new Error(u+' '+r.status);return r.json()}),x=await leggi(`dati/ipotesi/${o.sc}.json?v=${J.impronta}`,'default');
  if(x.impronta!=J.impronta){const n=await leggi('dati/pubblico.json','reload');if(n.impronta!=x.impronta)throw new Error('ipotesi di un altro calcolo');J=n;TIPICI.clear();PROVA.fatti.clear()}   // la previsione e' stata aggiornata mentre la pagina era aperta
  Object.entries(x.campioni).forEach(([k,c])=>J.risultati[`${o.sc}|${k}`].campione??=c)}
const GUAI=el('p',null,'guai');GUAI.setAttribute('role','status');let giroIp=0,rifai=()=>previsione();
// o: che cosa cambia (sc, le, qu); dove: l'elemento toccato, che resta fermo sullo schermo mentre il resto si ridisegna
async function scegli(o,dove){
  const n={sc:S.sc,le:S.le,qu:S.qu,...o},io=++giroIp,prima=J,H=document.documentElement.classList,piano=setTimeout(()=>H.add('carica'),150);GUAI.remove();
  try{await serve(n)}catch(e){console.error(e);if(io==giroIp){ipotesi();document.querySelectorAll('.alle select').forEach(s=>s.value=S.sc);GUAI.textContent='I dati di questa ipotesi non si sono caricati: controlla la connessione e riprova.';dove.after(GUAI)}return}
  finally{clearTimeout(piano);if(io==giroIp)H.remove('carica')}
  if(io!=giroIp)return;const y=dove.getBoundingClientRect().top;Object.assign(S,n);if(o.qu)S.pg=null;J==prima?previsione():rifai();scrollBy({top:dove.getBoundingClientRect().top-y,behavior:'instant'})}
// un riquadro con un'ipotesi e le sue simulazioni su 100
const carta=(tag,t,d,f)=>{const b=el(tag,null,'err');b.append(el('b',t),el('span',d),el('i',null,'errb'),el('small'));if(f){b.type='button';b.onclick=f}return b},riempi=(b,n)=>mostraEsiti(b.children[2],b.children[3],n);

// ---------- cento simulazioni ----------
// ogni riga del campione: seggi di cdx e csx alla Camera e al Senato, e chi ha la maggioranza in tutte e due (o nessuno)
function esito(c){return c[4]=='n'?'nessuno':c[4]=='a'?'cdx':c[4]=='b'?'csx':'nessuno'}
const conLogo=k=>{const s=el('span',null,'cl');s.append(logo(P[k]?.[0]||k,colore(k)),el('span',P[k]?.[0]||k));return s};
function conta(R){const g={csx:[],nessuno:[],cdx:[]};R.campione.forEach((c,i)=>g[esito(c)].push(Object.assign(c,{i})));return g}
// la simulazione tipica di un esito: quella con i seggi, di coalizioni e liste nelle due Camere, piu' vicini alla mediana del suo gruppo. La mediana di tutte
// e cento cadrebbe quasi sempre su un pareggio, che e' l'esito piu' raro: con il premio i risultati stanno in due gruppi lontani
const riga=c=>[...c.slice(0,4),...c[5],...c[6]];
function tipica(v){const X=v.map(riga);return v[Motore.vicino(X,Motore.mediane(X))].i}
// l'esito da mostrare per primo: il piu' probabile, ma tra due coalizioni quasi alla pari quella avanti nei voti (dv: voti del Campo Largo meno centrodestra)
const vicini=2,dvDi=R=>R.distacco??R.coalizioni.csx.voti[0]-R.coalizioni.cdx.voti[0];
const ordineEsiti=(p,dv)=>['csx','cdx','nessuno'].sort((a,b)=>a!='nessuno'&&b!='nessuno'&&Math.abs(p.csx-p.cdx)<vicini&&dv?(a=='csx'?-dv:dv):p[b]-p[a]);
let PRIMA=null;                                                                  // dov'erano i punti prima dell'ultimo cambiamento: da li' si muovono verso il posto nuovo
const cento=x=>num(x)+'%';
// le cento simulazioni cadono al loro posto una alla volta, in ordine casuale tra le colonne, e i numeri salgono con loro. Una volta all'apertura, poi solo
// con il pulsante, che vale anche per chi ha chiesto meno movimento: in quel caso e' il lettore a volerlo
function scrutinio(){
  scrutinio.fine?.();const s=$('campo').querySelector('svg'),R=ora(),col=['csx','nessuno','cdx'],testi=[...s.querySelectorAll('.cp')],fini=testi.map(t=>t.textContent),punti=[...s.querySelectorAll('circle')],g=conta(R),per=col.map(k=>g[k].length);let i0=0;const file=per.map(n=>punti.slice(i0,i0+=n)),fila=per.flatMap((n,i)=>Array(n).fill(i));
  for(let i=fila.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[fila[i],fila[j]]=[fila[j],fila[i]]}
  const passo=20,volo=420,posto=[0,0,0],an=fila.map((c,i)=>file[c][posto[c]++].animate([{transform:'translateY(-46px)',opacity:0},{transform:'translateY(3px)',opacity:1,offset:.75},{transform:'none',opacity:1}],{duration:volo,delay:i*passo,easing:'ease-in',fill:'backwards'})),t0=performance.now();let vivo=true;
  const fine=scrutinio.fine=()=>{if(!vivo)return;vivo=false;scrutinio.fine=null;an.forEach(a=>a.cancel());testi.forEach((t,i)=>t.textContent=fini[i])};
  const giro=()=>{if(!vivo)return;const q=Math.floor((performance.now()-t0-volo*.75)/passo)+1,n=[0,0,0];fila.slice(0,Math.max(0,q)).forEach(c=>n[c]++);if(q>fila.length+8){fine();return}testi.forEach((t,i)=>t.textContent=q>=fila.length?fini[i]:n[i]);requestAnimationFrame(giro)};giro();setTimeout(fine,fila.length*passo+volo+600)}
function campo(R){
  const box=$('campo'),W=larga(box),st=W<640,g=conta(R),r=!st?7.5:W<440?4.6:6,p=!st?21:W<440?12.5:16,cp=W<310?31:W<440?35:st?46:W<760?58:66,cw=W/3,per=Math.max(4,Math.floor((cw-(st?10:40))/p)),alt=Math.max(...Object.values(g).map(v=>Math.ceil(v.length/per)));
  const pr={csx:R.maggioranza.csx||0,nessuno:R.nessuna||0,cdx:R.maggioranza.cdx||0},T=st?92:124,H=T+alt*p+6,s=sv('svg',{viewBox:`0 0 ${W} ${H}`,role:'img','aria-label':'Probabilità di avere la maggioranza. '+Object.entries(g).map(([k,v])=>`${k=='nessuno'?'Nessuna maggioranza':B[k][0]}: ${cento(pr[k])}`).join('; ')}),f=el('div',null,'g'),ora={W,n:{},p:{}},nascita=!PRIMA&&!calmo.matches,prima=PRIMA?.W==W&&!calmo.matches?PRIMA:null,voli=[];
  // all'inizio, e a ogni cambio di ipotesi, si mostra l'esito piu' probabile; se il lettore ne ha scelto uno resta quello
  const ip=[S.sc,S.le,S.qu].join();S.tip=Object.fromEntries(Object.entries(g).map(([k,v])=>[k,v.length?tipica(v):null]));S.quanti=Object.fromEntries(Object.entries(g).map(([k,v])=>[k,v.length]));
  if(S.ip!=ip){S.ip=ip;const q={csx:R.maggioranza.csx||0,cdx:R.maggioranza.cdx||0,nessuno:R.nessuna||0},k=S.gr&&g[S.gr].length?S.gr:ordineEsiti(q,dvDi(R)).find(k=>g[k].length);S.cs=S.tip[k]}
  Object.entries(g).forEach(([k,v],i)=>{const x0=i*cw+(i?st?6:20:0),n=sv('text',{x:x0,y:st?52:76,class:'cp'},cento(pr[k]));n.style.fill=B[k][1];n.style.fontSize=cp+'px';ora.n[k]=pr[k];ora.p[k]=[];
    s.append(sv('text',{x:x0,y:14,class:'cz'},k=='nessuno'?(st?'Nessuno':'Nessuna maggioranza'):B[k][0]),n,sv('text',{x:x0,y:st?73:101,class:'cq'},'di probabilità'));if(prima)contaFino(n,prima.n[k],pr[k],600,cento);
    v.sort((a,b)=>(a.i-b.i)*(k=='cdx'?-1:1)).forEach((c,j)=>{const x=x0+r+j%per*p,y=T+r+Math.floor(j/per)*p,q=sv('circle',{cx:x,cy:y,r,fill:B[k][1],'data-i':c.i});ora.p[k].push([x,y]);
      q.addEventListener('pointermove',e=>{if(e.pointerType=='mouse')fumetto(f,e,[k=='nessuno'?'Nessuna maggioranza':`Maggioranza al ${inFrase(k)}`,`Camera: Campo Largo ${c[1]}, centrodestra ${c[0]}`,`Senato: Campo Largo ${c[3]}, centrodestra ${c[2]}`,'Fai clic per vedere il Parlamento'],null)});q.addEventListener('pointerleave',()=>via(f));
      q.addEventListener('click',()=>{S.gr=null;S.cs=c.i;parlamento();const b=$('aula').getBoundingClientRect();if(b.top>innerHeight*.55)$('aula').scrollIntoView({block:b.height<innerHeight*.8?'end':'start'})});s.append(q);voli.push([q,k,j,x,y])})});
  f.append(s);box.replaceChildren(f);
  // chi resta nella stessa colonna scivola al suo posto; chi e' in piu' in una colonna vola in quella che ne ha di meno
  if(prima){const liberi=Object.keys(g).flatMap(k=>prima.p[k].slice(g[k].length).map(q=>[k,...q]));voli.forEach(([q,k,j,x,y],i)=>{const a=j<prima.p[k].length?[k,...prima.p[k][j]]:liberi.shift();if(!a||(a[0]==k&&a[1]==x&&a[2]==y))return;q.animate?.([{transform:`translate(${a[1]-x}px,${a[2]-y}px)`,fill:B[a[0]][1]},{transform:'none',fill:B[k][1]}],{duration:650,delay:a[0]==k?0:Math.min(300,i*6),easing:'cubic-bezier(.4,.1,.2,1)',fill:'backwards'})})}
  PRIMA=ora;parlamento();scrutinio.fine?.();if(nascita)scrutinio();
  const a=g.cdx.length,b=g.csx.length,n=g.nessuno.length,primo=a>b?'centrodestra':'Campo Largo',altro=a>b?'Campo Largo':'centrodestra';
  $('csc').textContent=`${J.scenari.scenari[S.sc].nome} · ${LEGGI[S.le][1]} · ${S.qu=='oggi'?'se si votasse oggi':'voto '+pre('il',lungo(dataDi(S.qu)))}`;
  $('csp').textContent=`${J.scenari.scenari[S.sc].nome}. ${J.scenari.scenari[S.sc].testo}`;                          // sul telefono la spiegazione delle alleanze sta qui, per far salire i numeri
  const V=votiPrevisti(R);$('cvo').innerHTML='<span>I voti previsti sono invece</span> '+(V.testa?`<span>circa il <b>${V.testa}</b> a testa${V.piu?`, con il ${V.piu} avanti di meno di un decimo di punto`:''}.</span>`:`<span>Campo Largo <b>${V.csx}</b></span> <span>Centrodestra <b>${V.cdx}</b></span>`)+(R.pari?' <span>In pratica sono alla pari: differenze di pochi decimi non contano.</span>':['csx','cdx'].every(k=>Math.abs(R.coalizioni[k].voti[0]-(R.maggioranza[k]||0))<3)?' <span>Voti e probabilità qui si somigliano per caso: misurano cose diverse.</span>':'');
  $('cat').textContent=n>=60?'Il risultato più probabile è un Parlamento senza maggioranza':Math.abs(a-b)<=6?'Testa a testa tra Campo Largo e centrodestra':Math.max(a,b)>=75?`Il ${primo} è nettamente avanti`:`Il ${primo} è avanti, ma il ${altro} può ancora vincere`;
  if(n<60&&Math.min(a,b)<=2&&Math.abs(a-b)>6)$('cat').textContent=`In pratica solo il ${primo} può avere la maggioranza, ma non è certo`}
const riassumi=R=>`Probabilità di avere la maggioranza in tutte e due le Camere: Campo Largo ${cento(R.maggioranza.csx||0)}, centrodestra ${cento(R.maggioranza.cdx||0)}, nessuno ${cento(R.nessuna||0)}. Voti previsti: ${(V=>V.testa?`circa il ${V.testa} a testa`:`Campo Largo ${V.csx}, centrodestra ${V.cdx}`)(votiPrevisti(R))}.`;

// ---------- il Parlamento di una simulazione ----------
// da sinistra a destra: Campo Largo, liste fuori dalle due coalizioni, centrodestra. Cosi' chi supera la linea di mezzo ha la maggioranza
const FILA=['avs','m5s','pd','pe','iv','az','fn','fi','nm','sud-chiama-nord','lega','fdi'];
// i seggi del premio, partito per partito. Per legge i candidati del premio di una coalizione stanno in liste comuni, uguali per tutti gli alleati e depositate prima
// del voto (art. 18-bis, comma 2-bis, DPR 361/1957): nessuna regola li divide. E' un'ipotesi nostra: in proporzione ai voti che la stima di oggi da' a ogni alleato
// L'opzione S.pr, accesa in partenza, si puo' spegnere: allora il premio e' un blocco unico della coalizione
const dividiPremio=(p,n)=>n&&S.pr!==false?Motore.resti(p.map(l=>J.partenza[l]*1e6),n)[0]:p.map(()=>0);
function blocchiAula(nomi,liste,sede,premio,quanti){                             // liste: seggi per partito, nell'ordine J.ordine; sede: eletti fuori dal riparto nazionale, per coalizione e poi gli altri
  const co=J.scenari.scenari[S.sc].coalizioni,out=[],gruppi=['csx',...nomi.filter(n=>n!='csx'&&n!='cdx'),'cdx'].filter(n=>nomi.includes(n));
  gruppi.forEach(c=>{const i=nomi.indexOf(c),L=FILA.filter(l=>co[c].includes(l)),pr=dividiPremio(L,premio==i?quanti:0),p=L.flatMap((l,j)=>{const x={k:l,nome:P[l][0],sigla:P[l][1],c:colore(l)};return[{...x,n:liste[J.ordine.indexOf(l)]},{...x,n:pr[j],tipo:'premio'}]}),x={k:'sede',nome:'Eletti all’estero, in Valle d’Aosta e in Trentino-Alto Adige',sigla:'Estero e autonomie',c:colore(c),n:sede[i],tipo:'sede'},z={k:'premio',nome:'Premio di maggioranza',sigla:'Premio',c:colore(c),n:premio==i&&S.pr===false?quanti:0,tipo:'premio'};
    out.push(...(c=='cdx'?[x,z,...p]:[...p,z,x]).map(b=>({...b,g:c,gn:B[c]?.[0]||P[c]?.[0]||b.nome,gc:colore(c),insieme:co[c].length>1})));if(c=='csx')out.push({k:'altri',nome:'Autonomisti e liste degli italiani all’estero',sigla:'Altri',c:'var(--no)',n:sede.at(-1)})});return out}
function disegnaAule(a,b,nomi,r){                                                // r: {lc,ls,xc,xs,premio}
  const L=J.legge[S.le],M=J.motore.seggi;return[[a,r.lc,r.xc,L.premio_camera,'camera','Camera'],[b,r.ls,r.xs,L.premio_senato,'senato','Senato']].map(([box,l,x,p,c,t])=>{const bl=blocchiAula(nomi,l,x,r.premio,p),co=J.scenari.scenari[S.sc].coalizioni,tot=k=>co[k].reduce((s,q)=>s+l[J.ordine.indexOf(q)],0)+x[nomi.indexOf(k)]+(r.premio==nomi.indexOf(k)?p:0),v={csx:tot('csx'),cdx:tot('cdx')};
    emiciclo($(box),{tot:M[c].totale,magg:M[c].maggioranza,blocchi:bl,titolo:t,testi:[{n:v.csx,c:colore('csx'),nome:'Campo Largo'},{n:v.cdx,c:colore('cdx'),nome:'centrodestra'}]});return{...v,bl,t}})}
// per l'immagine da salvare: che cosa sono gli anelli, e i due emicicli con la legenda, nell'ordine in cui i partiti siedono in aula
const anelli=a=>!a.some(x=>x.bl.some(b=>b.tipo=='premio'&&b.n))?'':S.pr===false?' Gli anelli sono i seggi del premio.':' Gli anelli sono i seggi del premio, divisi tra gli alleati in proporzione ai voti: è un’ipotesi.';
const auleConLegenda=(a,ids)=>a.map((x,i)=>{const v=new Map();x.bl.filter(b=>b.n).forEach(b=>{const k=b.sigla+b.c,q=v.get(k)||{s:b.sigla,c:b.c,n:0};q.n+=b.n;v.set(k,q)});return[`${x.t}: Campo Largo ${x.csx}, centrodestra ${x.cdx}`,$(ids[i]).querySelector('svg'),[...v.values()].map(q=>({c:q.c,t:`${q.s} ${q.n}`}))]});
// l'opzione sotto i due emicicli: una sola scelta per tutti e due
function opzionePremio(){
  document.querySelectorAll('.premop').forEach(d=>{d.hidden=!conPremio();let i=d.querySelector('input');
    if(!i){const l=el('label');i=el('input');i.type='checkbox';l.append(i,el('b','Dividi il premio tra i partiti'),el('span','Ipotesi','ipo'));d.append(l,el('p',null,'m'));i.onchange=()=>{S.pr=i.checked;parlamento();if(mosse().length)mostraProva()}}
    i.checked=S.pr!==false;d.lastChild.textContent=i.checked?'È una nostra ipotesi: la legge dà il premio alla coalizione, non ai partiti. Qui i seggi del premio (gli anelli e i numeri tra parentesi) sono divisi tra gli alleati in proporzione ai voti che stimiamo oggi. Se la legge elettorale resta questa, useremo la divisione vera quando saranno presentate le liste.':'Gli anelli sono i seggi del premio. La legge li dà alla coalizione: quanti ne avrà ogni partito si saprà solo quando saranno presentate le liste.'})}
function parlamento(){
  opzionePremio();
  const R=ora(),c=R.campione[S.cs],nomi=Object.keys(J.scenari.scenari[S.sc].coalizioni),k=esito(c);S.aula=disegnaAule('auc1','aus1',nomi,{lc:c[5],ls:c[6],xc:c[7],xs:c[8],premio:c[9]});
  gruppo($('auk'),[['csx','Vince il Campo Largo'],['nessuno','Nessuna maggioranza'],['cdx','Vince il centrodestra']],Object.keys(S.tip).find(k=>S.tip[k]==S.cs)||'',x=>{S.gr=x;S.cs=S.tip[x];parlamento()});
  [...$('auk').children].forEach((b,i)=>{const x=['csx','nessuno','cdx'][i];b.append(el('b',S.quanti[x]));b.disabled=!S.quanti[x]});
  const volte=quanti(S.quanti[k],'simulazione','simulazioni')+' su 100';
  $('aut').textContent=S.tip[k]==S.cs?`In ${volte} ${k=='nessuno'?'nessuno ha la maggioranza in tutte e due le Camere':`la maggioranza va al ${inFrase(k)}`}. Quando succede, il Parlamento tipico è questo.`:`Simulazione numero ${S.cs+1}: ${k=='nessuno'?'nessuna coalizione ha la maggioranza in tutte e due le Camere':`maggioranza al ${inFrase(k)}`}${c[9]>=0?'':conPremio()?' e il premio non scatta':''}.`;
  $('aur').value=S.cs;$('aur').setAttribute('aria-valuetext',$('aut').textContent);$('aum').disabled=S.cs==0;$('aup').disabled=S.cs==99;$('campo').querySelectorAll('circle').forEach(q=>q.classList.toggle('scelto',+q.dataset.i==S.cs));if($('mpl').children.length&&!mosse().length)mostraProva()}
function comandiAula(){document.querySelectorAll('.cam2').forEach(g=>{const a=g.parentNode.querySelector('.aule'),m=v=>{a.classList.toggle('sen',v=='s');gruppo(g,[['c','Camera'],['s','Senato']],v,m)};m('c')});const v=n=>{S.gr=null;S.cs=Math.max(0,Math.min(99,n));parlamento()};$('aur').oninput=()=>v(+$('aur').value);$('aum').onclick=()=>v(S.cs-1);$('aup').onclick=()=>v(S.cs+1);$('auc').onclick=()=>{let n;do n=Math.floor(Math.random()*100);while(n==S.cs);v(n)};
  salva('im5','parlamento',()=>['Il Parlamento in una simulazione',`${$('aut').textContent} ${$('csc').textContent}.${anelli(S.aula)}`,auleConLegenda(S.aula,['auc1','aus1'])])}

// quanto conta la data: la stessa ipotesi con un'altra data del voto. Senza questa riga, quando i numeri arrotondati coincidono, sembra che il comando non funzioni
function effettoData(R){
  const k=S.qu=='voto'?(J.giorni.scadenza!=null?'scadenza':'oggi'):'voto',A=J.risultati[`${S.sc}|${S.le}|${k}`],n=$('cdata');$('cdat').hidden=!A||!J.giorni[k]&&k!='oggi';if($('cdat').hidden)return;
  const t=r=>[r.cento[0],r.cento[2],r.cento[1]],a=t(R),b=t(A),f=(r,q)=>`tra il ${num(r.coalizioni.cdx.voti[1])} e il ${num(r.coalizioni.cdx.voti[2])}% ${q=='oggi'?'se si votasse oggi':pre('il',lungo(dataDi(q)))}`,uguali=Math.max(...a.map((x,i)=>Math.abs(x-b[i])))<2;
  const elenco=`${b[0]} per il Campo Largo, ${b[1]} per il centrodestra, ${b[2]} senza maggioranza`;
  const lontano=(J.giorni[k]||0)>(J.giorni[S.qu]||0),v=(lontano?R:A).senza_premio_perche,l=(lontano?A:R).senza_premio_perche;                    // v: la data piu' vicina delle due, l: la piu' lontana
  const perche=uguali&&conPremio()&&v&&l&&v.sotto42<l.sotto42&&v.divise>l.divise?` Anche i casi senza maggioranza restano simili, perché due effetti si compensano: con il voto più vicino è più raro che nessuna coalizione arrivi al 42% (${quanti(num(v.sotto42,0),'simulazione','simulazioni')} su 100 invece di ${num(l.sotto42,0)}), ma è più facile che la coalizione più votata non sia la stessa nelle due Camere (${num(v.divise,0)} invece di ${num(l.divise,0)}).`:'';
  $('cdats').textContent=`${k=='oggi'?'Se si votasse oggi':`Con il voto ${pre('il',lungo(dataDi(k)))}`} ${uguali?'cambierebbe poco: perché?':`i numeri sarebbero ${b[0]} per il Campo Largo e ${b[1]} per il centrodestra: perché?`}`;
  n.textContent=`${k=='oggi'?'Se si votasse oggi':`Con il voto ${pre('il',lungo(dataDi(k)))}`} i numeri sarebbero ${uguali?'quasi gli stessi: ':''}${elenco}. Più il voto è lontano, più i sondaggi possono sbagliare, ${uguali?'ma in tutte e due le direzioni: cambia la forchetta dei voti più del risultato':'e il vantaggio di oggi conta meno'}. Il centrodestra, per esempio, nove volte su dieci sta ${f(lontano?R:A,lontano?S.qu:k)} e ${f(lontano?A:R,lontano?k:S.qu)}.${perche}`}

function previsione(){
  const R=ora();campo(R);effettoData(R);fatti();tappe();mettiAllaProva();andamento();prova();ipotesi();coalizioni();alleanze();corte();
  const f=(v,d)=>{const s=el('span',num(v[0],d)+' ');s.append(el('small',`(${num(v[1],d)}–${num(v[2],d)})`));return s};
  perCoalizione($('par'),['Lista','Voti %','Camera','Senato','Entra'],Object.entries(R.liste).sort((a,b)=>b[1].voti[0]-a[1].voti[0]).map(([k,v])=>[k,[f(v.voti,1),f(v.camera,0),f(v.senato,0),pct(v.entra)]]),c=>[f(R.coalizioni[c].voti,1)]);ultimoMese()}
function coalizioni(){
  const R=ora(),K=['csx','cdx',...Object.keys(R.coalizioni).filter(k=>k!='csx'&&k!='cdx').sort((a,b)=>(R.coalizioni[b].voti?.[0]||0)-(R.coalizioni[a].voti?.[0]||0))].filter(k=>R.coalizioni[k]);   // stesso ordine del resto della pagina: Campo Largo, centrodestra, gli altri dal piu' votato
  const forc=(id,campo,max,riga,passo)=>forchette($(id),K.filter(k=>R.coalizioni[k][campo]&&k!='altri').map(k=>{const v=R.coalizioni[k][campo];return{nome:B[k]?.[0]=='Movimento 5 Stelle'?'M5S':B[k]?.[0]=='Futuro Nazionale'?'Futuro Naz.':blocco(k),c:colore(k),min90:v[1],max90:v[2],mediana:v[0],fumetto:[blocco(k),`in media ${num(v[0],campo=='voti'?1:0)}`,`nove volte su dieci: da ${num(v[1],campo=='voti'?1:0)} a ${num(v[2],campo=='voti'?1:0)}`]}}),{min:0,max,riga,passo,valori:true,L:104});
  forc('cv','voti',60,conPremio()?42:null,20);
  // con il premio i seggi stanno in gruppi lontani: una barra per quando la coalizione vince e una per quando perde (e una per quando non vince nessuno, se succede spesso)
  const pr={csx:R.maggioranza.csx||0,cdx:R.maggioranza.cdx||0,nessuno:R.nessuna||0},due=conPremio(),VOCI=k=>[[k,'se vince',5],[k=='csx'?'cdx':'csx','se perde',5],['nessuno','nessuno vince',20]].filter(([e,,m])=>R.esiti[e]&&pr[e]>=m),
    righeSeggi=campo=>K.filter(k=>k!='altri').flatMap(k=>{const c=colore(k),riga=(nome,v,f,x)=>({nome,c,min90:v[1],max90:v[2],mediana:v[0],fumetto:[blocco(k)+(f?', '+f:''),`in media ${num(v[0],0)} seggi`,`nove volte su dieci: da ${num(v[1],0)} a ${num(v[2],0)}`],...x});
      return due&&(k=='csx'||k=='cdx')?[{titolo:blocco(k),c},...VOCI(k).map(([e,n])=>riga(n,R.esiti[e][k][campo],`${n} (${num(pr[e],0)} simulazioni su 100)`,{sotto:1}))]:[riga(B[k]?.[1]?({m5s:'M5S',fn:'Futuro Naz.'})[k]||blocco(k):blocco(k),R.coalizioni[k][campo])]});
  [['cc','camera',250,201,50],['cs','senato',125,101,25]].forEach(([id,campo,max,riga,passo])=>forchette($(id),righeSeggi(campo),{min:0,max,riga,passo,valori:'interi',L:due?96:112}));
  const x=R.esiti.nessuno,tra=v=>`tra ${num(v[1],0)} e ${num(v[2],0)}`,resto=due&&pr.nessuno>=5&&pr.nessuno<20&&x?`In ${su(R.cento[1])} su 100 non vince nessuno: qui il Campo Largo ottiene di solito ${tra(x.csx.camera)} deputati e il centrodestra ${tra(x.cdx.camera)}. `:'';
  const w=R.senza_premio_perche;$('perche').textContent=resto+(conPremio()&&w?`${motivi(Math.round(w.sotto42),Math.round(w.divise))}La linea tratteggiata è la soglia del premio nel primo grafico, la maggioranza negli altri due.`:'La linea tratteggiata indica la maggioranza.');
  $('s1p').textContent=!conPremio()?'Senza premio i seggi seguono i voti, e nessuno si allontana molto dalla media.':S.le=='180-2026'?'Con il premio i risultati formano due gruppi lontani tra loro: per questo ogni coalizione ha una barra per quando vince, cioè ha la maggioranza in tutte e due le Camere, e una per quando perde.':'Anche con un premio dimezzato i seggi cambiano molto tra chi vince, cioè ha la maggioranza in tutte e due le Camere, e chi perde: ogni coalizione ha una barra per ciascun caso.'}

// ---------- quanto pesano le alleanze ----------
function alleanze(){
  const b=$('alle'),N=Object.keys(J.scenari.scenari),q=k=>J.risultati[`${k}|${S.le}|${S.qu}`].cento,L=N.map(k=>q(k)[0]);
  if(!b.children.length)b.append(...N.map(k=>carta('button',J.scenari.scenari[k].nome,J.scenari.scenari[k].testo.replace(' Il resto non cambia.',''),()=>scegli({sc:k},b))));
  N.forEach((k,i)=>{riempi(b.children[i],q(k));b.children[i].setAttribute('aria-pressed',k==S.sc)});
  $('allt').textContent=`A seconda di chi si allea con chi, la maggioranza va al Campo Largo da ${Math.min(...L)} a ${Math.max(...L)} volte su 100. In ogni ipotesi cambia solo quello che è scritto; legge e data del voto sono quelle scelte in alto.`;piccoli();fuga()}
// gli alleati che la previsione non conta perche' troppo piccoli o non ancora decisi (scenari.json, con_alleati in simula.py): lo stesso esempio per le due parti
function piccoli(){
  const A=J.alleati,r=A&&A.risultati[`${S.sc}|${S.le}|${S.qu}`],b=$('picc'),C=['csx','cdx','tutti'].filter(k=>r&&r[k]);$('piccb').hidden=!C.length;if(!C.length)return;
  const nomi=k=>J.scenari.alleati[k].map(x=>x.nome).join(' e '),V=A.voti,due=C.includes('tutti');b.replaceChildren(...C.map(k=>{const c=carta('div',k=='tutti'?'Tutti insieme':nomi(k),k=='tutti'?'Ognuno dalla sua parte':`${num(V[k].voti)}% ${k=='csx'?'con il Campo Largo':'con il centrodestra'}`);riempi(c,interi([r[k][1],r[k][2],r[k][0]]));return c}));
  $('picct').textContent=`${due?`Nei sondaggi di oggi i primi due valgono insieme ${conPerc('il',V.csx.sondaggi)}, il terzo ${conPerc('il',V.cdx.sondaggi)}. `:''}Qui prendono circa ${num(10*J.alleati.resa,0)} decimi di quei voti, come è successo in passato a liste simili. ${due&&(r.csx[1]-r.csx[0])*(r.cdx[1]-r.cdx[0])<0?'Le due coalizioni sono così vicine che bastano questi voti a cambiare chi è avanti. ':''}Sono esempi, non stime.`}
// la previsione suppone che gli elettori non reagiscano alle alleanze. Se una parte di quelli del M5S (o anche del PD) restasse a casa, le altre liste salirebbero in proporzione:
// e' lo stesso conto di «metti alla prova», fatto da motore.js solo quando la scheda e' aperta
const FUGA=[['Un elettore del M5S su dieci',{m5s:.1}],['Un elettore del M5S su cinque',{m5s:.2}],['Un elettore di M5S e PD su dieci',{m5s:.1,pd:.1}]];
const casa=f=>{const via=Object.entries(f).reduce((s,[l,q])=>s+J.partenza[l]*q/100,0);return Object.fromEntries(Object.entries(f).map(([l,q])=>[l,Math.round(10*(J.partenza[l]*(1-q)/(1-via)-J.partenza[l]))/10]))};
function fuga(){
  const b=$('fuga');if(!b||$('sk4-alle').hidden)return;const co=Object.values(J.scenari.scenari[S.sc].coalizioni),insieme=co.some(c=>c.includes('m5s')&&c.includes('pd'));$('fugab').hidden=!insieme;if(!insieme)return;
  if(!b.children.length)b.append(...FUGA.map(([t])=>carta('div',t,'')));
  FUGA.forEach(([,f],i)=>{const c=b.children[i],d=casa(f),{v}=calcola(d,true);c.classList.toggle('attende',!v);c.children[1].textContent=Object.entries(d).map(([l,x])=>`${P[l][1]} ${conPerc('al',J.partenza[l]+x)}`).join(', ');if(v)riempi(c,interi([v[1],v[2],v[0]]));else c.children[3].textContent='Sto facendo le simulazioni…'})}

// ---------- che cosa puo' decidere la Corte Costituzionale ----------
// le quattro questioni del Tribunale di Torino (21 dicembre 2026). Solo la prima cambia la legge usata nella pagina; la seconda si mostra con l'ipotesi del M5S da solo,
// la terza con un punto in piu' alle liste minori (con_minori in simula.py), la quarta non cambia i seggi. Quando la Corte decide: dati/legge.json, LEGGI e questo riquadro
function corte(){
  const q=(sc,le)=>J.risultati[`${sc}|${le}|${S.qu}`].cento;
  const PR=[['180-2026','Resta com’è','70 deputati e 35 senatori'],['premio-dimezzato','Viene ridotto','Un nostro esempio: la metà, 35 e 18'],['senza-premio','Viene cancellato','I seggi si dividono solo in proporzione ai voti']];
  if(!$('copr').children.length){$('copr').append(...PR.map(([k,t,d])=>carta('button',t,d,()=>scegli({le:k},$('copr')))));
    $('copm').append(carta('button','M5S fuori dal Campo Largo','Tocca per vederlo in tutta la pagina',()=>scegli({sc:S.sc=='m5s-solo'?'base':'m5s-solo'},$('copm'))));$('cofi').append(carta('div','Più liste minori',''))}
  const ades=q(S.sc,S.le),v=J.minori.risultati[`${S.sc}|${S.le}|${S.qu}`],m=$('copm').firstChild;
  PR.forEach(([k],i)=>{const b=$('copr').children[i];b.setAttribute('aria-pressed',k==S.le);riempi(b,q(S.sc,k))});riempi(m,q('m5s-solo',S.le));m.setAttribute('aria-pressed',S.sc=='m5s-solo');
  const f=$('cofi').firstChild;riempi(f,interi([v[1],v[2],v[0]]));f.children[1].textContent=`Invece di ${ades[0]}, ${ades[1]} e ${ades[2]}`;
  const Se=Object.fromEntries(['csx','cdx'].map(k=>[k,ora().coalizioni[k].senato[0]])),oggi=100-q(S.sc,'180-2026')[1],qui=100-ades[1];
  $('cotx').textContent=`${S.le=='180-2026'?`Con la legge di oggi una coalizione ottiene la maggioranza in tutte e due le Camere in ${su(oggi)} su 100.`:`Una coalizione otterrebbe la maggioranza in tutte e due le Camere in ${su(qui)} su 100, invece di ${oggi}.`}${qui<50?` Il governo dipenderebbe ${qui<20?'quasi sempre':'il più delle volte'} da un accordo tra partiti dopo il voto.`:''}${S.le=='premio-dimezzato'&&(ades[0]-ades[2])*(Se.csx-Se.cdx)>0&&Math.abs(ades[0]-ades[2])>2&&ora().maggioranza&&votiPrevisti(ora()).testa?` A parità di voti, il ${ades[0]>ades[2]?'Campo Largo':'centrodestra'} avrebbe la maggioranza un po’ più spesso, perché in media ottiene qualche senatore in più.`:''} ${S.sc=='base'?'':`Alleanze: ${J.scenari.scenari[S.sc].nome}.`}`}
// una tabella di partiti divisa per coalizione, secondo l'ipotesi sulle alleanze scelta nella pagina: chi cambia l'ipotesi, anche dall'elenco sopra la tabella, vede i
// partiti spostarsi da un gruppo all'altro. L'ordine dei gruppi e' lo stesso delle pastiglie sotto l'emiciclo. voci: [[partito, celle]]; totale(c): le prime celle della coalizione
function perCoalizione(box,testa,voci,totale){
  const co=J.scenari.scenari[S.sc].coalizioni,due=['csx','cdx'],G=[...due.map(c=>[c,B[c][0],voci.filter(([k])=>co[c].includes(k))]),['fuori','Fuori dalle due coalizioni',voci.filter(([k])=>!due.some(c=>co[c].includes(k)))]].filter(g=>g[2].length);
  let l=box.querySelector('.alle');const att=faseVoto(J.calendario)=='attiva';if(!l&&att){l=el('label',null,'alle');const s=el('select');l.append(el('span','Coalizioni secondo l’ipotesi'),s);scelta(s,Object.entries(J.scenari.scenari).map(([k,v])=>[k,v.nome]),S.sc);s.onchange=()=>scegli({sc:s.value},box);box.append(l)}
  if(l)l.querySelector('select').value=S.sc;box.querySelector('.w')?.remove();
  const t=el('table',null,'tco'),h=el('tr'),a=el('thead');testa.forEach(x=>{const q=el('th',x);q.scope='col';h.append(q)});a.append(h);t.append(a);
  G.forEach(([c,n,v])=>{const b=el('tbody'),r=el('tr',null,'gco'),q=el('th'),s=el('span');q.scope='rowgroup';b.style.setProperty('--c',c=='fuori'?'var(--no)':colore(c));s.append(el('i'),n);q.append(s);r.append(q);const T=c=='fuori'?[]:totale(c);if(!T.length)q.colSpan=testa.length;
    T.forEach((x,i)=>{const d=el('td');d.append(x);r.append(d)});for(let i=T.length;T.length&&i<testa.length-1;i++)r.append(el('td'));b.append(r);
    v.forEach(([k,celle])=>{const r=el('tr'),q=el('th');q.scope='row';q.append(conSigla(k));r.append(q,...celle.map(x=>{const d=el('td');d.append(x);return d}));b.append(r)});t.append(b)});
  const w=el('div',null,'w');w.append(t);box.append(w)}
// i comandi stanno sotto il titolo e, quando escono dallo schermo, in un riquadro del menu: li disegna la stessa funzione
function comandi(box,largo){
  const cambia=(k,v)=>scegli({[k]:v},box),QU=[...Object.keys(J.giorni),'oggi'].map(k=>[k,k=='oggi'&&!largo?'Oggi':nomeData(k)]);
  const tendina=(n,voci,k)=>{const l=el('label',n),s=el('select');scelta(s,voci,S[k]);s.onchange=()=>cambia(k,s.value);l.append(s);return l},tasti=(n,voci,k)=>{const d=el('div'),g=el('div',null,'gr');g.setAttribute('role','group');g.setAttribute('aria-label',n);gruppo(g,voci,S[k],v=>cambia(k,v));d.append(el('span',n),g);return d};
  box.classList.toggle('tre',S.le=='premio-dimezzato');box.classList.toggle('lunghe',S.sc!='base'||S.le!='180-2026'||!['voto','oggi'].includes(S.qu));   // sul telefono i nomi lunghi hanno bisogno di due righe
  const f=document.activeElement,i=box.contains(f)?[...box.querySelectorAll('select,button')].indexOf(f):-1,fare=largo?tasti:tendina;
  box.replaceChildren(tendina('Alleanze',Object.entries(J.scenari.scenari).map(([k,v])=>[k,v.nome]),'sc'),tendina('Legge elettorale',Object.entries(LEGGI).map(([k,v])=>[k,v[0]]),'le'),fare('Quando si vota',QU,'qu'),el('p',J.scenari.scenari[S.sc].testo,'m'));if(i>=0)box.querySelectorAll('select,button')[i]?.focus({preventScroll:true})}
function ipotesi(){comandi($('scelte'),!entro(860));if(!$('mipan').hidden)comandi($('mipan'),true);$('mipt').textContent=`${J.scenari.scenari[S.sc].nome} · ${S.le=='180-2026'?'':LEGGI[S.le][1]+' · '}${S.qu=='oggi'?'voto oggi':S.qu=='voto'?gm(J.calendario.voto):gm(dataDi(S.qu),{month:'long',year:'numeric'})}`}
function ipotesiNelMenu(){
  const b=$('mipb'),p=$('mipan'),chiudi=window.chiudiIpotesi=()=>{p.hidden=true;b.setAttribute('aria-expanded','false')};
  b.onclick=()=>{if(!p.hidden){chiudi();return}chiudiSezioni();p.hidden=false;b.setAttribute('aria-expanded','true');comandi(p,true)};document.addEventListener('pointerdown',e=>{if(!$('menu').contains(e.target))chiudi()});$('menu').addEventListener('keydown',e=>{if(e.key=='Escape'&&!p.hidden){chiudi();b.focus()}});
  // la pastiglia serve solo dove le ipotesi cambiano qualcosa: da quando i comandi escono dall'alto fino a «Metti alla prova»
  if('IntersectionObserver' in window){const agg=()=>{const a=$('scelte').getBoundingClientRect().bottom<60,z=$('mpc').getBoundingClientRect().bottom>120,v=a&&z;if($('mip').hidden==v){$('mip').hidden=!v;document.documentElement.classList.toggle('conip',v);if(!v)chiudi()}};let f=0;addEventListener('scroll',()=>{f||=requestAnimationFrame(()=>{f=0;agg()})},{passive:true});agg()}}

// ---------- sondaggi ----------
function media(){
  gruppo($('per'),[['3','Tre mesi'],['12','Un anno'],['0','Dal 2025']],S.per,k=>{S.per=k;media()});
  const D=J.serie.date,da=S.per=='0'?0:Math.max(0,D.length-1-Math.round(+S.per*4.35)),ids=Object.keys(J.serie.partiti).filter(p=>J.serie.partiti[p].at(-1)>=3||p=='iv');
  linee($('med'),D.slice(da),Object.fromEntries(ids.map(p=>[p,J.serie.partiti[p].slice(da)])),NOMI,{evidenzia:true,punti:J.elenco.flatMap(e=>ids.filter(p=>e[4][p]!=null).map(p=>({d:e[0],c:p,v:e[4][p]}))),max:35});
  if(faseVoto(J.calendario)!='attiva')ultimoMese();                       // dopo il voto la previsione non c'e' piu': la tabella si riempie da qui
}
function ultimoMese(){
  const D=J.serie.date,k=D.length-5,co=J.scenari.scenari[S.sc].coalizioni,prima=p=>J.serie.partiti[p]?.[k],
    celle=(v,q)=>{const d=q==null?null:scarto(v,q);return[num(v)+'%',q==null?'–':num(q)+'%',el(Math.abs(d)>=.5?'b':'span',d==null?'–':seg(d))]},somma=(c,f)=>co[c].filter(p=>J.medie[p]!=null).reduce((s,p)=>s+(f(p)??0),0);
  $('vn').textContent=`La media di oggi e la differenza, in punti, rispetto ${pre('al',lungo(D[k]))}. Sotto il mezzo punto la variazione può essere casuale. Il totale di una coalizione somma i sondaggi dei suoi partiti: può differire di un decimo o due da quello delle cifre arrotondate.`;
  perCoalizione($('var'),['Lista','Oggi','Un mese fa','Differenza'],Object.entries(J.medie).sort((a,b)=>b[1]-a[1]).map(([p,v])=>[p,celle(v,prima(p))]),c=>celle(somma(c,p=>J.medie[p]),somma(c,prima)))}
function elenco(){
  const I=[...new Set(J.elenco.map(e=>e[1]))].sort((a,b)=>a.localeCompare(b,'it'));if(!$('fi').options.length){scelta($('fi'),[['','Tutti gli istituti'],...I.map(x=>[x,x])],'');$('fi').onchange=()=>{S.n=20;elenco()};$('altri').onclick=()=>{S.n+=40;elenco()}}
  const v=J.elenco.filter(e=>!$('fi').value||e[1]==$('fi').value),ids=['fdi','pd','m5s','fi','lega','avs','fn','az','iv','pe','nm'],b=$('elenco');b.replaceChildren();$('fn').textContent=`${mil(v.length)} sondaggi, dal più recente.`;
  tabella(b,['Fine rilevazione','Istituto','Campione',...ids.map(p=>NOMI[p])],v.slice(0,S.n).map(e=>[gm(e[0],{day:'numeric',month:'short',year:'numeric'}),e[1],e[3]?mil(e[3]):'–',...ids.map(p=>e[4][p]==null?'–':num(e[4][p]))]),'t2 sche');$('altri').hidden=v.length<=S.n}
function istituti(){
  if(!$('ip').options.length){scelta($('ip'),Object.keys(NOMI).filter(p=>Object.values(J.istituti).some(x=>x[p])).map(p=>[p,P[p][0]]),'fdi');$('ip').onchange=istituti}
  const p=$('ip').value,R=Object.entries(J.istituti).filter(([,x])=>x[p]).sort((a,b)=>b[1][p][0]-a[1][p][0]).map(([n,x])=>{const[v,e,k]=x[p];return{nome:n,c:colore(p),min90:v-1.645*e,max90:v+1.645*e,mediana:v,fumetto:[n,`${v>0?'+':v<0?'−':''}${num(Math.abs(v))} punti rispetto agli altri`,`${k} sondaggi`]}}),m=Math.ceil(Math.max(1,...R.map(r=>Math.max(Math.abs(r.min90),Math.abs(r.max90)))));
  forchette($('ist'),R,{min:-m,max:m,riga:0,passo:1,segno:true,L:128})}

// ---------- prova sulle elezioni passate ----------
function prova(){
  const V=J.prova,d=V.vicine[vq()];S.pg??=d;gruppo($('pg'),d==16?[[16,'16 giorni prima']]:[[d,`${d} giorni prima, quasi come oggi`],[16,'16 giorni prima']],S.pg,k=>{S.pg=+k;prova()});
  const R=V.coalizioni.filter(x=>x.g==S.pg),x=v=>Math.max(0,Math.min(100,(v-10)/50*100)),box=el('div',null,'pv');
  R.forEach(r=>{const t=el('div',null,'t'),i=el('i'),u=el('u');t.style.setProperty('--c',colore(r.b));i.style.left=x(r.a)+'%';i.style.width=x(r.z)-x(r.a)+'%';u.style.left=x(r.v)+'%';t.append(i,u);t.title=`Forchetta da ${num(r.a)} a ${num(r.z)}; risultato ${num(r.v)}`;const b=el('b',num(r.v)+'%');if(!r.ok)b.className='fuori';box.append(el('span',`${r.e}, ${r.b=='cdx'?'centrodestra':'centrosinistra'}`),t,b)});
  $('prova').replaceChildren(box);const ok=R.filter(r=>r.ok).length,E=V.distanze.find(z=>z.giorni==S.pg);
  $('provat').textContent=`A ${S.pg} giorni dal voto la forchetta ha contenuto il risultato ${ok} volte su ${R.length}${ok<R.length?` (${R.length-ok==1?'il numero evidenziato è il caso':'i numeri evidenziati sono i casi'} in cui non l’ha fatto)`:''}. Il risultato è la somma delle sole liste già presenti nei sondaggi a quella data: per questo può essere più basso di quello ufficiale della coalizione. In media il risultato delle coalizioni si è allontanato di ${num(E.errore_coalizioni)} punti dalla nostra stima.`;
  const t=$('dist');t.replaceChildren();tabella(t,['Giorni al voto','Coalizioni','Liste','Liste: ultimi cinque sondaggi','Elezioni'],V.distanze.map(z=>[String(z.giorni),num(z.errore_coalizioni),num(z.errore_medio),num(z.errore_grezza),String(z.elezioni)]));
  $('distn').textContent=`In punti percentuali. La terza colonna è l’errore della nostra stima, la quarta quello di una semplice media degli ultimi cinque sondaggi. Abbiamo provato anche a prevedere chi avrebbe avuto il premio, con le regole di oggi, nelle politiche dal 2006 al 2022. In media le probabilità del modello sbagliano un po’ meno di chi punta tutto sul favorito (indice di errore, più basso è meglio: ${num(V.brier,2)} contro ${num(V.secco,2)}; tirando a caso, ${num(V.caso,2)}), ma il vantaggio viene solo dal 2006, quando hanno sbagliato sia il modello sia chi puntava sul favorito, e dal 2008. Nelle altre tre elezioni bastava puntare sul favorito. Cinque casi non dimostrano che il modello sappia indovinare chi vince.`}
function ricostruzione(){
  const b=$('ric'),N={cdx:'Centrodestra',csx:'Centrosinistra',m5s:'M5S',monti:'Monti',azIv:'Azione-IV',az:'Azione-IV',aziv:'Azione-IV',leu:'LeU',udc:'UDC',sa:'Sin. Arcobaleno'};b.replaceChildren();
  tabella(b,['Elezione','Premio','Seggi alla Camera','Seggi al Senato'],J.ricostruzione.map(r=>{const K=Object.entries(r.coalizioni).filter(([,v])=>v[0]+v[1]>0).sort((a,b)=>b[1][0]-a[1][0]),f=i=>{const s=el('span',null,'el');K.filter(([,v])=>v[i]).slice(0,4).forEach(([k,v])=>s.append(con(colore(k),`${N[k]||blocco(k)} ${v[i]}`)));return s};
    return[String(r.anno),r.premio?con(colore(r.premio),blocco(r.premio)):'Nessuno',f(0),f(1)]}),'tric')}

function confronto(){
  const V=J.prova,b=$('reg');b.replaceChildren();
  tabella(b,['Come si leggono i sondaggi','Errore medio','Differenza'],V.regole.map(r=>[r.id=='aree'?el('b',r.nome):r.nome,num(r.errore,2),r.id=='ultimi'?'–':`${seg(r.diff_errore[0],2)} (da ${seg(r.diff_errore[1],2)} a ${seg(r.diff_errore[2],2)})`]),'treg');
  const m=V.regole.find(r=>r.id=='aree'),u=V.regole.find(r=>r.id=='ultimi');
  $('regn').textContent=`Punti di errore per lista, in media su undici elezioni e dieci distanze dal voto, da 16 a 360 giorni. La differenza è rispetto alla semplice media degli ultimi cinque sondaggi; tra parentesi, i limiti entro cui cade nove volte su dieci se si ripete il calcolo molte volte con elezioni estratte a caso tra le undici. Solo la correzione con gli errori passati riduce l’errore in modo riconoscibile: ${num(m.errore,2)} punti invece di ${num(u.errore,2)}. Per i singoli partiti le sue due versioni si equivalgono. Abbiamo scelto quella che non sposta il totale delle coalizioni: con l’altra, nelle elezioni passate, il distacco tra le due aree non era previsto meglio. Il guadagno sull’errore è piccolo, e in parte può essere fortuna, perché abbiamo scelto questa regola dopo averne provate molte: senza le due elezioni più favorevoli quasi sparisce. Rispetto alla regola usata fino al 24 dicembre 2026, quella di oggi ha quasi lo stesso errore, ma è più stabile: conta l’ultimo sondaggio di ogni istituto, non gli ultimi cinque usciti, che cambiavano a seconda di chi pubblicava. Sulla domanda più importante, chi prende il premio, non cambia quasi nulla.`;
  const A=V.altri.metodi,g=k=>A.find(r=>r.id==k),c=$('alt');c.replaceChildren();
  tabella(c,['Metodo','Errore medio','Differenza'],A.map(r=>[r.id=='oggi'?el('b',r.nome):r.nome,num(r.errore,2),r.id=='oggi'?'–':r.id.startsWith('inc')?'nessuna':`${seg(r.diff_errore[0],2)} (da ${seg(r.diff_errore[1],2)} a ${seg(r.diff_errore[2],2)})`]),'treg');
  $('altn').textContent=`Provati il 23 dicembre 2026 sulle stesse undici elezioni, con l’elenco deciso prima di vedere i risultati. Qui la differenza è rispetto alla regola usata allora. Quasi tutti danno lo stesso errore o uno più grande. Due metodi lo riducono: correggere di più con gli errori passati (${num(g('memforte').errore,2)} punti) e decidere quanto correggere in base alle elezioni precedenti (${num(g('memscelta').errore,2)}). Ma il guadagno viene soprattutto dal Partito Democratico e dal Movimento 5 Stelle nel 2018 e nel 2019: senza le due elezioni più favorevoli scende a ${num(Math.abs(g('memforte').senza_due),2)} e ${num(Math.abs(g('memscelta').senza_due),2)} punti. E se per ogni elezione si sceglie il metodo andato meglio nelle altre dieci, il vantaggio sparisce quasi del tutto. Il giorno dopo abbiamo rifatto la prova con ${V.gara.stime} combinazioni e abbiamo adottato il primo dei due, sapendo che il guadagno è incerto. Gli ultimi due metodi della tabella non cambiano la stima, solo la larghezza della forchetta, e non la rendono più precisa in modo riconoscibile.${V.pesi?` Abbiamo provato anche a dare più peso agli istituti più affidabili, con la formula pubblicata da doppiacifra: l’errore resta ${num(V.pesi.find(r=>r.id=='dc').errore,2)}, perché gli istituti sbagliano quasi sempre tutti insieme. Dare ancora più peso ai sondaggi recenti, secondo la distanza dal voto, lo porta a ${num(V.pesi.find(r=>r.id=='recdist').errore,2)}.`:''}`;
  const a=$('asc');a.replaceChildren();const f=v=>`${num(v[0])} → ${num(v[1])}`;
  tabella(a,['Politiche','Cinque mesi prima','16 giorni prima','Risultato'],V.ascesa.map(x=>[conLogo2(x.l,x.anno),f(x.g150),f(x.g16),el('b',num(x.v)+'%')]),'tasc')}
// nome intero e sigla: sui telefoni stretti (pagina.css, .ns) si legge la sigla, perche' il nome coprirebbe i numeri
const conSigla=k=>{const s=conLogo(k);s.lastChild.className='nl';s.append(el('span',P[k]?.[1]||k,'ns'));return s};
const conLogo2=(k,a)=>{const s=conLogo(k);s.lastChild.textContent=`${P[k][1]} ${a}`;return s};

// ---------- ultimo sondaggio, partenza, andamento ----------
function ultimo(){
  const E=J.elenco,v=E.slice(0,20);if(!$('ul').options.length){scelta($('ul'),v.map((e,i)=>[i,`${e[1]}, ${gm(e[0])}`]),0);$('ul').onchange=()=>{S.ul=+$('ul').value;ultimo()}}
  const e=E[S.ul],prec=E.slice(S.ul+1).find(x=>x[1]==e[1]),K=Object.entries(e[4]).sort((a,b)=>b[1]-a[1]);
  $('uln').textContent=`Rilevazione chiusa ${pre('il',lungo(e[0]))}${e[3]?`, ${mil(e[3])} interviste`:''}${e[2]?`, per ${e[2]}`:''}. ${prec?`A destra la differenza, in punti, dal sondaggio precedente dello stesso istituto (${lungo(prec[0])}): fino a due punti può essere solo il caso.`:'È il primo sondaggio di questo istituto nel nostro archivio.'}`;
  colonnine($('ulg'),K.map(([k,x])=>({nome:P[k][1],c:colore(k),v:x,testo:num(x)+'%',nota:prec?.[4][k]!=null?seg(scarto(x,prec[4][k])):''})))}
function partenza(){
  const b=$('ptz');b.replaceChildren();
  tabella(b,['Lista','Media dei sondaggi','Stima di partenza','Differenza'],Object.entries(J.partenza).sort((a,b)=>b[1]-a[1]).map(([k,v])=>{const d=scarto(v,J.medie[k]);return[conSigla(k),num(J.medie[k])+'%',num(v)+'%',el(Math.abs(d)>=.5?'b':'span',seg(d))]}))}
const righeRegistro=()=>J.registro.filter(r=>r[1]==vq());
function andamento(){
  const R=righeRegistro(),box=$('andg');if(R.length<2){$('and').hidden=true;return}
  const N={csx:'Campo Largo',nessuno:'Nessuno',cdx:'Centrodestra'};linee(box,R.map(r=>r[0]),{cdx:R.map(r=>r[2]),csx:R.map(r=>r[3]),nessuno:R.map(r=>r[4])},N,{max:100,dec:0,evidenzia:true});
  $('andn').textContent=`In quante simulazioni su 100 ogni coalizione ha la maggioranza in tutte e due le Camere, con il voto ${pre('il',lungo(dataDi(vq())))}, le alleanze di oggi e la legge in vigore. ${J.ricostruiti?`I valori fino ${pre('al',lungo(J.ricostruiti))} sono ricostruiti: per ogni data abbiamo rifatto il calcolo con i soli sondaggi già pubblicati.`:''}`;
  const altre=[S.sc!=J.scenari.base&&'le alleanze di oggi',S.le!='180-2026'&&'la legge in vigore'].filter(Boolean);$('andi').hidden=!altre.length;$('andi').textContent=`Questo grafico non segue le ipotesi che hai scelto in alto: usa sempre ${altre.join(' e ')}.`;
  settimana(R)}
function settimana(R){
  const u=R.at(-1),lim=new Date(+new Date(u[0]+'T12:00')-7*864e5).toISOString().slice(0,10),q=R.filter(r=>r[0]<=lim).at(-1),box=$('set');if(!q){box.hidden=true;return}box.hidden=false;
  const D=J.serie.date,k=D.findLastIndex(d=>d<=lim),mossi=Object.entries(J.medie).map(([p,v])=>[p,scarto(v,J.serie.partiti[p]?.[k]??v)]).filter(([,d])=>Math.abs(d)>=.3).sort((a,b)=>Math.abs(b[1])-Math.abs(a[1]));
  const li=(...x)=>{const l=el('li');l.append(...x);return l},voce=(n,a,b)=>{const x=Math.round(a),y=Math.round(b);return`${n}: ${su(x)} su 100, ${x==y?'come la settimana prima':`erano ${y}`}.`};
  $('setl').replaceChildren(li(J.nuovi?`${quanti(J.nuovi,'nuovo sondaggio','nuovi sondaggi')}.`:'Nessun nuovo sondaggio.'),li(voce('Maggioranza al Campo Largo',u[3],q[3])),li(voce('Maggioranza al centrodestra',u[2],q[2])),li(mossi.length?`Nella media ${mossi.length>1?'si sono mossi':'si è mosso'} di più: ${mossi.slice(0,3).map(([p,d])=>`${P[p][0]} (${seg(d)})`).join(', ')}.`:'Nella media nessun partito si è mosso di tre decimi o più.'));
  $('setd').textContent=`Rispetto ${pre('al',lungo(q[0]))}. Con le alleanze di oggi e la legge in vigore. Variazioni di pochi punti sono normali e non indicano un vero cambiamento.`}

// ---------- «metti alla prova» ----------
// i cursori spostano la stima di partenza di uno o piu' partiti. Probabilita' e Parlamento tipico li rifa' motore.js in un lavoratore a parte,
// e si mostrano come previsione ufficiale + differenza, con gli stessi numeri a caso prima e dopo lo spostamento
const PROVA={n:1500,lavora:null,occupato:false,coda:null,altre:[],visto:false,id:0,fatti:new Map()},MASSIMO=8;
const chiaveProva=()=>`${S.sc}|${S.le}|${vq()}`,mosse=()=>Object.entries(S.mv).filter(([,d])=>d);
const interi=v=>Motore.resti(v.map(x=>x*1e6),100)[0];
// i Parlamenti tipici della previsione, uno per esito: gli stessi dell'emiciclo in alto
const TIPICI=new Map();
function tipiciDi(k=chiaveProva()){
  if(!TIPICI.has(k))TIPICI.set(k,Object.fromEntries(Object.entries(conta(J.risultati[k])).filter(([,v])=>v.length).map(([e,v])=>{const i=tipica(v),c=J.risultati[k].campione[i];return[e,{i,riga:riga(c),lc:c[5],ls:c[6],xc:c[7],xs:c[8],premio:c[9]}]})));return TIPICI.get(k)}
// l'emiciclo della prova: come quello in alto mostra il Parlamento tipico di un esito, e parte dal piu' probabile (senza spostamenti, da quello scelto in alto)
function aulaProva(tip,v,fermo){
  const n=v?quote(v,fermo):null,p=v?{cdx:v[0],csx:v[1],nessuno:v[2]}:{csx:0,cdx:0,nessuno:0},E=['csx','nessuno','cdx'],c=E.map((e,i)=>tip[e]&&(!n||n[i]>0)),alto=fermo&&S.gr,ok=e=>e&&c[E.indexOf(e)],k=ok(S.grp)?S.grp:ok(alto)?alto:ordineEsiti(p,dvProva()).find(ok),x=tip[k];
  S.aulaProva=disegnaAule('mpc1','mps1',Object.keys(J.scenari.scenari[S.sc].coalizioni),x);
  gruppo($('mpo'),[['csx','Vince il Campo Largo'],['nessuno','Nessuna maggioranza'],['cdx','Vince il centrodestra']],k,e=>{S.grp=e;mostraProva()});[...$('mpo').children].forEach((b,i)=>b.disabled=!c[i]);
  $('mpx').textContent=(n?`In ${quanti(n[E.indexOf(k)],'simulazione','simulazioni')} su 100 `:'Se ')+(k=='nessuno'?'nessuno ha la maggioranza in tutte e due le Camere':`la maggioranza va al ${inFrase(k)}`)+(n?'. Quando succede':'')+`, il Parlamento tipico è questo.${fermo&&S.qu==vq()&&x.i==S.cs?' È lo stesso che vedi in alto, finché non muovi un cursore.':S.qu=='oggi'?` Qui il voto è ${pre('il',lungo(dataDi(vq())))}, mentre in alto stai guardando che cosa succederebbe se si votasse oggi.`:''}`}
// il distacco nei voti con gli spostamenti d, e le probabilita' [cdx, csx, nessuno] rese uguali se per pochi punti danno avanti chi nei voti e' dietro (come simula.accordo)
function dvProva(d=Object.fromEntries(mosse())){
  const L=J.ordine,m0=L.map(l=>J.partenza[l]),m=Motore.sposta(m0,L,d),co=J.scenari.scenari[S.sc].coalizioni,t=k=>co[k].reduce((s,l)=>s+m[L.indexOf(l)]-m0[L.indexOf(l)],0);return dvDi(J.risultati[chiaveProva()])+t('csx')-t('cdx')}
const accorda=(v,dv)=>{if((v[1]-v[0])*dv>=0||Math.abs(v[1]-v[0])>=vicini)return v;const x=Math.floor((v[0]+v[1])/2);return[x,x,100-2*x]};
// su 100: Campo Largo, nessuno, centrodestra
const quote=(v,fermo)=>fermo?J.risultati[chiaveProva()].cento:interi([v[1],v[2],v[0]]);
// il conto per gli spostamenti d: se manca lo chiede. Quello del lettore ha la precedenza, quelli degli errori passati aspettano il loro turno
function calcola(d=Object.fromEntries(mosse()),dopo=false){
  const k=chiaveProva(),id=k+JSON.stringify(d),R=J.risultati[k],vero=[R.maggioranza.cdx,R.maggioranza.csx,R.nessuna];
  if(!Object.keys(d).length)return{v:vero,id,tip:tipiciDi(k)};if(PROVA.fatti.has(id)){const f=PROVA.fatti.get(id);return{v:accorda(f.d.map((x,i)=>Math.max(0,vero[i]+x)),dvProva(d)),id,tip:f.tip}}
  const L=J.ordine,m0=L.map(l=>J.partenza[l]),x={id,chiave:k,m0,m:Motore.sposta(m0,L,d),L,coalizioni:J.scenari.scenari[S.sc].coalizioni,regole:J.legge[S.le],giorni:J.giorni[vq()],n:PROVA.n,tipici:Object.fromEntries(Object.entries(tipiciDi(k)).map(([e,c])=>[e,c.riga]))};
  if(dopo){if(PROVA.adesso!=id&&!PROVA.altre.some(y=>y.id==id))PROVA.altre.push(x);if(!PROVA.occupato)manda(PROVA.altre.shift())}else if(PROVA.adesso==id);else if(PROVA.occupato)PROVA.coda=x;else manda(x);return{id}}
function manda(x){
  PROVA.occupato=true;PROVA.adesso=x.id;const fatto=(id,d,tip)=>{PROVA.occupato=false;PROVA.adesso=null;PROVA.fatti.set(id,{d,tip});if(PROVA.coda){const c=PROVA.coda;PROVA.coda=null;if(!PROVA.fatti.has(c.id)){manda(c);return}}const p=chiaveProva();PROVA.altre=PROVA.altre.filter(y=>y.chiave==p&&!PROVA.fatti.has(y.id));if(PROVA.altre.length)manda(PROVA.altre.shift());mostraProva()};
  const qui=()=>setTimeout(()=>{const o={...x,n:400},r=Motore.prova(Motore.corri(J.motore,o),Motore.base(Motore.corri(J.motore,{...o,m:x.m0})),x.tipici);fatto(x.id,r.d,r.tip)},30);   // senza lavoratore: meno simulazioni, nella pagina
  if(PROVA.lavora===null)try{PROVA.lavora=new Worker(document.querySelector('script[src^="motore.js"]').src);PROVA.lavora.postMessage({M:J.motore})}catch{PROVA.lavora=false}
  if(!PROVA.lavora){qui();return}PROVA.lavora.onmessage=e=>fatto(e.data.id,e.data.d,e.data.tip);PROVA.lavora.onerror=()=>{PROVA.lavora=false;qui()};PROVA.lavora.postMessage(x)}
function mettiAllaProva(){
  const L=[...J.ordine].sort((a,b)=>J.partenza[b]-J.partenza[a]);
  if(!$('mpl').children.length){
    $('mpl').append(...L.map(p=>{const r=el('div',null,'mpp'),i=el('input'),id='mp-'+p,l=el('label',null,'cl'),v=el('output');l.htmlFor=id;l.append(logo(P[p][0],colore(p)),el('span',P[p][1]));l.title=P[p][0];Object.assign(i,{type:'range',id,min:-MASSIMO,max:MASSIMO,step:.1,value:0});i.style.setProperty('--c',colore(p));v.htmlFor=id;
      i.oninput=()=>{let d=+i.value;const altri=J.ordine.filter(q=>q!=p&&!S.mv[q]).length;                              // almeno due liste restano libere di cedere o prendere voti
        if(d&&altri<2)d=0;S.mv[p]=d;const m=Motore.sposta(J.ordine.map(l=>J.partenza[l]),J.ordine,Object.fromEntries(mosse()));if(m.some(x=>!(x>0)))S.mv[p]=0;mostraProva()};
      i.ondblclick=()=>{S.mv[p]=0;mostraProva()};r.append(l,i,v);return r}));
    const imposta=o=>{S.mv={...o};S.grp=null;mostraProva()};
    $('mpes').append(...['2018','2022'].map(a=>{const b=el('button',null,'err');b.type='button';b.dataset.a=a;b.append(el('b','Come nel '+a),el('span'),el('i',null,'errb'),el('small'));b.onclick=()=>imposta(b.getAttribute('aria-pressed')=='true'?{}:erroreDi(a));return b}));
    $('mpz').onclick=()=>imposta({});
    if('IntersectionObserver' in window)new IntersectionObserver(([e],o)=>{if(e.isIntersecting){o.disconnect();PROVA.visto=true;errori()}},{rootMargin:'300px'}).observe($('mpk'));else PROVA.visto=true;
    $('mpc2').onclick=async()=>{const u=linkProva(),t='Il mio scenario per le elezioni politiche';let m='Link copiato: chi lo apre vede questo scenario.';if(matchMedia('(pointer:coarse)').matches&&navigator.share){try{await navigator.share({title:t,text:$('mpf').textContent,url:u});return}catch(e){if(e.name=='AbortError')return}}try{await navigator.clipboard.writeText(u)}catch{m='Copia a mano: '+u}$('mpe').textContent=m};
    salva('im6','il-mio-scenario',()=>['Il mio scenario',`${$('mpf').textContent.replace(' Muovi un cursore per cambiarli.','')} ${$('mpx').textContent.replace(/questo\..*$/,'questo.')} ${J.scenari.scenari[S.sc].nome} · ${LEGGI[S.le][1]} · voto ${pre('il',lungo(dataDi(vq())))}.${anelli(S.aulaProva)}`,auleConLegenda(S.aulaProva,['mpc1','mps1'])])}
  mostraProva()}
// se si ripetessero gli sbagli del 2018 o del 2022, su tutte le liste insieme e alla stessa distanza dal voto (pubblica.py)
const erroreDi=a=>Object.fromEntries(Object.entries(J.simula.errori[vq()][a].sposta).filter(([,d])=>d).map(([l,d])=>[l,Math.max(-MASSIMO,Math.min(MASSIMO,d))])),uguale=(a,b)=>J.ordine.every(l=>(a[l]||0)==(b[l]||0));
// una barra con le simulazioni su 100 dei tre esiti, e gli stessi numeri scritti sotto
const mostraEsiti=(barra,testo,q)=>{barra.replaceChildren(...['csx','nessuno','cdx'].flatMap((k,i)=>{if(!q[i])return[];const s=el('i');s.style.background=B[k][1];s.style.flex=q[i];return[s]}));testo.replaceChildren(...['Campo Largo','nessuno','centrodestra'].flatMap((n,i)=>{const s=el('span');s.style.setProperty('--c',B[['csx','nessuno','cdx'][i]][1]);s.append(el('b',q[i]),' '+n);return[s,' ']}))};
function errori(){
  $('mpes').querySelectorAll('.err').forEach(b=>{const a=b.dataset.a,x=J.simula.errori[vq()][a],d=erroreDi(a),su=Object.entries(x.allora).sort((p,q)=>Math.abs(q[1])-Math.abs(p[1])).slice(0,2),[,t,barra,n]=b.children;b.setAttribute('aria-pressed',uguale(d,S.mv));
    t.textContent=su.map(([l,e])=>`${P[l][1]} ${num(Math.abs(e))} punti ${e>0?'sopra':'sotto'}`).join(', ')+' i sondaggi';if(!PROVA.visto)return;const{v}=calcola(d,true);b.classList.toggle('attende',!v);if(!v){n.textContent='Sto facendo le simulazioni…';return}
    mostraEsiti(barra,n,interi([v[1],v[2],v[0]]))});
  const o=J.simula.errori[vq()]['2018'].giorni;$('mpeg').textContent=o==16?'due settimane':o<45?o+' giorni':`${Math.round(o/30)} mesi`}
const linkProva=()=>`${location.href.split('#')[0]}#prova~${S.sc}~${S.le}~${vq()}~${mosse().map(([p,d])=>p+':'+d).join(',')}`;
function leggiLink(){
  let h='';try{h=decodeURIComponent(location.hash)}catch{}const x=h.match(/^#prova~([\w-]+)~([\w-]+)~(\w+)~([\w:.,-]*)$/);if(!x||!J.scenari.scenari[x[1]]||!J.legge[x[2]])return false;
  S.sc=x[1];S.le=x[2];if(J.giorni[x[3]]!=null)S.qu=x[3];S.mv={};x[4].split(',').forEach(q=>{const[p,d]=q.split(':'),v=Math.round(10*d)/10;if(J.partenza[p]!=null&&v&&Math.abs(v)<=MASSIMO&&mosse().length<J.ordine.length-2)S.mv[p]=v});return true}
function mostraProva(){
  const L=J.ordine,m0=L.map(l=>J.partenza[l]),mv=mosse(),m=Motore.sposta(m0,L,Object.fromEntries(mv)),{v,id,tip}=calcola(),vero=quote(null,true);
  // all'inizio il Parlamento sarebbe lo stesso dell'emiciclo in alto: compare dopo la prima mossa e poi resta
  if(mv.length)S.mosso=true;$('mpk').classList.toggle('fermo',!S.mosso);
  L.forEach((l,i)=>{const e=$('mp-'+l),d=S.mv[l]||0,o=e.nextSibling;e.value=d;e.setAttribute('aria-valuetext',`${P[l][0]}: ${num(m[i])}%${d?`, ${seg(d)} punti`:''}`);o.replaceChildren(num(m[i])+'%',...(d?[el('small',seg(d))]:[]));e.parentNode.classList.toggle('mosso',!!d)});
  $('mpz').disabled=!mv.length;errori();const come=['2018','2022'].find(a=>mv.length&&uguale(erroreDi(a),S.mv));$('mpdt').textContent=lungo(dataDi(vq()));$('mpe').textContent='';
  fuga();if(S.mosso&&(tip||!$('mpc1').firstChild))aulaProva(tip||tipiciDi(),v,!mv.length);$('mpa').classList.toggle('attende',!tip);
  [$('im6'),$('im6')._copia].forEach(b=>{if(b)b.disabled=!v});                       // a calcolo in corso si salverebbe il Parlamento di prima
  $('mpr').classList.toggle('attende',!v);if(!v){if(PROVA.mostrato==null)return;$('mpf').textContent='Sto rifacendo le simulazioni…';return}
  const q=quote(v,!mv.length),K=[['csx','Campo Largo'],['nessuno','Nessuno'],['cdx','Centrodestra']];PROVA.mostrato=id;
  if(!$('mpv').children.length){$('mpv').append(...K.map(([k,n])=>{const d=el('div');d.style.setProperty('--c',B[k][1]);d.append(el('span',n),el('b',String(vero[0])),el('small'));return d}));$('mpb').append(...K.map(([k])=>{const i=el('i');i.style.setProperty('--c',B[k][1]);return i}))}
  K.forEach((_,i)=>{const d=$('mpv').children[i],b=d.children[1];contaFino(b,+b.textContent||0,q[i],350);d.children[2].textContent=q[i]!=vero[i]?`(${vero[i]})`:'';$('mpb').children[i].style.flexGrow=Math.max(.001,q[i])});
  const e=mv.map(([l])=>`${P[l][1]} ${conPerc('al',m[L.indexOf(l)])}`);
  $('mpf').textContent=mv.length?`${come?`Se i sondaggi sbagliassero come nel ${come}`:`Con ${e.length>1?e.slice(0,-1).join(', ')+' e '+e.at(-1):e[0]}`}, il Campo Largo avrebbe la maggioranza in ${su(q[0])} su 100, il centrodestra in ${q[2]}, nessuno in ${q[1]}.`:'Per ora questi sono i numeri della previsione. '+(S.mosso?'Muovi un cursore per cambiarli.':'Muovi un cursore o scegli un errore del passato: qui comparirà il Parlamento che ne risulterebbe.')}

// ---------- date e fatti ----------
function fatti(){const g=J.giorni[vq()],b=el('b',g==1?'manca un giorno':`mancano ${g} giorni`);$('mancano').replaceChildren(`Al voto del ${breveData(dataDi(vq()))} `.replace(/del (1|8|11) /,'dell’$1 '),b);$('calp').hidden=!!J.calendario.ufficiale}
// un riquadro per ogni mese con una data, come nel modello Francia: sopra i giorni, sotto che cosa succede, ma solo quando si tocca un giorno cerchiato. Le scadenze di legge (`prima`, in giorni) si
// calcolano dalla data del voto, quindi seguono l'ipotesi scelta; quelle senza una data stanno in un riquadro a parte. I mesi passati spariscono
const piu=(d,n)=>new Date(Date.parse(d)+n*864e5).toISOString().slice(0,10),dalAl=(a,b)=>a.slice(0,7)==b.slice(0,7)?`${+a.slice(8)}–${breveData(b)}`:`${breveData(a)} – ${breveData(b)}`;
function tappe(q=vq()){
  const C=J.calendario,V=dataDi(q),o=$('cal'),oggi=new Date().toLocaleDateString('sv'),nomeMese=(a,m)=>new Date(Date.UTC(a,m-1,1)).toLocaleDateString('it-IT',{month:'long',timeZone:'UTC'});
  const tutte=[...C.tappe.filter(t=>!t.solo||t.solo==q).map(t=>{if(t.prima==null)return{...t,giorni:t.data?[t.data,...(t.altre||[])]:[]};const a=piu(V,-t.prima),b=t.fino==null?a:piu(V,-t.fino),g=[];for(let d=a;d<=b;d=piu(d,1))g.push(d);return{...t,data:a,giorni:g,quando:t.entro?`Entro ${pre('il',breveData(a))}`:t.fino==null?breveData(a):dalAl(a,b)}}),
    {data:V,giorni:[V],voto:1,quando:breveData(V),titolo:C.ufficiale?'Si vota per il Parlamento':'Il voto per il Parlamento',testo:C.ufficiale?'La data è ufficiale.':q=='voto'?'È la data di cui si parla di più, ma non è ufficiale.':'È la prima domenica dopo la fine della legislatura: un’ipotesi di comodo, perché si potrebbe votare fino al 22 dicembre.'}];
  const T=tutte.filter(t=>t.data).sort((a,b)=>a.data.localeCompare(b.data)||(b.voto||0)-(a.voto||0)),senza=tutte.filter(t=>!t.data),fine=t=>t.giorni.at(-1),pros=T.find(t=>fine(t)>=oggi),mesi=[...new Set(T.map(t=>t.data.slice(0,7)))],vivi=mesi.filter(m=>m>=oggi.slice(0,7)),M=vivi.length?vivi:mesi,tipo=t=>(t.voto?'voto':t.circa?'circa':'')+(t.data&&fine(t)<oggi?' fatta':'');
  const Q=Object.keys(J.giorni);$('calq').hidden=Q.length<2;gruppo($('calq'),Q.map(k=>[k,k=='voto'?`Voto ${pre('il',breveData(C.voto))}`:'Scadenza naturale']),q,tappe);
  $('caln').textContent=C.ufficiale?'La data del voto è ufficiale. Tocca un giorno cerchiato per sapere che cosa succede.':'La data del voto non è ufficiale: le scadenze di legge sono calcolate in base a quella scelta qui sotto e si spostano se cambia. Tocca un giorno cerchiato per sapere che cosa succede; quelli tratteggiati sono ancora incerti.';
  const voce=t=>{const r=el('li',null,tipo(t)+(t==pros?' pros':'')),d=el('div'),n=t.data?Math.round((Date.parse(t.data)-Date.parse(oggi))/864e5):0,qn=el('small',t.quando),p=el('p',t.testo+' '),h=el('span',t.data?String(+t.data.slice(8)):'?','ev '+tipo(t));h.setAttribute('aria-hidden','true');
    if(t.data&&!t.circa)qn.append(' · ',el('em',fine(t)<oggi?'trascorso':n<0?'in corso':n==0?'oggi':n==1?'domani':`tra ${n} giorni`));
    if(t.fonte){const x=el('a','Fonte');x.href=t.fonte;x.target='_blank';x.rel='noopener';x.setAttribute('aria-label','Fonte: '+t.titolo);p.append(x)}
    d.append(qn,el('strong',t.titolo),p);r.append(h,d);return r};
  // si apre un giorno alla volta; un secondo tocco lo richiude
  const giorni=new Map(),liste=[];let aperto=null;
  const apri=id=>{aperto=aperto==id?null:id;const E=aperto?T.filter(t=>t.giorni.includes(aperto)):[];giorni.forEach((b,g)=>{b.setAttribute('aria-expanded',g==aperto);b.classList.toggle('qui',E.some(t=>t.giorni.includes(g)))});liste.forEach(([k,l])=>{const v=aperto?.startsWith(k)?E:[];l.replaceChildren(...v.map(voce));l.hidden=!v.length})};
  o.replaceChildren(...M.map((k,i)=>{
    const [a,m]=k.split('-').map(Number),s=el('section',null,'card mese'),g=el('div',null,'giorni'),l=el('ol',null,'date'),nm=nomeMese(a,m);
    l.setAttribute('aria-live','polite');l.hidden=true;liste.push([k,l]);g.append(...'LMMGVSD'.split('').map(x=>{const i=el('i',x);i.setAttribute('aria-hidden','true');return i}));
    const primo=(new Date(Date.UTC(a,m-1,1)).getUTCDay()+6)%7,quantiG=new Date(Date.UTC(a,m,0)).getUTCDate();
    for(let d=1;d<=quantiG;d++){const id=`${k}-${String(d).padStart(2,'0')}`,E=T.filter(t=>t.giorni.includes(id)),t=E[0],b=el(t?'button':'b',String(d),(t?'ev '+tipo(t):'')+(id==oggi?' oggi':''));if(d==1)b.style.gridColumn=primo+1;if(t){b.type='button';b.title=E.map(x=>x.titolo).join('; ');b.setAttribute('aria-label',`${breveData(id)}: ${b.title}`);b.setAttribute('aria-expanded',false);b.onclick=()=>apri(id);giorni.set(id,b)}else b.setAttribute('aria-hidden','true');g.append(b)}
    s.append(el('h3',`${nm[0].toUpperCase()+nm.slice(1)} ${a}`),g,l);
    if(M[i+1]){const [a2,m2]=M[i+1].split('-').map(Number),v=[];for(let x=a*12+m;x<a2*12+m2-1;x++)v.push(nomeMese(Math.floor(x/12),x%12+1));if(v.length)s.append(el('p',`${/^a/.test(v[0])?'Ad':'A'} ${v.length>1?v.slice(0,-1).join(', ')+' e '+v.at(-1):v[0]} nessuna scadenza.`,'m vuoti'))}
    return s}),...(senza.length?[(()=>{const s=el('section',null,'card mese senza'),l=el('ol',null,'date');l.append(...senza.map(voce));s.append(el('h3','Ancora senza una data'),l);return s})()]:[]))}

const TESTI={
  silenzio:['La previsione è sospesa fino al voto','Nei quindici giorni prima delle elezioni la legge vieta di diffondere sondaggi, anche se fatti prima. Per questo, fino alla chiusura dei seggi, non mostriamo la previsione, la media e l’elenco dei sondaggi. I programmi dei partiti, il test e le mappe restano consultabili.'],
  votato:['Si è votato: la previsione è conclusa','La previsione non viene più aggiornata e non è più mostrata. Restano l’ultima media calcolata, tutti i sondaggi raccolti e le verifiche sulle elezioni passate.'],
  scaduto:['La previsione è sospesa','Le date del voto che avevamo ipotizzato sono passate e non ne conosciamo ancora una nuova. La previsione riprenderà quando la nuova data sarà nota. Intanto resta la media dei sondaggi.']};
async function via_(){
  const r=await fetch('dati/pubblico.json',{cache:'no-cache'});if(!r.ok)throw new Error('dati '+r.status);J=await r.json();await caricaLoghi;crediti($('loghi'),x=>x.oggi);
  const C=J.calendario,F=faseVoto(C);S.qu=Object.keys(J.giorni)[0]||'oggi';
  const a=$('agg');a.replaceChildren();[['Ultimo aggiornamento',lungo(J.oggi)],['Ultimo sondaggio',lungo(J.ultimo_sondaggio),'slargo']].forEach(([k,v,c])=>{const s=el('span',k+': ',c);s.append(el('b',v));a.append(s)});if(F=='attiva'){const s=el('span','Sondaggi usati: ','slargo'),g=el('span');s.append(el('b',mil(J.sondaggi)));g.id='mancano';a.append(s,g)}
  const vecchi=Math.floor((Date.now()-new Date(J.oggi+'T12:00'))/864e5);if(F=='attiva'&&vecchi>3)a.append(el('span',`Attenzione: i dati non si aggiornano da ${vecchi} giorni.`,'att'));
  if(F!='attiva'){                                                                // niente previsione: si tolgono le parti che la mostrano, e nei giorni del divieto anche i sondaggi
    const [t,x]=TESTI[F];$('tit').textContent=t;$('intro').textContent=x;document.title=t;const via=['scelte','mip','mipan','kpi','aula','fin','mpc','and','s1','s4','s8','ptzc','nonso'];if(F=='silenzio')via.push('s3','s5','s6','s7','appr','agg');via.forEach(i=>$(i)?.remove())}
  else{$('dv').textContent=lungo(C.voto);if(C.ufficiale){$('dvt').textContent='Si vota il ';$('dvn').textContent='.'}else $('dvn').textContent='.'}
  const scenario=F=='attiva'&&leggiLink();if(F=='attiva')await serve(S);$('tutto').hidden=false;if(F=='attiva'){comandiAula();ipotesiNelMenu()}
  schede('sk1',[['sk1-coal','Per coalizione',coalizioni],['sk1-part','Per partito']]);schede('sk4',[['sk4-alle','Le alleanze',fuga],['sk4-corte','La Corte Costituzionale']]);schede('sk3',[['sk3-media','La media',media],['sk3-mese','L’ultimo mese'],['sk3-uno','Uno per uno',ultimo],['ptzc','Dalla media alla stima']]);schede('sk5',[['sk5-voti','Previsti e veri',prova],['sk5-errore','L’errore medio'],['sk5-ascesa','Partiti in ascesa'],['sk5-regole','Regole provate']]);
  const tutto=()=>{if(F=='attiva'){previsione();partenza();if(J.finale){$('fin').hidden=false;risultatoFinale($('finb'),J)}}else if(F!='silenzio')prova();if(F!='silenzio'){media();ultimo();confronto();ricostruzione();if($('dso').open)elenco();if($('dis').open)istituti()}};rifai=tutto;tutto();
  if(F!='silenzio'){$('dso').addEventListener('toggle',()=>$('dso').open&&elenco());$('dis').addEventListener('toggle',()=>$('dis').open&&istituti());
    salva('im2','media-sondaggi',()=>['La media dei sondaggi',`Intenzioni di voto alle politiche, aggiornate ${pre('al',lungo(J.oggi))}.`,[['',$('med').querySelector('svg')]]]);
    salva('im3','ultimo-sondaggio',()=>[`Il sondaggio ${J.elenco[S.ul][1]} ${pre('del',lungo(J.elenco[S.ul][0]))}`,$('uln').textContent,[['',$('ulg').querySelector('svg')]]])}
  if(F=='attiva'){$('cri').onclick=scrutinio;salva('im1','maggioranza',()=>(scrutinio.fine?.(),['Chi avrà la maggioranza?',`${riassumi(ora())} ${$('csc').textContent}.`,[['',$('campo').querySelector('svg')]]]));
    salva('im4','andamento',()=>['Come è cambiata la previsione',$('andn').textContent,[['',$('andg').querySelector('svg')]]])}
  let w=innerWidth;addEventListener('resize',()=>{if(innerWidth!=w){w=innerWidth;clearTimeout(via_.t);via_.t=setTimeout(()=>{PRIMA=null;tutto()},150)}});condividi(F=='attiva'?'Chi avrà la maggioranza nel prossimo Parlamento?':$('tit').textContent);if(scenario)$('mpc').scrollIntoView();else if(location.hash)document.getElementById(location.hash.slice(1))?.scrollIntoView()}
via_().catch(async e=>{console.error(e);if(await riparti(e))return;$('tutto').classList.add('guasto');$('agg').textContent='I dati non si sono caricati. Prova a ricaricare la pagina.'});
