// Draws the website's stills and films with the graphics card, in the player's own 3D view.
import { packs,parsePrompt,simulate } from '../src/engine.js';
import { located,planets } from '../src/environment.js';
import { trials,islandComparison } from '../src/demos.js';
import { load } from 'lazy:../gpu/world.js';
const $=id=>document.getElementById(id),log=t=>{$('log').textContent=t+'\n'+$('log').textContent;};
const place=(world,planet,location,{time=7,hour=11,season,length=30}={})=>simulate(located(parsePrompt(packs[world].demo),{planet,location,...(season===undefined?{}:{season}),length,hour:((hour-Math.floor(time)*planets[planet].hours)%24+24)%24}));
const trouble=(id,time,hour=12)=>{const spec=located(parsePrompt(trials.find(t=>t.id===id).prompt)),env=spec.environment;return simulate({...spec,environment:{...env,length:30,hour:((hour-Math.floor(time)*planets[env.planet].hours)%24+24)%24}});};
// A film holds one moment of a run while its clock goes on. `pace` moves the run too, in
// rounds per second, for a disaster that travels.
export const shots=[
  {id:'tidehaven',time:7,run:()=>place('island','earth','kyoto')},
  {id:'meridian',time:7,run:()=>place('metro','earth','tokyo',{hour:20})},
  {id:'mars',time:7,run:()=>place('orbit','mars','gale')},
  {id:'pines',time:7,run:()=>place('wild','earth','tromso',{season:1})},
  {id:'glowwood',time:7,run:()=>place('alien','oria','glassfen',{hour:21})},
  {id:'sunport',time:7,run:()=>place('city','earth','queenstown',{season:0})},
  {id:'ashport',time:7,run:()=>place('dystopia','future','ashport',{hour:17})},
  {id:'moon',time:7,run:()=>place('orbit','moon','tranquility')},
  {id:'venus',time:7,run:()=>place('orbit','venus','ishtar')},
  {id:'night',time:7.16,run:()=>place('island','earth','kyoto',{hour:18})},
  {id:'tower',time:7,view:{officeView:'tower'},run:()=>place('office','earth','colombo')},
  {id:'flood',time:8.5,run:()=>trouble('flood',8.5)},
  {id:'tornado',time:15.7,pace:.06,run:()=>trouble('tornado',15.7)},
  {id:'wildfire',time:13.4,run:()=>trouble('wildfire',13.4)},
  {id:'hurricane',time:7.6,pace:.02,run:()=>trouble('hurricane',7.6)},
  {id:'meteor',time:14.3,pace:.06,run:()=>trouble('meteor',14.3)},
  {id:'earthquake',time:7.2,pace:.05,run:()=>trouble('surprise',7.2)}
];
const FRAME={center:.505,heightUnit:735,widthUnit:1060},wait=ms=>new Promise(r=>setTimeout(r,ms)),beat=()=>new Promise(r=>requestAnimationFrame(r));
let view=null,canvas=$('view');
// Every third film starts on a new canvas, so that the graphics card can let go of old places.
async function renew(){
  if(!view)return;const old=canvas;canvas=old.cloneNode(false);try{view.renderer.dispose();}catch{}
  view=null;old.replaceWith(canvas);await wait(400);await begin();
}
async function begin(){const {WorldView}=load();view=new WorldView(canvas);await view.start();log('Drawing with '+view.backend);}
const runs=new Map(),runOf=s=>{if(!runs.has(s.id))runs.set(s.id,s.run());return runs.get(s.id);};
async function settle(run,time,settings,frames=40){
  await view.warm(run,time,settings);let n=0;const end=performance.now()+25000;
  while((n<frames||view.busy)&&performance.now()<end){view.render(run,time,{...settings,settled:true});n++;await wait(view.busy?0:16);}
}
async function still(s,w=640,h=360){
  const run=runOf(s);canvas.width||0;view.size(w*2,h*2);const settings={...FRAME,...s.view,clock:s.time*4.5};await settle(run,s.time,settings,30);view.render(run,s.time,settings);
  const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');x.imageSmoothingQuality='high';x.drawImage(canvas,0,0,w,h);return c;
}
// Films are kept at an even quality. The graphics card's own encoder leaves out small moves for
// a few frames and then catches up, which shows as a stutter in calm water.
async function encoderFor(w,h,fps,bitrate){
  const even={codec:'vp09.00.51.08',width:w,height:h,framerate:fps,bitrateMode:'quantizer',latencyMode:'quality'};
  try{if((await VideoEncoder.isConfigSupported(even)).supported)return even;}catch{}
  for(const codec of ['hvc1.1.6.L153.B0','avc1.640033']){const c={codec,width:w,height:h,framerate:fps,bitrate,...(codec[0]==='h'?{hevc:{format:'hevc'}}:{})};try{if((await VideoEncoder.isConfigSupported(c)).supported)return c;}catch{}}
  throw Error('No encoder');
}
async function film(name,{frames,fps,w,h,bitrate,key=fps},draw){
  const out=new OffscreenCanvas(w,h),x=out.getContext('2d',{alpha:false});x.imageSmoothingQuality='high';
  const config=await encoderFor(w,h,fps,bitrate),muxer=new Mp4Muxer.Muxer({target:new Mp4Muxer.ArrayBufferTarget(),video:{codec:{v:'vp9',h:'hevc',a:'avc'}[config.codec[0]],width:w,height:h,frameRate:fps},fastStart:'in-memory'});
  let failed=null;const enc=new VideoEncoder({output:(c,m)=>muxer.addVideoChunk(c,m),error:e=>{failed=e;}});enc.configure(config);
  const t0=performance.now();
  for(let i=0;i<frames&&!failed;i++){
    await draw(i,x);const f=new VideoFrame(out,{timestamp:Math.round(i*1e6/fps),duration:Math.round(1e6/fps)});enc.encode(f,config.bitrateMode==='quantizer'?{keyFrame:i===0,vp9:{quantizer:config.width===1280&&h===720?50:38}}:{keyFrame:i%key===0});f.close();
    while(enc.encodeQueueSize>4)await wait(2);
    // The page stays awake for its reader between two frames.
    if(i%10===0)$('now').textContent=name+', frame '+i+' of '+frames;await wait(0);
  }
  await enc.flush();if(failed)throw failed;muxer.finalize();const blob=new Blob([muxer.target.buffer],{type:'video/mp4'});
  log(name+': '+frames+' frames, '+Math.round((performance.now()-t0)/frames)+' ms each, '+(blob.size/1e6).toFixed(1)+' MB, '+config.codec);return blob;
}
// The store takes files of up to 32 MB, so a longer film goes there in parts, in order.
const PART=28e6;
async function send(name,blob){
  if(self.keep){keep(name,blob);return;}const assets=await claude.use('assets');if(!assets)throw Error('This page cannot save files here');
  for(let at=0;at<blob.size;at+=PART){let a=null;for(let k=0;!a;k++)try{a=await assets.upload(blob.slice(at,at+PART,'video/mp4'));}catch(e){log('Upload of '+name+' failed: '+(e?.code||'')+' '+(e?.message||e));if(k===3)throw e;await wait(6000);}log('SAVED '+name+' '+a.id+' '+a.sizeBytes);}
  self.saved?.(name);
}
const K=1.5,big=[1920,1080],small=[1280,720],shot=(s,{seconds=9,fps=30}={},[W,H]=shots.indexOf(s)>10?small:big)=>film(s.id,{frames:seconds*fps+shots.indexOf(s),fps,w:W,h:H,bitrate:3e7},(()=>{let ready=false;const run=runOf(s);return async(i,x)=>{
  const t=i/fps,time=s.time+t*(s.pace||0),settings={...FRAME,...s.view,clock:s.time*4.5+t};if(!ready){view.size(W*K,H*K);await settle(run,s.time,settings);ready=true;}
  view.render(run,time,settings);x.drawImage(canvas,0,0,W,H);
};})());
// The storm film: ten frames a round for 24.5 rounds, growth above and resilience below.
const seasons=()=>{const lanes=islandComparison().lanes,N=246;let ready=false;return film('seasons',{frames:N,fps:24,w:1280,h:1440,bitrate:11e6,key:8},async(i,x)=>{
  if(!ready){view.size(1280*K,720*K);ready=true;for(const r of [0,6.2,12.2,18.2])await settle(lanes[1],r,{...FRAME,clock:r*4.5},12);}
  for(const [k,run] of lanes.entries()){
    const time=Math.min(i/10,run.frames.length-.001),settings={...FRAME,clock:time*4.5,settled:true};
    let n=0;do{view.render(run,time,settings);if(view.busy||n)await wait(0);n++;}while((view.busy)&&n<200);
    view.render(run,time,settings);x.drawImage(canvas,0,k*720,1280,720);
  }
});};
let busy=false;const job=f=>async()=>{if(busy)return;busy=true;try{if(!view)await begin();await f();log('DONE');}catch(e){log('FAILED '+(e?.stack||e));}busy=false;};
$('stills').onclick=job(async()=>{for(const s of shots.filter(s=>wanted().includes(s.id))){const c=await still(s);const f=document.createElement('figure');f.append(c,s.id);$('sheet').append(f);await beat();}});
const wanted=()=>{const w=$('only').value.trim().split(/[\s,]+/).filter(Boolean);return w.length?w:[...shots.map(s=>s.id),'seasons'];};
// Each saved film leaves a small text file whose length names it, so that a page which has to
// start again goes on with the next one.
const names=[...shots.map(s=>s.id),'seasons'],ROUND=7000;let saved=new Set();
const store=()=>self.claude?.use('assets');
async function recall(){try{for(const a of (await(await store()).list()).assets)if(a.contentType==='text/plain'&&names[a.sizeBytes-ROUND])saved.add(names[a.sizeBytes-ROUND]);}catch{}}
async function mark(id){saved.add(id);try{await(await store()).upload(new Blob([' '.repeat(ROUND+names.indexOf(id))],{type:'text/plain'}));}catch(e){log('No note for '+id+': '+(e?.message||e));}}
$('films').onclick=job(async()=>{
  await recall();const list=wanted().filter(id=>!saved.has(id));self.begun?.(list.length);
  let missed=0,n=0;
  for(const id of list)try{if(n&&n%3===0)await renew();n++;const s=shots.find(s=>s.id===id);await send(id,await(s?shot(s):seasons()));await mark(id);}catch(e){missed++;log('MISSED '+id+': '+(e?.message||e?.code||e));}
  self.finished?.(missed);
});
// Opened for the website's owner, the page makes every film by itself.
if(document.body.dataset.only)$('only').value=document.body.dataset.only;
$('start').onclick=()=>{$('start').hidden=true;$('films').click();};
