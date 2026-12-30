import test from 'node:test';
import assert from 'node:assert/strict';
import { route } from '../web/cityscape.js';
import { herd,traffic } from '../web/traffic.js';

const loop=route([[-100,-100],[100,-100],[100,100],[-100,100]],12),cross=route([[0,-160],[0,160],[20,160],[20,-160]],6);
const cars=[{path:loop,at:0,speed:24,len:26,width:9},{path:loop,at:40,speed:10,len:26,width:9},{path:cross,at:0,speed:18,len:26,width:9}];

test('a moment of traffic is the same however the clock reached it',()=>{
  const ahead=traffic('test-seek-a',cars,57.3),back=(traffic('test-seek-b',cars,90),traffic('test-seek-b',cars,57.3));
  assert.deepEqual(ahead,back);
});

test('a fast car queues behind a slow one and never drives through it',()=>{
  for(let t=0;t<80;t+=.5){
    const [fast,slow]=traffic('test-queue',cars,t),gap=((slow.s-fast.s)%loop.total+loop.total)%loop.total;
    assert.ok(gap>=24,'the cars are '+gap.toFixed(1)+' apart at '+t+' s');
  }
});

test('animals step round each other and come back to their walk',()=>{
  const plan=(i,t)=>({a:i?40-t:t,b:0});
  for(let t=0;t<40;t+=.5){const [x,y]=herd('test-herd',2,plan,t,{room:9});assert.ok(Math.hypot(x.a-y.a,x.b-y.b)>6,'the two meet at '+t+' s');}
  const [x]=herd('test-herd',2,plan,60,{room:9});assert.ok(Math.hypot(x.a-60,x.b)<1.5,'the first is back on its walk');
});
