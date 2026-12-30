// Big fair-weather clouds for the alpine valley: tall heaps that drift behind the peaks. Each is a heap of soft balls, lit white on
// top and cool grey-blue underneath. They drift with the run's clock, so a replay shows them
// in the same places.
import * as THREE from 'three/webgpu';
import { dot,mix,normalView,normalWorld,positionViewDirection,smoothstep,vec3,vec4 } from 'three/tsl';
import { chance } from '../web/architect.js';

const BALLS=110;
// [a, b, height, size, flatness] in the scene's own units: high and far, in the sky beyond
// the peaks.
const HEAPS=[[-2100,-4200,1500,330,.8],[-500,-4600,1700,380,.9],[1300,-4400,1560,340,.8],[2900,-4700,1650,400,.85],[-3700,-4300,1450,320,.8]];

export class Clouds{
  constructor(scene,{metres,unit}){
    const m=new THREE.MeshStandardNodeMaterial({roughness:1,transparent:true,depthWrite:false});
    // Each ball fades out toward its rim, so a heap reads as soft vapor and not as balls.
    m.opacityNode=smoothstep(.12,.8,dot(normalView,positionViewDirection).abs());
    const up=smoothstep(-.35,.75,normalWorld.y);m.colorNode=vec4(mix(vec3(.66,.72,.84),vec3(1,1,.98),up),1);m.emissiveNode=mix(vec3(.16,.19,.25),vec3(.3,.3,.3),up);
    this.metres=metres;this.group=new THREE.Group();this.heaps=[];
    const ball=new THREE.IcosahedronGeometry(1,3);
    HEAPS.forEach(([a,b,z,size,flat],h)=>{
      const mesh=new THREE.InstancedMesh(ball,m,BALLS),o=new THREE.Object3D();
      for(let i=0;i<BALLS;i++){
        // A flat base of wide balls, then rising towers of smaller ones that bulge at the top,
        // and frayed puffs at the ends.
        const t=chance(i,h*7+1),side=(chance(h,i*3)-.5)*2,reach=Math.abs(side),tower=chance(i*11,h)<.55,
          r=size*(tower?.18+chance(i+9,h)*.22:.3+chance(i+9,h)*.2)*(1-reach*.45),y=tower?(1-reach)**1.3*size*(.25+t*1.05)*flat:r*.15;
        o.position.set(side*size*2.3,y,(chance(i*5,h)-.5)*size*1.1);o.scale.set(r*(tower?1:1.5),r*(tower?.95:.5),r*(tower?1:1.2));o.updateMatrix();mesh.setMatrixAt(i,o.matrix);
      }
      mesh.instanceMatrix.needsUpdate=true;mesh.frustumCulled=false;mesh.castShadow=false;mesh.receiveShadow=false;
      const g=new THREE.Group();g.add(mesh);g.scale.setScalar(1/unit);this.group.add(g);this.heaps.push({g,a,b,z,h});
    });
    scene.add(this.group);
  }
  pose(t,{night=0}){
    this.group.visible=true;
    for(const {g,a,b,z,h} of this.heaps){const span=7000,x=((a+t*(4+h%3)+span*1.5)%span)-span/2;g.position.copy(this.metres(x,b,z));}
    this.group.visible=night<.85;
  }
  hide(){this.group.visible=false;}
}
