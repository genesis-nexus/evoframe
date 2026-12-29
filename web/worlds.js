import { stroll } from './people.js';
import { celestial } from './atmosphere.js';
import { iso, TAU } from './art.js';
import { randomFrom, clamp } from '../src/scenario.js';

function ground(b,w,h,colors){
  b.rect(-w,-h,w*2,h*2,b.grad(0,-h,0,h,...colors));
  for(let j=-36;j<=36;j++) for(let s of [1,-1])
    b.line([[-w,-s*w*.49+j*59],[w,s*w*.49+j*59]],'#a4d6f211',1);
}
function stars(b,w,h,seed,t){
  let rng=randomFrom(seed);
  for(let j=0;j<650;j++){
    const x=(rng()-.5)*2400,y=(rng()-.5)*1490;
    if(Math.abs(x)>w||Math.abs(y)>h)continue;
    const r=rng()*1.27+.15;
    b.oval(x,y,r,r,'rgba(221,246,255,'+(.53+.37*Math.sin(j*34+t))+')');
    if(j%28===0)b.glow(x,y,6,6,'#98c4ff8c');
  }
}
function dome(b,x,y,r,t){
  const {at,poly,line,oval,grad,rect,glow}=b;
  at(x,y,r,()=>{
    oval(9,3,55,19,'#52253882');oval(0,1,47,20,'#432f4f');oval(0,-5,47,21,'#dbd3c9');
    oval(0,-6,41,18,'#513050');oval(0,-10,41,17,'#ffb546');
    const arc=[[-43,-11],[-40,-26],[-28,-42],[-10,-52],[6,-54],[24,-47],[38,-33],[44,-12],[30,-1],[0,6],[-27,1]];
    poly(arc,grad(-28,-45,20,-4,'#c2fbfa','#65d5de','#3c73a1','#233861'));
    poly([[-40,-26],[-28,-42],[-10,-52],[6,-54],[-15,-28]],'#f2ffff90');
    for(let u of [-1,1]){
      line([[u*43,-11],[u*29,-26],[u*16,-29],[0,-30],[0,6]],'#f6e9bf',2);
      line([[u*27,1],[u*29,-26],[u*16,-44],[6,-54],[0,-30],[u*27,1]],'#ece2c8',1.8);
    }
    line([...arc,arc[0]],'#f7e9ca',2);
    rect(-8,-5,17,18,'#dcdada');rect(-5,-2,11,14,'#30375d');
    if(Math.sin(t*3+x)>.2){oval(0,-52,2,2,'#ff643b');glow(0,-52,12,12,'#ff703882');}
  });
}
function solar(b,x,y,s) {
  b.at(x,y,s,()=>{
    b.shade(0,0,39,15);b.box(0,0,3,3,18,'#d9d1cc');
    const p=(a,d)=>[a-d,a*.49+d*.78-21];
    b.poly([p(-32,-16),p(32,-16),p(32,16),p(-32,16)],'#324d9b');
    for(let a=-32;a<=32;a+=8)b.line([p(a,-16),p(a,16)],'#78bde0',1.35);
    for(let d=-16;d<=16;d+=8)b.line([p(-32,d),p(32,d)],'#ced3ed',1.4);
  });
}
export function orbit(b,v,w,h) {
  const {frame,t,state,seed}=v,{poly,line,rect,oval,glow,grad,at,box,ctx,path}=b;
  rect(-w,-h,2*w,2*h,grad(0,-h,0,h,...(v.pal.sky||['#111334','#35214f','#172143'])));
  glow(-210,-120,760,375,'#a14c7b86');stars(b,w,h,42,t);
  if(v.pal.space)celestial(b,v,w,h);
  else at(292,-192,1,()=>{
    glow(0,0,116,116,'#f6a88786');
    oval(0,0,69,69,grad(-48,-49,40,57,'#ffdb9e','#f58966','#aa4156','#42254f'));
    at(0,0,1,()=>{
      ctx.beginPath();ctx.ellipse(0,0,123,18,0,0,Math.PI);ctx.strokeStyle='#ffdd94af';ctx.lineWidth=7;ctx.stroke();
      ctx.beginPath();ctx.ellipse(0,0,131,21,0,0,Math.PI);ctx.strokeStyle='#f5eef1';ctx.lineWidth=1.4;ctx.stroke();
    },-.29);
  });
  const ledge=[[-454,6],[-400,-48],[-344,-62],[-287,-122],[-200,-124],[-86,-176],[13,-160],[73,-177],[181,-135],[202,-107],[312,-95],[433,-19],[450,20],[376,45],[326,97],[213,111],[177,156],[60,184],[-47,170],[-98,190],[-207,132],[-285,120],[-361,64],[-407,60]];
  for(let i=1;i<ledge.length;i++){
    let [x,y]=ledge[i-1],[u,z]=ledge[i];
    if(x<=u)continue;
    poly([[x,y],[u,z],[u*.94,z+40],[x*.94,y+40]],y<z?'#7e3740':'#ac5042');
    poly([[x,y+4],[u,z],[u*.94,z+36]],'#41153045');
  }
  poly(ledge,grad(-200,-100,290,123,...(v.pal.land||['#f89859','#d76943','#ad4f3a'])));
  const rng=randomFrom(seed);
  ctx.save();path(ledge,true);ctx.clip();
  for(let i=0;i<220;i++){
    let x=(rng()-.5)*900,y=(rng()-.5)*370,s=rng()*16;
    oval(x,y,s,s*.4,'#6d273945');oval(x,y+2,s*.87,s*.39,'#f2a86889');
  }
  b.specks(0,0,900,370,510,seed,['#b44c2e','#feba73','#793248']);
  ctx.restore();
  for(let [x,y,s] of [[-252,-94,1.25],[-333,-46,.8],[-173,-89,.92],[18,-114,1.08],[365,4,.7]]){
    at(x,y,s,()=>{
      poly([[-74,9],[-41,-58],[-39,-82],[5,-89],[29,-75],[40,-21],[63,8],[4,23]],'#8a3d3b');
      poly([[-74,9],[-41,-58],[-39,-82],[8,-72],[-3,21]],'#da6242');
      poly([[-39,-82],[5,-89],[29,-75],[8,-72]],'#f79d62');
      poly([[-74,9],[-41,-58],[-48,15]],'#ffc28872');
    });
  }
  if(v.pal.lunar||v.pal.snow||v.pal.venus){
    for(const [x,y,s] of [[-252,-94,1.25],[-333,-46,.8],[-173,-89,.92],[18,-114,1.08],[365,4,.7]]){
      at(x,y,s,()=>{poly([[-74,9],[-41,-58],[-39,-82],[5,-89],[29,-75],[40,-21],[63,8],[4,23]],v.pal.land[0]);poly([[-74,9],[-41,-58],[-39,-82],[8,-72],[-3,21]],v.pal.land[1]);poly([[-39,-82],[5,-89],[29,-75],[8,-72]],v.pal.land[2]);});
    }
  }
  const sites=[[-96,-37,1.34],[49,-66,.95],[-212,18,1],[2,38,1.38],[-136,84,.89],[104,11,.85],[-45,121,.86],[113,102,.9],[225,56,.73],[-268,-29,.66],[87,-111,.62],[38,135,.86],[278,11,.61]];
  const scale=i=>clamp(state.structures+(v.env?Math.max(0,state.people/v.start-1)*2:0)-(i-4),0,1);
  sites.forEach(([x,y],i)=>{
    if(!i||!scale(i))return;
    let p=[sites[(i-1)%4].slice(0,2),[x,y]];
    line(p,'#432746',12);line(p,'#b4afbc',9);line(p,'#fce9c0',3);
  });
  for(let i=0;i<5;i++)solar(b,113+i*39,-21-i*12,.74);
  for(let i=0;i<4;i++)solar(b,-307+i*38,65+i*14,.63);
  at(286,-8,1.14,()=>{
    oval(0,2,53,22,'#603142');oval(0,-4,52,21,'#99869a');oval(0,-6,40,15,'#493659');
    poly([[-14,-8],[-33,3],[-22,-37],[-13,-50],[14,-50],[28,-34],[31,3],[13,-7]],'#d84b36');
    poly([[-17,-11],[-17,-96],[0,-128],[17,-96],[17,-11],[0,-2]],'#fbebe2');
    poly([[0,-113],[17,-96],[17,-11],[0,-2]],'#bfbdc8');
    poly([[-17,-96],[0,-128],[17,-96],[0,-90]],'#fe6731');
    rect(-17,-39,34,11,'#dd462e');oval(0,-72,11,11,'#775f6c');oval(0,-72,8,8,'#45b5db');
    if(frame.events.some(e=>e.effect==='aid'))glow(0,-10,43,30,'#ffce36');
  });
  // Crews and domes share one depth order, so people pass behind the buildings.
  const jobs=sites.map(([x,y,z],i)=>[y,()=>{const k=z*scale(i);if(k){dome(b,x,y,k,t);if(state.stock>24)b.lamp(x,y-13,48*k,"cold");}}]);
  for(let i=0;i<4;i++)jobs.push([60+i*9,()=>{
    const x=163+i*23,y=60+i*9;
    box(x,y,9,9,40,'#edecdb','#c5d5d6','#8689a5');
    rect(x-9,y-20,18,5,'#48486c');rect(x-9,y-20,.18*state.stock,5,'#72f1da');
  }]);
  for(let i=0;i<clamp(Math.ceil(6*state.people/v.start),0,16);i++){
    // Suited crews walk between the domes, tanks and rocket.
    const y=84+Math.sin(i*41)*31,k=8+7*(i%4);
    const {x,y:z,...gait}=stroll([65-128+i%5*22,y-k*.5],[65+128-i%3*31,y+k*.5],i*2.26+t*.1,1.24);
    jobs.push([z,()=>b.person(x,z,1.24,t+i,null,false,1,i,{...gait,outfit:'suit',carry:i%4===2?'crate':null,wave:i%4===1?Math.max(0,Math.sin(t*.7+i)*4-3):0})]);
  }
  jobs.sort((a,b)=>a[0]-b[0]).forEach(([,draw])=>draw());
  b.flag(-184,104,1.54,t);
  for(let i=0;i<14;i++)b.stone(228*Math.sin(9*i),137-Math.abs(32*Math.sin(9*i))+Math.cos(i)*12,.77,['#f0a068','#cd6037','#983946','#803142']);
}
export function traceCity(b,v,w,h) {
  const {t,frame,run}=v;
  ground(b,w,h,['#101d35','#24405c','#13152f']);stars(b,w,h,7,t);
  b.glow(0,40,589,318,'#36778a91');
  const coords=new Map(), index=frame.t, start=Math.max(0,index-34);
  const blocks=run.frames.slice(start,index+1).map((f,i)=>{
    const u=i%7-3,d=Math.floor(i/7)-2;
    const [x,y]=iso(0,67,u*75,d*75);
    const height=f.norm*135+12;
    const obj={x,y,height,f};
    coords.set(f.entry.child_id,obj);return obj;
  });
  for(let i=0;i<35;i++){
    const [x,y]=iso(0,67,(i%7-3)*75,(Math.floor(i/7)-2)*75);
    b.box(x,y,35,35,18,'#304b68','#1b384a','#112639');
    b.box(x,y-18,29,29,2,'#40617e');
  }
  for(const {x,y,height,f} of [...blocks].sort((a,b)=>a.y-b.y)){
    const c=['#6edbd5','#9b9cff','#ffb75a','#fb8ea4'][Math.abs(f.entry.island_id)%4];
    const now=f===frame;
    b.box(x,y-19,21,21,height,now?'#dbfc76':c,now?'#accf46':undefined,now?'#79a539':undefined);
    for(let j=32;j<height+12;j+=15)b.line([[x-42,y-j],[x,y+20.6-j],[x+42,y-j]],'#102c536a',3);
    if(now){b.glow(x,y-height-18,90,68,'#ccff7e70');b.flag(x,y-height-19,1.4,t,'#ff853f');}
  }
  for(let {x,y,height,f} of blocks){
    const src=coords.get(f.entry.parent_id);
    if(!src||src.f.t>=f.t)continue;
    const p=[src.x,src.y-src.height-20],q=[x,y-height-20];
    const pts=Array.from({length:18},(_,i)=>{const a=i/17;return [p[0]*(1-a)+q[0]*a,p[1]*(1-a)+q[1]*a-57*Math.sin(Math.PI*a)];});
    b.line(pts,f===frame?'#f4ffae':'#edfaff72',f===frame?3:1.5);
    b.oval(...pts[Math.floor(t*12)%18],3,3,'#f6ffc2');
  }
}

// A declarative city scene. Model-specified zones select local drawing functions only.
function block(b,x,y,w,d,h,palette,lit){
  const {box,poly}=b;
  const paint=[['#d8fff5','#91ccd3','#436f95'],['#ffde98','#f58857','#b04845'],['#f9f2d3','#e7bd90','#a56753'],['#cce8ff','#7293b6','#4b598b']][palette];
  box(x,y,w,d,h,...paint);
  for(let z=6;z<h-4;z+=10){
    for(let i=-w+3;i<w-4;i+=8){
      let p=(a,r)=>iso(x,y,a,d,r);
      poly([p(i,z),p(i+5,z),p(i+5,z+5),p(i,z+5)],lit&&((z+i)%4===1)?'#fff59e':'#3b647a');
    }
    for(let i=-d+3;i<d-4;i+=8){
      let p=(a,r)=>iso(x,y,w,a,r);
      poly([p(i,z),p(i+5,z),p(i+5,z+5),p(i,z+5)],lit&&(z+i)%3?'#ffe499':'#273d5a');
    }
  }
  box(x,y-h,w+1,d+1,3,paint[0]);
  box(x,y-h-3,5,6,4,'#b6c3c7');
}
export function city(b,v,w,h){
  const {t,state,seed,run,frame,night}=v,{box,line,glow,oval,rect}=b;
  ground(b,w,h,v.pal.sky||['#122b4f','#367884','#103a56']);
  celestial(b,v,w,h);
  glow(0,95,625,342,'#4fd8c98c');
  const p=(a,d,z=0)=>iso(0,15,a,d,z);
  for(let j=0;j<300;j++){
    let x=802*Math.sin(j*168.757),y=390*Math.cos(j*5.132);
    oval(x,y,5+Math.sin(t+j)*4,.73,'#bdf4fb7a');
  }
  box(0,48,227,227,31,'#c89972','#966146','#673f3d');
  box(0,17,229,229,5,'#455465','#ffe099','#cda369');
  for(const i of [-216,-72,72,216])for(let k of [false,true]){
    const road=a=>k?p(a,i,4):p(i,a,4);
    for(let a=-217;a<207;a+=15)line([road(a),road(a+7)],'#ffebbb',1.6);
  }
  const jobs=[],lit=state.stock>28&&!frame.events.some(e=>e.effect==='shortage');
  for(let i=0;i<9;i++){
    const u=i%3-1,d=Math.floor(i/3)-1,[x,y]=p(144*u,144*d,3);
    const zone=run.spec.design.zones[i];
    const lawn=['park','housing','clinic','lab'].includes(zone);
    box(x,y,58,58,5,lawn?(v.pal.land?.[0]||'#85ba64'):'#c7bba1','#ecd597','#a89b88');
    box(x,y-5,51,51,1,lawn?(v.pal.land?.[1]||'#9dce61'):'#ddd8bc');
    jobs.push({y,draw:()=>{
      const base=y-6,up=clamp(state.structures-(i-1),0,1);
      if(zone==='tower'){
        block(b,x-21,base-4,20,22,95+up*36,0,lit);
        block(b,x+30,base+5,19,17,61,3,lit);
        b.flag(x-21,base-105-up*36,.8,t);
      }else if(zone==='solar'){
        for(let k=0;k<4;k++)solar(b,x+(k%2-.5)*66,base-31+Math.floor(k/2)*50,.74);
        box(x,base+42,9,9,10+state.stock*.23,'#c6e9e7','#71dabb','#528f94');
      }else if(zone==='park'){
        oval(x,base,38,19,'#dce1a2');oval(x,base,32,16,'#44c8c9');
        for(let j=0;j<8;j++)b.tree(x+58*Math.sin(j*TAU/8),base+33*Math.cos(j*TAU/8),.81+(j%3)*.11,j%3);
      }else if(zone==='factory'||zone==='depot'){
        block(b,x+8,base-8,32,23,zone==='factory'?40:29,zone==='factory'?1:2,lit);
        if(zone==='factory'){
          for(let j=0;j<2;j++){
            const a=x-38+j*23,e=base-28;
            for(let n=0;n<5;n++)box(a,e-n*15,6,6,15,n%2?'#eedda9':'#d45e47');
            for(let n=0;n<6&&lit;n++){
              const f=(n/6+t*.28)%1;
              oval(a+30*f,e-79-f*43,5+f*9,6+f*9,'rgba(251,253,246,'+(.63*(1-f))+')');
            }
          }
        }
        for(let j=0;j<2+Math.floor(state.stock/26);j++)box(x-46+15*j,base+11+j*7.2,7,14,13,j%2?'#fd974b':'#4c97a0');
      }else if(zone==='housing'){
        block(b,x-26,base-4,18,21,42+up*20,2,lit);
        block(b,x+22,base+4,18,23,30,1,lit);
        b.tree(x-18,base+27,.8,2);
      }else if(zone==='lab'){
        block(b,x,base,28,23,33,0,lit);dome(b,x,base-32,.72,t);
      }else {
        block(b,x,base,30,28,57,0,lit);
        box(x,base-68,5,19,4,'#ff6755');box(x,base-68,19,5,4,'#ff6755');
        b.tree(x-43,base+12,.8,0);
      }
      if(i>0&&up>0&&zone!=='park')b.at(x+30,base+27,up,()=>block(b,0,0,11,12,27,2,lit));
      if(lit){
        b.lamp(x-23,base-17,36);
        b.lamp(x+17,base-25,33);
      }
      if(!lit||night>.3)glow(x,base-20,59,62,lit?'#ffd76a38':'#1818363b');
    }});
  }
  // Pedestrians follow the sidewalks, facing their direction of travel.
  const walkers=clamp(Math.round(11*state.people/v.start*(1-night*.6)),0,26);
  for(let i=0;i<walkers;i++){
    const edge=[-199,-89,89,199][i%4],end=f=>i%3?p(f,edge,7):p(edge,f,7);
    const {x,y,...gait}=stroll(end(-196),end(196),i*1.91+t*(.044+.012*(i%3)),1.06);
    jobs.push({y,draw:()=>b.person(x,y,1.06,t+i,['#c4704c','#4f97a0','#d5c07c','#b9bdc6',null][i%5],false,1,i,{...gait,outfit:'street',carry:[null,'phone',null,'mug',null,'laptop'][i%6]})});
  }
  for(let i=0;i<clamp(Math.round(16*state.people/v.start),0,36);i++){
    const dir=i%2===1?1:-1,f=((i*67+t*29)%430-215)*dir;
    const lane=[-216,-72,72,216][i%4]+dir*5;
    const [x,y]=i%3===0?p(f,lane,5):p(lane,f,5);
    jobs.push({y,draw:()=>{
      if(lit)b.lamp(x,y-6,11);
      const col=['#f6c345','#ff7847','#81d6ce','#dce3e4'][(seed+i)%4];
      b.shade(x,y,13,4);
      box(x,y,i%3===0?8:4,i%3===0?4:8,5,col);
      box(x,y-5,4,4,4,col,'#374860','#204463');
    }});
  }
  jobs.sort((a,b)=>a.y-b.y).forEach(j=>j.draw());
}
