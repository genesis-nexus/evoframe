// The Three.js preview carries one resting figure along with every pose. Its people must
// stand where the canvas player puts them. This needs none of the packages in gpu/.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { figure,skeleton } from '../web/body.js';
import { dress } from '../web/cast.js';
import { chores,deskMoment,deskPose,meetingPose,walk } from '../web/motion.js';
import { bake,reset } from '../web/raster.js';
import { BONES,carry,dummy,frames } from '../gpu/rig.js';

test('a carried figure keeps the shape that the canvas player builds',()=>{
  const poses=[deskPose(0,3.3,70,false,deskMoment(0,3.3)),walk(.4,8,{mood:70,pace:1}),meetingPose(3.3,9,{active:1}),chores.lounge(3.3,3,70),chores.hammer(3.3,3,70)];
  for(const id of [0,5,9,12])for(const level of [1,2])for(const pose of poses){
    const kit=dress(id),d=dummy(kit,level),sk=skeleton(pose,kit.look,.7),now=frames(sk,pose,kit.look),m=new Float32Array(BONES*12);
    assert.equal(now.length,BONES);carry(m,0,now,d.rest,[0,0,0]);reset();const real=bake(()=>figure(kit,sk,level,{}));assert.equal(real.n,d.part.n);
    let sum=0;for(let i=0;i<real.n;i++){
      const p=[0,0,0];for(let k=0;k<2;k++){const b=d.index[i*4+k]*12,w=d.weight[i*2+k];for(let r=0;r<3;r++)p[r]+=w*(m[b+r*4]*d.part.P[i*3]+m[b+r*4+1]*d.part.P[i*3+1]+m[b+r*4+2]*d.part.P[i*3+2]+m[b+r*4+3]);}
      sum+=Math.hypot(p[0]-real.P[i*3],p[1]-real.P[i*3+2],p[2]+real.P[i*3+1]);
    }
    assert.ok(sum/real.n<.0035,'mean distance '+(sum/real.n*1000).toFixed(1)+' mm for look '+id);
  }
});
