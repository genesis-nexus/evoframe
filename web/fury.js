import { chance } from './architect.js';
import { picturePaper,sheet } from './bakery.js';
import { place } from './cityscape.js';
import { barrel,crate,plank,raft } from './wreckage.js';
import { TAU } from './art.js';
import { alpha,hash } from './skyline.js';
import { mix } from './district.js';
import { clamp } from '../src/scenario.js';

// The moving side of a natural disaster: the funnel, rain, lightning, wind, snow, fire,
// tremors and falling stars. The still side, such as flood water and dry land, is part of
// the climate and gets baked into the pictures of a place.
const smooth=(a,b,x)=>{const k=clamp((x-a)/(b-a),0,1);return k*k*(3-2*k);},parse=c=>[1,3,5].map(i=>parseInt(c.slice(i,i+2),16));
// Noise that repeats after `px` and `py` cells, so that a picture can turn or rise for ever.
const wave=(x,y,px,py)=>{const i=Math.floor(x),j=Math.floor(y),u=x-i,v=y-j,a=u*u*(3-2*u),b=v*v*(3-2*v),q=(m,n)=>chance(((m%px)+px)%px*1.7+3,((n%py)+py)%py*2.3+px),p=q(i,j),r=q(i,j+1);return p+(q(i+1,j)-p)*a+(r-p+(q(i+1,j+1)-r-q(i+1,j)+p)*a)*b;};
const store=new Map();
function kept(key,make){if(!store.has(key)){if(store.size>220)store.clear();store.set(key,make());}return store.get(key);}
// A soft puff of smoke, dust or spray, lit from above.
const puff=(ctx,color,kind=0)=>kept('puff'+color+kind,()=>{
  const n=84,data=new Uint8ClampedArray(n*n*4),c=parse(color);
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){
    const x=i/n*2-1,y=j/n*2-1,r=Math.hypot(x,y);if(r>=1)continue;
    const w=.55*wave(x*2.3+kind*7,y*2.3+9,64,64)+.3*wave(x*5+kind*3,y*5+4,64,64)+.15*wave(x*11,y*11+kind,64,64),a=smooth(0,.62,1-r+(w-.5)*.95)*(1-r*r*.35),l=.66+.34*(-y*.62-x*.2)+.62*(w-.5),q=(j*n+i)*4;
    for(let k=0;k<3;k++)data[q+k]=c[k]*l+30*Math.max(0,l-.8);data[q+3]=235*a;
  }
  return picturePaper(ctx,n,n,data);
});
// Flames as a loop of sixteen pictures: a bright heart, torn tongues and a soft foot.
const FLAMES=16;
const flame=(ctx,frame,cold)=>kept('flame'+frame+cold,()=>{
  const w=72,h=96,data=new Uint8ClampedArray(w*h*4),f=frame/FLAMES*6;
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){
    const v=1-(j+.5)/h,x=(i+.5)/w*2-1,sway=(wave(1.5,(1-v)*2.4+f,64,6)-.5)*1.1*v*v+(wave(x*1.3+5,(1-v)*4+f,64,6)-.5)*.42*v,X=x+sway;
    const n=.52*wave(X*2.6+3,(1-v)*3.1+f,64,6)+.3*wave(X*5.4+1,(1-v)*6.4+f*2,64,12)+.18*wave(X*11,(1-v)*13+f*3,64,18),body=1-(X/(.8*(1-v)**.55+.02))**2,foot=smooth(-.02,.2,v-.16*X*X);
    const heat=body*.95-v*1.02+(n-.36)*1.75,q=(j*w+i)*4;if(!(heat>0)||v>.985)continue;
    const k=clamp(heat*1.05,0,1.15),c=cold?[36+120*k*k,96+140*k,225+30*k]:[190+65*Math.min(1,k*2.2),26+176*k**1.25,8+150*Math.max(0,k-.72)*2.2];data[q]=c[0];data[q+1]=c[1];data[q+2]=c[2];data[q+3]=250*smooth(0,.34,heat)*foot;
  }
  return picturePaper(ctx,w,h,data);
});
// The wall of a funnel, unrolled and turning. Strips of it are bent and widened when drawn.
const TURNS=20;
const funnel=(ctx,frame,color)=>kept('funnel'+frame+color,()=>{
  const w=92,h=200,data=new Uint8ClampedArray(w*h*4),c=parse(color);
  for(let j=0;j<h;j++){
    const v=j/h;for(let i=0;i<w;i++){
      const x=(i+.5)/w*2-1,angle=Math.asin(clamp(x,-1,1))/TAU,u=angle*8+frame/TURNS*8+v*9,q=(j*w+i)*4;
      const n=.5*wave(u,v*7+angle*5,8,64)+.32*wave(u*2,v*19+angle*9,16,64)+.18*wave(u*4,v*46+angle*12,32,64),edge=Math.max(0,1-x*x)**.5;
      const l=.5+.34*(-x*.75+.12)+(n-.5)*1.15,a=smooth(.04,.5,edge+(n-.5)*.75)*(.62+.5*n)*(1-.35*smooth(.82,1,v));
      for(let k=0;k<3;k++)data[q+k]=c[k]*l+26*Math.max(0,l-.75);data[q+3]=250*clamp(a,0,1);
    }
  }
  return picturePaper(ctx,w,h,data);
});
const stamp=(ctx,image,x,y,w,h,a)=>{if(a<.012)return;ctx.globalAlpha=Math.min(1,a);ctx.drawImage(image,x-w,y-h,2*w,2*h);};
// ---- Where things happen ----------------------------------------------------
// Each place has a path for the funnel, the line of the main crack, and room for impacts.
const flats={
  island:{path:[[-560,-250],[-250,-120],[10,-78],[250,-140],[540,-280]],crack:[[-40,330],[30,250],[70,180],[160,150],[230,196],[330,120],[470,60]],spots:[[-300,60],[40,-60],[230,240],[120,330],[-190,-60],[330,40],[10,120],[-420,-160]],fire:[300,-40]},
  wild:{path:[[-620,-300],[-320,-70],[-20,20],[250,-20],[560,-240]],crack:[[-190,420],[-60,330],[40,280],[150,300],[250,210],[380,170],[500,70]],spots:[[120,150],[-120,-120],[300,240],[-60,300],[210,60],[-280,60],[380,330],[40,220]],fire:[-260,90]},
  orbit:{path:[[-600,-240],[-300,-190],[-10,-200],[270,-220],[560,-320]],crack:[[-260,300],[-140,250],[-60,270],[60,240],[130,270],[270,220],[420,240]],spots:[[-60,250],[180,260],[-300,-120],[60,-160],[300,90],[-190,280],[110,170],[-420,-60]],fire:[0,0]},
  alien:{path:[[-560,-220],[-300,-150],[10,-140],[280,-160],[560,-280]],crack:[[-240,330],[-130,290],[-20,310],[90,240],[190,270],[300,200],[420,220]],spots:[[40,300],[-140,200],[200,180],[-260,60],[300,60],[110,330],[-60,180],[20,30]],fire:[250,60]},
  dystopia:{path:[[-420,-120],[-170,40],[0,60],[160,20],[420,-140]],crack:[[-190,410],[-70,360],[-10,300],[20,210],[-14,120],[12,20],[-10,-90]],spots:[[-40,320],[60,250],[-150,180],[130,330],[0,140],[190,230],[-90,420],[20,430]],fire:[-150,250]},
  metro:{path:[[-170,300],[20,215],[98,98],[215,20],[300,-170]],crack:[[250,250],[150,196],[96,150],[49,98],[-20,49],[-49,-30],[-98,-49]],spots:[[96,196],[196,96],[150,150],[49,120],[-49,196],[240,49],[230,230],[0,49]],fire:[140,140]},
  city:{path:[[-190,300],[-60,215],[72,72],[215,-60],[300,-190]],crack:[[220,220],[150,72],[72,72],[20,-72],[-72,-72],[-150,-20],[-216,-72]],spots:[[72,150],[216,72],[-72,190],[150,150],[72,-72],[216,216],[-40,72],[190,-60]],fire:[150,60]},
  tower:{path:[[520,-1150],[390,-1050],[262,-960],[150,-830],[51,-727]],crack:[[-330,250],[-210,190],[-120,150],[-30,168],[60,146],[180,176],[330,150]],spots:[[-230,190],[160,190],[-60,330],[240,110],[-330,90],[60,190],[-160,-300],[330,-260]],fire:[-180,280]},
  office:{path:[[-980,-120],[-760,-330],[-560,-560],[-330,-760],[-120,-980]],crack:[[-600,-300],[-500,-420]],spots:[[-520,-420],[-760,-300],[-420,-640],[-900,-560],[-640,-760]],fire:[-600,-420]}
};
const along=(pts,k)=>{const q=clamp(k,0,1)*(pts.length-1),i=Math.min(pts.length-2,Math.floor(q)),f=q-i,p=n=>pts[clamp(n,0,pts.length-1)];return [0,1].map(d=>{const [a,b,c,e]=[p(i-1)[d],p(i)[d],p(i+1)[d],p(i+2)[d]];return b+.5*f*(c-a+f*(2*a-5*b+4*c-e+f*(3*(b-c)+e-a)));});};
const hues={mars:['#a4623c','#c98a5c','#7c4326'],venus:['#c49a5c','#dcb878','#8a6438'],moon:['#8c8d93','#a9aab0','#55565c'],oria:['#5d4f92','#8f7cc8','#2f2756'],future:['#5a4a40','#86705c','#33291f'],earth:['#5e6468','#a8967a','#3a3630'],ice:['#7f8d9a','#dfe7ee','#4a545e']};
// ---- The disasters ----------------------------------------------------------
// `list` holds the active ones as {id, force, k, age, span}: k is how strong each is right
// now, age and span count generations. Returns hooks that a scene calls as it draws.
export function fury(v,list,{indoors=false,still=false}={}){
  const {t,night}=v,find=id=>list.find(d=>d.id===id),level=id=>{const d=find(id);return d?d.k*Math.min(1.5,.55+.45*d.force):0;},site=flats[v.world==='office'?(indoors?'office':'tower'):v.world]||flats.island;
  const planet=v.env?.planet||'earth',cold=!!v.pal.snow||level('blizzard')>0,[grey,dust,dark]=hues[planet]||hues.earth;
  const flood=level('flood'),twister=level('tornado'),gale=level('wind'),cyclone=level('hurricane'),snow=level('blizzard'),fire=level('wildfire'),quake=level('earthquake'),heat=Math.max(level('heatwave'),level('drought')*.55),stars=level('meteor');
  const wind=Math.max(gale,cyclone,twister*.75,snow*.7),wet=planet==='earth'||planet==='future'||planet==='oria',rain=wet?Math.max(cyclone,flood*.62,twister*.42):0,thunder=wet||planet==='venus'?Math.max(cyclone,twister*.8,flood*.5):0,shade=c=>mix(c,'#0b0e1a',night*.72);
  // A quake begins hard and comes back in weaker waves.
  const beat=find('earthquake'),shock=beat?quake*(Math.exp(-(beat.age%1)*2.6)*(beat.age<1?1:.5)+.34*Math.max(0,Math.sin(t*.9)-.55)+.1):0;
  // Lightning: at most one flash in about four seconds, somewhere along the horizon.
  const slot=Math.floor(t/4.1),since=t-slot*4.1-hash(slot,3)*1.4,bolt=thunder>.15&&hash(slot,1)<.35+.5*thunder&&since>=0&&since<.5?{f:since<.09?1:since<.16?.25:since<.24?.8:Math.max(0,1-(since-.24)/.26)*.6,x:(hash(slot,5)-.5)*1.5,seed:slot}:null;
  // A nuclear strike: a white flash, then a cloud that rises over the horizon for two rounds.
  const bomb=list.find(d=>d.blast),blast=bomb&&!indoors?{age:bomb.age,k:bomb.k,x:-.42,seed:3}:null,glare=blast?Math.max(0,1-bomb.age/.3)**1.5*1.6:0;
  const own={list,wind,shock,flash:Math.max(bolt?bolt.f:0,glare),bolt,blast};
  own.shake=still||!shock?[0,0]:[0,1].map(i=>(wave(t*17+i*31,i*7,997,997)-.5)*shock*17+(wave(t*31+i*13,i*3+2,997,997)-.5)*shock*7);
  // Racing clouds and the bolt stand behind the land.
  own.sky=(b,cam,w)=>{
    const {ctx}=b,Y=cam.horizon;ctx.save();
    const scud=Math.max(cyclone,twister*.9,flood*.5,gale*.35);
    if(scud>.05&&planet!=='moon'){const tone=shade(twister>cyclone?mix(grey,'#2c332c',.45):grey);for(let i=0;i<26;i++){const far=.4+hash(i,2)*.6,x=((hash(i,1)*3000+t*(22+70*cyclone+26*gale)*far)%3000)-1500,y=Y-40-hash(3,i)**.8*330,s=(120+hash(i,4)*150)*far;if(Math.abs(x)<w+s)stamp(ctx,puff(ctx,tone,i%3),x,y,s*1.5,s*.46,scud*.55);}}
    if(blast)mushroom(b,blast.x*w,Y+8,blast);
    if(bolt){ctx.globalCompositeOperation='lighter';ctx.globalAlpha=1;const x=bolt.x*w;b.glow(x,Y-190,430,300,alpha('#b9c8ff',.42*bolt.f));if(hash(slot,8)<.75)strike(b,x,Y-380,x+(hash(slot,9)-.5)*150,Y+4,bolt);}
    if(stars>.02){ctx.globalCompositeOperation='lighter';for(let i=0;i<9;i++){const q=(t*.55+i*.37)%1.6,x=(hash(i,Math.floor((t*.55+i*.37)/1.6))-.3)*2*w,y=Y-430+q*330;if(q<1)b.line([[x-q*260,y],[x-q*260+46,y-52]],alpha('#ffdcae',.75*stars*(1-q)),1.5);}}
    if(level('heatwave')>.02&&planet!=='earth'){ctx.globalCompositeOperation='lighter';const e=level('heatwave');for(let i=0;i<5;i++){const x=-w*.55+i*26,y=Y-250;b.glow(x,y,520+90*Math.sin(t*.8+i),190,alpha(['#ffb45a','#ff7a4a','#ffe0a0'][i%3],.1*e));}}
    ctx.restore();
  };
  function strike(b,x0,y0,x1,y1,{f,seed}){
    const run=(x,y,X,Z,n,w,s)=>{const pts=[[x,y]];for(let i=1;i<=n;i++){const q=i/n;pts.push([x+(X-x)*q+(i<n?(hash(s+i,3)-.5)*Math.abs(Z-y)*.16:0),y+(Z-y)*q]);if(w>1.4&&i<n-1&&hash(s+i,6)<.42)run(...pts[i],pts[i][0]+(hash(s,i)-.5)*180,pts[i][1]+60+hash(i,s)*70,5,.8,s+i*11);}b.line(pts,alpha('#7f9dff',.35*f),w*5);b.line(pts,alpha('#e8eeff',.95*f),w);};run(x0,y0,x1,y1,13,2,seed*17);
  }
  function mushroom(b,x,y,{age,k}){
    const {ctx}=b,g=smooth(0,.9,age),H=330*(.25+.75*g),hot=Math.max(0,1-age/1.1);ctx.save();
    ctx.globalCompositeOperation='lighter';ctx.globalAlpha=1;b.glow(x,y-H*.55,H*1.5,H*1.2,alpha('#ff9a4a',.75*hot*k));ctx.globalCompositeOperation='source-over';
    for(let i=0;i<54;i++){const cap=i>17,u=hash(i,21),r=hash(i,22),a=u*TAU+t*.12*(r-.5),px=cap?x+Math.cos(a)*H*.34*g*(.3+.7*r):x+(u-.5)*H*(.1+.12*(i<6?1:0)),py=cap?y-H*.78+Math.sin(a)*H*.13:y-H*.72*(i/18),s=H*(cap?.17:.1)*(.8+.5*r);
      stamp(ctx,puff(ctx,hot>.35&&r>.45?'#e07a34':cap?'#8d7768':'#6e5b50',i%3),px,py,s,s*.86,k*(.5+.4*r));}
    ctx.restore();
  }
  // Marks on the ground: rings on the water, cracks, craters and burnt earth.
  own.floor=(b,city)=>{
    // Only pictures made for it have ground behind the things that sway.
    loose=!!city.light.loose;
    const {ctx}=b,{cam}=city,P=(a,q,z)=>place(city,a,q,z),height=city.floorAt||(()=>0),water=city.light.flood?.z;ctx.save();
    if(rain>.1&&!indoors){ctx.lineWidth=.8;for(let i=0;i<Math.round(110*rain);i++){const n=Math.floor(t*1.9+hash(i,1)*9),f=(t*1.9+hash(i,1)*9)%1,d=230*(1100/230)**hash(i,n),[a,q]=cam.floor((hash(n,i)-.5)*2*(d*.72),d),z=Math.max(height(a,q),water??-1e9),[x,y]=P(a,q,z),k=cam.focal/d;ctx.globalAlpha=(1-f)*.42*rain*(1-night*.45);ctx.strokeStyle='#eaf6ff';ctx.beginPath();ctx.ellipse(x,y,(1+f*4.2)*k,(.35+f*1.3)*k,0,0,TAU);ctx.stroke();}ctx.globalAlpha=1;}
    if(quake>.02&&!indoors){const grown=beat.age<1?smooth(0,.22,beat.age):1;crack(b,P,height,site.crack,grown*Math.min(1,quake),10.5);site.crack.slice(1,-1).forEach(([a,q],i)=>crack(b,P,height,[[a,q],[a+(hash(i,4)-.5)*120,q+34+hash(i,2)*50],[a+(hash(i,5)-.5)*210,q+80+hash(3,i)*60]],grown*.8*Math.min(1,quake),5));}
    if(twister>.05&&!indoors&&v.world!=='metro'&&v.world!=='city'){const d=find('tornado'),end=d.age/d.span;for(let i=0;i<46;i++){const k=i/46*end,[a,q]=along(site.path,k),z=height(a,q);if(z<-.3)continue;const [x,y]=P(a,q,z),s=cam.focal/cam.away(a,q);stamp(ctx,puff(ctx,shade(dark),i%3),x+(hash(i,2)-.5)*9*s,y,19*s,6.4*s,.34);}}
    if(stars>.02&&!indoors)for(const m of falling()){if(m.after<0)continue;const [a,q]=m.at,z=height(a,q);if(z<-1)continue;const [x,y]=P(a,q,z),s=cam.focal/cam.away(a,q)*m.size,f=Math.max(0,1-m.after/5.4);b.oval(x,y,24*s,8.6*s,alpha('#17110d',.72*f));b.oval(x,y+1.4*s,17*s,5.4*s,alpha('#070504',.7*f));ctx.globalCompositeOperation='lighter';b.glow(x,y,34*s,13*s,alpha('#ff7a2a',.75*Math.max(0,1-m.after/3.2)));ctx.globalCompositeOperation='source-over';if(m.after<1.1){ctx.lineWidth=3*s*(1-m.after/1.1);ctx.strokeStyle=alpha('#fff0d8',.7*(1-m.after/1.1));ctx.beginPath();ctx.ellipse(x,y,(20+m.after*150)*s,(7+m.after*52)*s,0,0,TAU);ctx.stroke();}}
    if(fire>.02)for(const {o,state,x,y,s} of blaze(city))if(state!=='safe')stamp(ctx,puff(ctx,'#14100d',o.rank%3),x,y,17*s,6*s,.75);
    ctx.restore();ctx.globalAlpha=1;if(indoors)own.weather(b);
  };
  // The points of a crack as it has opened so far: [a, q, half-width] on the floor.
  function fissure(height,line,k,w){
    const n=Math.max(8,line.length*7),pts=[];for(let i=0;i<=n;i++){const f=i/n;if(f>k)break;const [a,q]=along(line,f),e=i%n?1:0,x=a+(hash(i*3.1,w)-.5)*19*e,y=q+(hash(w,i*2.7)-.5)*19*e;if(height(x,y)<(v.world==='metro'||v.world==='city'?-3:.05)&&v.world!=='office')break;pts.push([x,y,Math.sin(Math.min(1,f/k)*Math.PI)**.5*w*(.55+.7*hash(i,w+2))*k]);}
    return pts;
  }
  function crack(b,P,height,line,k,w){
    const pts=fissure(height,line,k,w);
    if(pts.length<3)return;const side=(o,s,lift)=>pts.map(([a,q,r])=>P(a+(s?.2:-.2)*r*o,q+(s?1:-1)*r*.5*o,height(a,q)+lift));
    b.poly([...side(1.5,0,.3),...side(1.5,1,.3).reverse()],alpha(shade(dust),.5));b.poly([...side(1,0,.2),...side(1,1,.2).reverse()],'#0b0806');b.line(side(1,0,.3),alpha('#f2dcb8',.34*(1-night*.7)),.9);
  }
  // Falling stars come one by one. Each keeps its crater for a while.
  const falling=(span=6)=>{const out=[],every=1.25;for(let j=0;j<span;j++){const n=Math.floor(t/every)-j+1,born=n*every+hash(n,1)*.8,after=t-born;if(after<-1.1||hash(n,7)>.35+.65*stars)continue;const p=site.spots[Math.floor(hash(n,2)*site.spots.length)];out.push({n,after,at:[p[0]+(hash(n,3)-.5)*70,p[1]+(hash(n,4)-.5)*50],size:.7+hash(n,5)*.9});}return out;};
  // Fire runs from tree to tree. Behind the front they stand charred.
  let burning=null;
  // For the graphics card: where the funnel stands and how far it has risen, and the trees
  // that burn. The canvas draws both from the same numbers.
  // The trail is the path that the funnel has already crossed, so the damage it leaves can be drawn.
  if(twister>.03){const d=find('tornado'),go=clamp((d.age+.04)/(d.span*1.02),0,1),[a,q]=along(site.path,go);own.funnel={a,q,up:smooth(0,.22,d.age)*smooth(0,.16,d.span-d.age),thick:12.5+8*d.force,wet,go,trail:Array.from({length:33},(_,i)=>along(site.path,go*i/32))};}
  own.burning=city=>fire>.02?blaze(city):[];
  // For the graphics card: the cracks of a quake as they have opened, and the meteors that
  // have struck, from the same numbers the canvas draws them with.
  own.cracks=height=>{if(!(quake>.02)||indoors)return [];const grown=beat.age<1?smooth(0,.22,beat.age):1,k=grown*Math.min(1,quake);
    return [{pts:fissure(height,site.crack,k,10.5),w:10.5},...site.crack.slice(1,-1).map(([a,q],i)=>({pts:fissure(height,[[a,q],[a+(hash(i,4)-.5)*120,q+34+hash(i,2)*50],[a+(hash(i,5)-.5)*210,q+80+hash(3,i)*60]],grown*.8*Math.min(1,quake),5),w:5}))].filter(c=>c.pts.length>=3);};
  // Strikes from the last half minute or so, so what they hit stays broken a while.
  own.meteors=()=>stars>.02&&!indoors?falling(24):[];
  function blaze(city){
    if(burning)return burning;const d=find('wildfire'),[a0,b0]=site.fire,front=60+smooth(0,1,d.age/Math.max(1,d.span))*560,water=city.light.flood?.z??-1e9;
    return burning=city.objects.filter(o=>o.tree&&o.when!==-1).map(o=>{const a=(o.area[0]+o.area[2])/2,q=(o.area[1]+o.area[3])/2,z=city.floorAt?.(a,q)??0,r=Math.hypot(a-a0,q-b0)+hash(a,q)*70,[x,y]=place(city,a,q,z),s=city.cam.focal/city.cam.away(a,q);return {o,a,q,x,y,s,state:z<water||hash(q,a)<.12?'safe':r>front?'safe':r>front-190?'fire':'burnt',heat:clamp(Math.min((front-r)/40,(r-front+190)/70),0,1)*Math.min(1,d.k*1.6)};});
  }
  const lean=o=>o.tree||o.distant||o.shell||o.frame||o.bay!==undefined||o.deck?0:hash(o.rank,5)<.36?(hash(o.rank,6)<.5?-1:1)*(.05+.065*hash(o.rank,7)):0;
  own.moves=o=>loose&&(wind>.04&&o.tree||shock>.02&&!o.distant||quake>.02&&lean(o)!==0)||fire>.02&&o.tree;
  // Trees bend in the wind, and buildings sway and settle at an angle in a quake.
  let loose=false;
  own.pose=(b,city,o)=>{
    if(!own.moves(o))return null;const {ctx}=b,a=(o.area[0]+o.area[2])/2,q=(o.area[1]+o.area[3])/2,[x,y]=place(city,a,q,o.base??city.floorAt?.(a,q)??0);let skew=0,turn=0,char=0;
    if(loose&&o.tree&&wind>.04)skew=wind*(.15+.085*Math.sin(t*(3.1+hash(o.rank,1))+o.rank)+.05*Math.sin(t*7.3+o.rank*2));
    if(loose&&shock>.02&&!still)skew+=Math.sin(t*23+o.rank*1.9)*.02*Math.min(1.4,shock);
    if(loose&&quake>.02)turn=lean(o)*smooth(0,.3,beat.age)*Math.min(1,quake);
    if(fire>.02&&o.tree){const s=blaze(city).find(f=>f.o===o);char=s?.state==='burnt'?.97:s?.state==='fire'?.4+.4*s.heat:0;}
    ctx.save();if(turn){ctx.translate(x,y);ctx.rotate(turn);ctx.translate(-x,-y);}if(skew)ctx.transform(1,0,-skew,1,skew*y,0);return {char};
  };
  // Everything that has a place among the buildings joins the painter's order here.
  own.rise=(b,city,show)=>{
    const {ctx,line,glow}=b,{cam}=city,P=(a,q,z)=>place(city,a,q,z),zoom=(a,q)=>cam.focal/cam.away(a,q),height=city.floorAt||(()=>0),water=city.light.flood?.z,ground=(a,q)=>Math.max(indoors?0:height(a,q),water??-1e9);
    if(twister>.03){
      const d=find('tornado'),[a,q]=along(site.path,clamp((d.age+.04)/(d.span*1.02),0,1)),z=indoors?0:Math.max(-12,ground(a,q)),s=zoom(a,q)*(indoors?2.1:1),[x,y]=P(a,q,z),up=smooth(0,.22,d.age)*smooth(0,.16,d.span-d.age),tall=330*s,thick=(12.5+8*d.force)*s,over=wet&&height(a,q)<-.5;
      show(a,q,()=>{
        ctx.save();const color=mix(over?mix(grey,'#a9bcc4',.45):mix(grey,dust,.32),'#141a2a',night*.45),earth=shade(over?'#c9dbe2':dust),bend=h=>(Math.sin(t*.9+h*2.6)*16*h+Math.sin(t*1.7+h*5)*6*h+h*h*42)*s,wide=h=>thick*(.6+1*h+4.6*h**3.1)*(1+.08*Math.sin(t*5+h*9));
        b.oval(x,y+2*s,thick*3.2,thick*.95,alpha('#0a0c10',.34*up));
        // Dust and wreckage that circle behind the funnel, then the funnel, then the rest.
        const skirt=back=>{for(let i=0;i<22;i++){const g=i*2.4+t*(3.4+hash(i,1)*1.4),r=thick*(1.3+hash(i,2)*2.7),S=Math.sin(g);if(S<0!==back)continue;stamp(ctx,puff(ctx,earth,i%3),x+Math.cos(g)*r,y+S*r*.3-thick*(.35+hash(3,i)*1.5)*up,thick*(1.05+hash(i,4)*.9),thick*(.72+hash(i,5)*.5),.62*up);}
          for(let i=0;i<64;i++){const h=hash(i,11)**1.6*.62,g=i*1.7+t*(4.6-h*2.4),r=(wide(h)*1.12+thick*(.5+hash(i,3)*2.4)),S=Math.sin(g);if(S<0!==back)continue;const X=x+bend(h)+Math.cos(g)*r,Y=y-h*tall+S*r*.26,e=(1+hash(i,6)*2.3)*s,o=t*7+i;ctx.globalAlpha=.9*up;b.poly([[X-e*Math.cos(o),Y-e*.5*Math.sin(o)],[X+e*.35*Math.sin(o),Y-e*.6],[X+e*Math.cos(o),Y+e*.5*Math.sin(o)],[X-e*.3*Math.sin(o),Y+e*.5]],i%4?'#241d18':i%8?'#8f7a5a':'#b0563a');}};
        skirt(true);
        // The strips are put together on a sheet of their own, one row of pixels at a time.
        const image=funnel(ctx,Math.floor(t*26)%TURNS,color),S=clamp(Math.abs(ctx.getTransform().a),.5,2),W=Math.ceil(thick*17*S),H=Math.max(8,Math.ceil(tall*S)),down=smooth(0,.7,up),paper=sheet(ctx,W,H),brush=paper.getContext('2d');brush.imageSmoothingQuality='high';
        for(let j=0;j<H*down;j+=2){const h=1-j/H,r=wide(h)*S;brush.globalAlpha=1-.55*smooth(.84,1,h);brush.drawImage(image,0,j/H*199,92,1,W*.34+bend(h)*S-r,j,2*r,2);}
        ctx.globalAlpha=Math.min(1,.97*up);ctx.drawImage(paper,x-W*.34/S,y-tall,W/S,H/S);
        // The cloud that it hangs from turns slowly.
        for(let i=0;i<34;i++){const g=i*2.4+t*(.55+hash(i,2)*.3),r=(40+hash(i,3)*230)*s,Y=y-tall*(.95+.13*hash(i,5));stamp(ctx,puff(ctx,mix(color,'#14181a',.3*hash(i,6)),i%3),x+bend(1)+Math.cos(g)*r,Y+Math.sin(g)*r*.2,(74+hash(i,7)*62)*s,(34+hash(i,8)*20)*s,.72*up);}
        skirt(false);ctx.restore();ctx.globalAlpha=1;
      },{r:2});
    }
    if(water!==undefined&&city.actors&&!indoors){
      // Wreckage drifts, and rescue boats search between the roofs.
      const spots=city.drift??=afloat(city,height,water),kinds=[['plank',plank],['barrel',barrel],['crate',crate],['plank',plank]];
      spots.forEach(([a,q],i)=>{const A=a+Math.sin(t*.11+i*2)*13,Q=q+Math.cos(t*.09+i)*9;if(i<5){const way=t*.21+i*1.7,x=a+Math.cos(way)*22,y=q+Math.sin(way)*13;if(height(x,y)>water-1.5)return;city.actors.thing('raft',raft,x,y,{angle:-way-Math.PI/2,turns:24,z:water,lift:Math.sin(t*1.6+i)*.4,r:4,size:1.05,shade:12});}
        else{const [name,make]=kinds[i%4];city.actors.thing('wreck'+name,make,A,Q,{angle:t*.05*(i%2?1:-1)+i,turns:16,z:water,lift:Math.sin(t*1.3+i*2)*.35-.4,r:2,size:.95+hash(i,3)*.5});}});
    }
    // Surf breaks high along the shore.
    if(cyclone>.05&&!indoors)for(const [i,[a,q]] of (city.surf??=shore(city,city.landAt||height)).entries()){const f=(t*.42+hash(i,1))%1,[x,y]=P(a,q,(city.landAt||height)(a,q)<-6?-8:0),s=zoom(a,q);if(f<.72)show(a,q,()=>{const k=f/.72,up=Math.sin(k*Math.PI);for(let j=0;j<4;j++)stamp(ctx,puff(ctx,shade('#e6f0f4'),(i+j)%3),x+(j-1.5)*11*s+k*22*s,y-(3+up*(17+9*hash(i,j)))*s,(9+k*15)*s,(7+up*13)*s,.8*cyclone*(1-k)*Math.min(1,k*8));ctx.globalAlpha=1;},{r:2});}
    if(fire>.02){
      for(const {o,a,q,x,y,s,state,heat:h} of blaze(city)){if(state==='safe'||x<-1200||x>1200)continue;const seed=o.rank;
        if(state==='fire'&&h>.05)show(a,q+.2,()=>flames(b,x,y,s*(1+.25*hash(seed,2)),h,seed,3),{r:6});
        if(seed%3===0||state==='fire'&&seed%2)show(a,q-.4,()=>smoke(b,x,y-22*s,s,state==='fire'?.62*h+.1:.2*Math.min(1,fire),seed),{r:6});}
      for(const [i,[a,q,z]] of (city.woods??=slopes(city,city.landAt||height,indoors||v.world==='office'?[1700,5200]:undefined)).entries()){const near=smooth(i/12,i/12+.2,find('wildfire').age/Math.max(1,find('wildfire').span)+.24)*Math.min(1,fire*1.4);if(near<.02)continue;const [x,y]=P(a,q,z),s=zoom(a,q)*(v.world==='office'?2.1:1);show(a,q,()=>{ctx.save();ctx.globalCompositeOperation='lighter';glow(x,y-10*s,130*s,46*s,alpha(planet==='oria'?'#5a8cff':'#ff7a24',.5*near));ctx.restore();smoke(b,x+8*s,y-26*s,s*2.7,.72*near,i+40);for(let k=0;k<6;k++)flames(b,x+(k-2.5)*(17+8*hash(i,k))*s,y+(hash(k,i)-.5)*16*s,s*(.9+.7*hash(i,k+3)),near,i*7+k,2);},{r:6});}
    }
    // In a city the fire jumps from block to block.
    if(fire>.02&&!indoors&&['metro','city','dystopia'].includes(v.world)){const d=find('wildfire'),grown=d.age/Math.max(1,d.span);
      for(const [i,o] of (city.blocks??=city.objects.filter(o=>!o.tree&&!o.soft&&!o.distant&&!o.deck&&!o.grow&&o.area[2]-o.area[0]>17&&o.area[2]-o.area[0]<150&&hash(o.rank,21)<.42)).entries()){const near=smooth(i/city.blocks.length*.7,i/city.blocks.length*.7+.2,grown+.16)*Math.min(1,fire*1.4);if(near<.03)continue;const [a0,q0,a1,q1]=o.area,edge=cam.yaw?[[a0+(a1-a0)*.3,q1],[a1,q1],[a1,q0+(q1-q0)*.4]]:[[a0+(a1-a0)*.2,q1],[a0+(a1-a0)*.75,q1]];
        show((a0+a1)/2,q1+2.4,()=>{for(const [k,[a,q]] of edge.entries()){const [x,y]=P(a,q+1.5,ground(a,q)),s=zoom(a,q);if(k===0)smoke(b,x,y-34*s,s*1.9,.66*near,o.rank);flames(b,x,y,s*(1+.7*hash(o.rank,k)),near,o.rank+k,3);}},{r:1.5});}}
    if(shock>.03||quake>.05)for(let i=0;i<30;i++){const [a0,q0]=site.crack[i%site.crack.length],wide=i<16?100:380,a=a0+(hash(i,1)-.5)*wide,q=q0+(hash(1,i)-.5)*wide*.8;if(!indoors&&height(a,q)<-.4)continue;const f=(t*.3+hash(i,3))%1,[x,y]=P(a,q,indoors?0:ground(a,q)),s=zoom(a,q);show(a,q,()=>{for(let k=0;k<3;k++)stamp(ctx,puff(ctx,shade(dust),(i+k)%3),x+(k-1)*13*s+f*16*s,y-(5+f*26+k*3)*s,(15+f*34)*s,(11+f*24)*s,.62*(1-f)*Math.min(1,shock*2+.42*quake)*Math.min(1,f*6));ctx.globalAlpha=1;},{r:2});}
    // Dust pours out from under the buildings that give way, and rubble lies at their feet.
    if(quake>.05&&loose&&!indoors)for(const o of city.objects){const tilt=lean(o);if(!tilt||o.soft)continue;const [a0,q0,a1,q1]=o.area;if(a1-a0>200||q1-q0>200||a1-a0<17||q1-q0<11)continue;const front=[[a0,q1],[(a0+a1)/2,q1],[a1,q1],...(cam.yaw?[[a1,(q0+q1)/2],[a1,q0]]:[])];
      show((a0+a1)/2,q1+3,()=>{for(let i=0;i<front.length*5;i++){const [fa,fq]=front[i%front.length],a=fa+(hash(o.rank,i)-.5)*26,q=fq+2+hash(i,o.rank)*13,[x,y]=P(a,q,ground(a,q)),s=zoom(a,q),e=(1.1+hash(i,3+o.rank)*2.5)*s*Math.min(1,quake),g=i*1.9;b.poly([[x-e,y+e*.2],[x-e*.5,y-e*(.5+.4*Math.sin(g))],[x+e*.5,y-e*.7],[x+e,y],[x+e*.2,y+e*.4]],shade(['#8d857b','#6f665d','#a59b8e','#57504a'][i%4]));b.poly([[x-e*.5,y-e*(.5+.4*Math.sin(g))],[x+e*.5,y-e*.7],[x+e*.2,y-e*.2],[x-e*.4,y]],shade('#c4bab0'));}
        for(let i=0;i<front.length*3;i++){const [a,q]=front[i%front.length],f=(t*.2+hash(i,o.rank))%1,[x,y]=P(a,q+4,ground(a,q)),s=zoom(a,q);stamp(ctx,puff(ctx,shade(mix(dust,'#b8ad9c',.4)),i%3),x+(hash(o.rank,i+9)-.5)*40*s+f*22*s,y-(4+f*46)*s,(17+f*36)*s,(13+f*27)*s,.6*(1-f)*Math.min(1,f*6)*Math.min(1,shock*1.5+.4*quake));}ctx.globalAlpha=1;},{r:1});}
    if(stars>.02)for(const m of falling()){
      const [a,q]=m.at,z=indoors?0:ground(a,q),[x,y]=P(a,q,z),s=zoom(a,q)*m.size*(indoors?1.7:1);
      if(m.after<0){const f=-m.after/1.1,X=x-f*420,Y=y-f*560;show(a,q,()=>{ctx.save();ctx.globalCompositeOperation='lighter';const L=150*s+80;b.poly([[X-5*s,Y-2*s],[X-L*.6,Y-L*.8],[X+4*s,Y-5*s]],b.grad(X,Y,X-L*.6,Y-L*.8,'#ffd99adc','#ff6a2000'));glow(X,Y,30*s,30*s,'#ff9a4ab0');glow(X,Y,12*s,12*s,'#fff6e0');ctx.restore();b.oval(X,Y,3.4*s,3*s,'#fff2d6');},{r:2,z:400});}
      else show(a,q,()=>{
        const f=m.after;ctx.save();ctx.globalCompositeOperation='lighter';if(f<.5){glow(x,y-10*s,150*s*(1-f),110*s*(1-f),alpha('#fff1cf',.95*(1-f*2)));}ctx.restore();
        if(f<1.7)for(let i=0;i<20;i++){const g=hash(i,m.n)*TAU,r=(24+hash(m.n,i)*70)*f,h=(70+hash(i,3)*90)*f-86*f*f;if(h<0)continue;b.oval(x+Math.cos(g)*r*s,y+Math.sin(g)*r*.34*s-h*s,(1+hash(i,5)*1.7)*s,(1+hash(i,5)*1.4)*s,f<.5?'#ffb25a':shade(dark));}
        if(f<4.4)for(let i=0;i<9;i++){const k=f/4.4,g=i/9*TAU;stamp(ctx,puff(ctx,shade(mix(dust,'#4a3f38',.35)),i%3),x+Math.cos(g)*(14+k*52)*s+k*14*s,y+Math.sin(g)*7*s-(8+(i%4)*14+k*54)*s*Math.min(1,f*2.4),(20+k*40)*s,(16+k*30)*s,.7*(1-k)*Math.min(1,f*7));}ctx.globalAlpha=1;
      },{r:3});
    }
  };
  const flames=(b,x,y,s,h,seed,n)=>{const {ctx}=b,c=planet==='oria';ctx.save();b.glow(x,y-8*s,(34+9*n)*s,(20+5*n)*s,alpha(c?'#4a7cff':'#ff5a14',(.36+.22*night)*h));for(let i=0;i<n;i++){const k=.62+.62*hash(seed,i),W=11.5*s*k*(.65+.35*h),H=16*s*k*(.35+.65*h)*(1+.1*Math.sin(t*5+i*2+seed)),X=x+(i-(n-1)/2)*9*s+(hash(i,seed)-.5)*5*s,Y=y+(hash(seed,i+7)-.3)*5*s,image=flame(ctx,(Math.floor(t*(13+3*hash(i,seed)))+seed*5+i*5)%FLAMES,c);
      ctx.globalCompositeOperation='source-over';ctx.globalAlpha=.94*Math.min(1,h*1.6);ctx.drawImage(image,X-W,Y-2*H*.93,2*W,2*H);ctx.globalCompositeOperation='lighter';ctx.globalAlpha=.3*h;ctx.drawImage(image,X-W*.8,Y-2*H*.8,1.6*W,1.7*H);}
    ctx.globalCompositeOperation='lighter';    ctx.globalAlpha=1;for(let i=0;i<5;i++){const f=(t*.5+hash(seed,i+4))%1;b.oval(x+(hash(i,seed)-.5)*20*s+f*16*s*(1+wind),y-(14+f*70)*s,.8*s,.8*s,alpha(c?'#bfe0ff':'#ffc46a',(1-f)*h));}ctx.restore();};
  const smoke=(b,x,y,s,a,seed)=>{const {ctx}=b;for(let i=0;i<8;i++){const f=(t*.07+i/8+hash(seed,3))%1,k=['#241d1a','#3a302b','#57493f','#786555'][Math.min(3,Math.floor(f*4.4))];stamp(ctx,puff(ctx,shade(planet==='oria'?mix(k,'#2f3a78',.5):k),(i+seed)%3),x+(f*f*(70+60*wind)+Math.sin(t*.5+i*2+seed)*6*f)*s,y-f*170*s,(10+f*44)*s,(10+f*34)*s,a*1.25*(1-f)**.8*Math.min(1,f*6));}ctx.globalAlpha=1;};
  // Air in front of everything: rain, snow, leaves, dust, shimmering heat and the flash.
  own.weather=(b,w=1200,h=900)=>{
    const {ctx}=b;ctx.save();
    if(rain>.03){const slant=.14+.62*Math.max(cyclone,gale*.7),n=Math.round(180+560*rain+420*cyclone);b.rect(-w,-h,2*w,2*h,alpha(planet==='future'?'#2a2a1e':'#16222e',.08+.12*rain+.1*cyclone));
      for(const [layer,len,speed,wide,o] of [[0,13,760,.6,.26+.16*rain],[1,26,1050,.95,.3+.2*rain],[2,54,1500,1.6,.2+.16*rain]]){ctx.beginPath();const m=Math.round(n*[.5,.34,.16][layer]);for(let i=0;i<m;i++){const x=((hash(i,layer)*2600+t*speed*slant*(.9+.2*hash(i,4)))%2600)-1300,y=((hash(layer+3,i)*1700+t*speed*(.9+.2*hash(i,4)))%1700)-850;if(Math.abs(x)>w+40||Math.abs(y)>h+40)continue;ctx.moveTo(x,y);ctx.lineTo(x-len*slant,y-len);}ctx.lineWidth=wide;ctx.strokeStyle=alpha(planet==='future'?'#cfe0a8':planet==='oria'?'#c9b8ff':'#dcecf6',o*(1-night*.35));ctx.stroke();}
      // Squalls sweep across as curtains of spray.
      if(cyclone>.1)for(let i=0;i<13;i++){const x=((hash(i,8)*3400+t*(520+hash(i,2)*260))%3400)-1700;stamp(ctx,puff(ctx,shade('#b4c1ca'),i%3),x,-230+i*52,460,84+i*6,.3*cyclone);}}
    if(snow>.03){b.rect(-w,-h,2*w,2*h,alpha(mix('#dfe8f0','#3a4660',night),.2*snow));ctx.fillStyle='#ffffff';
      for(const [layer,size,speed,m] of [[0,1.3,300,520],[1,2.3,470,330],[2,4.4,820,90]]){ctx.globalAlpha=[.9,.95,.6][layer];ctx.beginPath();for(let i=0;i<Math.round(m*Math.min(1.2,snow+.2));i++){const e=.75+.5*hash(i,layer+2),x=((hash(i,layer)*2600+t*speed*e+Math.sin(t*1.3+i)*22)%2600)-1300,y=((hash(layer+5,i)*1700+t*speed*.42*e)%1700)-850;if(Math.abs(x)>w+20||Math.abs(y)>h+20)continue;const r=size*(.6+.7*hash(i,9));ctx.moveTo(x+r*1.5,y);ctx.ellipse(x,y,r*(1.2+layer*.35),r,.3,0,TAU);}ctx.fill();}
      for(let i=0;i<10;i++){const x=((hash(i,6)*3300+t*(420+hash(i,3)*260))%3300)-1650,y=-190+i*66;stamp(ctx,puff(ctx,mix('#eef4f9','#56617c',night),i%3),x,y,470,58+i*7,.34*snow);}}
    const blow=Math.max(gale,cyclone*.55,twister*.6);
    if(blow>.04){
      if(!wet||planet==='future'){for(let i=0;i<16;i++){const x=((hash(i,6)*3300+t*(360+hash(i,3)*300))%3300)-1650,y=-170+i*42;stamp(ctx,puff(ctx,shade(dust),i%3),x,y,450,64+i*6,.62*blow);}b.rect(-w,-h,2*w,2*h,alpha(shade(dust),.2*blow));}
      ctx.lineCap='round';for(let i=0;i<Math.round(34*blow);i++){const f=(t*(.62+hash(i,1)*.5)+hash(i,2))%1,x=-w*1.25+f*w*2.6,y=-h*.72+hash(3,i)*h*1.5,l=90+hash(i,4)*170,a=Math.sin(f*Math.PI)*.3*blow;ctx.beginPath();ctx.moveTo(x,y);ctx.bezierCurveTo(x+l*.33,y-7-9*Math.sin(t+i),x+l*.66,y+9,x+l,y-3);ctx.lineWidth=.8+hash(i,5)*1.1;ctx.strokeStyle=alpha(wet?'#f2f7fa':'#ffe6c2',a*1.5);ctx.stroke();}
      if(planet!=='moon')for(let i=0;i<Math.round(120*blow);i++){const f=(t*(.42+hash(i,7)*.4)+hash(i,8))%1,x=-w*1.1+f*w*2.2,y=-h*.5+hash(9,i)*h*1.35+Math.sin(t*3+i)*16-f*40,r=1.6+hash(i,10)*2.6,g=t*(5+hash(i,3)*5)+i;ctx.globalAlpha=.85*Math.sin(f*Math.PI);b.oval(x,y,r*(.35+.65*Math.abs(Math.cos(g))),r*.55,wet&&!cold?(planet==='oria'?['#7ffcf0','#e58fe0','#9fb4ff'][i%3]:['#6f8a3a','#a8803a','#c9a24a','#5c4a2f'][i%4]):shade(dust),g);}
      ctx.globalAlpha=1;
    }
    if(fire>.02){b.rect(-w,-h,2*w,2*h,alpha(planet==='oria'?'#2a3f8a':'#c4511a',.1*fire));for(let i=0;i<70;i++){const f=(t*(.09+hash(i,1)*.08)+hash(i,2))%1,x=(hash(i,3)-.5)*2.4*w+f*160,y=h*(.9-1.8*f)+Math.sin(t+i)*12,hot=i%5===0;b.oval(x,y,hot?1.3:1.7,hot?1.3:.9,alpha(hot?(planet==='oria'?'#bfe0ff':'#ffb45a'):'#d9cfc6',(hot?.9:.42)*Math.sin(f*Math.PI)*Math.min(1,fire)),t+i);}}
    if(heat>.02){const x=-w*.5,y=-h*.72;ctx.globalCompositeOperation='lighter';b.glow(x,y,820,560,alpha(planet==='earth'||planet==='future'?'#ffdf9a':'#ffb070',.3*heat*(1-night)));ctx.globalCompositeOperation='source-over';b.rect(-w,-h,2*w,2*h,alpha('#ffb45a',.05*heat*(1-night)));}
    if(quake>.02)b.rect(-w,-h,2*w,2*h,alpha(shade(dust),.09*quake));
    if(bolt){ctx.globalCompositeOperation='lighter';b.rect(-w,-h,2*w,2*h,alpha('#8fa6e8',.13*bolt.f));}
    ctx.restore();ctx.globalAlpha=1;
  };
  own.over=(b,w,h)=>{if(!indoors)own.weather(b,w,h);if(heat>.05&&!still)shimmer(b,heat);};
  return own;
}
// Hot air bends the light above the ground. The band is copied once and put back in strips.
const bands=new WeakMap();
function shimmer(b,k){
  const {ctx}=b,{canvas}=ctx,W=canvas.width,H=canvas.height,y0=Math.round(H*.2),n=Math.round(H*.4),t=b.time||0;let band=bands.get(canvas);
  if(!band||band.width!==W||band.height!==n){band=sheet(ctx,W,n);bands.set(canvas,band);}
  const x=band.getContext('2d');x.globalCompositeOperation='copy';x.drawImage(canvas,0,y0,W,n,0,0,W,n);
  ctx.save();ctx.setTransform(1,0,0,1,0,0);const step=Math.max(2,Math.round(H/300)),scale=H/800;
  for(let y=0;y<n;y+=step){const f=Math.sin(y/n*Math.PI),o=(Math.sin(y*.09/scale+t*5.2)+.6*Math.sin(y*.23/scale-t*7.7))*1.7*k*f*scale;ctx.drawImage(band,0,y,W,step,o,y0+y,W,step);}
  ctx.restore();
}
// Open water between the buildings, where things can float.
function afloat(city,height,water){
  const out=[],{cam}=city,solid=city.objects.filter(o=>!o.tree&&!o.distant&&!o.deck&&(o.area[2]-o.area[0])<900);
  for(let i=0;i<900&&out.length<34;i++){const d=235*(900/235)**hash(i,61),[a,q]=cam.floor((hash(61,i)-.5)*2*d*.62,d);if(height(a,q)>water-2.5||height(a,q)<-7&&hash(i,3)<.8||solid.some(({area:[x0,y0,x1,y1]})=>a>x0-16&&a<x1+16&&q>y0-16&&q<y1+16)||out.some(([x,y])=>Math.hypot(a-x,q-y)<26))continue;out.push([a,q]);}
  return out;
}
// Points where land meets the open sea.
function shore(city,height){
  const out=[],{cam}=city;for(let i=0;i<5000&&out.length<34;i++){const d=230*(1300/230)**hash(i,81),[a,q]=cam.floor((hash(81,i)-.5)*2*d*.66,d),z=height(a,q);if(z<-2.4||z>.2)continue;const e=9,low=Math.min(height(a+e,q),height(a-e,q),height(a,q+e),height(a,q-e));if(low>-3||out.some(([x,y])=>Math.hypot(a-x,q-y)<d*.045+8))continue;out.push([a,q]);}
  return out;
}
// Places on the wooded slopes where distant fires burn.
function slopes(city,height,[near,far]=[720,1900]){
  const out=[],{cam}=city;for(let i=0;i<900&&out.length<12;i++){const d=near*(far/near)**hash(i,71),[a,q]=cam.floor((hash(71,i)-.5)*2*d*.6,d),z=height(a,q);if(z<14||z>(far>3000?340:210)||out.some(([x,y])=>Math.hypot(a-x,q-y)<near*.2))continue;out.push([a,q,z]);}
  return out.sort((p,q)=>q[0]-p[0]);
}
