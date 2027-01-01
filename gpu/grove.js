// The trees that stand one by one in a place, drawn as one mesh instead of one or two for
// every tree. Each corner knows its tree, and a small picture has a row for each tree: where
// it stands, how it leans or has grown, and whether it is torn or burnt. So a tree still comes,
// goes, bends, falls and burns on its own, and the picture stays as it was, but the sun's
// shadows, the soft shade and the view itself each draw them all in one go.
import * as THREE from 'three/webgpu';
import { Fn,attribute,dot,float,int,ivec2,max,mix,normalLocal,normalView,normalize,positionGeometry,select,textureLoad,varying,vec3,vec4 } from 'three/tsl';
import { late } from './slices.js';

// Four points for each tree: three rows of its matrix, and its state.
const WIDE=4;
export const WHOLE=0;
export const TORN=1;
export const BURNT=2;
// Puts parts of many trees together, each corner marked with the row of its tree.
export function* together(list){
  let corners=0,ends=0;for(const {g} of list){corners+=g.P.length/3;ends+=g.I.length;}
  const all={P:new Float32Array(corners*3),N:new Float32Array(corners*3),U:new Float32Array(corners*2),C:new Float32Array(corners*3),E:new Float32Array(corners*3),R:new Float32Array(corners),I:corners>65535?new Uint32Array(ends):new Uint16Array(ends)};
  let at=0,end=0;for(const {g,row} of list){
    const n=g.P.length/3;for(const [k,w] of [['P',3],['N',3],['U',2],['C',3],['E',3]])all[k].set(g[k],at*w);all.R.fill(row,at,at+n);
    for(let i=0;i<g.I.length;i++)all.I[end+i]=g.I[i]+at;at+=n;end+=g.I.length;if(late())yield;
  }
  return all;
}
// Whether a part of an object can stand in the grove. A lawn under a park's tree can't.
export const rooted=g=>g.kind!=='atlas'&&!g.group;

export class Grove{
  // `trees` lists which of a place's objects stand here, in the order of their rows.
  constructor(trees){
    this.trees=trees;this.data=new Float32Array(WIDE*4*trees.length);
    this.rows=new THREE.DataTexture(this.data,WIDE,trees.length,THREE.RGBAFormat,THREE.FloatType);this.rows.needsUpdate=true;
  }
  // Makes a finished material stand its trees where the picture says. Torn trees are dulled by
  // `dust`, and burnt ones take the whole look of `soot`.
  root(m,{dust,soot}){
    const row=int(attribute('tree','float')),cell=x=>textureLoad(this.rows,ivec2(x,row)),state=varying(cell(3).x).setInterpolation('flat'),burnt=state.greaterThan(1.5),torn=state.greaterThan(.5);
    m.positionNode=Fn(()=>{
      const a=cell(0).toVar(),b=cell(1).toVar(),c=cell(2).toVar(),p=vec4(positionGeometry,1),n=attribute('normal','vec3');
      // A tree that has not grown to its full height keeps its slopes at right angles to its faces.
      const long=max(vec3(a.x.mul(a.x).add(b.x.mul(b.x)).add(c.x.mul(c.x)),a.y.mul(a.y).add(b.y.mul(b.y)).add(c.y.mul(c.y)),a.z.mul(a.z).add(b.z.mul(b.z)).add(c.z.mul(c.z))),vec3(1e-6)),k=n.div(long);
      normalLocal.assign(normalize(vec3(dot(a.xyz,k),dot(b.xyz,k),dot(c.xyz,k))));return vec3(dot(a,p),dot(b,p),dot(c,p));
    })();
    m.colorNode=select(burnt,soot.colorNode,m.colorNode.mul(select(torn,dust,vec4(1))));m.roughnessNode=select(burnt,float(1),m.roughnessNode);
    if(m.normalNode)m.normalNode=select(burnt,normalView,m.normalNode);if(m.emissiveNode)m.emissiveNode=mix(m.emissiveNode,vec3(0),select(burnt,float(1),float(0)));return m;
  }
  // Reads where the trees stand from `parts`, and `state(i)` of each. Sends the picture to the
  // graphics card only when a tree has changed.
  stand(parts,state){
    const {data}=this;let fresh=false;const put=(i,x)=>{x=Math.fround(x);if(data[i]!==x){data[i]=x;fresh=true;}};
    for(const [row,i] of this.trees.entries()){
      const part=parts[i],o=row*WIDE*4;if(part.matrixAutoUpdate)part.updateMatrix();const e=part.matrix.elements,on=part.visible?1:0;
      for(let r=0;r<3;r++)for(let c=0;c<4;c++)put(o+r*4+c,e[c*4+r]*on);put(o+12,state(i));
    }
    if(fresh)this.rows.needsUpdate=true;
  }
  dispose(){this.rows.dispose();}
}
