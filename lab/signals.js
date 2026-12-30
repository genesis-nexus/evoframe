import { actions,ids } from './quarter.js';

// Only visible signals go into the decision model. A pressure flag combines a
// scheduled deadline/review with low morale. No projected outcomes are supplied.
export const rubric='office-signals/1';
export function signal(o){
  const strain=o.morale<55||o.stress, cash=o.cash<45, pending=o.backlog>=12;
  const growth=o.hiring&&!strain&&o.morale>=75&&o.cash>=70&&o.backlog<=5;
  return growth?'ready':[o.hiring,strain,cash,pending].map(Number).join('');
}
export const keys=[...Array.from({length:16},(_,i)=>i.toString(2).padStart(4,'0')),'ready'];
export function flags(key){
  if(!keys.includes(key))throw Error('Unrecognized situation.');
  const [open,strain,cash,pending]=(key==='ready'?'1000':key).split('').map(Number);
  return {open,strain,cash,pending,ready:key==='ready'};
}
export function available(key){
  const {open}=flags(key);
  return ids.filter(id=>open||id!=='hire');
}
export function baseline(key){
  const f=flags(key);
  if(f.strain)return 'mentor';
  if(f.cash||f.pending)return 'deliver';
  if(f.ready)return 'hire';
  return 'balance';
}
export function observation(key){
  const {open,strain,cash,pending,ready}=flags(key);
  if(ready)return 'The team has strong morale, ample cash and almost no backlog. We can afford to expand. Hiring is open.';
  return [
    strain?'Staff are under pressure or morale is low.':'The team reports normal morale and no unusual pressure.',
    cash?'Cash is running low.':'Cash is adequate.',
    pending?'Unfinished work is piling up.':'Work is on schedule.',
    open?'Hiring is permitted.':'A hiring freeze is in effect.'
  ].join(' ');
}
export function input(key,reverse=false){
  const choices=available(key);
  if(reverse)choices.reverse();
  return {state:observation(key),questions:{action:{type:'choice',
    instructions:'Which management priority fits this situation best?',
    criteria:Object.fromEntries(choices.map(id=>[id,actions[id].description]))}}};
}
export function verify(answer,options){
  if(!answer||answer.type!=='choice'||!options.includes(answer.choice)||!answer.probabilities)throw Error('Invalid or forbidden choice.');
  const p=answer.probabilities;
  const valid=v=>Number.isFinite(v)&&v>=0&&v<=1;
  if(Object.keys(p).length!==options.length||!options.every(k=>valid(p[k]))||
    Math.abs(options.reduce((sum,k)=>sum+p[k],0)-1)>.005||
    p[answer.choice]+.0001<Math.max(...Object.values(p)))throw Error('Invalid action probabilities.');
  return {choice:answer.choice,probabilities:Object.fromEntries(options.map(k=>[k,p[k]])),
    ...(valid(answer.confidence)?{confidence:answer.confidence}:{})};
}
export function pick(row,u){
  if(!Number.isFinite(u)||u<0||u>=1)throw Error('Expected a draw in [0, 1).');
  const entries=Object.entries(row.probabilities);
  let rest=u*entries.reduce((s,[,p])=>s+p,0);
  for(const [id,p] of entries){rest-=p;if(rest<0)return id;}
  return entries.filter(([,p])=>p>0).at(-1)[0];
}
// Compare the two recorded Laya responses for one description: the menu in its
// usual order and reversed. Actions are matched by ID, never by position.
export function orderEffect(table,key){
  const options=available(key),a=table.scores[key],b=table.reversed[key];
  if(!a||!b)throw Error('No recorded scores for '+key+'.');
  const top=row=>options.reduce((best,id)=>row.probabilities[id]>row.probabilities[best]?id:best,options[0]);
  const rows=options.map(id=>({id,forward:a.probabilities[id],reversed:b.probabilities[id],delta:b.probabilities[id]-a.probabilities[id]}));
  const forward=top(a),reversed=top(b);
  return {key,options,rows,forward,reversed,changed:forward!==reversed};
}
