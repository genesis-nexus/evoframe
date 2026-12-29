import { S,chance,noise,paintS,panorama,rgb,surface } from './architect.js';
import { M,chamfer,foliage,ring } from './blocks.js';
import { bloom,compose,draughtsman,place,plan,raise } from './cityscape.js';
import { climateOf,lightOf } from './climate.js';
import { glitter,heavens,openWater } from './landscape.js';
import { inland,terrain,town } from './harbor.js';
import { firmament } from './wilds.js';
import { stage } from './stage.js';
import { alpha } from './skyline.js';

// An OpenEvolve trace as a square of towers in the harbor town after dark. Each tower
// records a proposal, its height follows the score, and arcs lead back to its parent.
const PITCH=78,SPAN=310,cam=panorama([474,474,250],880,-232,Math.PI/4),tones=['#6edbd5','#9b9cff','#ffb75a','#fb8ea4'];
const spot=i=>[(i%7-3)*PITCH,(Math.floor(i/7)-2)*PITCH];
const design=plan('evolution',(c,season)=>{
  const d=draughtsman(),light={...lightOf(c,cam),lamp:[.2,.115,.055],spill:[[.1,.16,.3],[.05,.2,.24],[.2,.1,.24]]},base=rgb('#1b2433'),seam=rgb('#7fc6d8');
  const floor=surface('mirror','#1b2433',{bare:true,paint(u,v,L,H,q,s,o,a,b){
    const x=Math.abs((((a+PITCH/2)%PITCH)+PITCH)%PITCH-PITCH/2),y=Math.abs((((b+PITCH/2)%PITCH)+PITCH)%PITCH-PITCH/2),e=Math.min(PITCH/2-x,PITCH/2-y),r=Math.hypot(a,b),n=noise(a*.3,b*.3);
    paintS(base,.8+.4*n+.2*chance(a/13,b/13));S.gloss=.8;S.mirror=.55;S.nu=(noise(a*.12,b*.12)-.5)*.012;S.nv=(noise(b*.12+9,a*.12)-.5)*.012;
    if(((a+990)%13)<.3||((b+990)%13)<.3)paintS(base,.5);if(e<.7){paintS(seam,.7);const g=.5+.5*Math.exp(-r/260);S.er=seam[0]*g;S.eg=seam[1]*g;S.eb=seam[2]*g;S.mirror=0;}
  }}),steps=surface('plain','#8d98a6',{grain:.1});
  const ground=draughtsman().put([-9000,-9000,SPAN,SPAN],m=>{
    town(m,cam,c,foliage[season],{near:220,free:(a,b)=>Math.abs(a)<372&&Math.abs(b)<372||a+b>420,low:(a,b)=>40+.5*Math.max(0,Math.hypot(a,b)-300)});
    m.prism(chamfer(0,0,SPAN+14,SPAN+14,30),0,2.4,steps,{});m.prism(chamfer(0,0,SPAN+6,SPAN+6,26),2.4,4.8,steps,{cap:false});
    for(let x=-SPAN;x<SPAN;x+=20)for(let y=-SPAN;y<SPAN;y+=20)m.quad([x,y,5],[x+20,y,5],[x+20,y+20,5],[x,y+20,5],floor,{size:20,n:[0,0,1]});
    for(let i=0;i<35;i++){const [a,b]=spot(i);m.turned(a,b,5,[[25,0],[25,1],[23.4,1.6]],steps,{sides:36});m.cap(ring(a,b,23.4,36),6.6,M.dark);m.turned(a,b,6.6,[[22.6,0],[22.6,.3],[21.6,.3]],halo,{sides:36});}
  });
  for(const s of [-1,1])for(let i=0;i<9;i++){const p=-SPAN+10+i*(SPAN*2-20)/8;for(const [a,b] of [[p,s*(SPAN+1)],[s*(SPAN+1),p]])if(cam.away(a,b)>250)d.put([a-1.4,b-1.4,a+1.4,b+1.4,5],m=>{m.box(a,b,4.8,1,1,7,M.dark);m.box(a,b,11.8,1.2,1.2,1.4,M.bulb);});}
  return {ground,objects:d.objects,half:640,y:0,cam,light,survey:{sun:light.dir,cell:5,fine:1200,close:[0,0,440]}};
});
const halo=surface('glow','#7fd6e8',{glow:.8});
// A slender tower with setbacks. Its glass and its crown carry the color of an island.
const glass=tones.map(tint=>surface('curtain','#8fa2b4',{tint,metal:'#c3d0da',lit:.42,glow:.62,floor:5,bay:3.6,signs:false})),crown=tones.map(c=>surface('glow',c,{glow:1.5})),fresh=surface('curtain','#cfe0a0',{tint:'#9fd63a',metal:'#eaffc0',lit:.8,glow:.8,floor:5,bay:3.6,signs:false}),lime=surface('glow','#d8ff70',{glow:2});
const spire=(kind,tall)=>m=>{
  const wall=kind<0?fresh:glass[kind],top=kind<0?lime:crown[kind],n=tall>90?3:tall>45?2:1;let z=0,w=16;
  for(let i=0;i<n;i++){const h=tall*[[1],[.62,.38],[.5,.3,.2]][n-1][i];m.prism(chamfer(0,0,w,w,w*.26),z+11,z+11+h,wall,{seed:i*3+kind+2,top:M.slate});z+=h;m.ledge(chamfer(0,0,w,w,w*.26),z+10.4,[[0,0],[.7,.2],[.7,1.2],[0,1.4]],top);w*=.76;}
  m.turned(0,0,z+11,[[w*.7,0],[w*.4,3],[.4,5],[.3,12],[0,12]],M.steel,{sides:12});m.turned(0,0,z+22,[[.9,0],[.9,1.2],[0,1.6]],top,{sides:8});
};
let ripples=null;
export function evolution(b,v,w,h){
  const {t,frame,run}=v,{glow,line,oval,ctx}=b,c=climateOf({},null),night=.9;
  const city=raise(b,v,'trace|'+c.key,design(c,'green')),{show,sunAt,...scene}=compose(b,v,city,{night,power:.9}),actors=stage(b,{...v,night},city,c,{show,sunAt},()=>5);
  heavens(b,{...v,night},w,h,c,cam,night,()=>firmament(b,v,cam,c,night));
  scene.ground();
  glitter(b,cam,ripples??=openWater(cam,(a,q)=>inland(a,q)>-20?9:terrain(a,q)+9,{count:120,near:700,far:4800,wide:.6,seed:8}),t,night);
  const index=frame.t,start=Math.max(0,index-34),towers=new Map(),list=run.frames.slice(start,index+1).map((f,i)=>{const [a,q]=spot(i),tall=Math.max(8,Math.round((f.norm*125+8)/5)*5),o={a,q,tall,f};towers.set(f.entry.child_id,o);return o;});
  const tip=o=>place(city,o.a,o.q,5+o.tall+34);
  for(const o of list){const now=o.f===frame,kind=now?-1:Math.abs(o.f.entry.island_id)%4,k=actors.zoom(o.a,o.q),[x,y]=place(city,o.a,o.q,6);
    show(o.a,o.q-14,()=>{ctx.save();ctx.globalCompositeOperation='lighter';glow(x,y,46*k,15*k,alpha(now?'#ccff7e':tones[kind],now?.5:.26));ctx.restore();},{r:1,z:5});actors.thing('spire'+kind+'|'+o.tall,spire(kind,o.tall),o.a,o.q,{turns:1,z:-4,r:12,sun:1});}
  scene.finish();
  ctx.save();ctx.globalCompositeOperation='lighter';
  for(const o of list){const from=towers.get(o.f.entry.parent_id);if(!from||from.f.t>=o.f.t)continue;const p=tip(from),q=tip(o),now=o.f===frame,arc=Array.from({length:22},(_,i)=>{const a=i/21;return [p[0]*(1-a)+q[0]*a,p[1]*(1-a)+q[1]*a-60*Math.sin(Math.PI*a)];});
    line(arc,alpha(now?'#e6ff8a':'#bfe9ff',now?.3:.1),now?7:4);line(arc,alpha(now?'#f6ffd0':'#dff6ff',now?.95:.42),now?2.2:1);const s=arc[Math.floor(t*12+o.f.t*3)%22];glow(...s,9,9,'#f6ffc2b0');oval(...s,1.8,1.8,'#fbfff0');}
  const now=towers.get(frame.entry.child_id);if(now){const [x,y]=tip(now);glow(x,y,52,46,'#ccff7e70');oval(x,y,2.4,2.4,'#f8ffe0');}
  ctx.restore();bloom(b,.42);
}
