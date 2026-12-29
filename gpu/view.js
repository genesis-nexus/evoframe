// The office floor on the graphics card: the same room, people and moment as the canvas
// player, with a camera that can move, a sun that casts live shadows and lamps that glow.
import * as THREE from 'three/webgpu';
import { Fn,abs,builtinAOContext,clamp,dot,float,length,mix,mrt,normalView,output,pass,pmremTexture,positionViewDirection,pow,screenUV,shadow,uniform,vec2,vec3,vec4 } from 'three/tsl';
import { ao } from 'three/addons/tsl/display/GTAONode.js';
import { bloom } from 'three/addons/tsl/display/BloomNode.js';
import { model } from '../web/architect.js';
import { stageAt } from './staging.js';
import { Crowd } from './people.js';
import { Decor } from './decor.js';
import { K,FLOOR,dress,floorboards,furniture,meshes,metres,painted,rug,setLamps,sky,solid } from './surfaces.js';
import { EYE,harbor,heavens } from './town.js';

const A0=-260,B0=-206,HEAD=122,END=560;
// The point that the camera turns around, and where it lies in the original picture.
const PIVOT=[80,80,FLOOR],FOCAL=1273,HORIZON=-308;
const START={yaw:Math.PI/4,tilt:Math.atan2(EYE[2]-FLOOR,Math.hypot(EYE[0]-PIVOT[0],EYE[1]-PIVOT[1])),far:Math.hypot(EYE[0]-PIVOT[0],EYE[1]-PIVOT[1],EYE[2]-FLOOR)/K,x:0,y:0};
const sort=m=>m.kind==='boards'?'boards':m.kind==='carpet'?'rug'+(m.id??=++rugs):m.two?'double':'solid';let rugs=0;
// A little more depth and color, as the canvas player gets from blending on the screen.
const grade=c=>{const l=dot(c,vec3(.25,.65,.1)),k=mix(vec3(l),c,1.16);return clamp(mix(k,k.mul(k).mul(k.mul(-2).add(3)),.22),0,1);};
const film=c=>{const x=c.mul(1.12);return clamp(x.mul(x.mul(2.51).add(.03)).div(x.mul(x.mul(2.43).add(.59)).add(.14)),0,1);};

export class OfficeView{
  constructor(canvas,{force,phone=false}={}){
    this.canvas=canvas;this.phone=phone;this.look={...START};this.places=new Map();this.pieces=new Map();
    this.renderer=new THREE.WebGPURenderer({canvas,antialias:false,forceWebGL:force==='webgl',powerPreference:'high-performance'});
  }
  get backend(){return this.renderer.backend.isWebGPUBackend?'WebGPU':'WebGL 2';}
  async start(){
    const r=this.renderer;await r.init();r.shadowMap.enabled=true;r.shadowMap.type=THREE.PCFShadowMap;r.toneMapping=THREE.NoToneMapping;
    const scene=this.scene=new THREE.Scene(),camera=this.camera=new THREE.PerspectiveCamera(35,1.6,.4,6000);
    this.sun=new THREE.DirectionalLight(0xffffff,1);const s=this.sun.shadow,c=s.camera;this.sun.castShadow=true;s.mapSize.setScalar(this.phone?1536:3072);s.bias=-.0004;s.normalBias=.02;s.radius=this.phone?2:3.2;Object.assign(c,{left:-17,right:17,top:15,bottom:-15,near:1,far:60});
    // The ceiling lamps share one shadow map that looks straight down, just below the ceiling.
    const roof=this.roof=new THREE.DirectionalLight(0xffffff,0),h=roof.shadow;h.mapSize.setScalar(this.phone?1024:2048);h.bias=-.0006;h.normalBias=.012;h.radius=this.phone?3:6;Object.assign(h.camera,{left:-13,right:13,top:12,bottom:-12,near:.05,far:4});
    const mid=metres(150,177);roof.position.set(mid.x,3.36,mid.z+.004);roof.target.position.set(mid.x,0,mid.z);scene.add(roof,roof.target);sky.shade.node=shadow(roof);
    this.air=new THREE.HemisphereLight(0xffffff,0xffffff,1);this.moon=new THREE.DirectionalLight(0x8fb0ff,0);this.moon.position.set(-6,9,-8);scene.add(this.sun,this.sun.target,this.air,this.moon);
    this.crowd=new Crowd(scene,{sharp:this.phone?512:1024});this.decor=new Decor(scene);this.solid=furniture();this.leaf=furniture({two:true});
    this.reflections();this.finish();
  }
  // What shiny things mirror: two walls of window, a warm ceiling and a dark room behind.
  reflections(){
    const maker=new THREE.PMREMGenerator(this.renderer),shots=[0,1].map(night=>{
      const scene=new THREE.Scene(),panel=(w,h,x,y,z,color,k)=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({color:new THREE.Color(color).multiplyScalar(k),side:THREE.DoubleSide}));m.position.set(x,y,z);m.lookAt(0,0,0);scene.add(m);};
      scene.add(new THREE.Mesh(new THREE.SphereGeometry(30,24,12),new THREE.MeshBasicMaterial({color:night?'#100d0c':'#4a4038',side:THREE.BackSide})));
      for(let i=-3;i<4;i++){panel(3.4,6,-12,1.6,i*3.7,night?'#101a30':'#b9d4ee',night?.5:1.5);panel(3.4,6,i*3.7,1.6,-12,night?'#0f1830':'#c4dcf2',night?.5:1.7);}
      panel(30,30,0,-6,0,night?'#2a1a10':'#6b4a30',.6);for(let i=0;i<9;i++)panel(1,1,(i%3-1)*5,7,(Math.floor(i/3)-1)*5,'#ffd2a0',night?14:3);
      return maker.fromScene(scene,.03,.1,100).texture;
    });
    this.scene.environmentNode=mix(pmremTexture(shots[0]),pmremTexture(shots[1]),sky.night);this.scene.environmentIntensity=.55;
  }
  // Soft shade in corners, light that spills over bright edges and the film curve.
  finish(){
    const {scene,camera,phone}=this,pipe=this.pipe=new THREE.RenderPipeline(this.renderer),main=pass(scene,camera,{samples:4});this.main=main;
    if(!phone){
      const first=pass(scene,camera);first.transparent=false;first.setMRT(mrt({output:normalView}));const shade=this.shade=ao(first.getTextureNode('depth'),first.getTextureNode(),camera);
      shade.resolutionScale=.5;shade.radius.value=.55;shade.thickness.value=1;shade.distanceExponent.value=1.4;shade.scale.value=1.25;main.contextNode=builtinAOContext(shade.getTextureNode().sample(screenUV).r);
    }
    const color=main.getTextureNode(),glow=bloom(color,.3,.7,.85);this.glow=glow;
    const edge=clamp(length(screenUV.sub(vec2(.5,.46)).mul(vec2(1.5,1))).sub(.42).mul(.9),0,1);
    this.dim=uniform(0);pipe.outputColorTransform=false;
    pipe.outputNode=Fn(()=>{const c=film(color.rgb.add(glow.rgb).mul(mix(vec3(1),vec3(.3,.36,.6),this.dim))),g=grade(pow(c,vec3(1/2.1)));return vec4(mix(g,vec3(.004,.08,.19),edge.mul(.34)),1);})();
  }
  // Builds the room and the town once for every season.
  place(city){
    if(this.places.has(city.id))return this.places.get(city.id);
    const group=new THREE.Group(),{climate:c,season,light}=city,room=model(),extra=model();group.name=city.id;
    for(const o of city.objects)(o.draw)(o.grow?extra:room);
    const hang=(m,parent)=>{for(const g of meshes(m,sort)){
      let material=g.name==='double'?this.leaf:this.solid;if(g.name==='boards')material=floorboards();
      if(g.name.startsWith('rug')){const box=[1e9,1e9,-1e9,-1e9];for(let i=0;i<g.P.length;i+=3){const a=g.P[i]*K,b=g.P[i+2]*K;box[0]=Math.min(box[0],a);box[1]=Math.min(box[1],b);box[2]=Math.max(box[2],a);box[3]=Math.max(box[3],b);}material=rug(painted([...g.mats][0],box),box);}
      const mesh=new THREE.Mesh(solid(g),material);mesh.castShadow=!/boards|rug/.test(g.name);mesh.receiveShadow=true;mesh.name=g.name;parent.add(mesh);
    }};
    const ninth=new THREE.Group();hang(room,group);hang(extra,ninth);group.add(ninth);
    // The edge of the floor, the glass, and a ceiling that nobody sees but the sun.
    const slab=new THREE.Mesh(new THREE.BoxGeometry((END-A0+8)/K,.62,(END-B0+8)/K),dress(new THREE.MeshStandardNodeMaterial(),{color:vec3(.6,.57,.52),gloss:float(.05)}));slab.position.copy(metres((END+A0-8)/2,(END+B0-8)/2)).y=-.33;slab.receiveShadow=true;group.add(slab);
    const veil=new THREE.Mesh(new THREE.PlaneGeometry((END+60-A0+9)/K,(END+60-B0+9)/K),new THREE.MeshBasicMaterial({colorWrite:false,depthWrite:false,side:THREE.DoubleSide}));veil.rotation.x=-Math.PI/2;veil.position.copy(metres((END+60+A0-9)/2,(END+60+B0-9)/2,FLOOR+HEAD+1));veil.castShadow=true;group.add(veil);
    const glass=new THREE.MeshBasicNodeMaterial({transparent:true,depthWrite:false,fog:false,color:'#cfe6f2',side:THREE.DoubleSide});glass.opacityNode=pow(abs(dot(positionViewDirection,normalView)).oneMinus(),3).mul(.2).add(.015).mul(mix(1,.25,sky.night));
    const pane=(w,x,z,turn)=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(w/K,(HEAD-20)/K),glass);m.position.copy(metres(x,z,FLOOR+9+(HEAD-20)/2));m.rotation.y=turn;m.renderOrder=3;group.add(m);};pane(END-B0,A0-2,(END+B0)/2,Math.PI/2);pane(END-A0,(END+A0)/2,B0-2,0);
    const town=harbor(c,season,light),dome=heavens(c);group.add(town,dome);this.scene.add(group);
    const made={group,ninth,city,town,dome,light,c};this.places.set(city.id,made);
    if(this.places.size>3){const [id,old]=this.places.entries().next().value;this.scene.remove(old.group);old.town.userData.dispose();this.places.delete(id);}
    return made;
  }
  // Boxes, balloons, plants and everything else that a scene brings into the room.
  props(list){
    for(const p of this.pieces.values())p.used=0;
    for(const p of list){
      if(!this.pieces.has(p.name)){const m=model();p.draw(m);const parts=meshes(m,x=>x.two?'double':'solid').map(g=>[solid(g),g.name==='double'?this.leaf:this.solid]);this.pieces.set(p.name,{parts,copies:[],used:0});}
      const piece=this.pieces.get(p.name);let copy=piece.copies[piece.used];
      if(!copy){copy=new THREE.Group();for(const [g,m] of piece.parts){const mesh=new THREE.Mesh(g,m);mesh.castShadow=mesh.receiveShadow=true;mesh.position.y=FLOOR/K;copy.add(mesh);}piece.copies.push(copy);this.scene.add(copy);}
      piece.used++;copy.position.copy(metres(p.a,p.b,p.z));copy.rotation.y=-p.angle;copy.scale.setScalar(p.size??1);
    }
    for(const p of this.pieces.values())p.copies.forEach((c,i)=>{c.visible=i<p.used;});
  }
  aim(){
    // Uprights stay upright: the camera looks level and its picture slides, like the lens of
    // an architect's camera.
    const {camera,look,canvas}=this,W=canvas.width,H=canvas.height,narrow=W/H<.9,wide=narrow?760:1060,high=narrow?760:800,scale=Math.max(Math.min(W/wide,H/high),W/1680,H/1330),units=H/scale;
    // Close to the floor's people, the camera turns around their shoulders instead of the floor.
    const near=Math.min(1,Math.max(0,(START.far-look.far)/(START.far-6))),lift=1.05*near*near*(3-2*near),flat=Math.cos(look.tilt)*look.far,up=Math.sin(look.tilt)*look.far,pivot=metres(...PIVOT);pivot.x+=look.x;pivot.z+=look.y;
    camera.position.set(pivot.x+Math.sin(look.yaw)*flat,up+lift,pivot.z+Math.cos(look.yaw)*flat);camera.rotation.set(0,look.yaw,0);camera.fov=2*Math.atan(units/2/FOCAL)*180/Math.PI;camera.aspect=W/H;
    // In the original picture the pivot lies a little below the middle.
    const low=HORIZON+FOCAL*(EYE[2]-FLOOR)/Math.hypot(EYE[0]-PIVOT[0],EYE[1]-PIVOT[1]),middle=(narrow?.493:.464)-.5,shift=FOCAL*up/flat-(low+middle*units)*(1-near)*1;
    camera.setViewOffset(W,H,0,shift*scale,W,H);camera.updateMatrixWorld();
  }
  size(w,h){if(this.canvas.width!==w||this.canvas.height!==h)this.renderer.setSize(w,h,false);}
  render(run,time,settings={}){
    const take=stageAt(run,time,settings),{v,city}=take,place=this.place(city),{light,c}=place,night=v.night,cue=v.cue,out=['emergency','dark'].includes(cue?.light),k=cue?Math.min(1,Math.max(0,cue.p*5)):0;
    for(const [id,p] of this.places)p.group.visible=id===city.id;place.ninth.visible=take.grown>.02;place.ninth.scale.y=Math.max(.02,Math.min(1,take.grown));
    sky.night.value=night;sky.power.value=(night+.3*(1-night))*(out?1-k*.94:take.people.length?1:.08);const warm={warm:[1.25,.86,.55],cool:[.7,.95,1.4],rose:[1.35,.62,1.05]}[cue?.light];sky.tint.value.setRGB(1,1,1);if(warm)sky.tint.value.lerp(new THREE.Color(...warm),k*.8);
    setLamps(light.lamps);const day=1-night,PI=Math.PI,dir=metres(light.dir[0]*K*30,light.dir[1]*K*30,FLOOR+light.dir[2]*K*30),mid=metres(130,130);
    this.sun.position.copy(mid).add(dir);this.sun.target.position.copy(mid);this.sun.color.setRGB(...light.sun);this.sun.intensity=PI*day;this.sun.visible=day>.01;
    this.air.color.setRGB(...light.sky.map((x,i)=>x*day+light.moon[i]*1.6*night));this.air.groundColor.setRGB(...light.bounce.map((x,i)=>x*.8*day+light.moon[i]*.8*night));this.air.intensity=PI*(.95-.15*night);this.moon.intensity=.35*night;
    this.scene.environmentIntensity=out?.2:.55;this.glow.strength.value=.1+.26*night;this.dim.value=out?k*.35*(1+night):0;
    this.crowd.pose(take);this.props(take.props);this.aim();this.decor.draw(take,this.camera);this.pipe.render();return take;
  }
}
