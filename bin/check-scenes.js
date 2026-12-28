// Optional native renderer smoke test. Uses the same package as bin/film.js.
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
import { packs, parsePrompt, simulate, recipe } from '../src/engine.js';
import { located, planets } from '../src/environment.js';
import { importRun } from '../src/trace.js';
import { directorDemo } from '../src/demos.js';
import { drawFrame } from '../web/scene.js';
const { createCanvas }=createRequire(import.meta.url)('@napi-rs/canvas');
const canvas=createCanvas(460,274);
const paint=(r,t)=>{
  drawFrame(canvas,r,t,{static:true,settled:true,heightUnit:650});
  return Buffer.from(canvas.data());
};
let rendered=0;
for(const [world,pack] of Object.entries(packs)){
  for(const [planet,p] of Object.entries(planets)){
    for(const location of Object.keys(p.sites)){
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
}
console.log('Rendered '+rendered+' scenes. Every location replayed pixel-for-pixel.');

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
for(const world of ['island','city','orbit','wild']){
  const spec=located(parsePrompt('Scene “Community food delivery” in week 1. Team party in week 2. Scene “Seed swap” in week 3.',{world,steps:4}));
  const r=simulate(spec),back=importRun(JSON.stringify(recipe(r,true)));
  for(const time of [1.25,2.5,3.75]){
    assert.ok(paint(r,time).equals(paint(back,time)),world+' choreography drifted');pairs++;
  }
}
console.log('Verified '+pairs+' directed frames after save, reload and seeking.');
