import { begin, advance, conditions } from '../src/engine.js';
import { parsePrompt } from '../src/scenario.js';
import { located,atTime } from '../src/environment.js';

// The four decisions are emphasis presets, with no investment in hiring during
// a freeze. Evoframe's existing projection remains authoritative for attrition.
export const actions={
  deliver:{label:'Deliver',description:'Prioritize delivery when tasks are piling up or cash is running low.',split:[55,25,20],locked:[65,35,0]},
  mentor:{label:'Mentor',description:'Give the team more support when morale is low or people are under stress.',split:[25,55,20],locked:[35,65,0]},
  hire:{label:'Hire',description:'Expand a healthy team when cash and morale are strong and the backlog is small.',split:[25,25,50]},
  balance:{label:'Balance',description:'Keep a steady mix of work when there is no pressure to change priorities.',split:[34,36,30],locked:[50,50,0]}
};
export const ids=Object.keys(actions);
// The model selects an ID. Its label and allocation are fixed by this menu.
const scenes={deliver:'Delivery sprint',mentor:'Mentoring',hire:'Recruitment interviews',balance:'Team stand-up'};
export function choiceFor(id,weights){return {weights,activity:scenes[id]};}
export const brief='40 engineers in Colombo. Hiring freeze from week 5 to week 10. A deadline in week 8. Performance reviews in week 12. Run 13 weeks.';
export function quarter(seed=42){
  if(!Number.isInteger(seed)||seed<0||seed>4294967295)throw Error('Use an integer seed between 0 and 4294967295.');
  return located({...parsePrompt(brief,{seed}),title:'A quarter in Colombo'},{planet:'earth',location:'colombo',season:0,hour:9,length:4});
}
export function menu(s,week){
  const c=conditions(s,week),frozen=c.freeze>0;
  return ids.filter(id=>!frozen||id!=='hire').map(id=>({id,...actions[id],weights:frozen?actions[id].locked:actions[id].split}));
}
export function play(schedule,seed=42){
  const r=begin(quarter(seed));
  for(const id of schedule){
    const week=r.frames.length;
    const action=menu(r.spec,week).find(a=>a.id===id);
    if(!action||!advance(r,choiceFor(id,action.weights),'model'))throw Error('Invalid choice for week '+week+'.');
  }
  return r;
}
export function observe(run){
  const s=run.spec,t=run.frames.length,b=run.frames.at(-1).state,c=conditions(s,t);
  if(!b.people||t>s.steps)throw Error('This run has ended.');
  return {week:t,staff:b.people,cash:b.stock,morale:b.health,backlog:b.backlog,season:atTime(s.environment,t).seasonName,
    events:c.events.map(e=>e.name),hiring:!c.freeze,stress:c.stress>0};
}
export function decide(run,id){
  const t=run.frames.length,a=menu(run.spec,t).find(x=>x.id===id);
  if(!a||!advance(run,choiceFor(id,a.weights),'model'))throw Error('Action outside the available menu.');
  return a;
}
