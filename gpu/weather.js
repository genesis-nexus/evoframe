// The weather of a disaster on the graphics card: rain that slants in the wind, snow, a sea
// that rises, lightning and a shaking ground. The measures come from the canvas player's own
// disaster code (web/fury.js), taken down by the recorder, so both views agree.
import * as THREE from 'three/webgpu';
import { abs,attribute,clamp,float,fract,mix,positionLocal,sin,smoothstep,uniform,uv,vec2,vec3,vec4 } from 'three/tsl';
import { noise } from './surfaces.js';

// How rough the sea is: 0 on a calm day.
export const swell=uniform(0);
// How strong a disaster is now, as web/fury.js counts it.
const level=(list,id)=>{const d=list.find(x=>x.id===id);return d?d.k*Math.min(1.5,.55+.45*d.force):0;};
export function measure(weather,planet='earth'){
  const list=weather?.list||[],at=id=>level(list,id),wet=['earth','future','oria'].includes(planet);
  const cyclone=at('hurricane'),twister=at('tornado'),flood=at('flood'),gale=at('wind'),snow=at('blizzard');
  return {rain:wet?Math.min(1,Math.max(cyclone,flood*.62,twister*.42)):0,snow:Math.min(1,snow),wind:weather?.wind||0,storm:Math.min(1,Math.max(cyclone,twister,gale*.6,snow*.7,flood*.5)),flash:weather?.flash||0,shake:weather?.shake||[0,0]};
}
// Streaks that fall through a box in front of the eye, each at its own place and pace. The
// box moves with the eye, and the streaks wrap around inside it, so they never run out.
function streaks(count,{box,fall,length,color}){
  const seed=new Float32Array(count*6),tail=new Float32Array(count*2),r=(i=>()=>{i=(i*16807)%2147483647;return i/2147483647;})(7);
  for(let i=0;i<count;i++){const s=[r(),r(),r()];seed.set(s,i*6);seed.set(s,i*6+3);tail[i*2+1]=1;}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(count*6),3));g.setAttribute('seed',new THREE.BufferAttribute(seed,3));g.setAttribute('tail',new THREE.BufferAttribute(tail,1));
  const time=uniform(0),center=uniform(new THREE.Vector3()),drift=uniform(new THREE.Vector3()),amount=uniform(0),size=vec3(...box);
  const m=new THREE.LineBasicNodeMaterial({transparent:true,depthWrite:false,fog:false}),velocity=vec3(drift.x,float(-fall),drift.z);
  const p=fract(attribute('seed','vec3').add(velocity.mul(time).div(size))).sub(.5).mul(size).add(center);
  m.positionNode=p.sub(velocity.normalize().mul(attribute('tail','float').mul(length)));
  m.colorNode=vec4(vec3(...color),mix(float(.3),float(.04),attribute('tail','float')).mul(amount));
  const lines=new THREE.LineSegments(g,m);lines.frustumCulled=false;lines.renderOrder=10;lines.visible=false;
  return {lines,time,center,drift,amount};
}
// A tornado's funnel, as web/fury.js shapes it: narrow at the ground, wide in the cloud, bent
// by the wind and turning. Sizes are in floor units, as there.
function funnel(){
  const H=330,rise=uniform(0),thick=uniform(20),time=uniform(0),tone=uniform(new THREE.Color());
  const shape=[];for(let i=0;i<=40;i++){const h=i/40;shape.push(new THREE.Vector2(.6+h+4.6*h**3.1,h));}
  const g=new THREE.LatheGeometry(shape,48),m=new THREE.MeshBasicNodeMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,fog:true});
  const h=positionLocal.y,bend=sin(time.mul(.9).add(h.mul(2.6))).mul(16).mul(h).add(sin(time.mul(1.7).add(h.mul(5))).mul(6).mul(h)).add(h.mul(h).mul(42));
  m.positionNode=vec3(positionLocal.x.mul(thick).mul(sin(time.mul(5).add(h.mul(9))).mul(.08).add(1)).add(bend),h.mul(H).mul(rise),positionLocal.z.mul(thick));
  const swirl=noise(uv().x.mul(9).sub(time.mul(1.6)).add(uv().y.mul(4)),uv().y.mul(14).sub(time.mul(.7)));
  m.colorNode=vec4(tone.mul(swirl.mul(.5).add(.75)),smoothstep(0,.06,uv().y).mul(smoothstep(1,.7,uv().y)).mul(swirl.mul(.45).add(.5)).mul(rise));
  const mesh=new THREE.Mesh(g,m);mesh.frustumCulled=false;mesh.visible=false;mesh.renderOrder=9;
  return {mesh,rise,thick,time,tone};
}
// Flames on a burning tree and the smoke above them: pictures that always face the eye.
function flame(smoke){
  const time=uniform(0),k=uniform(1),m=new THREE.SpriteNodeMaterial({transparent:true,depthWrite:false,blending:smoke?THREE.NormalBlending:THREE.AdditiveBlending,fog:true}),p=uv();
  if(smoke){
    const puff=noise(p.x.mul(3).add(time.mul(.3)),p.y.mul(3).sub(time.mul(.8)));
    m.colorNode=vec4(vec3(.05,.045,.04),smoothstep(.5,.2,vec2(p.x.sub(.5),p.y.sub(.5).mul(.7)).length()).mul(smoothstep(.35,.75,puff)).mul(k).mul(.6));
  }else{
    const flick=noise(p.x.mul(6).add(time.mul(.7)),p.y.mul(5).sub(time.mul(3.4))),edge=abs(p.x.sub(.5)).mul(2),shape=float(1).sub(edge.mul(edge).mul(1.6)).sub(p.y.mul(p.y).mul(1.2)).add(flick.mul(.55)).sub(.3),body=smoothstep(0,.12,shape);
    m.colorNode=vec4(mix(vec3(.95,.2,.02),vec3(1,.62,.16),smoothstep(.1,.55,shape)).mul(body.mul(.75)),body.mul(k));
  }
  m.fog=!smoke;const s=new THREE.Sprite(m);s.center.set(.5,smoke?0:.05);s.visible=false;s.renderOrder=smoke?8:11;return {sprite:s,time,k};
}
// A bolt of lightning on the horizon: a jagged ribbon, too bright for the sky around it.
const jag=(seed,k)=>{const x=Math.sin(seed*127.1+k*311.7)*43758.5453;return x-Math.floor(x);};
function lightning(){
  const power=uniform(0),m=new THREE.MeshBasicNodeMaterial({transparent:true,depthWrite:false,fog:false,side:THREE.DoubleSide});
  m.colorNode=vec4(vec3(.8,.86,1).mul(power.mul(6)),power);
  const mesh=new THREE.Mesh(new THREE.BufferGeometry(),m);mesh.frustumCulled=false;mesh.visible=false;mesh.renderOrder=7;
  return {mesh,power,seed:null};
}
export class Weather{
  constructor(scene,metres){
    this.scene=scene;this.metres=metres;this.twister=funnel();scene.add(this.twister.mesh);this.flames=[];this.bolt=lightning();scene.add(this.bolt.mesh);
    this.rain=streaks(7000,{box:[150,70,150],fall:11,length:.9,color:[.78,.84,.9]});
    this.snow=streaks(9000,{box:[120,60,120],fall:1.4,length:.12,color:[1,1,1]});
    for(const f of [this.rain,this.snow])scene.add(f.lines);
  }
  // Moves the falling weather with the eye, dimmer by night, and returns what the light and lens should do.
  update(weather,camera,time,planet,day=1){
    const m=measure(weather,planet),ahead=new THREE.Vector3(0,0,-1).applyQuaternion(camera.quaternion).setY(0).normalize(),right=new THREE.Vector3(1,0,0).applyQuaternion(camera.quaternion).setY(0).normalize();
    for(const [f,k,push] of [[this.rain,m.rain,14],[this.snow,m.snow,6]]){
      f.lines.visible=k>.01;if(!f.lines.visible)continue;
      f.time.value=time;f.amount.value=Math.min(1,k*1.3)*(.4+.6*day);f.center.value.copy(camera.position).addScaledVector(ahead,55);f.center.value.y-=8;
      f.drift.value.copy(right).multiplyScalar(m.wind*push).addScaledVector(ahead,m.wind*push*.3);
    }
    swell.value=Math.min(1.5,m.wind*1.4+m.storm*.6);
    // The funnel stands where the canvas draws it, in floor units scaled to metres.
    const f=weather?.funnel,t=this.twister;t.mesh.visible=!!f;
    if(f){const u=this.metres(1,0,0).x;t.mesh.position.copy(this.metres(f.a,f.q,f.z??0));t.mesh.scale.setScalar(u);t.rise.value=f.up;t.thick.value=f.thick;t.time.value=time;t.tone.value.setRGB(...(f.wet?[.22,.25,.27]:[.3,.26,.2])).multiplyScalar(.35+.65*day);}
    // The bolt strikes where the canvas puts it, far across the land.
    const b=weather?.bolt,L=this.bolt;L.mesh.visible=!!b&&b.f>.02;
    if(L.mesh.visible){
      L.power.value=b.f;
      if(L.seed!==b.seed){
        L.seed=b.seed;const D=1700,half=Math.tan(camera.fov*Math.PI/360)*camera.aspect,turn=Math.atan(b.x*half),dir=ahead.clone().applyAxisAngle(new THREE.Vector3(0,1,0),-turn),side=new THREE.Vector3(-dir.z,0,dir.x),top=camera.position.clone().addScaledVector(dir,D).setY(650);
        const pts=[];let x=0;for(let i=0;i<=16;i++){x+=(jag(b.seed,i)-.5)*70;pts.push(top.clone().addScaledVector(side,x).setY(650-i*42));}
        const pos=[];for(let i=0;i<16;i++){const w=(1-i/20)*5,[p,q]=[pts[i],pts[i+1]],a=p.clone().addScaledVector(side,-w),c=p.clone().addScaledVector(side,w),d=q.clone().addScaledVector(side,-w),e=q.clone().addScaledVector(side,w);pos.push(...a.toArray(),...c.toArray(),...d.toArray(),...c.toArray(),...e.toArray(),...d.toArray());}
        L.mesh.geometry.dispose();L.mesh.geometry=new THREE.BufferGeometry();L.mesh.geometry.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
      }
    }
    // Fires burn on the trees the canvas burns, each with its smoke.
    const fires=weather?.fires||[];
    while(this.flames.length<fires.length){const pair=[flame(false),flame(true)];for(const x of pair)this.scene.add(x.sprite);this.flames.push(pair);}
    this.flames.forEach(([fl,sm],i)=>{
      const x=fires[i];fl.sprite.visible=sm.sprite.visible=!!x;if(!x)return;
      const at=this.metres(x.a,x.q,x.z),tall=this.metres(0,0,x.tall).y,heat=Math.max(.25,x.heat);
      fl.sprite.position.copy(at);fl.sprite.scale.set(tall*(.45+.35*heat),tall*(.8+.8*heat),1);fl.time.value=time+i*1.7;fl.k.value=Math.min(1,.4+heat);
      sm.sprite.position.copy(at).setY(at.y+tall*.8);sm.sprite.scale.set(tall*2.2,tall*4,1);sm.time.value=time+i;sm.k.value=Math.min(1,.3+heat)*(.55+.45*day);
    });
    return m;
  }
}
