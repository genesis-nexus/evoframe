// Draws everyone in the room: one instanced mesh for each look, chair and thing in hand.
// All their matrices share one small picture, with a row for each person.
import * as THREE from 'three/webgpu';
import { Fn,If,abs,attribute,clamp,cos,dot,exp,float,floor,fwidth,int,ivec2,max,min,mix,normalLocal,normalWorld,normalize,positionGeometry,positionWorld,pow,select,smoothstep,sqrt,step,texture,textureLoad,uniform,varying,vec2,vec3,vec4 } from 'three/tsl';
import { chairMesh,facing,skeleton,turn,world } from '../web/body.js';
import { bake,linear,reset } from '../web/raster.js';
import { dress as clothe,props } from '../web/cast.js';
import { mix as blendHex } from '../web/district.js';
import { blend,expression } from '../web/motion.js';
import { perform } from '../web/people.js';
import { BONES,carry,dummy,forms,frames,holder,holding } from './rig.js';
import { paintAtlas,painting } from './atlas.js';
import { step as oneStep,whole } from './slices.js';
import { K,FLOOR,dress,ease,lamplight,noise,sky } from './surfaces.js';
import { soak } from './weather.js';

const WIDE=(BONES+2)*3+4,MOOD=(BONES+2)*3,HELD=BONES;
const paintsOf=kit=>new Map([...Object.entries(kit?.mat||{}),...Object.entries(props)].map(([name,m])=>[m.id,name==='face'?{rgb:m.rgb,gloss:m.gloss,paint:true,face:true}:m]));

// ---- Faces -----------------------------------------------------------------
// The same face as in web/cast.js: eyes, brows, lips and stubble in the space of the head,
// where x points forward, y left and z up.
function face(look,p,mood,more){
  const u=hex=>uniform(new THREE.Color(...linear(hex))),hair=u(look.hair),lip=u(blendHex(look.skin,look.female?'#a8323f':'#8d3b38',look.female?.55:.38)),flush=u(blendHex(look.skin,'#c8402f',.45)),iris=u(look.iris||'#4a2c1a'),stubble=u(blendHex(look.skin,look.hair,.55)),skin=u(look.skin);
  const white=u('#f2ede6'),dark=u('#1a1115'),lash=u('#160e12'),gap=u('#2a0c0e'),tongue=u('#a34a46'),bearded=uniform(look.beard?.6:look.female?0:.2),slim=uniform(look.female?1:0);
  return Fn(()=>{
    const c=vec3(skin).toVar(),y=p.y,z=p.z,ay=abs(y).toVar(),near=float(fwidth(y)),k=mix(1,1.45,smoothstep(.0008,.0032,near)).toVar(),lid=mood.x,gloss=float(.1).toVar();
    const to=(rgb,w)=>c.assign(mix(c,rgb,clamp(w,0,1))),sq=(v,m)=>v.sub(m).mul(v.sub(m));
    If(p.x.greaterThan(-.01),()=>{
      to(flush,exp(sq(ay,.043).div(.00028).add(sq(z,-.026).div(.0003)).negate()).mul(.22).add(exp(y.mul(y).div(.00014).add(sq(z,-.028).div(.0002)).negate()).mul(.2)));
      to(stubble,ease(-.035,-.055,z).mul(exp(y.mul(y).div(.0006).add(sq(z,-.06).div(.00012)).negate()).mul(.8).oneMinus()).mul(bearded));
      c.mulAssign(float(1).sub(exp(sq(ay,.031).div(.00022).add(sq(z,.006).div(.00011)).negate()).mul(.2)));
      const ez=z.sub(.0035).toVar(),outer=ay.sub(.0315).div(k.mul(.0145)).toVar(),arc=outer.mul(outer).oneMinus().toVar();
      If(arc.greaterThan(0),()=>{
        const upper=k.mul(.0074).mul(lid).mul(sqrt(arc)).add(outer.mul(.0006)).toVar(),lower=k.mul(-.0048).mul(lid.mul(.65).add(.35)).mul(sqrt(arc)).toVar(),line=k.mul(.0021).mul(slim.mul(.35).add(1));
        If(ez.lessThan(upper).and(ez.greaterThan(lower)),()=>{
          to(white,.88);const gx=select(y.lessThan(0),y.add(.0315),y.sub(.0315)).sub(mood.y.mul(.0052)),gz=ez.sub(.0006).sub(mood.z.mul(.003)),r=vec2(gx,gz).length().div(k);
          to(iris,ease(.0068,.0056,r));to(dark,ease(.0034,.0026,r));c.mulAssign(ease(upper,upper.sub(k.mul(.0035)),ez).mul(.38).add(.62));
          to(vec3(1.5),step(vec2(gx.add(.0022),gz.sub(.0021)).length().div(k),.0014));gloss.assign(.8);
        }).ElseIf(ez.greaterThanEqual(upper),()=>{to(lash,ease(line,0,ez.sub(upper)).mul(.9));to(flush,step(ez,upper.add(.0062)).mul(step(upper.add(line),ez)).mul(.28));});
      });
      const by=ay.sub(.032).div(.0195).toVar();
      If(abs(by).lessThan(1),()=>{
        const mid=float(.0252).sub(by.mul(.0013)).add(by.mul(by).oneMinus().mul(.0046)).add(more.z.mul(.006)).sub(more.y.mul(.0031).mul(by.oneMinus())),thick=mix(.0034,.0024,slim).mul(float(1.15).sub(by.mul(.5).add(.5).mul(.55))).mul(sqrt(k));
        to(hair,ease(thick,thick.mul(.35),abs(z.sub(mid))).mul(.78));
      });
      const my=ay.div(.0245).toVar();
      If(my.lessThan(1.05),()=>{
        const curve=mood.w.mul(.0088).mul(my).mul(my).sub(more.y.mul(.004).mul(my).mul(my)),part=more.x.mul(.0125).mul(sqrt(max(my.mul(my).oneMinus(),0))).toVar(),mz=z.add(.0615).sub(curve).toVar(),taper=sqrt(max(float(1).sub(my.mul(my).div(1.1)),0));
        const upper=select(mz.greaterThan(0),mz.sub(part.mul(.35)),mz.negate().sub(part)),size=select(mz.greaterThan(0),float(.0062),float(.0086)).mul(taper);
        to(lip,step(upper,size).mul(ease(size,size.mul(.55),upper)).mul(.85));
        to(dark,step(part,.0018).mul(step(abs(mz),k.mul(.0013))).mul(step(my,1)).mul(.72));
        const inside=step(.0014,part).mul(step(mz,part.mul(.35))).mul(step(part.negate(),mz));
        to(gap,inside);to(white,inside.mul(step(part.mul(.35).sub(.0036),mz)).mul(step(my,.72)).mul(.85));to(tongue,inside.mul(step(mz,part.mul(-.55))).mul(.7));
      });
      c.mulAssign(float(1).sub(step(z,-.03).mul(step(-.066,z)).mul(step(abs(ay.sub(float(.034).sub(z.add(.045).mul(.35)))),.0022)).mul(step(.15,mood.w)).mul(mood.w).mul(.24)));
      c.mulAssign(float(1).sub(step(z,-.0335).mul(step(-.0405,z)).mul(step(ay,.0105)).mul(step(.0035,ay)).mul(.58)));
    });
    return vec4(c,gloss);
  })();
}

// ---- Meshes ----------------------------------------------------------------
function geometry(made,atlas,index,weight,faceId){
  const {part,list}=made,o=new THREE.InstancedBufferGeometry(),share=new Float32Array(part.n*4),spot=new Float32Array(part.n*4);
  for(let i=0;i<part.n;i++){share.set([index[i*4],index[i*4+1],weight[i*2],weight[i*2+1]],i*4);}
  for(const g of list){const own=g.mat===faceId?1:0;for(let i=g.v;i<g.v+g.rows*g.cols;i++)spot.set([part.L[i*3],part.L[i*3+1],part.L[i*3+2],own],i*4);}
  const I=Uint32Array.from(part.I);
  // Corners run the way that faces the normals.
  for(let t=0;t<I.length;t+=3){
    const [a,b,c]=[I[t]*3,I[t+1]*3,I[t+2]*3],{P,N}=part,u=[0,1,2].map(k=>P[b+k]-P[a+k]),w=[0,1,2].map(k=>P[c+k]-P[a+k]),n=[u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]];
    if(n[0]*(N[a]+N[b]+N[c])+n[1]*(N[a+1]+N[b+1]+N[c+1])+n[2]*(N[a+2]+N[b+2]+N[c+2])<0){const q=I[t+1];I[t+1]=I[t+2];I[t+2]=q;}
  }
  o.setAttribute('position',new THREE.BufferAttribute(part.P,3));o.setAttribute('normal',new THREE.BufferAttribute(part.N,3));o.setAttribute('uv',new THREE.BufferAttribute(atlas.uv,2));
  o.setAttribute('share',new THREE.BufferAttribute(share,4));o.setAttribute('spot',new THREE.BufferAttribute(spot,4));o.setIndex(new THREE.BufferAttribute(I,1));return o;
}
export class Crowd{
  constructor(scene,{room=64,sharp=1024}={}){
    this.scene=scene;this.sharp=sharp;this.groups=new Map();this.coming=new Map();this.patient=false;this.resize(room);
  }
  resize(room){
    this.room=room;this.data=new Float32Array(WIDE*room*4);
    const t=new THREE.DataTexture(this.data,WIDE,room,THREE.RGBAFormat,THREE.FloatType);t.needsUpdate=true;
    if(this.bones){this.bones.dispose();for(const g of this.groups.values()){this.scene.remove(g.mesh);g.mesh.geometry.dispose();}this.groups.clear();}this.bones=t;
  }
  material(look,map){
    const m=new THREE.MeshStandardNodeMaterial({side:THREE.DoubleSide}),rows=this.bones,row=attribute('row','float'),share=attribute('share','vec4'),spot=attribute('spot','vec4'),cell=(x,y=row)=>textureLoad(rows,ivec2(int(x),int(y)));
    m.positionNode=Fn(()=>{
      const at=k=>{const p=share.x.mul(3).add(k),q=share.y.mul(3).add(k);return cell(p).mul(share.z).add(cell(q).mul(share.w));},r0=at(0).toVar(),r1=at(1).toVar(),r2=at(2).toVar(),p=vec4(positionGeometry,1),n=attribute('normal','vec3');
      normalLocal.assign(normalize(vec3(dot(r0.xyz,n),dot(r1.xyz,n),dot(r2.xyz,n))));return vec3(dot(r0,p),dot(r1,p),dot(r2,p));
    })();
    const base=texture(map),mood=varying(cell(MOOD)),more=varying(cell(MOOD+1)),paint=look?select(spot.w.greaterThan(.5),face(look,spot.xyz,mood,more),vec4(base.rgb,base.a.mul(255/150))):vec4(base.rgb,base.a.mul(255/150)),c=paint.toVar();
    dress(m,{color:c.rgb,gloss:c.a});m.alphaHash=false;
    m.opacityNode=more.w;m.transparent=false;m.alphaTest=.02;
    // People in a flood stand in the water up to its level.
    soak(m);return m;
  }
  group(key,build){
    if(this.groups.has(key))return this.groups.get(key);
    const {geometry:g,look,map}=build(),rows=new THREE.InstancedBufferAttribute(new Float32Array(this.room),1);rows.setUsage(THREE.DynamicDrawUsage);g.setAttribute('row',rows);g.instanceCount=0;
    const mesh=new THREE.Mesh(g,this.material(look,map));mesh.frustumCulled=false;mesh.castShadow=mesh.receiveShadow=true;mesh.name=key;this.scene.add(mesh);
    const made={mesh,rows,count:0};this.groups.set(key,made);return made;
  }
  // Someone further away needs fewer corners. While `patient`, a newcomer is made in steps
  // by work() and shows up when done, so that nobody's arrival holds up a frame.
  person(kit,level){return this.wait('person|'+kit.key+'|'+level,()=>this.making(kit,level));}
  // A mesh that is made in steps, or null until it is there. An impatient call makes it at once.
  wait(key,maker){
    if(this.groups.has(key))return this.groups.get(key);
    if(!this.patient){this.coming.delete(key);return this.group(key,()=>whole(maker()));}
    if(!this.coming.has(key))this.coming.set(key,maker());return null;
  }
  *making(kit,level){
    const d=dummy(kit,level);yield;const atlas=yield* painting(d,paintsOf(kit),level<2?Math.min(512,this.sharp):this.sharp);yield;
    return {geometry:geometry(d,atlas,d.index,d.weight,kit.mat.face.id),look:kit.look,map:atlas.map};
  }
  // Works for up to `ms` milliseconds on those still to come. `done` gets each new mesh before
  // it shows. Says whether anyone is left.
  work(ms,done){
    const end=performance.now()+ms;
    while(this.coming.size&&performance.now()<end){const [key,maker]=this.coming.entries().next().value,r=oneStep(maker,end-performance.now());if(!r.done)continue;this.coming.delete(key);const g=this.group(key,()=>r.value);if(done){g.hidden=true;g.mesh.visible=false;done(g.mesh).then(()=>{g.hidden=false;});}}
    return this.coming.size>0;
  }
  held(kit,kind){return this.wait('held|'+kind,()=>this.shaping(kit,kind));}
  *shaping(kit,kind){
    const d=holding(kit,kind),n=d.part.n,index=new Uint8Array(n*4).fill(HELD),weight=new Float32Array(n*2);for(let i=0;i<n;i++)weight[i*2]=1;yield;
    const atlas=yield* painting(d,paintsOf(kit),256);this.rests??={};this.rests[kind]=d.rest;return {geometry:geometry(d,atlas,index,weight,-1),map:atlas.map};
  }
  chair(){return this.group('chair',()=>{
    reset();const part=bake(()=>chairMesh(2,0,0,0)),list=forms(part),index=new Uint8Array(part.n*4),weight=new Float32Array(part.n*2);
    list.forEach((g,j)=>{const b=j<11?0:j<17?1:2;for(let i=g.v;i<g.v+g.rows*g.cols;i++){index[i*4]=index[i*4+1]=b;weight[i*2]=1;}});
    const d={part,list},atlas=paintAtlas(d,paintsOf(null),256);return {geometry:geometry(d,atlas,index,weight,-1),map:atlas.map};});}
  add(group,row){group.rows.array[group.count++]=row;}
  // Poses everyone for one moment of the run. `detail` tells how many pixels a metre covers
  // at a place in the room.
  pose({people,chairs},detail=()=>1e3){
    const need=people.length+chairs.length+people.filter(p=>p.seat).length;if(need>this.room)this.resize(need*2);
    for(const g of this.groups.values())g.count=0;
    let row=0;const {data}=this,seats=[];
    for(const p of people){
      const kit=clothe(p.id,p.coat,p.outfit),mood=p.mood??73,pose=perform(p.id,p.t,{...p,mood}),face=expression(p.t,p.id,mood,pose.talk??(p.action==='present'||p.action==='talk'?(p.active||0)*.8:0)),k=pose.k??1,own=pose.mood||{};
      for(const key in face){const v=own[key];if(v!==undefined)face[key]=key==='lid'?face.lid*(1-k+k*v):blend(face[key],v,k*.8);}
      const at=[p.a/K,(p.z-FLOOR)/K,p.b/K],level=detail(at)<125?1:2,group=this.person(kit,level);if(!group||group.hidden)continue;
      const sk=skeleton(pose,kit.look,p.heading),d=dummy(kit,level),o=row*WIDE*4;
      carry(data,o,frames(sk,pose,kit.look),d.rest,at);
      const thing=p.prop||(p.carry?{kind:p.carry}:null);
      const g=thing&&this.held(kit,thing.kind);if(g&&!g.hidden){carry(data,o+HELD*12,[holder(thing.kind,sk,thing.kind==='mug'&&pose.tilt?[-.55*pose.tilt,0,1]:null)],this.rests[thing.kind],at);this.add(g,row);}
      data.set([face.lid,face.look[0],face.look[1],face.smile,face.open,face.frown,face.brow,p.alpha??1],o+MOOD*4);this.add(group,row++);
      if(p.seat)seats.push({a:p.a,b:p.b,z:p.z,heading:p.heading,swivel:pose.swivel||0,recline:pose.recline||0});
    }
    for(const c of [...seats,...chairs]){
      const frame=facing(c.heading+(c.swivel||0)),tilt=turn(frame,0,-(c.recline||0)),hinge=world([0,0,0],frame,[-.2,0,.44]),o=world(hinge,tilt,[.2,0,-.44]),of=(p,{f,s,u})=>[p,f,s,u],rest=[of([0,0,0],facing(.2)),of([0,0,0],facing(0)),of([0,0,0],facing(0))];
      const g=this.chair();carry(data,row*WIDE*4,[of([0,0,0],facing(c.heading+.2)),of([0,0,0],frame),of(o,tilt)],rest,[c.a/K,(c.z-FLOOR)/K,c.b/K]);data[row*WIDE*4+MOOD*4+7]=1;this.add(g,row++);
    }
    this.bones.needsUpdate=true;
    for(const g of this.groups.values()){g.mesh.geometry.instanceCount=g.count;g.mesh.visible=g.count>0;if(g.count)g.rows.needsUpdate=true;}
    return row;
  }
}
