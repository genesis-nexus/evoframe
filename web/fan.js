// The chart of a multiverse: one line for every future, over the rounds. The player and the
// website draw it with the same code.
export const tones={best:'#c4f978',typical:'#8fddff',worst:'#ff9d86',own:'#ffffff',other:'#e6c5ff',good:'#a9ecc0',warn:'#ffce75',bad:'#ff8f7a',plain:'#cfeaf2'};
const toneOf={nuclear:'bad',gone:'bad',fell:'bad',war:'warn',golden:'good',calm:'good'};
function frame(canvas){
  const d=Math.min(3,globalThis.devicePixelRatio||1),W=canvas.clientWidth||320,H=canvas.clientHeight||160;
  if(canvas.width!==Math.round(W*d)||canvas.height!==Math.round(H*d)){canvas.width=Math.round(W*d);canvas.height=Math.round(H*d);}
  return {d,W,H};
}
export function scaleOf({list=[],lines=[],steps}){
  let top=1;for(const f of [...list,...lines])for(const v of f.track)if(v>top)top=v;
  return {top:top*1.06,steps};
}
// `list` are the futures, `marks` the ones with a name, `lines` the runs a person made.
export function drawFan(canvas,{list=[],marks={},lines=[],steps,now=null,ruled=false,grow=1,hover=null,labels=true,unit='Round'}){
  const {d,W,H}=frame(canvas),c=canvas.getContext('2d'),L=labels?34:4,R=10,T=10,B=labels?20:6,{top}=scaleOf({list,lines,steps});
  const X=t=>L+(W-L-R)*t/Math.max(1,steps),Y=v=>T+(H-T-B)*(1-v/top);
  c.setTransform(d,0,0,d,0,0);c.clearRect(0,0,W,H);c.lineJoin=c.lineCap='round';
  const font=getComputedStyle(canvas).fontFamily;c.font='11px '+font;
  if(labels){
    const step=nice(top/3);c.fillStyle='#a9c4cc';c.strokeStyle='#ffffff17';c.lineWidth=1;c.textAlign='right';c.textBaseline='middle';
    for(let v=0;v<=top;v+=step){const y=Math.round(Y(v))+.5;c.beginPath();c.moveTo(L,y);c.lineTo(W-R,y);c.stroke();c.fillText(short(v),L-6,y);}
    c.textBaseline='alphabetic';c.textAlign='left';c.fillText(unit+' 0',L,H-5);c.textAlign='right';c.fillText(String(steps),W-R,H-5);
  }
  const path=(track,from=0)=>{
    const end=Math.min(track.length-1,steps*grow),n=Math.floor(end);c.beginPath();
    for(let i=from;i<=n;i++)i===from?c.moveTo(X(i),Y(track[i])):c.lineTo(X(i),Y(track[i]));
    if(end>n&&n>=from){const v=track[n]+(track[n+1]-track[n])*(end-n);c.lineTo(X(end),Y(v));}
  };
  const from=list[0]?.at??0;
  c.lineWidth=1.1;c.globalAlpha=list.length>60?.2:.32;
  for(const f of list){c.strokeStyle=ruled?tones[toneOf[f.ending]]:tones.plain;path(f.track,from);c.stroke();}
  c.globalAlpha=1;
  const dot=(track,color,r=3)=>{if(grow<1)return;const i=track.length-1;c.fillStyle=color;c.beginPath();c.arc(X(i),Y(track[i]),r,0,7);c.fill();};
  for(const key of ['worst','typical','best'])if(marks[key]){c.strokeStyle=tones[key];c.lineWidth=2;path(marks[key].track,from);c.stroke();dot(marks[key].track,tones[key]);}
  for(const l of lines){
    c.strokeStyle=l.active?tones.own:tones.other;c.lineWidth=l.active?2.6:1.6;c.globalAlpha=l.active?1:.75;path(l.track,l.from||0);c.stroke();c.globalAlpha=1;dot(l.track,c.strokeStyle,l.active?3.6:2.6);
    // Where a branch leaves the run it came from.
    if(l.from&&l.track[l.from]!==undefined){c.fillStyle='#0b2736';c.strokeStyle=l.active?tones.own:tones.other;c.lineWidth=1.6;c.beginPath();c.arc(X(l.from),Y(l.track[l.from]),3.4,0,7);c.fill();c.stroke();}
  }
  if(hover){c.strokeStyle='#fff';c.lineWidth=2.2;path(hover.track,from);c.stroke();}
  if(now!==null){const x=X(Math.min(now,steps));c.strokeStyle='#ffffff8c';c.lineWidth=1;c.setLineDash([3,3]);c.beginPath();c.moveTo(x,T-4);c.lineTo(x,H-B);c.stroke();c.setLineDash([]);}
}
// The future whose line passes closest to a point on the chart.
export function nearest(canvas,x,y,{list=[],lines=[],steps},labels=true){
  const W=canvas.clientWidth,H=canvas.clientHeight,L=labels?34:4,R=10,T=10,B=labels?20:6,{top}=scaleOf({list,lines,steps});
  const t=Math.min(steps,Math.max(0,(x-L)/(W-L-R)*steps)),i=Math.floor(t);let best=null,far=26;
  for(const f of [...lines,...list]){
    const a=f.track[Math.min(i,f.track.length-1)],b=f.track[Math.min(i+1,f.track.length-1)],v=a+(b-a)*(t-i),gap=Math.abs(T+(H-T-B)*(1-v/top)-y);
    if(gap<far){far=gap;best=f;}
  }
  return best;
}
function nice(x){const p=10**Math.floor(Math.log10(Math.max(1,x))),k=x/p;return Math.max(1,(k>5?10:k>2?5:k>1?2:1)*p);}
const short=v=>v>=1e6?+(v/1e6).toFixed(1)+'M':v>=1e4?Math.round(v/1e3)+'k':String(Math.round(v));
