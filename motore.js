// lo stesso calcolo di scripts/simula.py e scripts/legge.py, rifatto nel browser per «Metti alla prova»: il lettore sposta quanti partiti vuole e il conto si rifa' da capo.
// Se cambia la legge o il metodo si cambiano insieme questo file e quei due; il controllo e' scripts/prova_motore.mjs, che confronta seggi e probabilita'.
// Nessun numero della previsione nasce qui: le probabilita' mostrate sono quelle ufficiali piu' la differenza calcolata qui, con gli stessi numeri a caso prima e dopo.
const Motore=(()=>{
  const somma=v=>{let t=0;for(const x of v)t+=x;return t},piuAlto=v=>{let k=0;for(let i=1;i<v.length;i++)if(v[i]>v[k])k=i;return k};
  // quozienti interi e piu' alti resti: [seggi, resti, chi ha avuto un seggio con il resto]
  function resti(voti,S){
    const V=voti.map(Math.floor),t=somma(V),g=V.length;if(!t)return[V.map(()=>0),V.map(()=>0),V.map(()=>false)];
    const q=Math.max(1,Math.floor(t/Math.max(S,1))),n=V.map(v=>Math.floor(v/q)),r=V.map((v,i)=>v-n[i]*q),k=V.map((v,i)=>r[i]+v*1e-12-(v>0?0:1e18)),o=V.map((_,i)=>i).sort((a,b)=>k[b]-k[a]||a-b),piu=V.map(()=>false);
    let m=S-somma(n);for(let i=0;i<g&&i<m;i++)if(V[o[i]]>0)piu[o[i]]=true;piu.forEach((p,i)=>{if(p)n[i]++});m=somma(n)-S;
    while(m>0){let j=-1;for(let i=0;i<g;i++)if(n[i]>0&&(j<0||r[i]<r[j]))j=i;n[j]--;m--}
    while(m<0)for(const j of o)if(V[j]>0&&m<0){n[j]++;m++}
    return[n,r,piu]}
  // coalizioni e liste ammesse; PR: quota piu' alta in una regione (solo Senato)
  function ammesse(P,coal,g,R,PR){
    const tre=P.map((p,i)=>p>=R.soglia_lista||!!PR&&PR[i]>=R.soglia_regione_senato),C=Array(g).fill(0),ok=[],li=P.map(()=>false);P.forEach((p,i)=>C[coal[i]]+=p);
    for(let k=0;k<g;k++){const m=[];coal.forEach((c,i)=>{if(c==k)m.push(i)});
      if(m.length==1){ok[k]=li[m[0]]=tre[m[0]];continue}
      ok[k]=C[k]>=R.soglia_coalizione&&m.some(i=>tre[i]);if(!ok[k])continue;m.forEach(i=>li[i]=tre[i]);
      if(R.ripescaggio){let j=-1;m.forEach(i=>{if(!tre[i]&&P[i]>0&&(j<0||P[i]>P[j]))j=i});if(j>=0)li[j]=true}}
    return{C,ok,li}}
  function dentro(sc,V,coal,g){const out=V.map(()=>0);for(let k=0;k<g;k++){const m=[];coal.forEach((c,i)=>{if(c==k)m.push(i)});if(m.length==1)out[m[0]]=sc[k];else if(m.length&&sc[k])resti(m.map(i=>V[i]),sc[k])[0].forEach((n,j)=>out[m[j]]=n)}return out}
  const sciolte=(C,P,coal,g,R,PR)=>{const d=Array(g).fill(0);coal.forEach(c=>d[c]++);return P.map((p,i)=>C[coal[i]]<R.soglia_coalizione&&d[coal[i]]>1&&(p>=R.soglia_lista||!!PR&&PR[i]>=R.soglia_regione_senato))};
  // tetto del Senato, comma 1-ter
  function togli(ss,re,pi,CR,tot,a,k){
    const via=r=>{const t=[],l=[];for(let j=0;j<ss[r].length;j++)if(j!=a&&CR[r][j]>0){t.push(j);if(!pi[r][j])l.push(j)}let j;ss[r][a]--;
      if(l.length){j=l.reduce((x,y)=>re[r][y]>re[r][x]?y:x);pi[r][j]=true}else if(t.length)j=t.reduce((x,y)=>CR[r][y]>CR[r][x]?y:x);else{ss[r][a]++;return false}ss[r][j]++;return true};
    let fatte=new Set();const R=ss.map((_,r)=>r);
    for(const r of R.filter(r=>pi[r][a]).sort((x,y)=>re[x][a]-re[y][a]||x-y)){if(k<=0)return;if(via(r)){k--;fatte.add(r)}}
    const o=[...R].sort((x,y)=>CR[x][a]/Math.max(tot[x],1)-CR[y][a]/Math.max(tot[y],1)||x-y);let giro=0;
    while(k>0&&giro<40){const prima=k;for(const r of o){if(k<=0)return;if(fatte.has(r)||ss[r][a]<=1)continue;if(via(r))k--}fatte=new Set();giro++;if(prima==k&&giro>1)return}}
  // un'elezione. VC voti Camera per lista nelle 18 regioni; VR [regione][lista] voti Senato; AT voti in Valle d'Aosta e Trentino-Alto Adige; TC, TS altri voti; atC, atS eletti la' per coalizione
  function assegna(M,R,coal,g,VC,VR,AT,TC,TS,atC,atS){
    VC=VC.map(Math.floor);VR=VR.map(v=>v.map(Math.floor));const L=VC.length,NC=VC.map((v,i)=>v+AT[i]),NS=AT.map((v,i)=>v+VR.reduce((a,r)=>a+r[i],0)),tC=somma(NC)+TC,tS=somma(NS)+TS,PC=NC.map(v=>100*v/tC),PS=NS.map(v=>100*v/tS),tr=VR.map(somma),PR=PC.map((_,i)=>Math.max(...VR.map((r,k)=>100*r[i]/Math.max(1,tr[k]))));
    const c=ammesse(PC,coal,g,R),s=ammesse(PS,coal,g,R,PR),a=piuAlto(c.C.map((x,k)=>c.ok[k]?x:-1)),b=piuAlto(s.C.map((x,k)=>s.ok[k]?x:-1)),premio=!!R.premio&&a==b&&c.C[a]>=R.soglia_premio&&s.C[b]>=R.soglia_premio;
    // Camera
    const tot=M.seggi.camera.italia,cif=Array(g).fill(0);VC.forEach((v,i)=>{if(c.ok[coal[i]])cif[coal[i]]+=v});const S=premio?tot-R.premio_camera:tot;let sc=resti(cif,S)[0];const oltre=premio&&sc[a]+atC[a]+R.premio_camera>R.tetto_camera,suoi=R.tetto_camera-R.premio_camera-atC[a];
    if(oltre){sc=resti(cif.map((x,k)=>k==a?0:x),S-suoi)[0];sc[a]=suoi}
    let camera;const kc=sciolte(c.C,PC,coal,g,R);
    if(kc.some(Boolean)){                                                         // una coalizione sotto il 10%: le sue liste sopra il 3% corrono da sole
      const x=[...cif,...VC.map((v,i)=>kc[i]?v:0)];let n;if(oltre){x[a]=0;n=resti(x,S-suoi)[0];n[a]=suoi}else n=resti(x,S)[0];sc=n.slice(0,g);camera=dentro(sc,VC.map((v,i)=>c.li[i]?v:0),coal,g).map((v,i)=>v+n[g+i])}
    else camera=dentro(sc,VC.map((v,i)=>c.li[i]?v:0),coal,g);
    // Senato, regione per regione
    const ks=sciolte(s.C,PS,coal,g,R,PR),sole=ks.some(Boolean),CR=VR.map(r=>{const x=Array(g).fill(0);r.forEach((v,i)=>{if(s.ok[coal[i]])x[coal[i]]+=v});return sole?[...x,...r.map((v,i)=>ks[i]?v:0)]:x}),ss=[],re=[],pi=[];
    CR.forEach((x,k)=>{const[n,r,p]=resti(x,premio?M.regioni.seggi[k][0]-(R.premio_regioni?R.premio_regioni[k]:M.regioni.seggi[k][1]):M.regioni.seggi[k][0]);ss.push(n);re.push(r);pi.push(p)});
    if(premio){const t=ss.reduce((x,r)=>x+r[a],0)+atS[a]+R.premio_senato-R.tetto_senato;if(t>0)togli(ss,re,pi,CR,tr,a,t)}
    const senato=Array(L).fill(0);ss.forEach((r,k)=>{dentro(r.slice(0,g),VR[k].map((v,i)=>s.li[i]?v:0),coal,g).forEach((n,i)=>senato[i]+=n);if(sole)for(let i=0;i<L;i++)senato[i]+=r[g+i]});
    return{camera,senato,premio:premio?a:-1,quotaC:c.C,quotaS:s.C}}

  // numeri a caso ripetibili: stesso seme, stessa sequenza, qualunque siano i voti scelti
  function caso(s){let serbo=null;const u=()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
    return()=>{if(serbo!=null){const x=serbo;serbo=null;return x}const r=Math.sqrt(-2*Math.log(1-u())),a=2*Math.PI*u();serbo=r*Math.sin(a);return r*Math.cos(a)}}
  function cholesky(K){const n=K.length,L=K.map(()=>Array(n).fill(0));for(let i=0;i<n;i++)for(let j=0;j<=i;j++){let s=K[i][j];for(let k=0;k<j;k++)s-=L[i][k]*L[j][k];L[i][j]=i==j?Math.sqrt(s):s/L[j][j]}return L}
  // m: stima di partenza per lista, nell'ordine L. n simulazioni, oppure n=0: una sola elezione senza errori, con esattamente quei voti
  function corri(M,{m,L,coalizioni,regole,giorni,n,seme=2027}){
    const nomi=Object.keys(coalizioni),g=nomi.length,di={};nomi.forEach((c,k)=>coalizioni[c].forEach(l=>di[l]=k));const coal=L.map(l=>di[l]),ix={};L.forEach((l,i)=>ix[l]=i);const Q=L.length,X=M.regioni,[ea,eb,legame,gl]=M.errori,bl=L.map(l=>M.blocchi[l]||l),z=n?caso(seme):()=>0;
    const K=bl.map((x,i)=>bl.map((y,j)=>i==j?1:x==y?Math.max(legame,-.9/Math.max(1,bl.filter(b=>b==x).length-1)):0)),C=cholesky(K),amp=Math.sqrt(ea*ea+eb*eb*giorni/100),altri=Math.max(.5,100-somma(m)),w=somma(X.voti),W=X.voti.map(v=>v/w),I=X.voti.map((_,k)=>[...X.indici.map(r=>r[k]),1]),sp=M.speciali,r22=sp.quote_2022,RC=M.rumori[1],RS=M.rumori[0];
    const T=()=>{if(!n)return 1;let c=0;for(let i=0;i<gl;i++){const x=z();c+=x*x}return Math.sqrt(gl/c)},fuori=[];
    for(let t=0;t<(n||1);t++){
      const e=L.map(()=>z()),s1=T()*amp,S=m.map((v,i)=>{let x=0;for(let k=0;k<=i;k++)x+=C[i][k]*e[k];return Math.max(0,Math.sqrt(Math.max(v,.05))+x*s1)**2}),s2=T()*amp;S.push(Math.max(0,Math.sqrt(altri)+z()*s2)**2);
      const Z=S.map(v=>Math.max(0,Math.sqrt(v)+z()*RS*.5)**2),tS=somma(S),tZ=somma(Z),PC=S.map(v=>100*v/tS),PSn=Z.map(v=>v/tZ);
      // Valle d'Aosta, Trentino-Alto Adige, Estero
      const q=(...k)=>k.reduce((a,l)=>a+(ix[l]!=null?PC[ix[l]]:0),0),f={cdx:q('fdi','lega','fi','nm')/r22.cdx,csx:q('pd','avs','pe')/r22.csx,m5s:q('m5s')/r22.m5s},
        gruppi=v=>{const x=Array(g+4).fill(0),p=(l,k)=>{if(di[l]!=null)x[di[l]]+=k};p('fdi',(v.cdx||0)*f.cdx);p('pd',(v.csx||0)*f.csx);p('m5s',(v.m5s||0)*f.m5s);p('az',(v.az||0)*q('az')/r22.az);p('iv',(v.az||0)*q('iv')/r22.az);p('fn',somma(Object.values(v))*q('fn')/100);['svp','aut','maie','usei'].forEach((k,j)=>x[g+j]=v[k]||0);return x.map(y=>y*Math.exp(z()*RC))},
        conta=(A,s)=>s.forEach((x,k)=>A[Math.min(k,g)]+=x),sede={};
      for(const c of['camera','senato']){const A=Array(g+1).fill(0),E=Array(g+1).fill(0),tn=Array(g+4).fill(0);for(const nome in sp[c]){const x=gruppi(sp[c][nome]);A[Math.min(piuAlto(x),g)]++;if(nome!='Valle d\'Aosta')x.forEach((y,k)=>tn[k]+=y)}if(c=='camera')conta(A,resti(tn,3)[0]);sp['estero_'+c].forEach(v=>conta(E,resti(gruppi(v),4)[0]));sede[c]=[A,E]}
      const AT=X.at.map((x,i)=>PC[i]*x*X.voti_at/100),TA=X.voti_at-somma(AT),tot=w+X.voti_at;
      // Senato per regione: tolti i voti di Valle d'Aosta e Trentino-Alto Adige, si corregge finche' tornano i totali di lista e di regione
      const PS=PSn.map((v,j)=>Math.max(100*(v*tot-(j<Q?AT[j]:TA))/w,1e-6));
      const V=I.map((r,k)=>r.map((x,j)=>PS[j]*x*W[k]*Math.exp(z()*X.rumore)));
      for(let giro=0;giro<12;giro++){for(let j=0;j<=Q;j++){let s=0;for(let k=0;k<18;k++)s+=V[k][j];s=PS[j]/s;for(let k=0;k<18;k++)V[k][j]*=s}for(let k=0;k<18;k++){const s=100*W[k]/somma(V[k]);for(let j=0;j<=Q;j++)V[k][j]*=s}}
      const VC=AT.map((x,i)=>Math.max(0,PC[i]/100*tot-x)),TC=tot-somma(VC)-somma(AT),VR=V.map(r=>r.slice(0,Q).map(x=>x*w/100)),TS=V.reduce((a,r)=>a+r[Q]*w/100,0)+TA;
      const o=assegna(M,regole,coal,g,VC,VR,AT,TC,TS,sede.camera[0],sede.senato[0]),xc=sede.camera[0].map((x,k)=>x+sede.camera[1][k]),xs=sede.senato[0].map((x,k)=>x+sede.senato[1][k]),sc=xc.slice(),ss=xs.slice();
      o.camera.forEach((x,i)=>sc[coal[i]]+=x);o.senato.forEach((x,i)=>ss[coal[i]]+=x);if(o.premio>=0){sc[o.premio]+=regole.premio_camera;ss[o.premio]+=regole.premio_senato}
      let vince=-1;for(let k=0;k<g;k++)if(sc[k]>=M.seggi.camera.maggioranza&&ss[k]>=M.seggi.senato.maggioranza)vince=k;
      fuori.push({sc,ss,vince,lc:o.camera,ls:o.senato,xc,xs,premio:o.premio,quota:o.quotaC})}
    return{nomi,casi:fuori}}
  const esiti=r=>{const n=r.casi.length,a=r.nomi.indexOf('cdx'),b=r.nomi.indexOf('csx'),x=[0,0,0];r.casi.forEach(c=>x[c.vince==a?0:c.vince==b?1:2]++);return x.map(v=>100*v/n)};
  // il Parlamento tipico di ogni esito. Un risultato si riassume in una riga: seggi di cdx e csx alla Camera e al Senato, poi quelli di ogni lista nelle due Camere
  const mediane=X=>X[0].map((_,j)=>{const a=X.map(x=>x[j]).sort((p,q)=>p-q),h=a.length>>1;return a.length%2?a[h]:(a[h-1]+a[h])/2}),vicino=(X,m)=>{const d=X.map(x=>x.reduce((s,y,j)=>s+Math.abs(y-m[j]),0));return d.indexOf(Math.min(...d))};
  function perEsito(r){const a=r.nomi.indexOf('cdx'),b=r.nomi.indexOf('csx'),g={csx:[],nessuno:[],cdx:[]};r.casi.forEach(c=>g[c.vince==a?'cdx':c.vince==b?'csx':'nessuno'].push({c,x:[c.sc[a],c.sc[b],c.ss[a],c.ss[b],...c.lc,...c.ls]}));return g}
  // la prova del lettore. base: gli stessi numeri a caso senza spostamenti. tipici: le righe mostrate nella previsione ufficiale: anche qui si parte da quelle e si aggiunge la differenza,
  // poi si sceglie la simulazione vera piu' vicina, cosi' un piccolo spostamento cambia poco anche l'emiciclo
  const base=r=>({e:esiti(r),m:Object.fromEntries(Object.entries(perEsito(r)).map(([k,v])=>[k,v.length?mediane(v.map(y=>y.x)):null]))});
  function prova(r,z,tipici){const v=esiti(r),tip={};for(const[k,g]of Object.entries(perEsito(r))){if(!g.length)continue;const X=g.map(y=>y.x),m=mediane(X),t=tipici[k],u=z.m[k],{lc,ls,xc,xs,premio}=g[vicino(X,t&&u?m.map((y,j)=>t[j]+y-u[j]):m)].c;tip[k]={lc,ls,xc,xs,premio}}
    return{d:v.map((y,i)=>y-z.e[i]),tip}}
  // sposta: {lista: variazione}. Le liste spostate prendono il loro valore, tutte le altre (anche quelle fuori elenco) si dividono in proporzione cio' che resta
  function sposta(m,L,d){const q=m.map((v,i)=>d[L[i]]?Math.max(.3,v+d[L[i]]):v),mosse=L.map(l=>!!d[l]),a=somma(q.filter((_,i)=>mosse[i])),b=somma(m.filter((_,i)=>mosse[i])),r=(100-a)/(100-b);return q.map((v,i)=>mosse[i]?v:v*r)}
  return{resti,assegna,corri,esiti,sposta,mediane,vicino,base,prova}})();
if(typeof module!='undefined')module.exports=Motore;
// lo stesso file, caricato come lavoratore a parte: cosi' il conto non blocca la pagina
if(typeof WorkerGlobalScope!='undefined'&&self instanceof WorkerGlobalScope){let M,basi={};onmessage=({data:x})=>{if(x.M){M=x.M;basi={};return}const{id,chiave,tipici,...o}=x,z=basi[chiave]??=Motore.base(Motore.corri(M,{...o,m:o.m0}));postMessage({id,...Motore.prova(Motore.corri(M,o),z,tipici)})}}
