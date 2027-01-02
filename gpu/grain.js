// Fine detail for the ground, water and leaves, worked out once and kept in one small picture
// that repeats without a seam. Each texel holds four patterns, so one look at the picture
// gives a shader all of them, and the graphics card blurs them by itself where they get too
// small to see. Working them out for every pixel took most of a frame.
//   r: soft noise, 32 cells across   g: how far the middle of the nearest of 32 x 32 cells is
//   b: broad noise with finer noise on it, from 8 cells   a: fine grain, 128 cells
import * as THREE from 'three/webgpu';
import { Fn,If,cross,dFdx,dFdy,dot,positionView,sign,texture,vec2,vec4 } from 'three/tsl';
import { chance } from '../web/architect.js';

const SIZE=512;
let picture=null;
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
  const t=new THREE.DataTexture(data,SIZE,SIZE);Object.assign(t,{wrapS:THREE.RepeatWrapping,wrapT:THREE.RepeatWrapping,generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter,magFilter:THREE.LinearFilter,anisotropy:2,needsUpdate:true});return t;
}
// The four patterns at a point, with `f` cells of the soft noise to a metre.
export const grain=(x,y,f=1,o=0)=>texture(picture??=bake(),vec2(x,y).mul(f/32).add(o));
// The same where the card can't tell how far away it looks, as at the corners of a mesh.
export const grainAt=(x,y,f=1,o=0)=>grain(x,y,f,o).level(0);
// The same pattern laid on a surface from three sides, each by its share of `way`. Level
// ground needs one look at the picture and not three, so sides that hardly count are skipped.
export const sided=(p,way,f,o=0)=>Fn(()=>{
  const lean=(a,b)=>vec2(a.mul(.83).add(b.mul(.56)),b.mul(.83).sub(a.mul(.56))).mul(f/32).add(o).toVar(),sides=[[way.x,lean(p.z,p.y)],[way.y,lean(p.x,p.z)],[way.z,lean(p.x,p.y)]].map(([k,at])=>[k,at,dFdx(at).toVar(),dFdy(at).toVar()]),out=vec4(0).toVar();
  for(const [k,at,x,y] of sides)If(k.greaterThan(0),()=>{out.addAssign(texture(picture??=bake(),at).grad(x,y).mul(k));});
  return out;
})().toVar();
// Tilts a surface by the slope of `height`, in metres, as seen from one pixel to the next.
export const relief=(normal,height)=>Fn(()=>{
  const n=normal.toVar(),h=height.toVar(),x=dFdx(positionView),y=dFdy(positionView),r=cross(y,n),s=cross(n,x),det=dot(x,r).toVar();
  return n.mul(det.abs()).sub(r.mul(dFdx(h)).add(s.mul(dFdy(h))).mul(sign(det))).normalize();
})();
