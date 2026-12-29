import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { packs,parsePrompt,recipe,simulate,surprises,validateSpec } from '../src/engine.js';
import { compare } from '../src/comparison.js';
import { disasterName,disasters,possible } from '../src/disasters.js';
import { located,planets } from '../src/environment.js';
import { importRun } from '../src/trace.js';

const list=text=>parsePrompt(text).events.map(e=>[e.effect,e.at,e.duration]);
test('a brief can schedule every kind of disaster',()=>{
  for(const [id,d] of Object.entries(disasters)){
    const [e]=parsePrompt('A small village. '+d.name+' in season 6.').events;
    assert.deepEqual([e.effect,e.at,e.name,e.duration],[id,6,d.name,d.lasts]);
  }
  assert.deepEqual(list('A village faces a severe flood from season 4 to season 7.'),[['flood',4,4]]);
  assert.equal(parsePrompt('A village faces a severe flood in season 4.').events[0].force,1.45);
  assert.deepEqual(list('A city of 90 residents. A tornado every 5 months.').map(e=>e[1]),[5,10,15,20]);
  assert.equal(parsePrompt('Typhoon in month 9 for a megacity.').events[0].name,'Typhoon');
  assert.deepEqual(list('A village without floods. No drought.'),[]);
});
test('a list of disasters keeps its times or spreads over the run',()=>{
  assert.deepEqual(list('A village. A flood, a tornado and high winds in season 8.').map(e=>e.slice(0,2)),[['flood',8],['tornado',8],['wind',8]]);
  assert.deepEqual(list('A village with floods, turnados, high winds and droughts. Run 20 seasons.').map(e=>e.slice(0,2)),[['flood',4],['tornado',8],['wind',12],['drought',16]]);
  assert.deepEqual(list('A village. A drought in season 3 and a wildfire in season 7.').map(e=>e.slice(0,2)),[['drought',3],['wildfire',7]]);
  assert.deepEqual(list('A storm surge in season 5.').map(e=>e[0]),['flood']);
});
test('disasters cost more when they are stronger and less when people are prepared',()=>{
  const base={...parsePrompt('A small village'),people:4000,steps:8},hit=(effect,force,more={})=>simulate({...base,...more,events:[{at:4,effect,name:'Test',force,duration:1}]}).frames[4].candidates.map(c=>c.state);
  const mean=(l,k)=>l.reduce((n,s)=>n+s[k],0)/l.length;
  for(const id of Object.keys(disasters)){
    const calm=simulate({...base,events:[]}).frames[4].candidates.map(c=>c.state),mild=hit(id,.6),strong=hit(id,1.8);
    for(const key of ['stock','health','people']){assert.ok(mean(mild,key)<mean(calm,key),id+' '+key);assert.ok(mean(strong,key)<=mean(mild,key),id+' '+key);}
  }
  const care=simulate({...base,events:[{at:4,effect:'hurricane',name:'Hurricane',force:1,duration:2}]}).frames[4].candidates;
  const sorted=[...care].sort((a,b)=>b.genes[1]-a.genes[1]);assert.ok(sorted[0].state.health>sorted.at(-1).state.health);
});
test('surprises are seeded, shared by all strategies and suited to the place',()=>{
  const spec=validateSpec(located({...parsePrompt('A village where frequent disasters strike. Run 60 seasons.',{seed:7}),stock:90}));
  assert.equal(spec.surprises,'often');assert.deepEqual(surprises(spec),surprises({...spec}));assert.ok(surprises(spec).length>=5);
  assert.notDeepEqual(surprises(spec),surprises({...spec,seed:8}));
  for(const [i,e] of surprises(spec).entries()){const next=surprises(spec)[i+1];assert.ok(!next||next.at>e.at+e.duration);assert.ok(e.at+e.duration-1<=spec.steps);}
  const {lanes}=compare(spec);const seen=l=>l.frames.map(f=>f.events.map(e=>e.name+e.at));
  const n=Math.min(...lanes.map(l=>l.frames.length));assert.deepEqual(seen(lanes[0]).slice(0,n),seen(lanes[1]).slice(0,n));
  for(const planet of Object.keys(planets))for(const location of Object.keys(planets[planet].sites))for(const e of surprises(validateSpec(located({...spec,steps:120},{planet,location}))))assert.ok(possible(e.effect,planet)&&e.name===disasterName(e.effect,planet),planet+' '+e.effect);
});
test('each planet has its own disasters',()=>{
  const spec=parsePrompt('18 settlers. A tornado in sol 4. A wildfire in sol 9. Hurricane Ada in sol 12.',{world:'orbit'});
  const mars=located(spec,{planet:'mars'}),moon=located(spec,{planet:'moon'});
  assert.deepEqual(mars.events.map(e=>e.name),['Giant dust devil','Solar flare','Dust gale']);
  assert.deepEqual(moon.events.map(e=>e.effect),['meteor','heatwave','meteor']);
  assert.deepEqual(located(mars),mars);
  assert.equal(located(spec,{planet:'earth'}).events[0].name,'Tornado');
});
test('runs with disasters replay from their files, and older runs keep their format',()=>{
  const r=simulate(located(parsePrompt('A village. A flood in season 3. Disasters may strike at random.')));
  assert.equal(r.format,'evoframe/3');assert.deepEqual(importRun(JSON.stringify(recipe(r))),r);
  const c=compare(parsePrompt('A village. A flood in season 3.'));assert.equal(c.format,'evoframe/comparison-2');assert.deepEqual(importRun(JSON.stringify(recipe(c))),c);
  assert.equal(simulate(located(parsePrompt(packs.island.demo))).format,'evoframe/2');
  assert.equal(importRun(readFileSync('examples/storm.json','utf8')).format,JSON.parse(readFileSync('examples/storm.json')).format);
  assert.throws(()=>validateSpec({world:'island',surprises:'always'}));
});
test('a disaster added later leaves everything before it unchanged',()=>{
  const spec=located(parsePrompt(packs.metro.demo)),plain=simulate(spec),more=simulate({...spec,events:[...spec.events,{at:12,effect:'earthquake',name:'Earthquake',force:1.4,duration:2}]});
  assert.deepEqual(more.frames.slice(0,12),plain.frames.slice(0,12));assert.notDeepEqual(more.frames[12].state,plain.frames[12].state);
});
test('the ready-made scenarios and the length of an event read as written',async()=>{
  const {trials}=await import('../src/demos.js');
  for(const t of trials){const s=parsePrompt(t.prompt);assert.equal(s.title,t.title);assert.ok(s.steps>=24);assert.ok(s.surprises||s.events.length>=3,t.id);assert.ok(simulate(located(s)).frames.length>12,t.id);}
  const s=parsePrompt('A village. An extreme flood in season 6 for 4 seasons. Run 30 seasons.');assert.equal(s.steps,30);assert.deepEqual([s.events[0].at,s.events[0].duration,s.events[0].force],[6,4,1.45]);
  assert.equal(parsePrompt('A village for 18 seasons.').steps,18);
});
test('every disaster gives a place its own look, and the same place keeps its name',async()=>{
  const {climateOf,lightOf}=await import('../web/climate.js'),{palette}=await import('../web/atmosphere.js'),{atTime,normalizePlace}=await import('../src/environment.js');
  for(const [planet,p] of Object.entries(planets))for(const location of Object.keys(p.sites)){
    const env=atTime(normalizePlace({planet,location}),1),calm=climateOf(palette(env),env),keys=new Set([calm.key]),kept=JSON.stringify(calm);
    for(const id of Object.keys(disasters).filter(id=>possible(id,planet))){
      const c=climateOf(palette(env),{...env,hazard:{id,force:1}});keys.add(c.key);assert.equal(c.name,calm.name);assert.ok(c.key.startsWith(calm.name+'~'+id));
      for(const x of [...c.low,...c.top,...c.light.sun,...c.light.sky])assert.ok(Number.isFinite(x)&&x>=0,planet+' '+id);
      for(const x of [c.grass,c.soil,c.deep,...c.leaves])assert.match(x,/^#[0-9a-f]{6}$/);
      assert.equal(!!lightOf(c,{},8).flood,id==='flood');
    }
    assert.equal(keys.size,1+Object.keys(disasters).filter(id=>possible(id,planet)).length);assert.equal(JSON.stringify(climateOf(palette(env),env)),kept);
  }
});
test('assistants hear about disasters',async()=>{
  const {checkpoint,chatMessage}=await import('../src/companion.js');
  const spec=located(parsePrompt('A village. A flood in season 6. Disasters may strike at random.')),text=chatMessage(spec,checkpoint(spec),true);
  assert.match(text,/flood/);assert.match(text,/without warning/);
  const calm=located(parsePrompt('A small village.'));assert.doesNotMatch(chatMessage(calm,checkpoint(calm),true),/disasters/i);
});
