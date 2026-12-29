import { level,small } from './architect.js';
import { PER_METRE } from './raster.js';
import { STRIDE } from './motion.js';
import { drawProp,place,prop } from './cityscape.js';
import { alpha } from './skyline.js';
import { clamp } from '../src/scenario.js';

// Everything that moves in a panorama: people and small models that stand on the
// ground, shrink with distance and take the light of the place.
const STANDS=17;
// Strides that a figure of this height needs for a distance on the floor.
export const paces=(distance,tall)=>distance/(tall*(STRIDE*PER_METRE*.226/STANDS));
export function stage(b,v,city,c,{show,sunAt},ground=()=>0){
  const {cam}=city,{night}=v,flood=city.light.flood?.z??-1e9,[ra,rb]=cam.right,[ta,tb]=cam.toward,{sun,sky,bounce,dir}=c.light,d=1-night,cast=dir&&[dir[0],-dir[1],dir[2]],{width}=b.ctx.canvas,{a:S,e:X0}=b.ctx.getTransform();
  // Boats rise with flood water. People and cars have left the ground that it covers.
  city.floorAt=ground;const deep=(a,q,z)=>flood>z+1.5&&!(z<0||ground(a,q)<-.5);
  const props=city.props??={...small,dir:city.light.dir,sun,sky,bounce,zenith:c.light.zenith,horizon:c.light.horizon,moon:c.light.moon,lamp:[.03,.018,.01],spill:[[0,0,0],[0,0,0],[0,0,0]]};
  const lights=[0,1].map(k=>({dir:cast,key:sun.map((x,i)=>x*(.2+.36*k)*d+[.16,.19,.32][i]*night),sky:sky.map((x,i)=>x*.85*d+[.16,.2,.36][i]*night),ground:bounce.map((x,i)=>x*.62*d+[.34,.22,.13][i]*night),rim:sky.map((x,i)=>x*.5*d+[.6,.42,.38][i]*night),shadow:.14+.26*k*d+.05*night}));
  const zoom=(a,q)=>cam.focal/cam.away(a,q),seen=x=>x*S+X0>-90&&x*S+X0<width+90;
  // How the eye sees a floor point: the sine of its pitch and its direction.
  const sight=(a,q,z=0)=>{const x=cam.eye[0]-a,y=cam.eye[1]-q,l=Math.hypot(x,y),h=cam.eye[2]-z;return [Math.round(h/Math.hypot(l,h)*100)/100,Math.atan2(x,y)];};
  const facing=(da,db,a,q)=>{if(a===undefined)return Math.atan2(-(da*ta+db*tb),da*ra+db*rb);const y=sight(a,q)[1],c=Math.cos(y),s=Math.sin(y);return Math.atan2(-(da*s+db*c),da*c-db*s);};
  // `tall` is the height of an adult in floor units.
  const person=(a,q,id,{tall=10.4,z,coat=null,hat=false,...more}={})=>{
    const k=zoom(a,q),h=z??ground(a,q),[x,y]=place(city,a,q,h);if(!(k>0)||!seen(x)||flood>h+2)return;
    show(a,q,()=>{b.sun=lights[sunAt(a,q,h+4)>.5?1:0];b.person(x,y,tall*k/STANDS,v.t+id,coat,hat,1,id,{sight:sight(a,q,h+tall*.5),...more});},{r:1.4,z:h});
  };
  // Walks to and fro between two floor points. `swing` is an angle.
  const walk=(p,q,id,swing,more={})=>{
    const k=.5+.5*Math.sin(swing),speed=Math.cos(swing),da=q[0]-p[0],db=q[1]-p[1],e=clamp((speed+.2)/.4,0,1),turn=e*e*(3-2*e),tall=more.tall??10.4,len=Math.hypot(da,db);
    // One stride covers the same share of the figure's height at every distance.
    const cycles=paces(len,tall),x=p[0]+da*k,y=p[1]+db*k;
    person(x,y,id,{heading:facing(da,db,x,y)+Math.PI*(1-turn),phase:(speed>=0?k:2-k)*cycles,pace:Math.min(1,Math.abs(speed)*2.4),...more});
  };
  const thing=(name,draw,a,q,{angle=0,z,turns=16,size=1,shade=0,r=4,power=1,lift=0,sun,cam:lens=side(cam)}={})=>{
    let h=z??ground(a,q);if(deep(a,q,h))return;h=Math.max(h,flood);const k=zoom(a,q)*size,[x,y]=place(city,a,q,h+lift);if(!(k>0)||!seen(x))return;
    show(a,q,()=>{if(shade)b.glow(x-1.2*k,y+.4*k,shade*k,shade*.42*k,alpha('#0a0f18',.44*(1-night*.5)));drawProp(b,prop(b,name,draw,angle,turns,{cam:lens,size:k,light:props}),x,y,{night,size:k,power,sun:sun??sunAt(a,q,h+lift+5)});},{r,z:h+lift});
  };
  // Draws a model at once, at a screen point, for parts of something that already stands.
  const print=(name,draw,x,y,k,{angle=0,turns=1,sun=1}={})=>drawProp(b,prop(b,name,draw,angle,turns,{cam:side(cam),size:k,light:props}),x,y,{night,size:k,sun});
  return city.actors={person,walk,thing,print,zoom,facing,sight,props,wet:(a,q,z=ground(a,q))=>flood>z+1.5};
}
// Small models use a parallel view from the direction of the eye.
const sides=new Map();
export function side(cam){
  if(!sides.has(cam)){const mid=cam.focal*cam.eye[2]/Math.max(60,30-cam.horizon),pitch=Math.atan(cam.eye[2]/mid);sides.set(cam,level(pitch,cam.yaw));}
  return sides.get(cam);
}
