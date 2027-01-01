// People for the graphics card. The canvas player builds every figure anew for each frame.
// Here each look is built once, standing with its arms out, by the same code. A handful of
// frames then carries every vertex along with the pose, so a crowd costs little more than
// one person. Lengths are in metres, in the figure's own axes: x ahead, y left, z up.
import { add,cross,dot,figure,skeleton,turn,unit,world,bones as length } from '../web/body.js';
import { bake,reset } from '../web/raster.js';

const JOINTS=3,SPINE=9;
export const BONES=SPINE+2+2*(5+4*JOINTS+2)+2*5;
const ARM=k=>SPINE+2+k*(7+4*JOINTS),LEG=k=>SPINE+2+2*(7+4*JOINTS)+k*5;
const flat=(v,t)=>unit(add(v,t,-dot(v,t))),minus=v=>[-v[0],-v[1],-v[2]];

// ---- Frames ----------------------------------------------------------------
// Every frame is an origin and three unit axes. They follow the forms in body.js: limbs
// round their joints there, so each elbow and knee has a frame of its own between two bones.
function limb(out,a,b,c,soft,front){
  const d1=unit(add(b,a,-1)),d2=unit(add(c,b,-1)),mid=unit(add(d1,d2)),n1=flat(front,d1),n2=flat(front,mid),n3=flat(front,d2);
  out.push([a,d1,n1,cross(d1,n1)],[add(b,add(d2,d1,-1),soft*.25),mid,n2,cross(mid,n2)],[b,d2,n3,cross(d2,n3)]);
}
export function frames(sk,pose,look){
  const out=[],{tall}=sk,size=tall*(look.female?.9:1);
  for(let i=0;i<SPINE;i++){const [p,q]=sk.spine(i*.08);out.push([p,q.f,q.s,q.u]);}
  out.push([sk.neck,sk.stem.f,sk.stem.s,sk.stem.u],[sk.head,sk.face.f,sk.face.s,sk.face.u]);
  sk.arms.forEach((arm,i)=>{
    const c=arm.chest;out.push([arm.shoulder,c.f,c.s,c.u]);limb(out,arm.shoulder,arm.elbow,arm.wrist,.05,minus(arm.bend));
    const {aim,palm,side,curl,wrist}=arm,thumb=unit(cross(palm,aim)).map(v=>v*side),back=minus(palm),k=size*1.04;
    out.push([wrist,aim,thumb,palm]);
    const at=(x,y,z)=>world(wrist,{f:aim,s:thumb,u:palm},[x*k,y*k,z*k]),bent=(a,q=1)=>{const C=Math.cos(a),S=Math.sin(a)*q;return [aim[0]*C+palm[0]*S,aim[1]*C+palm[1]*S,aim[2]*C+palm[2]*S];};
    for(let j=0;j<4;j++){
      let p=at(.082-(j===3?.006:0),.029-j*.0192,0);const long=[.070,.078,.073,.057][j],q=curl*(1+.08*j)+[0,.05,.09,.16][j]*(1-curl)+(pose.hands[i].taps?.[j]||0);
      for(let n=0;n<JOINTS;n++){const a=q*[.62,1.5,2.15][n],d=bent(a),u=[0,1,2].map(m=>aim[m]*Math.sin(a)-palm[m]*Math.cos(a));out.push([p,d,u,cross(d,u)]);p=add(p,d,long/JOINTS*k);}
    }
    const t1=unit([0,1,2].map(m=>aim[m]*.62+thumb[m]*(.72-curl*.35)+palm[m]*(.25+curl*.5))),t2=unit([0,1,2].map(m=>aim[m]*.86+thumb[m]*(.25-curl*.5)+palm[m]*(.25+curl*.7))),p0=at(.014,.018,.004);
    for(const [p,t] of [[p0,t1],[add(p0,t1,.042*k),t2]]){const n=flat(back,t);out.push([p,t,n,cross(t,n)]);}
  });
  for(const leg of sk.legs){
    // The knee points to the side of the line from hip to ankle where the leg bends.
    const line=unit(add(leg.ankle,leg.hip,-1)),bend=flat(add(leg.knee,leg.hip,-1),line);limb(out,leg.hip,leg.knee,leg.ankle,.07,bend);
    const {ankle,foot,toe}=leg,tip=turn(foot,0,-toe);out.push([ankle,foot.f,foot.s,foot.u],[world(ankle,foot,[.105*size,0,-.076]),tip.f,tip.s,tip.u]);
  }
  return out;
}
// Writes one matrix of three rows for each frame: from the resting figure to the floor of
// the scene, where x and z are the floor and y is up.
export function carry(out,at,now,rest,[X,Y,Z]){
  for(let b=0;b<now.length;b++){
    const [o,f,s,u]=now[b],[p,g,t,v]=rest[b],M=[];
    for(let i=0;i<3;i++)for(let j=0;j<3;j++)M.push(f[i]*g[j]+s[i]*t[j]+u[i]*v[j]);
    const T=[0,1,2].map(i=>o[i]-M[i*3]*p[0]-M[i*3+1]*p[1]-M[i*3+2]*p[2]);
    out.set([M[0],M[1],M[2],T[0]+X,M[6],M[7],M[8],T[2]+Y,-M[3],-M[4],-M[5],Z-T[1]],at+b*12);
  }
}

// ---- The resting figure ----------------------------------------------------
const span=(x,a,b)=>Math.min(1,Math.max(0,(x-a)/(b-a)));
export function restPose(kit){
  const [tall]=kit.look.build,z=(.926+.42)*tall,hand=k=>({at:[0,k*.74*tall,z/tall],aim:[0,k,0],hold:1,palm:[0,0,-1],out:.1,fore:-.8,curl:0,push:0,grab:0,spot:[0,0,0]});
  return {root:[0,0,.926],hips:[0,0,0],spine:[0,0,0],neck:[0,0,0],hands:[hand(1),hand(-1)],feet:[1,-1].map(k=>({at:[0,k*.11,.08],yaw:0,pitch:0,toe:0,out:.12}))};
}
// The rows and columns of every form in a baked figure, found from its triangles.
export function forms(part){
  const list=[],{I}=part;let t=0,v=0;
  while(t<part.t){
    const cols=I[t*3+2]-I[t*3]-1;let rows=1;while(t+(rows-1)*(cols-1)*2<part.t&&I[(t+(rows-1)*(cols-1)*2)*3]===v+(rows-1)*cols)rows++;
    list.push({v,t,rows,cols,mat:part.M[t]});v+=rows*cols;t+=(rows-1)*(cols-1)*2;
  }
  return list;
}
const store=new Map();
// Builds a look at a level of detail with up to two frames for every vertex. `held` names
// something to carry; it comes back as a form of its own, in the frame of its holder.
export function dummy(kit,level=2){
  const key=kit.key+'|'+level;if(store.has(key))return store.get(key);
  const {look,mat}=kit,pose=restPose(kit),sk=skeleton(pose,look,0),rest=frames(sk,pose,look),{tall}=sk;reset();
  const part=bake(()=>figure(kit,sk,level,{})),list=forms(part),n=part.n,index=new Uint8Array(n*4),weight=new Float32Array(n*2);
  const id=k=>mat[k].id,set=k=>new Set(k.map(id)),legs=id('legs'),shoe=id('shoe'),handy=id('hand'),skin=id('skin'),arms=set(['sleeve','cuff']),trunk=set(['top','belt','collar','lanyard','badge','pack']);
  const base=sk.spine(0)[0][2],step=.08*tall,put=(i,a,b,k)=>{index[i*4]=a;index[i*4+1]=b;weight[i*2]=1-k;weight[i*2+1]=k;},P=(i,j)=>part.P[i*3+j];
  const up=i=>{const q=Math.min(SPINE-1.001,Math.max(0,(P(i,2)-base)/step)),a=Math.floor(q);put(i,a,a+1,q-a);};
  // Along a limb: a frame before the joint, one at the joint and one behind it.
  const along=(i,x,l,soft,a)=>{if(x<l)put(i,a,a+1,span(x,l-soft,l));else put(i,a+1,a+2,span(x,l,l+soft));};
  const seen=[0,0];
  for(const g of list){
    let y=0;for(let i=g.v;i<g.v+g.rows*g.cols;i++)y+=P(i,1)/(g.rows*g.cols);
    const k=y>0?0:1;
    for(let i=g.v;i<g.v+g.rows*g.cols;i++){
      if(g.mat===handy&&Math.abs(y)>.3){
        // The palm comes first, then four fingers and the thumb.
        const j=seen[k]%6,r=Math.floor((i-g.v)/g.cols),a=ARM(k);
        if(j===0)put(i,a+4,a+4,0);else if(j===5){put(i,a+5+4*JOINTS+(r>1?1:0),a+4,0);}else if(r===0)put(i,a+4,a+4,0);else put(i,a+5+(j-1)*JOINTS+Math.min(JOINTS-1,r-1),a+4,0);
      }else if(g.mat===shoe){const a=LEG(k);put(i,part.P[i*3]>.105*tall*(look.female?.9:1)+.001?a+4:a+3,a+3,0);}
      else if(arms.has(g.mat)||g.mat===skin&&Math.abs(y)>.15){
        const arm=sk.arms[k],x=Math.abs(P(i,1)-arm.shoulder[1])*Math.sign((P(i,1)-arm.shoulder[1])*(k?-1:1)),a=ARM(k);
        // The first rings of a sleeve grow out of the shoulder.
        if(x<.035)put(i,a+1,a,x<.004?.86:x<.02?.5:.12);else along(i,x,length.upper*tall,.05,a+1);
      }else if(g.mat===legs&&Math.abs(y)>.03){const a=LEG(k),leg=sk.legs[k],x=leg.hip[2]-P(i,2);if(x<.05)put(i,a,1,.5*span(x,.05,-.06));else along(i,x,length.thigh*tall,.07,a);}
      else if(g.mat===legs||trunk.has(g.mat))up(i);
      else if(g.mat===skin){const q=P(i,2),a=sk.neck[2],b=sk.head[2]-.055*tall;if(q<a)put(i,SPINE-1,SPINE,span(q,a-.05,a));else put(i,SPINE,SPINE+1,span(q,a,b));}
      else put(i,SPINE+1,SPINE+1,0);
    }
    if(g.mat===handy&&Math.abs(y)>.3)seen[k]++;
  }
  const made={part,list,index,weight,rest,kit,pose,sk};store.set(key,made);return made;
}
// Things that people hold, as forms in the frame of a hand or of the chest.
export function holder(kind,sk,up){
  const palm=k=>sk.arms[k];
  if(kind==='laptop')return [add(add(add(palm(0).wrist,palm(0).palm,.03),sk.chest.u,.03),sk.chest.f,.05),sk.chest.f,sk.chest.s,sk.chest.u];
  if(kind==='crate'||kind==='basket'){const o=add(palm(0).wrist,palm(1).wrist).map(v=>v/2),f=unit([sk.base.f[0],sk.base.f[1],0]);return [add(add(o,sk.chest.f,.09),[0,0,1],.05),f,[-f[1],f[0],0],[0,0,1]];}
  const a=palm(1);
  if(kind==='mug'){const u=unit(up?world([0,0,0],sk.base,up):[0,0,1]),f=unit(cross(u,a.palm)),o=add(add(a.wrist,a.aim,.075),a.palm,.04);return [o,f,cross(u,f),u];}
  // A spear stays upright and keeps its foot on the ground.
  if(kind==='spear'){const o=add(add(a.wrist,a.aim,.075),a.palm,.04);return [[o[0],o[1],0],[1,0,0],[0,1,0],[0,0,1]];}
  return [a.wrist,a.aim,cross(a.palm,a.aim),a.palm];
}
export function holding(kit,kind,level=2){
  const key=kind+'|'+level;if(store.has(key))return store.get(key);
  // A bent arm keeps every axis of the holder well defined.
  const pose=restPose(kit);pose.hands=[1,-1].map(k=>({...pose.hands[0],at:[.35,k*.16,1.05],aim:[1,0,0],palm:kind==='laptop'?[0,-k,0]:kind==='mug'?[0,-k,0]:[0,0,1]}));
  const sk=skeleton(pose,kit.look,0);reset();const bare=bake(()=>figure(kit,sk,level,{}));reset();
  const all=bake(()=>figure(kit,sk,level,{prop:{kind,hand:kind==='laptop'?0:1}})),part={n:all.n-bare.n,t:all.t-bare.t,P:all.P.slice(bare.n*3),N:all.N.slice(bare.n*3),L:all.L.slice(bare.n*3),I:all.I.slice(bare.t*3).map(i=>i-bare.n),M:all.M.slice(bare.t)};
  const made={part,list:forms(part),rest:[holder(kind,sk)]};store.set(key,made);return made;
}
