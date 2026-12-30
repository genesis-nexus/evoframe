// A place outdoors on the graphics card, starting with the island. The canvas player's own
// scene code stages each moment: where the ground lies, which houses stand, how much wheat
// grows, where boats ride and where everyone walks. This view draws that moment with real
// light and shadow, water that mirrors the shore, and a camera at the canvas player's eye.
import * as THREE from 'three/webgpu';
import { Fn,abs,attribute,cameraPosition,clamp,dot,float,fog,length,max,mix,mrt,normalView,normalWorld,output,pass,positionViewDirection,positionWorld,pow,rangeFogFactor,screenUV,smoothstep,bumpMap,texture,transformNormalToView,uniform,uv,vec2,vec3,vec4 } from 'three/tsl';
import { bloom } from 'three/addons/tsl/display/BloomNode.js';
import { model } from '../web/architect.js';
import { stageAt } from './staging.js';
import { Crowd } from './people.js';
import { Painter,geometry } from './paint.js';
import { K,FLOOR,noise,setLamps,sky } from './surfaces.js';
import { heavens } from './town.js';
import { cast } from '../web/cast.js';
import { GAIT,deer } from 'staged:wilds.js';
import { Weather,soak,swell } from './weather.js';

// Outdoors an adult stands 10.4 floor units tall, so that many floor units make a metre.
export const UNIT=10.4/1.75;
const FLAT=new Set(['street','paving','grass']);
const metres=(a,b,z=0)=>new THREE.Vector3(a/UNIT,z/UNIT,b/UNIT);
const grade=c=>{const l=dot(c,vec3(.25,.65,.1)),k=mix(vec3(l),c,1.12);return clamp(mix(k,k.mul(k).mul(k.mul(-2).add(3)),.18),0,1);};
const film=c=>{const x=c.mul(1.08);return clamp(x.mul(x.mul(2.51).add(.03)).div(x.mul(x.mul(2.43).add(.59)).add(.14)),0,1);};

// ---- Materials ---------------------------------------------------------------
const clock=uniform(0),haze=uniform(new THREE.Color()),glowing=uniform(0);
// Walls, roofs, boats and fields: the picture painted by their own paint functions.
function pictured(atlas,two){
  const m=new THREE.MeshStandardNodeMaterial({side:two?THREE.DoubleSide:THREE.FrontSide}),c=texture(atlas.color,uv()),l=texture(atlas.light,uv());
  m.colorNode=vec4(c.rgb,1);m.roughnessNode=clamp(float(.95).sub(c.a.mul(.7)),.06,1);m.metalnessNode=l.a.mul(.35);
  // Windows that are lit by night, and the glow of lamps and signs.
  m.emissiveNode=l.rgb.mul(l.rgb).mul(glowing.mul(6).add(.15));return m;
}
// Grass, rock and sand keep their color at every corner, and a fine grain lies over it.
// On steep ground, rock shows its layers and cracks, with relief that catches the sun.
function earth(){
  const m=new THREE.MeshStandardNodeMaterial(),p=positionWorld,steep=smoothstep(.86,.62,normalWorld.y),grain=noise(p.x.mul(1.7),p.z.mul(1.7)).mul(.16).add(noise(p.x.mul(6.1),p.z.mul(6.1)).mul(.1)).add(.87);
  const layers=noise(p.x.mul(.035).add(p.y.mul(.21)),p.z.mul(.035).add(p.y.mul(.19))),crag=noise(p.x.mul(.16),p.z.mul(.16).add(p.y.mul(.3))),rock=float(.72).add(layers.mul(.34)).add(crag.mul(.24));
  m.colorNode=vec4(attribute('paint','vec3').mul(grain).mul(mix(float(1),rock,steep)),1);m.roughnessNode=float(.93);
  m.normalNode=bumpMap(layers.mul(2.2).add(crag.mul(1.4)).mul(steep).add(grain.mul(.15)),float(1.6));return m;
}
function painted(two){
  const m=new THREE.MeshStandardNodeMaterial({side:two?THREE.DoubleSide:THREE.FrontSide});
  m.colorNode=vec4(attribute('paint','vec3'),1);m.roughnessNode=clamp(float(.92).sub(attribute('uv','vec2').x.mul(.6)),.1,1);m.emissiveNode=attribute('glow','vec3').mul(glowing.mul(5).add(.1));return m;
}
// Leaves turn their own way, so their shade varies with a slow and a quick grain.
function leaves(){
  const m=new THREE.MeshStandardNodeMaterial({side:THREE.DoubleSide}),p=positionWorld,n=noise(p.x.mul(2.3),p.z.mul(2.3).add(p.y.mul(1.7))).mul(.3).add(noise(p.x.mul(9),p.y.mul(9).add(p.z.mul(5))).mul(.22)).add(.66);
  m.colorNode=vec4(attribute('paint','vec3').mul(n),1);m.roughnessNode=float(.82);return m;
}
// A building that a tornado has hit: its own colors, dulled by dust and darkened in broken
// patches. One such material is kept for each material it replaces.
const bruised=new Map();
function battered(m){
  if(!m?.colorNode)return m;if(bruised.has(m))return bruised.get(m);
  const x=m.clone(),p=positionWorld,broken=smoothstep(.55,.7,noise(p.x.mul(.9).add(p.y.mul(.6)),p.z.mul(.9).sub(p.y.mul(.4)))),dust=vec4(.64,.58,.5,1).mul(float(1).sub(broken.mul(.55)));
  x.colorNode=m.colorNode.mul(dust);bruised.set(m,x);return x;
}
// What is left of a tree after a fire.
const soot=(()=>{const m=new THREE.MeshStandardNodeMaterial({side:THREE.DoubleSide}),p=positionWorld;m.colorNode=vec4(vec3(.07,.06,.05).mul(noise(p.x.mul(3),p.z.mul(3).add(p.y.mul(2))).mul(.6).add(.7)),1);m.roughnessNode=float(1);return m;})();
// Water: its own color for depth and foam, waves that move with the run's clock, and the
// haze of the sky on it at a glancing angle.
function sea(){
  const m=new THREE.MeshStandardNodeMaterial({transparent:false}),p=positionWorld,t=clock;
  const wave=(s,k,dx,dz)=>noise(p.x.mul(s).add(t.mul(dx)),p.z.mul(s*k).add(t.mul(dz)));
  const nx=wave(.9,2.2,.11,.05).sub(.5).mul(.6).add(wave(3.1,1.6,-.2,.31).sub(.5).mul(.3)),nz=wave(.7,2.8,.07,-.09).sub(.5).mul(.6).add(wave(2.7,1.9,.24,.17).sub(.5).mul(.3));
  const rough=float(.18).add(swell.mul(.5)),normal=vec3(nx.mul(rough),1,nz.mul(rough)).normalize(),base=attribute('paint','vec3'),view=positionViewDirection.negate(),facing=clamp(dot(normalView,positionViewDirection),0,1),fresnel=float(.02).add(float(.98).mul(pow(facing.oneMinus(),5)));
  m.colorNode=vec4(mix(base,haze,fresnel.mul(.8)),1);
  m.normalNode=transformNormalToView(normal);m.roughnessNode=float(.08);m.metalnessNode=float(0);m.emissiveNode=vec3(0);
  return m;
}

export class WorldView{
  constructor(canvas,{force,phone=false}={}){
    this.canvas=canvas;this.phone=phone;this.places=new Map();this.pieces=new Map();this.look={yaw:0,tilt:0,zoom:1};
    this.renderer=new THREE.WebGPURenderer({canvas,antialias:false,forceWebGL:force==='webgl',powerPreference:'high-performance'});
  }
  get backend(){return this.renderer.backend.isWebGPUBackend?'WebGPU':'WebGL 2';}
  async start(){
    const r=this.renderer;await r.init();r.shadowMap.enabled=true;r.shadowMap.type=THREE.PCFShadowMap;r.toneMapping=THREE.NoToneMapping;
    const scene=this.scene=new THREE.Scene();this.camera=new THREE.PerspectiveCamera(40,1.6,1.5,16000);
    this.sun=new THREE.DirectionalLight(0xffffff,1);const s=this.sun.shadow;this.sun.castShadow=true;s.mapSize.setScalar(this.phone?2048:4096);s.bias=-.0005;s.normalBias=.06;s.radius=this.phone?2:3;Object.assign(s.camera,{left:-95,right:95,top:95,bottom:-95,near:1,far:600});
    this.air=new THREE.HemisphereLight(0xffffff,0xffffff,1);this.moon=new THREE.DirectionalLight(0x8fb0ff,0);scene.add(this.sun,this.sun.target,this.air,this.moon);
    setLamps([]);sky.shade.node=null;this.crowd=new Crowd(scene,{sharp:this.phone?512:1024});this.weather=new Weather(scene,metres);
    scene.fogNode=fog(haze,rangeFogFactor(900,5200));this.finish();
  }
  finish(){
    const {scene,camera}=this,pipe=this.pipe=new THREE.RenderPipeline(this.renderer),main=pass(scene,camera,{samples:4}),color=main.getTextureNode(),glow=this.glow=bloom(color,.25,.6,.9);
    const edge=clamp(length(screenUV.sub(vec2(.5,.47)).mul(vec2(1.4,1))).sub(.45).mul(.9),0,1);pipe.outputColorTransform=false;
    pipe.outputNode=Fn(()=>{const c=film(color.rgb.add(glow.rgb)),g=grade(pow(c,vec3(1/2.1)));return vec4(mix(g,vec3(.01,.06,.13),edge.mul(.3)),1);})();
  }
  // Builds a place once for each look: its ground, water, woods and every object, painted.
  place(city){
    if(this.places.has(city.id))return this.places.get(city.id);
    const group=new THREE.Group(),snow=city.light?.snow?[.78,.84,.92]:null,painter=new Painter({unit:UNIT,size:this.phone?2048:4096,snow}),land=new Painter({unit:UNIT,size:this.phone?2048:4096,snow}),ground=model();city.ground.draw(ground);
    // Buildings near the eye get more of the picture than those far away.
    const far=(a,b)=>Math.max(1,city.cam.away?.(a,b)||1),away=city.objects.map(o=>{const [a0,b0,a1,b1]=o.area||[0,0,0,0];return far((a0+a1)/2,(b0+b1)/2);}),middle=[...away].sort((p,q)=>p-q)[away.length>>1]||600,near=d=>Math.min(2.5,Math.max(.5,middle/d));
    // Ground, water, streets and lawns are painted at their corners. Buildings in the ground
    // model, as on the outskirts of a city, get a picture of their own.
    const open=painter.add(ground,{corners:m=>FLAT.has(m.kind),name:'ground',sort:m=>m.kind==='water'?'water':m.kind==='ground'?'ground':'',detail:(a,b)=>near(far(a,b))});
    const objects=city.objects.map((o,i)=>{const m=model();o.draw(m);return land.add(m,{name:'o'+i,detail:near(away[i])});});
    const pictures=[painter,land].map(p=>p.empty?null:p.finish()),solid=pictures.map(a=>a&&[pictured(a,false),pictured(a,true)]),corner=[painted(false),painted(true)],leaf=leaves(),dirt=earth();
    // Flood water covers whatever stands below its level.
    for(const m of [...solid.flat(),...corner,leaf,dirt])soak(m);
    const mesh=(g,parent,own)=>{
      let material=g.kind==='atlas'&&own?own[g.two?1:0]:g.kind==='leaf'?leaf:g.group==='ground'?dirt:corner[g.two?1:0];
      if(g.group==='water'){const w=new THREE.Mesh(geometry(g),sea());w.receiveShadow=true;parent.add(w);return w;}
      const x=new THREE.Mesh(geometry(g),material);x.castShadow=g.group!=='ground';x.receiveShadow=true;parent.add(x);return x;
    };
    for(const g of open)mesh(g,group,solid[0]);
    const parts=objects.map(list=>{const own=new THREE.Group();for(const g of list)mesh(g,own,solid[1]);own.userData.leafy=list.some(g=>g.kind==='leaf');group.add(own);return own;});
    const dome=heavens(city.climate,{yaw:city.cam.yaw,focal:city.cam.focal,far:9000});group.add(dome);this.scene.add(group);
    const made={group,parts,city,pictures};this.places.set(city.id,made);
    if(this.places.size>2){const [id,old]=this.places.entries().next().value;this.scene.remove(old.group);old.group.traverse(o=>{o.geometry?.dispose();});for(const p of old.pictures||[])if(p){p.color.dispose();p.light.dispose();}this.places.delete(id);}
    return made;
  }
  // Boats, sails and everything else that moves, each painted once onto its own picture.
  props(list){
    for(const p of this.pieces.values())if(!p.herd)p.used=0;
    for(const p of list){
      if(!this.pieces.has(p.name)){const m=model();p.draw(m);const painter=new Painter({unit:UNIT,size:512,density:6}),parts=painter.add(m,{name:p.name}),atlas=painter.finish(),solid=[pictured(atlas,false),pictured(atlas,true)];this.pieces.set(p.name,{parts:parts.map(g=>[geometry(g),g.kind==='atlas'?solid[g.two?1:0]:g.kind==='leaf'?leaves():painted(g.two)]),copies:[],used:0});}
      const piece=this.pieces.get(p.name);let copy=piece.copies[piece.used];
      if(!copy){copy=new THREE.Group();for(const [g,m] of piece.parts){const x=new THREE.Mesh(g,m);x.castShadow=x.receiveShadow=true;copy.add(x);}piece.copies.push(copy);this.scene.add(copy);}
      piece.used++;copy.position.copy(metres(p.a,p.b,p.z));copy.rotation.y=-(p.angle||0);copy.scale.setScalar(p.size??1);
    }
    for(const p of this.pieces.values())if(!p.herd)p.copies.forEach((c,i)=>{c.visible=i<p.used;});
  }
  // Deer walk with their legs in step with the ground they cover. The canvas player keeps 16
  // poses of a stride; here there are 64, so that a hoof never jumps.
  animals(list){
    for(const p of this.pieces.values())if(p.herd)p.used=0;
    for(const x of list){
      const name=x.name||'',stag=/^deers/.test(name),graze=/g1$/.test(name),step=x.stride===null||x.stride===undefined?null:Math.round(x.stride*64)%64,key='herd|'+(stag?'s':'d')+'|'+(step??(graze?'g':'s'));
      if(!this.pieces.has(key)){const m=model();(/^deer/.test(name)?deer(step===null?null:step/64*GAIT,{grazing:step===null&&graze,antlers:stag}):x.draw)(m);const painter=new Painter({unit:UNIT}),parts=painter.add(m,{corners:true,name:key});this.pieces.set(key,{herd:true,parts:parts.map(g=>[geometry(g),g.kind==='leaf'?leaves():painted(g.two)]),copies:[],used:0});}
      const piece=this.pieces.get(key);let copy=piece.copies[piece.used];
      if(!copy){copy=new THREE.Group();for(const [g,m] of piece.parts){const y=new THREE.Mesh(g,m);y.castShadow=y.receiveShadow=true;copy.add(y);}piece.copies.push(copy);this.scene.add(copy);}
      piece.used++;copy.position.copy(metres(x.a,x.b,x.z));copy.rotation.y=-(x.angle||0);copy.scale.setScalar(x.size||1);
    }
    for(const p of this.pieces.values())if(p.herd)p.copies.forEach((c,i)=>{c.visible=i<p.used;});
  }
  // The canvas player's eye: the same place, height and lens, with the horizon where it was.
  aim(cam,settings={}){
    const {camera,canvas,look}=this,W=canvas.width,H=canvas.height,narrow=canvas.clientWidth<=760,wide=settings.widthUnit??(narrow?620:1060),high=settings.heightUnit??(narrow?760:800),scale=Math.max(Math.min(W/wide,H/high),W/1680,H/1330)*look.zoom;
    const units=H/scale,center=settings.center??(narrow?.493:.464),[ea,eb,ez]=cam.eye;camera.position.copy(metres(ea,eb,ez));camera.rotation.set(look.tilt,cam.yaw+look.yaw,0,'YXZ');
    camera.fov=2*Math.atan(units/2/cam.focal)*180/Math.PI;camera.aspect=W/H;camera.far=16000;camera.near=1.5;
    // Where the horizon lies in the canvas picture, and so how far the lens slides.
    const horizon=H*center+cam.horizon*scale;camera.setViewOffset(W,H,0,(H/2-horizon)*(1-Math.min(1,Math.abs(look.tilt)*3)),W,H);camera.updateMatrixWorld();
  }
  size(w,h){if(this.canvas.width!==w||this.canvas.height!==h)this.renderer.setSize(w,h,false);}
  render(run,time,settings={}){
    const take=stageAt(run,time,settings),{v,city}=take,place=this.place(city),night=v.night,light=city.light,day=1-night,PI=Math.PI;
    for(const [id,p] of this.places)p.group.visible=id===city.id;
    // Houses rise floor by floor, and fields, walls and trees come and go.
    take.levels?.forEach((k,i)=>{const o=city.objects[i],part=place.parts[i];if(!part)return;part.visible=k>.02;if(o.grow){part.scale.y=Math.max(.02,Math.min(1,k));}});
    // Trees that a fire has burnt turn black, as on the canvas.
    const char=take.weather?.char;
    // Buildings lean and sway in a quake, and trees bend in the wind, about their base and
    // across the view, as the canvas tilts their pictures.
    const lean=take.weather?.lean,{toward}=city.cam,axis=new THREE.Vector3(-(toward?.[0]??0),0,-(toward?.[1]??1)).normalize(),turn=new THREE.Quaternion();
    const shaken=[];if(take.weather)take.weather.shaken=shaken;
    place.parts.forEach((part,i)=>{
      const l=lean?.get(i),angle=l?l.turn+Math.atan(l.skew):0;if(!angle){if(part.userData.leaned){part.userData.leaned=false;part.quaternion.identity();part.position.set(0,0,0);}return;}part.userData.leaned=true;
      const o=city.objects[i],[a0,b0,a1,b1]=o.area||[0,0,0,0],a=(a0+a1)/2,b=(b0+b1)/2,base=metres(a,b,o.base??city.floorAt?.(a,b)??0);
      turn.setFromAxisAngle(axis,angle);part.quaternion.copy(turn);part.position.copy(base).sub(base.clone().multiply(part.scale).applyQuaternion(turn));
      // A building that leans far in a quake sheds broken walls round its base.
      if(!o.tree&&Math.abs(angle)>.015)shaken.push([a,b,o.base??city.floorAt?.(a,b)??0,Math.min(30,Math.max(a1-a0,b1-b0)/2),Math.min(1,Math.abs(angle)*14),Math.min(o.tall??60,40)]);
    });
    // What a tornado has hit: trees lie flat the way the wind threw them, and buildings tilt,
    // sink a little and turn dull with dust and broken walls. Debris lies round them (weather.js).
    // A hurricane bends a park's trees down the wind: the whole park leans over from the ground
    // up, so crowns lie low and its lawn stays where it is.
    const gale=take.weather?.list?.find(d=>d.id==='hurricane'),blown=gale?Math.min(1,Math.max(0,gale.k*Math.min(1.5,.55+.45*gale.force)-.3)*3)*.85:0;
    place.parts.forEach((part,i)=>{
      const o=city.objects[i];if(!part.userData.leafy||o.tree||!(blown>0)||take.weather?.torn?.has(i)){if(part.userData.bent){part.userData.bent=false;part.matrixAutoUpdate=true;}return;}
      const [a0,b0,a1,b1]=o.area||[0,0,0,0],y0=metres(0,0,o.base??city.floorAt?.((a0+a1)/2,(b0+b1)/2)??0).y,sx=.62*1.7*blown,sz=.78*1.7*blown,c=1-.6*blown;
      part.userData.bent=true;part.matrixAutoUpdate=false;part.matrix.set(1,sx,0,-sx*y0, 0,c,0,y0*(1-c), 0,sz,1,-sz*y0, 0,0,0,1);part.matrixWorldNeedsUpdate=true;
    });
    const torn=take.weather?.torn,up=new THREE.Vector3(0,1,0);
    place.parts.forEach((part,i)=>{
      const t=torn?.get(i);if(!t){if(part.userData.torn){part.userData.torn=false;part.quaternion.identity();part.position.set(0,0,0);}return;}part.userData.torn=true;
      // How tall the part stands, measured once, so a hit building can sink into its own rubble.
      if(part.userData.tall===undefined){const box=new THREE.Box3();part.traverse(x=>{if(x.isMesh){x.geometry.computeBoundingBox();box.union(x.geometry.boundingBox);}});part.userData.tall=box.isEmpty()?0:box.max.y-box.min.y;}
      const o=city.objects[i],[a0,b0,a1,b1]=o.area||[0,0,0,0],a=(a0+a1)/2,b=(b0+b1)/2,base=metres(a,b,o.base??city.floorAt?.(a,b)??0),way=new THREE.Vector3(t.dir[0],0,t.dir[1]),hinge=new THREE.Vector3().crossVectors(up,way).normalize();
      const spin=(Math.sin(i*12.9898)*43758.5453)%1,angle=t.tree?Math.min(1,t.k*2.5)*(1.25+.25*spin):t.k*(.12+.1*Math.abs(spin));turn.setFromAxisAngle(hinge,angle);
      part.quaternion.copy(turn);part.position.copy(base).sub(base.clone().multiply(part.scale).applyQuaternion(turn));if(!t.tree)part.position.y-=t.k*Math.min(part.userData.tall*.55,metres(0,0,90).y);
    });
    place.parts.forEach((part,i)=>{const look=(char?.get(i)||0)>.5?'burnt':(torn?.get(i)?.k||0)>.35?'torn':'own';if((part.userData.look??'own')===look)return;part.userData.look=look;part.traverse(x=>{if(!x.isMesh)return;x.userData.own??=x.material;x.material=look==='burnt'?soot:look==='torn'?battered(x.userData.own):x.userData.own;});});
    sky.night.value=night;sky.power.value=night+.3*day;glowing.value=night;clock.value=v.t;
    const dir=metres(light.dir[0]*600,light.dir[1]*600,light.dir[2]*600),mid=metres(60,-10,0);this.sun.position.copy(mid).add(dir.normalize().multiplyScalar(300));this.sun.target.position.copy(mid);
    this.sun.color.setRGB(...light.sun);this.sun.intensity=PI*day*.62;this.sun.shadow.autoUpdate=day>.01;
    this.air.color.setRGB(...light.sky.map((x,i)=>x*day+light.moon[i]*1.4*night));this.air.groundColor.setRGB(...light.bounce.map((x,i)=>x*.8*day+light.moon[i]*.7*night));this.air.intensity=PI*(.8-.1*night);this.moon.intensity=.3*night;
    const f=light.fog;haze.value.setRGB(...f.day.map((x,i)=>(x*day+f.night[i]*night)**2.1));this.glow.strength.value=.12+.3*night;
    this.aim(city.cam,settings);
    // A disaster dims the sun and the sky, lightning lights everything for a moment, rain
    // and snow fall in front of the eye and the ground shakes the camera.
    const w=this.weather.update(take.weather,this.camera,v.t,v.env?.planet,day,city.light?.flood||null),dim=1-.6*w.storm;
    this.sun.intensity*=dim;this.air.intensity=this.air.intensity*(1-.35*w.storm)+w.flash*5;this.glow.strength.value+=w.flash*.8;haze.value.lerp(new THREE.Color(.42,.45,.48).multiplyScalar(.55+.45*day),w.storm*.6);
    if(w.shake[0]||w.shake[1]){const k=.9/city.cam.focal;this.camera.rotateY(-w.shake[0]*k);this.camera.rotateX(w.shake[1]*k);this.camera.updateMatrixWorld();}
    const eye=this.camera.position,lens=this.canvas.height/2/Math.tan(this.camera.fov*Math.PI/360);
    const at=w=>({...w,id:((w.id*5+3)%cast.length+cast.length)%cast.length,a:w.a*K/UNIT,b:w.b*K/UNIT,z:w.z*K/UNIT+FLOOR});
    // Walkers outdoors, and people at work behind a tower's windows.
    take.people=[...take.people.map(at),...take.walkers.map(w=>at({outfit:'village',...w}))];take.chairs=[];
    this.crowd.pose(take,([x,y,z])=>lens/Math.hypot(eye.x-x,eye.y-y-1,eye.z-z));this.props(take.props);this.animals(take.animals);this.pipe.render();return take;
  }
  async warm(run,time,settings){this.render(run,time,settings);await this.renderer.compileAsync?.(this.scene,this.camera).catch(()=>{});this.render(run,time,settings);await new Promise(done=>setTimeout(done,60));}
  // Drag to look around from the same spot, scroll to come closer through the lens.
  steer(){
    const c=this.canvas;let from=null;
    c.addEventListener('dblclick',()=>{this.look={yaw:0,tilt:0,zoom:1};});
    c.addEventListener('wheel',e=>{e.preventDefault();this.look.zoom=Math.min(3,Math.max(1,this.look.zoom*Math.exp(-e.deltaY*.0012)));},{passive:false});
    c.addEventListener('pointerdown',e=>{from=[e.clientX,e.clientY];c.setPointerCapture(e.pointerId);});
    c.addEventListener('pointermove',e=>{if(!from)return;const l=this.look;l.yaw=Math.min(.6,Math.max(-.6,l.yaw+(e.clientX-from[0])*.0016));l.tilt=Math.min(.25,Math.max(-.25,l.tilt+(e.clientY-from[1])*.0016));from=[e.clientX,e.clientY];});
    for(const n of ['pointerup','pointercancel'])c.addEventListener(n,()=>{from=null;});
  }
}
