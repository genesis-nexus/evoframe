import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { density, grades, pacer } from '../web/pacing.js';
import { packs, parsePrompt, simulate } from '../src/engine.js';
import { located } from '../src/environment.js';
import { drawFrame } from '../web/scene.js';

test('The canvas follows the screen up to 4K and never drops below full HD',()=>{
  // A full HD window on an ordinary screen is drawn pixel for pixel.
  assert.equal(density(1920,1080,1),1);
  // A Retina laptop in full screen gets every pixel; the old limit gave it about 70%.
  assert.equal(density(1512,982,2),2);
  // A 4K screen is the limit, and a wide screen at twice its size is held to it.
  assert.equal(Math.round(1920*density(1920,1080,2)),3840);
  assert.ok(density(3008,1692,2)<2&&density(3008,1692,2)>=1);
  // Fewer pixels for a slow computer, but never fewer than one per CSS pixel.
  assert.equal(density(1512,982,2,{scale:.75}),1.5);
  assert.equal(density(2560,1440,1,{scale:.75}),1);
});

// A pacer driven by a fake clock and a 60 Hz display.
function play(cost,{seconds=6,refresh=1000/60,ready=0,pending=()=>false}={}){
  let now=0;const pace=pacer({refresh,clock:()=>now}),beats=[],looks=[];
  for(let i=0;now<seconds*1000;i++,now+=refresh){
    if(!pace.due(now))continue;
    const camera={pending:now<ready||pending(now)};
    beats.push(i);looks.push(pace.grade());
    pace.measure(typeof cost==='function'?cost(now):cost,camera);
  }
  return {pace,beats,looks};
}
const gaps=beats=>new Set(beats.slice(1).map((b,i)=>b-beats[i]));

test('Fast frames play at the full refresh rate with full figures',()=>{
  const {pace,beats,looks}=play(6);
  assert.equal(pace.every(),1);assert.equal(pace.grade(),0);
  assert.deepEqual([...gaps(beats)],[1]);
  assert.ok(looks.every(g=>g===0));
  assert.deepEqual(pace.live(),grades[0]);
});

test('Slower frames settle on an even half rate instead of an uneven one',()=>{
  const {pace,beats}=play(20);
  assert.equal(pace.every(),2);
  // After the first frames every frame is two refreshes apart, never one or three.
  assert.deepEqual([...gaps(beats.slice(40))],[2]);
  assert.equal(pace.grade(),0);
});

test('A noisy frame time does not make figures switch back and forth',()=>{
  // Frame times swing between quick and slow. The old regulator stepped figures up and down.
  const {looks}=play(now=>Math.floor(now/400)%2?17:4,{seconds:20});
  assert.ok(new Set(looks).size<=2,'figures changed quality more than once');
  assert.ok(looks.every((g,i)=>!i||g>=looks[i-1]),'figures became sharper again during playback');
});

test('The clock waits for a place to load, for a limited time',()=>{
  let now=0;const pace=pacer({clock:()=>now});
  assert.ok(pace.holding(null));
  assert.ok(pace.holding({pending:true}));
  assert.ok(!pace.holding({pending:false}));
  pace.reset({hold:1000});
  assert.ok(pace.holding({pending:true}));
  now=1500;
  assert.ok(!pace.holding({pending:true}),'a place that never finishes still plays');
  pace.reset();now=2000;pace.measure(5,{pending:false});
  assert.ok(!pace.holding({pending:true}),'once playing, sharpening never stops the clock');
});

test('A computer that cannot keep up gets fewer pixels once, then plainer figures',()=>{
  let now=0;const pace=pacer({clock:()=>now});
  for(let i=0;i<40;i++)pace.measure(60,{pending:false});
  assert.equal(pace.take(),true);assert.equal(pace.take(),false);
  assert.equal(pace.scale(),.75);
  pace.reset();
  for(let i=0;i<40;i++)pace.measure(60,{pending:false});
  assert.equal(pace.take(),false);assert.ok(pace.grade()>0);
});

// The native canvas is optional, as for bin/film.js.
let createCanvas;
try{({createCanvas}=createRequire(import.meta.url)('@napi-rs/canvas'));}catch{}
test('A directed film zooms without waiting for new pictures',{skip:!createCanvas&&'needs @napi-rs/canvas'},()=>{
  const run=simulate(located(parsePrompt(packs.island.demo))),canvas=createCanvas(480,270);
  const film={center:.51,heightUnit:690,widthUnit:986,directed:true,live:grades[0]};
  // The place loads first, as the player holds its clock until it is sharp.
  const frame=time=>drawFrame(canvas,run,time,{...film,clock:time*4.5,budget:40});
  for(let i=0;i<400&&frame(0).pending;i++);
  assert.ok(!frame(0).pending,'the place did not load');
  // Over the first season the camera comes in close, then pulls back for the next shot.
  let soft=0;
  for(let time=0;time<3.9;time+=.05)if(frame(time).pending)soft++;
  assert.equal(soft,0,'frames waited for sharper pictures while the camera moved');
});
