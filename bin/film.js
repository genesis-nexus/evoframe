// Optional headless export using the browser player's own renderer.
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { readFileSync,writeFileSync } from 'node:fs';
import { sceneCaption } from '../src/director.js';
import { drawFrame } from '../web/scene.js';
import { parsePrompt, packs, simulate } from '../src/engine.js';
import { packFor } from '../src/scenario.js';
import { located, atTime } from '../src/environment.js';
import { comparisonMovie } from './split-film.js';
import { importRun } from '../src/trace.js';
const { createCanvas }=createRequire(import.meta.url)('@napi-rs/canvas');
const [source='island',dest='movie.mp4',duration='30',fps='24',width='1280',height='720']=process.argv.slice(2);
const run=Object.hasOwn(packs,source)?simulate(located(parsePrompt(packs[source].demo))):importRun(readFileSync(source,'utf8'));
const canvas=createCanvas(+width,+height);
const pack=packFor(run.spec);
const split=run.lanes?comparisonMovie(run,canvas,createCanvas):null;
function render(p,secs,poster=false){
  const index=p*(run.frames.length-.001);
  if(split){
    split(index,secs,p);
    return poster?canvas.toBuffer('image/png'):canvas.data();
  }
  const f=run.frames[Math.floor(index)];
  drawFrame(canvas,run,index,{clock:index*4.5,center:run.spec.world==='office'?.54:.505,heightUnit:run.spec.world==='office'?798:735,directed:!poster});
  if(poster)return canvas.toBuffer('image/png');
  const c=canvas.getContext('2d');
  c.save();c.scale(height/720,height/720);
  const w=canvas.width*720/height;
  const g=c.createLinearGradient(0,0,0,720);
  g.addColorStop(0,'#031320aa');g.addColorStop(.23,'#03132000');
  g.addColorStop(.7,'#03132000');g.addColorStop(1,'#031320fa');
  c.fillStyle=g;c.fillRect(0,0,w,720);
  const text=(str,x,y,size,weight,color,max)=>{
    c.font=weight+' '+size+'px "DejaVu Sans", "Arial", sans-serif';
    c.fillStyle=color;c.shadowColor='#102437';c.shadowBlur=5;c.fillText(str,x,y,max);c.shadowBlur=0;
  };
  text(run.spec.title,37,54,28,'bold','#fbfff8',w*.59);
  c.textAlign='right';
  text('EVOFRAME',w-37,52,16,'bold','#e4fff4',w*.3);
  if(run.spec.environment){
    const e=atTime(run.spec.environment,index);
    text([e.name,e.seasonName,e.clock].join('  ·  '),w-37,79,16,'normal','#effaff',w*.48);
  }
  c.textAlign='left';
  const gen=(run.trace?'RECORD  '+(f.t+1):(run.spec.world==='office'?'WEEK  ':'GENERATION  ')+f.t)+' / '+(run.trace?run.frames.length:run.spec.steps);
  text(gen,37,622,15,'bold','#c5fa70',w*.35);
  if(pack){
    const details=[pack.people+'  '+f.state.people,pack.stock+'  '+Math.round(f.state.stock)+'%',pack.health+'  '+Math.round(f.state.health)+'%'];
    c.textAlign='right';text(details.join('     ·     '),w-37,622,16,'bold','#edfff3',w*.55);c.textAlign='left';
  }
  text(sceneCaption(run,f),36,662,23,'normal','#fff',w-72);
  c.fillStyle='#ffffff40';c.fillRect(36,688,w-72,3);c.fillStyle='#c5fa70';c.fillRect(36,688,(w-72)*p,3);c.restore();
  return canvas.data();
}
if(dest.endsWith('.png')){
  if(!(+duration>=0&&+duration<=1))throw Error('Specify a poster position between 0 and 1.');
  writeFileSync(dest,render(+duration,2,true));
}else{
  if(!(+duration>0&&+fps>0&&+width%2===0&&+height%2===0))throw Error('Choose a positive duration, frame rate and even dimensions.');
  const encoder=spawn('ffmpeg',['-hide_banner','-loglevel','error','-y','-f','rawvideo','-pixel_format','rgba','-video_size',width+'x'+height,'-framerate',fps,'-i','-','-pix_fmt','yuv420p','-c:v','libx264','-crf','17','-preset','fast','-movflags','+faststart',dest],{stdio:['pipe','ignore','inherit']});
  const done=once(encoder,'close');
  const n=Math.max(2,Math.round(duration*fps));
  for(let i=0;i<n;i++){
    const data=render(i/(n-1),i/fps);
    if(!encoder.stdin.write(data))await once(encoder.stdin,'drain');
  }
  encoder.stdin.end();
  if((await done)[0]!==0)throw Error('Video export failed');
}
