import test from 'node:test';
import assert from 'node:assert/strict';
import { FINISH,LOOKS,PLAIN,STORMY,lookOf } from '../gpu/looks.js';

const grades=g=>{
  assert.ok(g.color>=0&&g.color<2&&g.depth>=0&&g.depth<=1);
  for(const tint of [g.dark,g.light])assert.ok(tint.length===3&&tint.every(x=>x>.5&&x<1.5));
};
test('Only worlds that ask for an open sky get its light and finish',()=>{
  assert.deepEqual(Object.keys(LOOKS).filter(k=>LOOKS[k].open).sort(),['island','wild']);
  assert.ok(!PLAIN.open&&!PLAIN.grade);assert.equal(lookOf('nowhere'),PLAIN);
  for(const look of Object.values(LOOKS)){assert.equal(!!look.open,!!look.grade,'a finish comes with an open sky');assert.ok(look.open||!look.turf&&!look.mist,'grass and mist need one');}
});
test('The settings of an open sky and every finish stay in range',()=>{
  grades(FINISH);grades(STORMY);
  for(const {open,grade,turf,mist,rays} of Object.values(LOOKS).filter(l=>l.open)){
    assert.ok(turf>0&&turf<=80000);assert.ok(rays>=0&&rays<1);assert.ok(mist.length===3&&mist[0]>=0&&mist[0]<1&&mist[2]>0);
    grades(grade);assert.ok(open.fill>0&&open.fill<3);assert.ok(open.warm>=0&&open.warm<1);assert.ok(open.nook>=0&&open.nook<=1);assert.ok(open.reach>0);
  }
});
