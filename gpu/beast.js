// Animals with one smooth skin. A body is a tube of rings that runs from the rump over the
// back and neck to the nose, and limbs are tubes that end inside it, so muscles swell and
// joints narrow as they do on a living animal. Every pose is made of the same corners in the
// same order, which is what a herd needs (herd.js).
// Lengths are floor units in the animal's own axes: x ahead, y left and z up.
import { rgb } from '../web/architect.js';
import { TAU } from '../web/art.js';

export const clampUnit=x=>Math.min(1,Math.max(0,x));
export const smooth=(a,b,x)=>{const k=clampUnit((x-a)/(b-a));return k*k*(3-2*k);};
export const blend=(a,b,k)=>a.map((x,i)=>x+(b[i]-x)*k);
export const tone=rgb;
const add=(a,b,k=1)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k],cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],unit=v=>{const l=Math.hypot(...v)||1;return v.map(x=>x/l);};
// A point between knots of a smooth curve that runs through all of them.
function along(list,u){
  const n=list.length-1,x=clampUnit(u)*n,i=Math.min(n-1,Math.floor(x)),t=x-i,a=list[Math.max(0,i-1)],b=list[i],c=list[i+1],d=list[Math.min(n,i+2)];
  return b.map((q,k)=>.5*(2*q+(c[k]-a[k])*t+(2*a[k]-5*q+4*c[k]-d[k])*t*t+(3*q-a[k]-3*c[k]+d[k])*t*t*t));
}
export class Skin{
  constructor(){this.P=[];this.N=[];this.U=[];this.C=[];this.I=[];this.F=[];}
  // A tube round a curve. Each knot is [x, y, z, half width, height above, height below].
  // `side` is which way is left along it, `color(u, up, side)` its color and gloss at a spot:
  // u runs along it from 0 to 1, and `up` from -1 on the belly to 1 on the back.
  tube(knots,rows,cols,color,side=[0,1,0]){
    const v=this.P.length/3,rings=[];
    for(let i=0;i<rows;i++){
      const u=i/(rows-1),q=along(knots,u),a=along(knots,Math.max(0,u-.01)),b=along(knots,Math.min(1,u+.01)),t=unit([b[0]-a[0],b[1]-a[1],b[2]-a[2]]),s=unit(add(side,t,-(side[0]*t[0]+side[1]*t[1]+side[2]*t[2]))),h=cross(t,s);
      const ring=[];for(let j=0;j<cols;j++){const w=j/cols*TAU,x=Math.sign(Math.cos(w))*Math.abs(Math.cos(w))**(Math.sin(w)<0?.8:1)*Math.max(.02,q[3]),y=Math.sin(w)*Math.max(.02,Math.sin(w)>0?q[4]:q[5]);ring.push(add(add(q,s,x),h,y));}rings.push(ring);
    }
    for(let i=0;i<rows;i++)for(let j=0;j<cols;j++){
      const p=rings[i][j],l=rings[i][(j+cols-1)%cols],r=rings[i][(j+1)%cols],a=rings[Math.max(0,i-1)][j],b=rings[Math.min(rows-1,i+1)][j],w=j/cols*TAU;
      const n=unit(cross([r[0]-l[0],r[1]-l[1],r[2]-l[2]],[b[0]-a[0],b[1]-a[1],b[2]-a[2]])),[c,gloss=0]=color(i/(rows-1),Math.sin(w),Math.cos(w));
      this.P.push(...p);this.N.push(...n);this.C.push(...c);this.U.push(gloss,0);this.F.push(i*1.3,j*(3/cols),v*.37);
    }
    for(let i=0;i<rows-1;i++)for(let j=0;j<cols;j++){const k=(j+1)%cols,a=v+i*cols+j,b=v+i*cols+k,c=a+cols,d=b+cols;this.I.push(a,b,d,a,d,c);}
    return this;
  }
  // As a part that a mesh can be made of (paint.js), in metres and height up.
  part(scale){
    const at=l=>{const o=new Float32Array(l.length);for(let i=0;i<l.length;i+=3)o.set([l[i],l[i+2],l[i+1]],i);return o;},P=at(this.P);for(let i=0;i<P.length;i++)P[i]/=scale;
    // Left and right change places with the axes, and so do the two sides of a triangle.
    const I=Uint32Array.from(this.I);for(let i=0;i<I.length;i+=3)[I[i+1],I[i+2]]=[I[i+2],I[i+1]];
    return {kind:'coat',two:false,P,N:at(this.N),U:Float32Array.from(this.U),C:Float32Array.from(this.C),E:new Float32Array(this.P.length),F:Float32Array.from(this.F),I};
  }
}
// Where a knee or hock stands between a joint at the top and a foot: to the front for a
// `bend` of 1 and to the back for -1.
export function knee(top,foot,up,low,bend){
  const dx=foot[0]-top[0],dz=foot[2]-top[2],far=Math.hypot(dx,dz)||1,d=Math.min(far,up+low-.02),k=(up*up-low*low+d*d)/(2*d),h=Math.sqrt(Math.max(0,up*up-k*k)),x=dx/far,z=dz/far;
  return [top[0]+x*k-z*h*bend,(top[1]+foot[1])/2,top[2]+z*k+x*h*bend];
}
