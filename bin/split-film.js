// Both strategies use the same lens and local clock. Sizes are in a 900-unit space.
import { drawFrame } from '../web/scene.js';
import { compareStory, laneFrame, letters } from '../src/comparison.js';
import { planets, atTime } from '../src/environment.js';
import { packFor } from '../src/scenario.js';

export function comparisonMovie(run,canvas,createCanvas){
  const {spec,lanes}=run, pack=packFor(spec);
  const c=canvas.getContext('2d');
  const scale=canvas.height/900,w=canvas.width/scale;
  const margin=38,gap=18,count=lanes.length,pw=(w-margin*2-gap*(count-1))/count,ph=647,top=108;
  const views=lanes.map(()=>createCanvas(Math.ceil(pw*scale),Math.ceil(ph*scale)));
  const accents=spec.world==='office'?['#ffac60','#54eaff','#c9a4ff']:['#c6fa78','#86deff','#ffc880'];
  const text=(str,x,y,size,weight,color,max,align='left')=>{
    c.font=weight+' '+size+'px "DejaVu Sans", "Arial", sans-serif';
    c.fillStyle=color;c.textAlign=align;c.fillText(str,x,y,Math.max(1,max));
  };
  const white='#f4fbff', muted='#b7d4db';
  return function paint(t,secs,p){
    c.save();c.scale(scale,scale);
    const sky=atTime(spec.environment,t);
    const bg=c.createLinearGradient(0,0,w,900);
    bg.addColorStop(0,'#102d40');bg.addColorStop(1,'#041622');c.fillStyle=bg;c.fillRect(0,0,w,900);
    text('EVOFRAME',margin,39,16,'bold',accents[0],w*.2);
    text(spec.title,margin-2,80,36,'bold',white,w*.43);
    text(planets[sky.planet].name+'   /   '+sky.name,w-margin,44,21,'bold',white,w*.45,'right');
    text(sky.seasonName+'     ·     '+sky.phase+'     ·     '+sky.clock,w-margin,78,21,'normal',muted,w*.45,'right');
    lanes.forEach((l,i)=>{
      const cur=laneFrame(l,t),old=laneFrame(l,Math.max(0,t-1)),swatch=accents[i];
      const x=margin+i*(pw+gap);
      drawFrame(views[i],l,t,{clock:secs,lane:i,officeView:'tower',center:spec.world==='office'?.588:.57,heightUnit:spec.world==='office'?1050:803,widthUnit:1030});
      c.save();c.translate(x,top);c.beginPath();c.roundRect(0,0,pw,ph,26);c.clip();
      c.drawImage(views[i],0,0,pw,ph);
      const overlay=c.createLinearGradient(0,0,0,ph);
      for(const [k,col] of [[0,'#021629ec'],[.22,'#041729a8'],[.34,'#05182600'],[.8,'#03152300'],[1,'#021629fa']])overlay.addColorStop(k,col);
      c.fillStyle=overlay;c.fillRect(0,0,pw,ph);
      c.fillStyle=swatch;c.beginPath();c.arc(47,47,18,0,2*Math.PI);c.fill();
      text(letters[i],47,54,20,'bold','#03182c',24,'center');
      text(l.name,80,56,27,'bold',white,pw-104);
      const cell=(pw-56)/3;
      ['people','stock','health'].forEach((key,j)=>{
        const n=Math.round(cur.state[key]),d=n-Math.round(old.state[key]);
        const left=30+cell*j, value=n+(j?'%':'');
        text(pack[key],left,95,18,'normal',muted,cell-7);
        text(value,left,132,31,'bold',white,cell*.59);
        const start=Math.min(cell*.59,c.measureText(value).width)+8;
        if(d)text((d<0?'−':'+')+Math.abs(d),left+start,130,18,'bold',d>0?'#c6fa78':'#ffb5a8',cell-start-10);
      });
      const g=cur.candidates[0]?.genes;
      const action= !cur.state.people?'Population lost':!g?'Starting conditions':l.controller==='fixed'?'Equal allocation':pack.actions[g.indexOf(Math.max(...g))]+'   ·   '+Math.round(100*Math.max(...g))+'%';
      c.fillStyle=swatch;c.beginPath();c.arc(35,ph-37,6,0,2*Math.PI);c.fill();
      text(action,54,ph-30,20,'bold',white,pw-75);
      if(spec.world==='office'){
        const backlog=Math.round(cur.state.backlog);
        const high=Math.max(20,...lanes.flatMap(v=>v.frames.slice(0,Math.floor(t)+1).map(f=>f.state.backlog)));
        const x0=30,x1=pw-30,baseline=ph-91;
        const chartColor=backlog>25?'#ffb18e':'#98e4d2';
        text('Backlog   '+backlog,x0,baseline,18,'normal',white,pw*.34);
        const start=pw*.405;
        c.beginPath();c.moveTo(start,baseline);c.lineTo(x1,baseline);c.strokeStyle='#a6cdff4a';c.lineWidth=1.5;c.stroke();
        c.beginPath();let endX=start,endY=baseline;
        for(let j=0;j<=cur.t;j++){
          endX=start+(x1-start)*j/spec.steps;endY=baseline-l.frames[j].state.backlog/high*34;
          if(!j)c.moveTo(endX,endY);else c.lineTo(endX,endY);
        }
        c.strokeStyle=chartColor;c.lineWidth=3;c.stroke();
        c.fillStyle=chartColor;c.beginPath();c.arc(endX,endY,4,0,2*Math.PI);c.fill();
      }
      c.strokeStyle='#bbecff50';c.lineWidth=2;c.beginPath();c.roundRect(0,0,pw,ph,26);c.stroke();c.restore();
    });
    text('GEN  '+String(Math.floor(t)).padStart(2,'0')+'  /  '+spec.steps,margin,818,22,'bold',accents[0],w*.18);
    text(compareStory(run,t),w-margin,818,25,'normal',white,w*.73,'right');
    const length=w-2*margin;
    c.fillStyle='#50707e';c.fillRect(margin,854,length,4);c.fillStyle=accents[0];c.fillRect(margin,854,length*p,4);
    for(const e of spec.events){
      c.fillStyle='#ffcd7d';c.beginPath();c.arc(margin+length*e.at/run.frames.length,856,5,0,2*Math.PI);c.fill();
    }
    c.fillStyle=accents[0];c.beginPath();c.arc(margin+length*p,856,8,0,2*Math.PI);c.fill();c.restore();
  };
}
