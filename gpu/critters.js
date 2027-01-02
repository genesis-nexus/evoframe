// Small life in the alpine valley that the simulation does not count: foxes trotting the
// meadow's edge, rabbits hopping, ducks on the lake and birds wheeling above it. They are
// decoration only. Each follows its own path from the run's clock, so a replay shows them
// in the same places, and the recorded herd stays exactly as it was simulated.
import * as THREE from 'three/webgpu';
import { chance } from '../web/architect.js';
import { Skin,blend,knee,smooth,tone } from './beast.js';
import { Herd } from './herd.js';
import { TRAILS } from './trees.js';

const TAU=Math.PI*2;

// A fox in one of 8 poses of a trot, or standing, and a rabbit sitting (0) or stretched in a
// hop (1), each with one smooth skin (beast.js).
const T=Object.fromEntries(Object.entries({fox:'#b0541d',rust:'#8a3c14',cream:'#efe3cf',dark:'#2b211c',rabbit:'#8b7562',grey:'#6f5d4e',white:'#f4f0e8',drake:'#7a6a58',dust:'#a99c8a',green:'#16523a',beak:'#dba233',slate:'#4a5058',silver:'#d3d6d9'}).map(([k,c])=>[k,tone(c)]));
const posed=draw=>({part:scale=>[draw(new Skin()).part(scale)]});
function fox(phase){
  return posed(m=>{
    const p=phase===null?null:phase/8,bob=p===null?0:Math.sin(p*TAU*2)*.12,wag=p===null?.3:Math.sin(p*TAU)*.35;
    m.tube([[-3.75,0,4.35,.1,.1,.1],[-3.3,0,4.3,.9,.9,1],[-1.6,0,4.15,1,1,1.1],[.5,0,4.1,1.05,1.05,1.3],[2.1,0,4.25,.98,1.05,1.35],[3.1,0,4.75,.84,.9,1.05],[3.85,0,5.3,.95,.74,.84],[4.65,0,5.25,.76,.6,.68],[5.4,0,4.92,.36,.33,.36],[6.25,0,4.72,.21,.19,.2],[6.42,0,4.7,.04,.04,.04]].map(([x,y,z,...r])=>[x,y,z+bob,...r]),30,10,(u,high)=>{
      const k=u*10,c=blend(blend(T.fox,T.rust,smooth(.5,1,high)*smooth(7,5,k)*.7),T.cream,Math.max(smooth(-.25,-.7,high)*smooth(1.5,3,k),smooth(.25,-.35,high)*smooth(5.6,6.4,k))),nose=smooth(9.35,9.6,k);return [blend(c,T.dark,nose),nose*.9];});
    m.tube([[-3.4,0,4.5+bob,.3,.3,.3],[-4.9,wag*.5,4+bob,.62,.6,.6],[-6.4,wag,3.4+bob,.84,.8,.8],[-7.6,wag*.8,3.05+bob,.56,.54,.54],[-8.2,wag*.6,3+bob,.04,.04,.04]],14,8,u=>[blend(T.fox,T.cream,smooth(.72,.8,u))]);
    for(const s of [-1,1]){
      m.tube([[3.75,s*.5,5.75+bob,.42,.12,.12],[3.65,s*.72,6.5+bob,.3,.1,.1],[3.5,s*.84,7.25+bob,.03,.03,.03]],5,6,(u,high)=>[high<0?T.dark:blend(T.fox,T.dark,smooth(.55,.9,u))],[0,1,0]);
      m.tube([[4.75,s*.55,5.62+bob,.02,.02,.02],[4.9,s*.6,5.58+bob,.13,.13,.13],[5.08,s*.53,5.5+bob,.02,.02,.02]],4,5,()=>[T.dark,1]);
    }
    for(const [x,s,o,hind] of [[2.1,.55,0,false],[-2.6,.55,.5,true],[2.1,-.55,.5,false],[-2.6,-.55,0,true]]){
      const u=p===null?0:((p+o)%1+1)%1,swing=p===null?0:Math.sin(u*TAU)*1.1,lift=p===null?0:Math.max(0,Math.cos(u*TAU))*.7,top=[x,s,3.7+bob],foot=[x+swing,s,lift+.2],j=knee(top,foot,1.9,1.85,hind?-1:1),mid=blend(top,j,.5);
      m.tube([[x,s*.6,4.5+bob,.3,.5,.5],[top[0]+(hind?.15:0),s,top[2]-.3,.5,hind?.95:.62,hind?.85:.6],[mid[0]+(hind?.2:0),s,mid[2],.4,hind?.62:.42,.45],[...j,.24,.27,.27],[...blend(j,foot,.6),.19,.2,.2],[...foot,.22,.24,.22],[foot[0]+.16,s,foot[2]-.16,.24,.38,.24],[foot[0]+.16,s,foot[2]-.2,.02,.02,.02]],12,6,v=>[blend(T.fox,T.dark,smooth(.3,.55,v))]);
    }
    return m;
  });
}
function rabbit(pose){
  return posed(m=>{
    const k=pose?1:0,z=k*.4,long=1+k*.35;
    m.tube([[-1.55*long,0,1.15+z,.1,.1,.1],[-1.2*long,0,1.25+z,.85,.8,.95],[-.2*long,0,1.4+z,.95,.95-k*.2,1.05-k*.2],[.75*long,0,1.55+z,.66,.7-k*.1,.75-k*.1],[1.35+k*.5,0,2.3+z*.7,.58,.52,.52],[1.95+k*.5,0,2.2+z*.7,.4,.36,.36],[2.3+k*.5,0,2.08+z*.7,.08,.08,.08]],18,9,(u,high)=>[blend(blend(T.rabbit,T.grey,smooth(.3,1,high)),T.cream,smooth(-.45,-.9,high)*.8)]);
    for(const s of [-1,1]){
      m.tube([[1.25+k*.5,s*.24,2.65+z*.7,.2,.09,.09],[1+k*.1,s*.36,3.5+z*.5,.27,.08,.08],[.72-k*.25,s*.42,4.4+z*.3,.03,.03,.03]],6,6,(u,high)=>[high>0?blend(T.rabbit,T.cream,.45):T.rabbit]);
      m.tube([[-1-k*.5,s*.75,1.9+z,.2,.3,.3],[-.75-k*.6,s*.86,1.15+z,.36,.85-k*.25,.8],[-.3-k*1.3,s*.8,.35+z*.8,.24,.5,.5],[.45-k*2.4,s*.78,.16+z*.6,.16,.16,.16],[.7-k*2.5,s*.78,.12+z*.6,.03,.03,.03]],9,6,()=>[T.rabbit]);
      m.tube([[.85+k*.4,s*.4,1.3+z,.25,.3,.3],[1+k*.9,s*.4,.6+z*.9,.17,.18,.18],[1.15+k*1.2,s*.4,.12+z,.17,.28,.12],[1.3+k*1.2,s*.4,.08+z,.02,.02,.02]],6,5,()=>[T.rabbit]);
      m.tube([[1.62+k*.5,s*.42,2.52+z*.7,.02,.02,.02],[1.74+k*.5,s*.46,2.48+z*.7,.1,.1,.1],[1.87+k*.5,s*.41,2.43+z*.7,.02,.02,.02]],4,5,()=>[T.dark,1]);
    }
    m.tube([[-1.4*long,0,1.5+z,.1,.1,.1],[-1.7*long,0,1.6+z,.4,.4,.4],[-2.05*long,0,1.65+z,.04,.04,.04]],5,6,()=>[T.white]);return m;
  });
}
// A mallard at rest on the water: a round body with a lifted tail, a green head and a pale ring.
function duck(){
  return posed(m=>{
    m.tube([[-2,0,1.05,.05,.04,.04],[-1.65,0,.95,.3,.14,.2],[-1,0,.72,.68,.38,.55],[0,0,.6,.84,.56,.62],[.8,0,.66,.66,.52,.6],[1.15,0,.95,.34,.34,.38],[1.28,0,1.4,.24,.26,.26],[1.42,0,1.78,.34,.28,.3],[1.72,0,1.74,.24,.2,.22],[1.98,0,1.64,.15,.07,.07],[2.3,0,1.6,.13,.05,.05],[2.36,0,1.6,.02,.02,.02]],26,9,(u,high)=>{const k=u*11,c=blend(blend(T.drake,T.dust,smooth(.2,-.6,high)),T.dark,smooth(1.2,.4,k));return [k<4.6?c:k<5.3?T.white:k<8.6?T.green:T.beak,k>5.3?.55:.1];});
    for(const s of [-1,1])m.tube([[1.62,s*.25,1.86,.01,.01,.01],[1.7,s*.27,1.86,.06,.06,.06],[1.78,s*.24,1.85,.01,.01,.01]],4,5,()=>[T.dark,1]);return m;
  });
}
// A bird with its wings in one of 4 places of a beat: each wing bends at the wrist, and its
// tip trails behind the stroke.
function bird(beat){
  const lift=[1.25,.35,-.7,.25][beat],wrist=[.75,.45,-.15,-.05][beat];
  return posed(m=>{
    m.tube([[-1.7,0,.06,.34,.03,.03],[-1.1,0,.03,.16,.1,.1],[-.5,0,0,.3,.26,.28],[.2,0,0,.34,.3,.34],[.7,0,.08,.2,.2,.22],[.98,0,.14,.18,.17,.17],[1.2,0,.1,.05,.05,.05],[1.42,0,.05,.01,.01,.01]],18,7,(u,high)=>[u>.88?T.beak:high<-.2?T.silver:T.slate]);
    for(const s of [-1,1])m.tube([[.15,s*.12,.1,.4,.07,.05],[.3,s*.75,.1+wrist*.6,.38,.05,.04],[.36,s*1.35,.1+wrist,.34,.04,.03],[.05,s*2.1,.1+(wrist+lift)*.52,.26,.03,.02],[-.42,s*2.75,.1+lift*.95,.13,.02,.02],[-.72,s*3.05,.1+lift,.02,.01,.01]],12,6,(u,high)=>[u>.78?T.dark:high<0?T.silver:T.slate],[1,0,0]);
    return m;
  });
}

// Every pose of each kind, in the order in which pose() names them.
export const KINDS={fox:[...Array.from({length:8},(_,i)=>fox(i)),fox(null)],rabbit:[rabbit(0),rabbit(1)],duck:[duck()],bird:[0,1,2,3].map(bird)};
export class Critters{
  constructor(scene,{metres,material}){Object.assign(this,{scene,metres,material,herds:{},plans:null});}
  // An animal between two of its poses. Foxes trot and birds beat their wings evenly.
  place(kind,a,b,z,angle,size,pose=0,next=pose,k=0){
    const h=this.herds[kind]??=new Herd(this.scene,{poses:KINDS[kind],unit:1,material:this.material,room:12,split:2});h.add(this.metres(a,b,z),angle,size/this.unit,pose,next,k);
  }
  hide(){for(const h of Object.values(this.herds)){h.start();h.finish();}}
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
    this.unit=unit;for(const h of Object.values(this.herds))h.start();
    const ground=city.floorAt;if(ground){
      this.plans??=this.plan(ground,city.stones?.()||[]);const {foxes,rabbits,ducks}=this.plans;
      // Foxes trot for a while, then stop and look about.
      for(const f of foxes){const lap=40+f.i*7,u=(t+f.i*13)%lap,go=Math.min(u,lap*.6),s=(Math.floor((t+f.i*13)/lap)*lap*.6+go)*6.5,q=f.i+s/f.r*(f.i%2?1:-1),a=f.x+Math.cos(q)*f.r,b=f.y+Math.sin(q)*f.r*.8,moving=u<lap*.6;
        const angle=Math.atan2(Math.cos(q)*.8,-Math.sin(q))+(f.i%2?0:Math.PI);const p=s/4.2%1*8,n=Math.floor(p);this.place('fox',a,b,ground(a,b),angle,1.6,...(moving?[n,(n+1)%8,p-n]:[8]));}
      // Rabbits sit, then hop a short way round their patch.
      for(const r of rabbits){const beat=1.9+r.i*.13,k=(t+r.i*.7)/beat,n=Math.floor(k),u=k-n,hop=u<.28,q=r.i*1.3+(n+Math.min(1,u/.28))*.42,a=r.x+Math.cos(q)*r.r,b=r.y+Math.sin(q)*r.r*.8,rise=hop?Math.sin(u/.28*Math.PI)*2.2:0;
        this.place('rabbit',a,b,ground(a,b)+rise,Math.atan2(Math.cos(q)*.8,-Math.sin(q)),2,hop?1:0);}
      // Ducks paddle slow circles, and bob on the water.
      for(const d of ducks){const q=d.i*.9+t*.05*(d.i%2?1:-1),a=d.x+Math.cos(q)*d.r,b=d.y+Math.sin(q)*d.r*.8;this.place('duck',a,b,-.35+Math.sin(t*1.7+d.i)*.12,Math.atan2(Math.cos(q)*.8,-Math.sin(q))+(d.i%2?0:Math.PI),2.2);}
    }
    // Birds wheel over the lake by day and roost at night.
    if(night<.6)for(let i=0;i<8;i++){const q=t*.16+i*.8,r=140+(i%3)*40,a=-70+Math.cos(q)*r,b=-160+Math.sin(q)*r*.6,z=70+(i%4)*14+Math.sin(t*.7+i)*6,p=(t*5+i*.37)%4,n=Math.floor(p);this.place('bird',a,b,z,Math.atan2(Math.cos(q)*.6,-Math.sin(q)),4,n,(n+1)%4,p-n);}
    for(const h of Object.values(this.herds))h.finish();
  }
}
