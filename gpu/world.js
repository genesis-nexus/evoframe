// A place outdoors on the graphics card, starting with the island. The canvas player's own
// scene code stages each moment: where the ground lies, which houses stand, how much wheat
// grows, where boats ride and where everyone walks. This view draws that moment with real
// light and shadow, water that mirrors the shore, and a camera at the canvas player's eye.
import * as THREE from 'three/webgpu';
import { Fn,If,abs,attribute,fract,cameraPosition,clamp,cross,dFdx,dFdy,dot,exp,float,fog,length,max,min,mix,mrt,normalView,normalWorld,output,pass,positionViewDirection,positionWorld,pow,rangeFogFactor,reference,reflector,screenUV,smoothstep,texture,transformNormalToView,uniform,uv,vec2,vec3,vec4 } from 'three/tsl';
import { ao } from 'three/addons/tsl/display/GTAONode.js';
import { bloom } from 'three/addons/tsl/display/BloomNode.js';
import { model } from '../web/architect.js';
import { stageAt } from './staging.js';
import { Crowd } from './people.js';
import { Critters } from './critters.js';
import { BURNT,Grove,TORN,WHOLE,rooted,together } from './grove.js';
import { Herd } from './herd.js';
import { Clouds,heapsFor } from './clouds.js';
import { FINISH,STORMY,lookOf } from './looks.js';
import { open as openSky,shut,skylight } from './skylight.js';
import { peakPicture } from './peakmap.js';
import { step,whole } from './slices.js';
import { UNIT,making } from './maker.js';
export { UNIT } from './maker.js';
import { ask } from './workshop.js';
export { serve } from './workshop.js';
import { groundMap,overlay } from './groundmap.js';
import { grain,rough,sided,tilted } from './grain.js';
import { sunRays } from './rays.js';
import { Lawn,Roots,SEED,meadow,planted,season } from './forest.js';
import { Painter,geometry,picture } from './paint.js';
import { K,FLOOR,noise,setLamps,sky } from './surfaces.js';
import { rising } from './town.js';
import { cast } from '../web/cast.js';
import { gait,stags } from './deer.js';
import { Weather,soak,squall,swell } from './weather.js';

// Outdoors an adult stands 10.4 floor units tall, so that many floor units make a metre.
const metres=(a,b,z=0)=>new THREE.Vector3(a/UNIT,z/UNIT,b/UNIT);
// The finish of the picture, from the world's look (looks.js).
const finish={color:uniform(1.2),depth:uniform(.18),dark:uniform(new THREE.Color(1,1,1)),light:uniform(new THREE.Color(1,1,1))};
const grade=c=>{const l=dot(c,vec3(.25,.65,.1)),k=mix(vec3(l),c,finish.color).mul(mix(vec3(finish.dark),vec3(finish.light),smoothstep(.1,.8,l)));return clamp(mix(k,k.mul(k).mul(k.mul(-2).add(3)),finish.depth),0,1);};
const film=c=>{const x=c.mul(1.08);return clamp(x.mul(x.mul(2.51).add(.03)).div(x.mul(x.mul(2.43).add(.59)).add(.14)),0,1);};

// ---- Materials ---------------------------------------------------------------
// `mirror` is 1 where water mirrors an open sky, and `nook` how dark hollows get there.
const mirror=uniform(0),nook=uniform(0);
const clock=uniform(0),haze=uniform(new THREE.Color()),glowing=uniform(0),hazeNear=uniform(150),hazeFar=uniform(1500),hazeMost=uniform(.72);
// Walls, roofs, boats and fields: the picture painted by their own paint functions.
function pictured(atlas,two){
  const m=new THREE.MeshStandardNodeMaterial({side:two?THREE.DoubleSide:THREE.FrontSide}),c=texture(atlas.color,uv()),l=texture(atlas.light,uv());
  m.colorNode=vec4(c.rgb,1);m.roughnessNode=clamp(float(.95).sub(c.a.mul(.7)),.06,1);m.metalnessNode=l.a.mul(.35);
  // Windows that are lit by night, and the glow of lamps and signs.
  m.emissiveNode=l.rgb.mul(l.rgb).mul(glowing.mul(6).add(.15));return m;
}
// Grass, rock and sand keep their color at every corner, and a fine grain lies over it.
// Texture is laid from three sides and blended by the slope, so it never smears down a
// steep face. Rock shows layers, facets and gullies that catch the sun; snow keeps a broken
// edge and lies on in the gullies.
const sunWay=uniform(new THREE.Vector3(0,1,0));
function earth(peaks,above,dry=false,open=false){
  const m=new THREE.MeshStandardNodeMaterial(open?{envNode:skylight('matt')}:{}),p=positionWorld,paint=overlay(above,clamp(attribute('paint','vec3'),0,1),UNIT,open),n=abs(normalWorld),w=n.mul(n).mul(n).mul(n),ws=w.div(w.x.add(w.y).add(w.z));
  // Out on the peaks the detailed map gives the slope of every few units; elsewhere the mesh's.
  let up=normalWorld,cavity=float(0);
  if(peaks){
    const at=vec2(p.x.mul(UNIT).sub(peaks.a0).div(peaks.a1-peaks.a0),p.z.mul(UNIT).sub(peaks.b0).div(peaks.b1-peaks.b0)),inside=smoothstep(0,.02,min(min(at.x,at.x.oneMinus()),min(at.y,at.y.oneMinus()))),look=texture(peaks.map,at).level(0);
    const mapped=vec3(look.r,max(float(0),float(1).sub(look.r.mul(look.r)).sub(look.g.mul(look.g))).sqrt(),look.g),k=inside.mul(smoothstep(8,30,p.y));
    up=mix(normalWorld,mapped,k).normalize();cavity=look.b.mul(k);
  }
  // Four patterns at once (grain.js), laid from three sides.
  const few=max(ws.sub(.06),0).toVar(),way=few.div(few.x.add(few.y).add(few.z)).toVar(),tri=(f,o=0)=>sided(p,way,f,o);
  const close=tri(1.7),mid=tri(.22,.3),wide=grain(p.x,p.z,.05,.7).toVar(),tuft=grain(p.x,p.z,4.3,.15).toVar();
  // A low bank is one row of tall thin triangles, and slopes or colors blended between their
  // corners show as spikes. There the face itself says how steep it is, and is bare rock.
  const face=abs(cross(dFdx(p),dFdy(p)).normalize().y),bank=!open?float(0):smoothstep(14,7,p.y).mul(smoothstep(.74,.58,face.add(mid.r.sub(.5).mul(.2)))).toVar(),steep=max(smoothstep(.86,.6,up.y),bank).toVar();
  const fine=close.r.mul(.16).add(close.a.mul(.1)).add(.87);
  // Layers run level across a face, warped a little; facets, ledges and flecks break them up.
  const warp=wide.r,layers=grain(p.x.add(p.z).mul(.03),p.y.add(warp.mul(6)),.5).r,crag=mid.r.mul(.65).add(mid.a.mul(.35)),fleck=close.a,cells=mid.g,chips=close.g,shelf=fract(p.y.mul(.28).add(warp.mul(2.4)));
  const gully=smoothstep(.56,.84,sided(vec3(p.x,p.y.mul(.3),p.z),way,.1,.5).r.mul(way.y.oneMinus()).add(mid.b.mul(way.y))).mul(steep),cast=wide.b;
  const rock=float(.6).add(layers.mul(.24)).add(crag.mul(.22)).add(cells.mul(.22)).sub(smoothstep(.72,1,shelf).mul(.1)).add(fleck.mul(.12)).sub(gully.mul(.16)),tint=mix(vec3(1.05,.99,.92),vec3(.92,.97,1.06),cast);
  // Snow: where the ground's own paint is white, with an edge broken at two scales.
  // The ground's paint fades to white over a few corners; how far it has gone decides the snow,
  // and below the edge the grass or rock comes back at full color, with no pale band.
  // A world without snow (look.bare) keeps pale ground, as dust or a worn road, as it is.
  const snowy=dry?float(0):smoothstep(.24,.8,min(paint.x,min(paint.y,paint.z))).mul(bank.oneMinus());
  const broken=snowy.add(up.y.sub(.72).mul(.9).add(cavity.mul(-.25)).mul(smoothstep(.08,.35,snowy))).add(mid.b.sub(.5).mul(.9)).add(close.b.sub(.5).mul(.34)).sub(steep.mul(.3)).add(gully.mul(.35)),edge=dry?float(0):smoothstep(.46,.54,broken).mul(smoothstep(.02,.14,snowy)),drift=mid.b;
  // Grass is no single green: clover and dry stalks lie in patches, and between the tufts it
  // is dark. Seen from far off all of that blurs into one even, deeper color.
  const green=!open?float(0):smoothstep(.55,.95,normalWorld.y).mul(bank.oneMinus()).mul(smoothstep(.42,.6,paint.y.sub(paint.z).div(max(paint.y,.02)))).mul(snowy.oneMinus()),tufts=mix(float(1.1),float(.66),tuft.g).mul(tuft.a.mul(.24).add(.88)),parched=smoothstep(.5,.72,wide.b.mul(.6).add(mid.r.mul(.4)));
  const lush=mix(vec3(1),mix(vec3(.37,.47,.42),vec3(.62,.56,.44),parched.mul(.7)).mul(tufts),green.mul(season.day.mul(.6).add(.4))),ground=mix(paint,vec3(.3,.28,.25),bank).mul(lush).mul(fine).mul(mix(vec3(1),tint.mul(rock),steep)),bare=mix(ground,mix(vec3(.3,.42,.17).mul(fine),vec3(.3,.29,.27).mul(tint).mul(rock),steep),snowy.mul(edge.oneMinus())),white=mix(vec3(.56,.64,.78),vec3(.8,.83,.88),smoothstep(.15,.85,drift.mul(.4).add(up.y.mul(.35)).add(crag.mul(.25))));
  // High ground takes the sun the way a painter shades a peak: warm on faces that turn to it,
  // cool and blue on those that turn away, so each ridge stands out from the next.
  const lit=dot(up,sunWay),high=smoothstep(14,40,p.y),shade=mix(vec3(.55,.63,.8),vec3(1.1,1.04,.96),smoothstep(-.2,.7,lit));
  // Below the snow's edge lies a band of scree: broken grey stone between snow and grass.
  const scree=smoothstep(.28,.46,broken).mul(edge.oneMinus()).mul(smoothstep(.04,.2,snowy)),stones=vec3(.42,.4,.37).mul(tint).mul(float(.75).add(fleck.mul(.35)).add(chips.mul(.2)));
  m.colorNode=vec4(mix(mix(bare,stones,scree.mul(.85)),white,edge).mul(mix(vec3(1),shade,high)).mul(float(1).add(cavity.mul(.35))),1);m.roughnessNode=mix(float(.93),float(.68),edge);
  // The same patterns in relief: blocks and cracks in the rock, drifts of snow, rough turf.
  const rise=rough(p,way,.22,.3).mul(mix(steep.mul(open?1:.45),float(.22),edge)).add(rough(p,way,1.7).mul(mix(mix(float(.05),float(.11),steep),float(.03),edge)));
  m.normalNode=transformNormalToView(tilted((peaks?up:normalWorld).toVar(),rise));return m;
}
// Streets, paving and lawns of the ground: their picture from above where it reaches, with
// the fine grain of the graphics card over it.
// `lit` keeps the glow painted at each corner. The open ground has none: its corners lie far
// apart, so a lamp's pool would spread over them as a blotch.
function paved(ground,lit=true){
  const m=new THREE.MeshStandardNodeMaterial(),p=positionWorld,grain=noise(p.x.mul(2.3),p.z.mul(2.3)).mul(.08).add(noise(p.x.mul(9),p.z.mul(9)).mul(.05)).add(.94);
  m.colorNode=vec4(overlay(ground,attribute('paint','vec3'),UNIT).mul(grain),1);m.roughnessNode=clamp(float(.92).sub(attribute('uv','vec2').x.mul(.6)),.1,1);if(lit)m.emissiveNode=attribute('glow','vec3').mul(glowing.mul(5).add(.1));return m;
}
// A coat of short hair: strokes that run along the body, and a soft rim where hair stands out
// against the light, as on velvet. Eyes, hooves and a wet nose have their own gloss.
function coat(){
  const m=new THREE.MeshStandardNodeMaterial(),f=attribute('corner','vec4').yzw,gloss=attribute('uv','vec2').x,hair=grain(f.x.mul(1.4).add(f.z),f.y.mul(9),1),patch=grain(f.x.mul(.5),f.y.mul(.9).add(f.z),.5),rim=pow(float(1).sub(clamp(dot(normalView,positionViewDirection),0,1)),3).mul(gloss.oneMinus()),base=clamp(attribute('paint','vec3'),0,1).mul(hair.r.mul(.34).add(hair.a.mul(.22)).add(patch.r.mul(.2)).add(.62));
  m.colorNode=vec4(mix(base,base.mul(1.5).add(.03),rim.mul(.6)),1);m.roughnessNode=mix(float(.88),float(.12),smoothstep(.3,1,gloss));m.emissiveNode=base.mul(rim).mul(season.sun).mul(.1);return m;
}
function painted(two){
  const m=new THREE.MeshStandardNodeMaterial({side:two?THREE.DoubleSide:THREE.FrontSide});
  m.colorNode=vec4(attribute('paint','vec3'),1);m.roughnessNode=clamp(float(.92).sub(attribute('uv','vec2').x.mul(.6)),.1,1);m.emissiveNode=attribute('glow','vec3').mul(glowing.mul(5).add(.1));return m;
}
// Leaves turn their own way, so their shade varies with a slow and a quick grain, and small
// leafy bumps break each clump's light into sun and shade. Tops catch more of the sky.
function leaves(){
  const m=new THREE.MeshStandardNodeMaterial({side:THREE.DoubleSide}),p=positionWorld,g=grain(p.x.add(p.y.mul(.7)),p.z.sub(p.y.mul(.6)),2.6).toVar(),n=g.r.mul(.34).add(g.a.mul(.2)).add(.64),sun=mix(float(.8),float(1.12),normalWorld.y.mul(.5).add(.5));
  m.colorNode=vec4(clamp(attribute('paint','vec3'),0,1).mul(n).mul(sun),1);m.roughnessNode=float(.8);return m;
}
// A building that a tornado has hit: its own colors, dulled by dust and darkened in broken
// patches. One such material is kept for each material it replaces.
const dust=()=>{const p=positionWorld,broken=smoothstep(.55,.7,noise(p.x.mul(.9).add(p.y.mul(.6)),p.z.mul(.9).sub(p.y.mul(.4))));return vec4(.64,.58,.5,1).mul(float(1).sub(broken.mul(.55)));};
const soaked=new WeakSet(),soakOnce=m=>{if(!soaked.has(m)){soaked.add(m);soak(m);}};
const bruised=new Map();
function battered(m){
  if(!m?.colorNode)return m;if(bruised.has(m))return bruised.get(m);
  const x=m.clone();x.colorNode=m.colorNode.mul(dust());bruised.set(m,x);return x;
}
// What is left of a tree after a fire.
const soot=(()=>{const m=new THREE.MeshStandardNodeMaterial({side:THREE.DoubleSide}),p=positionWorld;m.colorNode=vec4(vec3(.07,.06,.05).mul(noise(p.x.mul(3),p.z.mul(3).add(p.y.mul(2))).mul(.6).add(.7)),1);m.roughnessNode=float(1);return m;})();
// Water: its own color for depth and foam, waves that move with the run's clock, and the
// haze of the sky on it at a glancing angle. Under an open sky it is a true mirror: `glass` is
// the scene drawn from below the surface, and the waves bend it. Without one, as on a phone,
// the light itself brings the sky's color. Waves too small to see blur the mirror.
function sea(glass){
  const m=new THREE.MeshStandardNodeMaterial({transparent:false}),p=positionWorld,t=clock,wave=(f,k,dx,dz,o)=>grain(p.x.add(t.mul(dx/f)),p.z.mul(k).add(t.mul(dz/f)),f,o);
  const long=wave(.16,1.7,.05,.03,.1).toVar(),one=wave(.9,2.2,.11,.05,.4).toVar(),two=wave(3.1,1.6,-.2,.31,.8).toVar(),nx=one.r.sub(.5).mul(.6).add(two.r.sub(.5).mul(.34)).add(long.r.sub(.5).mul(.3)),nz=one.b.sub(.5).mul(.9).add(two.b.sub(.5).mul(.5)).add(long.b.sub(.5).mul(.4));
  const away=positionWorld.sub(cameraPosition).length(),calm=smoothstep(40,420,away).mul(mirror),rough=float(.2).add(swell.mul(.5)).mul(calm.mul(.6).oneMinus()),normal=vec3(nx.mul(rough),1,nz.mul(rough)).normalize(),base=attribute('paint','vec3'),facing=clamp(dot(transformNormalToView(normal),positionViewDirection),0,1),fresnel=float(.02).add(float(.98).mul(pow(facing.oneMinus(),5)));
  m.normalNode=transformNormalToView(normal);m.roughnessNode=float(.08).add(calm.mul(.14));m.metalnessNode=float(0);
  if(glass){
    // A little more mirror than a flat pool has, since a wave always turns some of its faces away.
    const strong=clamp(fresnel.mul(1.3).add(.05),0,1).toVar(),bent=glass.rgb;glass.uvNode=glass.uvNode.add(vec2(nx,nz).mul(rough).mul(mix(float(.5),float(.16),calm)));
    m.colorNode=vec4(base.mul(strong.oneMinus()),1);m.emissiveNode=bent.mul(strong);m.envNode=skylight('dark');
  }else{m.colorNode=vec4(mix(base,haze,fresnel.mul(.8).mul(mirror.oneMinus())),1);m.emissiveNode=vec3(0);}
  return m;
}
// The edge of a shadow, from four looks at the sun's map that blur into one another. The ones of
// Three.js turn from pixel to pixel, which shows as a weave on skin and cloth seen close by.
const closeBy=uniform(0);
const smoothEdge=Fn(({depthTexture,shadowCoord,shadow})=>{
  const texel=reference('mapSize','vec2',shadow).reciprocal(),see=(x,y)=>texture(depthTexture,shadowCoord.xy.add(vec2(x,y).mul(texel))).compare(shadowCoord.z);
  // From afar a pixel covers more than the four of them, and one look is enough.
  const lit=float(0).toVar();If(closeBy.greaterThan(0),()=>{lit.assign(see(-1.35,-.45).add(see(.45,-1.35)).add(see(1.35,.45)).add(see(-.45,1.35)).mul(.25));}).Else(()=>{lit.assign(see(0,0));});return lit;
});
// Ground, buildings, trees and things stand on a layer of their own too, where the shade of
// hollows is measured. The sky, clouds, people and weather don't, nor do tufts of
// grass, wildflowers and other small things on the ground, which that shade would only darken.
// What the water mirrors has a layer too: everything but the water, grass, people and weather.
const FIRM=7,GLASS=8,firm=o=>{o.userData.firm=true;o.layers.enable(FIRM);return shiny(o);},shiny=o=>{o.userData.shiny=true;o.layers.enable(GLASS);return o;},stand=o=>{o.layers.set(0);if(o.userData.firm)o.layers.enable(FIRM);if(o.userData.shiny)o.layers.enable(GLASS);};
// The air: haze that grows with distance, paler toward the sun, and mist that lies low and
// drifts, deepest over water and hollows.
const mist={most:uniform(0),top:uniform(1),deep:uniform(4),color:uniform(new THREE.Color()),sun:uniform(new THREE.Color())};
function air(){
  const p=positionWorld,ray=p.sub(cameraPosition),far=length(ray),far01=rangeFogFactor(hazeNear,hazeFar).mul(hazeMost),drift=grain(p.x.add(clock.mul(.5)),p.z.mul(1.6).add(clock.mul(.16)),.03).b;
  const low=exp(max(p.y.sub(mist.top),0).div(mist.deep).negate()).mul(smoothstep(.3,.72,drift).mul(.85).add(.15)).mul(float(1).sub(exp(far.mul(-.012)))).mul(mist.most),all=float(1).sub(float(1).sub(far01).mul(float(1).sub(low))),toward=pow(clamp(dot(ray.div(far),sunWay),0,1),6);
  return fog(mix(haze,mist.color,low.div(max(all,.001))).add(mist.sun.mul(toward)),all);
}
export class WorldView{
  constructor(canvas,{force,phone=false}={}){
    this.canvas=canvas;this.phone=phone;this.places=new Map();this.pieces=new Map();this.jobs=[];this.look={yaw:0,tilt:0,zoom:1};
    this.renderer=new THREE.WebGPURenderer({canvas,antialias:false,forceWebGL:force==='webgl',powerPreference:'high-performance'});
  }
  // Whether pictures are still being painted, so that a paused view keeps drawing.
  get busy(){return this.jobs.length>0||!!this.making||this.crowd.coming.size>0;}
  get backend(){return this.renderer.backend.isWebGPUBackend?'WebGPU':'WebGL 2';}
  async start(){
    const r=this.renderer;await r.init();r.shadowMap.enabled=true;r.shadowMap.type=THREE.PCFShadowMap;r.toneMapping=THREE.NoToneMapping;
    const scene=this.scene=new THREE.Scene();this.camera=new THREE.PerspectiveCamera(40,1.6,1.5,16000);
    this.sun=new THREE.DirectionalLight(0xffffff,1);const s=this.sun.shadow;this.sun.castShadow=true;s.mapSize.setScalar(this.phone?2048:4096);s.camera.layers.enable(6);s.filterNode=smoothEdge;s.bias=-.0005;s.normalBias=.06;s.radius=this.phone?2:3;Object.assign(s.camera,{left:-95,right:95,top:95,bottom:-95,near:1,far:600});
    this.air=new THREE.HemisphereLight(0xffffff,0xffffff,1);this.moon=new THREE.DirectionalLight(0x8fb0ff,0);scene.add(this.sun,this.sun.target,this.air,this.moon);
    setLamps([]);sky.shade.node=null;this.crowd=new Crowd(scene,{sharp:this.phone?512:1024});this.critters=new Critters(scene,{metres,material:g=>g.kind==='coat'?coat():painted(g.two)});this.lawn=new Lawn(scene,this.phone?{count:2200}:{});soakOnce(this.lawn.mesh.material);this.weather=new Weather(scene,metres);
    // Distance turns blue and pale, as the air between does in a mountain valley.
    scene.fogNode=air();this.skylight=skylight();
    // The mirror of the water: the scene from below its surface, at half size. It is
    // drawn anew when the eye moves, and every other picture otherwise (resting, below).
    if(!this.phone){
      const glass=this.glass=reflector({resolutionScale:.5,bounces:false}),base=glass.reflector,draw=base.updateBefore.bind(base);glass.target.rotation.x=-Math.PI/2;scene.add(glass.target);
      base.updateBefore=frame=>{const eye=frame.camera;if(eye!==this.camera||base.hasOutput&&this.resting(0))return;base.getVirtualCamera(eye).layers.set(GLASS);return draw(frame);};
    }
    this.sea=sea(this.glass&&!this.phone?this.glass:null);this.lake=sea(null);this.finish();
  }
  finish(){
    const {scene,camera}=this,pipe=this.pipe=new THREE.RenderPipeline(this.renderer),main=this.main=pass(scene,camera,{samples:4}),color=main.getTextureNode(),glow=this.glow=bloom(color,.25,.6,.9);let soft=null;
    // Soft shade in hollows, from a small picture of which way everything firm faces. One plain
    // material draws it all, so nothing new has to compile when a season or a boat comes. A phone
    // goes without.
    if(!this.phone){
      const plain=new THREE.NodeMaterial();plain.side=THREE.DoubleSide;plain.fragmentNode=vec4(normalView.normalize(),1);
      const first=this.first=pass(scene,camera);first.transparent=false;first.overrideMaterial=plain;first.setResolutionScale(.5);first.setLayers(this.firm=new THREE.Layers());
      const shade=this.shade=ao(first.getTextureNode('depth'),first.getTextureNode(),camera);shade.resolutionScale=.35;shade.samples.value=8;
      // While the eye rests, this shade and the mirror of the water take turns.
      for(const part of [first,shade]){const draw=part.updateBefore.bind(part);let drawn=false;part.updateBefore=frame=>{if(drawn&&this.resting(1))return;drawn=true;return draw(frame);};}
      soft=color.rgb.mul(mix(float(1),shade.getTextureNode().sample(screenUV).r,nook));
      this.rays=sunRays({depth:first.getTextureNode('depth'),camera,sun:this.sun,way:sunWay,middle:metres(60,-10,0),reach:93});soft=soft.add(this.rays.light);
    }
    const edge=clamp(length(screenUV.sub(vec2(.5,.47)).mul(vec2(1.4,1))).sub(.45).mul(.9),0,1);pipe.outputColorTransform=false;
    const picture=lit=>Fn(()=>{const c=film(lit.add(glow.rgb)),g=grade(pow(c,vec3(1/2.1)));return vec4(mix(g,vec3(.01,.06,.13),edge.mul(.3)),1);})();
    this.pictures=[picture(color.rgb),soft&&picture(soft)];pipe.outputNode=this.pictures[0];
  }
  // Gives a world's materials the open sky, and its picture the soft shade, if its look asks
  // for them. Another world pays for neither. It changes only in warm(), which makes every
  // shader without the shade first, as that has one of its own for everything.
  outfit(world,shaded=true){
    const on=!!lookOf(world).open,picture=on&&shaded&&this.pictures[1]||this.pictures[0];this.scene.environmentNode=on?this.skylight:null;
    if(this.pipe.outputNode!==picture){this.pipe.outputNode=picture;this.pipe.needsUpdate=true;}
  }
  // The place for this moment. While the next season's look is still being made, the last look
  // of the same place stays, so nothing ever waits for it. A still picture waits.
  nearest(city,order){
    if(this.held&&this.shown)return this.shown;
    const made=this.places.get(city.id),old=this.shown,same=this.alike(city);
    if(made&&(made.compiled||made===old||!same))return made;
    if(!made&&(!same||order.settings?.settled&&!this.making))return this.place(city,this.world);
    if(made)this.compile(made);else this.prepare(city,order);
    return old;
  }
  // Whether the place on the screen is this one in another season.
  alike(city){const family=id=>id.split('|').filter((_,i)=>i!==1).join('|'),old=this.shown;return !!old&&family(old.city.id)===family(city.id)&&this.places.has(old.city.id);}
  // Whether this moment can be drawn without a wait. If not, warm() makes its place first.
  ready(run,time,settings){const {city}=stageAt(run,time,settings),made=this.places.get(city.id);return made?made===this.shown||!!made.compiled:this.alike(city);}
  // Makes the look of a later moment early.
  foresee(run,time,settings){const {city}=stageAt(run,time,settings);if(!this.places.has(city.id)&&this.alike(city))this.prepare(city,{run,time,settings});}
  // Makes a place in the worker, or else in steps, a few milliseconds of each frame.
  prepare(city,{run,time,settings}={}){
    const id=city.id,world=run?.spec.world??this.world;if(this.places.has(id)||this.making?.id===id||this.making?.world===world)return;
    const making=this.making={id,world,work:null};
    const steps=()=>{making.work=this.placing(city,world);};
    if(!run||!ask({id,run:{spec:run.spec,frames:run.frames},time,settings:JSON.parse(JSON.stringify(settings||{})),world,phone:this.phone},({made,ground,color,error})=>{
      if(error){if(this.making===making)steps();return;}
      if(made)making.work=this.placing(city,world,made);
      else{const place=this.places.get(id),map=(ground?place?.laid:place?.detail)?.map;if(map){map.image.data.set(color);map.needsUpdate=true;(ground?place.laid:place.detail).ready=true;}else(making.late??=[]).push([ground,color]);}
    }))steps();
  }
  // Works for up to `ms` milliseconds on the place being made. Says whether one is left.
  advance(ms=6){
    const end=performance.now()+ms;
    while(this.making?.work&&performance.now()<end)if(step(this.making.work,end-performance.now()).done){
      const {id,late=[]}=this.making,place=this.places.get(id);this.making=null;
      for(const [i,color] of late){const g=i?place.laid:place.detail;if(g){g.map.image.data.set(color);g.map.needsUpdate=true;g.ready=true;}}
    }
    return !!this.making;
  }
  // Compiles the shaders of a finished place before it is shown.
  compile(place){
    if(place.compiling)return place.compiling;
    place.group.visible=true;const work=this.compiled(place.group);place.group.visible=place===this.shown;
    // A season's shadows come next, a few at a time, seen by the sun alone (casting, below).
    return place.compiling=work.then(()=>{if(place===this.shown||!this.alike(place.city)){place.compiled=true;return;}place.casting=[];place.group.traverse(o=>{if(o.isMesh&&o.castShadow)place.casting.push(o);else if(o.isMesh)o.layers.set(5);});for(const o of place.casting)o.layers.disableAll();});
  }
  // Shows the sun a few more parts of the next season's place, which the eye does not see yet.
  // They stand where the present ones do, so no shadow on the screen changes its shape.
  casting(){
    for(const place of this.places.values())if(place.casting){
      if(place.casting.length){for(const o of place.casting.splice(0,2))o.layers.set(6);return;}
      place.casting=null;place.group.traverse(o=>{if(o.isMesh)stand(o);});place.compiled=true;
    }
  }
  // Gets the shaders of one part of the scene ready in the background.
  compiled(object){
    const {renderer:r,main:m}=this,target=r.getRenderTarget(),mrt=r.getMRT();
    m._setupRenderTarget(r);r.setRenderTarget(m.renderTarget);r.setMRT(m._mrt);
    try{return r.compileAsync(object,this.camera,this.scene).catch(()=>{});}finally{r.setRenderTarget(target);r.setMRT(mrt);}
  }
  // Builds a place once for each look: its ground, water, woods and every object, painted.
  place(city,world){return this.places.get(city.id)||whole(this.placing(city,world));}
  // The same in steps, so that the page goes on moving meanwhile (prepare, below).
  *placing(city,world,ready=null){
    if(this.places.has(city.id))return this.places.get(city.id);
    const raw=ready||(yield* making(city,world,this.phone)),group=new THREE.Group(),{open,objects}=raw,pictures=raw.pictures.map(p=>p&&picture(p)),ground=raw.grounds.map(g=>g&&groundMap(g.list,g)),[detail,laid]=ground;
    // Where the page paints these pictures itself, it does so a little each frame.
    for(const g of ground)if(g?.paint)this.jobs.push(g);
    const solid=pictures.map(a=>a&&[pictured(a,false),pictured(a,true)]),corner=[painted(false),painted(true)],look=lookOf(world),leaf=leaves(),peaks=peakPicture(raw.peaks),dirt=earth(peaks,detail,!!look.bare,!!look.open),flat=paved(detail),street=paved(detail,false),lain=paved(laid);
    // Flood water covers whatever stands below its level.
    for(const m of [...solid.flat(),...corner,leaf,dirt,flat,street,lain])soak(m);
    const mesh=(g,parent,own,floor=false)=>{
      // A part meant for a picture that came out empty is painted at its corners instead.
      let material=g.kind==='atlas'?own?.[g.two?1:0]??corner[g.two?1:0]:g.kind==='leaf'?leaf:g.group==='ground'||look.turf&&g.group==='level'?dirt:g.group==='level'?street:g.group==='flat'&&!g.two?lain:floor&&!g.two?flat:corner[g.two?1:0];
      if(g.group==='water'){const w=new THREE.Mesh(geometry(g),look.open?this.sea:this.lake);w.userData.firm=true;w.layers.enable(FIRM);w.receiveShadow=true;parent.add(w);return w;}
      const x=new THREE.Mesh(geometry(g),material);if(!floor||g.kind==='leaf'&&g.group!=='tuft'||g.group&&g.kind!=='leaf')firm(x);x.castShadow=g.group!=='ground';x.receiveShadow=true;parent.add(x);return x;
    };
    for(const g of open){mesh(g,group,solid[0],true);yield;}
    const holders=new Set();for(let o=SEED-1;o<raw.plants.length;o+=SEED)if(raw.plants[o]>=0)holders.add(raw.plants[o]);
    const parts=[];for(const [i,list] of objects.entries()){const own=new THREE.Group(),tree=!!city.objects[i].tree;for(const g of list)if(!tree||!rooted(g))mesh(g,own,solid[1]);own.userData.leafy=list.some(g=>g.kind==='leaf')||holders.has(i);group.add(own);parts.push(own);yield;}
    // Trees are drawn together (grove.js). Each keeps its part above, which only says how it stands.
    const trees=objects.flatMap((list,i)=>city.objects[i].tree&&list.some(rooted)?[i]:[]),grove=trees.length?new Grove(trees):null,kinds=new Map();
    trees.forEach((i,row)=>{for(const g of objects[i])if(rooted(g)){const key=(g.kind==='leaf'?'leaf':'corner')+(g.two?2:1);if(!kinds.has(key))kinds.set(key,{kind:g.kind,two:g.two,list:[]});kinds.get(key).list.push({g,row});}});
    for(const {kind,two,list} of kinds.values()){
      const all=yield* together(list),shape=geometry(all),m=kind==='leaf'?leaves():painted(two);shape.setAttribute('tree',new THREE.BufferAttribute(all.R,1));soak(m);
      const x=firm(new THREE.Mesh(shape,grove.root(m,{dust:dust(),soot})));x.frustumCulled=false;x.castShadow=x.receiveShadow=true;group.add(x);yield;
    }
    // Trees and shrubs of the shared models, and the grass between them (forest.js).
    const roots=new Roots([...holders]);yield;
    for(const x of planted(raw.plants,roots,{unit:UNIT,dust:dust(),soot})){soakOnce(x.material);// The trees closest to the eye stand on this side of the water, which never mirrors them.
      if(x.castShadow)firm(x);x.userData.shiny=x.castShadow&&x.userData.lod>0;stand(x);group.add(x);yield;}
    if(raw.grass)for(const x of meadow(raw.grass.blades,raw.grass.near)){soakOnce(x.material);group.add(x);yield;}
    const dome=yield* rising(city.climate,{yaw:city.cam.yaw,focal:city.cam.focal,far:9000,stormy:!!look.open});group.add(dome);dome.traverse(o=>{if(o.isMesh)shiny(o);});
    // Nothing of it shows before arrange says so.
    group.visible=false;this.scene.add(group);
    // Clouds beyond the peaks, for a world whose look has them.
    const clouds=look.clouds&&peaks?new Clouds(group,{metres,unit:UNIT,heaps:heapsFor(peaks,city.cam,look.clouds)}):null;
    const made={group,parts,grove,roots,grass:raw.grass?.blades,city,world,pictures,clouds,detail,laid};this.places.set(city.id,made);
    if(this.places.size>2){const [id,old]=[...this.places].find(([,p])=>p!==this.shown&&p!==made);this.scene.remove(old.group);old.group.traverse(o=>{o.geometry?.dispose();});for(const p of old.pictures||[])if(p){p.color.dispose();p.light.dispose();}old.detail?.map.dispose();old.laid?.map.dispose();old.grove?.dispose();old.roots.dispose();this.jobs=this.jobs.filter(j=>j!==old.detail&&j!==old.laid);this.places.delete(id);}
    return made;
  }
  // Boats, sails and everything else that moves, each painted once onto its own picture.
  props(list){
    for(const p of this.pieces.values())if(!p.herd)p.used=0;
    // Only one new kind is painted in a frame, unless the picture stands still.
    let fresh=0;this.short=false;
    for(const p of list){
      if(!this.pieces.has(p.name)){if(this.crowd.patient&&fresh++){this.short=true;continue;}const m=model();p.draw(m);
        // The things of a scene have plain colors. Painted at their corners they share two
        // materials, so a new one needs no picture and no new shader.
        if(p.corners){const two=this.corners??=[painted(false),painted(true)],parts=new Painter({unit:UNIT}).add(m,{corners:true,name:p.name});this.pieces.set(p.name,{parts:parts.map(g=>[geometry(g),two[g.two?1:0]]),copies:[],used:0});}else{
        const painter=new Painter({unit:UNIT,size:512,density:6}),parts=painter.add(m,{name:p.name}),atlas=painter.finish(),solid=[pictured(atlas,false),pictured(atlas,true)];this.pieces.set(p.name,{parts:parts.map(g=>[geometry(g),g.kind==='atlas'?solid[g.two?1:0]:g.kind==='leaf'?leaves():painted(g.two)]),copies:[],used:0});}}
      const piece=this.pieces.get(p.name);let copy=piece.copies[piece.used];
      if(!copy){copy=new THREE.Group();for(const [g,m] of piece.parts){const x=firm(new THREE.Mesh(g,m));x.castShadow=x.receiveShadow=true;copy.add(x);}piece.copies.push(copy);this.scene.add(copy);}
      piece.used++;copy.position.copy(metres(p.a,p.b,p.z));copy.rotation.y=-(p.angle||0);copy.scale.setScalar(p.size??1);
    }
    for(const p of this.pieces.values())if(!p.herd)p.copies.forEach((c,i)=>{c.visible=i<p.used;});
  }
  // Deer, each kind drawn all at once (herd.js).
  herd(antlers){
    const key=antlers?'stags':'does';if(this[key])return this[key];
    const h=this[key]=new Herd(this.scene,{poses:stags(antlers),unit:UNIT,material:coat,room:64,split:9});h.meshes.forEach(firm);return h;
  }
  animals(list){
    this.stags?.start();this.does?.start();
    // How the ground rises under an animal, over the length of its body.
    const ground=this.shown?.city.heightAt,slope=({a,b})=>{if(!ground)return [0,0];const e=5,bound=k=>Math.max(-.6,Math.min(.6,k));return [bound((ground(a+e,b)-ground(a-e,b))/(2*e)),bound((ground(a,b+e)-ground(a,b-e))/(2*e))];};
    for(const p of this.pieces.values())if(p.herd)p.used=0;
    for(const x of list){
      const name=x.name||'';
      if(/^deer/.test(name)){this.herd(/^deers/.test(name)).add(metres(x.a,x.b,x.z),x.angle||0,x.size||1,...gait(x),slope(x));continue;}
      const key='herd|'+name;
      if(!this.pieces.has(key)){const m=model();x.draw(m);const painter=new Painter({unit:UNIT}),parts=painter.add(m,{corners:true,name:key});this.pieces.set(key,{herd:true,parts:parts.map(g=>[geometry(g),g.kind==='leaf'?leaves():painted(g.two)]),copies:[],used:0});}
      const piece=this.pieces.get(key);let copy=piece.copies[piece.used];
      if(!copy){copy=new THREE.Group();for(const [g,m] of piece.parts){const y=firm(new THREE.Mesh(g,m));y.castShadow=y.receiveShadow=true;copy.add(y);}piece.copies.push(copy);this.scene.add(copy);}
      piece.used++;copy.position.copy(metres(x.a,x.b,x.z));copy.rotation.y=-(x.angle||0);copy.scale.setScalar(x.size||1);
    }
    for(const p of this.pieces.values())if(p.herd)p.copies.forEach((c,i)=>{c.visible=i<p.used;});
    this.stags?.finish();this.does?.finish();
  }
  // The canvas player's eye: the same place, height and lens, with the horizon where it was.
  // `settings.close` brings the eye down to the scene of an event, from 0 to 1.
  aim(cam,settings={},focus=null){
    const {camera,canvas,look}=this,W=canvas.width,H=canvas.height,narrow=canvas.clientWidth<=760,wide=settings.widthUnit??(narrow?620:1060),high=settings.heightUnit??(narrow?760:800),scale=Math.max(Math.min(W/wide,H/high),W/1680,H/1330)*look.zoom;
    const units=H/scale,center=settings.center??(narrow?.493:.464),[ea,eb,ez]=cam.eye;camera.position.copy(metres(ea,eb,ez));camera.rotation.set(look.tilt,cam.yaw+look.yaw,0,'YXZ');
    camera.fov=2*Math.atan(units/2/cam.focal)*180/Math.PI;camera.aspect=W/H;camera.far=16000;camera.near=1.5;
    // Where the horizon lies in the canvas picture, and so how far the lens slides.
    const horizon=H*center+cam.horizon*scale;const slide=(H/2-horizon)*(1-Math.min(1,Math.abs(look.tilt)*3)),near=focus?settings.close||0:0;
    if(near>0){
      // The eye stands before the scene, a little above it, on the line from the wide view, and
      // far enough away that all of it fits between the edges of the picture.
      const [fa,fb,fz]=focus.at,m=focus.tall/1.75,da=ea-fa,db=eb-fb,l=Math.hypot(da,db)||1,turned=Math.atan2(da,db),yaw=turned+(turned-cam.yaw>Math.PI?-2*Math.PI:turned-cam.yaw<-Math.PI?2*Math.PI:0),lens=36,half=Math.tan(lens*Math.PI/360),span=(settings.span??(narrow?1:.62))*camera.aspect;
      const away=Math.max(8.5,(focus.reach+.9)/(half*span),(focus.top+1.1)/half*.72)*m,lift=away*.3+1.1*m,mid=fz+Math.min(1.5,.55+focus.top*.28)*m,tilt=-Math.atan2(fz+lift-mid,away),to=metres(fa+da/l*away,fb+db/l*away,fz+lift);
      // It glides low along the way, and turns down only when it gets there.
      camera.position.lerp(to,near);camera.position.y+=Math.sin(near*Math.PI)*6;camera.rotation.set(look.tilt+(tilt-0)*near,cam.yaw+(yaw-cam.yaw)*near+look.yaw,0,'YXZ');camera.fov+=(lens/look.zoom-camera.fov)*near;camera.near=1.5-1.2*near;
      camera.setViewOffset(W,H,(settings.aside||0)*W*near,slide*(1-near)+H*.06*near,W,H);camera.updateMatrixWorld();
    }else{camera.setViewOffset(W,H,0,slide,W,H);camera.updateMatrixWorld();}
  }
  size(w,h){if(this.canvas.width!==w||this.canvas.height!==h)this.renderer.setSize(w,h,false);}
  // Whether what has its turn on `odd` pictures can keep its last one: only while the eye rests.
  // A picture of a stopped run is always drawn whole.
  resting(odd){return !!this.eye?.still&&this.eye.beat%2!==odd;}
  // Three.js draws a scene once for each turn of its own clock, which ticks with the screen.
  // The clock moves on here, so that two pictures drawn between two ticks aren't the same.
  render(run,time,settings={}){
    const take=this.arrange(run,time,settings),{matrixWorld:at,projectionMatrix:lens}=this.camera,was=this.eye??={at:new THREE.Matrix4(),lens:new THREE.Matrix4(),wide:0,high:0,beat:0};
    was.still=!settings.settled&&was.at.equals(at)&&was.lens.equals(lens)&&was.wide===this.canvas.width&&was.high===this.canvas.height;was.at.copy(at);was.lens.copy(lens);was.wide=this.canvas.width;was.high=this.canvas.height;was.beat++;
    this.renderer._nodes?.nodeFrame?.update();this.pipe.render();return take;
  }
  // Puts everything where it stands at a moment, ready to be drawn.
  arrange(run,time,settings={}){
    this.world=run.spec.world;const take=stageAt(run,time,settings),{v,city}=take,place=this.nearest(city,{run,time,settings}),look=lookOf(this.world),night=v.night,light=city.light,day=1-night,PI=Math.PI;
    this.shown=place;for(const p of this.places.values())p.group.visible=p===place||!!p.casting;
    // Some seasons have other parts, like bare trees or a snowman. Until theirs are ready the
    // last season's stand as they stood, since the two lists don't match.
    const same=place.parts.length===city.objects.length,objects=same?city.objects:place.city.objects;if(!same){take.levels=null;if(take.weather)take.weather={...take.weather,char:null,lean:null,torn:null};}
    // Houses rise floor by floor, and fields, walls and trees come and go.
    take.levels?.forEach((k,i)=>{const o=objects[i],part=place.parts[i];if(!part)return;part.visible=k>.02;if(o.grow){part.scale.y=Math.max(.02,Math.min(1,k));}});
    // Trees that a fire has burnt turn black, as on the canvas.
    const char=take.weather?.char;
    // Buildings lean and sway in a quake, and trees bend in the wind, about their base and
    // across the view, as the canvas tilts their pictures.
    const lean=take.weather?.lean,{toward}=city.cam,axis=new THREE.Vector3(-(toward?.[0]??0),0,-(toward?.[1]??1)).normalize(),turn=new THREE.Quaternion();
    const shaken=[];if(take.weather)take.weather.shaken=shaken;
    place.parts.forEach((part,i)=>{
      const l=lean?.get(i),angle=l?l.turn+Math.atan(l.skew):0;if(!angle){if(part.userData.leaned){part.userData.leaned=false;part.quaternion.identity();part.position.set(0,0,0);}return;}part.userData.leaned=true;
      const o=objects[i],[a0,b0,a1,b1]=o.area||[0,0,0,0],a=(a0+a1)/2,b=(b0+b1)/2,base=metres(a,b,o.base??city.floorAt?.(a,b)??0);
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
      const o=objects[i];if(!part.userData.leafy||o.tree||!(blown>0)||take.weather?.torn?.has(i)){if(part.userData.bent){part.userData.bent=false;part.matrixAutoUpdate=true;}return;}
      const [a0,b0,a1,b1]=o.area||[0,0,0,0],y0=metres(0,0,o.base??city.floorAt?.((a0+a1)/2,(b0+b1)/2)??0).y,sx=.62*1.7*blown,sz=.78*1.7*blown,c=1-.6*blown;
      part.userData.bent=true;part.matrixAutoUpdate=false;part.matrix.set(1,sx,0,-sx*y0, 0,c,0,y0*(1-c), 0,sz,1,-sz*y0, 0,0,0,1);part.matrixWorldNeedsUpdate=true;
    });
    const torn=take.weather?.torn,up=new THREE.Vector3(0,1,0);
    place.parts.forEach((part,i)=>{
      const t=torn?.get(i);if(!t){if(part.userData.torn){part.userData.torn=false;part.quaternion.identity();part.position.set(0,0,0);}return;}part.userData.torn=true;
      // How tall the part stands, measured once, so a hit building can sink into its own rubble.
      if(part.userData.tall===undefined){const box=new THREE.Box3();part.traverse(x=>{if(x.isMesh){x.geometry.computeBoundingBox();box.union(x.geometry.boundingBox);}});part.userData.tall=box.isEmpty()?0:box.max.y-box.min.y;}
      const o=objects[i],[a0,b0,a1,b1]=o.area||[0,0,0,0],a=(a0+a1)/2,b=(b0+b1)/2,base=metres(a,b,o.base??city.floorAt?.(a,b)??0),way=new THREE.Vector3(t.dir[0],0,t.dir[1]),hinge=new THREE.Vector3().crossVectors(up,way).normalize();
      const spin=(Math.sin(i*12.9898)*43758.5453)%1,angle=t.tree?Math.min(1,t.k*2.5)*(1.25+.25*spin):t.k*(.12+.1*Math.abs(spin));turn.setFromAxisAngle(hinge,angle);
      part.quaternion.copy(turn);part.position.copy(base).sub(base.clone().multiply(part.scale).applyQuaternion(turn));if(!t.tree)part.position.y-=t.k*Math.min(part.userData.tall*.55,metres(0,0,90).y);
    });
    place.parts.forEach((part,i)=>{const look=(char?.get(i)||0)>.5?'burnt':(torn?.get(i)?.k||0)>.35?'torn':'own';if((part.userData.look??'own')===look)return;part.userData.look=look;part.traverse(x=>{if(!x.isMesh)return;x.userData.own??=x.material;x.material=look==='burnt'?soot:look==='torn'?battered(x.userData.own):x.userData.own;});});
    const marked=i=>({burnt:BURNT,torn:TORN})[place.parts[i].userData.look]??WHOLE;place.grove?.stand(place.parts,marked);place.roots.stand(place.parts,marked);
    sky.night.value=night;sky.power.value=night+.3*day;glowing.value=night;clock.value=v.t;
    const dir=metres(light.dir[0]*600,light.dir[1]*600,light.dir[2]*600),mid=metres(60,-10,0);this.sun.position.copy(mid).add(dir.normalize().multiplyScalar(300));this.sun.target.position.copy(mid);sunWay.value.copy(dir).normalize();
    this.sun.color.setRGB(...light.sun);
    // In a world with a look of its own the sun leads and the sky only fills, so every ridge
    // and hollow shows its relief, as in a painted landscape.
    this.sun.intensity=PI*day*(.62+look.sun);// The sun's shadows are drawn anew every third frame. People and boats move too little in
    // between to show it, and it spares the graphics card a whole pass.
    const shadow=this.sun.shadow,fresh=place!==this.lit||settings.settled||take.weather;shadow.autoUpdate=false;this.turns=(this.turns||0)+1;if((day>.01||[...this.places.values()].some(p=>p.casting))&&(fresh||this.turns%3===0)){shadow.needsUpdate=true;this.casting();}this.lit=place;
    this.air.color.setRGB(...light.sky.map((x,i)=>x*day+light.moon[i]*1.4*night));this.air.groundColor.setRGB(...light.bounce.map((x,i)=>x*.8*day+light.moon[i]*.7*night));this.air.intensity=PI*(.8-.1*night-look.sky*day);this.moon.intensity=.3*night;
    const f=light.fog;haze.value.setRGB(...f.day.map((x,i)=>(x*day+f.night[i]*night)**2.1));this.glow.strength.value=.12+.3*night;
    // In such a world the air turns blue sooner, so ridge stands behind ridge.
    [hazeNear.value,hazeFar.value,hazeMost.value]=look.haze;this.glow.threshold.value=.9+2.6*day;
    // On its way out the eye still looks at the scene it leaves, also when the next one has begun.
    if(take.focus&&!settings.leaving||!this.seen)this.seen=take.focus;const scene=settings.leaving?this.seen||take.focus:take.focus||this.seen;
    this.aim(city.cam,settings,scene);this.weather.lit=take.flames;
    closeBy.value=scene?settings.close||0:0;
    this.lawn.show(scene?metres(...scene.at):null,place.grass,(x,z)=>city.heightAt(x*UNIT,z*UNIT)/UNIT,scene?settings.close||0:0,(scene?.tall||10.4)/10.4);
    // By night a scene close by is lit a little, as if by lamps behind the eye.
    const lamp=scene?(settings.close||0)*night:0;if(lamp){this.air.intensity+=PI*.58*lamp;this.moon.intensity+=.9*lamp;}
    // A disaster dims the sun and the sky, lightning lights everything for a moment, rain
    // and snow fall in front of the eye and the ground shakes the camera.
    const front=take.weather||(v.squall?squall(v,v.world==='wild'||!!city.climate?.light?.snow):undefined),w=this.weather.update(front,this.camera,v.t,v.env?.planet,day,city.light?.flood||null),dim=1-.6*w.storm;
    this.sun.intensity*=dim;this.air.intensity=this.air.intensity*(1-.35*w.storm)+w.flash*5;this.glow.strength.value+=w.flash*.8;haze.value.lerp(new THREE.Color(.42,.45,.48).multiplyScalar(.55+.45*day),w.storm*.6);
    this.openSky(look,{city,dir,day,night,gloom:front?.squall||0,flash:w.flash,time:v.t,close:scene?settings.close||0:0});
    // What the plants and the air need to know of the moment.
    season.time.value=v.t;season.day.value=day;season.wind.value=.3+swell.value*1.3;season.snow.value=light.snow?1:0;season.way.value.copy(sunWay.value);season.sun.value.copy(this.sun.color).multiplyScalar(this.sun.intensity/PI);
    const {mist:fogs=[0,1,4]}=look,damp=.12+.9*Math.max(0,1-Math.abs(dir.y)*3.2)+1.2*(front?.squall||0)+.35*night;mist.most.value=Math.min(.85,fogs[0]*damp);mist.top.value=fogs[1];mist.deep.value=fogs[2]*(1+.8*(front?.squall||0));mist.color.value.copy(haze.value).lerp(this.sun.color,.12*day).multiplyScalar(1.08);mist.sun.value.copy(season.sun.value).multiplyScalar(.12);
    this.rays?.set(season.sun.value,look.open?(look.rays||0)*day*(1-.75*(front?.squall||0))*(.3+.6*(settings.close||0)):0,look.open?fogs[2]*2:6,this.renderer);
    if(w.shake[0]||w.shake[1]){const k=.9/city.cam.focal;this.camera.rotateY(-w.shake[0]*k);this.camera.rotateX(w.shake[1]*k);this.camera.updateMatrixWorld();}
    const eye=this.camera.position,lens=this.canvas.height/2/Math.tan(this.camera.fov*Math.PI/360);
    const at=w=>({...w,id:w.exact??((w.id*5+3)%cast.length+cast.length)%cast.length,a:w.a*K/UNIT,b:w.b*K/UNIT,z:w.z*K/UNIT+FLOOR});
    // Walkers outdoors, and people at work behind a tower's windows.
    take.people=[...take.people.map(at),...take.walkers.map(w=>at({outfit:'village',...w}))];take.chairs=[];this.crowd.patient=!settings.settled;
    this.crowd.pose(take,([x,y,z])=>lens/Math.hypot(eye.x-x,eye.y-y-1,eye.z-z));this.props(take.props);this.animals(take.animals);
    // The alpine valley's foxes, rabbits, ducks and birds, which the run does not count.
    if(run.spec.world==='wild')this.critters.pose(city,v.t,{unit:UNIT,night});else this.critters.hide();place.clouds?.pose(v.t,{night});
    // Pictures still being painted take a few milliseconds of each frame.
    this.advance(settings.settled?40:6);this.crowd.work(4,mesh=>this.compiled(mesh));const end=performance.now()+(settings.settled?60:7);while(this.jobs.length&&performance.now()<end){const job=this.jobs[0];if(job.paint.next().done){job.ready=true;this.jobs.shift();}}
    return take;
  }
  // The light and the finish of a world whose look opens the sky, last of all, so that night,
  // weather and lightning have had their say. The others keep theirs.
  openSky(look,{city,dir,day,night,gloom,flash,time,close=0}){
    const {open:o,grade:g=FINISH}=look,on=!!o,k=on?gloom:0,tint=(u,a,b)=>u.value.setRGB(...a.map((x,i)=>x+(b[i]-x)*k));
    finish.color.value=g.color+(STORMY.color-g.color)*k;finish.depth.value=g.depth+(STORMY.depth-g.depth)*k;tint(finish.dark,g.dark,STORMY.dark);tint(finish.light,g.light,STORMY.light);
    mirror.value=on?1:0;nook.value=on?o.nook:0;sky.gloom.value=k;if(!on)return shut();
    if(this.first){this.firm.mask=1<<FIRM;this.shade.radius.value=this.shade.thickness.value=o.reach*(1-.87*close);}
    // Under storm clouds the sun hardly casts a shadow, and grey light comes from all around.
    const c=sky.cloud.value.setRGB(...(city.climate.light.snow?[.4,.45,.52]:[.24,.29,.34]));this.sun.intensity*=1-.82*k;this.air.color.lerp(c,k*.6);this.air.intensity*=o.fill*(1+1.1*k);
    haze.value.lerp(c.clone().multiplyScalar(1.15*day+.03),k*.85);hazeNear.value*=1-.5*k;hazeFar.value*=1-.4*k;hazeMost.value+=(.82-hazeMost.value)*k;
    openSky(this.air,{climate:city.climate,light:city.light,toward:dir,day,night,gloom:k,flash,warmth:o.warm,time});
  }
  // Gets the first picture ready while the page goes on moving: the place is made in steps,
  // and its shaders compile in the background before anything is drawn with them.
  async warm(run,time,settings,gone=()=>false){
    const {city}=stageAt(run,time,settings),rest=()=>new Promise(done=>{const c=new MessageChannel();c.port1.onmessage=()=>{c.port1.close();done();};c.port2.postMessage(0);});
    // The trial pictures below are small, so that the graphics card stays free for the page.
    const full=[this.canvas.width,this.canvas.height];this.size(Math.min(full[0],480),Math.min(full[1],270));
    this.world=run.spec.world;this.outfit(this.world,false);
    // A place of the same world may still be in the making, like Mars on the way to the Moon.
    while(!this.places.has(city.id)){this.prepare(city,{run,time,settings});while(this.advance(7)){if(gone())return false;await(this.making.work?rest():new Promise(done=>setTimeout(done,16)));}}
    const place=this.places.get(city.id);if(place&&place!==this.shown){await this.compile(place);await rest();}
    // The first moment, and those later in the run where something shows up for the first time:
    // a balloon, rain, a flood. Each is made ready now, behind the still picture.
    const moments=[],known=new Set(),calm={...settings,settled:false};
    for(let at=time,n=0;at<run.frames.length-.01&&moments.length<10;at+=.25){
      const {props=[],people=[],walkers=[],flames=[],weather,v}=stageAt(run,at,calm),kinds=[...props.map(p=>p.name),...[...people,...walkers].map(p=>p.prop?.kind||p.carry).filter(Boolean),...(weather?.list||[]).map(d=>'!'+d.id),weather?.blast?'!blast':'',weather?.bolt?'!bolt':'',v.squall?'!rain':'',weather?.fires?.length?'!fire':'',weather?.torn?.size?'!torn':'',weather?.meteors?.some(m=>m.after>=0)?'!crater':'',flames.length?'!flame':''];
      // A thing in someone's hands is quick to make later on, so only weather and disasters are
      // looked for beyond the first rounds.
      if(!moments.length||kinds.some(k=>!known.has(k)&&(k[0]==='!'||at<time+2)))moments.push(at);for(const k of kinds)known.add(k);if(++n%4===0)await rest();
    }
    // People and boats come one by one, then every shader, then the shadows a few at a time.
    const seen=new Set(),drawn=o=>o.isMesh||o.isLine||o.isSprite,key=o=>o.uuid+o.material.uuid,draw=()=>{this.sun.shadow.needsUpdate=true;this.renderer._nodes?.nodeFrame?.update();this.pipe.render();};
    for(const at of moments){
      if(gone()){this.held=false;this.size(...full);return false;}
      do{this.arrange(run,at,calm);await rest();while(this.crowd.work(7))await rest();}while(this.short);
      this.arrange(run,at,calm);this.held=true;const fresh=[];this.scene.traverseVisible(o=>{if(drawn(o)&&!seen.has(key(o))){seen.add(key(o));fresh.push(o);}});
      // All shaders of a moment at once: the graphics card makes several side by side.
      await this.main.compileAsync(this.renderer).catch(()=>{});await rest();
      for(const o of fresh)o.visible=false;let some=1;
      while(fresh.length){for(const o of fresh.splice(0,some))o.visible=true;const start=performance.now();draw();some=performance.now()-start<8?some*2:Math.max(1,some>>1);await rest();}
    }
    this.held=false;this.size(...full);this.outfit(this.world);
    this.render(run,time,calm);await new Promise(done=>setTimeout(done,60));return true;
  }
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
