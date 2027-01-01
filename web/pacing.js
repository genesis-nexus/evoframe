// How the player paces its frames and how sharply it draws. The player chooses its quality
// while a place loads, and then holds it: a steady picture looks better than one that
// keeps changing its sharpness. It slows down only when drawing falls behind for seconds.

// The canvas follows the screen's own pixels up to twice its CSS size, as far as a 4K
// screen. It never drops below one pixel per CSS pixel, so a full HD window is drawn in
// full HD. `scale` lowers the density when a computer cannot keep up at full resolution.
export const MAX_PIXELS=3840*2160;
export function density(width,height,ratio=1,{pixels=MAX_PIXELS,scale=1}={}){
  const own=Math.min(2,ratio||1),floor=Math.min(1,own),area=Math.max(1,width*height);
  return Math.max(floor,Math.min(own*scale,Math.sqrt(pixels/area)));
}
// Figures in order of cost. `cap` limits their resolution in pixels per metre, and `hold`
// lets a figure's image serve for that many seconds, so that half of them renew per frame.
export const grades=[{cap:260,hold:0},{cap:190,hold:0},{cap:150,hold:.07},{cap:120,hold:.07}];
// The slowest steady cadence is about 30 frames per second, whatever the refresh rate.
const SLOWEST=1000/29;
// A pacer counts display refreshes. `due` is asked on every one and answers whether this
// one gets a frame, so that frames always land on the same beat. `measure` takes the time
// a frame took and the result of drawFrame. Frames that were still sharpening a place do
// not count. `holding` tells the player to keep its clock still while a place is loading.
export function pacer({refresh=1000/60,clock=()=>performance.now()}={}){
  let interval=refresh,lastBeat=0,beats=0,every=1,grade=0,cost=0,samples=0,over=0,under=0;
  let phase='loading',since=clock(),deadline=since+12000,scale=1,shrink=false;
  // The smallest number of beats per frame that leaves a fifth of the frame to spare.
  const fit=ms=>{let k=1;while(ms>.8*k*interval&&(k+1)*interval<=SLOWEST)k++;return k;};
  const most=()=>Math.max(1,Math.floor(SLOWEST/interval));
  function decide(){
    every=fit(cost);
    if(cost<=.9*every*interval)return;
    // Too slow even at about 30 frames per second. Fewer pixels first, once, then plainer figures.
    if(scale===1){scale=.75;shrink=true;return;}
    grade=Math.min(grades.length-1,grade+1);
  }
  return {
    due(now){
      if(lastBeat){const d=now-lastBeat;if(d>3&&d<50)interval+=(d-interval)*.05;}
      lastBeat=now;
      if(++beats<every)return false;
      beats=0;return true;
    },
    measure(ms,camera){
      if(camera?.pending||camera?.waiting){if(phase==='loading'&&clock()>deadline)phase='warming';return;}
      if(phase==='loading')phase='warming';
      cost=samples?cost+(ms-cost)*.1:ms;samples++;
      if(phase==='warming'){if(samples>=30){decide();phase='steady';}return;}
      const slot=every*interval;
      // Two seconds behind: a slower beat, or plainer figures when the beat is already slow.
      if(cost>slot*.95){if(++over>=2000/slot){over=0;if(every<most())every++;else grade=Math.min(grades.length-1,grade+1);}}else over=0;
      // Six calm seconds: back to a faster beat. Figures stay as they are until the next place.
      if(every>1&&cost<.55*(every-1)*interval){if(++under>=6000/slot){under=0;every=fit(cost);}}else under=0;
    },
    holding(camera){
      if(phase!=='loading')return false;
      if(clock()>deadline){phase='warming';return false;}
      return !camera||!!camera.pending||!!camera.waiting;
    },
    // While the graphics card gets ready the still may stay longer, but never past 90 seconds.
    wait(){if(phase==='loading')deadline=Math.max(deadline,Math.min(clock()+4000,since+90000));},
    // A new place, or a new size: load first and choose the quality again.
    reset({hold=12000}={}){phase='loading';since=clock();deadline=since+hold;samples=0;over=0;under=0;grade=0;every=1;beats=0;},
    // Milliseconds a frame may spend on sharpening pictures in this page.
    budget(){return phase==='loading'?40:Math.max(4,Math.min(14,every*interval-cost-2));},
    live(){return grades[grade];},
    grade(){return grade;},
    every(){return every;},
    interval(){return interval;},
    loading(){return phase==='loading';},
    scale(){return scale;},
    // True once after the pacer lowered the resolution, so the player resizes its canvas.
    take(){const s=shrink;shrink=false;return s;}
  };
}
// The view settings of the browser player for a screen size, shared with bin/probe.js.
export function viewSettings({width,height,film=false}){
  const compact=width<=760,low=height<=570;
  return {center:film?.51:low?.495:compact?.493:.464,heightUnit:film?690:low?700:compact?760:800,widthUnit:film?986:compact?620:1060,directed:film,follow:compact&&!film};
}
