// Everything about a place that takes long and needs no graphics card: its models, the paint
// on them and the map of its mountains. It comes out as plain lists of numbers, so a worker
// can do it while the page goes on moving (workshop.js), or the page itself in steps.
import { S,W,chance,model,rgb } from '../web/architect.js';
import { lookOf } from './looks.js';
import { mapping } from './peakmap.js';
import { Painter,pack } from './paint.js';
import { late } from './slices.js';
import { TUFTS } from './trees.js';
import { BLADE,SEED } from './forest.js';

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
// Trees and shrubs as plain numbers: kind, a, b, height, size, color, seed, detail and the
// object they belong to, or -1 for those of the ground.
function rooted(lists){
  const all=lists.flatMap(([list,i])=>list.map(([kind,a,b,z,s,color,seed,lod])=>[kind,a,b,z,s,...rgb(color),seed,lod,i])),out=new Float32Array(all.length*SEED);all.forEach((p,i)=>out.set(p,i*SEED));return out;
}
// A meadow: where each tuft of grass stands, its size and the color of the ground below it, so
// the grass is never seen to begin. None grows on paths, sand, rock, water or under a house.
// The count of those near the eye comes first. Under snow only a few dry stalks look out.
function* meadow(ground,city,world,phone){
  const {cam}=city,height=city.heightAt||city.floorAt,look=lookOf(world),snow=!!city.light?.snow,t=ground.M.findIndex(m=>m.kind==='ground');if(!look.turf||!height||t<0)return null;
  const mat=ground.M[t],info=ground.faces[ground.F[t]],many=Math.round(look.turf*(phone?.35:1)*(snow?.12:1)),list=[],built=city.objects.filter(o=>!o.tree&&o.area).map(o=>o.area),CELL=24,grid=new Map();
  for(const r of built)for(let i=Math.floor(r[0]/CELL);i<=Math.floor(r[2]/CELL);i++)for(let j=Math.floor(r[1]/CELL);j<=Math.floor(r[3]/CELL);j++){const k=i+','+j;if(!grid.has(k))grid.set(k,[]);grid.get(k).push(r);}
  let near=0;for(let i=0;i<many;i++){
    if(i%64===0&&late())yield;
    // Evenly over the picture, so more to the metre close to the eye.
    const q=120*(1150/120)**((i+.5)/many),[a,b]=cam.floor((chance(i,61)*.996+chance(61,i)*.004-.5)*2*(q*.9+30),q*(1+chance(i*3,7)*.012)),z=height(a,b);
    if(z<1.8||z>150||grid.get(Math.floor(a/CELL)+','+Math.floor(b/CELL))?.some(([x,y,X,Y])=>a>x&&a<X&&b>y&&b<Y))continue;
    const e=1.5,gx=(height(a+e,b)-z)/e,gy=(height(a,b+e)-z)/e,nz=1/Math.hypot(gx,gy,1);if(nz<.8)continue;
    S.r=S.g=S.b=0;S.occ=1;S.gloss=0;W.nz=nz;W.far=2400;mat.paint(a,b,info[0],info[1],info[2],info[3],mat,a,b,z);const {r,g,b:c}=S;
    if(!look.dry&&!(g>r*.94&&g>c*1.35||g>r*.72&&g>c*2))continue;
    const k=(.72+q/620)*(.75+chance(i,67)*.6),v=.82+chance(67,i)*.36;if(q<230)near++;
    list.push(a/UNIT,z/UNIT-.03,b/UNIT,k*(snow?.5:.4),...(snow?[.34*v,.29*v,.16*v]:[r*v*(.9+chance(i,71)*.24),g*v,c*v]),chance(71,i));
  }
  return {blades:Float32Array.from(list),near};
}
// Places whose streets and lawns get a picture from above (groundmap.js).
const DETAILED=new Set(['city','metro','dystopia','orbit','office']);
export function* making(city,world,phone=false){
  const snow=city.light?.snow?[.78,.84,.92]:null,painter=new Painter({unit:UNIT,size:phone?2048:4096,snow}),land=new Painter({unit:UNIT,size:phone?2048:4096,snow}),ground=model();ground.planted=[];city.ground.draw(ground);
  // Buildings near the eye get more of the picture than those far away.
  const far=(a,b)=>Math.max(1,city.cam.away?.(a,b)||1),away=city.objects.map(o=>{const [a0,b0,a1,b1]=o.area||[0,0,0,0];return far((a0+a1)/2,(b0+b1)/2);}),middle=[...away].sort((p,q)=>p-q)[away.length>>1]||600,near=d=>Math.min(2.5,Math.max(.5,middle/d));
  // Ground, water, streets and lawns are painted at their corners. Buildings in the ground
  // model, as on the outskirts of a city, get a picture of their own. Tufts of grass stay apart,
  // because blades this thin take no soft shade (world.js).
  yield;const open=yield* painter.adding(ground,{corners:m=>FLAT.has(m.kind)||!!m.land,name:'ground',sort:(m,t,g)=>TUFTS.has(m)?'tuft':m.kind==='water'?'water':m.kind==='ground'||m.land?(level(g,t)?'level':'ground'):'',detail:(a,b)=>near(far(a,b))});
  // Trees are painted at their corners, like the woods, so that trunks keep the color of wood.
  // Lawns and paving laid flat on the ground are painted from above too (below), so each keeps
  // a mesh of its own.
  const detailed=DETAILED.has(world),models=[];for(const o of city.objects){const m=model();m.planted=[];o.draw(m);models.push(m);if(late())yield;}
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
  const plants=rooted([[ground.planted,-1],...models.map((m,i)=>[m.planted,i])]),grass=yield* meadow(ground,city,world,phone);
  const packed=[];for(const list of objects){packed.push(list.map(pack));if(late())yield;}
  return {open:open.map(pack),objects:packed,pictures,peaks,grounds,plants,grass};
}
