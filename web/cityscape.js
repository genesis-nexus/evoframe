import { RISE,SUN,alone,model,parallel,picture,small,turned } from './architect.js';
import { arrange,assemble,behind,develop,draughtsman,fix,light,meet,picturePaper,plan,reach,sheet,shoot,span } from './bakery.js';
import { hire,roomy } from './crew.js';
import { iso } from './art.js';
import { clamp } from '../src/scenario.js';

// Keeps the pictures of a city and puts them together with everything that moves.
// A player passes a time budget, and the city sharpens over the next frames. Without
// a budget (films, tests) every picture is finished before the frame is drawn.
const cities=new Map(),props=new Map(),clock=()=>performance.now();
// What each canvas showed last. When a place changes its season or its weather, the last
// view fades over the new one.
const shown=new WeakMap(),FADE=900;
// Thrown when a scene was only asked to prepare the next look of its place.
export const READY=Symbol('ready');
// Pictures come in steps of the square root of two, so that zooming rarely waits.
const step=s=>Math.pow(2,Math.ceil(Math.log2(clamp(s,.35,3.4))*2-.12)/2);
// The pixels of one layer of pictures for a view, with the margin that frames get, and the
// most that a place may prepare beyond what is on the screen.
const size=(r,want)=>(r[2]-r[0])*(r[3]-r[1])*1.64*want*want,PIXELS=12e6;

// Returns a city with as much detail as the time allows. With a crew, the drawing happens
// in the background. Until a new season is ready, the city keeps its old look.
const ready=city=>city.ground.rough&&city.objects.every(o=>o.rough),family=id=>id.split('|').filter((_,i)=>i!==1).join('|');
export function raise(b,v,id,order){
  b.kit=id.split('|')[0];
  let city=cities.get(id);const wait=v.budget!==undefined,crew=wait?hire(order):null;
  if(v.ahead){
    // The next look bakes in the background, if there is a crew to do it.
    if(crew&&!city){if(cities.size>(roomy()?3:1))for(const [key,c] of cities)if(c.id!==v.ahead){cities.delete(key);break;}city=assemble(order);city.id=id;city.climate=order.args.find(x=>x?.low&&x.light);city.want=.5;const list=[...cities];cities.clear();cities.set(id,city);for(const [key,c] of list)cities.set(key,c);crew.follow(city,order,false);}
    // A roomy computer also makes it sharp, for the view on the screen now, so that a new
    // season or weather arrives at full resolution.
    const here=cities.get(v.ahead);
    if(crew&&city&&roomy()&&ready(city)&&here?.frame&&here.want>.5&&city.frame!==here.frame&&size(here.frame,here.want)<=PIXELS){city.frame=here.frame;city.want=here.want;city.turn++;city.plate=null;for(const o of [city.ground,...city.objects])o.sharp=null;crew.follow(city,order,true,true);}
    if(crew&&city.climate&&city.cam)v.sky={c:city.climate,cam:city.cam};
    v.done=!!city&&ready(city)&&(!city.frame||[city.ground,...city.objects].every(o=>o.sharp?.turn===city.turn));
    throw READY;
  }
  if(!city){
    // A few cities stay in memory, and only the latest keeps its sharp pictures.
    if(cities.size>(!wait||roomy()?3:1))cities.delete(cities.keys().next().value);
    city=assemble(order);city.id=id;city.climate=order.args.find(x=>x?.low&&x.light);cities.set(id,city);
  }else{cities.delete(id);cities.set(id,city);}
  // `v.sharpen` is how much closer the camera may come on its own, and `v.screen` the part
  // of the screen, in pixels, that it may show. Pictures are made for both at once.
  // Within a budget of pixels: a very sharp screen prepares only the view it shows.
  b.wait=wait;b.spent=0;const {ctx}=b,{a,e,f}=ctx.getTransform(),start=clock(),seen=([X0,Y0,X1,Y1])=>[(X0-e)/a,(Y0-f)/a-city.y,(X1-e)/a,(Y1-f)/a-city.y];
  let want=step(Math.abs(a)*(v.sharpen||1)),view=seen(v.screen||[0,0,ctx.canvas.width,ctx.canvas.height]);
  if(size(view,want)>PIXELS){want=step(Math.abs(a));view=seen([0,0,ctx.canvas.width,ctx.canvas.height]);}
  const sharp=want>.5||!wait;
  if(sharp){
    const out=city.frame;
    // New pictures only when the view needs more detail or more room. Pictures that are
    // sharper than needed serve on, unless they are four times as large as they need be.
    if(!out||want>city.want||want<=city.want/2||view[0]<out[0]||view[1]<out[1]||view[2]>out[2]||view[3]>out[3]){
      const x=(view[2]-view[0])*.14,y=(view[3]-view[1])*.14;city.frame=[view[0]-x,view[1]-y,view[2]+x,view[3]+y];city.want=want;city.turn++;city.plate=null;if(city.aim==='sharp')city.job=null;
      for(const c of cities.values())if(c!==city&&c.frame){c.turn++;c.plate=null;c.frame=null;if(c.aim==='sharp')c.job=null;for(const o of [c.ground,...c.objects])o.sharp=null;}
    }
  }
  const all=[city.ground,...city.objects],done=()=>ready(city)&&(!sharp||wait&&want<=.5||all.every(o=>o.sharp?.turn===city.turn));
  if(crew&&!city.job)crew.follow(city,order,sharp);
  else for(;;){
    if(!city.job){
      if(!city.lit){city.aim='light';city.job=light(city);}
      else if(wait&&!ready(city)){city.aim='rough';city.job=shoot(city,ctx,.5);}
      else if((!wait||want>.5)&&!all.every(o=>o.sharp?.turn===city.turn)){city.aim='sharp';city.job=shoot(city,ctx,want,city.frame);}
      else break;
    }
    if(city.job.next().done)city.job=null;
    if(wait&&clock()-start>(city.aim==='sharp'?v.budget:Math.max(28,v.budget))){v.pending=true;break;}
  }
  if(!done()&&wait)v.pending=true;
  if(wait&&ready(city)){city.since??=clock();v.veil=clamp(1-(clock()-city.since)/500,0,1);if(v.veil)v.pending=true;}
  if(wait&&!ready(city)){
    v.pending=true;const old=[...cities.values()].reverse().find(c=>c!==city&&family(c.id)===family(id)&&ready(c));if(old){v.shown=old.climate;return old;}
    v.blank=true;
  }
  v.city=id;v.shown=city.climate;
  if(wait&&!v.blank){
    const {canvas}=ctx,last=shown.get(canvas);
    if(last&&last.id!==id&&family(last.id)===family(id)&&last.w===canvas.width&&last.h===canvas.height){const c=sheet(ctx,canvas.width,canvas.height);c.getContext('2d').drawImage(canvas,0,0);last.old={image:c,since:clock(),at:[a,e,f]};v.veil=0;}
    const now=last?.w===canvas.width&&last.h===canvas.height&&family(last.id)===family(id)?last:{};now.id=id;now.w=canvas.width;now.h=canvas.height;shown.set(canvas,now);
    if(now.old){const k=1-(clock()-now.old.since)/FADE;const [A,E,F]=now.old.at;if(k<=0||Math.abs(A/a-1)>.02||Math.hypot(E-e,F-f)>14)now.old=null;else{v.fade={image:now.old.image,k:k*k*(3-2*k)};v.veil=0;v.pending=true;}}
  }
  return city;
}
function print(b,p,x,y,night,power,fade=1,size=1,ember=0){
  if(!p||p.empty)return;
  const {ctx}=b,X=x+p.x*size,Y=y+p.y*size,w=p.w*size,h=p.h*size;
  if(b.fine)ctx.imageSmoothingQuality='high';
  if(night<.995||fade<1){ctx.globalAlpha=fade;ctx.drawImage(p.day,X,Y,w,h);}
  if(night>.005){ctx.globalAlpha=night*fade;ctx.drawImage(p.dark,X,Y,w,h);
  }
  const shine=(night+ember)*power*fade;if(p.glow&&shine>.005){ctx.globalCompositeOperation='lighter';ctx.globalAlpha=Math.min(1,shine);ctx.drawImage(p.glow,X,Y,w,h);ctx.globalCompositeOperation='source-over';}
  ctx.globalAlpha=1;ctx.imageSmoothingQuality='low';
}
const show=(b,city,o,night,power,fade)=>{
  if(o.sharp?.turn!==city.turn)print(b,o.rough,0,city.y,night,power,fade,1,city.ember);
  print(b,o.sharp,0,city.y,night,power,fade,1,city.ember);
};
// The outline around a set of floor points.
const around=points=>{
  const list=[...points].sort((p,q)=>p[0]-q[0]||p[1]-q[1]),half=l=>{const o=[];for(const p of l){while(o.length>1&&(o.at(-1)[0]-o.at(-2)[0])*(p[1]-o.at(-2)[1])-(o.at(-1)[1]-o.at(-2)[1])*(p[0]-o.at(-2)[0])<=0)o.pop();o.push(p);}return o.slice(0,-1);};
  return [...half(list),...half(list.reverse())];
};
export const place=(city,a,b,z=0)=>city.cam?[city.cam.x(a,b,z),city.y+city.cam.y(a,b,z)]:iso(0,city.y,a,b,z*RISE);
// Small objects such as cars are drawn once per direction, in the sun and in the shade.
// A player spends a few milliseconds per frame on new ones and shows the last known
// direction until then.
const latest=new Map();
export function prop(b,name,draw,angle=0,turns=48,{cam=parallel,size=1,light=small}={}){
  const scale=step(Math.abs(b.ctx.getTransform().a)*size),i=((Math.round(angle/(Math.PI*2)*turns)%turns)+turns)%turns,key=[b.kit,name,i,scale].join('|');
  if(!props.has(key)){
    // The steps of one piece, such as wall#1 and wall#2, stand in for each other.
    const own=b.kit+'|'+name.split('#')[0];if(b.wait&&b.spent>9){b.late=true;return latest.get(own)||null;}
    const from=clock();if(props.size>900){props.clear();latest.clear();}
    const shots=[true,false].map(sunny=>{const m=model();draw(m);const [part,lit]=alone(turned(m,i/turns*Math.PI*2),sunny),g=picture(part,lit,scale,light,null,cam);let r;do r=g.next();while(!r.done);return develop(b.ctx,r.value);});
    props.set(key,shots);latest.set(own,shots);b.spent+=clock()-from;
  }
  return props.get(key);
}
export function drawProp(b,shots,x,y,{sun=1,night=0,power=1,size=1,fade=1}={}){
  if(!shots)return;
  if(sun<.99)print(b,shots[1],x,y,night,power,fade,size);
  if(sun>.01)print(b,shots[0],x,y,night,power,sun*fade,size);
}
// Things that move join the painter's order through show(). `growth` tells how much of
// each new building stands, `keep` which trees and lights are there.
// `ember` is the share of its light that a glowing thing keeps by day.
export function compose(b,v,city,{night,power=1,growth=()=>1,keep=()=>1,after,ember=0}){
  city.ember=ember;
  // Pictures made sharper than the view are scaled down with care, so they do not shimmer.
  b.fine=city.want>Math.abs(b.ctx.getTransform().a)*1.15;
  const {ctx,poly,line,oval}=b,moving=[],{objects}=city,shine=typeof power==='function'?power:()=>power;
  const sunAt=(a,c,z=2)=>city.lit?city.lit.shadow(a,c,z):1;
  const join=(a,c,draw,{r=3,z=0}={})=>{
    const area=[a-r,c-r,a+r,c+r,z],s=span(area,city.cam),eye=city.cam?.eye;let slot=0;
    for(const o of objects)if(o.rank>slot&&meet(o.span,s)&&behind(o.area,area,eye))slot=o.rank;
    moving.push([slot+.5,reach(city.cam,a,c),draw]);
  };
  const ground=()=>{
    v.festive?.();show(b,city,city.ground,night,shine(city.ground));
    const wet=city.light.flood?.z??-1e9,sun=city.cam?city.light.dir:SUN,drop=[-sun[0]/sun[2],-sun[1]/sun[2]];
    if(night<.9)for(const o of objects){
      const k=o.soft?keep(o):o.grow?growth(o):0;if(!(k>.02)||!o.tall||wet>(o.base??o.area[4])+1)continue;
      const [a0,b0,a1,b1]=o.area,h=o.tall*k,A=drop[0]*h,B=drop[1]*h,p=(x,y)=>place(city,x,y,o.base??o.area[4]),zoom=city.cam?city.cam.focal/city.cam.away(a0,b0):1;ctx.globalAlpha=(1-night)*(o.soft?.34*sunAt((a0+a1)/2,(b0+b1)/2):.42);
      if(o.soft){const r=(a1-a0)/2,x=(a0+a1)/2,y=(b0+b1)/2;for(const q of [.35,.7,1]){const [X,Y]=p(x+A*q*.8,y+B*q*.8);oval(X,Y,r*(1.1+.3*q)*zoom,r*(city.cam?.3:.5+.1*q)*zoom,'#141a2b');}}
      else if(o.round){ctx.fillStyle='#141a2b';ctx.beginPath();const r=(a1-a0)/2,x=(a0+a1)/2,y=(b0+b1)/2;for(let i=0;i<=8;i++){const q=i/8,[X,Y]=p(x+A*q*.86,y+B*q*.86),s=r*Math.sqrt(1-q*q*.94)*zoom;ctx.moveTo(X+s,Y);ctx.ellipse(X,Y,s,s*.34,0,0,Math.PI*2);}ctx.fill();}
      else{const foot=o.foot||[[a0,b0],[a1,b0],[a1,b1],[a0,b1]],top=o.roof||foot.map(q=>[...q,1]);poly(around([...foot,...top.map(([x,y,q])=>[x+A*q,y+B*q])]).map(q=>p(...q)),'#141a2b');}
      ctx.globalAlpha=1;
    }
    v.fury?.floor(b,city);
  };
  // Whatever stands behind everything that moves is drawn once, onto one plate.
  const plain=o=>!o.grow&&!o.live&&!v.fury?.moves(o)&&o.sector===undefined&&(!o.soft||keep(o)<=.02||keep(o)>=1);
  const flatten=()=>{
    // A view too small for sharp pictures has no frame to put a plate in.
    if(v.budget===undefined||v.pending||!city.frame)return 0;
    const first=Math.min(...moving.map(m=>m[0]),1e9);let n=0;while(n<objects.length&&objects[n].rank<first&&plain(objects[n]))n++;
    if(n<6)return 0;
    const flags=objects.slice(0,n).map(o=>o.soft&&keep(o)<=.02?0:1),old=city.plate;
    if(old&&old.turn===city.turn&&old.n<=n&&(old.n===n||++old.wait<40)&&old.flags.every((f,i)=>f===flags[i])){if(old.n===n)old.wait=0;return old;}
    const [x0,y0,x1,y1]=city.frame,s=city.want,w=Math.ceil((x1-x0)*s),h=Math.ceil((y1-y0)*s),shot={x:x0,y:y0,w:w/s,h:h/s};
    for(const k of ['day','dark','glow']){const c=sheet(ctx,w,h),x=c.getContext('2d');for(const [i,o] of objects.slice(0,n).entries()){const p=flags[i]&&(o.sharp?.turn===city.turn?o.sharp:o.rough);if(!p||p.empty)continue;
      const X=(p.x-x0)*s,Y=(p.y-y0)*s,W=p.w*s,H=p.h*s;
      // Later objects hide the light of those behind them.
      if(k==='glow'){x.globalCompositeOperation='destination-out';x.drawImage(p.day,X,Y,W,H);x.globalCompositeOperation='source-over';if(p.glow)x.drawImage(p.glow,X,Y,W,H);}else x.drawImage(p[k],X,Y,W,H);}
      shot[k]=fix(c);}
    return city.plate={shot,n,flags,turn:city.turn,wait:0};
  };
  const finish=()=>{
    v.fury?.rise(b,city,join);v.staging?.(b,city,join);
    const plate=flatten();if(plate){print(b,plate.shot,0,city.y,night,shine(objects[0]),1,1,ember);}
    const jobs=[...moving,...(plate?objects.slice(plate.n):objects).map(o=>[o.rank,0,()=>{
      const k=o.soft?keep(o):o.grow?growth(o):1;if(!(k>.02))return;
      if(k>=1||o.soft){const act=v.fury?.pose(b,city,o);show(b,city,o,act?.char?Math.max(night,act.char):night,shine(o),o.soft?Math.min(1,k):1);if(act)ctx.restore();after?.(o,k);return;}
      // A new building climbs behind its scaffolding, floor by floor.
      const [a0,b0,a1,b1]=o.area,z=o.base??o.area[4],h=o.tall*k,p=(x,y,q)=>place(city,x,y,q);
      ctx.save();b.path(city.cam&&!city.cam.yaw?[p(a0-9,b1,z-9),p(a1+9,b1,z-9),p(a1+9,b1,z+h),p(a0-9,b1,z+h)]:[p(a0-3,b1+3,z-2),p(a1+3,b1+3,z-2),p(a1+3,b0-3,z-2),p(a1+3,b0-3,z+h),p(a0-3,b0-3,z+h),p(a0-3,b1+3,z+h)],true);ctx.clip();show(b,city,o,night,shine(o)*.15);ctx.restore();
      const tone=c=>night>.5?['#3b4159','#2a3049','#1d233a'][c]:['#b9b2a6','#8f8a84','#5f5e63'][c];
      poly([p(a0+2,b0+2,z+h),p(a1-2,b0+2,z+h),p(a1-2,b1-2,z+h),p(a0+2,b1-2,z+h)],tone(0));
      for(let i=0;i<=4;i++)for(const [x,y] of [[a0+3+(a1-a0-6)*i/4,b1-3],[a1-3,b0+3+(b1-b0-6)*i/4],[a0+3+(a1-a0-6)*i/4,b0+3]]){line([p(x,y,z+h),p(x,y,z+h+7)],tone(1),1.3);}
      const poles='#c98a3a';for(const y of [0,1])for(let i=0;i<=5;i++){const q=i/5,at=w=>y?p(a1+2.4,b0+(b1-b0)*q,w):p(a0+(a1-a0)*q,b1+2.4,w);line([at(z),at(z+h+4)],poles,.9);}
      for(let q=6;q<h+4;q+=9){line([p(a0,b1+2.4,z+q),p(a1+2.4,b1+2.4,z+q),p(a1+2.4,b0,z+q)],poles,.9);}
      after?.(o,k);
    }])];
    jobs.sort((p,q)=>p[0]-q[0]||p[1]-q[1]).forEach(([,,draw])=>draw());
  };
  return {show:join,ground,finish,sunAt};
}
export { arrange,draughtsman,picturePaper,plan };
// Follows a closed route of floor points with rounded corners. Returns a function that
// maps a distance to [a, b, heading in the floor plane].
export function route(points,radius=12){
  const parts=[],n=points.length;let total=0;
  points.forEach((p,i)=>{
    const o=points[(i-1+n)%n],q=points[(i+1)%n],u=[p[0]-o[0],p[1]-o[1]],w=[q[0]-p[0],q[1]-p[1]],lu=Math.hypot(...u),lw=Math.hypot(...w),r=Math.min(radius,lu/2,lw/2);
    const start=[o[0]+u[0]/lu*Math.min(radius,lu/2),o[1]+u[1]/lu*Math.min(radius,lu/2)],enter=[p[0]-u[0]/lu*r,p[1]-u[1]/lu*r],leave=[p[0]+w[0]/lw*r,p[1]+w[1]/lw*r],l=Math.hypot(enter[0]-start[0],enter[1]-start[1]),arc=r*1.571;
    parts.push([total,l,s=>[start[0]+u[0]/lu*s,start[1]+u[1]/lu*s,Math.atan2(u[1],u[0])]]);total+=l;
    parts.push([total,arc,s=>{const k=s/arc,m=1-k,a=m*m*enter[0]+2*m*k*p[0]+k*k*leave[0],b=m*m*enter[1]+2*m*k*p[1]+k*k*leave[1];return [a,b,Math.atan2(m*(p[1]-enter[1])+k*(leave[1]-p[1]),m*(p[0]-enter[0])+k*(leave[0]-p[0]))];}]);total+=arc;
  });
  const at=s=>{s=((s%total)+total)%total;let part=parts[0];for(const p of parts)if(p[0]<=s)part=p;return part[2](Math.min(part[1],s-part[0]));};at.total=total;return at;
}
// Light spills over the edges of bright shapes at night.
const veils=new WeakMap();
export function bloom(b,amount){
  const {ctx}=b,{canvas}=ctx,W=canvas.width,H=canvas.height,make=(w,h)=>sheet(ctx,w,h);
  const w=Math.max(2,W>>3),h=Math.max(2,H>>3);let set=veils.get(canvas);
  if(!set||set[0].width!==w||set[0].height!==h){set=[make(w,h),make(Math.max(1,w>>1),Math.max(1,h>>1)),make(Math.max(1,w>>2),Math.max(1,h>>2))];veils.set(canvas,set);}
  let from=canvas;
  for(const c of set){const x=c.getContext('2d');x.globalCompositeOperation='copy';x.imageSmoothingQuality='high';x.drawImage(from,0,0,c.width,c.height);if(from===canvas){x.globalCompositeOperation='multiply';x.drawImage(c,0,0);}from=c;}
  ctx.save();ctx.setTransform(1,0,0,1,0,0);ctx.globalCompositeOperation='lighter';ctx.imageSmoothingEnabled=true;
  for(const c of set){ctx.globalAlpha=amount*.6;ctx.drawImage(c,0,0,W,H);}ctx.restore();
}
