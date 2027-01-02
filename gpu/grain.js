// Fine detail for the ground, water and leaves, worked out once and kept in one small picture
// that repeats without a seam. Each texel holds four patterns, so one look at the picture
// gives a shader all of them, and the graphics card blurs them by itself where they get too
// small to see. Working them out for every pixel took most of a frame.
//   r: soft noise, 32 cells across   g: how far the middle of the nearest of 32 x 32 cells is
//   b: broad noise with finer noise on it, from 8 cells   a: fine grain, 128 cells
import * as THREE from 'three/webgpu';
import { Fn,If,dFdx,dFdy,dot,texture,vec2,vec3,vec4 } from 'three/tsl';
import { chance } from '../web/architect.js';

const SIZE=512;
let picture=null,slopes=null;
function bake(){
  const turns=Array.from({length:16411},(_,i)=>{const a=chance(i,i*7+3)*Math.PI*2;return [Math.cos(a),Math.sin(a)];}),data=new Uint8Array(SIZE*SIZE*4),soft=(x,y,n,s)=>{
    // Slopes at the corners and not heights, or the squares would show on a lit face.
    const u=x*n,v=y*n,i=Math.floor(u),j=Math.floor(v),f=u-i,g=v-j,p=f*f*f*(f*(f*6-15)+10),q=g*g*g*(g*(g*6-15)+10),at=(a,b)=>{const t=turns[((b%n)*n+a%n+s*977)%turns.length];return t[0]*(u-a)+t[1]*(v-b);};
    return Math.min(1,Math.max(0,((at(i,j)*(1-p)+at(i+1,j)*p)*(1-q)+(at(i,j+1)*(1-p)+at(i+1,j+1)*p)*q)*.85+.5));
  },cells=(x,y,n)=>{
    const u=x*n,v=y*n,i=Math.floor(u),j=Math.floor(v);let d=9;
    for(let b=-1;b<2;b++)for(let a=-1;a<2;a++){const I=(i+a+n)%n,J=(j+b+n)%n,p=i+a+chance(I+311,J+57)-u,q=j+b+chance(J+91,I+233)-v;d=Math.min(d,p*p+q*q);}
    return Math.min(1,Math.sqrt(d));
  };
  for(let j=0;j<SIZE;j++)for(let i=0;i<SIZE;i++){
    const x=i/SIZE,y=j/SIZE,k=(j*SIZE+i)*4;
    data[k]=soft(x,y,32,1)*255;data[k+1]=cells(x,y,32)*255;data[k+2]=(soft(x,y,8,2)*.5+soft(x,y,16,3)*.27+soft(x,y,32,4)*.15+soft(x,y,64,5)*.08)*255;data[k+3]=soft(x,y,128,6)*255;
  }
  // How steep a rough face of stone is at each spot, along both sides of the picture, in
  // heights to a cell. Slopes read from a picture blur with distance as the patterns do; told
  // from one pixel to the next, they would show its blocks of four.
  const tilt=new Uint8Array(SIZE*SIZE*4),rise=(i,j)=>{const k=((j&SIZE-1)*SIZE+(i&SIZE-1))*4;return (data[k+1]*1.5+data[k]*.9+data[k+3]*.25)/255;},byte=x=>Math.round(Math.min(1,Math.max(0,x/8+.5))*255),step=SIZE/32;
  for(let j=0;j<SIZE;j++)for(let i=0;i<SIZE;i++){const k=(j*SIZE+i)*4;tilt[k]=byte((rise(i+1,j)-rise(i-1,j))*step/2);tilt[k+1]=byte((rise(i,j+1)-rise(i,j-1))*step/2);tilt[k+3]=255;}
  picture=tiled(data);slopes=tiled(tilt);
}
function tiled(data){const t=new THREE.DataTexture(data,SIZE,SIZE);Object.assign(t,{wrapS:THREE.RepeatWrapping,wrapT:THREE.RepeatWrapping,generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter,magFilter:THREE.LinearFilter,anisotropy:2,needsUpdate:true});return t;
}
// The four patterns at a point, with `f` cells of the soft noise to a metre.
const baked=()=>{if(!picture)bake();return {picture,slopes};};
export const grain=(x,y,f=1,o=0)=>texture(baked().picture,vec2(x,y).mul(f/32).add(o));
// The same where the card can't tell how far away it looks, as at the corners of a mesh.
export const grainAt=(x,y,f=1,o=0)=>grain(x,y,f,o).level(0);
// The same pattern laid on a surface from three sides, each by its share of `way`. Level
// ground needs one look at the picture and not three, so sides that hardly count are skipped.
const C=.83,D=.56,lean=(a,b,f,o)=>vec2(a.mul(C).add(b.mul(D)),b.mul(C).sub(a.mul(D))).mul(f/32).add(o).toVar();
const sides=(p,way,f,o,add)=>{for(const [k,at,back] of [[way.x,lean(p.z,p.y,f,o),(a,b)=>vec3(0,b,a)],[way.y,lean(p.x,p.z,f,o),(a,b)=>vec3(a,0,b)],[way.z,lean(p.x,p.y,f,o),(a,b)=>vec3(a,b,0)]]){const x=dFdx(at).toVar(),y=dFdy(at).toVar();If(k.greaterThan(0),()=>{add(k,t=>texture(t,at).grad(x,y),back);});}};
export const sided=(p,way,f,o=0)=>Fn(()=>{const out=vec4(0).toVar();sides(p,way,f,o,(k,look)=>{out.addAssign(look(baked().picture).mul(k));});return out;})().toVar();
// How a face of rough stone laid on in the same way rises, in metres to a metre along x, y and z.
export const rough=(p,way,f,o=0)=>Fn(()=>{const out=vec3(0).toVar();sides(p,way,f,o,(k,look,back)=>{const g=look(baked().slopes).xy.sub(.5).mul(8*f).mul(k).toVar();out.addAssign(back(g.x.mul(C).sub(g.y.mul(D)),g.x.mul(D).add(g.y.mul(C))));});return out;})().toVar();
// Tilts a normal, all in world space, by such a rise.
export const tilted=(normal,rise)=>normal.sub(rise.sub(normal.mul(dot(rise,normal)))).normalize();
