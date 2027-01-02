// A picture of the ground seen from above, painted once when a place loads. The ground mesh
// is fine near the eye and coarse beyond, and its open ground is painted only at its corners,
// so lane marks, kerbs, paving and lawns would blur away. This picture paints every texel
// of the ground around the place with the ground's own paint functions, as the canvas player
// does for each pixel, and the ground's shader reads it wherever it covers.
import * as THREE from 'three/webgpu';
import { abs,clamp,max,min,mix,normalWorld,positionWorld,sin,smoothstep,texture,vec2,vec3 } from 'three/tsl';
import { noise } from './surfaces.js';
import { S,W,noise as value } from '../web/architect.js';

const reset=()=>{S.r=S.g=S.b=0;S.nu=S.nv=0;S.nn=1;S.sun=1;S.occ=1;S.glass=0;S.gloss=0;S.mirror=0;S.er=S.eg=S.eb=0;S.pane=0;W.eu=W.ev=W.su=W.sv=0;W.lit=true;};
const srgb=x=>Math.round(255*Math.min(1,Math.max(0,x))**(1/2.2));
const SNOW=[.78,.84,.92];

// `list` holds models, each with `keep`, which picks the surfaces to paint by material. The area is [a0, b0, a1, b1] in floor units,
// and `size` the picture's longer side in texels. The picture starts clear, and `paint()`
// fills it a few rows of triangles at a time, so a frame never waits long for it.
export function groundMap(list,{area,size=1536,snow=false}){
  const [a0,b0,a1,b1]=area,k=size/Math.max(a1-a0,b1-b0),w=Math.ceil((a1-a0)*k),h=Math.ceil((b1-b0)*k);
  const color=new Uint8Array(w*h*4);
  const map=new THREE.DataTexture(color,w,h);Object.assign(map,{colorSpace:THREE.SRGBColorSpace,generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter,magFilter:THREE.LinearFilter,anisotropy:8,flipY:false,needsUpdate:true});
  return {map,area:[a0,b0,a0+w/k,b0+h/k],ready:false,paint:list&&fill(list,{a0,b0,k,w,h,color,snow,map})};
}
function* fill(list,{a0,b0,k,w,h,color,snow,map}){
  let done=0,since=performance.now();
  for(const {m,keep} of list){const {P,N,T,I,M,F,faces}=m;
  for(let t=0;t<M.length;t++){
    const mat=M[t];if(!keep(mat))continue;
    const v=[0,1,2].map(j=>I[t*3+j]),A=v.map(i=>(P[i*3]-a0)*k),B=v.map(i=>(P[i*3+1]-b0)*k);
    const x0=Math.max(0,Math.floor(Math.min(...A))),x1=Math.min(w-1,Math.ceil(Math.max(...A))),y0=Math.max(0,Math.floor(Math.min(...B))),y1=Math.min(h-1,Math.ceil(Math.max(...B)));
    if(x0>x1||y0>y1)continue;
    const det=(B[1]-B[2])*(A[0]-A[2])+(A[2]-A[1])*(B[0]-B[2]);if(Math.abs(det)<1e-9)continue;
    const info=faces[F[t]],at=(i,j)=>v.reduce((s,x,n)=>s+i[n]*j(x),0);
    for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
      const px=x+.5,py=y+.5,l0=((B[1]-B[2])*(px-A[2])+(A[2]-A[1])*(py-B[2]))/det,l1=((B[2]-B[0])*(px-A[2])+(A[0]-A[2])*(py-B[2]))/det,l2=1-l0-l1;
      if(l0<-1e-4||l1<-1e-4||l2<-1e-4)continue;
      const l=[l0,l1,l2],a=a0+px/k,b=b0+py/k,z=at(l,i=>P[i*3+2]),nz=at(l,i=>N[i*3+2]),u=at(l,i=>T[i*2]),vv=at(l,i=>T[i*2+1]);
      reset();W.nz=nz;W.far=300;mat.paint(u,vv,info[0],info[1],info[2],info[3],mat,a,b,z);
      // Snow lies on what faces the sky, as the canvas bakes it (web/architect.js).
      if(snow&&nz>.6&&!S.glass&&mat.kind!=='water'&&!mat.bare){const e=Math.min(1,(nz-.6)*5)*(.7+.3*value(a*.2,b*.2));S.r+=(SNOW[0]-S.r)*e;S.g+=(SNOW[1]-S.g)*e;S.b+=(SNOW[2]-S.b)*e;}
      const q=(y*w+x)*4,o=S.occ;color[q]=srgb(S.r*o);color[q+1]=srgb(S.g*o);color[q+2]=srgb(S.b*o);color[q+3]=255;
      if(++done%400===0&&performance.now()-since>7){yield;since=performance.now();}
    }
  }}
  // Where no ground was painted, as under water, the map stays clear and the mesh shows.
  map.needsUpdate=true;return true;
}
// The ground's color with the picture laid over it where the picture reaches, fading out
// over its last few texels so its edge never shows. `unit` is floor units in a metre.
// A `bare` one leaves grass as painted, for a shader that grows its own.
export function overlay(ground,base,unit,bare=false){
  if(!ground)return base;
  const [a0,b0,a1,b1]=ground.area,p=positionWorld,at=vec2(p.x.mul(unit).sub(a0).div(a1-a0),p.z.mul(unit).sub(b0).div(b1-b0));
  const inside=smoothstep(0,.025,min(min(at.x,at.x.oneMinus()),min(at.y,at.y.oneMinus()))),look=texture(ground.map,at);
  const laid=mix(base,look.rgb,look.a.mul(inside));return bare?laid:lawn(laid);
}
// Grass seen up close: tufts, mown stripes and broad patches of richer and paler green, which
// a picture a few metres to the texel cannot hold. Only what reads as grass changes, by its hue.
export function lawn(color){
  const p=positionWorld,green=smoothstep(.04,.14,color.g.sub(max(color.r,color.b.mul(1.2)))).mul(smoothstep(.05,.12,color.g));
  const tuft=noise(p.x.mul(3.1),p.z.mul(3.1)).mul(.6).add(noise(p.x.mul(11),p.z.mul(11)).mul(.4)),patch=noise(p.x.mul(.27).add(7),p.z.mul(.27)),broad=noise(p.x.mul(.06),p.z.mul(.06).add(3));
  const stripe=smoothstep(.2,.8,abs(sin(p.x.add(p.z.mul(.18)).mul(1.9)))).mul(smoothstep(.93,.97,normalWorld.y)).mul(.09);
  const shade=tuft.mul(.22).add(.86).add(stripe).sub(patch.mul(.12)),tint=mix(vec3(1.06,.98,.82),vec3(.86,1,1.05),broad);
  return mix(color,clamp(color.mul(tint).mul(shade),0,1),green);
}
