// The open sky as a light, for an outdoor world whose look asks for it (looks.js). A lamp
// that only knows up from down leaves gloss and metal nothing to mirror. Here every surface
// sees the sky above it: a calm sea takes the color of the sky where its mirror points, a
// roof catches the horizon, and walls that face the sun are warmer than those behind.
// It is worked out from the climate's own colors and not read from a picture, so a change of
// season or weather costs nothing and no frame waits for a new map.
import * as THREE from 'three/webgpu';
import { Fn,If,clamp,dot,float,max,mix,pow,smoothstep,uniform,vec3 } from 'three/tsl';
import { noise,sky } from './surfaces.js';

const color=()=>uniform(new THREE.Color());
// high and low: the sky overhead and at the horizon, as a mirror shows them.
// fill and ground: what a matt surface gets from above and from below. warm: from the sun's side.
const heaven={high:color(),low:color(),fill:color(),ground:color(),warm:color(),sun:uniform(new THREE.Vector3(0,1,0)),time:uniform(0),on:uniform(0)};
// What a matt surface gets from the whole sky, by the way it faces.
const soft=way=>mix(heaven.ground,heaven.fill,clamp(way.y.mul(.5).add(.5),0,1)).add(heaven.warm.mul(pow(max(dot(way,heaven.sun),0),2)));
// The same for a material that takes no environment, such as leaves: nothing where no sky is open.
export const daylight=way=>soft(way).mul(heaven.on);
export const shut=()=>{heaven.on.value=0;};

// Clouds of a storm in a direction, from 0 in their dark bellies to 1 where light comes through.
export const billows=way=>{
  const far=float(1).div(max(way.y,0).add(.16)),x=way.x.mul(far),z=way.z.mul(far),t=heaven.time;
  return noise(x.mul(.9).add(t.mul(.05)),z.mul(1.3)).mul(.55).add(noise(x.mul(2.3).add(t.mul(.09)),z.mul(3.1).add(7)).mul(.3)).add(noise(x.mul(6.1).add(t.mul(.13)),z.mul(7.3).add(3)).mul(.15));
};

// How much they dim the sky there. On a clear day nobody works them out.
const veiled=Fn(([way])=>{const k=float(1).toVar();If(sky.gloom.greaterThan(.003),()=>{k.assign(mix(float(1),billows(way).mul(.9).add(.5),sky.gloom));});return k;});

// Three.js asks an environment for the light from one direction at one blur, 0 for a mirror
// and 1 for a matt surface.
class Skylight extends THREE.Node{
  static get type(){return 'Skylight';}
  // `dark` leaves mirrors dark, for water that brings its own picture of the scene. `matt`
  // has none at all, for earth and stone, and costs the least.
  constructor(kind=''){super('vec3');this.kind=kind;}
  setup(builder){
    const way=vec3(builder.context.getUV(this,builder)).toVar(),{high,low,ground}=heaven;if(this.kind==='matt')return soft(way);
    const blur=float(builder.context.getTextureLevel(this));if(this.kind==='dark')return soft(way).mul(smoothstep(.2,.65,blur));
    const open=mix(low,high,pow(clamp(way.y,0,1),.55)).mul(veiled(way)),mirror=mix(ground,open,smoothstep(-.06,.04,way.y));
    return mix(mirror,soft(way),smoothstep(.2,.65,blur));
  }
}
export const skylight=kind=>new Skylight(kind);

// Takes over the light of `air`, the lamp that stands for the sky in the other worlds, with
// everything that night, weather and lightning have already done to it.
export function open(air,{climate,light,toward,day,night,gloom,flash=0,warmth=.07,time=0}){
  const k=air.intensity/Math.PI,set=(u,f)=>u.value.setRGB(f(0),f(1),f(2)),dull=sky.cloud.value.toArray();heaven.on.value=1;
  heaven.fill.value.copy(air.color).multiplyScalar(k);heaven.ground.value.copy(air.groundColor).multiplyScalar(k);air.intensity=0;
  // Lightning lights the sky a little, as it does the clouds, and not the whole sea white.
  // By night the sky is palest at the horizon, where the last light and the moon's haze lie.
  const over=(c,lift,late)=>i=>(c[i]*(1-gloom)+dull[i]*lift*gloom)*day+climate.night[i]*late*(1-.5*gloom)*night+flash*[.07,.09,.12][i];
  set(heaven.high,over(climate.top,1,.8));set(heaven.low,over(climate.low,1.25,2.8));
  set(heaven.warm,i=>light.sun[i]*warmth*day*(1-gloom));heaven.sun.value.copy(toward).normalize();heaven.time.value=time;
}
