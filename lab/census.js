// Exhaustively traverse the legal tree. No Laya calls. Uses exactly the same
// transition, rounding, random environmental conditions and action menu as play().
import { begin, project, conditions } from '../src/engine.js';
import { policy } from '../src/scenario.js';
import { menu, quarter } from './quarter.js';
import { writeFileSync } from 'node:fs';
const spec=quarter(42);
const weeks=Array.from({length:spec.steps},(_,i)=>({c:conditions(spec,i+1),choices:menu(spec,i+1).map(a=>({id:a.id,g:policy(a.weights)}))}));
const capacity=weeks.reduce((n,w)=>n*w.choices.length,1);
const exact=new Float64Array(capacity),rounded=new Float64Array(capacity);
const arcs=new Float64Array(capacity);
const counts={},examples={},sequence=[],bands={};
let visited=0,early=0,branches=0,min=Infinity,max=-1,exampleMin,exampleMax;
function visit(prev,t,arc=0){
  // Three fixed checkpoints. Retain only headcount and whole morale at each.
  if(t===4||t===8||t===13){
    const snapshot=prev.people*101+Math.round(prev.health);
    if(!Number.isSafeInteger(snapshot)||snapshot<0||snapshot>=10000)throw Error('Bad snapshot.');
    arc=arc*10000+snapshot;
  }
  if(t===spec.steps||!prev.people){
    const {people:p,stock:s,health:h,backlog:b}=prev;
    if(t<spec.steps)early++;
    // Position encoding is one-to-one within checked limits, with no hashes.
    const v=((p*10001+Math.round(100*s))*10001+Math.round(100*h))*100000+Math.round(100*b);
    if(!Number.isSafeInteger(v)||p<0||b<0||b>=999.99||h<0||s<0||s>100||h>100)throw Error('Encoding out of range.');
    arcs[visited]=arc;exact[visited]=v;rounded[visited]=((p*101+Math.round(s))*101+Math.round(h))*1001+Math.round(b);
    if(!counts[p])examples[p]=sequence.slice(0,t);
    counts[p]=(counts[p]||0)+1;
    const index=Math.min(9,Math.floor(h/10));
    if(!bands[p])bands[p]=Array(10).fill(0);
    bands[p][index]++;
    // Keep one reproducible path at each extreme, alongside aggregate counts.
    if(p<min){min=p;exampleMin=sequence.slice(0,t);}
    if(p>max){max=p;exampleMax=sequence.slice(0,t);}
    visited++;return;
  }
  const w=weeks[t];
  for(const {id,g} of w.choices){
    sequence[t]=id;
    const next=project(spec,prev,g,w.c).state;
    branches++;
    visit(next,t+1,arc);
  }
}
function different(a){
  const sorted=a.subarray(0,visited).sort();
  let n=0;
  for(let j=0;j<sorted.length;j++)if(!j||sorted[j]!==sorted[j-1])n++;
  return n;
}
visit(begin(spec).frames[0].state,0);
const census={seed:spec.seed,menus:weeks.map(w=>w.choices.length),capacity,visited,early,branches,
  exact:different(exact),rounded:different(rounded),arcs:different(arcs),min,max,exampleMin,exampleMax,counts,examples,bands};
console.log(JSON.stringify({...census,examples:undefined,counts:undefined,bands:undefined}));
writeFileSync(new URL('./data/census.json',import.meta.url),JSON.stringify(census)+'\n');
