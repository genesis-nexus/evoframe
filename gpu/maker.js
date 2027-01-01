// Everything about a place that takes long and needs no graphics card: its models, the paint
// on them and the map of its mountains. It comes out as plain lists of numbers, so a worker
// can do it while the page goes on moving (workshop.js), or the page itself in steps.
import { model } from '../web/architect.js';
import { lookOf } from './looks.js';
import { mapping } from './peakmap.js';
import { Painter,pack } from './paint.js';
import { late } from './slices.js';
import { TUFTS } from './trees.js';

export const UNIT=10.4/1.75;
export const FLAT=new Set(['street','paving','grass']);
// Whether a triangle of the ground lies low and level, as streets and lawns do: those take
// the cheaper street shader (paved), and only slopes and high ground the rock shader (earth).
export function level(g,t){for(let j=0;j<3;j++){const i=g.I[t*3+j];if(g.N[i*3+2]<.985||g.P[i*3+2]>24)return false;}return true;}
// The flat surfaces of a model that lie on the ground and face the sky, by material.
export function lying(m){
  const up=new Set(),not=new Set();
  for(let t=0;t<m.M.length;t++){const x=m.M[t];if(!FLAT.has(x.kind)||not.has(x))continue;let ok=true;for(let j=0;j<3;j++){const i=m.I[t*3+j];if(m.N[i*3+2]<.9||m.P[i*3+2]>6)ok=false;}if(ok)up.add(x);else not.add(x);}
  for(const x of not)up.delete(x);return up;
}
// Places whose streets and lawns get a picture from above (groundmap.js).
const DETAILED=new Set(['city','metro','dystopia','orbit','office']);
export function* making(city,world,phone=false){
  const snow=city.light?.snow?[.78,.84,.92]:null,painter=new Painter({unit:UNIT,size:phone?2048:4096,snow}),land=new Painter({unit:UNIT,size:phone?2048:4096,snow}),ground=model();city.ground.draw(ground);
  // Buildings near the eye get more of the picture than those far away.
  const far=(a,b)=>Math.max(1,city.cam.away?.(a,b)||1),away=city.objects.map(o=>{const [a0,b0,a1,b1]=o.area||[0,0,0,0];return far((a0+a1)/2,(b0+b1)/2);}),middle=[...away].sort((p,q)=>p-q)[away.length>>1]||600,near=d=>Math.min(2.5,Math.max(.5,middle/d));
  // Ground, water, streets and lawns are painted at their corners. Buildings in the ground
  // model, as on the outskirts of a city, get a picture of their own. Tufts of grass stay apart,
  // because blades this thin take no soft shade (world.js).
  yield;const open=yield* painter.adding(ground,{corners:m=>FLAT.has(m.kind)||!!m.land,name:'ground',sort:(m,t,g)=>TUFTS.has(m)?'tuft':m.kind==='water'?'water':m.kind==='ground'||m.land?(level(g,t)?'level':'ground'):'',detail:(a,b)=>near(far(a,b))});
  // Trees are painted at their corners, like the woods, so that trunks keep the color of wood.
  // Lawns and paving laid flat on the ground are painted from above too (below), so each keeps
  // a mesh of its own.
  const detailed=DETAILED.has(world),models=[];for(const o of city.objects){const m=model();o.draw(m);models.push(m);if(late())yield;}
  const low=models.map(m=>detailed?lying(m):new Set());
  const objects=[];for(const [i,m] of models.entries())objects.push(yield* land.adding(m,{name:'o'+i,detail:near(away[i]),corners:x=>!!city.objects[i].tree||low[i].has(x),sort:x=>low[i].has(x)?'flat':''}));
  // Streets, paving and lawns around the place get a picture from above (groundmap.js), which
  // is painted last, once the place shows.
  const grounds=[null,null];
  if(detailed){
    let [a0,b0,a1,b1]=[1e9,1e9,-1e9,-1e9];for(const o of city.objects){const [p,q,r,t]=o.area;a0=Math.min(a0,p);b0=Math.min(b0,q);a1=Math.max(a1,r);b1=Math.max(b1,t);}
    const [ea,eb]=city.cam.eye;a0=Math.max(Math.min(a0,ea)-40,ea-1700);a1=Math.min(Math.max(a1,ea)+40,ea+1700);b0=Math.max(Math.min(b0,eb)-40,eb-1700);b1=Math.min(Math.max(b1,eb)+40,eb+1700);
    if(a1>a0&&b1>b0){
      const size=phone?1024:1536,kinds=new Set([...FLAT,'ground']);
      grounds[0]={list:[{m:ground,keep:x=>kinds.has(x.kind)||!!x.land}],area:[a0,b0,a1,b1],size,snow:!!snow};
      // Objects come and go, so what lies on the ground gets a picture apart from the ground's.
      const own=models.map((m,i)=>({m,keep:x=>low[i].has(x)})).filter((x,i)=>low[i].size);
      if(own.length){let [p0,q0,p1,q1]=[1e9,1e9,-1e9,-1e9];for(const {m} of own)for(let j=0;j<m.P.length;j+=3){p0=Math.min(p0,m.P[j]);q0=Math.min(q0,m.P[j+1]);p1=Math.max(p1,m.P[j]);q1=Math.max(q1,m.P[j+1]);}
        p0=Math.max(p0,a0);q0=Math.max(q0,b0);p1=Math.min(p1,a1);q1=Math.min(q1,b1);
        if(p1>p0&&q1>q0){grounds[1]={list:own,area:[p0,q0,p1,q1],size:Math.round(size*Math.max(p1-p0,q1-q0)/Math.max(a1-a0,b1-b0)),snow:!!snow};}}
    }
  }
  const pictures=[];for(const p of [painter,land])pictures.push(p.empty?null:yield* p.painting());
  const height=city.heightAt||city.floorAt,peaks=lookOf(world).peaks&&height?yield* mapping(height):null;
  const packed=[];for(const list of objects){packed.push(list.map(pack));if(late())yield;}
  return {open:open.map(pack),objects:packed,pictures,peaks,grounds};
}
