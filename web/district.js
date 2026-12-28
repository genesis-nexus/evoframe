import { clamp,randomFrom } from '../src/scenario.js';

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
export function light(b,pts,rgb,size=1.4,power=1){
  const {ctx,line}=b;
  ctx.save();ctx.globalAlpha*=power;
  for(const [f,a] of [[9,'09'],[5,'14'],[2.3,'37'],[1,'ff']])line(pts,rgb+a,size*f);
  line(pts,'#ffffff9e',size*.36);
  ctx.restore();
}
export function air(v){
  const e=v.env,p=v.pal;
  const n=v.night,d=e?.dusk||0;
  const wet=!!(e?.rain||v.storm);
  const sun=p.mars?'#fc9462':p.venus?'#ffcc88':p.snow?'#daeeff':p.autumn?'#ffb477':wet?'#97c3dc':'#b0e5ff';
  return {n,d,wet,sky:mix(mix(sun,'#fbad88',d),p.lunar?'#040921':'#10284e',n),
    haze:mix(mix(wet?'#b4c6d0':'#ffffee','#ffb079',d),'#366591',n)};
}
// A single skyline continues behind all the panes in the office. The tower
// camera uses a more distant version of the same waterfront.
export function skyline(b,v,x,y,w,h,distant=false){
  const {ctx,rect,grad,glow,line,oval}=b,{n,d,wet,sky,haze}=air(v);
  const height=h;
  const base=y+h*.89;
  const rng=randomFrom(3729+(v.env?.name?.length||0)*37);
  const off=distant?Math.sin(v.t*.12)*8:0;
  ctx.save();
  ctx.beginPath();ctx.rect(x,y,w,h);ctx.clip();
  const top=distant?mix('#081629','#030a16',n):mix(sky,'#183760',.48);
  const rim=distant?mix('#173557',sky,.12):haze;
  rect(x,y,w,h,grad(0,y,0,base,top,rim));
  glow(x+w*.68,base-h*.22,h*.63,h*.47,distant?sky+'12':haze+'af');
  if(!distant&&n<.7&&!wet){
    const sx=x+w*(v.env?.hour<12?.27:.73),sy=base-h*(.57-.22*d);
    glow(sx,sy,95,95,'#fff1c199');oval(sx,sy,9,9,'#fffde4');
  }
  if(n>.2||distant||v.pal.space)for(let j=0;j<(distant?89:38);j++)
    oval(x+rng()*w,y+rng()*h,.35+rng()*.5,.62,'#efffff66');
  const width=distant?56:26;
  for(let layer=0;layer<3;layer++){
    let u=x-23+off*(.26+.37*layer);
    const baseY=base+layer*height*.05;
    while(u<x+w){
      const span=width*(.45+rng()*1.12),rise=height*(.095+rng()*.41+(2-layer)*.084);
      const py=baseY-rise;
      const edge=span*.22;
      const wall=distant?mix('#08192c','#112744',rng()*.75+.05):
        mix(mix('#89adc5','#213f63',.18*layer+.37*rng()),'#0d1c3e',n*.81);
      const lit=mix(wall,distant?'#5591b5':haze,distant?.085:.22);
      rect(u,py,span,rise,wall);rect(u,py,edge,rise,lit);
      rect(u,py,span,.9,lit);
      const cap=rng();
      if(cap>.46){
        rect(u+span*.19,py-4,span*.51,4,wall);
        if(cap>.73){
          line([[u+span*.54,py-4],[u+span*.54,py-16]],lit,1);
          const k=.62+.32*Math.sin(v.t*3+u*.04);
          glow(u+span*.54,py-16,7*k,7*k,'#ff472299');
          oval(u+span*.54,py-16,1.05,1.05,'#ff887b');
        }
      }
      const step=distant?10:6;
      for(let j=py+step;j<baseY-3;j+=step){
        const g=rng();
        if(g<.44)continue;
        const start=u+edge+2+rng()*span*.25,ww=span*(.1+rng()*.35);
        rect(start,j,ww,distant?1.3:1.2,g>.82?(distant?'#ffbc6b45':'#ffe7a598'):(distant?'#9bd8fa32':'#d5f9ff60'));
      }
      u+=span+width*rng()*.18;
    }
    rect(x,y,w,h,grad(0,baseY-h*.6,0,baseY,'#08193500',distant?'#050d1e7a':sky+'54'));
  }
  if(wet||v.pal.snow||v.env?.dust){
    const flake=v.pal.snow&&!v.storm;
    for(let i=0;i<(distant?158:110);i++){
      const sx=x+((rng()*w+v.t*(flake?14:48))%w);
      const sy=y+(rng()*h+v.t*(flake?29:232))%h;
      if(flake)oval(sx,sy,1.4,1.4,'#fffefeae');
      else line([[sx,sy],[sx-2,sy+10]],v.env?.dust?'#ffb15d57':distant?'#bcf6ff2a':'#c2e7ff85',.84);
    }
  }
  ctx.restore();
}
export function district(b,v,w,h,tower){
  const {ctx,line,grad,rect,oval,glow}=b;
  const {sky}=air(v);
  const accent=schemes[v.lane][0];
  rect(-w,-h,w*2,h*2,grad(0,-h,0,h,'#030913',mix('#051224',sky,.04),'#030b15'));
  const ground=49;
  // Keep skyline spacing stable when the camera dollies in.
  const viewWidth=1220;
  skyline(b,v,-viewWidth,-424,viewWidth*2,ground+426,true);
  const vanish=-122;
  rect(-w,ground,w*2,h,grad(0,ground,0,ground+290,'#0d1c2c','#041123','#050f1f'));
  for(let j=-26;j<=26;j++){
    line([[j*50,ground],[j*50*(h-vanish)/(ground-vanish),h]],'#649fc62a',.8);
  }
  for(let z=ground+3;z<h;z+=(z-vanish)*.119)
    line([[-w,z],[w,z]],'#669dcc29',.85);
  glow(0,ground,930,114,'#4889b926');
  glow(0,196,390,102,accent+'23');
  const rng=randomFrom(332);
  for(let i=0;i<25;i++){
    const sign=i%2===0?-1:1;
    const k=(rng()+v.t*(.024+.032*rng()))%1;
    const y=ground+5+rng()*226,dx=sign*(130+640*(1-k));
    const col=i%3===0?'#f8994c':accent;
    const slope=(y-ground)*.16*sign;
    ctx.save();ctx.globalAlpha=.72*Math.sin(k*Math.PI);
    line([[dx,y],[dx+sign*71,y+slope]],grad(dx,y,dx+sign*71,y+slope,col+'c5',col+'00'),1.45);
    glow(dx,y,11,5,col+'a5');oval(dx,y,2.6,1.1,col);ctx.restore();
  }
  if(!tower)rect(-w,-h,2*w,2*h,'#020c1e50');
  const rng2=randomFrom(442);
  for(let i=0;i<91;i++){
    const u=rng2()*1610-805,py=rng2()*574;
    const y=295-(py+v.t*4.5)%575;
    oval(u,y,1.05,1.05,i%6?'#c0f5ff57':accent+'aa');
  }
}
export function insignia(b,x,y,s,lane,color){
  const {line,glow}=b;
  b.at(x,y,s,()=>{
    const c=color||schemes[lane][0];
    glow(0,0,35,29,c+'94');
    if(lane===0){
      light(b,[[-11,0],[0,-15],[11,0],[0,15],[-11,0]],c,1.7);
      line([[-11,0],[11,0]],'#fff6c8',1.3);line([[0,-15],[0,15]],'#fff6c8',1.15);
    }else if(lane===1){
      for(const a of [-7,0,7])light(b,[[-14,a],[0,a+5],[14,a]],c,1.8);
      light(b,[[-14,-7],[0,-12],[14,-7]],c,1.8);
    }else{
      light(b,[[-12,-11],[12,-11],[12,6],[-12,6],[-12,-11]],c,1.8);
      line([[0,6],[0,12]],c,2);line([[-8,12],[8,12]],c,2);
    }
  });
}
