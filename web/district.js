import { clamp } from '../src/scenario.js';

// Primary lights and secondary metal reflections, in comparison order.
export const schemes=[
  ['#ffac60','#ffe6ba','#955227','#241f28'],
  ['#54eaff','#c3fdff','#237994','#102539'],
  ['#c9a4ff','#ede4ff','#654caa','#231d3f']
];
export function mix(a,b,t){
  t=clamp(t,0,1);
  const u=parseInt(a.slice(1),16),v=parseInt(b.slice(1),16);
  return '#'+[16,8,0].map(s=>Math.round((u>>s&255)*(1-t)+(v>>s&255)*t).toString(16).padStart(2,'0')).join('');
}
export function beam(b,pts,rgb,size=1.4,power=1){
  const {ctx,line}=b;
  ctx.save();ctx.globalAlpha*=power;
  for(const [f,a] of [[9,'09'],[5,'14'],[2.3,'37'],[1,'ff']])line(pts,rgb+a,size*f);
  line(pts,'#ffffff9e',size*.36);
  ctx.restore();
}
export function insignia(b,x,y,s,lane,color){
  const {line,glow}=b;
  b.at(x,y,s,()=>{
    const c=color||schemes[lane][0];
    glow(0,0,35,29,c+'94');
    if(lane===0){
      beam(b,[[-11,0],[0,-15],[11,0],[0,15],[-11,0]],c,1.7);
      line([[-11,0],[11,0]],'#fff6c8',1.3);line([[0,-15],[0,15]],'#fff6c8',1.15);
    }else if(lane===1){
      for(const a of [-7,0,7])beam(b,[[-14,a],[0,a+5],[14,a]],c,1.8);
      beam(b,[[-14,-7],[0,-12],[14,-7]],c,1.8);
    }else{
      beam(b,[[-12,-11],[12,-11],[12,6],[-12,6],[-12,-11]],c,1.8);
      line([[0,6],[0,12]],c,2);line([[-8,12],[8,12]],c,2);
    }
  });
}
