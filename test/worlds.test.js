import test from 'node:test';
import assert from 'node:assert/strict';
import { packs,parsePrompt,simulate,recipe } from '../src/engine.js';
import { located,normalizePlace,planets } from '../src/environment.js';
import { importRun } from '../src/trace.js';
import { bodies,extent,places,placeTitle,project } from '../web/atlas.js';
import { arrange,route } from '../web/cityscape.js';
import { alone,model,panorama,parallel,picture,site,skyline,surface } from '../web/architect.js';
import { rect } from '../web/blocks.js';
import { iso } from '../web/art.js';
import { inline,root } from '../bin/inline.js';
import { mkdtempSync,readFileSync,writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { createHash } from 'node:crypto';

const finish=work=>{let r;do r=work.next();while(!r.done);return r.value;};

test('Prompts reach the new worlds and their home places',()=>{
  for(const [text,world,location] of [
    ['A crowded megacity with elevated trains and skyscrapers for 20 months','metro','tokyo'],
    ['A dystopian city in 2149 under surveillance drones','dystopia','ashport'],
    ['Settlers on an alien planet with glowing plants','alien','glassfen']]){
    const spec=located(parsePrompt(text));
    assert.equal(spec.world,world,text);assert.equal(spec.environment.location,location,text);
  }
  for(const [text,world] of [['A city with solar power and robots','city'],['A colony on Mars','orbit'],['A coastal village grows wheat','island']])assert.equal(parsePrompt(text).world,world,text);
});
test('New worlds run, respond to strategy and replay from a saved file',()=>{
  for(const world of ['metro','dystopia','alien']){
    const spec=located(parsePrompt(packs[world].demo)),run=simulate(spec),again=importRun(JSON.stringify(recipe(run)));
    assert.deepEqual(again.frames.map(f=>f.state),run.frames.map(f=>f.state),world);
    const calm=simulate({...spec,goal:'resilience'}),bold=simulate({...spec,goal:'growth'});
    assert.notDeepEqual(calm.frames.at(-1).state,bold.frames.at(-1).state,world);
    for(const {state} of run.frames){assert.ok(state.people>=0&&state.stock>=0&&state.stock<=100&&state.health>=0&&state.health<=100);}
  }
});
test('The map holds every world once, at a valid place, inside both layouts',()=>{
  for(const world of Object.keys(packs))assert.ok(places.some(p=>p.world===world),world);
  assert.equal(new Set(places.map(p=>p.id)).size,places.length);
  assert.equal(new Set(places.map(placeTitle)).size,places.length);
  for(const p of places){
    assert.equal(normalizePlace(p.environment).planet,p.environment.planet);assert.ok(Object.hasOwn(planets,p.environment.planet));
    for(const layout of ['wide','tall']){
      const [x,y]=p[layout],[a,b,c,d]=extent[layout];assert.ok(x-90>=a-20&&x+90<=c+20&&y-90>=b&&y+90<=d,p.id+' '+layout);
      for(const q of places)if(q!==p)assert.ok(Math.abs(q[layout][0]-x)>150||Math.abs(q[layout][1]-y)>120,p.id+' overlaps '+q.id+' in the '+layout+' layout');
      const [gx,gy,r]=bodies[p.body][layout];assert.ok(gx-r>=a&&gx+r<=c&&gy-r>=b&&gy+r<=d,p.body);
    }
    // A thread of light needs an end on the side of the globe that faces the viewer.
    if(p.at){const [x,y,z]=project(p.body,p.at);assert.ok(z>.1,p.id);assert.ok(Math.abs(Math.hypot(x,y,z)-1)<1e-9);}
  }
});
test('City models share the projection of the drawn scenes',()=>{
  const rise=iso(0,0,0,0,1)[1]/parallel.y(0,0,1);
  for(const [a,b] of [[0,0],[40,-20],[-130,75]]){const [x,y]=iso(0,0,a,b);assert.ok(Math.abs(parallel.x(a,b,0)-x)<1e-9&&Math.abs(parallel.y(a,b,0)-y)<1e-9);}
  assert.ok(rise>.8&&rise<.82);
  const cam=panorama([0,700,120],900,-64);
  assert.equal(cam.y(50,-400,120),-64);assert.ok(cam.d(0,400)>cam.d(0,-400));
});
test('Buildings are drawn from back to front in both projections',()=>{
  const box=(name,...area)=>({name,area:[...area,0]}),order=list=>list.map(o=>o.name).join('');
  assert.equal(order(arrange([box('c',30,30,50,50),box('a',-50,-50,-30,-30),box('b',-10,-10,10,10)])),'abc');
  // A long building next to a small one, where the centers alone would mislead.
  assert.equal(order(arrange([box('b',20,-100,30,100),box('a',5,60,15,70)])),'ab');
  assert.equal(order(arrange([{name:'deck',area:[-50,-5,50,5,20]},box('p',-2,-2,2,2)])),'pdeck');
  const cam=panorama([0,700,120],900,0);
  assert.equal(order(arrange([box('n',60,300,90,330),box('f',60,-300,90,-270)],cam)),'fn');
  assert.equal(order(arrange([box('i',20,-300,60,100),box('o',70,-20,110,20)],cam)),'oi');
  assert.equal(order(arrange([box('i',-60,-300,-20,100),box('o',-110,-20,-70,20)],cam)),'oi');
});
test('Pictures repeat exactly, hide what is covered and keep light apart',()=>{
  const wall=surface('stone','#a05038',{lit:1}),low=model(),high=model();low.prism(rect(-30,-30,10),0,20,wall);high.prism(rect(0,0,20),0,60,wall);
  const lit=finish(site([low,high],80)),front=finish(skyline(lit.parts,1)),shoot=(i,crop)=>finish(picture(lit.parts[i],lit,1,undefined,front,undefined,crop)),a=shoot(1),b=shoot(1);
  assert.deepEqual(a.day,b.day);assert.deepEqual(a.glow,b.glow);
  const filled=p=>{let n=0;for(let i=3;i<p.day.length;i+=4)n+=p.day[i]>0;return n;};
  assert.ok(filled(a)>1000);assert.ok(filled(shoot(0))<filled(finish(picture(lit.parts[0],lit,1))));
  assert.ok(a.glow.some((x,i)=>i%4===3&&x>60),'Lit windows glow');
  for(let i=3;i<a.day.length;i+=4)assert.equal(a.day[i],a.dark[i]);
  const part=shoot(1,[-10,-40,10,0]);assert.ok(part.w<=22&&!part.whole&&a.whole);
  assert.ok(lit.shadow(-60,30,1)<1,'The tower throws a shadow away from the sun');assert.equal(lit.shadow(60,-30,1),1);
  const [prop,sun]=alone(high),[,shade]=alone(high,false);assert.ok(prop.t>0);assert.equal(sun.shadow(),1);assert.equal(shade.shadow(),0);
});
test('Closed routes are continuous in place and heading',()=>{
  const path=route([[-50,-50],[50,-50],[50,50],[-50,50]],12);let last=path(0),turn=0;
  for(let s=.5;s<=path.total;s+=.5){const p=path(s),d=Math.hypot(p[0]-last[0],p[1]-last[1]),q=Math.atan2(Math.sin(p[2]-last[2]),Math.cos(p[2]-last[2]));assert.ok(d<.75,'gap at '+s);assert.ok(Math.abs(q)<.13,'turn at '+s);turn+=q;last=p;}
  assert.ok(Math.abs(turn-Math.PI*2)<.15);
});
test('The offline bundle contains no module syntax',()=>{
  const code=inline({app:'web/app.js'});
  assert.ok(!/^\s*(import|export)\b/m.test(code));new Function(code);
});
test('Every name that a module imports is exported in the bundle too',()=>{
  // The bundler checks each import against the names the other module returns.
  const code=inline({app:'web/app.js'},'app');
  assert.ok((code.match(/^const \{[^}]+\}=module\d+;/gm)||[]).length>60);
  const dir=mkdtempSync(join(tmpdir(),'evoframe-'));
  writeFileSync(join(dir,'a.js'),"import { one,two as second } from './b.js';\nexport const sum=one+second;\n");
  writeFileSync(join(dir,'b.js'),"export const one=1,two=2;\n");
  assert.throws(()=>inline({app:join(dir,'a.js')}),/imports two/);
  writeFileSync(join(dir,'b.js'),"export const one=1;\nexport const two=2;\n");
  const made=new Function(inline({app:join(dir,'a.js')})+'\nreturn modules;')();
  assert.equal(made.app.sum,3);
});
test('The player carries the pinned copy of Three.js and loads it only on the page',()=>{
  const [version,hash]=readFileSync(join(root,'vendor','three','VERSION'),'utf8').trim().split('\n'),copy=readFileSync(join(root,'vendor','three','three.js'),'utf8');
  assert.equal(createHash('sha256').update(copy).digest('hex'),hash);
  assert.match(copy,new RegExp('^// three.js '+version.replace(/\./g,'\\.')));
  const code=inline({app:'web/app.js'},'app'),mark=code.indexOf('/*PAGE*/');
  assert.ok(code.indexOf('WebGPURenderer')>mark,'Three.js stays out of the worker');
  assert.ok(code.indexOf('const later=')>mark);
});
