import { stageAt } from './staging.js';
import { making } from './maker.js';
import { groundMap } from './groundmap.js';
import { whole } from './slices.js';

// A worker that makes places for the graphics card in the background. The built player starts
// it from its own script, up to the mark before the page's own part. Where that can't be, as
// in a preview built another way, the page makes its places itself in steps.
const inside=typeof WorkerGlobalScope==='function'&&globalThis instanceof WorkerGlobalScope,MARK='/*AP'+'P*/';
export function serve(){
  if(!inside)return;
  globalThis.onmessage=({data:{key,id,run,time,settings,world,phone}})=>{
    try{
      const {city}=stageAt(run,time,settings);if(city.id!==id)throw Error('Another place');
      const {grounds,...made}=whole(making(city,world,phone)),lists=[];
      for(const g of [...made.open,...made.objects.flat()])for(const k of ['P','N','U','C','E','I'])lists.push(g[k].buffer);
      for(const p of made.pictures)if(p)lists.push(p.color.buffer,p.light.buffer);if(made.peaks)lists.push(made.peaks.data.buffer);lists.push(made.plants.buffer);if(made.grass)lists.push(made.grass.blades.buffer);
      postMessage({key,made:{...made,grounds:grounds.map(g=>g&&{area:g.area,size:g.size,snow:g.snow})}},lists);
      grounds.forEach((g,i)=>{if(!g)return;const m=groundMap(g.list,g);whole(m.paint);const {data}=m.map.image;postMessage({key,ground:i,color:data},[data.buffer]);});
    }catch(error){postMessage({key,error:String(error?.message||error)});}
  };
}
let worker,count=0;const waiting=new Map();
function hire(){
  if(worker!==undefined)return worker;worker=null;
  try{
    const text=typeof document==='object'&&document.getElementById('engine')?.textContent,cut=text?text.indexOf(MARK):-1;
    if(cut<0||typeof Worker!=='function')return worker;
    const url=URL.createObjectURL(new Blob(['globalThis.WORKSHOP=true;\n',text.slice(0,cut),'\nfor(const m of Object.values(later()))m.serve?.();'],{type:'text/javascript'}));
    worker=new Worker(url);
    worker.onmessage=({data})=>{waiting.get(data.key)?.(data);};
    worker.onerror=e=>{e.preventDefault?.();worker.terminate();worker=null;for(const [key,answer] of waiting)answer({key,error:'The worker stopped'});waiting.clear();};
  }catch{worker=null;}
  return worker;
}
// Asks the worker for a place. `answer` is called with the place and then with each picture
// of its ground. Returns false where there is no worker.
export function ask(order,answer){
  if(!hire())return false;const key=++count;
  waiting.set(key,data=>{if(data.error)waiting.delete(key);answer(data);});
  try{worker.postMessage({...order,key});}catch{waiting.delete(key);return false;}
  return true;
}
