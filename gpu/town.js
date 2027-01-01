// The town, the shore and the sky outside the windows. The canvas player draws the town as
// a miniature that looks right from one spot. Here it is six times larger, seen from the
// same spot, so that it stays far away when the camera moves.
import * as THREE from 'three/webgpu';
import { Fn,If,abs,attribute,cameraPosition,clamp,dot,exp,float,floor,fract,fwidth,int,ivec2,max,min,mix,normalize,positionGeometry,positionWorld,pow,select,smoothstep,step,texture,textureLoad,uniform,varying,vec2,vec3,vec4 } from 'three/tsl';
import { S,W,chance as chanceOf,model,rgb,site } from '../web/architect.js';
import { foliage,paving } from '../web/blocks.js';
import { quarter } from '../web/outskirts.js';
import { inland,terrain,town } from '../web/harbor.js';
import { REACH,SPAN,skyPictures } from '../web/climate.js';
import { whole } from './slices.js';
import { K,FLOOR,chance,ease,noise,sky } from './surfaces.js';
import { billows } from './skylight.js';

export const EYE=[636,636,320];
export const SCALE=6;
const HALF=1400,YAW=Math.PI/4;
// Sees every direction that the camera may turn to, with the detail of the original view.
const wide={eye:EYE,yaw:YAW,right:[Math.cos(YAW),-Math.sin(YAW)],toward:[Math.sin(YAW),Math.cos(YAW)],away:(a,b)=>Math.hypot(EYE[0]-a,EYE[1]-b),
  x:(a,b)=>Math.abs(Math.atan2(EYE[0]-a,EYE[1]-b)-YAW)<1.5?0:1e9,
  floor:(x,far)=>{const g=Math.max(-1.6,Math.min(1.6,x/far*1.7));return [EYE[0]-far*Math.sin(YAW-g),EYE[1]-far*Math.cos(YAW-g)];}};

// ---- Fronts ----------------------------------------------------------------
// Eight by eight windows of every kind of front, painted once by web/architect.js.
const TILE=typeof matchMedia==='function'&&matchMedia('(pointer: coarse)').matches?128:192,CELLS=8,walls=['deco','stone','ribbon','curtain'];
const rise=m=>m.kind==='ribbon'?m.floor||6:m.kind==='curtain'?m.floor||6.6:7,bayOf=m=>m.kind==='deco'?m.bay||10.5:m.kind==='stone'?m.bay||6.4:m.kind==='ribbon'?6.8:m.bay||4.2;
const code=x=>Math.min(255,Math.max(0,x)**(1/2.2)*255+.5);
function fronts(mats){
  const n=mats.length+1,color=new Uint8Array(TILE*TILE*4*n),light=new Uint8Array(TILE*TILE*4*n);Object.assign(W,{eu:.35,ev:.3,su:.5,sv:.8,lit:true,nz:0,far:400});
  mats.concat(null).forEach((m,layer)=>{
    const own=m||mats.find(x=>x.kind==='stone')||mats[0],w=m?bayOf(m)*CELLS:9.5*CELLS,h=m?rise(m)*CELLS:12;
    for(let y=0;y<TILE;y++)for(let x=0;x<TILE;x++){
      Object.assign(S,{nu:0,nv:0,nn:1,sun:1,occ:1,glass:0,gloss:0,mirror:0,er:0,eg:0,eb:0,pane:0});
      // Counted from the ground up. The last layer holds the shops at street level.
      own.paint((x+.5)/TILE*w,(y+.5)/TILE*h,w,m?rise(m)*100+1.5:200,m?2:0,3,own,0,0,0);
      const q=(layer*TILE*TILE+y*TILE+x)*4,k=(.35+.65*S.occ)*(.6+.4*S.sun)*(1+.3*S.nv);
      color.set([code(S.r*k),code(S.g*k),code(S.b*k),Math.max(S.glass,S.gloss*.5)*255],q);light.set([code(S.er/2.4),code(S.eg/2.4),code(S.eb/2.4),255],q);
    }
  });
  return [color,light].map(data=>{const t=new THREE.DataArrayTexture(data,TILE,TILE,n);Object.assign(t,{format:THREE.RGBAFormat,colorSpace:THREE.SRGBColorSpace,wrapS:THREE.RepeatWrapping,wrapT:THREE.RepeatWrapping,generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter,magFilter:THREE.LinearFilter,anisotropy:4,needsUpdate:true});return t;});
}

// The studio's own tower stands right below the eye. Around it the town goes on, but no roof
// may rise into the view that the canvas player shows through the windows.
const mine=(a,b)=>a>420&&b>420,roofs=(a,b)=>{const x=-a-300,y=-b-240;return x>0||y>0?34+.62*Math.max(x,y,0):Math.min(150,Math.max(20,306-.3*Math.max(EYE[0]-a,EYE[1]-b)));};
const paved=(a,b)=>inland(a,b)>20&&terrain(a,b)>-.5&&terrain(a,b)<4&&Math.hypot(a,b)<2400;

// ---- The town --------------------------------------------------------------
export function harbor(c,season,light){
  const m=model(),leaf=foliage[season];
  town(m,wide,c,leaf,{near:240,reach:.69,free:mine,low:roofs});
  // The camera may look past the streets of the original view, so more quarters follow there.
  const pave=paving('#c2b9aa',{accent:'#a8775c'});
  for(let i=-24;i<=8;i++)for(let j=9;j<=22;j++){const a=i*98,b=j*98,far=wide.away(a,b)*.69;if(!wide.x(a,b)&&paved(a-40,b)&&paved(a+40,b)&&!mine(a,b)&&b-EYE[1]<1.4*(EYE[0]-a)+400){const seed=(i+40)*131+j*17;quarter(m,a,b,24+Math.floor(chanceOf(i,j)*56),seed,{far:Math.max(far,1100),pave});}}
  const job=site([m],HALF,{sun:light.dir,cell:8,fine:2048});let r;do r=job.next();while(!r.done);const lit=r.value,part=lit.parts[0];
  const mats=[...new Set(m.M)].filter(x=>walls.includes(x.kind)),layers=new Map(mats.map((x,i)=>[x,i])),maps=fronts(mats),n=part.n,color=new Float32Array(n*3),wall=new Float32Array(n*4).fill(-1),kind=new Float32Array(n),owner=new Array(n),faceOf=new Int32Array(n);
  for(let t=0;t<m.M.length;t++)for(let k=0;k<3;k++){const i=m.I[t*3+k];if(!owner[i]){owner[i]=m.M[t];faceOf[i]=m.F[t];}}
  for(let i=0;i<n;i++){
    const o=owner[i];if(!o)continue;const [L,H,base,seed]=m.faces[faceOf[i]],[a,b,z]=[m.P[i*3],m.P[i*3+1],m.P[i*3+2]],u=m.T[i*2],v=m.T[i*2+1];
    if(layers.has(o)&&Math.abs(m.N[i*3+2])<.5&&H>8){
      const bay=L/Math.max(1,Math.round(L/bayOf(o))),street=base<1.5?1:0;
      wall.set([u/bay/CELLS+(seed*3%8)/8,(v-street*12)/rise(o)/CELLS+(seed*5%8)/8,layers.get(o),street?v:99],i*4);color.set(o.wall,i*3);kind[i]=1;continue;
    }
    Object.assign(S,{r:0,g:0,b:0,nu:0,nv:0,nn:1,occ:1,glass:0,gloss:0,mirror:0,er:0,eg:0,eb:0});Object.assign(W,{far:Math.hypot(EYE[0]-a,EYE[1]-b),nz:m.N[i*3+2],lit:true});o.paint(u,v,L,H,base,seed,o,a,b,z);
    color.set([S.r*S.occ,S.g*S.occ,S.b*S.occ],i*3);kind[i]=o.kind==='water'?2:o.kind==='canopy'?3:o.kind==='street'?(paved(a,b)?4:6):o.kind==='glow'?5:0;
  }
  const g=new THREE.BufferGeometry(),P=new Float32Array(n*3),N=new Float32Array(n*3);for(let i=0;i<n;i++){P.set([m.P[i*3],m.P[i*3+2],m.P[i*3+1]],i*3);N.set([m.N[i*3],m.N[i*3+2],m.N[i*3+1]],i*3);}
  for(const [name,list,size] of [['position',P,3],['normal',N,3],['tint',color,3],['wall',wall,4],['kind',kind,1],['open',part.sky,1]])g.setAttribute(name,new THREE.BufferAttribute(list,size));g.setIndex(new THREE.BufferAttribute(Uint32Array.from(m.I),1));
  const mesh=new THREE.Mesh(g,surface(c,light,lit,maps));mesh.scale.setScalar(SCALE/K);mesh.position.set(...[EYE[0],EYE[2],EYE[1]].map((e,i)=>(e*(1-SCALE)-(i===1?FLOOR:0))/K));mesh.frustumCulled=false;mesh.name='town';
  mesh.userData.dispose=()=>{g.dispose();mesh.material.dispose();maps.forEach(t=>t.dispose());mesh.userData.shade.dispose();};mesh.userData.shade=mesh.material.userData.shade;return mesh;
}
const tone=list=>uniform(new THREE.Color(...list));
function surface(c,light,lit,[colors,lights]){
  const material=new THREE.MeshBasicNodeMaterial({side:THREE.DoubleSide,fog:false}),depth=lit.maps.at(-1),{size,k}=depth;
  const data=new Float32Array(depth.depth),shade=new THREE.DataTexture(data,size,size,THREE.RedFormat,THREE.FloatType);shade.needsUpdate=true;material.userData.shade=shade;
  const [sx,sy,sz]=light.dir,l1=Math.hypot(sy,sx),p1=[sy/l1,-sx/l1,0],p2=[-sz*p1[1],sz*p1[0],sx*p1[1]-sy*p1[0]];
  const a=positionGeometry.x,b=positionGeometry.z,z=positionGeometry.y,n=varying(attribute('normal','vec3')),wall=attribute('wall','vec4'),kind=attribute('kind','float'),open=attribute('open','float'),tint=attribute('tint','vec3');
  // Shade from the map that web/architect.js already made for this place. The point moves off
  // its own surface first, so that a wall never shades itself.
  const skin=2/k,A=a.add(n.x.mul(skin)),B=b.add(n.z.mul(skin)),Z=z.add(n.y.mul(skin));
  const sun=Fn(()=>{
    const u=A.mul(p1[0]).add(B.mul(p1[1])).mul(k).add(size/2-1),v=A.mul(p2[0]).add(B.mul(p2[1])).add(Z.sub(60).mul(p2[2])).mul(k).add(size/2-1),d=A.mul(sx).add(B.mul(sy)).add(Z.mul(sz)).add(3),i=floor(u).toVar(),j=floor(v).toVar(),f=vec2(u.sub(i),v.sub(j));
    const hit=(x,y)=>select(textureLoad(shade,ivec2(int(i).add(x),int(j).add(y))).r.lessThan(d),float(1),float(0)),sum=float(0).toVar();
    for(let y=0;y<3;y++)for(let x=0;x<3;x++)sum.addAssign(hit(x,y).mul(x===0?f.x.oneMinus():x===1?float(1):f.x).mul(y===0?f.y.oneMinus():y===1?float(1):f.y));
    return select(u.greaterThan(2).and(v.greaterThan(2)).and(u.lessThan(size-4)).and(v.lessThan(size-4)),sum.div(4),float(1));
  })();
  const own=c.light,night=sky.night,near=positionWorld.sub(cameraPosition),far=near.length().mul(K/SCALE).toVar(),view=near.normalize();
  const result=Fn(()=>{
    const color=vec3(tint).toVar(),shine=vec3(0).toVar(),gloss=float(0).toVar(),normal=normalize(n).toVar(),shop=wall.w.lessThan(12);
    const uv=select(shop,vec2(wall.x,wall.w.div(12)),wall.xy),layer=int(select(shop,float(colors.image.depth-1),wall.z).add(.5)),front=texture(colors,uv).depth(layer),glow=texture(lights,uv).depth(layer);
    const fine=noise(a.mul(.55).add(z.mul(.3)),b.mul(.55).sub(z.mul(.2))).toVar(),coarse=noise(a.mul(.06),b.mul(.06));
    If(kind.greaterThan(.5).and(kind.lessThan(1.5)),()=>{color.assign(front.rgb.mul(1.12).mul(select(shop,mix(vec3(1),tint.mul(1.6),.5),vec3(1))));gloss.assign(front.a);shine.assign(glow.rgb.mul(3.4));})
    .ElseIf(kind.lessThan(.5),()=>{color.mulAssign(fine.mul(.3).add(.85));})
    .ElseIf(kind.lessThan(2.5),()=>{const w=vec2(noise(a.mul(.16),b.mul(.5)),noise(a.mul(.13).add(9),b.mul(.42))).sub(.5).mul(clamp(float(1.1).sub(far.div(2600)),.06,1)).mul(.22);normal.assign(normalize(vec3(w.x,1,w.y)));gloss.assign(1.6);})
    .ElseIf(kind.lessThan(3.5),()=>{color.mulAssign(noise(a.mul(1.5).add(z),b.mul(1.5)).mul(.7).add(.6));})
    .ElseIf(kind.lessThan(4.5),()=>{
      // Lanes run between the blocks, 98 units apart. Lamps stand along them at night.
      const q=vec2(a,b).add(49).div(98),d=abs(fract(q).sub(.5)).mul(98).sub(49).abs().toVar(),road=min(d.x,d.y),on=step2(road,9.5),dash=step2(road,.45).mul(select(d.x.lessThan(d.y),fract(b.div(9)),fract(a.div(9))).lessThan(.6).select(1,0));
      color.mulAssign(fine.mul(.25).add(.85));color.assign(mix(color,vec3(.72,.62,.35),dash.mul(clamp(float(1.4).sub(far.div(900)),0,1)).mul(on).mul(.8)));
      const lamp=vec2(fract(a.div(33)),fract(b.div(33))).sub(.5).mul(33),pool=exp(dot(lamp,lamp).div(-60));shine.assign(color.mul(vec3(2.6,1.5,.7)).mul(pool).mul(on).mul(1.4));
    }).ElseIf(kind.lessThan(5.5),()=>{shine.assign(tint.mul(2.4));}).Else(()=>{
      // Slopes break into rock where they are steep, and woods and meadows share the rest.
      const f1=noise(a.mul(.0105).add(z.mul(.004)),b.mul(.0105)),f2=noise(a.mul(.031).add(z.mul(.01)),b.mul(.031)),f3=noise(a.mul(.093).add(z.mul(.04)),b.mul(.093)),f4=noise(a.mul(.27),b.mul(.27).add(z.mul(.1))),rough=f1.mul(.4).add(f2.mul(.3)).add(f3.mul(.2)).add(f4.mul(.1)).toVar(),steep=ease(.93,.74,normal.y.add(rough.sub(.5).mul(.6)));
      const land=mix(tone(rgb(c.grass)),tone(rgb(c.meadow)),ease(.42,.6,rough)).mul(f3.mul(.5).add(.72)),stone=tone(rgb(c.rock)).mul(f3.mul(.7).add(f4.mul(.5)).add(.45));
      color.assign(mix(mix(color,land,.72),stone,steep.mul(step(4,z))));
      const g=vec2(noise(a.mul(.05),b.mul(.05).add(z.mul(.03))),noise(a.mul(.05).add(31),b.mul(.05).add(z.mul(.03)))).add(vec2(f3,f4)).sub(1).mul(steep.mul(.75).add(.25));normal.assign(normalize(normal.add(vec3(g.x,0,g.y).mul(step(4,z)))));
    });
    const nl=max(dot(normal,vec3(sx,sz,sy)),0),up=normal.y.mul(.5).add(.5),day=color.mul(tone(own.sun).mul(nl.mul(sun)).add(tone(own.sky).mul(open.mul(up))).add(tone(own.bounce).mul(open.mul(.65).add(.35)).mul(up.oneMinus().add(.15)))).toVar();
    const dark=color.mul(tone(own.moon)).mul(open).mul(up.add(.6)).add(color.mul(tone(own.lamp)).mul(exp(z.max(0).div(-24)))).toVar();
    const r=view.sub(normal.mul(dot(view,normal).mul(2))).toVar(),facing=max(dot(view,normal).negate(),0),fres=pow(facing.oneMinus(),4).mul(.88).add(.12),above=clamp(r.y.sub(.2).mul(7).add(.5),0,1),dome=mix(tone(own.horizon),tone(own.zenith),clamp(r.y.mul(1.35),0,1)),
      // Windows mirror the sky only above the roofs across the street.
      air=select(gloss.greaterThan(1.2),dome,mix(vec3(.09,.08,.085),dome,above));
    const mirror=select(gloss.greaterThan(1.2),pow(facing.oneMinus(),2.6).mul(.94).add(.06),max(fres,.3).mul(gloss).mul(open.mul(.65).add(.35)));
    day.assign(select(gloss.greaterThan(1.2),day.mul(mirror.oneMinus()).add(air.mul(mirror)),day.add(air.mul(mirror))));dark.addAssign(vec3(.035,.05,.1).mul(mirror).mul(1.2));
    day.addAssign(tone(own.sun).mul(pow(max(dot(r,vec3(sx,sz,sy)),0),90)).mul(gloss).mul(sun).mul(1.6));
    const fog=light.fog,h=float(1).sub(exp(max(far.sub(fog.near),0).negate().div(fog.length).mul(exp(max(z,0).negate().div(fog.height)).mul(.7).add(.3)))),rise=clamp(view.y.mul(2.6).add(.12),0,1);
    return mix(mix(day,mix(tone(fog.day),tone(fog.high),rise),h),mix(dark.add(shine),tone(fog.night),h),night);
  })();
  material.colorNode=vec4(result,1);return material;
}
const step2=(x,edge)=>float(1).sub(smoothstep(edge,float(edge).add(max(fwidth(x),.001).mul(1.5)),x));

// ---- The sky ---------------------------------------------------------------
// Undoes the film curve of the canvas player, so that a picture can be lit once more.
export const unfilm=v=>{const y=Math.min(.985,Math.max(0,v))**2.1,a=2.51-2.43*y,b=.03-.59*y;return (-b+Math.sqrt(b*b+.56*a*y))/(2*a)/1.12;};
// `yaw` and `focal` are those of the canvas view whose sky this is. A `stormy` sky can cloud over.
export const heavens=(c,view)=>whole(rising(c,view));
// The same in steps.
export function* rising(c,{yaw=Math.PI/4,focal=1273,far=4000,stormy=false}={}){
  const material=new THREE.MeshBasicNodeMaterial({side:THREE.BackSide,depthWrite:false,fog:false}),job=skyPictures(c,focal),[rx,rz]=[Math.cos(yaw),-Math.sin(yaw)],[tx,tz]=[Math.sin(yaw),Math.cos(yaw)];const {clouds,w,h}=yield* job,way=positionWorld.sub(cameraPosition).normalize();
  const e=clamp(way.y.div(max(vec2(way.x,way.z).length(),.05)),0,8),low=exp(e.negate().mul(c.light.snow?5:6.4)),night=tone(c.night).mul(low.mul(1.5).add(low.oneMinus().mul(.42)));
  let day=mix(tone(c.top),tone(c.low),low),dark=night;
  if(clouds){
    const make=function*(data){const f=new Uint16Array(data.length);for(let i=0;i<data.length;i++){if(i%32768===0)yield;f[i]=THREE.DataUtils.toHalfFloat(i%4===3?data[i]/255:unfilm(data[i]/255));}const t=new THREE.DataTexture(f,w,h,THREE.RGBAFormat,THREE.HalfFloatType);Object.assign(t,{wrapS:THREE.MirroredRepeatWrapping,minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter,needsUpdate:true});return t;};
    const angle=way.x.mul(-rx).add(way.z.mul(-rz)).atan(way.x.mul(-tx).add(way.z.mul(-tz)).add(1e-5)),uv=vec2(angle.div(SPAN/focal).add(.5),e.div(REACH).oneMinus()),k=smoothstep(REACH,REACH*.8,e);
    const p=texture(yield* make(clouds[0]),uv).level(0),q=texture(yield* make(clouds[1]),uv).level(0);day=mix(day,p.rgb,p.a.mul(k));dark=mix(dark,q.rgb,q.a.mul(k));
  }
  // Stars come out at night, above the haze.
  const cell=way.mul(210),star=smoothstep(.9965,1,chance(cell.x.add(cell.y.mul(37)),cell.z.add(cell.y.mul(91)))).mul(ease(.05,.5,e)).mul(c.stars||.8);
  // Storm clouds close over sky, sun and stars, darkest overhead and paler at the horizon.
  if(stormy){const heavy=sky.cloud.mul(billows(way).mul(.9).add(.5)).mul(mix(float(1),float(1.3),low));day=mix(day,heavy,sky.gloom);dark=mix(dark.add(star.mul(.6)),night.mul(.55).add(heavy.mul(.03)),sky.gloom);}else dark=dark.add(star.mul(.6));
  material.colorNode=vec4(mix(day,dark,sky.night),1);
  const mesh=new THREE.Mesh(new THREE.SphereGeometry(1,48,24),material);mesh.scale.setScalar(far);mesh.frustumCulled=false;mesh.renderOrder=-10;mesh.name='sky';return mesh;
}
