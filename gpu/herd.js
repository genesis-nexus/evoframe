// Animals of one kind, drawn as one instanced mesh. Every pose of a kind is made of the same
// corners in the same order, so a picture can hold them all, a row for each pose, and the
// graphics card puts each animal between two of them. A leg then moves evenly at any speed,
// and no new model or shader is made while a run plays.
import * as THREE from 'three/webgpu';
import { Fn,attribute,cos,distance,int,ivec2,mix,normalLocal,normalize,select,sin,smoothstep,step,textureLoad,vec3 } from 'three/tsl';
import { model } from '../web/architect.js';
import { Painter,geometry } from './paint.js';

// The corners of every pose, for each part of the animal. `poses` are functions that draw, or
// objects that hand over their parts (beast.js).
export function studied(poses,unit){
  const parts=poses.map(draw=>{if(draw.part)return draw.part(unit);const m=model();draw(m);return new Painter({unit}).add(m,{corners:true});}),[first]=parts;
  return first.map((g,k)=>{
    const n=g.P.length/3,data=new Float32Array(n*2*poses.length*4);
    parts.forEach((list,row)=>{const own=list[k];if(list.length!==first.length||own.P.length!==g.P.length)throw Error('The poses of an animal need the same corners');
      for(let i=0;i<n;i++){data.set([own.P[i*3],own.P[i*3+1],own.P[i*3+2],1],(row*n*2+i)*4);data.set([own.N[i*3],own.N[i*3+1],own.N[i*3+2],0],(row*n*2+n+i)*4);}});
    return {g,n,data};
  });
}
// How many numbers an animal brings: place and angle, size and pose, and the slope it stands on.
const OWN=10;
export class Herd{
  // `split` is how far in metres a corner may move between two poses. One that moves further has
  // turned round its limb, and jumps halfway instead of passing through it.
  constructor(scene,{poses,unit,material,room=32,split=.1}){
    this.room=room;this.count=0;this.meshes=studied(poses,unit).map(({g,n,data})=>{
      const o=new THREE.InstancedBufferGeometry(),plain=geometry(g);for(const [name,a] of Object.entries(plain.attributes))o.setAttribute(name,a);o.setIndex(plain.index);
      // WebGPU binds at most eight buffers to a mesh, so numbers that go together share one: the
      // row of a corner with its place in the coat, and all that an animal brings.
      o.setAttribute('corner',new THREE.BufferAttribute(Float32Array.from({length:n*4},(_,i)=>i%4?g.F?.[(i>>2)*3+i%4-1]??0:i>>2),4));
      const own=new THREE.InstancedInterleavedBuffer(new Float32Array(room*OWN),OWN);own.setUsage(THREE.DynamicDrawUsage);[['spot',4,0],['gait',4,4],['lean',2,8]].forEach(([name,size,at])=>o.setAttribute(name,new THREE.InterleavedBufferAttribute(own,size,at)));
      const rows=new THREE.DataTexture(data,n*2,poses.length,THREE.RGBAFormat,THREE.FloatType);rows.needsUpdate=true;
      const mesh=new THREE.Mesh(o,this.posed(material(g),rows,n,split));mesh.frustumCulled=false;mesh.castShadow=mesh.receiveShadow=true;o.instanceCount=0;mesh.visible=false;scene.add(mesh);return mesh;
    });
  }
  posed(m,rows,n,split){
    m.positionNode=Fn(()=>{
      const spot=attribute('spot','vec4'),gait=attribute('gait','vec4'),lean=attribute('lean','vec2'),i=int(attribute('corner','vec4').x),cell=(x,pose)=>textureLoad(rows,ivec2(x,int(pose))).xyz;
      const p=cell(i,gait.y).toVar(),q=cell(i,gait.z).toVar(),k=select(distance(p,q).greaterThan(split),step(.5,gait.w),gait.w),c=cos(spot.w),s=sin(spot.w),turn=v=>vec3(v.x.mul(c).sub(v.z.mul(s)),v.y,v.x.mul(s).add(v.z.mul(c)));
      normalLocal.assign(normalize(turn(mix(cell(i.add(n),gait.y),cell(i.add(n),gait.z),k))));// On a slope each hoof stands at its own height, and the body above leans half as far.
      const at=turn(mix(p,q,k).mul(gait.x)).toVar(),rise=at.x.mul(lean.x).add(at.z.mul(lean.y));at.y.addAssign(rise.mul(mix(1,.55,smoothstep(.15,1.1,at.y.div(gait.x)))));return at.add(spot.xyz);
    })();
    return m;
  }
  start(){this.count=0;}
  // An animal at a point of the scene, between pose `a` and pose `b`. `slope` is how the
  // ground there rises along x and z.
  add({x,y,z},angle,size,a,b=a,k=0,slope=[0,0]){
    if(this.count>=this.room)return;const i=this.count++*OWN;
    for(const {geometry:{attributes:{spot}}} of this.meshes)spot.data.array.set([x,y,z,angle,size,a,b,k,...slope],i);
  }
  finish(){for(const m of this.meshes){const g=m.geometry;g.instanceCount=this.count;m.visible=this.count>0;if(this.count)g.attributes.spot.data.needsUpdate=true;}}
}
