// The room's surfaces, written once more for the graphics card. Each follows the paint
// function of the same name in web/furniture.js or web/architect.js, so that wood, cloth
// and metal keep their grain and color at every distance.
import * as THREE from 'three/webgpu';
import { Fn,If,Loop,abs,attribute,clamp,dot,exp,float,floor,fract,fwidth,int,max,min,mix,normalView,normalWorld,normalize,positionGeometry,positionViewDirection,positionWorld,pow,smoothstep,sqrt,texture,uniform,uniformArray,varying,vec2,vec3,vec4 } from 'three/tsl';
import { S,W,noise as value } from '../web/architect.js';

// Floor units in a metre, and the height of the floor above the harbor.
export const K=50*Math.SQRT1_2;
export const FLOOR=60;
export const metres=(a,b,z=FLOOR)=>new THREE.Vector3(a/K,(z-FLOOR)/K,b/K);

// ---- Noise -----------------------------------------------------------------
const grains=new Uint8Array(65536);for(let j=0;j<256;j++)for(let i=0;i<256;i++)grains[j*256+i]=value(i,j)*255+.5;
const tile=new THREE.DataTexture(grains,256,256,THREE.RedFormat,THREE.UnsignedByteType);
Object.assign(tile,{wrapS:THREE.RepeatWrapping,wrapT:THREE.RepeatWrapping,minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter,needsUpdate:true});
export const noise=(x,y)=>{const p=vec2(x,y).toVar(),i=floor(p),f=p.sub(i);return texture(tile,i.add(f.mul(f).mul(f.mul(-2).add(3))).add(.5).div(256)).level(0).r;};
export const chance=(x,y)=>texture(tile,vec2(floor(x),floor(y)).add(.5).div(256)).level(0).r;
export const ease=(a,b,x)=>{const k=clamp(float(x).sub(a).div(float(b).sub(a)),0,1);return k.mul(k).mul(k.mul(-2).add(3));};

// ---- Light -----------------------------------------------------------------
// `shade` is what the ceiling lamps cannot reach. The view sets it once its shadow map stands.
// `gloom` says how far storm clouds of the color `cloud` have closed over an open sky.
export const sky={shade:{node:null},night:uniform(0),power:uniform(1),blackout:uniform(0),tint:uniform(new THREE.Color(1,1,1)),gloom:uniform(0),cloud:uniform(new THREE.Color(.2,.24,.28))};
const LAMPS=14,lampAt=uniformArray(Array.from({length:LAMPS},()=>new THREE.Vector4())),lampColor=uniformArray(Array.from({length:LAMPS},()=>new THREE.Vector4()));
export function setLamps(list){list.slice(0,LAMPS).forEach(({at,rgb},i)=>{const p=metres(...at);lampAt.array[i].set(p.x,p.y,p.z,0);lampColor.array[i].set(...rgb,0);});}
// The ceiling lamps reach every corner without a shadow map of their own. Their light is
// worked out at the corners of each surface, which is fine enough for such soft pools.
export const lamplight=(at,normal)=>Fn(()=>{
  const sum=vec3(.07).toVar(),p=vec3(at).toVar(),n=vec3(normal).toVar();
  Loop({start:int(0),end:int(LAMPS),type:'int'},({i})=>{
    const way=lampAt.element(i).xyz.sub(p).mul(K).toVar(),d=dot(way,way).toVar(),f=dot(n,way).div(sqrt(d));
    sum.addAssign(lampColor.element(i).xyz.mul(max(f.add(.25),0).mul(.8*3900).div(d.add(900))));
  });
  return sum.mul(sky.power).mul(sky.tint);
})();

// ---- The room --------------------------------------------------------------
// One material draws every piece of furniture. `tint` is its color, `make` its kind, gloss,
// grain and a number of its own.
const KINDS={plain:0,metal:1,wood:2,cloth:3,glow:4,panel:5,stone2:6,pp:7,roof:0};
export const kindOf=m=>KINDS[m.kind]??0;
export const packed=m=>[kindOf(m),m.kind==='glow'?m.glow??2.4:m.kind==='metal'?m.gloss??.9:m.kind==='wood'?.25:m.kind==='stone2'?.8:m.kind==='pp'?.3:m.kind==='panel'?1:m.gloss||0,m.grain??.14,m.id??0];
const LIT=Math.PI;
export function dress(material,{color,gloss,metal=float(0),glow=vec3(0),bump}){
  material.colorNode=vec4(color,1);material.roughnessNode=clamp(float(.92).sub(sqrt(gloss).mul(.72)),.08,1);material.metalnessNode=metal;
  material.emissiveNode=glow;material.shadowSide=THREE.DoubleSide;const lamps=varying(lamplight(positionWorld,normalWorld)).mul(LIT);material.lightMapNode=sky.shade.node?lamps.mul(mix(.55,1.1,sky.shade.node)):lamps;if(sky.shade.node)material.aoNode=mix(.3,1,sky.shade.node);if(bump)material.normalNode=bump;
  return material;
}
const place=()=>{const p=positionGeometry.mul(K);return [p.x,p.z,p.y];};
export function furniture({two=false}={}){
  const material=new THREE.MeshStandardNodeMaterial({side:two?THREE.DoubleSide:THREE.FrontSide}),tint=attribute('tint','vec3'),make=attribute('make','vec4');
  const [a,b,z]=place(),u=attribute('uv','vec2').x,v=attribute('uv','vec2').y,kind=make.x,s=make.w;
  const tone=Fn(()=>{
    const c=vec3(tint).toVar();
    If(kind.lessThan(1.5),()=>{
      const k=kind.greaterThan(.5).select(float(.12),make.z);
      c.mulAssign(float(1).add(k.mul(noise(u.mul(.13).add(s),v.mul(.07)).sub(.5))).add(k.mul(.7).mul(noise(u.mul(.9).add(s.mul(3)),v.mul(.055)).sub(.5))).add(k.mul(.5).mul(noise(u.mul(2.3),v.mul(2.3).add(s)).sub(.5))));
    }).ElseIf(kind.lessThan(2.5),()=>{
      const n=noise(a.mul(.09).add(s),b.mul(1.1).add(z.mul(.7))),k=noise(a.mul(.5),b.mul(4.2).add(z.mul(3)));c.mulAssign(float(.68).add(n.mul(.3)).add(k.mul(.16)));
    }).ElseIf(kind.lessThan(3.5),()=>{
      const n=noise(a.mul(2.2),b.mul(2.2).add(z.mul(2.2))),f=noise(a.mul(.16),b.mul(.16).add(z.mul(.2)));c.mulAssign(float(.68).add(n.mul(.2)).add(f.mul(.2)));
    }).ElseIf(kind.lessThan(4.5),()=>{c.mulAssign(.7);}).ElseIf(kind.lessThan(5.5),()=>{c.assign(vec3(.012,.015,.02));})
    .ElseIf(kind.lessThan(6.5),()=>{const n=noise(a.mul(.12),b.mul(.5));c.assign(mix(c.mul(float(.8).add(n.mul(.2))),vec3(.45,.42,.4),ease(.03,.008,abs(n.sub(.5)))));});
    return c;
  })();
  const glow=kind.greaterThan(3.5).and(kind.lessThan(4.5)).select(tint.mul(make.y).mul(sky.power.mul(.5).add(.5)).mul(abs(dot(normalView,positionViewDirection)).mul(.75).add(.3)),vec3(0)),metal=kind.greaterThan(.5).and(kind.lessThan(1.5)).select(float(.82),float(0));
  return dress(material,{color:tone,gloss:kind.greaterThan(3.5).and(kind.lessThan(4.5)).select(float(0),make.y),metal,glow});
}
export function floorboards(){
  const material=new THREE.MeshStandardNodeMaterial(),[a,b]=place(),wide=9.5,i=floor(b.div(wide)),along=a.add(chance(i,3).mul(90)),j=floor(along.div(92)),x=along.sub(j.mul(92)),y=b.sub(i.mul(wide)),n=chance(i.mul(3).add(7),j.mul(5));
  const g=noise(a.mul(.06).add(n.mul(40)),b.mul(1.5).add(n.mul(9))),f=noise(a.mul(.3).add(n.mul(7)),b.mul(6.4)),fine=clamp(float(1).sub(fwidth(b).mul(1.2)),0,1);
  // Seams fade out before they become thinner than a pixel.
  const seam=max(float(1).sub(smoothstep(.2,float(.3).add(fwidth(b)),min(y,float(wide).sub(y).add(.3)))),float(1).sub(smoothstep(.2,float(.4).add(fwidth(a)),x))).mul(clamp(float(1.2).sub(fwidth(b).mul(.7)),.15,1));
  const tone=vec3(.52,.29,.14).add(vec3(.12,.075,.045).mul(n)).mul(float(.68).add(g.mul(.24)).add(f.sub(.5).mul(.12).mul(fine)).add(.06));
  return dress(material,{color:mix(tone,vec3(.13,.07,.035),seam),gloss:float(.52).add(g.mul(.2)).mul(seam.oneMinus())});
}
// Rugs and signs are painted once onto a picture by their own paint function.
export function painted(m,[a0,b0,a1,b1],fine=2.4){
  const w=Math.min(1536,Math.ceil((a1-a0)*fine)),h=Math.min(1536,Math.ceil((b1-b0)*fine)),data=new Uint8Array(w*h*4);W.far=200;W.nz=1;
  for(let j=0,q=0;j<h;j++)for(let i=0;i<w;i++,q+=4){
    const a=a0+(i+.5)/w*(a1-a0),b=b0+(j+.5)/h*(b1-b0);S.gloss=0;S.nu=S.nv=0;S.occ=1;m.paint(a,b,1,1,0,1,m,a,b,0);
    for(let k=0;k<3;k++)data[q+k]=Math.min(255,Math.max(0,[S.r,S.g,S.b][k])**(1/2.2)*255+.5);data[q+3]=S.gloss*255;
  }
  const t=new THREE.DataTexture(data,w,h);Object.assign(t,{colorSpace:THREE.SRGBColorSpace,generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter,magFilter:THREE.LinearFilter,anisotropy:8,needsUpdate:true});return t;
}
export function rug(map,[a0,b0,a1,b1]){
  const [a,b]=place(),pile=noise(a.mul(3.1),b.mul(3.1)).mul(.16).add(noise(a.mul(7),b.mul(7)).mul(.14)).add(.85);
  return dress(new THREE.MeshStandardNodeMaterial(),{color:texture(map,vec2(a.sub(a0).div(a1-a0),b.sub(b0).div(b1-b0))).rgb.mul(pile),gloss:float(0)});
}

// ---- From models to meshes -------------------------------------------------
// Splits a model of the canvas player by material and turns floor units into metres.
export function meshes(m,sort,{sky:open}={}){
  const buckets=new Map(),{P,N,T,I,M,F,faces}=m,ids=new Map();
  for(let t=0;t<M.length;t++){
    const mat=M[t],name=sort(mat);if(!name)continue;
    if(!buckets.has(name))buckets.set(name,{name,P:[],N:[],T:[],tint:[],make:[],extra:[],I:[],seen:new Map(),mats:new Set()});
    const g=buckets.get(name);g.mats.add(mat);if(!ids.has(mat))ids.set(mat,(ids.size*7)%97);
    const at=[0,1,2].map(k=>{
      const i=I[t*3+k];let own=g.seen.get(i);if(own&&own.mat===mat&&own.f===F[t])return own.at;
      const j=g.P.length/3;g.P.push(P[i*3]/K,(P[i*3+2]-FLOOR)/K,P[i*3+1]/K);g.N.push(N[i*3],N[i*3+2],N[i*3+1]);g.T.push(T[i*2],T[i*2+1]);g.tint.push(...mat.wall);const [kind,gloss,grain]=packed(mat);g.make.push(kind,gloss,grain,ids.get(mat));
      g.extra.push(i,F[t]);g.seen.set(i,{mat,f:F[t],at:j});return j;
    });
    // The corners run the way that faces the vertex normals.
    const [p,q,r]=at.map(i=>[g.P[i*3],g.P[i*3+1],g.P[i*3+2]]),u=[q[0]-p[0],q[1]-p[1],q[2]-p[2]],w=[r[0]-p[0],r[1]-p[1],r[2]-p[2]],n=[u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]];
    let side=0;for(const i of at)for(let k=0;k<3;k++)side+=n[k]*g.N[i*3+k];g.I.push(...(side<0?[at[0],at[2],at[1]]:at));
  }
  return [...buckets.values()];
}
export function solid(g){
  const o=new THREE.BufferGeometry(),set=(name,list,n)=>o.setAttribute(name,new THREE.BufferAttribute(Float32Array.from(list),n));
  set('position',g.P,3);set('normal',g.N,3);set('uv',g.T,2);set('tint',g.tint,3);set('make',g.make,4);o.setIndex(new THREE.BufferAttribute(Uint32Array.from(g.I),1));return o;
}
