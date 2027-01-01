// Cloth, hair and skin are painted by the same functions as in the canvas player. Here
// they fill one picture for each look, which the graphics card then wraps around the body.
import * as THREE from 'three/webgpu';
import { late,whole } from './slices.js';

// Finds room for every form in a square picture. Painted forms get their true proportions.
function arrange(boxes,size){
  boxes.sort((p,q)=>q.h-p.h);let x=0,y=0,row=0;
  for(const b of boxes){if(x+b.w+2>size){x=0;y+=row+2;row=0;}if(y+b.h+2>size||b.w+2>size)return false;b.x=x+1;b.y=y+1;x+=b.w+2;row=Math.max(row,b.h);}
  return true;
}
export const paintAtlas=(made,paints,size)=>whole(painting(made,paints,size));
// The same in steps, so that a newcomer never holds up a frame.
export function* painting({part,list},paints,size){
  const at=(i,j)=>[0,1,2].map(k=>part.P[i*3+k]-part.P[j*3+k]),far=(i,j)=>Math.hypot(...at(i,j));
  const measured=list.map(g=>{
    let wide=0,long=0;for(let r=0;r<g.rows;r++){let l=0;for(let c=1;c<g.cols;c++)l+=far(g.v+r*g.cols+c,g.v+r*g.cols+c-1);wide=Math.max(wide,l);}
    for(let c=0;c<g.cols;c+=Math.max(1,g.cols>>2)){let l=0;for(let r=1;r<g.rows;r++)l+=far(g.v+r*g.cols+c,g.v+(r-1)*g.cols+c);long=Math.max(long,l);}
    return {g,wide,long,paint:paints.get(g.mat)};
  });
  const area=measured.reduce((n,m)=>n+(m.paint?.paint?m.wide*m.long:0),1e-6);let fine=Math.sqrt(size*size*.8/area),boxes;
  do{boxes=measured.map(m=>({...m,w:m.paint?.paint&&!m.paint.face?Math.min(size-4,Math.max(3,Math.ceil(m.wide*fine))):3,h:m.paint?.paint&&!m.paint.face?Math.max(3,Math.ceil(m.long*fine)):3}));fine*=.95;}while(!arrange(boxes,size));
  const data=new Uint8Array(size*size*4),uv=new Float32Array(part.n*2),tone=[0,0,0],{L}=part,put=(q,gloss)=>{for(let k=0;k<3;k++)data[q+k]=Math.min(255,Math.sqrt(Math.max(0,tone[k]))*255+.5);data[q+3]=Math.min(255,gloss*150);};
  const body=paints.get(list[0].mat)?.rgb||[.2,.2,.2];for(let i=0;i<3;i++)tone[i]=body[i];for(let q=0;q<data.length;q+=4)put(q,0);
  for(const b of boxes){
    const {g,paint:m}=b,{rows,cols,v}=g;if(!m)continue;
    for(let r=0;r<rows;r++)for(let c=0;c<cols;c++){const i=v+r*cols+c;uv[i*2]=(b.x+.5+c/(cols-1)*(b.w-1))/size;uv[i*2+1]=(b.y+.5+r/(rows-1)*(b.h-1))/size;}
    for(let y=-1;y<=b.h;y++){for(let n=0;n<16;n++)if(late()){yield;break;}for(let x=-1;x<=b.w;x++){
      const q=((b.y+y)*size+b.x+x)*4;tone[0]=m.rgb[0];tone[1]=m.rgb[1];tone[2]=m.rgb[2];let gloss=m.gloss;
      if(m.paint&&!m.face){
        const R=Math.min(rows-1.0001,Math.max(0,y/(b.h-1)*(rows-1))),C=Math.min(cols-1.0001,Math.max(0,x/(b.w-1)*(cols-1))),r=Math.floor(R),c=Math.floor(C),s=R-r,t=C-c,i=(v+r*cols+c)*3,j=i+cols*3,mix=k=>(L[i+k]*(1-t)+L[i+3+k]*t)*(1-s)+(L[j+k]*(1-t)+L[j+3+k]*t)*s;
        const more=m.paint(mix(0),mix(1),mix(2),tone,true);if(more!==undefined)gloss=more;
      }
      put(q,gloss);
    }}
  }
  const map=new THREE.DataTexture(data,size,size,THREE.RGBAFormat,THREE.UnsignedByteType);
  Object.assign(map,{colorSpace:THREE.SRGBColorSpace,generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter,magFilter:THREE.LinearFilter,anisotropy:4,needsUpdate:true});
  return {map,uv};
}
