// Small life in the alpine valley that the simulation does not count: foxes trotting the
// meadow's edge, rabbits hopping, ducks on the lake and birds wheeling above it. They are
// decoration only. Each follows its own path from the run's clock, so a replay shows them
// in the same places, and the recorded herd stays exactly as it was simulated.
import * as THREE from 'three/webgpu';
import { chance,surface } from '../web/architect.js';
import { blob } from '../web/landscape.js';
import { model } from '../web/architect.js';
import { Painter,geometry } from './paint.js';
import { TRAILS } from './trees.js';

const TAU=Math.PI*2,coat=c=>surface('plain',c);
const C={fox:coat('#b4541f'),cream:coat('#efe3cf'),dark:coat('#2b211c'),rabbit:coat('#8b7562'),tail:coat('#f2eee6'),drake:coat('#7a6a58'),green:coat('#1f5a3a'),beak:coat('#e0a32a'),bird:coat('#3a3f46'),belly:coat('#c9ccd0')};

// A fox in one of 8 poses of a trot, or standing.
function fox(phase){
  return m=>{
    const p=phase===null?null:phase/8,bob=p===null?0:Math.sin(p*TAU*2)*.12;
    blob(m,-.4,0,3.9+bob,3.6,1.25,1.35,C.fox,[6,9]);blob(m,1.6,0,3.6+bob,1.6,1,1.1,C.cream,[5,7]);
    blob(m,3.9,0,4.9+bob,1.3,1,1.05,C.fox,[5,8]);blob(m,5.3,0,4.6+bob,.8,.45,.45,C.cream,[4,6]);blob(m,6,0,4.6+bob,.25,.25,.25,C.dark,[3,4]);
    for(const s of [-1,1])m.bar([3.6,s*.55,5.7+bob],[3.3,s*.8,7+bob],.38,C.fox,4);
    m.bar([-3.6,0,4.3+bob],[-6.4,0,3.4+bob],.75,C.fox,6);blob(m,-7,0,3.2+bob,.9,.7,.7,C.cream,[4,6]);
    for(const [x,s,o] of [[2.2,.7,0],[-2.6,.7,.5],[2.2,-.7,.5],[-2.6,-.7,0]]){
      const u=p===null?0:((p+o)%1+1)%1,swing=p===null?0:Math.sin(u*TAU)*1.1,lift=p===null?0:Math.max(0,Math.cos(u*TAU))*.7;
      m.bar([x,s,3.2],[x+swing,s,lift+.2],.32,C.dark,4);
    }
  };
}
// A rabbit sitting (0) or stretched in a hop (1).
function rabbit(pose){
  return m=>{
    const up=pose?1:0;
    blob(m,0,0,1.3+up*.4,1.4+up*.5,.9,1.05-up*.15,C.rabbit,[5,7]);blob(m,1.4+up*.5,0,2.3+up*.3,.75,.62,.65,C.rabbit,[4,6]);
    for(const s of [-1,1])m.bar([1.2+up*.5,s*.25,2.8+up*.3],[.7+up*.2,s*.38,4.4+up*.1],.22,C.rabbit,4);
    blob(m,-1.4-up*.4,0,1.5+up*.4,.4,.4,.4,C.tail,[3,5]);
  };
}
function duck(){
  return m=>{blob(m,0,0,.55,1.5,.8,.6,C.drake,[5,8]);blob(m,1.2,0,1.25,.55,.5,.55,C.green,[4,6]);blob(m,1.8,0,1.15,.4,.2,.14,C.beak,[3,4]);blob(m,-1.4,0,.8,.5,.4,.3,C.drake,[3,5]);};
}
// A bird with its wings in one of 4 places of a beat.
function bird(beat){
  return m=>{
    const lift=[1.2,.4,-.6,.3][beat],f=m.face(4,1,0,1);
    blob(m,0,0,0,1.1,.35,.35,C.bird,[4,6]);
    for(const s of [-1,1]){const root=[m.vertex([.5,s*.2,0],[0,0,1],0,0),m.vertex([-.4,s*.2,0],[0,0,1],1,0)],tip=m.vertex([-.2,s*3.2,lift],[0,0,1],.5,1);m.tri(root[0],root[1],tip,C.bird,f);m.tri(root[1],root[0],tip,C.belly,f);}
  };
}

export class Critters{
  constructor(scene,{metres,material}){Object.assign(this,{scene,metres,material,pieces:new Map(),plans:null});}
  piece(key,draw){
    if(!this.pieces.has(key)){const m=model();draw(m);const parts=new Painter({unit:1}).add(m,{corners:true,name:key});this.pieces.set(key,{parts:parts.map(g=>[geometry(g),this.material(g.two)]),copies:[],used:0});}
    return this.pieces.get(key);
  }
  place(key,draw,a,b,z,angle,size=1){
    const p=this.piece(key,draw);let copy=p.copies[p.used];
    if(!copy){copy=new THREE.Group();for(const [g,m] of p.parts){const y=new THREE.Mesh(g,m);y.castShadow=y.receiveShadow=true;copy.add(y);}p.copies.push(copy);this.scene.add(copy);}
    p.used++;copy.position.copy(this.metres(a,b,z));copy.rotation.y=-angle;copy.scale.setScalar(size/this.unit);
  }
  hide(){for(const p of this.pieces.values())p.copies.forEach(c=>{c.visible=false;});}
  // Paths are laid out once for a place: loops on dry ground clear of boulders for foxes and
  // rabbits, and on open water for ducks.
  plan(ground,rocks=[]){
    const clear=(a,b)=>rocks.every(r=>Math.hypot(a-r.a,b-r.b)>r.r*1.6+5),dry=(a,b)=>ground(a,b)>1.2&&ground(a,b)<60&&clear(a,b),wet=(a,b)=>ground(a,b)<-2.5,loop=(cx,cy,r,ok)=>{while(r>4&&!Array.from({length:24},(_,k)=>k/24*TAU).every(q=>ok(cx+Math.cos(q)*r,cy+Math.sin(q)*r*.8)))r*=.85;return r;};
    const foxes=TRAILS.map(([x,y,r],i)=>({x,y,r:loop(x,y,r,dry),i}));
    const rabbits=[[90,200],[150,420],[380,250],[300,90],[440,400],[60,110],[260,330]].map(([x,y],i)=>({x,y,r:loop(x,y,14,dry),i}));
    const ducks=Array.from({length:6},(_,i)=>({x:-80+(chance(i,3)-.5)*160,y:-120+(chance(3,i)-.5)*110,i})).map(d=>({...d,r:loop(d.x,d.y,22+chance(d.i,9)*18,wet)})).filter(d=>wet(d.x,d.y));
    return {foxes,rabbits,ducks};
  }
  pose(city,t,{unit,night=0}){
    this.unit=unit;for(const p of this.pieces.values())p.used=0;
    const ground=city.floorAt;if(ground){
      this.plans??=this.plan(ground,city.stones?.()||[]);const {foxes,rabbits,ducks}=this.plans;
      // Foxes trot for a while, then stop and look about.
      for(const f of foxes){const lap=40+f.i*7,u=(t+f.i*13)%lap,go=Math.min(u,lap*.6),s=(Math.floor((t+f.i*13)/lap)*lap*.6+go)*6.5,q=f.i+s/f.r*(f.i%2?1:-1),a=f.x+Math.cos(q)*f.r,b=f.y+Math.sin(q)*f.r*.8,moving=u<lap*.6;
        const angle=Math.atan2(Math.cos(q)*.8,-Math.sin(q))+(f.i%2?0:Math.PI);this.place('fox'+(moving?Math.floor(s/4.2%1*8):'s'),fox(moving?Math.floor(s/4.2%1*8):null),a,b,ground(a,b),angle,1.6);}
      // Rabbits sit, then hop a short way round their patch.
      for(const r of rabbits){const beat=1.9+r.i*.13,k=(t+r.i*.7)/beat,n=Math.floor(k),u=k-n,hop=u<.28,q=r.i*1.3+(n+Math.min(1,u/.28))*.42,a=r.x+Math.cos(q)*r.r,b=r.y+Math.sin(q)*r.r*.8,rise=hop?Math.sin(u/.28*Math.PI)*2.2:0;
        this.place('rabbit'+(hop?1:0),rabbit(hop?1:0),a,b,ground(a,b)+rise,Math.atan2(Math.cos(q)*.8,-Math.sin(q)),2);}
      // Ducks paddle slow circles, and bob on the water.
      for(const d of ducks){const q=d.i*.9+t*.05*(d.i%2?1:-1),a=d.x+Math.cos(q)*d.r,b=d.y+Math.sin(q)*d.r*.8;this.place('duck',duck(),a,b,-.35+Math.sin(t*1.7+d.i)*.12,Math.atan2(Math.cos(q)*.8,-Math.sin(q))+(d.i%2?0:Math.PI),2.2);}
    }
    // Birds wheel over the lake by day and roost at night.
    if(night<.6)for(let i=0;i<8;i++){const q=t*.16+i*.8,r=140+(i%3)*40,a=-70+Math.cos(q)*r,b=-160+Math.sin(q)*r*.6,z=70+(i%4)*14+Math.sin(t*.7+i)*6;this.place('bird'+Math.floor((t*5+i*.37)%4),bird(Math.floor((t*5+i*.37)%4)),a,b,z,Math.atan2(Math.cos(q)*.6,-Math.sin(q)),4);}
    for(const p of this.pieces.values())p.copies.forEach((c,i)=>{c.visible=i<p.used;});
  }
}
