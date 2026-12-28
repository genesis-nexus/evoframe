// A short, silent film of the supplied three-strategy office comparison.
// Optional renderer dependencies are the same as for bin/film.js.
import { createRequire } from 'node:module';
import { once } from 'node:events';
import { spawn } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { officeComparison } from '../src/demos.js';
import { atTime } from '../src/environment.js';
import { clamp } from '../src/scenario.js';
import { drawFrame } from '../web/scene.js';
import { brushes } from '../web/art.js';
import { palette } from '../web/atmosphere.js';
import { district,insignia,schemes } from '../web/district.js';
import { tower } from '../web/tower.js';

const {createCanvas}=createRequire(import.meta.url)('@napi-rs/canvas');
const [dest='office.mp4',when='0']=process.argv.slice(2);
const w=1600,h=900,screen=createCanvas(w,h),c=screen.getContext('2d');
const source=officeComparison(),fps=24;
const white='#f0f6ff',muted='#b2cadc',ink='#030c19';
const cuts=[0,4.75,9.5,13.5,17.75,22,27.5];
const smooth=x=>x*x*(3-2*x);
function text(str,x,y,size,col=white,align='center',font='bold',max=1450){
  c.textAlign=align;
  c.fillStyle=col;
  c.font=(font==='mono'?'normal':font)+' '+size+'px '+(font==='mono'?'"DejaVu Sans Mono",monospace':'"Space Grotesk","Inter","DejaVu Sans",sans-serif');
  c.fillText(String(str),x,y,max);
}
function view(j,t,clock){
  const run=source.lanes[j],frame=run.frames[Math.floor(t)],env=atTime(run.spec.environment,t);
  const old=run.frames[Math.max(0,frame.t-1)].state;
  const amount=smooth(clamp((t-frame.t)*2.2,0,1));
  const state={...frame.state,people:old.people+(frame.state.people-old.people)*amount};
  return {run,frame,t:clock,state,env,night:env.night,pal:palette(env),lane:j,seed:run.spec.seed,start:run.spec.people};
}
function header(b,index,clock){
  b.rect(0,0,w,95,b.grad(0,0,0,95,'#020b17ef','#020b1700'));
  for(let i=0;i<3;i++)b.line([[74+i*11,49],[80+i*11,32-i*2]],schemes[i][0],4.7);
  text('EVOFRAME    /    COLOMBO',133,49,19,muted,'left','mono');
  text('WEEK  '+String(Math.floor(index)).padStart(2,'0')+'  /  20',1524,49,20,white,'right','mono');
  const at=i=>76+i*1448/20;
  b.line([[76,73],[1524,73]],'#45627b',1.25);
  for(let i=0;i<=20;i++)b.line([[at(i),69],[at(i),77]],'#7998b3',1.4);
  const x=at(Math.min(20,index));
  b.line([[76,73],[x,73]],'#c5e6ff',1.65);b.glow(x,73,29,21,'#4098ff');b.oval(x,73,5,5,'#edfcff');
}
function exterior(b,index,clock,opening){
  const frame=view(0,index,clock);
  c.save();c.translate(800,485);c.scale(.94,.94);
  district(b,frame,860,575,true);c.restore();
  for(let i=0;i<3;i++){
    const v=view(i,index,clock),color=schemes[i][0];
    const x=324+i*476;
    c.save();c.translate(x,474);c.scale(.761,.761);
    tower(b,v,370,390,false);c.restore();
    insignia(b,x-105,724,.83,i);
    text(v.run.name.toUpperCase(),x+21,732,21,color,'center','mono');
    text(v.frame.state.people,x,807,72,color);
    text('engineers',x,848,26,muted,'center','normal');
  }
  b.rect(0,0,w,308,b.grad(0,0,0,308,'#030c19','#030c19da','#030c1900'));
  text(opening?'One office. Three bosses.':'The same 40-person start.',800,143,58);
  text(opening?'Three strategies. Twenty simulated weeks.':'The lights follow the size of each team.',800,189,29,muted,'center','normal');
}
function interior(b,index,clock,lane,x,y,zoom,headline){
  const v=view(lane,index,clock);
  drawFrame(screen,v.run,index,{lane,clock,center:.55,widthUnit:960,heightUnit:724,zoom,panX:x,panY:y});
  const key=schemes[lane][0];
  b.rect(0,0,w,190,b.grad(0,0,0,190,'#020a18fe','#020a18c1','#020a1800'));
  b.rect(0,634,w,266,b.grad(0,634,0,900,'#030c1900','#030c19cb','#030c19'));
  text(v.env.seasonName.toUpperCase()+'    /    '+v.env.clock,1523,118,18,'#e3ebf4','right','mono');
  insignia(b,91,765,.8,lane);
  text(v.run.name.toUpperCase(),124,773,22,key,'left','mono');
  text(headline,76,843,41,white,'left','bold',880);
  const state=v.frame.state;
  [['Staff',state.people],['Morale',Math.round(state.health)+'%'],['Backlog',Math.round(state.backlog)]].forEach(([label,value],i)=>{
    text(label,1098+i*172,776,22,muted,'center','normal');
    text(value,1098+i*172,839,51,key);
  });
}
function render(sec){
  c.setTransform(1,0,0,1,0,0);c.lineJoin='round';c.lineCap='round';
  const b=brushes(c);
  let j=cuts.findIndex(t=>t>sec)-1;
  if(j<0)j=cuts.length-2;
  const u=clamp((sec-cuts[j])/(cuts[j+1]-cuts[j]),0,1),q=smooth(u);
  const index=[Math.min(4.99,Math.max(0,(u-.19)*6.2)),5+2.98*u,8+3.98*u,12+4.4*u,16.4+2.3*u,Math.min(20.68,18.7+u*3.85)][j];
  if(j===0||j===5)exterior(b,index,sec,j===0);
  if(j===1)interior(b,index,sec,1,9+205*q,10+34*q,1+1.05*q,'Hiring freezes for six weeks.');
  if(j===2)interior(b,index,sec,0,-125+63*q,22-21*q,2.21-.56*q,'A deadline hits in week eight.');
  if(j===3)interior(b,index,sec,0,-35+23*q,28-14*q,1.28-.27*q,'Work piles up as the team shrinks.');
  if(j===4)interior(b,index,sec,1,54-59*q,20-10*q,1.39-.38*q,'The morale-first team keeps growing.');
  header(b,index,sec);
  const edge=Math.min(...cuts.slice(1,-1).map(x=>Math.abs(sec-x)));
  if(edge<.19){
    c.save();c.globalAlpha=1-smooth(edge/.19);b.rect(0,0,w,h,ink);c.restore();
  }
  return screen;
}
if(dest.endsWith('.png')){
  writeFileSync(dest,render(Number(when)).toBuffer('image/png'));
}else{
  const enc=spawn('ffmpeg',['-loglevel','error','-y','-f','rawvideo','-pix_fmt','rgba','-s',w+'x'+h,'-r',String(fps),'-i','-','-an','-c:v','libx264','-crf','17','-preset','fast','-threads','4','-pix_fmt','yuv420p','-movflags','+faststart',dest],{stdio:['pipe','ignore','inherit']});
  const done=once(enc,'close');
  for(let i=0;i<Math.round(cuts.at(-1)*fps);i++){
    if(!enc.stdin.write(render(i/fps).data()))await once(enc.stdin,'drain');
  }
  enc.stdin.end();if((await done)[0]!==0)throw Error('Video encoding failed.');
}
