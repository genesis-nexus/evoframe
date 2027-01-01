// Big fair-weather clouds for an outdoor world: tall heaps that drift beyond its peaks. Each
// is a heap of soft balls, lit white on top and cool grey-blue underneath. They drift with the run's clock, so a replay shows them
// in the same places.
import * as THREE from 'three/webgpu';
import { dot,mix,normalView,normalWorld,positionViewDirection,smoothstep,vec3,vec4 } from 'three/tsl';
import { chance } from '../web/architect.js';
import { sky } from './surfaces.js';

const BALLS=110;
// Heaps for a world: spread across the view well beyond its farthest peaks, and above the
// highest. `cam` is the scene's own camera. Each is [a, b, height, size, flatness] in the
// scene's own units.
export function heapsFor({top},cam,count=5){
  return Array.from({length:count},(_,i)=>{const k=count>1?i/(count-1):.5,far=4300+chance(31,i)*900,[a,b]=cam.floor((k-.5)*2*far*.95+(chance(i,31)-.5)*600,far);return [a,b,top+480+chance(i,33)*260,320+chance(33,i)*90,.75+chance(i,35)*.15];});
}

export class Clouds{
  constructor(scene,{metres,unit,heaps}){
    const m=new THREE.MeshStandardNodeMaterial({roughness:1,transparent:true,depthWrite:false});
    // Each ball fades out toward its rim, so a heap reads as soft vapor and not as balls. All of
    // them fade when a storm closes over the sky.
    m.opacityNode=smoothstep(.12,.8,dot(normalView,positionViewDirection).abs()).mul(sky.gloom.oneMinus());
    const up=smoothstep(-.35,.75,normalWorld.y);m.colorNode=vec4(mix(vec3(.66,.72,.84),vec3(1,1,.98),up),1);m.emissiveNode=mix(vec3(.16,.19,.25),vec3(.3,.3,.3),up);
    this.metres=metres;this.group=new THREE.Group();this.heaps=[];
    const ball=new THREE.IcosahedronGeometry(1,3);
    heaps.forEach(([a,b,z,size,flat],h)=>{
      const mesh=new THREE.InstancedMesh(ball,m,BALLS),o=new THREE.Object3D();
      for(let i=0;i<BALLS;i++){
        // A flat base of wide balls, then rising towers of smaller ones that bulge at the top,
        // and frayed puffs at the ends.
        const t=chance(i,h*7+1),side=(chance(h,i*3)-.5)*2,reach=Math.abs(side),tower=chance(i*11,h)<.68,
          r=size*(tower?.18+chance(i+9,h)*.22:.3+chance(i+9,h)*.2)*(1-reach*.45),y=tower?(1-reach)**1.3*size*(.25+t*1.05)*flat:r*.15;
        o.position.set(side*size*2.3,y,(chance(i*5,h)-.5)*size*1.1);o.scale.set(r*(tower?1:1.3),r*(tower?.95:.72),r*(tower?1:1.15));o.updateMatrix();mesh.setMatrixAt(i,o.matrix);
      }
      mesh.instanceMatrix.needsUpdate=true;mesh.frustumCulled=false;mesh.castShadow=false;mesh.receiveShadow=false;
      const g=new THREE.Group();g.add(mesh);g.scale.setScalar(1/unit);this.group.add(g);this.heaps.push({g,a,b,z,h});
    });
    scene.add(this.group);
  }
  pose(t,{night=0}){
    this.group.visible=true;
    // They drift slowly across; a run's loop restarts the clock, under its fade.
    for(const {g,a,b,z,h} of this.heaps)g.position.copy(this.metres(a+t*(4+h%3),b,z));
    this.group.visible=night<.85;
  }
  hide(){this.group.visible=false;}
}
