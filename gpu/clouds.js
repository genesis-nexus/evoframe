// Big fair-weather clouds for an outdoor world: tall heaps that drift beyond its peaks. Each
// is a heap of soft puffs that face the eye, lit white on top and cool grey-blue underneath.
// They drift with the run's clock, so a replay shows them in the same places.
import * as THREE from 'three/webgpu';
import { mix,texture,uniform,vec3 } from 'three/tsl';
import { chance } from '../web/architect.js';

const PUFFS=90;
// Heaps for a world: spread across the view well beyond its farthest peaks, and above the
// highest. `cam` is the scene's own camera. Each is [a, b, height, size, flatness] in the
// scene's own units.
export function heapsFor({top},cam,count=5){
  return Array.from({length:count},(_,i)=>{const k=count>1?i/(count-1):.5,far=4300+chance(31,i)*900,[a,b]=cam.floor((k-.5)*2*far*.95+(chance(i,31)-.5)*600,far);return [a,b,top+480+chance(i,33)*260,320+chance(33,i)*90,.75+chance(i,35)*.15];});
}

// One soft puff, white on top and greyer below, with a ragged rim, as a picture every puff
// of every cloud shares.
function puff(size=256){
  const data=new Uint8Array(size*size*4),n=(x,y)=>{const s=Math.sin(x*12.9898+y*78.233)*43758.5453;return s-Math.floor(s);},smooth=(x,y)=>{const i=Math.floor(x),j=Math.floor(y),f=x-i,g=y-j,u=f*f*(3-2*f),v=g*g*(3-2*g);return n(i,j)*(1-u)*(1-v)+n(i+1,j)*u*(1-v)+n(i,j+1)*(1-u)*v+n(i+1,j+1)*u*v;};
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const dx=x/(size-1)*2-1,dy=y/(size-1)*2-1,r=Math.hypot(dx,dy),fray=smooth(x/18,y/18)*.55+smooth(x/8,y/8)*.3,rim=r/(.7+fray*.3),edge=rim>=1?0:rim<=.86?1:1-((rim-.86)/.14)**2*(3-2*(rim-.86)/.14);
    // Rows run from the bottom of the picture up, so a high y is the top of the puff.
    const lit=.5+.5*(y/(size-1))**.8+(smooth(x/24+3,y/24)-.5)*.2,k=(y*size+x)*4,c=Math.round(255*Math.min(1,lit));
    data[k]=c;data[k+1]=c;data[k+2]=Math.min(255,c+6);data[k+3]=Math.round(255*edge);
  }
  const map=new THREE.DataTexture(data,size,size,THREE.RGBAFormat);Object.assign(map,{magFilter:THREE.LinearFilter,minFilter:THREE.LinearMipmapLinearFilter,generateMipmaps:true,needsUpdate:true});return map;
}

export class Clouds{
  constructor(scene,{metres,unit,heaps}){
    // Puffs face the eye. Low puffs take a cool grey-blue shade and high ones stay white, so
    // each heap has a lit top and a shaded belly; the sky's light dims them toward night.
    const map=puff(),light=this.light=uniform(1),shades=[.45,.6,.74,.88,1].map(k=>{
      const m=new THREE.SpriteNodeMaterial({transparent:true,depthWrite:false,fog:false}),t=texture(map);
      m.colorNode=t.rgb.mul(mix(vec3(.62,.7,.86),vec3(1.04,1.02,.98),k*k)).mul(k*.34+.64).mul(light);m.opacityNode=t.a.mul(.92);return m;
    });
    this.metres=metres;this.group=new THREE.Group();this.heaps=[];
    heaps.forEach(([a,b,z,size,flat],h)=>{
      const g=new THREE.Group();
      for(let i=0;i<PUFFS;i++){
        // A broad base of wide puffs, then rising towers of smaller ones that bulge at the top,
        // and frayed puffs at the ends.
        const t=chance(i,h*7+1),side=(chance(h,i*3)-.5)*2,reach=Math.abs(side),tower=chance(i*11,h)<.68,
          r=size*(tower?.2+chance(i+9,h)*.24:.32+chance(i+9,h)*.22)*(1-reach*.45),y=tower?(1-reach)**1.3*size*(.25+t*1.05)*flat:r*.15,top=Math.min(1,y/(size*1.05*flat)+.15*chance(i,h+5));
        const p=new THREE.Sprite(shades[Math.min(4,Math.floor(top*5))]);p.position.set(side*size*2.3,y,(chance(i*5,h)-.5)*size*1.1);p.scale.set(r*2.5,r*(tower?2.3:1.7),1);p.renderOrder=-5;g.add(p);
      }
      g.scale.setScalar(1/unit);this.group.add(g);this.heaps.push({g,a,b,z,h});
    });
    scene.add(this.group);
  }
  pose(t,{night=0}){
    this.light.value=1-.62*Math.min(1,night*1.3);
    // They drift slowly across; a run's loop restarts the clock, under its fade.
    for(const {g,a,b,z,h} of this.heaps)g.position.copy(this.metres(a+t*(4+h%3),b,z));
    this.group.visible=night<.85;
  }
  hide(){this.group.visible=false;}
}
