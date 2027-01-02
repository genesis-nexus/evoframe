// Turns the models of the canvas player into meshes for the graphics card, with the paint of
// their own surfaces. Walls, roofs, boats and fields are painted once onto one shared picture,
// texel by texel, by the same paint functions that the canvas player calls for each pixel, so
// windows, beams and furrows stay where they were. Grass, water and leaves keep their color at
// every corner instead, and the graphics card adds the fine grain.
import * as THREE from 'three/webgpu';
import { S,W,noise as value } from '../web/architect.js';
import { late,whole } from './slices.js';

// Surfaces that are painted at their corners. Everything else goes onto the picture.
const LEAVES=new Set(['needle','canopy','leaf']),OPEN=new Set(['ground','water']);
const ids=new WeakMap();let made=0;const idOf=m=>{if(!ids.has(m))ids.set(m,made++);return ids.get(m);};
const reset=()=>{S.r=S.g=S.b=0;S.nu=S.nv=0;S.nn=1;S.sun=1;S.occ=1;S.glass=0;S.gloss=0;S.mirror=0;S.er=S.eg=S.eb=0;S.pane=0;W.eu=W.ev=W.su=W.sv=0;W.lit=true;};
// The brightness curve of a screen, read from a table: a picture asks for it millions of times.
const CURVE=Uint8Array.from({length:32769},(_,i)=>Math.round(255*(i/32768)**(1/2.2))),srgb=x=>CURVE[x<=0?0:x>=1?32768:x*32768+.5|0];

export class Painter{
  // `unit` is floor units in a metre. `density` is texels per floor unit on the picture, and
  // `detail` in add() raises or lowers it for one model, as for one close to the eye, or for
  // each face when it is a function of the floor point. `corners` may also be a function of
  // the material.
  constructor({unit,density=3.2,size=4096,snow=null}){Object.assign(this,{unit,density,size,snow,parts:[],faces:[],keys:new Map()});}
  // Snow lies on what faces the sky, as the canvas bakes it (web/architect.js).
  settle(mat,nz,a,b){const snow=this.snow;if(!snow||nz<=.6||S.glass||mat.kind==='water'||mat.kind==='glow'||mat.bare)return;const e=Math.min(1,(nz-.6)*5)*(.7+.3*value(a*.2,b*.2));S.r+=(snow[0]-S.r)*e;S.g+=(snow[1]-S.g)*e;S.b+=(snow[2]-S.b)*e;}
  // Adds a model. `corners` paints every surface at its corners, as for ground and woods.
  // `sort` may name a group for each material, to give it its own mesh. It is also given the
  // triangle and the model, to split one material between groups.
  // `adding` and `finishing` do the same in steps (slices.js).
  add(m,more){return whole(this.adding(m,more));}
  *adding(m,{corners=false,sort=()=>'',name='',detail=1}={}){
    const {P,N,T,I,M,F,faces}=m,buckets=new Map();if(faces.length>=2**21)throw Error('Too many faces in one model');
    for(let t=0;t<M.length;t++){
      if(late())yield;
      const mat=M[t],group=sort(mat,t,m);if(group===null)continue;
      const kind=LEAVES.has(mat.kind)?'leaf':(typeof corners==='function'?corners(mat):corners)||OPEN.has(mat.kind)?'corner':'atlas',key=kind+'|'+group+'|'+(mat.two?2:1);
      if(!buckets.has(key))buckets.set(key,{kind,group,two:!!mat.two,name,P:[],N:[],C:[],E:[],U:[],I:[],seen:new Map()});
      const g=buckets.get(key),f=F[t],own=idOf(mat);let face=null,seen=g.seen.get(own);if(!seen)g.seen.set(own,seen=new Map());
      if(kind==='atlas'){const id=name+'|'+f;face=this.keys.get(id);if(!face){face={m,f,mat,info:faces[f],box:[1e9,1e9,-1e9,-1e9],tris:[],uses:[],detail:typeof detail==='function'?detail(P[I[t*3]*3],P[I[t*3]*3+1]):detail};this.keys.set(id,face);this.faces.push(face);}face.tris.push(t);}
      const at=[0,1,2].map(k=>{
        const i=I[t*3+k],tag=i*2097152+f,known=seen.get(tag);if(known!==undefined)return known;
        const j=g.P.length/3,u=T[i*2],v=T[i*2+1];g.P.push(P[i*3]/this.unit,P[i*3+2]/this.unit,P[i*3+1]/this.unit);g.N.push(N[i*3],N[i*3+2],N[i*3+1]);
        if(kind==='atlas'){face.box[0]=Math.min(face.box[0],u);face.box[1]=Math.min(face.box[1],v);face.box[2]=Math.max(face.box[2],u);face.box[3]=Math.max(face.box[3],v);face.uses.push([g,j,u,v]);g.U.push(0,0);g.C.push(1,1,1);g.E.push(0,0,0);}
        else{this.corner(mat,faces[f],u,v,P[i*3],P[i*3+1],P[i*3+2],N[i*3+2]);g.C.push(S.r,S.g,S.b);g.E.push(S.er,S.eg,S.eb);g.U.push(S.gloss,S.occ);}
        seen.set(tag,j);return j;
      });
      // Triangles run the way that faces their normals.
      const [p,q,r]=at.map(i=>[g.P[i*3],g.P[i*3+1],g.P[i*3+2]]),a=[q[0]-p[0],q[1]-p[1],q[2]-p[2]],b=[r[0]-p[0],r[1]-p[1],r[2]-p[2]],n=[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
      let side=0;for(const i of at)for(let k=0;k<3;k++)side+=n[k]*g.N[i*3+k];g.I.push(...(side<0?[at[0],at[2],at[1]]:at));
    }
    for(const g of buckets.values()){delete g.seen;this.parts.push(g);}
    return [...buckets.values()];
  }
  corner(mat,info,u,v,a,b,z,nz){reset();W.nz=nz;W.far=2400;mat.paint(u,v,info[0],info[1],info[2],info[3],mat,a,b,z);this.settle(mat,nz,a,b);}
  // Packs every face onto the picture, paints it and returns the picture's two layers: color
  // with gloss, and the light that the surface gives off at night.
  get empty(){return !this.faces.some(f=>f.box[2]>f.box[0]&&f.box[3]>f.box[1]);}
  finish(){return whole(this.finishing());}
  *finishing(){return picture(yield* this.painting());}
  *painting(){
    let k=this.density;const pad=2,list=this.faces.filter(f=>f.box[2]>f.box[0]&&f.box[3]>f.box[1]);
    const fit=(k,wide=this.size)=>{let x=0,y=0,row=0;for(const f of [...list].sort((p,q)=>(q.box[3]-q.box[1])*q.detail-(p.box[3]-p.box[1])*p.detail)){const w=Math.ceil((f.box[2]-f.box[0])*k*f.detail)+pad*2,h=Math.ceil((f.box[3]-f.box[1])*k*f.detail)+pad*2;if(w>wide)return false;if(x+w>wide){x=0;y+=row;row=0;}f.at=[x,y,w,h];x+=w;row=Math.max(row,h);}return y+row<=wide;};
    while(!fit(k)){k*=.85;if(late())yield;}
    // A small place gets a small picture: it paints, loads and blurs so much faster.
    let size=this.size;while(size>256&&fit(k,size/2))size/=2;fit(k,size);
    const color=new Uint8Array(size*size*4),light=new Uint8Array(size*size*4);
    for(const f of list){
      const [x0,y0,w,h]=f.at,[u0,v0]=f.box,place=this.affine(f),kk=k*f.detail;
      for(let j=0;j<h;j++){if(late())yield;for(let i=0;i<w;i++){
        const u=u0+(i-pad+.5)/kk,v=v0+(j-pad+.5)/kk,[a,b,z]=place(u,v),q=((y0+j)*size+x0+i)*4;
        reset();W.nz=f.nz;W.far=300;f.mat.paint(u,v,f.info[0],f.info[1],f.info[2],f.info[3],f.mat,a,b,z);this.settle(f.mat,f.nz,a,b);
        const o=S.occ*(S.glass?.6:1);color[q]=srgb(S.r*o);color[q+1]=srgb(S.g*o);color[q+2]=srgb(S.b*o);color[q+3]=Math.round(255*Math.min(1,S.gloss));
        light[q]=srgb(S.er*.5);light[q+1]=srgb(S.eg*.5);light[q+2]=srgb(S.eb*.5);light[q+3]=S.glass?255:0;
      }}
      for(const [g,j,u,v] of f.uses){g.U[j*2]=(x0+pad+(u-u0)*kk)/size;g.U[j*2+1]=(y0+pad+(v-v0)*kk)/size;}
    }
    this.density=k;return {size,color,light};
  }
  // Floor points for the surface coordinates of a face, from three of its corners.
  affine(f){
    const {m,tris}=f,{P,T,I,N}=m;let best=null,area=0;
    for(const t of tris.slice(0,40)){const v=[0,1,2].map(k=>I[t*3+k]),[a,b,c]=v,du1=T[b*2]-T[a*2],dv1=T[b*2+1]-T[a*2+1],du2=T[c*2]-T[a*2],dv2=T[c*2+1]-T[a*2+1],d=du1*dv2-du2*dv1;if(Math.abs(d)>area){area=Math.abs(d);best={v,d,du1,dv1,du2,dv2};}}
    if(!best){f.nz=1;return ()=>[0,0,0];}
    const {v:[a,b,c],d,du1,dv1,du2,dv2}=best,p=k=>[P[k*3],P[k*3+1],P[k*3+2]],A=p(a),B=p(b),C=p(c),eu=[0,1,2].map(i=>((B[i]-A[i])*dv2-(C[i]-A[i])*dv1)/d),ev=[0,1,2].map(i=>((C[i]-A[i])*du1-(B[i]-A[i])*du2)/d),u0=T[a*2],v0=T[a*2+1];
    const [A0,A1,A2]=A,[e0,e1,e2]=eu,[g0,g1,g2]=ev,at=[0,0,0];
    // One list serves every texel, so nothing is left behind for each of them.
    f.nz=N[a*3+2];return (u,v)=>{const p=u-u0,q=v-v0;at[0]=A0+e0*p+g0*q;at[1]=A1+e1*p+g1*q;at[2]=A2+e2*p+g2*q;return at;};
  }
}
// The two layers of a painted picture, for the graphics card.
export function picture({size,color,light}){
  const texture=data=>{const t=new THREE.DataTexture(data,size,size);Object.assign(t,{colorSpace:THREE.SRGBColorSpace,generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter,magFilter:THREE.LinearFilter,anisotropy:8,flipY:false,needsUpdate:true});return t;};
  return {color:texture(color),light:texture(light)};
}
// A painted part with its lists packed, small enough to hand from a worker to the page.
export const pack=({kind,group,two,name,P,N,U,C,E,I})=>({kind,group,two,name,P:Float32Array.from(P),N:Float32Array.from(N),U:Float32Array.from(U),C:Float32Array.from(C),E:Float32Array.from(E),I:P.length/3>65535?Uint32Array.from(I):Uint16Array.from(I)});
// A mesh's geometry. Pictured parts carry their place on the picture in `uv`; parts painted at
// their corners carry color, glow, gloss and shade there.
export function geometry(g){
  const o=new THREE.BufferGeometry(),set=(name,list,n)=>o.setAttribute(name,new THREE.BufferAttribute(ArrayBuffer.isView(list)?list:Float32Array.from(list),n));
  set('position',g.P,3);set('normal',g.N,3);set('uv',g.U,2);set('paint',g.C,3);set('glow',g.E,3);
  o.setIndex(new THREE.BufferAttribute(ArrayBuffer.isView(g.I)?g.I:g.P.length/3>65535?Uint32Array.from(g.I):Uint16Array.from(g.I),1));o.computeBoundingSphere();return o;
}
