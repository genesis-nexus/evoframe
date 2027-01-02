// The weather of a disaster on the graphics card: rain that slants in the wind, snow, a sea
// that rises, lightning and a shaking ground. The measures come from the canvas player's own
// disaster code (web/fury.js), taken down by the recorder, so both views agree.
import * as THREE from 'three/webgpu';
import { Fn,If,abs,attribute,bumpMap,cameraPosition,clamp,float,normalView,transformNormalToView,fract,mix,positionLocal,positionWorld,sin,smoothstep,uniform,uv,vec2,vec3,vec4 } from 'three/tsl';
import { noise } from './surfaces.js';

// How rough the sea is: 0 on a calm day.
export const swell=uniform(0);
// How strong a disaster is now, as web/fury.js counts it.
const level=(list,id)=>{const d=list.find(x=>x.id===id);return d?d.k*Math.min(1.5,.55+.45*d.force):0;};
// An ordinary storm of a scenario, which no disaster stands behind: rain, wind and a darker sky.
// It gathers and clears within its round.
export const squall=(v,snowy=v.world==='wild')=>{const k=Math.min(1,Math.min(v.phase,1-v.phase)*6);return {list:[],squall:k,snowy,wind:.45*k,shock:0,flash:0,shake:[0,0],funnel:null,bolt:null,fires:[],char:new Map(),lean:new Map()};};
export function measure(weather,planet='earth'){
  const list=weather?.list||[],at=id=>level(list,id),wet=['earth','future','oria'].includes(planet);
  const cyclone=at('hurricane'),twister=at('tornado'),flood=at('flood'),gale=at('wind'),snow=at('blizzard'),squall=weather?.squall||0;
  return {rain:wet?Math.min(1,Math.max(cyclone,flood*.62,twister*.42,weather?.snowy?0:squall*.85)):0,snow:Math.min(1,Math.max(snow,weather?.snowy?squall*.8:0)),wind:weather?.wind||0,storm:Math.min(1,Math.max(cyclone,twister,gale*.6,snow*.7,flood*.5,squall*.8)),flash:weather?.flash||0,shake:weather?.shake||[0,0]};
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
  // Bands of dust and cloud wind round the funnel, so it reads as a turning wall and not glass.
  const band=noise(uv().x.mul(22).sub(time.mul(2.4)).add(uv().y.mul(9)),uv().y.mul(30).sub(time.mul(1.1)));
  m.colorNode=vec4(tone.mul(swirl.mul(.7).add(.5)).mul(band.mul(.5).add(.75)),smoothstep(0,.06,uv().y).mul(smoothstep(1,.7,uv().y)).mul(swirl.mul(.3).add(band.mul(.25)).add(.55)).mul(rise));
  const mesh=new THREE.Mesh(g,m);mesh.frustumCulled=false;mesh.visible=false;mesh.renderOrder=9;
  // Where it touches the ground, a low churning cloud of dust and debris spreads out round it.
  const ring=[];for(let i=0;i<=16;i++){const h=i/16;ring.push(new THREE.Vector2(1.1+2.6*Math.sin(h*Math.PI*.5)+1.2*h,h));}
  const s=new THREE.MeshBasicNodeMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,fog:true}),y=positionLocal.y;
  s.positionNode=vec3(positionLocal.x.mul(thick).mul(y.mul(.6).add(1)),y.mul(46).mul(rise),positionLocal.z.mul(thick).mul(y.mul(.6).add(1)));
  const churn=noise(uv().x.mul(14).sub(time.mul(3)),uv().y.mul(6).sub(time.mul(1.5)));
  s.colorNode=vec4(tone.mul(churn.mul(.5).add(.8)),smoothstep(0,.15,uv().y).mul(smoothstep(1,.35,uv().y)).mul(churn.mul(.5).add(.35)).mul(rise));
  const skirt=new THREE.Mesh(new THREE.LatheGeometry(ring,48),s);skirt.frustumCulled=false;skirt.renderOrder=10;mesh.add(skirt);
  return {mesh,rise,thick,time,tone};
}
// The scar that a funnel leaves along the ground: a band of torn, darkened earth that follows
// the trail, ragged at its edges. Its corners are moved each frame to the trail so far.
const SCAR=33;
function scar(){
  const g=new THREE.BufferGeometry(),pos=new Float32Array(SCAR*6),up=new Float32Array(SCAR*6),uvs=new Float32Array(SCAR*4),index=[];
  for(let i=0;i<SCAR;i++){uvs.set([i/(SCAR-1),0,i/(SCAR-1),1],i*4);up.set([0,1,0,0,1,0],i*6);if(i<SCAR-1){const a=i*2;index.push(a,a+2,a+1,a+1,a+2,a+3);}}
  g.setIndex(index);g.setAttribute('position',new THREE.BufferAttribute(pos,3));g.setAttribute('normal',new THREE.BufferAttribute(up,3));g.setAttribute('uv',new THREE.BufferAttribute(uvs,2));
  const m=new THREE.MeshStandardNodeMaterial({side:THREE.DoubleSide,transparent:true,depthWrite:false,roughness:1,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-4}),p=positionWorld,tone=uniform(new THREE.Color(.16,.12,.09));
  const torn=noise(p.x.mul(.35),p.z.mul(.35)).mul(.55).add(noise(p.x.mul(1.9),p.z.mul(1.9)).mul(.3)),across=abs(uv().y.mul(2).sub(1));
  m.colorNode=vec4(tone.mul(torn.mul(.9).add(.55)),smoothstep(1,.5,across.add(torn.mul(.5)).sub(.15)).mul(smoothstep(0,.03,uv().x)).mul(smoothstep(1,.9,uv().x)).mul(.88));
  const mesh=new THREE.Mesh(g,m);mesh.frustumCulled=false;mesh.visible=false;mesh.receiveShadow=true;mesh.renderOrder=2;return {mesh,pos,tone};
}
// Debris: planks, broken wall, roof tiles and crates, each a small box with a color of its own.
// One set lies along the scar and round wrecked buildings; the other circles inside the funnel.
const hash=(i,j)=>{const x=Math.sin(i*12.9898+j*78.233)*43758.5453;return x-Math.floor(x);};
const STUFF=[[.42,.3,.2],[.55,.53,.5],[.55,.22,.15],[.22,.19,.17],[.78,.76,.72],[.36,.38,.4]];
function litter(count){
  const m=new THREE.MeshStandardNodeMaterial({roughness:.92}),mesh=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),m,count);
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);for(let i=0;i<count;i++)mesh.setColorAt(i,new THREE.Color(...STUFF[Math.floor(hash(i,3)*STUFF.length)]));
  mesh.count=0;mesh.frustumCulled=false;mesh.castShadow=true;mesh.receiveShadow=true;return mesh;
}
const along=(pts,k)=>{const q=Math.max(0,Math.min(1,k))*(pts.length-1),i=Math.min(pts.length-2,Math.floor(q)),f=q-i;return [0,1,2].map(d=>pts[i][d]+(pts[i+1][d]-pts[i][d])*f);};
// Bands laid on the ground along lines, each point with its own half-width: the cracks of a
// quake. Rebuilt whenever they grow; uv.y runs across a band, so its edges can be ragged.
function bands(color,opacity){
  const m=new THREE.MeshStandardNodeMaterial({side:THREE.DoubleSide,transparent:true,depthWrite:false,roughness:1,polygonOffset:true,polygonOffsetFactor:-6,polygonOffsetUnits:-6}),p=positionWorld,tone=uniform(new THREE.Color(...color));
  const rag=noise(p.x.mul(.8),p.z.mul(.8)).mul(.35),across=abs(uv().y.mul(2).sub(1));
  m.colorNode=vec4(tone.mul(noise(p.x.mul(2.2),p.z.mul(2.2)).mul(.4).add(.8)),smoothstep(1,.6,across.add(rag)).mul(opacity));
  const mesh=new THREE.Mesh(new THREE.BufferGeometry(),m);mesh.frustumCulled=false;mesh.visible=false;mesh.renderOrder=3;
  const set=(lines,M,wide,lift)=>{
    const pos=[],uvs=[],up=[],index=[];
    for(const {pts} of lines){const base=pos.length/3;pts.forEach(([a,q,z,r],i)=>{const [p0,r0]=pts[Math.max(0,i-1)],[p1,r1]=pts[Math.min(pts.length-1,i+1)],l=Math.hypot(p1-p0,r1-r0)||1,da=-(r1-r0)/l*r*wide,dq=(p1-p0)/l*r*wide;
      pos.push(...M(a-da,q-dq,z+lift).toArray(),...M(a+da,q+dq,z+lift).toArray());uvs.push(i/(pts.length-1),0,i/(pts.length-1),1);up.push(0,1,0,0,1,0);if(i<pts.length-1){const k=base+i*2;index.push(k,k+2,k+1,k+1,k+2,k+3);}});}
    const g=new THREE.BufferGeometry();g.setIndex(index);g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(up,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2));
    mesh.geometry.dispose();mesh.geometry=g;mesh.visible=index.length>0;
  };
  return {mesh,set,tone};
}
// A meteor's crater: a dark pit with a raised, scorched rim that glows while it is hot.
function crater(){
  const heat=uniform(0),m=new THREE.MeshStandardNodeMaterial({transparent:true,depthWrite:false,roughness:1,polygonOffset:true,polygonOffsetFactor:-5,polygonOffsetUnits:-5}),r=uv().sub(.5).length().mul(2),p=positionWorld,n=noise(p.x.mul(1.3),p.z.mul(1.3));
  m.colorNode=vec4(mix(vec3(.03,.025,.02),vec3(.2,.15,.11),smoothstep(.45,.85,r)).mul(n.mul(.5).add(.75)),smoothstep(1,.78,r.add(n.mul(.15))));
  m.emissiveNode=vec3(1,.42,.12).mul(heat).mul(smoothstep(.8,.1,r)).mul(n.mul(.8).add(.4)).mul(3);
  const mesh=new THREE.Mesh(new THREE.CircleGeometry(1,40).rotateX(-Math.PI/2),m);mesh.visible=false;mesh.renderOrder=3;return {mesh,heat};
}
// Flood water over everything below its level, as the canvas floods each pixel under it:
// brown and murky, ruffled and slowly flowing. The place's own materials take it (drown).
export const flood={level:uniform(-1e6),deep:uniform(new THREE.Color()),shallow:uniform(new THREE.Color()),time:uniform(0),sky:uniform(new THREE.Color())};
// How far below the water a point lies, in metres, and the moving ripples on top.
const depth=()=>flood.level.sub(positionWorld.y);
const ripples=()=>{const p=positionWorld,t=flood.time;return noise(p.x.mul(1.6).add(t.mul(.55)),p.z.mul(2.4).sub(t.mul(.35))).mul(.6).add(noise(p.x.mul(5.3).sub(t.mul(.9)),p.z.mul(4.1).add(t.mul(.7))).mul(.4));};
// All that moves on the water, worked out only where there is some. Every pixel of a place
// passes here, flood or not. x: ripples  y: broad sheets  z: long streaks  w: a second tilt
const moving=Fn(()=>{
  const out=vec4(0).toVar();
  If(depth().greaterThan(-.05),()=>{
    const p=positionWorld,t=flood.time;
    out.assign(vec4(ripples(),noise(p.x.mul(.08).add(t.mul(.04)),p.z.mul(.2)),noise(p.x.mul(.45).add(t.mul(.3)),p.z.mul(4.5).sub(t.mul(.5))),noise(p.x.mul(3.7).sub(t.mul(.6)),p.z.mul(3.1))));
  });
  return out;
});
const flowing=Fn(()=>{const out=float(0).toVar();If(depth().greaterThan(-.05),()=>{const p=positionWorld;out.assign(noise(p.x.mul(.05).add(flood.time.mul(.05)),p.z.mul(.12)));});return out;});
// The place's materials under flood water: murky water over what lies below, the sky and
// the light mirrored on it, glints on the ripples, and a dark wet line on walls above it.
export function soak(m){
  if(!m?.colorNode)return;const p=positionWorld,d=depth(),wet=smoothstep(-.04,.04,d),now=moving().toVar(),r=now.x;
  const look=cameraPosition.sub(p).normalize(),fresnel=float(1).sub(look.y.abs()).pow(2).mul(.7).add(.16),broad=now.y;
  // Long glints across the ripples, as the sky catches on moving water.
  const streak=now.z,glint=smoothstep(.6,.78,streak).mul(smoothstep(.35,.7,r)).mul(.7);
  m.colorNode=vec4(drown(m.colorNode.rgb,r),m.colorNode.a);
  m.roughnessNode=mix(m.roughnessNode??float(.9),r.mul(.15).add(.32),wet);
  // Under water every face turns to the sky, tilted a little by the ripples, so curbs and
  // walls below the surface disappear into one level sheet.
  const up=transformNormalToView(vec3(r.sub(.5).mul(.18),1,now.w.sub(.5).mul(.18)).normalize());
  m.normalNode=mix(m.normalNode??normalView,up,wet).normalize();
  // The sky mirrored in broad, slowly shifting sheets, brighter toward the horizon.
  const mirror=flood.sky.mul(fresnel.mul(broad.mul(.7).add(.55)).add(glint)).mul(wet);
  m.emissiveNode=m.emissiveNode?m.emissiveNode.add(mirror):mirror;
}
export function drown(color,r=ripples()){
  const {deep,shallow}=flood,d=depth(),wet=smoothstep(-.04,.04,d);
  const flow=flowing(),water=mix(shallow,deep,flow.mul(.5).add(.35)).mul(r.mul(.25).add(.8));
  // Shallow water lets a little of the ground show; anything deeper is hidden in the murk.
  const murk=smoothstep(0,.08,d).mul(.2).add(.8),foam=smoothstep(.12,0,d).mul(smoothstep(.5,.75,r)).mul(.6);
  // Walls, trunks and wheels are dark and wet just above the water.
  const line=smoothstep(.35,0,d.negate()).mul(float(1).sub(wet)).mul(.45);
  return mix(mix(color.mul(float(1).sub(line)),water,wet.mul(murk)),vec3(.7,.66,.58),foam.mul(wet));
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
// The cloud of a nuclear strike, far over the land: a stem, a rolling cap and a skirt of dust,
// drawn on one picture that faces the eye. It glows from inside at first and then cools.
function mushroom(){
  const time=uniform(0),grown=uniform(0),k=uniform(0),lit=uniform(1),m=new THREE.SpriteNodeMaterial({transparent:true,depthWrite:false,fog:false}),p=uv();
  const x=p.x.sub(.5).mul(2),y=p.y,high=grown.mul(.62).add(.12),n=noise(x.mul(5).add(time.mul(.06)),y.mul(8).sub(time.mul(.25))).mul(.56).add(noise(x.mul(13),y.mul(19).sub(time.mul(.45))).mul(.44));
  const wide=grown.mul(.5).add(.14),cap=float(1).sub(vec2(x.div(wide),y.sub(high).div(wide.mul(.36))).length()),under=float(1).sub(vec2(x.div(wide.mul(.62)),y.sub(high.sub(wide.mul(.2))).div(wide.mul(.2))).length());
  const thick=float(.1).add(smoothstep(.16,0,y).mul(.13)).add(smoothstep(high.sub(.2),high,y).mul(.07)),stem=float(1).sub(abs(x).div(thick)).mul(smoothstep(high.add(.02),high.sub(.05),y));
  const skirt=float(1).sub(vec2(x.div(grown.mul(.55).add(.1)),y.sub(.02).div(.075)).length());
  const body=cap.max(under).max(stem).max(skirt).add(n.sub(.5).mul(.72)),solid=smoothstep(.02,.42,body).mul(smoothstep(.99,.72,abs(x))).mul(smoothstep(0,.05,y)).mul(smoothstep(.995,.9,y));
  const heat=smoothstep(.95,.1,grown),glow=smoothstep(.3,1.15,body.mul(.6).add(n.mul(1.1))).mul(heat);
  const smoke=mix(vec3(.2,.155,.13),vec3(.62,.5,.42),smoothstep(-.4,.75,y.sub(high).mul(2.2).add(n.sub(.3)).add(x.mul(-.25)))).mul(lit);
  m.colorNode=vec4(mix(smoke,vec3(1.5,.42,.08),glow.clamp(0,1)),solid.mul(k));
  const s=new THREE.Sprite(m);s.center.set(.5,.03);s.visible=false;s.frustumCulled=false;s.renderOrder=6;return {sprite:s,time,grown,k,lit};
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
    this.scene=scene;this.metres=metres;this.twister=funnel();scene.add(this.twister.mesh);this.scar=scar();scene.add(this.scar.mesh);this.ground=litter(520);this.flying=litter(180);scene.add(this.ground,this.flying);this.piece=new THREE.Object3D();
    this.dust=bands([.3,.25,.2],.55);this.chasm=bands([.03,.025,.02],.95);scene.add(this.dust.mesh,this.chasm.mesh);this.craters=[];this.cracked='';this.flames=[];this.bolt=lightning();scene.add(this.bolt.mesh);this.cloud=mushroom();scene.add(this.cloud.sprite);
    this.rain=streaks(7000,{box:[150,70,150],fall:11,length:.9,color:[.78,.84,.9]});
    this.snow=streaks(9000,{box:[120,60,120],fall:1.4,length:.12,color:[1,1,1]});
    for(const f of [this.rain,this.snow])scene.add(f.lines);
  }
  // Moves the falling weather with the eye, dimmer by night, and returns what the light and lens should do.
  update(weather,camera,time,planet,day=1,water=null){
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
    this.damage(weather,time,day);this.marks(weather,time,day,camera,water);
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
    // A nuclear strike stands on the horizon, where the canvas puts it too.
    const c=weather?.blast,C=this.cloud;C.sprite.visible=!!c&&c.k>.01;
    if(C.sprite.visible){
      // It rises from the ground a third of the way down the picture, so that a camera which
      // looks down on a place still sees all of it.
      const ray=(x,y)=>new THREE.Vector3(x,y,.5).unproject(camera).sub(camera.position).normalize(),foot=ray(c.x,.34),head=ray(c.x,.97),far=v=>Math.hypot(v.x,v.z),D=foot.y<-.02?Math.min(1500,camera.position.y/-foot.y*far(foot)):1500;
      const top=camera.position.y+D/Math.max(.2,far(head))*head.y,tall=Math.max(60,top);
      C.sprite.position.copy(camera.position).add(new THREE.Vector3(foot.x,0,foot.z).multiplyScalar(D/far(foot))).setY(0);C.sprite.scale.set(tall*1.15,tall,1);
      const g=Math.min(1,c.age/1.25);C.grown.value=1-(1-g)**2.2;C.k.value=Math.min(1,c.k*1.4);C.time.value=time;C.lit.value=.22+.78*day;
    }
    // Fires burn on the trees the canvas burns, each with its smoke.
    const fires=[...(weather?.fires||[]),...(this.lit||[])];
    while(this.flames.length<fires.length){const pair=[flame(false),flame(true)];for(const x of pair)this.scene.add(x.sprite);this.flames.push(pair);}
    this.flames.forEach(([fl,sm],i)=>{
      const x=fires[i];fl.sprite.visible=sm.sprite.visible=!!x;if(!x)return;
      const at=this.metres(x.a,x.q,x.z),tall=this.metres(0,0,x.tall).y,heat=Math.max(.25,x.heat);
      fl.sprite.position.copy(at);fl.sprite.scale.set(tall*(.45+.35*heat),tall*(.8+.8*heat),1);fl.time.value=time+i*1.7;fl.k.value=Math.min(1,.4+heat);
      sm.sprite.position.copy(at).setY(at.y+tall*.8);sm.sprite.scale.set(tall*2.2,tall*4,1);sm.time.value=time+i;sm.k.value=Math.min(1,.3+heat)*(.55+.45*day);
    });
    return m;
  }
  // A quake's cracks, the meteors' craters and flood water.
  marks(weather,time,day,camera,water){
    const M=this.metres,cracks=weather?.cracks||[],key=cracks.map(c=>c.pts.length).join(',');
    if(key!==this.cracked){this.cracked=key;this.dust.set(cracks,M,3.6,.6);this.chasm.set(cracks,M,2.2,.9);}
    this.dust.tone.value.setRGB(.3,.25,.2).multiplyScalar(.4+.6*day);
    const stones=weather?.meteors||[];
    while(this.craters.length<stones.length){const c=crater(),f=flame(true),ball=flame(false);this.scene.add(c.mesh,f.sprite,ball.sprite);this.craters.push({c,f,ball});}
    this.craters.forEach(({c,f,ball},i)=>{
      const m=stones[i],hit=!!m&&m.after>=0;c.mesh.visible=hit;f.sprite.visible=hit;ball.sprite.visible=!!m&&m.after<0;if(!m)return;c.heat.value=hit?Math.max(0,1-m.after/6):0;
      const [a,q]=m.at,r=40*m.size,at=M(a,q,m.z+.7);
      if(hit){c.mesh.position.copy(at);c.mesh.scale.setScalar(M(r,0,0).x);
        // A column of smoke that rises and thins over half a minute, and fire in the pit while it is hot.
        const fade=Math.max(0,1-m.after/30);f.sprite.visible=fade>0;f.sprite.position.copy(M(a,q,m.z+r*3));f.sprite.scale.set(M(r*2.4,0,0).x,M(r*6.5,0,0).x,1);f.time.value=time+i;f.k.value=fade*(.55+.45*day);
        ball.sprite.visible=c.heat.value>.15;ball.sprite.position.copy(M(a,q,m.z+r*.5));ball.sprite.scale.set(M(r*1.3,0,0).x,M(r*1.8,0,0).x,1);ball.time.value=time+i;ball.k.value=c.heat.value;}
      else{const d=-m.after;ball.sprite.position.copy(M(a-d*420,q-d*120,m.z+d*900));ball.sprite.scale.set(M(r*1.4,0,0).x,M(r*2.6,0,0).x,1);ball.time.value=time+i;ball.k.value=1;}
    });
    // Flood water at its level (drown).
    flood.level.value=water?M(0,0,water.z).y:-1e6;flood.time.value=time;
    if(water){flood.deep.value.setRGB(...water.deep).multiplyScalar(.3+.38*day);flood.shallow.value.setRGB(...water.shallow).multiplyScalar(.28+.34*day);flood.sky.value.setRGB(.4,.45,.5).multiplyScalar(.05+.17*day);}
  }
  // What the funnel leaves behind it, and what it carries round inside it.
  damage(weather,time,day){
    const f=weather?.funnel,trail=weather?.scar,on=!!f&&trail?.length>1,M=this.metres,o=this.piece;
    this.scar.mesh.visible=on;this.ground.count=this.flying.count=0;
    let n=0;const put=(mesh,a,q,z,size,turn,tilt)=>{o.position.copy(M(a,q,z));o.rotation.set(tilt,turn,tilt*.6);o.scale.copy(M(...size));o.updateMatrix();mesh.setMatrixAt(n++,o.matrix);};
    if(on){
    // The scar, as wide as the funnel's foot, on the ground along the trail so far.
    const w=f.thick*1.7;trail.forEach(([a,q,z],i)=>{const [p,r]=trail[Math.max(0,i-1)],[s,t]=trail[Math.min(trail.length-1,i+1)],l=Math.hypot(s-p,t-r)||1,da=-(t-r)/l*w,dq=(s-p)/l*w;
      this.scar.pos.set([...M(a-da,q-dq,Math.max(z,-2)+1.6).toArray(),...M(a+da,q+dq,Math.max(z,-2)+1.6).toArray()],i*6);});
    this.scar.mesh.geometry.attributes.position.needsUpdate=true;this.scar.mesh.geometry.computeBoundingSphere();this.scar.tone.value.setRGB(.16,.12,.09).multiplyScalar(.4+.6*day);
    // Debris on the ground: strewn along the scar, and in heaps round each wrecked building.
    for(let i=0;i<300&&n<520;i++){const k=hash(i,1);if(k>f.go)continue;const [a,q,z]=along(trail,k/Math.max(f.go,1e-3)),side=(hash(i,2)-.5)*2*w*1.3;if(z<-2.5)continue;const [p,r]=along(trail,Math.min(1,k/f.go+.02));const l=Math.hypot(p-a,r-q)||1;
      put(this.ground,a-(r-q)/l*side,q+(p-a)/l*side,z+.5,[3+hash(i,4)*9,1.2+hash(i,5)*3,.6+hash(i,6)*1.6],hash(i,7)*6.3,(hash(i,8)-.5)*.8);}
    }
    // Round a wrecked building, a heap of its broken walls, highest against the walls, as tall
    // as the part of it that has sunk.
    for(const [j,[a,q,z,half,k,tall]] of [...(weather?.wrecks||[]),...(weather?.shaken||[])].entries()){if(k<.3)continue;const heap=Math.min(tall*.55,90)*k*.55;for(let i=0;i<30&&n<520;i++){const ang=hash(j,i)*6.3,d=half*(.55+hash(i,j)*.75),up=heap*(1-Math.max(0,(d/half-.55)/.75))*hash(j+7,i);put(this.ground,a+Math.cos(ang)*d,q+Math.sin(ang)*d,z+.6+up,[5+hash(i+9,j)*14,3+hash(j,i+9)*8,2+hash(i,j+5)*5],hash(i+3,j)*6.3,(hash(j+3,i)-.5)*1.1);}}
    // Earth and stone thrown out round each crater.
    for(const [j,m] of (weather?.meteors||[]).entries()){if(m.after<0)continue;const r=40*m.size;for(let i=0;i<22&&n<520;i++){const ang=hash(j+40,i)*6.3,d=r*(.75+hash(i,j+40)*.9);put(this.ground,m.at[0]+Math.cos(ang)*d,m.at[1]+Math.sin(ang)*d,m.z+1,[4+hash(i,j+41)*9,3+hash(j+41,i)*7,2+hash(i+4,j)*4],hash(i,j+42)*6.3,(hash(j+42,i)-.5)*1.2);}}
    this.ground.count=n;this.ground.instanceMatrix.needsUpdate=true;
    // Debris circling up inside the funnel, as the funnel's own wall bends and turns.
    n=0;const H=on?330*f.up:0;if(H>5){const base=M(f.a,f.q,f.z??0);for(let i=0;i<180;i++){const h=hash(i,11)**1.4*.6,spin=time*(3.4-h*2.2)+hash(i,12)*6.3,radius=f.thick*(.75+h*3+hash(i,13)*.6),bend=16*h*Math.sin(time*.9+h*2.6)+6*h*Math.sin(time*1.7+h*5)+42*h*h;
      o.position.copy(base).add(M(Math.cos(spin)*radius+bend,Math.sin(spin)*radius,h*H+2));o.rotation.set(time*2+i,time*3+i*2,i);o.scale.copy(M(2+hash(i,14)*5,1+hash(i,15)*2.5,.4+hash(i,16)));o.updateMatrix();this.flying.setMatrixAt(n++,o.matrix);}}
    this.flying.count=n;this.flying.instanceMatrix.needsUpdate=true;
  }
}
