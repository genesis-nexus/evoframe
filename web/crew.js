import { shades } from './architect.js';
import { assemble,light,shoot } from './bakery.js';

// A worker that draws places in the background, so that the page keeps moving. The built
// player starts it from its own script. Where workers are not allowed, the page does the
// same work itself in small steps.
const inside=typeof WorkerGlobalScope==='function'&&globalThis instanceof WorkerGlobalScope&&!globalThis.WORKSHOP,MARK='/*PA'+'GE*/';
if(inside){
  const cities=new Map(),{port1,port2}=new MessageChannel();let here=null,job=null,waiting=false;
  const send=(city,o,aim)=>{const p=o[aim];postMessage({type:'shot',id:city.id,index:o===city.ground?0:city.objects.indexOf(o)+1,aim,turn:city.turn,shot:p},[p.day,p.dark,p.glow].filter(Boolean));o[aim]={turn:city.turn,sent:true};};
  // The page only asks where the sun reaches, so a quarter of the shadow map will do.
  const tell=city=>{const {maps,sun}=city.lit;postMessage({type:'lit',id:city.id,sun,maps:maps.map(({size,k,a,b,depth})=>{const n=size>>1,out=new Float32Array(n*n);for(let j=0;j<n;j++)for(let i=0;i<n;i++)out[j*n+i]=depth[j*2*size+i*2];return {size:n,k:k/2,a,b,depth:out};})});};
  function task(city){
    const all=[city.ground,...city.objects];
    if(!city.lit)return {city,work:light(city),end:()=>tell(city)};
    if(!all.every(o=>o.rough))return {city,work:shoot(city,null,.5),aim:'rough'};
    if(city.frame&&!all.every(o=>o.sharp?.turn===city.turn))return {city,work:shoot(city,null,city.want,city.frame),aim:'sharp'};
    return null;
  }
  // The place on the screen comes first, small pictures of others after it.
  const pick=()=>{for(const city of [here,...[...cities.values()].reverse()]){const t=city&&task(city);if(t)return t;}return null;};
  function step(){
    waiting=false;const end=performance.now()+22;
    while(performance.now()<end){
      job??=pick();if(!job)return;
      const r=job.work.next();if(r.value&&job.aim)send(job.city,r.value,job.aim);if(r.done){job.end?.();job=null;}
    }
    wake();
  }
  const wake=()=>{if(!waiting){waiting=true;port2.postMessage(0);}};
  port1.onmessage=step;
  globalThis.onmessage=({data:{id,order,want,frame,turn,keep,room,ahead}})=>{
    let city=cities.get(id);if(city)cities.delete(id);else{city=assemble(order);city.id=id;}cities.set(id,city);
    // Pictures that the page has already do not need to be drawn again.
    if(keep)for(const o of [city.ground,...city.objects])o.rough={sent:true};
    // The next look of a place may be made sharp too, after the place on the screen.
    if(frame){if(!ahead){if(here&&here!==city)here.frame=null;here=city;if(job&&(job.city!==city||job.aim==='sharp'))job=null;}Object.assign(city,{want,frame,turn});}
    for(const [key,c] of cities){if(cities.size<=room)break;if(c!==here&&c!==city)cities.delete(key);}
    wake();
  };
  postMessage({type:'ready'});
}
// Phones and tablets keep fewer places in memory.
export const roomy=()=>typeof matchMedia!=='function'||!matchMedia('(pointer: coarse)').matches&&(navigator.deviceMemory||8)>=4;
// The page's side. follow() tells the worker what is in view and collects its pictures.
let crew,cities=new Map();
function dismiss(){if(!crew)return;crew.worker?.terminate();crew=null;for(const c of cities.values()){c.told=null;if(!c.ground.part)c.lit=null;}cities.clear();}
export function hire(){
  if(crew!==undefined)return crew;
  crew=null;
  try{
    const text=typeof document==='object'&&document.getElementById('engine')?.textContent,cut=text?text.indexOf(MARK):-1;
    if(cut<0||typeof Worker!=='function'||typeof OffscreenCanvas!=='function')return crew;
    const url=URL.createObjectURL(new Blob([text.slice(0,cut)],{type:'text/javascript'})),worker=new Worker(url);
    crew={worker,up:false,follow(city,order,sharp,ahead=false){
      const key=city.turn+'|'+sharp+'|'+ahead;if(city.told===key)return;city.told=key;cities.set(city.id,city);if(cities.size>5)cities.delete(cities.keys().next().value);
      worker.postMessage({id:city.id,order,want:city.want,frame:sharp&&city.want>.5?city.frame:null,ahead,turn:city.turn,room:roomy()?3:1,keep:!!city.ground.rough&&city.objects.every(o=>o.rough)});
    }};
    worker.onerror=e=>{e.preventDefault?.();dismiss();};
    worker.onmessage=({data:m})=>{
      if(m.type==='ready'){if(crew)crew.up=true;URL.revokeObjectURL(url);return;}
      const city=cities.get(m.id);if(!city)return;
      if(m.type==='lit')city.lit={shadow:shades(m.maps,m.sun)};
      else{const o=m.index?city.objects[m.index-1]:city.ground;if(m.aim==='rough')o.rough=m.shot;else if(m.turn===city.turn)o.sharp=m.shot;}
    };
    // A worker that never answers is replaced by the page itself.
    setTimeout(()=>{if(crew&&!crew.up)dismiss();},4000);
  }catch{crew=null;}
  return crew;
}
