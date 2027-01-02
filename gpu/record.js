// Stands in for the brushes of the canvas player. The scene code in web/ decides who is
// where and what everyone does, and calls these functions to draw it. Here they write that
// down instead, in floor units, so that the graphics card can draw the same moment. The
// build swaps this module in for scene.js, workplace.js and scene-assets.js only.
import { paces } from '../web/stage.js';
import { mix,schemes } from '../web/district.js';
import { panorama } from '../web/architect.js';
import { climateOf } from '../web/climate.js';
import { fury as storm } from '../web/fury.js';
import { arrange } from '../web/bakery.js';
export { paces,mix,schemes };

// A screen point is a pair of numbers. Ours carry the index of a floor point in units of a
// million, so small shifts on the screen survive next to it.
const BIG=1e6,FAR=2000;
let marks=[],take=null;
export const place=(city,a,b,z=0)=>{const k=marks.push([a,b,z])*BIG;return [k,k];};
// The floor point, and how far to the right and up on the screen something moved from it.
function point(x,y){
  const i=Math.round(x/BIG),m=marks[i-1],right=x-i*BIG,up=i*BIG-y;
  return m&&Math.abs(right)<FAR&&Math.abs(up)<FAR?[m[0],m[1],m[2],right,up]:null;
}
const points=list=>list.map(p=>point(p[0],p[1])).filter(Boolean);
const spots=new Map();

// ---- Brushes ---------------------------------------------------------------
export function brushes(){
  const stack=[],state={alpha:1,add:false,dash:null,fill:'',text:null};
  const ctx=new Proxy({
    canvas:{width:1600,height:1000},
    save(){stack.push({...state});},restore(){Object.assign(state,stack.pop()||{});},
    getTransform:()=>({a:1,b:0,c:0,d:1,e:0,f:0}),setLineDash(d){state.dash=d;},
    // Lettering names the point where it starts and the points one unit along and up.
    transform(a,b,c,d,e){const at=k=>marks[Math.round(k/BIG)-1];state.text=[at(e),at(e+a),at(e+Math.abs(c)),c<0];},
    fillText(text){if(state.text)take.labels.push({text,basis:state.text,color:state.fill});},
    createLinearGradient:()=>({addColorStop(){}}),createRadialGradient:()=>({addColorStop(){}})
  },{get:(o,k)=>k in o?o[k]:k==='globalAlpha'?state.alpha:k==='globalCompositeOperation'?(state.add?'lighter':'source-over'):()=>{},
    set:(o,k,v)=>{if(k==='globalAlpha')state.alpha=v;else if(k==='globalCompositeOperation')state.add=v==='lighter';else if(k==='fillStyle')state.fill=v;return true;}});
  const mark=(kind,pts,color,more)=>{if(pts.length)take.marks.push({kind,pts,color,alpha:state.alpha,add:state.add,...more});};
  return {live:null,ctx,pal:{},state,lamp(){},path(){},rect(){},grad:()=>'',at(){},person(){},shade(){},specks(){},
    poly(pts,color){const p=points(pts);if(p.length===pts.length)mark('poly',p,color);},
    line(pts,color,w=1){const p=points(pts);if(p.length>1)mark('line',p,color,{w,dash:state.dash});},
    oval(x,y,w,h,color){mark('oval',points([[x,y]]),color,{w,h});},
    glow(x,y,w,h,color){mark('glow',points([[x,y]]),color,{w,h,add:true});}};
}
export const beam=(b,pts,color,size=1.4,power=1)=>{const p=points(pts);if(p.length>1)take.marks.push({kind:'beam',pts:p,color,w:size,alpha:power*b.state.alpha});};
export const insignia=(b,x,y,s,lane,color)=>{if(b.state.text)take.labels.push({insignia:lane,basis:b.state.text,color});};

// ---- The place -------------------------------------------------------------
export function draughtsman(){const objects=[];return {objects,put(area,draw,more={}){objects.push({area:[...area.slice(0,4),area[4]??0],draw,...more});return objects.at(-1);}};}
const plans=new Map();
export const plan=(name,make)=>{plans.set(name,make);return (...args)=>({name,args});};
// A plan takes the climate and the season among its arguments, wherever they stand. Its
// objects are ranked as the canvas ranks them, which decides, for one, which buildings lean. A place
// with a sky of its own, as the ruined city, takes the sky of its planet.
export function raise(b,v,id,{name,args}){
  if(!spots.has(id)){if(spots.size>8)spots.delete(spots.keys().next().value);const made=plans.get(name)(...args);spots.set(id,{id,climate:args.find(a=>a?.light&&a.top)||climateOf(v.pal,v.env),season:args.find(a=>typeof a==='string'),...made,objects:arrange(made.objects,made.cam)});}
  const city=spots.get(id);Object.assign(take,{v,city});return city;
}
// `levels` tells how much of each object stands: new houses rise, and fields, trees and
// walls come and go with the state of the run.
export function compose(b,v,city,{growth=()=>1,keep=()=>1,after}){
  const queue=[];
  return {show:(a,c,draw)=>queue.push(draw),ground(){},sunAt:()=>1,finish(){
    // The people and things of the event that leads this round.
    if(v.staging){const show=(a,c,draw)=>queue.push(draw);if(city.troupe||!city.actors)stage(b,v,city,null,{show},city.troupe?.floor||city.floorAt);v.staging(b,city,show);}
    for(const draw of queue)draw();take.levels=city.objects.map(o=>o.soft?keep(o):o.grow?growth(o):1);
    // A disaster tells how each object stands: burnt, burning, swaying or leaning.
    if(v.fury)for(const o of city.objects)v.fury.pose(b,city,o);
    for(const o of city.objects){const k=o.grow?growth(o):1;if(o.grow)take.grown=k;if(k>.02)after?.(o,k);}
  }};
}
export const bloom=()=>{};
export const glitter=bloom;
export const heavens=bloom;
export const openWater=()=>[];
export const firmament=bloom;
export const skyFor=bloom;
export const globe=()=>null;
// Animals are small models at a screen point. The graphics card needs the floor point, the
// direction, how far along its stride the animal is, where it holds its head, and its size as
// the canvas would draw it.
export const prop=(b,name,draw,angle=0,turns=48,{stride=null,head}={})=>({name,draw,angle,stride,head});
export function drawProp(b,shots,x,y,{size=1}={}){
  const p=point(x,y),cam=take.city?.cam;if(!p||!shots||!cam)return;
  take.animals.push({name:shots.name,draw:shots.draw,a:p[0],b:p[1],z:p[2],angle:shots.angle,stride:shots.stride,head:shots.head,size:size*cam.away(p[0],p[1])/cam.focal,alpha:b.state.alpha});
}
// Headings are measured from the first floor axis toward the far side of the second.
export function stage(b,v,city,c,{show},ground=()=>0){
  city.floorAt=ground;
  const facing=(da,db)=>Math.atan2(-db,da),put=(name,draw,a,b,z,more)=>take.props.push({name,draw,a,b,z,...more});
  // Outdoors, people walk between floor points as in web/stage.js, at the same places and
  // paces, and the graphics card draws them where they are.
  const person=(a,q,id,{tall=10.4,z,...more}={})=>show(a,q,()=>take.walkers.push({a,b:q,z:z??ground(a,q),id,t:v.t+id,tall,alpha:b.state.alpha,...more}));
  const walk=(p,q,id,swing,more={})=>{
    const k=.5+.5*Math.sin(swing),speed=Math.cos(swing),da=q[0]-p[0],db=q[1]-p[1],e=Math.min(1,Math.max(0,(speed+.2)/.4)),turn=e*e*(3-2*e),tall=more.tall??10.4,len=Math.hypot(da,db),cycles=paces(len,tall);
    person(p[0]+da*k,p[1]+db*k,id,{heading:facing(da,db)+Math.PI*(1-turn),phase:(speed>=0?k:2-k)*cycles,pace:Math.min(1,Math.abs(speed)*2.4),action:'walk',...more});
  };
  return city.actors={facing,zoom:()=>1,sight:()=>[.49,0],props:{},wet:()=>false,person,walk,
    thing:(name,draw,a,q,{angle=0,z,size=1,lift=0,corners}={})=>show(a,q,()=>put(name,draw,a,q,(z??ground(a,q))+lift,{angle,size,corners,alpha:b.state.alpha})),
    // Where the scene of an event plays, for the eye, and the fires that burn in it.
    focus:o=>{take.focus=o;},flame:(a,q,z,tall,heat)=>{take.flames.push({a,q,z,tall,heat});},
    print:(name,draw,x,y,k,{angle=0}={})=>{const p=point(x,y);if(p)put(name,draw,p[0],p[1],p[2]+p[4],{angle,size:k,right:p[3],alpha:b.state.alpha});}};
}
// ---- People ----------------------------------------------------------------
export function coworker(b,x,y,id,t,more={}){const p=point(x,y);if(p)take.people.push({a:p[0],b:p[1],z:p[2],id,t,alpha:b.state.alpha,...more});}
export function chair(b,x,y,heading,{swivel=0}={}){const p=point(x,y);if(p)take.chairs.push({a:p[0],b:p[1],z:p[2],heading,swivel});}

// ---- Everything that this view leaves out ----------------------------------
// Takes every stroke and keeps none.
const nothing=new Proxy(function(){},{get:(t,k)=>k===Symbol.toPrimitive?()=>0:nothing,apply:()=>nothing,set:()=>true});
// A disaster keeps its measures (the wind, the shaking ground, the lightning) for the graphics
// card, which draws its own rain, sea and light. Everything it would paint does nothing here.
// What a funnel has torn on its way: each object near the trail it has crossed, how hard it was
// hit (0 to 1, growing for a moment after the funnel passes) and which way the wind threw it,
// the scar along the ground and the wrecks to strew with debris.
function sweep(weather,city){
  const f=weather.funnel;weather.torn=new Map();weather.scar=[];weather.wrecks=[];if(!f?.trail)return;
  const height=city.heightAt||city.floorAt||(()=>0),trail=f.trail,reach=f.thick*2.6,n=trail.length-1;
  weather.scar=trail.map(([a,q])=>[a,q,height(a,q)]);
  city.objects.forEach((o,i)=>{
    if(!o.area)return;const [a0,b0,a1,b1]=o.area,a=(a0+a1)/2,q=(b0+b1)/2,half=Math.min(30,Math.max(a1-a0,b1-b0)/2);
    let best=1e9,at=0,dir=[1,0];
    for(let j=0;j<n;j++){const [p,r]=trail[j],[s,t]=trail[j+1],da=s-p,dq=t-r,l=da*da+dq*dq||1,u=Math.max(0,Math.min(1,((a-p)*da+(q-r)*dq)/l)),d=Math.hypot(a-p-u*da,q-r-u*dq);if(d<best){best=d;at=(j+u)/n;const m=Math.sqrt(l);dir=[da/m,dq/m];}}
    if(best>reach+half||!(f.go>0))return;
    const passed=Math.min(1,Math.max(0,(f.go-at*f.go)/.05)),hard=1-.55*Math.max(0,(best-reach*.35)/(reach*.65+half)),k=passed*Math.min(1,Math.max(.25,hard));
    if(k<=.01)return;weather.torn.set(i,{k,dir,tree:!!o.tree});
    if(!o.tree)weather.wrecks.push([a,q,o.base??height(a,q),half,k,o.tall??60]);
  });
}
// What the other disasters break. A meteor wrecks and sets fire to what stands where it
// lands; a quake brings down some of the buildings along its cracks; a hurricane blows down
// trees. Each is told the same way as the tornado's damage (sweep).
const chance=(i,j)=>{const x=Math.sin(i*12.9898+j*78.233)*43758.5453;return x-Math.floor(x);};
function shatter(weather,city,height){
  const centre=o=>{const [a0,b0,a1,b1]=o.area;return [(a0+a1)/2,(b0+b1)/2,Math.min(30,Math.max(a1-a0,b1-b0)/2)];};
  const hit=(i,o,k,dir)=>{if(k<=.01||(weather.torn.get(i)?.k||0)>=k)return;weather.torn.set(i,{k,dir,tree:!!o.tree});const [a,q,half]=centre(o);if(!o.tree)weather.wrecks.push([a,q,o.base??height(a,q),half,k,o.tall??60]);else weather.wrecks.push([a,q,o.base??height(a,q),11,k*.8,14]);};
  const level=id=>{const d=weather.list.find(x=>x.id===id);return d?d.k*Math.min(1.5,.55+.45*d.force):0;};
  city.objects.forEach((o,i)=>{
    if(!o.area||o.when===-1)return;const [a,q,half]=centre(o);
    for(const m of weather.meteors){if(m.after<0)continue;const [x,y]=m.at,d=Math.hypot(a-x,q-y),r=40*m.size;if(d>r+half*.6)continue;
      const k=Math.min(1,m.after/.5)*Math.min(1,1.3-.7*d/(r+half*.6)),l=d||1;hit(i,o,k,[(a-x)/l,(q-y)/l]);
      // The building nearest the strike burns for a while, low among its ruins.
      if(!o.tree&&k>.55&&m.after<16&&!weather.fires.some(f=>f.of===i||f.from===m.n))weather.fires.push({of:i,from:m.n,a,q,z:o.base??height(a,q),heat:Math.max(.25,1-m.after/16)*.8,tall:Math.min(o.tall??30,26)});}
    if(!o.tree&&chance(i,3)<.6)for(const {pts} of weather.cracks){let best=1e9,dir=[1,0];for(let j=1;j<pts.length;j++){const d=Math.hypot(a-pts[j][0],q-pts[j][1]);if(d<best){best=d;const da=pts[j][0]-pts[j-1][0],dq=pts[j][1]-pts[j-1][1],l=Math.hypot(da,dq)||1;dir=[-dq/l,da/l];}}
      if(best<40+half)hit(i,o,(.45+.4*chance(3,i))*Math.min(1,pts.length/12)*(1-.4*best/(40+half)),dir);}
    // A hurricane blows down most trees and batters some small buildings.
    const storm=level('hurricane');if(storm>.3){const k=Math.min(1,(storm-.3)*3);if(o.tree&&chance(i,7)<.7)hit(i,o,k,[.62,.78]);else if(!o.tree&&(o.tall??99)<45&&chance(i,8)<.25)hit(i,o,k*.5,[.62,.78]);}
  });
}
export function fury(v,list,o={}){
  const f=storm(v,list,o),weather=take.weather={list,wind:f.wind,shock:f.shock,flash:f.flash,shake:f.shake,funnel:f.funnel||null,bolt:f.bolt||null,blast:f.blast||null,fires:[],char:new Map(),lean:new Map()};
  // A tree that burns is told by its pose: how charred it is. The fires are where it burns.
  const pose=(b,city,o)=>{
    if(!weather.fires.length&&!weather.seen){weather.seen=true;weather.fires=f.burning(city).filter(x=>x.state==='fire').map(({a,q,heat,o:tree})=>({a,q,z:city.floorAt?.(a,q)??0,heat,tall:tree.tall||40}));}
    // The floor tells the disaster whether this place's pictures may sway, as on the canvas.
    if(!weather.floored){weather.floored=true;f.floor(nothing,city);}
    let turn=0,skew=0;const ctx={save(){},translate(){},rotate(r){turn+=r;},transform(a,b,c){skew+=-c;}};
    const r=f.pose({ctx},city,o),i=city.objects.indexOf(o);if(r?.char)weather.char.set(i,r.char);if(turn||skew)weather.lean.set(i,{turn,skew});
    if(!weather.swept){weather.swept=true;sweep(weather,city);
      // A quake's cracks and the meteors' craters, with the ground's height at each point.
      const height=city.heightAt||city.floorAt||(()=>0);
      weather.cracks=(f.cracks?.(city.floorAt||(()=>0))||[]).map(({pts,w})=>({w,pts:pts.map(([a,q,r])=>[a,q,height(a,q),r])}));
      weather.meteors=(f.meteors?.()||[]).map(m=>({...m,z:height(...m.at)})).filter(m=>m.z>-1);
      shatter(weather,city,height);}
  };
  return new Proxy(f,{get:(t,k)=>k==='pose'?pose:typeof t[k]==='function'?()=>undefined:t[k]});
}
export const tower=bloom;
export const evolution=bloom;
export const sunport=bloom;
export const wilds=bloom;
export const tidehaven=bloom;
export const colony=bloom;
export const glowwood=bloom;
export const metro=bloom;
export const dystopia=bloom;
// Places outdoors build their ground, water and trees with the real landscape code.
export { blob,boulder,fbm,peaks,ridge,smooth,soil,water } from '../web/landscape.js';
// Trees with branches and leafy crowns, which the graphics card can afford.
export { broadleaf,pine,woods } from './trees.js';
import { sheet as plain } from '../web/landscape.js';
// The graphics card can see further in and around, so ground and water get twice the rows
// and columns of the canvas player's mesh. A place with `peaks` gets three times the columns,
// and rows about 8 units apart out where the mountains stand, because a steep face spans
// little depth and coarse rows would leave it as long smeared triangles.
export const sheet=(m,cam,height,mat,{cols=128,ratio=1.021,peaks=false,...more}={})=>{const r=1+(ratio-1)/2;return plain(m,cam,height,mat,{...more,cols:Math.round(cols*(peaks?1.9:2)),ratio:r,step:d=>d>5200?1.4:peaks?d>950&&d<3700?1.0085:d>900?1+(r-1)*1.7:1+(r-1)*1.3:d>900?1+(r-1)*1.45:r});};
export const hazeOf=()=>null;
export const softStill=()=>null;
// A picture the scene paints for itself, as the ruined city's sky, takes every stroke and keeps
// none. The graphics card draws the sky from the climate.
export const picturePaper=(ctx,w,h)=>({width:w,height:h,getContext:()=>nothing});
export const stillArea={};
export const stillFor=()=>null;

// Runs the scene code for one moment and returns what it staged.
export function record(draw){
  marks=[];take={flames:[],focus:null,people:[],walkers:[],animals:[],chairs:[],props:[],marks:[],labels:[],grown:0};draw({width:1600,height:1000,getContext:()=>null});
  const done=take;take=null;return done;
}
export { panorama };
export { route } from '../web/cityscape.js';
