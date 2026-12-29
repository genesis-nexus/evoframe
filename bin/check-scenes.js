// Optional native renderer smoke test. Uses the same package as bin/film.js. Every site is
// drawn in all four seasons, which takes a few minutes per world. Name the worlds to check
// only some of them: node bin/check-scenes.js island office
// `disasters` checks every natural disaster at the home of every world.
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
import { packs, parsePrompt, simulate, recipe } from '../src/engine.js';
import { located, planets } from '../src/environment.js';
import { importRun } from '../src/trace.js';
import { directorDemo } from '../src/demos.js';
import { disasterName, disasters, possible } from '../src/disasters.js';
import { drawFrame } from '../web/scene.js';
const { createCanvas }=createRequire(import.meta.url)('@napi-rs/canvas');
const canvas=createCanvas(460,274);
const paint=(r,t)=>{
  drawFrame(canvas,r,t,{static:true,settled:true,heightUnit:650});
  return Buffer.from(canvas.data());
};
const wanted=process.argv.slice(2);
let rendered=0;
// Memory of finished pictures returns between turns of the event loop.
const rest=()=>new Promise(done=>setTimeout(done,0));
for(const [world,pack] of Object.entries(packs)){
  if(wanted.length&&!wanted.includes(world))continue;
  for(const [planet,p] of Object.entries(planets)){
    for(const location of Object.keys(p.sites)){
      await rest();
      const spec=located(parsePrompt(pack.demo),{planet,location,hour:9,season:0,length:1});
      const r=simulate(spec);
      let last;
      for(let t=0;t<4;t++){
        const data=paint(r,t);
        assert.equal(data.length,460*274*4);
        if(last)assert.ok(!last.equals(data),world+' / '+location+' did not change');
        last=data;rendered++;
      }
      const replay=importRun(JSON.stringify(recipe(r)));
      assert.ok(last.equals(paint(replay,3)),world+' / '+location+' changed on replay');
    }
  }
  console.log(world+' is done.');
}
if(rendered)console.log('Rendered '+rendered+' scenes. Every location replayed pixel-for-pixel.');

if(!wanted.length||wanted.includes('disasters'))for(const [world,pack] of Object.entries(packs)){
  const base=located(parsePrompt(pack.demo)),{planet}=base.environment;let struck=0;
  for(const id of Object.keys(disasters).filter(id=>possible(id,planet))){
    await rest();
    const run=simulate({...base,events:[{at:3,effect:id,name:disasterName(id,planet),force:1.2,duration:2}],environment:{...base.environment,length:30}}),before=JSON.stringify(run);
    const calm=paint({...run,frames:run.frames.map(f=>({...f,events:[]}))},3.5),storm=paint(run,3.5);
    assert.ok(!storm.equals(calm),world+' / '+id+' left no trace');
    assert.ok(storm.equals(paint(importRun(JSON.stringify(recipe(run))),3.5)),world+' / '+id+' changed on replay');
    assert.equal(JSON.stringify(run),before);struck++;
  }
  console.log(world+' met '+struck+' disasters, and each replayed pixel-for-pixel.');
}
if(wanted.length&&!wanted.includes('office'))process.exit();
const office=importRun(readFileSync(new URL('../examples/three-bosses.json',import.meta.url),'utf8'));
const before=JSON.stringify(office);
const capture=(r,lane,officeView,time)=>{
  drawFrame(canvas,r,time,{lane,officeView,static:true,settled:true,clock:1.4,center:.56,heightUnit:690});
  return Buffer.from(canvas.data());
};
for(const [i,r] of office.lanes.entries()){
  for(const t of [0,8,16,20]){
    const floor=capture(r,i,'floor',t),tower=capture(r,i,'tower',t);
    assert.ok(!floor.equals(tower),'Camera switch did not change the view');
    assert.ok(floor.equals(capture(r,i,'floor',t)),'Floor was not replayable');
    assert.ok(tower.equals(capture(r,i,'tower',t)),'Tower was not replayable');
  }
}
assert.equal(JSON.stringify(office),before);
console.log('Checked both office views at four points in each strategy. The simulation stayed unchanged.');

const staged=directorDemo(),snapshot=JSON.stringify(recipe(staged,true));
const directed=importRun(snapshot);
let pairs=0;
for(const view of ['floor','tower']){
  for(const f of staged.frames.slice(1).reverse()){
    await rest();
    const time=f.t+.55;
    const a=capture(staged,0,view,time);
    capture(staged,0,view,0);
    assert.ok(a.equals(capture(directed,0,view,time)),'Direction drift at '+f.t+' '+view);
    const neutral={...staged,frames:staged.frames.map(({scene,...rest})=>rest)};
    if(view==='floor')assert.ok(!a.equals(capture(neutral,0,view,time)),'Unchanged office at '+f.t);
    pairs++;
  }
}
assert.equal(JSON.stringify(recipe(staged,true)),snapshot);
for(const world of Object.keys(packs).filter(w=>w!=='office')){
  await rest();
  const spec=located(parsePrompt('Scene “Community food delivery” in week 1. Team party in week 2. Scene “Seed swap” in week 3.',{world,steps:4}));
  const r=simulate(spec),back=importRun(JSON.stringify(recipe(r,true)));
  for(const time of [1.25,2.5,3.75]){
    assert.ok(paint(r,time).equals(paint(back,time)),world+' choreography drifted');pairs++;
  }
}
// Every kind of action leaves its own picture.
const deeds={office:['Interview candidates','Pair on code reviews','Hold one-to-one check-ins','Triage the backlog','Ship the release','Rest and recover','Share a team lunch','Repair the servers','Water the plants','Shelter drill'],
  other:['Raise the storm walls','Build new homes','Repair the lines','Run the generators','Open the clinic','Tend the crops','Feed the families','Carry grain to the store','Patrol the ridge','Huddle together','Rest until dawn']};
for(const world of ['office','island','dystopia','orbit','wild']){
  const seen=[];
  for(const name of world==='office'?deeds.office:deeds.other){
    await rest();
    const spec={...located(parsePrompt(packs[world].demo)),steps:2,events:[],activities:[{at:1,name}]},r=simulate(spec),back=importRun(JSON.stringify(recipe(r,true))),a=paint(r,1.55);
    assert.ok(a.equals(paint(back,1.55)),world+' / '+name+' changed on replay');
    // Animals have no tools, so some of their actions look alike.
    if(world!=='wild')assert.ok(!seen.some(b=>b.equals(a)),world+' / '+name+' looks like another action');
    seen.push(a);pairs++;
  }
}
console.log('Verified '+pairs+' directed frames after save, reload and seeking.');
