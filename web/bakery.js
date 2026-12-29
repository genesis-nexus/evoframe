import { clear,model,picture,site,skyline } from './architect.js';

// Turns the plan of a place into pictures: every object is modeled, lit and drawn once.
// The work runs in small steps, in this page or in a worker.
export const sheet=(ctx,w,h)=>typeof OffscreenCanvas==='function'?new OffscreenCanvas(w,h):typeof document==='object'?Object.assign(document.createElement('canvas'),{width:w,height:h}):new ctx.canvas.constructor(w,h);
// A finished picture never changes again, and a browser draws a bitmap faster than a canvas.
export const fix=c=>c.transferToImageBitmap?c.transferToImageBitmap():c;
export function picturePaper(ctx,w,h,data){
  const c=sheet(ctx,w,h),brush=c.getContext('2d'),image=brush.createImageData(w,h);image.data.set(data);brush.putImageData(image,0,0);return fix(c);
}
export const develop=(ctx,p)=>{
  if(!p)return {empty:true};
  let lit=false;for(let i=3;i<p.glow.length&&!lit;i+=16)lit=p.glow[i]>3;
  return {x:p.x,y:p.y,w:p.w/p.scale,h:p.h/p.scale,day:picturePaper(ctx,p.w,p.h,p.day),dark:picturePaper(ctx,p.w,p.h,p.dark),glow:lit?picturePaper(ctx,p.w,p.h,p.glow):null};
};
// A scene registers its plan by name, so that a worker can follow the same plan.
const plans=new Map();
export const plan=(name,make)=>{plans.set(name,make);return (...args)=>({name,args});};
export function assemble({name,args}){const p=plans.get(name)(...args);return {light:clear,half:262,turn:0,y:0,...p,objects:arrange(p.objects,p.cam)};}
// Objects behind come first. Floor areas never overlap, except where one is raised.
// Of two objects with a wall between them, the one on the viewer's side is in front.
const away=[1e9,1e9];
export const behind=(p,q,eye=away)=>{
  if(p[3]<=q[1]+.01)return eye[1]>p[3];if(q[3]<=p[1]+.01)return eye[1]<=q[3];
  if(p[2]<=q[0]+.01)return eye[0]>p[2];if(q[2]<=p[0]+.01)return eye[0]<=q[2];
  return p[4]<q[4];
};
export const span=(p,cam)=>{if(!cam?.eye)return [p[0]-p[3],p[2]-p[1]];const x=[cam.x(p[0],p[1]),cam.x(p[0],p[3]),cam.x(p[2],p[1]),cam.x(p[2],p[3])];return [Math.min(...x),Math.max(...x)];};
export const meet=(p,q)=>p[0]<q[1]&&q[0]<p[1];
export const reach=(cam,a,b)=>cam?.eye?-cam.away(a,b):a+b;
export function arrange(objects,cam){
  const n=objects.length,eye=cam?.eye,spans=objects.map(o=>span(o.area,cam)),state=new Uint8Array(n),out=[];
  const before=objects.map((o,i)=>objects.flatMap((p,j)=>i!==j&&meet(spans[i],spans[j])&&behind(p.area,o.area,eye)&&!behind(o.area,p.area,eye)?[j]:[]));
  const visit=i=>{if(state[i])return;state[i]=1;before[i].forEach(visit);out.push(objects[i]);};
  objects.map((o,i)=>[reach(cam,(o.area[0]+o.area[2])/2,(o.area[1]+o.area[3])/2),i]).sort((a,b)=>a[0]-b[0]).forEach(([,i])=>visit(i));
  out.forEach((o,i)=>{o.rank=i+1;o.span=span(o.area,cam);});
  return out;
}
// A draughtsman collects the objects of a city. `area` is [a0,b0,a1,b1,z] on the floor.
export function draughtsman(){
  const objects=[];
  return {objects,put(area,draw,more={}){objects.push({area:[...area.slice(0,4),area[4]??0],draw,...more});return objects.at(-1);}};
}
export function* light(city){
  const solid=[city.ground,...city.objects.filter(o=>!o.grow)];
  for(const o of [city.ground,...city.objects]){o.m=model();o.draw(o.m);yield;}
  const lit=yield* site(solid.map(o=>o.m),city.half,{cast:solid.map(o=>!o.soft&&!o.distant),...city.survey,veils:(city.veils||[]).map(draw=>{const m=model();draw(m);return m;})});
  solid.forEach((o,i)=>{o.part=lit.parts[i];o.lit=lit;o.m=null;});
  for(const o of city.objects.filter(o=>o.grow)){const own=yield* site([o.m],city.half,{...city.survey,around:lit});o.part=own.parts[0];o.lit=own;o.m=null;yield;}
  city.lit=lit;
}
// Every object has a coarse picture of its whole shape and a sharp one of the part in
// view. The view is widened a little, so that a small pan needs nothing new.
// The coarse one ends where the camera can never go.
const BOUNDS=[-900,-780,900,780];
export function* shoot(city,ctx,scale,frame){
  const crop=frame||(city.cam?.eye?BOUNDS:null);
  // Where things sway, the ground behind them must be complete.
  const all=[city.ground,...city.objects],front=city.light.loose?null:yield* skyline(all.filter(o=>!o.grow&&!o.soft).map(o=>o.part),scale,city.cam,crop,city.light.flood?.z);
  for(const o of all){
    if(frame?o.sharp?.turn===city.turn:o.rough)continue;
    const p=yield* picture(o.part,o.lit,scale,city.light,o.grow?null:front,city.cam,crop,o===city.ground),shot=develop(ctx,p);
    if(frame){shot.turn=city.turn;o.sharp=shot;}else o.rough=shot;
    yield o;
  }
}
