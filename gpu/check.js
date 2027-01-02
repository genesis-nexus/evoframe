// Stages every quarter of every week of a run and checks that the run itself never changes.
//   cd gpu && npm ci && node check.js [run.json]
import assert from 'node:assert/strict';
import { mkdtempSync,readFileSync,rmSync,writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { importRun } from '../src/trace.js';
import { packs,parsePrompt,simulate } from '../src/engine.js';
import { located } from '../src/environment.js';
import { here,script } from './bundle.js';
const dir=mkdtempSync(join(tmpdir(),'evoframe-gpu-'));
try{
  const file=join(dir,'staging.mjs');writeFileSync(file,await script('staging.js',{format:'esm'}));const {stageAt}=await import(pathToFileURL(file));
  const run=importRun(readFileSync(process.argv[2]||join(here,'../examples/three-bosses.json'),'utf8')),before=JSON.stringify(run);let moments=0,people=0;
  for(const [lane,l] of (run.lanes||[run]).entries())for(let t=0;t<l.frames.length;t+=.25){
    const settings={lane,officeView:'floor',clock:t*4.5},a=stageAt(l,t,settings),b=stageAt(l,t,settings),plain=x=>JSON.stringify([x.people,x.chairs,x.props.map(({draw,...p})=>p),x.marks,x.labels]);
    assert.equal(plain(a),plain(b),'the same moment is staged the same way');assert.ok(a.people.every(p=>[p.a,p.b,p.z,p.heading].every(Number.isFinite)));moments++;people+=a.people.length;
  }
  assert.equal(JSON.stringify(run),before,'drawing leaves the recorded decisions untouched');console.log('Staged '+moments+' moments with '+people+' figures. The run stayed unchanged.');
  // The island: the same moment twice, walkers on the ground and every object accounted for.
  const island=simulate(located(parsePrompt(packs.island.demo))),was=JSON.stringify(island);let walkers=0;
  for(let t=0;t<island.frames.length;t+=.5){
    const settings={clock:t*4.5},a=stageAt(island,t,settings),b=stageAt(island,t,settings),plain=x=>JSON.stringify([x.walkers,x.props.map(({draw,...p})=>p),x.levels]);
    assert.equal(plain(a),plain(b),'the same island moment is staged the same way');assert.equal(a.levels.length,a.city.objects.length);
    assert.ok(a.walkers.every(w=>[w.a,w.b,w.z,w.heading].every(Number.isFinite)));walkers+=a.walkers.length;
  }
  assert.equal(JSON.stringify(island),was);console.log('Staged the island '+island.frames.length*2+' times with '+walkers+' walkers. The run stayed unchanged.');
  // The alpine valley: the herd stands on the ground and keeps its place in its stride.
  const valley=simulate(located(parsePrompt(packs.wild.demo))),then=JSON.stringify(valley);let deer=0;
  for(let t=0;t<valley.frames.length;t+=.5){
    const a=stageAt(valley,t,{clock:t*4.5}),b=stageAt(valley,t,{clock:t*4.5}),plain=x=>JSON.stringify([x.animals.map(({draw,...p})=>p),x.levels]);
    assert.equal(plain(a),plain(b),'the same valley moment is staged the same way');assert.ok(a.animals.every(d=>[d.a,d.b,d.z,d.angle,d.size].every(Number.isFinite)&&(d.stride===null||d.stride>=0&&d.stride<1)));deer+=a.animals.length;
  }
  assert.ok(deer>0,'the herd is on the meadow');assert.equal(JSON.stringify(valley),then);console.log('Staged the valley '+valley.frames.length*2+' times with '+deer+' deer. The run stayed unchanged.');
  // Every pose of an animal shares its corners, and trees drawn together keep their own rows.
  const parts=join(dir,'parts.mjs');writeFileSync(parts,await script('parts-check.js',{format:'esm'}));const {animals,trees,wood,gait,poses,bound}=await import(pathToFileURL(parts));
  for(const [name,list] of Object.entries(animals()))for(const {g,n,data} of list){assert.equal(g.P.length/3,n,name);assert.ok(data.every(Number.isFinite),name);}
  // A skin faces outward, save for the thin edges of wings, and every way a deer can hold its head has two poses.
  for(const [name,list] of Object.entries(animals()))for(const {g,n} of list)if(g.F){assert.ok(g.I.every(i=>i<n),name);let out=0;for(let t=0;t<g.I.length;t+=3){const [a,b,c]=[g.I[t]*3,g.I[t+1]*3,g.I[t+2]*3],{P,N}=g,u=[0,1,2].map(k=>P[b+k]-P[a+k]),w=[0,1,2].map(k=>P[c+k]-P[a+k]),m=[u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]];out+=m[0]*N[a]+m[1]*N[a+1]+m[2]*N[a+2]>=-1e-9;}assert.ok(out/(g.I.length/3)>.9,name+' faces outward: '+out/(g.I.length/3));}
  for(let h=-1;h<=1;h+=.05){const [a,b,k]=gait({head:h});assert.ok(a>=0&&b>=0&&a<poses&&b<poses&&k>=0&&k<=1,'head '+h);}
  for(const [name,n] of bound())assert.ok(n<=8,name+' binds '+n+' buffers, and WebGPU takes eight');
  const {all,list}=trees();assert.equal(all.P.length/3,list.reduce((n,{g})=>n+g.P.length/3,0));assert.equal(all.I.length,list.reduce((n,{g})=>n+g.I.length,0));
  for(let i=0;i<all.I.length;i+=3)assert.ok(all.R[all.I[i]]===all.R[all.I[i+1]]&&all.R[all.I[i]]===all.R[all.I[i+2]],'a triangle belongs to one tree');
  // A wood takes a few meshes however many trees it has, and a far tree costs a tenth of a near one.
  const {count,trees:planted,grass}=wood(),tris=m=>m.geometry.index.count/3,many=l=>l.reduce((n,m)=>n+m.geometry.instanceCount,0),most=lod=>Math.max(...planted.filter(m=>m.userData.lod===lod).map(tris));
  assert.ok(planted.length<=18,planted.length+' meshes');assert.equal(many(planted),count);assert.equal(many(grass),100);assert.ok(most(0)<1800&&most(1)<620&&most(2)<180,[0,1,2].map(most).join());
  for(const m of [...planted,...grass]){const g=m.geometry,n=g.attributes.position.count;for(const a of Object.values(g.attributes))assert.ok(a.array.every(Number.isFinite));assert.ok(g.index.array.every(i=>i<n));assert.equal(g.attributes.spot.count,g.instanceCount);}
  console.log('Every pose shares its corners, '+list.length+' parts of trees went into one mesh, and '+count+' plants into '+planted.length+'.');
}finally{rmSync(dir,{recursive:true,force:true});}
