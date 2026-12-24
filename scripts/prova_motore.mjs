// Controlla che motore.js (il conto rifatto nel browser) dia gli stessi risultati di legge.py e simula.py. Da lanciare quando cambia la legge o il metodo:
//   python scripts/simula.py && python scripts/pubblica.py && python scripts/simula.py --griglia && node scripts/prova_motore.mjs
// 1) legge: le stesse elezioni (voti preparati da legge.py con «python scripts/prova_motore.py») devono dare gli stessi seggi, tutti;
// 2) probabilita': senza spostamenti e spostando una lista, contro la griglia calcolata da «simula.py --griglia», che resta in cache e non fa parte del giro di ogni giorno.
import {createRequire} from 'node:module';import {readFileSync} from 'node:fs';import {execFileSync} from 'node:child_process';import {fileURLToPath} from 'node:url';import path from 'node:path';
const qui=path.dirname(fileURLToPath(import.meta.url)),Q=path.join(qui,'..'),leggi=f=>JSON.parse(readFileSync(path.join(Q,f),'utf8'));
// motore.js e' uno script da browser, senza moduli: si esegue in una funzione
const modulo={exports:{}};new Function('module','self',readFileSync(path.join(Q,'motore.js'),'utf8'))(modulo,{});const X=modulo.exports,J=leggi('dati/pubblico.json'),V=leggi('cache/griglia.json'),M=J.motore,L=J.ordine;let errori=0;
if(V.oggi!=J.oggi||L.some(l=>V.partenza[l]!=J.partenza[l])){console.log('cache/griglia.json è di un altro calcolo: lanciare «python scripts/simula.py --griglia»');process.exit(1)}
const casi=JSON.parse(execFileSync(process.env.PYTHON||'python',[path.join(qui,'prova_motore.py')],{maxBuffer:1<<28,encoding:'utf8'}));let diversi=0;
for(const c of casi){const o=X.assegna(M,J.legge[c.legge],c.coal,Math.max(...c.coal)+1,c.VC,c.VR,c.AT,c.TC,c.TS,c.atc,c.ats);if(o.premio!=c.premio||o.camera.join()!=c.camera.join()||o.senato.join()!=c.senato.join()){diversi++;if(diversi<4)console.log('DIVERSO',c.legge,c.tipo,o.premio,c.premio,o.camera.join(),'|',c.camera.join(),'|',o.senato.join(),'|',c.senato.join())}}
console.log(`legge: ${casi.length} elezioni, ${diversi} diverse`);errori+=diversi;
const m=L.map(l=>J.partenza[l]),N=2000;let peggio=0,somma=0,k=0,t0=Date.now(),conti=0;
for(const sc of Object.keys(J.scenari.scenari))for(const le of Object.keys(J.legge)){
  const q='voto',o={L,coalizioni:J.scenari.scenari[sc].coalizioni,regole:J.legge[le],giorni:J.giorni[q],n:N},r=J.risultati[`${sc}|${le}|${q}`],vero=[r.maggioranza.cdx,r.maggioranza.csx,r.nessuna],z=X.esiti(X.corri(M,{...o,m}));conti++;
  const mio=z.map((x,i)=>Math.abs(x-vero[i]));console.log(sc,le,'senza spostamenti',z.map(x=>x.toFixed(1)).join(' '),'| ufficiale',vero.join(' '));if(Math.max(...mio)>4){errori++;console.log('  TROPPO LONTANO')}
  for(const l of['fdi','m5s','fn','az'])for(const d of[-3,3]){const v=X.esiti(X.corri(M,{...o,m:X.sposta(m,L,{[l]:d})})),g=V.griglia[`${sc}|${le}|${q}`][l][V.passi.indexOf(d)];conti++;v.forEach((x,i)=>{const y=Math.abs(vero[i]+x-z[i]-g[i]);peggio=Math.max(peggio,y);somma+=y;k++;if(y>6){errori++;console.log('  LONTANO',sc,le,l,d,(vero[i]+x-z[i]).toFixed(1),g[i])}})}}
console.log(`spostamenti: scarto medio ${(somma/k).toFixed(2)}, massimo ${peggio.toFixed(1)} punti; ${((Date.now()-t0)/conti).toFixed(0)} ms per ${N} simulazioni`);
console.log(errori?`${errori} PROBLEMI`:'tutto a posto');process.exit(errori?1:0);
