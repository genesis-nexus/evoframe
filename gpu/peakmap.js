// A detailed map of the mountains, made once when a place with peaks loads. The ground mesh
// can't afford a corner every few units out on the peaks, so this map keeps what the mesh
// misses: the slope of every few units of rock, with finer ridges added, and how far each
// spot stands above or sinks below its neighbors. The ground's shader reads it on high ground
// for sharp ridges, rock facets and snow that settles on ledges.
import * as THREE from 'three/webgpu';
import { ridge } from '../web/landscape.js';
import { late,whole } from './slices.js';

// Finds the high ground of a world within sight: the box, in the scene's own units, where the ground stands
// above `over`, and the top. Returns null for a world with no such ground.
export function highGround(height,{over=200}={}){
  let a0=1e9,a1=-1e9,b0=1e9,b1=-1e9,top=-1e9;
  for(let b=-4200;b<=1000;b+=50)for(let a=-4000;a<=4000;a+=50){const z=height(a,b);if(z>over){a0=Math.min(a0,a);a1=Math.max(a1,a);b0=Math.min(b0,b);b1=Math.max(b1,b);}top=Math.max(top,z);}
  return a1<a0?null:{a0:a0-150,a1:a1+150,b0:b0-150,b1:b1+150,top};
}
// The part of the scene the map covers, in the scene's own units, and its size in texels:
// about 4 units a texel, and no more than about 2 million texels (16 MB on the graphics card).
export const peakMap=(height,box)=>peakPicture(whole(mapping(height,box)));
// Its numbers alone, in steps.
export function* mapping(height,box=highGround(height)){
  if(!box)return null;const {a0,a1,b0,b1}=box,k=Math.min(1/4,Math.sqrt(2e6/((a1-a0)*(b1-b0)))),w=Math.round((a1-a0)*k),h=Math.round((b1-b0)*k);
  const H=new Float32Array(w*h),da=(a1-a0)/(w-1),db=(b1-b0)/(h-1);
  for(let j=0;j<h;j++){if(j%8===0){for(let q=0;q<16;q++)if(late()){yield;break;}}const b=b0+j*db;for(let i=0;i<w;i++){const a=a0+i*da,z=height(a,b);
    // Finer ridges than the mesh carries, only on high ground, growing with height.
    const k=Math.min(1,Math.max(0,(z-90)/220));H[j*w+i]=z+(k>0?k*(ridge(a/70+11,b/70+5,3)*20+ridge(a/26+3,b/26+9,2)*6):0);}}
  // A broad blur of the height, to tell ridges from hollows.
  const blur=(src,r)=>{const t=new Float32Array(w*h),o=new Float32Array(w*h);
    for(let j=0;j<h;j++){let s=0;for(let i=-r;i<=r;i++)s+=src[j*w+Math.min(w-1,Math.max(0,i))];for(let i=0;i<w;i++){t[j*w+i]=s/(2*r+1);s+=src[j*w+Math.min(w-1,i+r+1)]-src[j*w+Math.max(0,i-r)];}}
    for(let i=0;i<w;i++){let s=0;for(let j=-r;j<=r;j++)s+=t[Math.min(h-1,Math.max(0,j))*w+i];for(let j=0;j<h;j++){o[j*w+i]=s/(2*r+1);s+=t[Math.min(h-1,j+r+1)*w+i]-t[Math.max(0,j-r)*w+i];}}
    return o;};
  yield;const soft=blur(H,6),data=new Uint16Array(w*h*4),half=THREE.DataUtils.toHalfFloat;
  for(let j=0;j<h;j++){if(j%16===0)yield;for(let i=0;i<w;i++){
    const at=(x,y)=>H[Math.min(h-1,Math.max(0,y))*w+Math.min(w-1,Math.max(0,x))],gx=(at(i+1,j)-at(i-1,j))/(2*da),gy=(at(i,j+1)-at(i,j-1))/(2*db),l=Math.hypot(gx,gy,1),k=(j*w+i)*4;
    data[k]=half(-gx/l);data[k+1]=half(-gy/l);data[k+2]=half(Math.max(-1,Math.min(1,(H[j*w+i]-soft[j*w+i])/14)));data[k+3]=half(H[j*w+i]);
  }}
  return {data,w,h,a0,a1,b0,b1,top:box.top};
}
export function peakPicture(peaks){
  if(!peaks)return null;const {data,w,h,...rest}=peaks,map=new THREE.DataTexture(data,w,h,THREE.RGBAFormat,THREE.HalfFloatType);
  Object.assign(map,{minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter,wrapS:THREE.ClampToEdgeWrapping,wrapT:THREE.ClampToEdgeWrapping,generateMipmaps:false,needsUpdate:true});
  return {map,...rest};
}
