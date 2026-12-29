import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { execFileSync, spawnSync } from 'node:child_process';
import { parsePrompt, begin, advance, simulate, recipe, conditions, project } from '../src/engine.js';
import { directorDemo } from '../src/demos.js';
import { compare, planComparison } from '../src/comparison.js';
import { checkpoint, readReply } from '../src/companion.js';
import { compute } from '../bin/assistant.js';
import { suggest } from '../src/model.js';
import { importRun } from '../src/trace.js';
import { localPlan, moves, objects, sceneCaption, validateDesign } from '../src/director.js';
import { createDirector, directorOptions } from '../src/scene-model.js';
import { intentOf } from '../src/intents.js';
import { models, stages, sceneTime, groupPose, outdoors } from '../web/scene-assets.js';
import { officeActivity } from '../web/workplace.js';
import { simulateOffice, asRecipe } from '../lab/run.js';

const studio=parsePrompt('40 engineers in Colombo for 5 weeks.',{seed:42});
const custom={...studio,activities:[{at:1,name:'Seed swap',duration:2},{at:4,name:'Robot exhibition'}]};
const design={move:'carry',light:'warm',focus:'aisle',props:['crates','plants']};
const chat=value=>Response.json({choices:[{message:{content:JSON.stringify(value)}}]});
const read=run=>importRun(JSON.stringify(recipe(run,true)));
const clone=obj=>JSON.parse(JSON.stringify(obj));
const outcomes=run=>run.frames.map(({state,candidates,events,climate})=>({state,candidates,events,climate}));

test('Nine directed weeks record concrete facts, actions and the same playback',()=>{
  const run=directorDemo();
  assert.deepEqual(run.frames.slice(1).map(f=>f.scene.move),['cheer','debate','leave','build','wait','gather','present','carry','close']);
  assert.equal(run.format,'evoframe/3');
  const f=run.frames;
  assert.ok(f[3].state.people<f[2].state.people);
  assert.ok(f[4].state.build-f[3].state.build>=2);
  assert.equal(f[5].scene.light,'emergency');
  assert.equal(f[5].events.length,1);
  assert.equal(f[9].state.stock+f[9].state.people,0);
  for(const frame of f.slice(1)){
    assert.ok(Object.isFrozen(frame.scene.props)&&Object.isFrozen(frame.journal[0]));
    assert.ok(frame.journal.some(e=>e.origin==='policy'));
    assert.ok(sceneCaption(run,frame).length);
  }
  assert.deepEqual(read(run),run);
  const file=readFileSync(new URL('../examples/after-hours.json',import.meta.url),'utf8');
  assert.deepEqual(importRun(file),run);
});

test('A disaster leads the week it strikes, then people do, and its week is not staged twice',()=>{
  const p=parsePrompt('40 engineers in Colombo for 8 weeks. Week 3: flood. Office party in week 4.',{seed:42});
  assert.deepEqual(p.events.map(e=>[e.at,e.effect]),[[3,'flood']]);
  assert.deepEqual(p.activities.map(a=>a.name),['Office party']);
  const r=simulate(p);
  assert.equal(r.format,'evoframe/3');
  assert.deepEqual([3,4].map(t=>r.frames[t].journal[0].kind),['flood','celebration']);
  assert.ok(r.frames[4].journal.some(e=>e.kind==='flood'&&e.origin==='condition'));
  assert.deepEqual(read(r),r);
});

test('Offline parser preserves quoted names, calendar words, repetitions and negation',()=>{
  const p=parsePrompt('Run 8 weeks for an office. Avoid a bankruptcy. No power outage. Party every 3 weeks. Scene “Art and Tea, One” in week two. Week 5: Seed swap.');
  assert.deepEqual(p.activities.map(a=>[a.at,a.name]),[[2,'Art and Tea, One'],[3,'Party'],[5,'Seed swap'],[6,'Party']]);
  assert.equal(p.events.length,0);
  assert.throws(()=>simulate({...studio,activities:[{at:0,name:'party'}]}));
  assert.throws(()=>simulate({...studio,activities:[{at:1,name:'<script>'}]}));
  assert.throws(()=>simulate({...studio,activities:[{at:1,name:'x'.repeat(81)}]}));
  assert.throws(()=>simulate({...studio,activities:Array(121).fill({at:1,name:'a'})}));
});

test('Simultaneous incidents share one environment and preserve the secondary facts',()=>{
  const input={...studio,activities:[{at:1,name:'Office party'},{at:1,name:'Power cut',duration:2},{at:1,name:'Team conflict'}]};
  const run=compare(input,[{controller:'growth'},{controller:'resilience'}]);
  assert.equal(run.format,'evoframe/comparison-2');
  for(const lane of run.lanes){
    const [,a,b,c]=lane.frames;
    assert.equal(a.scene.light,'emergency');
    assert.equal(b.scene.light,'emergency');
    assert.notEqual(c.scene.light,'emergency');
    assert.equal(a.journal.filter(e=>e.origin==='schedule').length,3);
  }
  const s=begin(studio).frames[0].state,g=[.4,.35,.25];
  const next=i=>project(i,s,g,conditions(i,1)).state;
  const x=next(studio),y=next({...studio,activities:[{at:1,name:'Office party'}]});
  assert.equal(y.stock,+(x.stock-4).toFixed(2));assert.equal(y.health,+(x.health+8).toFixed(2));
  assert.deepEqual(read(run),run);
});

test('A proposal stages an action only if it wins. Frozen choices hold weights alone',()=>{
  const base=simulate(studio),weights=base.frames[1].candidates[0].genes;
  const r=simulate(studio,{1:{weights,activity:'Prototype exhibition'}});
  assert.equal(r.frames[1].journal[0].origin,'agent');
  assert.equal(r.frames[1].scene.move,'present');
  assert.equal(r.frames[2].journal.some(e=>e.origin==='agent'),false);
  const loser=simulate(studio,{1:{weights:[0,0,100],activity:'Office party'}});
  assert.equal(loser.frames[1].journal.some(e=>e.origin==='agent'),false);
  const branch=compare(studio,[{controller:'model',decisions:{1:{weights,activity:'Seed swap'}}},{controller:'fixed'}]);
  assert.equal(branch.frames[2].candidates[0].kind,'held');
  assert.equal(branch.frames[2].journal.some(e=>e.origin==='agent'),false);
  assert.deepEqual(read(branch),branch);assert.deepEqual(read(r),r);
});

test('A declared action never overrides staffing, finances, morale or shutdown',()=>{
  const d=[33,34,33],base=begin(studio);advance(base,d,'model');
  for(const activity of ['Bankruptcy','Power outage','Resignation','Office expansion','Office party','Team conflict']){
    const r=begin(studio);const f=advance(r,{weights:d,activity},'model');
    assert.deepEqual(f.state,base.frames[1].state);
    assert.ok(!['leave','close','build','wait'].includes(f.scene.move));
  }
});

test('Chat replies and assistant checkpoints preserve event labels through replay',()=>{
  const first=checkpoint(studio,[],2);
  const choices=[[30,50,20],[60,30,10]],activities=['Seed swap','Prototype exhibition'];
  const rows=readReply(JSON.stringify({id:first.tag,choices,activities}),first,false);
  const a=checkpoint(studio,rows,2).run;
  const b=compute({scenario:studio.prompt,rounds:2,seed:42,choices,activities}).run;
  for(const run of [a,b]){
    const lane=run.lanes[0];
    assert.deepEqual(lane.frames.flatMap(f=>f.journal?.filter(e=>e.origin==='agent').map(e=>e.name)||[]),activities);
    assert.deepEqual(read(run),run);
  }
  assert.throws(()=>readReply(JSON.stringify({id:first.tag,choices,activities:[]}),first,false));
  assert.throws(()=>compute({scenario:studio.prompt,choices,activities:['x']}));
});

test('In assist mode an action is staged once, and only when the search keeps its split',()=>{
  const choices=[[30,50,20],[0,0,100]],activities=['Seed swap','Prototype exhibition'];
  const {report,run}=compute({scenario:studio.prompt,rounds:2,seed:42,choices,activities,mode:'assist'});
  const plain=compute({scenario:studio.prompt,rounds:2,seed:42,choices,mode:'assist'});
  assert.deepEqual(run.frames.map(f=>f.state),plain.run.frames.map(f=>f.state));
  assert.equal(report.proposals.offered,5);
  for(const [i,t] of [1,3].entries()){
    const f=run.frames[t],won=f.candidates[0].kind==='model';
    assert.equal(f.journal.some(e=>e.name===activities[i]),won);
  }
  for(const t of [2,4,5])assert.ok(!run.frames[t].journal.some(e=>e.origin==='agent'));
  assert.deepEqual(read(run),run);
});

test('A live strategy can attach an action. The next model checkpoint sees only the new request',async t=>{
  t.mock.method(globalThis,'fetch',async()=>chat({weights:[55,25,20],activity:'Book club'}));
  const r=await planComparison(studio,[{controller:'model',settings:{model:'test',base:'http://localhost/v1'},budget:2},{controller:'fixed'}],{request:suggest});
  assert.equal(r.frames[1].journal[0].name,'Book club');
  assert.equal(r.frames[2].candidates[0].kind,'held');
  assert.deepEqual(read(r),r);
});

test('Saved Laya decision scores drive the same shots as their exported model lane',()=>{
  const table=JSON.parse(readFileSync(new URL('../lab/data/laya.json',import.meta.url)));
  const experiment=simulateOffice(table,{mode:'sample',drawSeed:19});
  const replay=importRun(JSON.stringify(asRecipe(experiment)));
  assert.deepEqual(replay.lanes[0].frames,experiment.run.frames);
  assert.ok(experiment.run.frames.slice(1).every(f=>f.journal.some(e=>e.origin==='agent')));
});

test('Unfamiliar names select an example or a predictable default with zero requests',async t=>{
  const mock=t.mock.method(globalThis,'fetch',()=>{throw Error('Unexpected provider call');});
  assert.equal(localPlan('Seed swap').props[0],'plants');
  assert.equal(localPlan('Night vigil').move,'gather');
  assert.equal(localPlan('Qzx 987').source,'fallback');
  const r=simulate(custom);await createDirector().apply(r);
  assert.deepEqual(read(r),r);assert.equal(mock.mock.calls.length,0);
  for(const opt of [{mode:'cloud'},{port:'80/path'},{budget:17},{mode:'laya',model:'remote'},{model:'tag:cloud'}])
    assert.throws(()=>directorOptions(opt));
});

test('Only custom labels reach local chat. Calls are capped and deduplicated across lanes',async t=>{
  const requests=[];
  t.mock.method(globalThis,'fetch',async(url,o)=>{requests.push({url,o});return chat(design);});
  const run=compare(custom),states=clone(run.lanes.map(outcomes));
  const session=createDirector({mode:'chat',model:'tiny',port:8091,budget:1});
  assert.equal(await session.apply(run),1);assert.equal(requests.length,1);
  const [{url,o}]=requests;
  assert.equal(url,'http://127.0.0.1:8091/v1/chat/completions');
  assert.deepEqual(JSON.parse(JSON.parse(o.body).messages[1].content),{world:'office',label:'Seed swap'});
  assert.equal(o.redirect,'error');assert.equal(o.credentials,'omit');assert.ok(!o.headers.Authorization);
  for(const lane of run.lanes){
    assert.equal(lane.frames[1].scene.source,'chat');assert.equal(lane.frames[2].scene.move,'carry');
    assert.equal(lane.frames[4].scene.reason,'budget');
  }
  assert.deepEqual(run.lanes.map(outcomes),states);assert.deepEqual(read(run),run);
  assert.equal(requests.length,1);
});

test('Laya resolves an installed local tag and answers five bounded choices',async t=>{
  const urls=[];
  t.mock.method(globalThis,'fetch',async(url,o)=>{
    urls.push(url);
    if(url.endsWith('/api/tags'))return Response.json({models:[{name:'laya:latest',digest:'test'}]});
    const {questions}=JSON.parse(o.body);
    const choices={move:'present',focus:'table',light:'rose',prop:'cake',accent:'balloons'};
    assert.deepEqual(Object.keys(questions).sort(),Object.keys(choices).sort());
    return Response.json({answers:Object.fromEntries(Object.entries(choices).map(([k,choice])=>[k,{type:'choice',choice}]))});
  });
  const r=simulate(custom);await createDirector({mode:'laya'}).apply(r);
  assert.equal(urls.length,3);assert.ok(urls[1].endsWith('/v1/systemone'));
  assert.equal(r.frames[1].scene.source,'laya');
  assert.deepEqual(r.frames[1].scene.props,['cake','balloons']);
  assert.deepEqual(read(r),r);
});

test('Invalid models, timeout, cancellation and a remote tag all keep the offline run playable',async t=>{
  for(const bad of [{move:'close'},{light:'dark'},{props:['beacons']},{props:['cake','cake']},{focus:'constructor'},{url:'https://example.invalid'},{money:100}]){
    assert.throws(()=>validateDesign({...design,...bad}));
  }
  const fetch=t.mock.method(globalThis,'fetch',async()=>chat({...design,move:'close'}));
  const fresh=()=>simulate(custom);
  let run=fresh();await createDirector({mode:'chat'}).apply(run);
  assert.equal(run.frames[1].scene.reason,'invalid');assert.equal(run.frames[1].scene.move,'gather');
  fetch.mock.mockImplementation(async()=>Response.json({models:[{name:'laya:latest',digest:'test',remote_host:'x'}]}));
  run=fresh();assert.equal(await createDirector({mode:'laya'}).apply(run),0);assert.equal(run.frames[1].scene.reason,'offline');
  fetch.mock.mockImplementation(async(_,o)=>new Promise((resolve,reject)=>o.signal.addEventListener('abort',()=>reject(Error('timeout')))));
  run=fresh();assert.equal(await createDirector({mode:'chat',timeout:8}).apply(run),1);
  assert.equal(run.frames[4].scene.reason,'timeout');assert.deepEqual(read(run),run);
  const a=new AbortController();run=fresh();
  const pending=createDirector({mode:'chat'},a.signal).apply(run);
  await Promise.resolve();a.abort();await pending;
  assert.deepEqual(run,fresh());
});

test('Corrupted directions, swapped turns, forged outcomes and truncated complete files fail closed',()=>{
  const data=recipe(directorDemo(),true);
  for(const alter of [rows=>rows.reverse(),rows=>rows.pop(),rows=>rows[1].move='close',rows=>rows[4].journal[0].name='Unrelated',
    rows=>rows[5].props=['beacons'],rows=>rows[6].light='emergency',rows=>rows[7].script='alert(1)']){
    const copy=clone(data);alter(copy.direction.lanes[0]);assert.throws(()=>importRun(JSON.stringify(copy)));
  }
  const started=begin(custom);advance(started);
  const resumed=read(started);assert.equal(resumed.frames.length,custom.steps+1);
  assert.deepEqual(resumed.frames[1],started.frames[1]);
});

test('Actor counts, paused closing pose and world choreography are time-based',()=>{
  const r=directorDemo();
  for(const f of r.frames.slice(1)){
    const cue=sceneTime(f,.52,false);
    for(const people of [0,1,4,40,10000]){
      const {total,working,members,walker}=officeActivity({state:{...f.state,people},start:40,frame:f,cue});
      assert.equal(total,working+members+Number(walker));
      assert.ok(working<=9&&working>=0&&members<=5);
      if(cue.move==='leave')assert.ok(working<(f.state.build>=2?9:8));
    }
    if(cue.move==='close')assert.equal(sceneTime(f,0,true).p,1);
  }
  // Outdoors a group repeats the same positions and gestures at the same moment.
  const cue=f=>sceneTime(r.frames[f],.5,false);
  for(let i=0;i<6;i++)assert.deepEqual(groupPose(cue(1),i,6,3.2),groupPose(cue(1),i,6,3.2));
  assert.equal(groupPose(cue(1),0,6,1).action,'cheer');
  assert.deepEqual([0,1].map(i=>groupPose(cue(2),i,2,1).face[0]),[1,-1]);
  assert.equal(groupPose(cue(8),0,6,1).carry,'crate');
  // Nobody arranges a scene for the weather, or in a place without people.
  const view=(f,people=4,journal=r.frames[f].journal)=>outdoors({cue:cue(f),frame:{journal},state:{people},start:4,world:'island',t:1,night:0},'island');
  assert.equal(typeof view(1),'function');assert.equal(view(1,0),null);
  assert.equal(view(1,4,[{origin:'condition'}]),null);
});
test('CLI records the direction track, refuses live direction during file replay and keeps older formats',()=>{
  const command=['bin/simulate.js','40 engineers for 5 weeks. Scene “Seed swap” in week 2.','--director','offline'];
  const data=execFileSync(process.execPath,command,{encoding:'utf8'});
  assert.deepEqual(JSON.parse(data),recipe(importRun(data)));
  assert.equal(spawnSync(process.execPath,['bin/simulate.js','--input','examples/after-hours.json','--director','chat']).status,1);
});
test('a team that loses people does not open another workstation',()=>{
  for(let seed=0;seed<40;seed++){
    const run=simulate({...parsePrompt('A software office of 40 engineers for 13 weeks.'),seed,goal:'growth'});
    for(const {journal} of run.frames.slice(1))assert.ok(!(journal.some(e=>e.kind==='expansion')&&journal.some(e=>e.kind==='departure')));
  }
});
test('a recording from the first version of the director opens and saves unchanged',()=>{
  // Saved before a shrinking team stopped opening workstations.
  const saved=readFileSync(new URL('./recordings/direction-1.json',import.meta.url),'utf8').trim(),run=importRun(saved);
  assert.deepEqual(run.frames[5].journal.map(e=>e.kind),['expansion','storm','departure','decision']);
  assert.equal(run.frames[5].scene.move,'build');
  assert.equal(JSON.stringify(recipe(run)),saved);
  const today=JSON.parse(JSON.stringify(recipe(simulate(run.spec,JSON.parse(saved).proposals),true)));
  assert.equal(today.direction.format,'evoframe/direction-2');
  assert.ok(!today.direction.lanes[0][4].journal.some(e=>e.kind==='expansion'));
  today.direction.format='evoframe/direction-1';
  assert.throws(()=>importRun(JSON.stringify(today)),/recorded events/);
});

test('Plain words tell what an action asks people to do',()=>{
  // None of these come from the runs that the word lists were written for.
  const said={
    office:{'Recruit a data analyst':'hire','Phone the top applicants for interviews':'hire','Mentor the graduates':'pair','Do pair programming all week':'pair','Catch up one on one':'listen','Listen to what worries people':'listen',
      'Prioritise the support queue':'sort','Draw up a roadmap':'sort','Deploy the billing service':'ship','Finish and test the login page':'ship','Take a quiet week and recharge':'rest','Send everyone on holiday':'rest','Cook dinner for the night shift':'eat','Fix the broken air conditioning':'repair'},
    island:{'Stack sandbags along the harbor':'wall','Build huts above the tide line':'build','Mend the fishing nets':'repair','Harvest the rice early':'tend','Haul timber to the beach':'carry','Cook a feast for the village':'eat','Scout the northern shore':'walk','Take refuge in the caves':'hide','Nurse the injured':'heal'},
    orbit:{'Weld the cracked airlock':'repair','Water the greenhouse crops':'tend','Run the generators at full load':'power','Sleep in shorter shifts':'rest'},
    wild:{'Forage in the northern meadow':'tend','Migrate over the pass':'walk','Rest by the river':'rest'}
  };
  for(const [world,list] of Object.entries(said))for(const [label,intent] of Object.entries(list))assert.equal(intentOf(label,world),intent,world+': '+label);
  for(const label of ['Qzx 987','Seed swap','Night vigil','Digital twin','Customer feedback','Protect the deadline',''])assert.equal(intentOf(label),null,label);
});

test('Different actions make different scenes, and the numbers stay the same',()=>{
  const labels=['Interview two candidates','Pair on code reviews','Hold one-to-one check-ins','Triage the backlog','Ship the release','Rest and recover','Share a team lunch','Repair the servers','Shelter drill'];
  const looks=new Set(labels.map(name=>{const {move,props}=localPlan(name);return move+props;}));
  assert.equal(looks.size,labels.length);
  assert.notDeepEqual(localPlan('Raise the storm walls','island').props,localPlan('Build new homes','island').props);
  const play=activity=>({controller:'model',name:activity,decisions:{1:{weights:[40,35,25],activity}}}),run=compare(studio,[play('Triage the backlog'),play('Share a team lunch')]),[a,b]=run.lanes;
  assert.deepEqual(a.frames.map(f=>f.state),b.frames.map(f=>f.state));
  assert.deepEqual([a.frames[1].scene.move,b.frames[1].scene.move],['sort','share']);
  assert.deepEqual(read(run).lanes[1].frames.map(f=>f.scene),b.frames.map(f=>f.scene));
});

test('Every name in the vocabulary has a picture, and every group stays on its ground',()=>{
  const drawn=['bunting','balloons','plants','lanterns','crates','confetti'];
  for(const name of Object.keys(objects))assert.ok(models[name]||stages[name]||drawn.includes(name),name);
  for(const move of Object.keys(moves))for(let i=0;i<8;i++)for(const p of [0,.5,1]){
    const g=groupPose({move,p,props:[],has:()=>false},i,8,2+p);
    assert.ok(Math.abs(g.x)<=5.3&&Math.abs(g.y)<=3.4&&Number.isFinite(g.active??0),move);
  }
});
