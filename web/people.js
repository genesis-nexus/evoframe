import { clamp } from '../src/scenario.js';
import { cast,dress } from './cast.js';
import { aim,reset,paint,redraw,occluder,daylight,detail,PER_METRE } from './raster.js';
import { skeleton,figure,chairMesh } from './body.js';
import { STRIDE,stand,walk,wave,celebrate,argue,talkStanding,chores,sit,deskPose,meetingPose,expression,blend } from './motion.js';

// Headings are measured from the right of the screen, away from the viewer.
export const toward=(dx,dy)=>Math.atan2(-dy/.49,dx);
// The same for the two floor axes in art.js, plus a floor point in metres for lights.
export const along=(a,b)=>Math.atan2(-a-b,a-b);
export const spot=(a,b,z)=>[(a-b)/PER_METRE,-(a+b)/PER_METRE,z/(PER_METRE*.8717)];
export const METRE=PER_METRE*Math.SQRT1_2;
const levelOf=b=>detail(Math.min(b.live?.cap||260,Math.abs(b.ctx.getTransform().a)*PER_METRE));
// Skip figures whose body and shadow both fall outside the canvas.
function hidden(b){
  const {a,e,f}=b.ctx.getTransform(),m=Math.abs(a)*PER_METRE,{width,height}=b.ctx.canvas;
  return e+2.6*m<0||e-1.4*m>width||f+m<0||f-2.3*m>height;
}
export function perform(id,t,o){
  const {action='stand',mood,phase=0,pace=1,carry,active=0,stressed}=o;
  if(action==='desk')return deskPose(id,t,mood,stressed,o.moment);
  if(action==='meeting')return meetingPose(t,id,{mood,active,look:o.look});
  if(action==='present')return talkStanding(t,id,{mood,active,point:o.point});
  if(action==='walk'){
    const p=walk(phase,id,{mood,pace,carry});return o.wave>0?wave(p,t,o.wave):p;
  }
  if(action==='cheer')return celebrate(t,id,{mood});
  if(Object.hasOwn(chores,action))return chores[action](t,id,mood);
  if(action==='debate')return argue(t,id,{mood,active});
  if(action==='talk')return talkStanding(t,id,{mood,active});
  return action==='sit'?sit(t,id,mood):stand(t,id,mood);
}
// A player may let each figure's image serve for one more frame while it plays, so
// half the figures renew each time. `live` holds the longest age in seconds and a cap
// on resolution. Films, scrubbing and tests always draw every figure in full.
const pools=new WeakMap();
function slot(b,t,key,still=false,name){
  if(!b.live&&!name)return null;
  if(!pools.has(b.ctx.canvas))pools.set(b.ctx.canvas,[]);
  const pool=pools.get(b.ctx.canvas),i=name??b.live.count++,s=pool[i]??={},{a,e,f}=b.ctx.getTransform(),near=still?.3:.6;
  // A shared image is drawn once per frame and then repeated at other positions.
  if(name&&s.frame===b)return {...s,fresh:true};
  s.frame=b;
  s.fresh=!!b.live&&s.key===key&&(still||!s.reused&&Math.abs(t-s.t)<b.live.hold)&&Math.abs(a/s.a-1)<.002&&Math.abs(e-s.e)<near&&Math.abs(f-s.f)<near;
  if(!s.fresh)Object.assign(s,{key,a,e,f,t,odd:s.key===key?false:i&1});
  s.reused=s.fresh||!!s.odd;
  return s;
}
// An empty chair. `block` lists scenery that may stand in front of it.
export function chair(b,x,y,heading,{swivel=0,block=[],light=daylight,size=1,sight}={}){
  b.at(x,y,size,()=>{
    const store=slot(b,0,b.live&&['chair',heading,swivel,block.join(),light.key[0].toFixed(2)].join('|'),true);
    if(hidden(b)){if(store)store.key=null;return;}
    if(store?.fresh)return redraw(b.ctx,store);
    if(store)store.cap=b.live?.cap;
    if(sight)aim(...sight);reset();block.forEach(occluder);chairMesh(levelOf(b),swivel,0,heading);paint(b.ctx,light,store||undefined);if(sight)aim();
  });
}
export function coworker(b,x,y,index,t,options={}){
  const {size=1,mood=73,coat,hat=false,outfit,heading=0,seat=false,block=[],light=daylight,prop,shadow,action,carry,moment,share,sight}=options;
  const id=((index%cast.length)+cast.length)%cast.length;
  b.at(x,y,size,()=>{
    const store=slot(b,t,(b.live||share)&&[id,size,mood.toFixed(1),coat,hat,outfit,action,carry,moment?.name,prop?.kind,block.join(),light.key[0].toFixed(2)].join('|'),false,share);
    if(hidden(b)){if(store)store.key=null;return;}
    if(store?.fresh)return redraw(b.ctx,store);
    if(store)store.cap=b.live?.cap;
    const kit=dress(id,coat,outfit),pose=perform(id,t,{...options,mood}),level=levelOf(b);
    const face=expression(t,id,mood,pose.talk??(action==='present'||action==='talk'?(options.active||0)*.8:0)),k=pose.k??1,own=pose.mood||{};
    for(const key in face){
      const v=own[key];kit.mood[key]=v===undefined?face[key]:key==='lid'?face.lid*(1-k+k*v):blend(face[key],v,k*.8);
    }
    // Eyes and mouth grow a little when a face covers only a few pixels.
    kit.mood.scale=level===0?1.45:level===1?1.22:1;
    if(sight)aim(...sight);reset();block.forEach(occluder);
    if(seat)chairMesh(level,pose.swivel||0,pose.recline||0,heading);
    const sk=skeleton(pose,kit.look,heading),thing=prop||(carry?{kind:carry,hand:carry==='laptop'?0:1}:null),held=thing?.kind==='mug'&&pose.tilt?{...thing,up:[-.55*pose.tilt,0,1]}:thing;
    figure(kit,sk,level,{hat,prop:held});
    paint(b.ctx,shadow===undefined?light:{...light,shadow},store||undefined);if(sight)aim();
  });
}
// People in the open worlds. The direction is 1 for left and -1 for right, unless
// the caller supplies a heading. A size of 1 stands about 17 drawing units tall.
export const STATURE=.226;
// Gait cycles over a distance in drawing units, for a figure drawn at this size.
export const strides=(distance,size)=>distance/(size*PER_METRE*STRIDE);
export function passerby(b,x,y,s,t,coat,hat,dir=1,index=10,more={}){
  const id=more.exact??((index*5+3)%cast.length+cast.length)%cast.length,heading=more.heading??(dir>0?Math.PI+.35:-.35);
  coworker(b,x,y,id,t,{action:'walk',phase:t*.9,outfit:'village',coat,hat,size:s*STATURE,heading,light:b.sun||daylight,...more});
}
// Follows a path that swings between two ends. `swing` is its angle, `from` and `to`
// are screen points and `s` the figure size. Walkers slow down, turn around and go back.
export function stroll(from,to,swing,s){
  const [x0,y0]=from,[x1,y1]=to,k=.5+.5*Math.sin(swing),speed=Math.cos(swing);
  const length=Math.hypot(x1-x0,(y1-y0)/.49)/(s*STATURE*PER_METRE*STRIDE);
  const ahead=clamp((speed+.2)/.4,0,1),turn=ahead*ahead*(3-2*ahead);
  return {x:x0+(x1-x0)*k,y:y0+(y1-y0)*k,heading:toward(x1-x0,y1-y0)+Math.PI*(1-turn),
    phase:(speed>=0?k:2-k)*length,pace:Math.min(1,Math.abs(speed)*2.4)};
}
