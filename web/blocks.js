import { S,chance,noise,paintS,surface } from './architect.js';

// The parts of a city. Each builder adds one structure to a model, centered on a floor
// point. All designs are our own: they borrow eras and habits, never a real building.
const TAU=Math.PI*2;
export const rect=(a,b,w,d=w)=>[[a-w,b-d],[a+w,b-d],[a+w,b+d],[a-w,b+d]];
export const chamfer=(a,b,w,d,c)=>[[a-w+c,b-d],[a+w-c,b-d],[a+w,b-d+c],[a+w,b+d-c],[a+w-c,b+d],[a-w+c,b+d],[a-w,b+d-c],[a-w,b-d+c]];
export function rounded(a,b,w,d,r,n=5){
  const out=[];
  for(const [sx,sy,from] of [[1,-1,-.25],[1,1,0],[-1,1,.25],[-1,-1,.5]])for(let i=0;i<=n;i++){const q=(from+i/n*.25)*TAU;out.push([a+sx*(w-r)+Math.cos(q)*r,b+sy*(d-r)+Math.sin(q)*r]);}
  return out;
}
export const ring=(a,b,r,n=24,q=0)=>Array.from({length:n},(_,i)=>[a+Math.cos((i+q)/n*TAU)*r,b+Math.sin((i+q)/n*TAU)*r]);
export function grow(points,k){
  const n=points.length;
  return points.map((p,i)=>{
    const a=points[(i-1+n)%n],q=points[(i+1)%n],e=[p[1]-a[1],a[0]-p[0]],f=[q[1]-p[1],p[0]-q[0]],le=Math.hypot(...e)||1,lf=Math.hypot(...f)||1;
    const m=[e[0]/le+f[0]/lf,e[1]/le+f[1]/lf],s=k/Math.max(.35,1+(e[0]*f[0]+e[1]*f[1])/(le*lf));return [p[0]+m[0]*s,p[1]+m[1]*s];
  });
}
// ---- Materials -------------------------------------------------------------
export const M={
  slate:surface('roof','#5b616b'),gravel:surface('roof','#a69c8d'),terracotta:surface('roof','#c4573a'),felt:surface('roof','#3c4048'),lawn:surface('roof','#5f8a3a'),
  steel:surface('metal','#aeb8c0'),dark:surface('metal','#2f353d',{gloss:.5}),gold:surface('metal','#d49a3e'),copper:surface('metal','#5f9c86',{gloss:.35,ribs:.35}),bronze:surface('metal','#8a5a35'),
  white:surface('plain','#e9e4d8'),concrete:surface('plain','#a7a39b'),red:surface('plain','#b9432f'),brown:surface('plain','#6d4a37'),timber:surface('plain','#8a5d3a',{grain:.4}),
  glassroof:surface('curtain','#9fb7c0',{tint:'#4c6a74',floor:3.4,bay:3,signs:false,lit:.7}),bulb:surface('glow','#ffd9a0'),beacon:surface('glow','#ff3b30',{glow:3}),clock:surface('glow','#fff0cf',{glow:1.5}),pool:surface('water','#2f8c9c')
};
const facade=(kind,wall,more)=>surface(kind,wall,more);
export const F={
  limestone:facade('deco','#d9cdb8',{trim:'#ece2cf',metal:'#5b4b3e',lit:.45}),
  rust:facade('deco','#a5563a',{trim:'#c98058',metal:'#3a2a26',lit:.4}),
  umber:facade('deco','#7a4b3c',{trim:'#b07a58',metal:'#2c2224',lit:.4,bay:8}),
  sand:facade('stone','#d9a766',{trim:'#efc98d',lit:.42}),
  blush:facade('stone','#d8a183',{trim:'#f0c8ab',lit:.4,bay:6}),
  brick:facade('stone','#a8452f',{trim:'#e2b48a',lit:.5,arched:true}),
  cream:facade('stone','#e6d6ba',{trim:'#fff3da',lit:.42,arched:true}),
  graystone:facade('stone','#8d8780',{trim:'#b8b0a4',lit:.4}),
  ivory:facade('ribbon','#e2dccf',{lit:.45,tint:'#2a3a44'}),
  clay:facade('ribbon','#cf8259',{lit:.42,tint:'#2b2f36'}),
  ash:facade('ribbon','#8f949b',{lit:.42,tint:'#26313c'}),
  teal:facade('curtain','#5d8088',{tint:'#1d5563',metal:'#8fa6ab',lit:.42}),
  smoke:facade('curtain','#4a5560',{tint:'#232c36',metal:'#6d7882',lit:.45,bay:3.6}),
  amber:facade('curtain','#a57b4e',{tint:'#7a4a22',metal:'#c79a66',lit:.45}),
  azure:facade('curtain','#7fa9c6',{tint:'#2c6790',metal:'#c3d6e2',lit:.42})
};
// ---- Pieces ----------------------------------------------------------------
const lip=(o,h)=>[[0,0],[o*.45,h*.16],[o*.55,h*.4],[o,h*.55],[o,h*.92],[o*.5,h],[-1.2,h]];
export const cornice=(m,p,z,mat,o=1.8,h=3)=>m.ledge(p,z,lip(o,h),mat);
// A flat roof behind a low wall, with a coping that catches the sun.
export function parapet(m,p,z,wall,roof=M.slate,h=3){
  const inner=grow(p,-1.3);m.ledge(p,z,[[0,0],[0,h-.8],[.5,h-.6],[.5,h],[-1.3,h]],wall);
  for(let i=0;i<inner.length;i++){const j=(i+1)%inner.length;m.quad([...inner[j],z],[...inner[i],z],[...inner[i],z+h],[...inner[j],z+h],wall,{size:30});}
  m.cap(inner,z+.05,roof);
}
export function tank(m,a,b,z,s=1){
  for(const [x,y] of [[-1,-1],[1,-1],[1,1],[-1,1]])m.bar([a+x*2.6*s,b+y*2.6*s,z],[a+x*2.2*s,b+y*2.2*s,z+6*s],.3*s,M.dark,4);
  m.turned(a,b,z+6*s,[[3.6*s,0],[3.7*s,7*s],[0,10*s]],M.timber,{sides:14});m.turned(a,b,z+8*s,[[3.8*s,0],[3.8*s,.4]],M.dark,{sides:14});m.turned(a,b,z+11*s,[[3.85*s,0],[3.85*s,.4]],M.dark,{sides:14});
}
export function plant(m,a,b,z,w,d,seed=1){
  // Rooftop machinery: a stair head, cooling units with fans, ducts and a mast.
  const at=(i,j)=>[a+(chance(seed+i,j)-.5)*w*1.2,b+(chance(j+3,seed+i)-.5)*d*1.2];
  const [x,y]=at(1,2);m.box(x,y,z,w*.26,d*.24,6.5,M.concrete,{top:M.felt});
  for(let i=0;i<3;i++){const [p,q]=at(i+4,7),s=2+chance(i,seed)*1.4;m.box(p,q,z,s,s*.8,3,M.steel);m.turned(p,q,z+3,[[s*.6,0],[s*.6,.5],[0,.5]],M.dark,{sides:12});}
  const [u,v]=at(9,1);m.box(u,v,z+.8,w*.34,.7,1.2,M.steel);
  if(chance(seed,77)>.5)m.bar([x,y,z+6],[x,y,z+20],.35,M.steel);
}
// A stepped spire with rings and a needle.
export function needle(m,a,b,z,r,h,mat=M.steel){
  const p=[];for(let i=0;i<6;i++){const k=1-i/6;p.push([r*k*k+.5,h*.42*(i/6)],[r*(k*k)*.86+.45,h*.42*(i/6)+.2],[r*k*k*.8+.4,h*.42*((i+.9)/6)]);}
  m.turned(a,b,z,[...p,[.5,h*.45],[.32,h],[0,h+.6]],mat,{sides:10});m.turned(a,b,z+h,[[0,0],[.8,.7],[0,1.6]],M.beacon,{sides:8});
}
export function hip(m,p,z,h,mat,k=.92){return m.prism(p,z,z+h,mat,{inset:k});}
export function dome(m,a,b,z,r,mat,{drum=5,wall=F.cream,lantern=true}={}){
  m.turned(a,b,z,[[r*1.02,0],[r*1.02,drum],[r*1.1,drum+.4],[r*1.1,drum+1.3],[r,drum+1.5]],wall,{sides:28});
  const p=[];for(let i=0;i<=8;i++){const q=i/8*Math.PI*.47;p.push([Math.cos(q)*r,drum+1.4+Math.sin(q)*r*1.05]);}m.turned(a,b,z,p,mat,{sides:28});
  if(lantern){const t=drum+1.4+r*1.04;m.turned(a,b,z+t,[[r*.17,0],[r*.17,r*.3],[r*.22,r*.32],[0,r*.62]],M.gold,{sides:10});}
}
export function columns(m,a,b,c,d,z,h,n,mat=M.white,r=.9){
  for(let i=0;i<n;i++){const k=n<2?0:i/(n-1);m.turned(a+(c-a)*k,b+(d-b)*k,z,[[r*1.4,0],[r*1.4,.6],[r,.9],[r*.86,h-1.1],[r*1.35,h-.4],[r*1.35,h]],mat,{sides:10});}
}
export function awnings(m,a,b,w,d,z,seed,tones=['#c9452f','#e2a63a','#2f7f86','#efe6d2','#5b7a3f']){
  const n=Math.max(1,Math.round(w*2/11)),k=Math.max(1,Math.round(d*2/11));
  for(let i=0;i<n;i++){if(chance(seed,i)<.35)continue;const x=a-w+(i+.5)*2*w/n,s=w/n*.8,mat=stripe(tones[Math.floor(chance(i,seed+5)*tones.length)]);m.quad([x-s,b+d+3.4,z-2],[x+s,b+d+3.4,z-2],[x+s,b+d,z],[x-s,b+d,z],mat,{size:30});m.quad([x-s,b+d+3.4,z-2.8],[x+s,b+d+3.4,z-2.8],[x+s,b+d+3.4,z-2],[x-s,b+d+3.4,z-2],mat,{size:30});}
  for(let i=0;i<k;i++){if(chance(seed+9,i)<.35)continue;const y=b-d+(i+.5)*2*d/k,s=d/k*.8,mat=stripe(tones[Math.floor(chance(i+4,seed)*tones.length)]);m.quad([a+w+3.4,y-s,z-2],[a+w+3.4,y+s,z-2],[a+w,y+s,z],[a+w,y-s,z],mat,{size:30,n:[.5,0,.86]});m.quad([a+w+3.4,y-s,z-2.8],[a+w+3.4,y+s,z-2.8],[a+w+3.4,y+s,z-2],[a+w+3.4,y-s,z-2],mat,{size:30});}
}
const stripes=new Map();
function stripe(color){
  if(!stripes.has(color)){const white=surface('plain','#f3ecdc'),own=surface('plain',color);stripes.set(color,{...own,two:true,paint:(u,v,...r)=>{const o=(u*.55+99)%1<.5?own:white;o.paint(u,v,r[0],r[1],r[2],r[3],o);}});}
  return stripes.get(color);
}
// ---- Buildings -------------------------------------------------------------
// The landmark: a cross-shaped shaft on a stepped base, with ribs that run up into a
// fan of copper blades around a lit lantern.
export function beacon(m,a,b,z,s=1,h=150,f=F.limestone){
  const r=(w,d=w)=>rect(a,b,w*s,d*s),tier=(p,z0,z1,o=1.6)=>{m.prism(p,z0,z1,f,{seed:3,top:M.terracotta});cornice(m,p,z1-2,f,o,2.6);};
  tier(chamfer(a,b,33*s,33*s,6*s),z,z+26);tier(r(28),z+26,z+44);
  for(const [x,y] of [[-1,-1],[1,-1],[1,1],[-1,1]]){const p=rect(a+x*17*s,b+y*17*s,7.5*s);tier(p,z+44,z+44+h*.42,1);m.prism(grow(p,-1.6),z+44+h*.42,z+48+h*.42,M.copper,{inset:.5});}
  tier(r(13,22),z+44,z+44+h*.72);tier(r(22,13),z+44,z+44+h*.72);tier(chamfer(a,b,15*s,15*s,4*s),z+44+h*.72,z+44+h*.9);
  let t=z+44+h*.9;for(let i=0;i<4;i++){const w=(13-i*2.6)*s,p=chamfer(a,b,w,w,w*.3);m.prism(p,t,t+4.6,F.limestone,{top:M.copper});cornice(m,p,t+3.8,M.copper,.9,1.2);t+=4.8;}
  m.turned(a,b,t,[[4.4*s,0],[4.4*s,8]],M.clock,{sides:12});for(let i=0;i<8;i++){const q=i/8*TAU;m.bar([a+Math.cos(q)*4.6*s,b+Math.sin(q)*4.6*s,t],[a+Math.cos(q)*3.2*s,b+Math.sin(q)*3.2*s,t+12],.6,M.copper,4);}
  needle(m,a,b,t+8,4.6*s,h*.27);return t+8+h*.27;
}
// A bell tower that rises from a stone block: loggia, clock faces and a green roof.
export function campanile(m,a,b,z,w,h,f=F.umber,roof=M.copper){
  const p=rect(a,b,w);m.prism(p,z,z+h*.62,f,{seed:9});cornice(m,p,z+h*.62-2,f,2.2,3.4);
  const q=grow(p,-w*.14),t=z+h*.62+1.4;m.prism(q,t,t+h*.1,F.cream,{seed:4});
  for(const [x,y,n] of [[a+w*.86+.15,b,0],[a,b+w*.86+.15,1]])m.prism(ring(0,0,w*.34,20).map(([u,v])=>[u,v]),0,.01,M.clock,{cap:false}),disc(m,x,y,t+h*.05,w*.36,n);
  cornice(m,q,t+h*.1,F.cream,1.8,2.8);const l=t+h*.1+2.8,k=grow(p,-w*.24);
  for(const [x,y] of k)m.box(x,y,l,1.5,1.5,h*.1,F.cream);const side=w*.76;columns(m,a-side*.5,b+side,a+side*.5,b+side,l,h*.1,3,M.white,.8);columns(m,a+side,b-side*.5,a+side,b+side*.5,l,h*.1,3,M.white,.8);
  m.box(a,b,l,w*.42,w*.42,h*.1,M.bulb);cornice(m,grow(k,1.6),l+h*.1,F.cream,1.2,2);
  hip(m,grow(k,1.4),l+h*.1+2,h*.16,roof,.86);m.turned(a,b,l+h*.26,[[w*.2,0],[w*.2,2],[w*.07,4],[.3,13],[0,14]],M.gold,{sides:10});return l+h*.26+14;
}
function disc(m,x,y,z,r,axis){
  const f=m.face(r*2,r*2,z,1),n=axis?[0,1,0]:[1,0,0],mid=m.vertex([x,y,z],n,0,0),rim=Array.from({length:21},(_,i)=>{const c=Math.cos(i/20*TAU)*r,s=Math.sin(i/20*TAU)*r;return m.vertex(axis?[x-c,y,z+s]:[x,y+c,z+s],n,c,s);});
  for(let i=0;i<20;i++)m.tri(mid,rim[i],rim[i+1],dial,f);
  for(const [q,l] of [[1.1,.62],[2.6,.42]])m.bar([x+(axis?0:.4),y+(axis?.4:0),z],[x-(axis?Math.cos(q)*r*l:-.4),y+(axis?.4:Math.cos(q)*r*l),z+Math.sin(q)*r*l],r*.05,M.dark,4);
}
const dial=surface('glow','#fff3d8',{glow:1.3});
// Tiers of masonry that step back as they rise.
export function ziggurat(m,a,b,z,w,h,f=F.sand,n=4,top=M.terracotta){
  let t=z;const share=[.34,.24,.2,.13,.09].slice(0,n),sum=share.reduce((x,y)=>x+y);
  for(let i=0;i<n;i++){const k=w*(1-i*.17),p=i%2?chamfer(a,b,k,k,k*.14):rect(a,b,k),H=h*share[i]/sum;m.prism(p,t,t+H,f,{seed:i*5+2,top});cornice(m,p,t+H-1.8,f,1.6,3);t+=H;}
  const p=rect(a,b,w*.32);m.prism(p,t,t+7,f,{seed:44});cornice(m,p,t+7,f,1.2,2);hip(m,grow(p,1),t+9,8,top,.8);m.turned(a,b,t+17,[[1.4,0],[1.8,1.6],[.3,3],[.2,9],[0,9.5]],M.gold,{sides:8});return t+26;
}
// A glass tower with soft corners that leans back into a sloping crown.
export function sail(m,a,b,z,w,d,h,f=F.teal,crown=M.steel){
  const p=rounded(a,b,w,d,Math.min(w,d)*.42,6);m.prism(p,z,z+h,f,{smooth:true,seed:6,cap:false});
  let q=p,t=z+h;for(let i=0;i<4;i++){const k=grow(p,-(1.1*i*i+.9));m.prism(k,t,t+6.5-i*.6,i%2?M.dark:f,{smooth:true,seed:8+i,top:M.felt});t+=6.5-i*.6;q=k;}
  cornice(m,q,t,crown,.7,1.6);plant(m,a,b,t,w*.4,d*.4,4);
  // Fins mark the slender sides.
  for(const s of [-1,1]){m.prism(rect(a+s*w*.18,b+d+.6,.55,.9),z+12,t-8,crown);m.prism(rect(a+w+.6,b+s*d*.18,.9,.55),z+12,t-8,crown);}return t;
}
// Straight slab with bands of windows and a bright, tapered cap.
export function slab(m,a,b,z,w,d,h,f=F.clay,crown=M.terracotta){
  const p=chamfer(a,b,w,d,Math.min(w,d)*.22);m.prism(p,z,z+h,f,{seed:12,cap:false});cornice(m,p,z+h-1,M.white,1,1.8);
  m.prism(grow(p,-.6),z+h+.8,z+h+11,crown,{inset:.2,cap:false});parapet(m,chamfer(a,b,w*.78,d*.78,Math.min(w,d)*.16),z+h+9.6,crown,M.felt,2);plant(m,a,b,z+h+9.6,w*.5,d*.5,9);return z+h+12;
}
// Offset glass boxes with planted terraces between them.
export function terraces(m,a,b,z,w,h,f=F.smoke,trees=null,g=F.azure){
  const parts=[[0,0,1,.36],[-.12,.06,.84,.3],[.08,-.1,.7,.34]];let t=z;
  parts.forEach(([x,y,k,s],i)=>{const W=w*k,H=h*s,p=rect(a+x*w,b+y*w,W);m.prism(p,t,t+H,i===1?g:f,{seed:i*9+3,cap:false});m.prism(grow(p,.5),t+H-1,t+H+.6,M.steel);parapet(m,p,t+H,M.steel,i<2?M.lawn:M.felt,2.2);
    if(trees&&i<2)for(let q=0;q<5;q++)trees.push([a+x*w+W*(.45+q*.12*(q%2?1:-1)),b+y*w+W*(.84-q*.03),t+H,.34+q%3*.05]);t+=H;});
  plant(m,a+.08*w,b-.1*w,t,w*.5,w*.5,21);return t+8;
}
// A round tower of stacked, tapering floors.
export function drum(m,a,b,z,r,h,f=F.ivory,cap=M.copper){
  let t=z;[[1,.42],[.86,.26],[.7,.18],[.52,.14]].forEach(([k,s],i)=>{const H=h*s;m.turned(a,b,t,[[r*k,0],[r*k,H]],{...f,paint:f.paint},{sides:32,wide:TAU*r*k});m.turned(a,b,t+H,[[r*k,0],[r*k+1.2,.5],[r*k+1.2,1.6],[r*k*.5,1.8]],M.white,{sides:32});t+=H+1;m.cap(ring(a,b,r*k,24),t,M.gravel,i);});
  m.turned(a,b,t,[[r*.5,0],[r*.42,3],[r*.24,6],[0,8]],cap,{sides:24});m.bar([a,b,t+7],[a,b,t+20],.35,M.steel);return t+20;
}
// A plain office or apartment block. Most of a real city looks like this.
export function block(m,a,b,z,w,d,h,f,{roof=M.slate,seed=1,extras='plant',shop=true}={}){
  const p=rect(a,b,w,d);m.prism(p,z,z+h,f,{seed,cap:false});cornice(m,p,z+h-1.6,f.kind==='curtain'?M.steel:f,f.kind==='curtain'?.5:1.6,2.6);parapet(m,grow(p,-.2),z+h+1,f.kind==='curtain'?M.steel:M.concrete,roof,2.2);
  if(extras==='tank'){tank(m,a-w*.3,b+d*.1,z+h+1,Math.min(1,w/16));plant(m,a+w*.25,b-d*.2,z+h+1,w*.5,d*.6,seed);}else if(extras==='plant')plant(m,a,b,z+h+1,w,d,seed);
  else if(extras==='solar')for(let i=0;i<4;i++){const x=a-w*.5+(i%2)*w,y=b-d*.45+(i>>1)*d*.9;m.quad([x+w*.36,y+d*.3,z+h+2],[x-w*.36,y+d*.3,z+h+2],[x-w*.36,y-d*.3,z+h+5.5],[x+w*.36,y-d*.3,z+h+5.5],panels,{size:40});}
  if(shop&&f.kind!=='curtain')awnings(m,a,b,w,d,z+9.6,seed);return z+h+4;
}
const panels=surface('solar','#16305c');
// Domed hall with a columned porch.
export function hall(m,a,b,z,w,d,h,f=F.cream,roof=M.copper){
  const p=rect(a,b,w,d);m.prism(grow(p,3),z,z+1.2,M.white);m.prism(grow(p,2),z+1.2,z+2.4,M.white);z+=2.4;
  m.prism(p,z,z+h,f,{seed:31,top:M.gravel});cornice(m,p,z+h-1,f,2.2,3.4);
  columns(m,a+w+4.5,b-d*.62,a+w+4.5,b+d*.62,z-1.2,h*.84,7);m.box(a+w+2.4,b,z-1.2+h*.84,4.4,d*.72,2.4,M.white);
  const t=z+1.2+h*.84,y=d*.72;for(const s of [1])m.quad([a+w+6.8,b-y,t],[a+w+6.8,b+y,t],[a+w+6.8,b,t+7],[a+w+6.8,b,t+7],M.white,{size:9,n:[1,0,0]});
  m.quad([a+w-3,b+y,t],[a+w+6.8,b+y,t],[a+w+6.8,b,t+7],[a+w-3,b,t+7],roof,{size:20,n:[0,.7,.7]});
  m.prism(grow(p,-w*.3),z+h+2,z+h+8,f,{seed:8,top:M.gravel});cornice(m,grow(p,-w*.3),z+h+7,f,1.4,2.2);dome(m,a,b,z+h+8.6,Math.min(w,d)*.52,roof);return z+h+30;
}
// Brick market with a long glass vault.
export function market(m,a,b,z,w,d,h,f=F.brick){
  const p=rect(a,b,w,d);m.prism(p,z,z+h,f,{seed:51,top:M.gravel});cornice(m,p,z+h-1,f,1.8,3);
  const n=10,r=d*.58,at=i=>{const q=Math.PI*i/n;return [Math.cos(q)*r,Math.sin(q)*r*.8];};
  for(let i=0;i<n;i++){const [y0,z0]=at(i),[y1,z1]=at(i+1),q=Math.PI*(i+.5)/n,nn=[0,Math.cos(q)*.8,Math.sin(q)];m.quad([a+w*.9,b+y0,z+h+2+z0],[a-w*.9,b+y0,z+h+2+z0],[a-w*.9,b+y1,z+h+2+z1],[a+w*.9,b+y1,z+h+2+z1],M.glassroof,{n:nn,size:14,uv:[0,i*3.6,w*1.8,i*3.6+3.6]});}
  for(let k=0;k<=6;k++)for(let i=0;i<n;i++){const [y0,z0]=at(i),[y1,z1]=at(i+1),x=a-w*.9+k*w*.3;m.bar([x,b+y0,z+h+2+z0],[x,b+y1,z+h+2+z1],.55,M.red,4);}
  const g=m.face(r*2,r,z,2),mid=m.vertex([a+w*.9,b,z+h+2],[1,0,0],0,0);let last=null;for(let i=0;i<=n;i++){const [y,q]=at(i),v=m.vertex([a+w*.9,b+y,z+h+2+q],[1,0,0],y,q);if(last!==null)m.tri(mid,v,last,M.glassroof,g),m.tri(mid,last,v,M.glassroof,g);last=v;}
  awnings(m,a,b,w,d,z+9.6,3);for(const s of [-1,1]){const x=a+w-3.4,y=b+s*(d-3.4);m.prism(rect(x,y,3.8),z,z+h+9,f,{seed:77+s});cornice(m,rect(x,y,3.8),z+h+8,f,1.2,2);hip(m,rect(x,y,4.4),z+h+10,8,M.copper,.94);}return z+h+20;
}
// ---- Trees -----------------------------------------------------------------
export const foliage={green:['#4f7d2c','#5f8c35','#41702c'],autumn:['#d8742a','#c9482a','#e0a33a'],blossom:['#f3b6cb','#f7cfdc','#e798b5'],bare:['#8f9a96','#a9b3b0','#7f8a88'],night:['#4c7f62','#3f6d72','#5f8f58'],dry:['#9a7f3c','#86632f','#b0964c']};
export function tree(m,a,b,z,s,color,seed=1){
  const leaf=surface('leaf',color);m.bar([a,b,z],[a,b,z+9*s],.9*s,M.timber,6);
  for(let k=0;k<4;k++){
    const q=k*2.1+seed,o=k?5.2*s:0,x=a+Math.cos(q)*o,y=b+Math.sin(q)*o,c=z+(k?12:16)*s+chance(seed,k)*2*s,r=(k?6.2:8)*s,rows=9,cols=14,f=m.face(r*2,r*2,c,seed),grid=[];
    for(let i=0;i<=rows;i++){const row=[];for(let j=0;j<=cols;j++){const p=i/rows*Math.PI,t=j/cols*TAU,bump=1+.16*Math.sin(t*3+seed+k)*Math.sin(p*4)+.1*(chance(i*3+k,(j%cols)+seed)-.5),n=[Math.sin(p)*Math.cos(t),Math.sin(p)*Math.sin(t),-Math.cos(p)];row.push(m.vertex([x+n[0]*r*bump,y+n[1]*r*bump,c+n[2]*r*bump*.92],n,j,i));}grid.push(row);}
    for(let i=0;i<rows;i++)for(let j=0;j<cols;j++){m.tri(grid[i][j],grid[i][j+1],grid[i+1][j+1],leaf,f);m.tri(grid[i][j],grid[i+1][j+1],grid[i+1][j],leaf,f);}
  }
}
// ---- Streets ---------------------------------------------------------------
const nearest=(x,lines)=>{let d=1e9;for(const c of lines)if(Math.abs(x-c)<Math.abs(d))d=x-c;return d;};
const chalk=[.72,.7,.64],amber=[.72,.42,.08];
// Roads on both axes. `lines` are the center lines, `width` half the width of a road.
// Marks, worn lanes, patches and the pools of light under street lamps come with it.
export const asphalt=(lines,{width=10,tone='#4a4e57',lampEvery=33,lampLight=[1,.6,.28],scramble=0,wear=1}={})=>surface('street',tone,{paint(u,v,L,H,base,seed,o,a,b){
  const x=nearest(a,lines),y=nearest(b,lines),X=Math.abs(x),Y=Math.abs(y),inA=Y<width,inB=X<width;
  let k=.86+.12*noise(a*.8,b*.8)+.2*(noise(a*.045,b*.045)-.4)+.09*chance(a*3,b*3);
  const patch=noise(Math.floor(a/11)*3.1,Math.floor(b/8)*2.7);if(patch>.8)k*=.86;
  const lane=inA!==inB?Math.abs((inA?Y:X)-5):9;if(lane<2.6)k*=1-.1*wear*Math.abs(Math.sin(lane*1.4));
  paintS(o.wall,k);
  const worn=noise(a*1.4,b*1.4)+chance(a*5,b*5)*.2>.22*wear;
  if(scramble&&Math.abs(a)<scramble&&Math.abs(b)<scramble){
    const p=(a+b)*.7071,q=(a-b)*.7071,r=((x,y)=>Math.abs(y)<8&&((x+99)%5.4)<3),edge=scramble-9;
    if(worn&&(r(p,q)||r(q,p)&&Math.abs(p)>8||(Math.abs(a)>edge||Math.abs(b)>edge)&&(Math.abs(a)>edge?((b+99)%5.4)<3:((a+99)%5.4)<3)))paintS(chalk,.94);
  }else if(inA!==inB&&worn){
    const d=inA?Y:X,s=inA?y:x,along=inA?a:b,to=inA?X:Y;
    if(to>width+1&&to<width+6.4){if(d<width-1.2&&((s+99)%2.8)<1.5)paintS(chalk);}
    else if(to>width+7.6&&to<width+8.7&&d<width-1.2&&s*(inA?a-x:b-y)>0)paintS(chalk,.9);
    else if(to>width+8&&d<.34&&((along+999)%9)<5.4)paintS(amber);
    else if(d>width-1.3&&d<width-.95)paintS(chalk,.55);
  }
  const mx=a-Math.round(a/41)*41,my=b-Math.round(b/37)*37,m=Math.hypot(mx-4,my-5);if(m<1.5){paintS([.05,.05,.055]);S.gloss=.6;if(m>1.2)S.nu=.4;}
  if(lampEvery){const la=a-Math.round(a/lampEvery)*lampEvery,lb=b-Math.round(b/lampEvery)*lampEvery,g=Math.exp(-(la*la+(width-Y)**2)/60)*(inA?1:0)+Math.exp(-(lb*lb+(width-X)**2)/60)*(inB?1:0);S.er=S.r*lampLight[0]*g*2.6;S.eg=S.g*lampLight[1]*g*2.6;S.eb=S.b*lampLight[2]*g*2.6;}
}});
export const paving=(tone='#b9b2a5',{size=4,seed=1,accent}={})=>surface('paving',tone,{accent:accent?[accent]:undefined,paint(u,v,L,H,base,s,o,a,b){
  const i=Math.floor(a/size),j=Math.floor(b/size),x=a-i*size,y=b-j*size,n=chance(i+seed,j);paintS(accent&&(i+j)%5===0?o.accents[0]:o.wall,(.84+.2*n)*(.94+.1*noise(a*1.5,b*1.5)));
  if(Math.min(x,y)<.22)paintS(o.wall,.58);S.gloss=.15;
},accents:accent?[accent]:undefined});
export const earth=(tone='#9a7d5c')=>surface('earth',tone,{paint(u,v,L,H,base,s,o,a,b){const n=noise(a*.25,b*.25),f=noise(a*1.6,b*1.6);paintS(o.wall,.62+.4*n+.24*f);S.nu=(f-.5)*.7;S.nv=(noise(b*1.6,a*1.6)-.5)*.7;const t=Math.abs(((a*.8+b*.3)%17+17)%17-6);if(t<1.5)paintS(o.wall,.6+.16*Math.sin(a*2.4));}});
export const grass=(tone='#5f8a37')=>surface('grass',tone,{paint(u,v,L,H,base,s,o,a,b){
  const n=noise(a*.9,b*.9),f=chance(a*4,b*4);paintS(o.wall,.72+.3*n+.22*f+.08*Math.sign(Math.sin((a+b)*.35)));S.nu=(f-.5)*.4;S.nv=(chance(b*4,a*4)-.5)*.4;
  if(f>.985)paintS([.8,.72,.3]);
}});
// A raised block of sidewalk with a pale curb.
export function curb(m,a,b,w,d,top,h=1.3,edge=M.white){const p=chamfer(a,b,w,d,3.2);m.prism(p,0,h,M.concrete,{cap:false});const q=grow(p,-1);for(let i=0;i<8;i++){const j=(i+1)%8;m.quad([...p[i],h],[...p[j],h],[...q[j],h],[...q[i],h],edge,{size:60,n:[0,0,1]});}m.cap(q,h,top);
  // More corners inside the block let shade settle against the walls.
  for(let x=-w+4;x<w-4;x+=8)for(let y=-d+4;y<d-4;y+=8)m.quad([a+x,b+y,h+.02],[a+x+8,b+y,h+.02],[a+x+8,b+y+8,h+.02],[a+x,b+y+8,h+.02],top,{size:9,uv:[a+x,b+y,a+x+8,b+y+8],n:[0,0,1]});}
export function lamppost(m,a,b,z,dir=[1,0],mat=M.dark){m.bar([a,b,z],[a,b,z+13],.34,mat,6);m.turned(a,b,z,[[.9,0],[.7,1.4],[.35,1.8]],mat,{sides:8});m.bar([a,b,z+12.6],[a+dir[0]*4,b+dir[1]*4,z+13.6],.26,mat,5);m.box(a+dir[0]*4,b+dir[1]*4,z+12.9,1,1,.6,mat);m.box(a+dir[0]*4,b+dir[1]*4,z+12.5,.8,.8,.4,M.bulb);}
export function bench(m,a,b,z,w=3.4,d=1){m.box(a,b,z+1.3,w,d,.4,M.timber);m.box(a-w*.7,b,z,.3,d*.8,1.3,M.dark);m.box(a+w*.7,b,z,.3,d*.8,1.3,M.dark);}
// ---- Signs -----------------------------------------------------------------
// Marks made of invented strokes, lit from within.
const signs=new Map();
export function signage(color,back='#17131f',seed=1){
  const key=color+back+seed;if(signs.has(key))return signs.get(key);
  const mat=surface('sign',color,{accents:[back],paint(u,v,L,H,base,s,o){
    const cell=L*1.05,i=Math.floor((H-v)/cell),x=(u/L)*6-.5,y=((H-v)/cell-i)*6-.5;paintS(o.accents[0]);S.gloss=.5;
    S.er=o.wall[0]*.12;S.eg=o.wall[1]*.12;S.eb=o.wall[2]*.12;
    if((i+1)*cell>H||x<0||y<0||x>5||y>5)return;
    const gx=Math.floor(x),gy=Math.floor(y),mx=Math.min(gx,4-gx),h=chance(mx*7+gy*13+i*29+seed*3,seed+i),fx=x-gx,fy=y-gy;
    const stroke=(h>.42&&fx>.2&&fx<.8)||(gy%2===0&&h>.2&&fy>.2&&fy<.8);
    if(stroke){const w=i%3===2?[.9,.86,.8]:o.wall;paintS(w,.8);S.er=w[0]*2.1;S.eg=w[1]*2.1;S.eb=w[2]*2.1;}
  }});signs.set(key,mat);return mat;
}
export function blade(m,a,b,z,h,color,seed,axis=0){const mat=signage(color,'#17131f',seed);m.prism(axis?rect(a,b,.7,3.1):rect(a,b,3.1,.7),z,z+h,mat,{top:M.dark});m.bar(axis?[a-3,b,z+1.5]:[a,b-3,z+1.5],[a,b,z+1.5],.25,M.dark,4);}
export function billboard(m,a,b,z,w,h,colors,seed=1,axis=0){
  const mat=surface('sign',colors[0],{accents:colors,paint(u,v,L,H,base,s,o){
    const x=u/L,y=v/H,c=o.accents,q=noise(x*2.4+seed*7,y*1.6+seed),r=Math.hypot((x-.68)*L/H,y-.52);let p=c[Math.min(c.length-1,Math.floor(q*c.length*1.1))];
    if(r<.3)p=c[(seed+1)%c.length];if(r<.2)p=[.95,.9,.8];if(y>.16&&y<.3&&x>.08&&x<.44||y>.4&&y<.5&&x>.08&&x<.34)p=[.95,.93,.88];if(x<.02||x>.98||y<.05||y>.95)p=[.06,.06,.07];
    paintS(p,.8);S.gloss=.3;S.er=p[0]*.95;S.eg=p[1]*.95;S.eb=p[2]*.95;
  }});
  m.prism(axis?rect(a,b,.8,w):rect(a,b,w,.8),z+4,z+4+h,mat,{top:M.dark});for(const k of [-.7,0,.7])m.bar(axis?[a-.4,b+k*w,z]:[a+k*w,b-.4,z],axis?[a-.4,b+k*w,z+6]:[a+k*w,b-.4,z+6],.4,M.dark,5);
}
// ---- Railway ---------------------------------------------------------------
const track=surface('track','#7b766f',{paint(u,v,L,H,base,s,o){const x=Math.abs(v-H/2);paintS(o.wall,.7+.3*chance(u*2,v*2));if((u%2.6)<1&&x<3.1)paintS([.16,.11,.085]);if(Math.abs(x-1.9)<.32){paintS([.5,.51,.53]);S.gloss=1;}}});
const girder=surface('girder','#6f8f98',{paint(u,v,L,H,base,s,o){paintS(o.wall,.86+.2*noise(u*.6,v));const x=(u%6);if(x<.5)S.nu=.5;if(v<.5||v>H-.5){S.nv=.4;}}});
export function viaduct(m,points,z,w=6){
  for(let i=1;i<points.length;i++){
    const [a,b,q]=points[i-1],[c,d,r]=points[i],n=[Math.sin(q),-Math.cos(q)],o=[Math.sin(r),-Math.cos(r)],p=(s,k)=>k?[c+o[0]*s*w,d+o[1]*s*w]:[a+n[0]*s*w,b+n[1]*s*w],l=Math.hypot(c-a,d-b);
    for(const s of [1,-1]){const P=s>0?p(1,0):p(-1,1),Q=s>0?p(1,1):p(-1,0);m.quad([...P,z-4],[...Q,z-4],[...Q,z+1.2],[...P,z+1.2],girder,{size:14});}
    m.quad([...p(1,0),z],[...p(1,1),z],[...p(-1,1),z],[...p(-1,0),z],track,{size:12,n:[0,0,1],uv:[0,0,l,w*2]});
  }
}
export function pier(m,a,b,z,axis=0){m.prism(chamfer(a,b,1.9,1.9,.6),0,z-6,M.concrete);m.prism(axis?rect(a,b,1.8,5.4):rect(a,b,5.4,1.8),z-6,z-4,M.concrete);}
// ---- Things that move ------------------------------------------------------
const pane=surface('plain','#16212b',{gloss:1.4,grain:.02}),tyre=surface('plain','#15161a'),coats=new Map(),paintwork=c=>{if(!coats.has(c))coats.set(c,surface('plain',c,{gloss:1,grain:.03}));return coats.get(c);};
const headlamp=surface('glow','#fff0c8',{glow:2.6}),tail=surface('glow','#ff2a1c',{glow:2});
export const car=(color,{taxi=false}={})=>m=>{
  const c=paintwork(color);for(const x of [-3.6,3.6])for(const y of [-2.3,2.3])m.bar([x,y-.5,1.2],[x,y+.5,1.2],1.2,tyre,10);
  m.prism(chamfer(0,0,6,2.5,.8),.9,3.3,c,{});m.prism(chamfer(-.5,0,3.9,2.2,.6),3.3,5.1,pane,{inset:.2,cap:false});m.cap(chamfer(-.5,0,3.1,1.76,.5),5.12,c);
  for(const y of [-1.6,1.6]){m.box(6.02,y,1.9,.14,.55,.7,headlamp);m.box(-6.02,y,2,.14,.5,.6,tail);}if(taxi)m.box(-.4,0,5.1,.6,1.1,.9,headlamp);
};
export const van=color=>m=>{const c=paintwork(color);for(const x of [-4,4])for(const y of [-2.5,2.5])m.bar([x,y-.5,1.3],[x,y+.5,1.3],1.3,tyre,10);m.prism(chamfer(0,0,7,2.8,.8),1,4,c,{});m.prism(chamfer(-.9,0,5.9,2.7,.6),4,7.6,c,{});m.prism(rect(5.1,0,.5,2.3),4.2,6.8,pane);for(const y of [-1.8,1.8]){m.box(7.02,y,2.1,.14,.55,.8,headlamp);m.box(-7.02,y,2.1,.14,.5,.7,tail);}};
export const bus=color=>m=>{const c=paintwork(color);for(const x of [-7,6])for(const y of [-2.8,2.8])m.bar([x,y-.5,1.4],[x,y+.5,1.4],1.4,tyre,10);m.prism(chamfer(0,0,11,3.2,.7),1.2,4,c,{});m.prism(chamfer(0,0,10.8,3.1,.6),4,7.2,saloon,{});m.prism(chamfer(0,0,11,3.2,.7),7.2,8.6,c,{top:M.white});for(const y of [-2,2]){m.box(11.02,y,2,.14,.6,.8,headlamp);m.box(-11.02,y,2,.14,.6,.8,tail);}};
const saloon=surface('sign','#1b2730',{paint(u,v,L){paintS([.03,.045,.06]);S.gloss=1;S.glass=.7;S.pane=.4;if((u%3.2)<.35){paintS([.5,.5,.5]);S.glass=0;}else{S.er=.52;S.eg=.34;S.eb=.15;}}});
export const coach=(stripe,{front=false,back=false}={})=>m=>{
  const c=paintwork('#e9ecec'),s=paintwork(stripe),p=rounded(0,0,14.6,4.1,front||back?2:1,3);
  m.prism(rect(0,0,12.5,3),0,1.4,M.dark);m.prism(p,1.4,3.6,s,{});m.prism(p,3.6,4.6,c,{});m.prism(grow(p,-.1),4.6,8.4,saloon,{});m.prism(p,8.4,10,c,{cap:false});m.prism(grow(p,-.2),10,11,c,{inset:.12});m.box(-4,0,11,3,2,1,M.steel);m.box(5,0,11,2.4,1.8,.9,M.steel);
  if(front)for(const y of [-2.2,2.2])m.box(14.7,y,3.2,.2,.7,.9,headlamp);if(back)for(const y of [-2.2,2.2])m.box(-14.7,y,3.2,.2,.7,.9,tail);
};
export const boat=(hull='#e8ecec',trim='#b8402f')=>m=>{const p=[[-13,-4.4],[5,-4.4],[11,-2.4],[14,0],[11,2.4],[5,4.4],[-13,4.4]];m.prism(p,0,1.4,paintwork(trim),{});m.prism(grow(p,.3),1.4,4,paintwork(hull),{top:M.timber});m.prism(chamfer(-3,0,7.5,3.2,.8),4,7.4,saloon,{top:M.white});m.prism(chamfer(-2,0,5,2.6,.6),7.4,10,saloon,{top:M.white});m.turned(-6,0,10,[[1.1,0],[1,3.6]],paintwork(trim),{sides:12});m.bar([-1,0,10],[-1,0,16],.2,M.steel,4);};
export const crane=color=>m=>{const c=paintwork(color),h=44;for(const [x,y] of [[-1,-1],[1,-1],[1,1],[-1,1]])m.bar([x,y,0],[x,y,h],.28,c,4);for(let z=0;z<h;z+=4){m.bar([-1,1,z],[1,1,z+4],.16,c,4);m.bar([1,1,z],[1,-1,z+4],.16,c,4);}m.box(0,0,h,1.8,1.8,2.4,M.dark);m.box(2.6,1.2,h-1,1.4,1.2,2.6,pane);
  for(const [y,z] of [[-.8,h+2.4],[.8,h+2.4],[0,h+4]])m.bar([-14,y,z],[38,y,z],.24,c,4);for(let x=-13;x<37;x+=3){m.bar([x,.8,h+2.4],[x+1.5,0,h+4],.14,c,4);m.bar([x+1.5,0,h+4],[x+3,.8,h+2.4],.14,c,4);}
  m.bar([0,0,h],[0,0,h+11],.3,c,4);m.bar([0,0,h+11],[27,0,h+4],.12,M.dark,4);m.bar([0,0,h+11],[-12,0,h+4],.12,M.dark,4);m.box(-12,0,h-1,2.2,1.6,3.6,M.concrete);m.box(38,0,h+2.6,.4,.4,.6,M.beacon);};
// What stands on a lot before work begins: a fence, stacked material, a site cabin.
const boards=surface('fence','#d9a441',{accents:['#e9e4d6'],paint(u,v,L,H,base,s,o){const k=Math.floor((u+v)/3.2)%2===0&&v>H-2.2;paintS(k?o.accents[0]:v>H-2.2?o.wall:[.16,.3,.36],.86+.2*noise(u,v));if((u%5)<.25)S.occ*=.6;}});
export function hoarding(m,a,b,w,d,z,h=4.4){for(const [x,y,p,q] of [[0,-d,w,.35],[0,d,w,.35],[-w,0,.35,d]])m.box(a+x,b+y,z,p,q,h,boards);m.box(a+w,b-d*.45,z,.35,d*.55,h,boards);}
export function materials(m,a,b,z,seed=1){
  const kind=seed%4;
  if(kind===0){m.box(a,b,z,5.6,2.4,5,paintwork('#d8742e'),{});m.box(a+.4,b+2.45,z+1.5,1.6,.1,2,pane);m.box(a,b,z+5,5.8,2.6,.5,M.white);}
  else if(kind===1)for(let i=0;i<4;i++)for(let k=0;k<4-i;k++)m.bar([a-6,b-3+k*1.8+i*.9,z+.9+i*1.5],[a+6,b-3+k*1.8+i*.9,z+.9+i*1.5],.85,M.steel,8);
  else if(kind===2)for(let i=0;i<3;i++)for(let k=0;k<2;k++)m.box(a-3.4+k*5,b-2+i*2.6,z,2.1,1.1,2+((i+k)%2)*1.6,i%2?M.brown:M.red);
  else{m.turned(a,b,z,[[6,0],[4.4,1.9],[2.4,3.6],[0,4.6]],M.gravel,{sides:14});m.turned(a+7,b+2,z,[[4,0],[2.4,1.8],[0,2.8]],M.timber,{sides:12});}
}
// ---- Shore and energy ------------------------------------------------------
const frond=['#4f8a34','#6ba23c','#3c7230'].map(c=>({...surface('plain',c,{grain:.3}),two:true}));
export function palm(m,a,b,z,s=1,seed=1){
  let p=[a,b,z];const lean=chance(seed,2)*TAU;for(let i=1;i<=4;i++){const q=[a+Math.cos(lean)*i*i*.22*s,b+Math.sin(lean)*i*i*.22*s,z+i*4.6*s];m.bar(p,q,(1.05-i*.12)*s,M.timber,7);p=q;}
  for(let i=0;i<11;i++){const t=i/11*TAU+chance(seed,i)*.4,l=(8+chance(i,seed)*2.4)*s,c=Math.cos(t),n=Math.sin(t),w=1.7*s,at=(k,h,e)=>[p[0]+c*l*k-n*w*e,p[1]+n*l*k+c*w*e,p[2]+h*s],mat=frond[i%3];
    for(const e of [-1,1])for(const [k0,h0,w0,k1,h1,w1] of [[0,0,.2,.45,2.6,1],[.45,2.6,1,.8,1.2,.8],[.8,1.2,.8,1.05,-2.4,.05]])m.quad(at(k0,h0,0),at(k1,h1,0),at(k1,h1-.7,e*w1),at(k0,h0-.4,e*w0),mat,{size:30,n:[c*.2+(e>0?-n:n)*.4,n*.2+(e>0?c:-c)*.4,.85]});}
}
export function array(m,a,b,z,w,d,tilt=6){
  m.quad([a+w,b+d,z+1.6],[a-w,b+d,z+1.6],[a-w,b-d,z+1.6+tilt],[a+w,b-d,z+1.6+tilt],panels,{size:12});m.quad([a+w,b+d,z+.8],[a+w,b-d,z+.8+tilt],[a+w,b-d,z+1.6+tilt],[a+w,b+d,z+1.6],M.steel,{n:[1,0,0]});m.quad([a-w,b+d,z+.8],[a+w,b+d,z+.8],[a+w,b+d,z+1.6],[a-w,b+d,z+1.6],M.steel,{n:[0,1,0]});
  for(const x of [-.75,0,.75]){m.bar([a+x*w,b+d*.6,z],[a+x*w,b+d*.6,z+2.6],.4,M.steel,5);m.bar([a+x*w,b-d*.7,z],[a+x*w,b-d*.7,z+tilt+.6],.4,M.steel,5);}
}
export function mast(m,a,b,z,h=62){m.turned(a,b,z,[[3.2,0],[2.9,1.4],[2.1,2],[1.1,h]],M.white,{sides:14});m.prism(chamfer(a+1.4,b,3.6,1.5,.6),z+h-1,z+h+2.2,M.white);}
// The rotor turns in the plane that faces the sun. `turn` runs from 0 to 1.
export const rotor=turn=>m=>{for(let i=0;i<3;i++){const q=(turn/3+i/3)*TAU,c=Math.cos(q),s=Math.sin(q),at=(r,w)=>[.4,c*r-s*w,s*r+c*w];m.quad(at(1,-.9),at(9,-1.5),at(25,-.2),at(25,.2),{...M.white,two:true},{size:9,n:[.94,.1,.3]});m.quad(at(1,-.9),at(25,.2),at(9,1),at(1,.8),{...M.white,two:true},{size:9,n:[.94,.1,.3]});}m.bar([-1,0,0],[1.6,0,0],1.4,M.steel,10);};
export function villa(m,a,b,z,w,d,h,f,seed=1){
  const tiles=roofs[seed%3];block(m,a,b,z,w,d,h,f,{seed,extras:'',shop:false,roof:M.felt});const t=z+h+1.6;
  if(seed%4===3){m.box(a+w*.2,b-d*.2,t,w*.5,d*.45,7,f,{top:M.white});for(const [x,y] of [[-.8,.8],[.8,.8],[-.8,.1]])m.bar([a+x*w,b+y*d,t],[a+x*w,b+y*d,t+7],.35,M.timber,4);for(let k=0;k<5;k++)m.box(a-w*.1,b+d*(.1+k*.17),t+7,w*.8,.3,.5,M.timber);}
  else{const p=rect(a,b,w+1.6,d+1.6);m.prism(p,t,t+7,tiles,{inset:.62,top:tiles});m.box(a-w*.45,b-d*.1,t,1.3,1.3,8.4,f,{top:M.felt});}
  for(let k=0;k<2;k++)m.box(a-w*.4+k*w*.8,b+d+1.6,z+9.2+(k%2)*8.5*(h>24?1:0),w*.3,1.6,.6,M.white);
}
const roofs=['#c65f3b','#b5502f','#d07a4a'].map(c=>surface('tiles',c));
// A lattice of glass over a garden.
export function biodome(m,a,b,z,r){
  m.turned(a,b,z,[[r+1.4,0],[r+1.4,2.4],[r,2.8]],M.white,{sides:32});const p=[];for(let i=0;i<=9;i++){const q=i/9*Math.PI*.5;p.push([Math.cos(q)*r,2.6+Math.sin(q)*r*.82]);}m.turned(a,b,z,p,M.glassroof,{sides:20,flat:true});
  const at=(i,k)=>{const q=k/6*Math.PI*.5,t=i/10*TAU;return [a+Math.cos(t)*Math.cos(q)*(r+.2),b+Math.sin(t)*Math.cos(q)*(r+.2),z+2.6+Math.sin(q)*(r+.2)*.82];};
  for(let i=0;i<10;i++)for(let k=0;k<6;k++){m.bar(at(i,k),at(i,k+1),.36,M.white,4);if(k)m.bar(at(i,k),at(i+1,k),.3,M.white,4);}m.turned(a,b,z+2.6+r*.82,[[1.6,0],[1.6,1],[0,2]],M.white,{sides:10});
}
export function dish(m,a,b,z,r=5){m.turned(a,b,z,[[1.6,0],[1,5]],M.white,{sides:12});const s=12;for(let i=0;i<s;i++)for(let k=0;k<3;k++){const at=(i,k)=>{const t=i/s*TAU,q=k/3*r,d=q*q/(r*2.2);return [a+d*.7+Math.cos(t)*q*.66,b+d*.2+Math.sin(t)*q,z+6+r*.3+Math.cos(t)*q*.72+d*.5];};m.quad(at(i,k),at(i,k+1),at(i+1,k+1),at(i+1,k),{...M.white,two:true},{size:30,n:[.6,.2,.76]});}m.bar([a,b,z+6],[a+4,b+1,z+10],.3,M.steel,4);}
export function silo(m,a,b,z,r,h,mat=M.steel){m.turned(a,b,z,[[r,0],[r,h],[r*.7,h+r*.4],[0,h+r*.55]],mat,{sides:22});for(let k=1;k<4;k++)m.turned(a,b,z+h*k/4,[[r+.05,0],[r+.35,.2],[r+.35,.7],[r+.05,.9]],M.dark,{sides:22});}
export function chimney(m,a,b,z,r,h){for(let i=0;i<6;i++)m.turned(a,b,z+h*i/6,[[r*(1-i*.05),0],[r*(1-(i+1)*.05),h/6]],i%2?M.white:M.red,{sides:18});m.turned(a,b,z+h,[[r*.7,0],[r*.86,.5],[r*.86,1.6],[r*.5,1.6],[r*.5,-3]],M.dark,{sides:18});}
const crates=['#c5512f','#2f7f86','#d9a03a','#5b6f8a','#e4ded0'].map(c=>surface('shed',c,{windows:false}));
export function containers(m,a,b,z,seed=1){for(let i=0;i<3;i++)for(let k=0;k<1+chance(seed,i)*2.9;k++)m.box(a,b+i*5.6,z+k*5,6.8,2.4,4.8,crates[Math.floor(chance(i+seed,k)*5)],{top:crates[Math.floor(chance(i+seed,k)*5)]});}
export function sawtooth(m,a,b,z,w,d,h,f=F.brick){block(m,a,b,z,w,d,h,f,{seed:61,extras:'',shop:false,roof:M.gravel});const n=4,t=z+h+1.4;for(let i=0;i<n;i++){const x=a-w*.86+i*w*1.72/n,s=w*1.6/n,D=d*.84;m.quad([x+s,b-D,t],[x+s,b+D,t],[x+s,b+D,t+8],[x+s,b-D,t+8],M.glassroof,{size:14});m.quad([x,b-D,t],[x+s,b-D,t+8],[x+s,b+D,t+8],[x,b+D,t],M.slate,{size:14,n:[-.6,0,.8]});m.tri(m.vertex([x,b+D,t],[0,1,0],0,0),m.vertex([x+s,b+D,t+8],[0,1,0],6,8),m.vertex([x+s,b+D,t],[0,1,0],6,0),M.red,m.face(8,8,t,1));}}
export function vault(m,a,b,z,w,d,h,mat){const n=8,at=i=>{const q=Math.PI*i/n;return [Math.cos(q)*d,Math.sin(q)*h];};m.box(a,b,z,w,d,h*.7,mat,{windows:false,cap:false});for(let i=0;i<n;i++){const [y0,z0]=at(i),[y1,z1]=at(i+1),q=Math.PI*(i+.5)/n;m.quad([a+w,b+y0,z+h*.7+z0*.7],[a-w,b+y0,z+h*.7+z0*.7],[a-w,b+y1,z+h*.7+z1*.7],[a+w,b+y1,z+h*.7+z1*.7],M.steel,{size:14,n:[0,Math.cos(q)*.8,Math.sin(q)]});}
  const f=m.face(d*2,h,z,1);for(let i=0;i<n;i++){const [y0,z0]=at(i),[y1,z1]=at(i+1);m.tri(m.vertex([a+w,b,z+h*.7],[1,0,0],0,0),m.vertex([a+w,b+y1,z+h*.7+z1*.7],[1,0,0],y1,z1),m.vertex([a+w,b+y0,z+h*.7+z0*.7],[1,0,0],y0,z0),mat,f);}
  m.box(a+w+.1,b,z,.15,d*.5,h*.62,M.dark);m.box(a+w+.2,b+d*.72,z+h*.4,.15,1.2,1,M.bulb);}
export const yacht=(sail='#f6f1e4')=>m=>{m.prism([[-9,-2.6],[4,-2.6],[10,0],[4,2.6],[-9,2.6]],0,2.2,paintwork('#f2efe6'),{top:M.timber});m.prism(chamfer(-1,0,4,1.6,.5),2.2,4,saloon,{top:M.white});m.bar([1,0,2],[1,0,27],.35,M.timber,5);const cloth={...surface('plain',sail,{grain:.05}),two:true};m.quad([.6,0,5],[-8.6,.8,5],[-4,1.4,14],[.6,0,25],cloth,{size:9,n:[.1,.6,.5]});m.quad([1.6,0,5],[9.4,0,3.6],[4.6,1,12],[1.4,0,23],cloth,{size:9,n:[.3,.55,.5]});};
