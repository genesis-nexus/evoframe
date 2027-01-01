import { hashText, packFor } from './scenario.js';
import { activeScenes, classify } from './activities.js';
import { intentOf } from './intents.js';
import { disasters, isDisaster } from './disasters.js';

// Primitives are capabilities, never script, filenames or free-form canvas calls.
// The first two layers in a frame are facts and a camera-ready composition.
export const sceneFormat='evoframe/direction-2';
// Recordings keep the event rules that they were saved with. The first version also
// opened a workstation in a turn when the team shrank.
const firstFormat='evoframe/direction-1',sceneFormats=[firstFormat,sceneFormat];
export const moves={
  gather:'Stand in a circle and listen', cheer:'Raise arms and celebrate', present:'Show a prototype or give a talk',
  debate:'Face each other, gesture and step apart', carry:'Move a parcel or equipment', work:'Keep working at stations',
  meet:'Sit down or stand in twos and talk', pair:'Help one another at a workstation', sort:'Move cards across a task board', share:'Eat and drink around a table',
  rest:'Sit on the floor and relax', repair:'Hammer, build and mend', tend:'Bend down and look after plants', patrol:'Walk a round with lanterns', shelter:'Huddle close together'
};
export const lighting={daylight:'Normal local light',warm:'Soft amber lanterns',cool:'Cool blue demonstration',rose:'Pink and violet festival lighting'};
export const objects={
  bunting:'Hanging flags and coloured bulbs', balloons:'A bunch of balloons', cake:'Layered cake with candles',
  crates:'Delivery boxes', easel:'Presentation board', plants:'Potted plants', confetti:'Falling streamers', lanterns:'Floating lanterns',
  cards:'Task board with colored cards', vacancies:'Board with open roles', screen:'Large screen with a progress bar', meal:'Pots, bowls and bread', rug:'Rug with cushions and tea',
  tools:'Workbench, ladder and timber', wall:'Stone wall that rises', frame:'House frame that goes up', tent:'Open tent with beds', baskets:'Baskets of fresh produce', engine:'Generator with a control panel'
};
export const focusAreas={wide:'Wide room view',table:'Meeting table',aisle:'Central aisle',desks:'Workstations',front:'Open floor in front'};
const controlled=['close','leave','arrive','build','wait'];
const known={
  bankruptcy:['close','dark','wide','crates'], closure:['close','dark','wide','crates'],
  resignation:['leave','daylight','aisle','crates'], departure:['leave','daylight','aisle','crates'],
  arrival:['arrive','daylight','aisle','plants'], expansion:['build','daylight','desks','crates','scaffold'],
  conflict:['debate','warm','table','dispute'], celebration:['cheer','rose','wide','bunting','balloons','cake','confetti'],
  outage:['wait','emergency','wide','beacons'], meeting:['gather','daylight','table','easel'], delivery:['work','cool','desks'],
  stress:['present','warm','table','easel'], freeze:['work','cool','wide'], shortage:['work','cool','desks','crates'],
  storm:['wait','cool','wide'], aid:['carry','warm','aisle','crates'], boom:['arrive','warm','aisle','bunting'],
  ...Object.fromEntries(Object.keys(disasters).map(id=>[id,['drought','heatwave','wildfire'].includes(id)?['wait','warm','wide']:['wait','cool','wide']])),
  decision:['work','daylight','desks'], mentor:['gather','daylight','table'], hiring:['present','daylight','table','easel']
};
// A disaster leads the turn in which it strikes. After that, what people do comes first.
const struck=106,ongoing=60;
const priorities={bankruptcy:120,closure:115,outage:110,resignation:108,custom:100,celebration:98,conflict:97,
  meeting:95,expansion:82,aid:80,storm:80,stress:79,shortage:78,boom:72,freeze:46,departure:71,arrival:56};
function plan(parts,source='rules'){
  const [move,light,focus,...props]=parts;
  return {move,light,focus,props,source};
}
// A small nearest-example classifier for unfamiliar labels. Token overlap is
// weighted by inverse document frequency. A zero-overlap request always abstains.
const examples=[
  ['prototype science hackathon research pitch innovation inventions exhibition product launch demo showcase design robotics',
    ['present','cool','table','easel','lanterns']],
  ['farewell anniversary promotion graduation milestone victory success reward birthday carnival parade congratulations',
    ['cheer','warm','wide','cake','balloons','confetti']],
  ['night lantern vigil remembrance lights meditation mindfulness quiet yoga retreat reflection',
    ['gather','warm','wide','lanterns','plants']],
  ['volunteer charity move moving delivery donations food supply rescue parcels logistics equipment relocation',
    ['carry','daylight','aisle','crates','bunting']],
  ['green plant planting garden biodiversity trees rooftop rewilding seed seeds greenhouse compost ecology swap',
    ['gather','daylight','table','plants','bunting']],
  ['contest debate negotiation protest wages walkout disagreement strike bargaining vote voting election',
    ['debate','warm','table','easel']],
  ['night music concert karaoke dance disco performance show talent showtime games open mic jam sing',
    ['cheer','rose','wide','lanterns','bunting','confetti']],
  ['training reading mentoring onboarding book club tutorial seminar lecture class presentation talk session coaching',
    ['present','cool','table','easel','plants']],
  ['sprint review audit deadline crunch project testing code debugging repairs focus production',
    ['work','cool','desks','easel']]
];
// Everyday work, by what the words of an action ask for.
const chores={
  hire:['meet','daylight','table','vacancies'], pair:['pair','daylight','desks'], listen:['meet','warm','aisle','plants'], sort:['sort','cool','table','cards'],
  ship:['work','cool','desks','screen'], rest:['rest','warm','front','rug','lanterns'], eat:['share','warm','front','meal'], carry:['carry','daylight','aisle','crates'],
  tend:['tend','daylight','aisle','plants','baskets'], repair:['repair','daylight','front','tools'], hide:['shelter','cool','front'], teach:['present','cool','table','easel','plants'],
  gather:['gather','warm','table','plants'], heal:['meet','daylight','wide','tent'], wall:['repair','daylight','wide','wall'], build:['repair','daylight','wide','frame'],
  power:['repair','cool','wide','engine'], walk:['patrol','cool','wide']
};
const tokens=s=>new Set(s.toLowerCase().match(/[\p{L}\p{N}]+/gu)||[]);
const localData=examples.map(([words,parts])=>({words:tokens(words),parts}));
export function localPlan(label,world='office'){
  const intent=intentOf(label,world);
  if(intent)return plan(chores[intent],'examples');
  const query=tokens(label);
  let best=0,chosen;
  for(const {words,parts} of localData){
    let hit=0;
    for(const word of query)if(words.has(word))hit+=1/localData.filter(d=>d.words.has(word)).length;
    const score=hit/Math.sqrt(words.size);
    if(score>best){best=score;chosen=parts;}
  }
  if(chosen)return plan(chosen,'examples');
  const variant=hashText(label);
  return plan(['gather',['warm','cool','daylight'][variant%3],'table',variant%2?'lanterns':'plants'],'fallback');
}
export function eventLog(spec,prev,frame,format=sceneFormat){
  const {t,state,candidates}=frame,winner=candidates[0],k=packFor(spec);
  const events=[];
  function add(kind,name,origin,amount=0){
    const isDecision=origin==='agent'&&['delivery','hiring','meeting'].includes(kind);
    const rank=isDisaster(kind)?(amount?struck:ongoing):isDecision?74:(priorities[kind]??(origin==='policy'?0:65))+(origin==='schedule'||origin==='agent'?10:0);
    events.push({kind,name,origin,amount,rank});
  }
  const office=spec.world==='office',delta=state.people-prev.state.people;
  for(const a of activeScenes(spec,t)){
    let kind=classify(a.name);
    if(!office&&['resignation','bankruptcy'].includes(kind))kind='custom';
    if((kind==='resignation'||kind==='bankruptcy')&&a.at!==t)continue;
    add(kind,a.name,'schedule');
  }
  for(const e of frame.events){
    const type=classify(e.name);
    const kind=type==='custom'||['bankruptcy','resignation'].includes(type)?e.effect:type;
    if(!events.some(a=>a.kind===kind))add(kind,e.name,'condition',isDisaster(kind)?Number(e.at===t):0);
  }
  if(!state.people)add('closure',office?'Office closed':'Population lost','outcome');
  if(delta)add(delta>0?'arrival':'departure',k.people+' '+(delta>0?'+':'−')+Math.abs(delta),'outcome',delta);
  // A team that shrinks has no use for one more desk.
  if((delta>=0||format===firstFormat)&&Math.floor(state.build/2)>Math.floor(prev.state.build/2))
    add('expansion',office?'Another workstation opens':'Expansion','outcome');
  if(office&&state.health<30&&prev.state.health>=30)add('conflict','Morale falls below 30%','outcome');
  if(office&&state.backlog===0&&prev.state.backlog>=10&&state.health>=75)
    add('celebration','The team clears its backlog','outcome');
  const g=winner.genes,i=g.indexOf(Math.max(...g));
  if(winner.activity){
    const kind=classify(winner.activity);
    // A model can propose actions, but incident declarations cannot force an exit or shutdown.
    if(!['bankruptcy','resignation','outage','expansion'].includes(kind))add(kind,winner.activity,'agent');
  }
  add(office?['decision','mentor','hiring'][i]:'decision',k.actions[i],'policy');
  return events.sort((a,b)=>b.rank-a.rank).map(({rank,...e},i)=>Object.freeze({id:t+'.'+i,...e}));
}
export function stageFrame(spec,prev,frame,format){
  const events=eventLog(spec,prev,frame,format),lead=events[0];
  const seed=hashText(JSON.stringify([spec.seed,spec.world,frame.t,frame.state,frame.candidates[0].genes,events]));
  const parts=known[lead.kind];
  const design=parts?plan(parts):localPlan(lead.name,spec.world);
  frame.journal=Object.freeze(events);
  frame.scene=freezePlan({...design,seed});
}
function freezePlan(p){
  return Object.freeze({...p,props:Object.freeze([...p.props])});
}
function plain(obj,keys){
  return obj&&typeof obj==='object'&&!Array.isArray(obj)&&Object.keys(obj).every(k=>keys.includes(k));
}
function validProps(props,legal){
  return Array.isArray(props)&&props.length<=4&&new Set(props).size===props.length&&props.every(p=>typeof p==='string'&&legal.includes(p));
}
export function validateDesign(p){
  if(!plain(p,['move','light','focus','props'])||
     ![moves,lighting,focusAreas].every((set,i)=>{
       const key=p[['move','light','focus'][i]];
       return typeof key==='string'&&Object.hasOwn(set,key);
     })||!validProps(p.props,Object.keys(objects)))throw Error('Unknown scene instruction.');
  return {move:p.move,light:p.light,focus:p.focus,props:[...p.props]};
}
export function customPlan(frame,design,source,reason){
  if(frame.journal?.[0]?.kind!=='custom')throw Error('Only a custom scene can use model direction.');
  const checked=validateDesign(design);
  return freezePlan({...checked,seed:frame.scene.seed,source,...(reason?{reason}:{})});
}
const sources=['rules','examples','fallback','laya','chat'];
const reasons=['budget','invalid','offline','timeout','cancelled'];
function checkRecord(record,frame){
  if(!plain(record,['seed','move','light','focus','props','source','reason'])||record.seed!==frame.scene.seed||
    !sources.includes(record.source)||(Object.hasOwn(record,'reason')&&!reasons.includes(record.reason)))
    throw Error('Invalid scene recording or mismatched turn.');
  const {move,light,focus,props}=record;
  if(frame.journal[0].kind==='custom'){
    if(record.source==='rules')throw Error('Invalid director source.');
    return customPlan(frame,{move,light,focus,props},record.source,record.reason);
  }
  // Privileged effects only exist when a matching fact was observed.
  if(record.source!=='rules'||record.reason||![...Object.keys(moves),...controlled].includes(move)||
    !Object.hasOwn(focusAreas,focus)||!validProps(props,[...Object.keys(objects),'beacons','dispute','scaffold'])||
    move!==frame.scene.move||light!==frame.scene.light||focus!==frame.scene.focus||
    JSON.stringify(props)!==JSON.stringify(frame.scene.props))throw Error('Invalid rule scene.');
  return freezePlan(record);
}
export function recordDirections(run){
  const partial=!run.lanes&&run.frames.at(-1).state.people>0&&run.frames.length<=run.spec.steps;
  return {format:run.recorded||sceneFormat,...(partial?{partial:true}:{}),
    lanes:(run.lanes||[run]).map(r=>r.frames.slice(1).map(f=>({...f.scene,journal:f.journal})))};
}
function checkedScene(row,frame){
  if(!row||!Array.isArray(row.journal)||row.journal.length!==frame.journal.length)throw Error('Missing recorded events.');
  const {journal,...scene}=row;
  for(const [i,e] of journal.entries()){
    const expected=frame.journal[i],keys=Object.keys(expected);
    if(!plain(e,keys)||!keys.every(key=>e[key]===expected[key]))throw Error('Recorded events differ from the experiment.');
  }
  return checkRecord(scene,frame);
}
export function restoreDirections(run,data){
  if(data===undefined)return run;
  const lanes=run.lanes||[run];
  if(!plain(data,['format','lanes','partial'])||
    (Object.hasOwn(data,'partial')&&(data.partial!==true||run.lanes))||!sceneFormats.includes(data.format)||!Array.isArray(data.lanes)||data.lanes.length!==lanes.length)
    throw Error('Unsupported scene recording.');
  if(data.format!==sceneFormat)for(const {frames} of lanes)frames.slice(1).forEach((f,i)=>stageFrame(run.spec,frames[i],f,data.format));
  const checked=data.lanes.map((rows,i)=>{
    if(!Array.isArray(rows)||rows.length>lanes[i].frames.length-1||(!data.partial&&rows.length!==lanes[i].frames.length-1))throw Error('Invalid recorded turn count.');
    return rows.map((rec,t)=>checkedScene(rec,lanes[i].frames[t+1]));
  });
  // Preserve the choice of recording format on a load/save round trip.
  Object.defineProperty(run,'recorded',{value:data.format,configurable:true});
  checked.forEach((rows,i)=>rows.forEach((plan,t)=>{lanes[i].frames[t+1].scene=plan;}));
  return run;
}

// Both the browser and the film exporter use the same recorded facts.
export function sceneCaption(run,frame){
  const e=frame.journal?.[0];
  if(!e||frame.realm)return frame.story;
  const {people,backlog}=frame.state;
  if(run.spec.world==='office'){
    const prev=run.frames[frame.t-1].state;
    const delta=(field,label)=>{
      const n=Math.round(frame.state[field])-Math.round(prev[field]);
      return label+' '+(n===0?'holds at '+Math.round(frame.state[field])+'%':(n>0?'rises ':'falls ')+Math.abs(n)+(Math.abs(n)===1?' point':' points'));
    };
    switch(e.kind){
      case 'bankruptcy':return 'Bankruptcy · The office closes and the team packs up.';
      case 'closure':return 'The last employees leave. The office closes.';
      case 'celebration':case 'conflict':return e.name+' · '+delta('health','Morale')+'.';
      case 'resignation':return 'An employee hands in their notice. '+people+' remain on the team.';
      case 'outage':return 'Power outage · Emergency lights come on. Backlog reaches '+Math.round(backlog)+' units.';
      case 'expansion':return 'The office expands · '+delta('stock','Cash')+'.';
    }
  }
  if(['agent','schedule'].includes(e.origin))return frame.story.startsWith(e.name)?frame.story:e.name+' · '+frame.story;
  return frame.story;
}
