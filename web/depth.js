import { load } from 'lazy:../gpu/world.js';
import { atTime } from '../src/environment.js';

// Every outdoor place, from the island to the ruined city and the office tower, is drawn by the graphics card with Three.js, in a
// canvas laid over the player's own. The player's canvas still draws them while the
// graphics card gets ready, where it has none and in a comparison of lanes. The run and its
// moments are the same either way.
export const deep=new Set(['island','wild','city','metro','dystopia','orbit','alien']);
// `#canvas` in the address, or data-depth="off" on the page, keeps the canvas for everything.
const allowed=()=>typeof document==='object'&&document.body.dataset.depth!=='off'&&!/(^#|&)canvas\b/.test(location.hash)&&(typeof navigator==='object'&&'gpu' in navigator||!!document.createElement('canvas').getContext('webgl2'));
export function depth(under,{ready=()=>{}}={}){
  let view=null,state=allowed()?'idle':'off',shown=false,last=null,seen=null,fresh=0,here=null,ahead=null,asked=null;
  const layer=document.createElement('canvas');layer.id='depth';layer.setAttribute('aria-hidden','true');under.after(layer);
  // The picture is as sharp as this device can keep smooth. It starts at about 1.1 million
  // pixels, gives some up when frames come late, and tries for more once when all is calm.
  const FEWEST=4e5,FIRST=1.1e6;let sharp=1,beat=0,slow=0,counted=0,calm=0,tried=false,given=false;
  const fit=()=>{const k=sharp*Math.min(1,Math.sqrt(FIRST/Math.max(1,under.width*under.height)));return [Math.max(2,Math.round(under.width*k)),Math.max(2,Math.round(under.height*k))];};
  // `even` is how many milliseconds apart the page means its pictures to be.
  function pace(now,even=1000/60){
    const gap=now-beat;beat=now;if(gap>120||gap<=0||view.busy||fresh)return;
    slow+=gap;if(++counted<45)return;const mean=slow/counted;slow=counted=0;const [w,h]=fit();
    if(mean>even*1.2&&w*h>FEWEST){sharp*=Math.max(.7,Math.min(.92,Math.sqrt(even*.96/mean)));if(tried)given=true;calm=0;}
    else if(mean<even*1.056&&!given&&w<under.width&&++calm>4){sharp*=1.18;tried=true;calm=0;}
  }
  const show=on=>{if(shown!==on){shown=on;layer.classList.toggle('shown',on);}};
  // A page may open one run and at once another, from its address. Only the last one asked for
  // in a frame gets its place made, and a place nobody asks for any more is left unfinished.
  const keyOf=(run,settings)=>[run.spec.world,run.spec.environment?.planet,run.spec.environment?.location,settings.officeView==='tower'].join();
  async function warm(){
    for(;;){const [run,time,settings]=asked,key=keyOf(run,settings);if(await view.warm(run,time,settings,()=>keyOf(asked[0],asked[2])!==key))return key;}
  }
  async function start(){
    state='starting';await new Promise(done=>requestAnimationFrame(done));
    try{
      const {WorldView}=load(),phone=matchMedia('(pointer: coarse)').matches&&Math.min(innerWidth,innerHeight)<620;
      view=new WorldView(layer,{phone});await view.start();view.size(...fit());
      here=await warm();
      layer.addEventListener('webglcontextlost',()=>{state='failed';show(false);});
      state='ready';document.body.dataset.depth=view.backend;ready();
    }catch(error){console.warn('The 3D view could not start, so the canvas draws every place',error);state='failed';show(false);}
  }
  // Another place gets ready the way the first did.
  function move(){
    state='starting';warm().then(key=>{here=key;state='ready';ready();},error=>{console.warn('The 3D view could not change its place, so the canvas draws it',error);state='failed';});
  }
  return {
    get backend(){return state==='ready'?view.backend:null;},
    get shown(){return shown;},
    get starting(){return state==='starting';},
    get fresh(){return fresh>0||!!view?.busy;},
    // A still of what is on the screen, for the world map. The picture of a graphics card
    // canvas only lasts until the frame is shown, so it is drawn again and copied at once.
    picture(){
      if(!shown||!last)return null;
      try{view.render(...last);const copy=document.createElement('canvas');copy.width=layer.width;copy.height=layer.height;copy.getContext('2d').drawImage(layer,0,0);return copy;}catch{return null;}
    },
    // Draws this moment if the graphics card can, and says whether it did.
    draw(run,time,{zoom=1,panX=0,panY=0,even,...settings}){
      const world=run.spec.world;
      const wanted=state!=='off'&&state!=='failed'&&!run.lanes&&(deep.has(world)||world==='office'&&settings.officeView==='tower');
      if(!wanted){show(false);return false;}
      // The look follows the player's own controls: a drag turns the eye, a scroll brings it closer.
      if(view){const focal=1273;view.look={yaw:Math.max(-.6,Math.min(.6,panX/focal)),tilt:Math.max(-.25,Math.min(.25,panY/focal)),zoom:Math.min(3,zoom)};}
      asked=[run,time,settings];if(state==='idle')start();
      if(state!=='ready')return false;
      try{
        // Another place gets ready behind its still picture, and the next season's look
        // is made before it comes.
        const env=run.spec.environment,key=keyOf(run,settings);
        if(key!==here){view.size(...fit());if(!view.ready(run,time,settings)){move();show(false);return false;}here=key;ahead=null;}
        const next=Math.min(run.frames.length-1,Math.floor(time)+2);
        if(env&&next!==ahead){ahead=next;const a=atTime(env,time),b=atTime(env,next);if(a.season!==b.season||a.snow!==b.snow||a.rain!==b.rain||a.dust!==b.dust)view.foresee(run,next+.01,settings);}
        pace(performance.now(),even);view.size(...fit());const take=view.render(run,time,settings);last=[run,time,settings];
        // A new place compiles its shaders over the next frames, so a paused view keeps drawing
        // for a moment after it changes.
        if(take.city.id!==seen){seen=take.city.id;fresh=90;}else if(fresh)fresh--;}catch(error){console.warn('The 3D view stopped, so the canvas draws again',error?.stack||error);state='failed';show(false);return false;}
      show(true);return true;
    }
  };
}
