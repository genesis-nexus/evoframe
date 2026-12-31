import { clamp,hashText,randomFrom } from '../src/scenario.js';
import { cast,folk,layout,sceneAt } from '../src/scenery.js';
import { recipe,shapes } from '../src/things.js';
import { surface } from './architect.js';
import { blob } from './landscape.js';
import { paces } from './stage.js';
import { TAU } from './art.js';

// Puts the scene of an event on the ground of a place: people who do something, with things
// around them, fire and smoke. What it shows comes from src/scenery.js. Everything is a model
// or a figure at a floor point, so the canvas and the graphics card show the same.
const smooth=x=>{const u=clamp(x,0,1);return u*u*(3-2*u);};
// Models are in the units of a person 62 tall.
const M=62/1.75,made=new Map();
const paint=(color,finish)=>{const k=color+'|'+(finish||'');if(!made.has(k))made.set(k,finish==='glow'?surface('glow',color,{glow:1.5}):finish==='metal'?surface('metal',color,{gloss:.5}):surface('plain',color,{grain:.13}));return made.get(k);};
const cloth=(m,p,mat,n)=>{m.quad(...p,mat,{n});m.quad(...[...p].reverse(),mat,{n:n.map(x=>-x)});};
function solid(m,{kind,at:[x,y,z],to,size:[a,b,c],color,finish}){
  const mat=paint(color,finish),X=x*M,Y=y*M,Z=z*M;
  if(kind==='box')m.box(X,Y,Z,a*M/2,b*M/2,c*M,mat);
  else if(kind==='ball')blob(m,X,Y,Z,a*M,b*M,c*M,mat,a>.5?[9,14]:a>.15?[7,11]:[5,8],0,1);
  else if(kind==='tube')m.turned(X,Y,Z,b>.02?[[a*M,0],[b*M,c*M],[0,c*M+.01]]:[[a*M,0],[b*M,c*M]],mat,{sides:Math.max(a,b)>.4?22:14});
  else if(kind==='bar')m.bar([X,Y,Z],to.map(v=>v*M),a*M,mat,a>.07?10:7);
  else if(kind==='roof'){
    const w=a*M/2,d=b*M/2,h=c*M,l=Math.hypot(h,d)||1;
    for(const s of [-1,1])cloth(m,[[X-w,Y+s*d,Z],[X+w,Y+s*d,Z],[X+w,Y,Z+h],[X-w,Y,Z+h]],mat,[0,s*h/l,d/l]);
    for(const s of [-1,1])cloth(m,[[X+s*w*.94,Y-d,Z],[X+s*w*.94,Y+d,Z],[X+s*w*.94,Y,Z+h],[X+s*w*.94,Y,Z+h]],mat,[s,0,0]);
  }else if(kind==='wheel'){
    const R=a*M,n=12,p=i=>[X+Math.cos(i/n*TAU)*R*.93,Y,Z+Math.sin(i/n*TAU)*R*.93],w=Math.max(1.2,Math.min(R*.16,b*M/2));
    for(let i=0;i<n;i++)m.bar(p(i),p(i+1),w,mat,6);for(let i=0;i<6;i++)m.bar([X,Y,Z],p(i*2),w*.55,mat,5);
  }
}
// What is left of a thing that broke: the lower parts, a few that fell, and rubble.
function broken(parts,seed){
  const rng=randomFrom(seed),top=Math.max(...parts.map(p=>p.at[2]+(p.kind==='bar'?0:p.size.at(-1))));
  const kept=parts.map(p=>{
    const high=p.at[2]>top*.45&&rng()<.75;if(p.kind==='bar')return high?{...p,at:[p.at[0]*1.3,p.at[1]+.3,.08],to:[p.to[0]*1.5+.4*(rng()-.5),p.to[1]+.7*rng(),.1]}:{...p,to:[p.to[0]+.25*(rng()-.5),p.to[1]+.2*(rng()-.5),p.to[2]*(.55+.35*rng())]};
    return high?{...p,at:[p.at[0]*1.25+.7*(rng()-.5),p.at[1]+.5+.4*rng(),p.kind==='ball'?p.size[2]:.02]}:p;
  });
  for(let i=0;i<6;i++)kept.push({kind:'ball',at:[(rng()-.5)*2.4,.3+rng()*.7,.08],size:[.1+rng()*.16,.1+rng()*.12,.08+rng()*.1],color:['#6d665c','#8b8274','#4d4840'][i%3]});
  return kept;
}
export const drawParts=(parts,{state,seed=1}={})=>m=>{for(const p of state==='broken'?broken(parts,seed):parts)solid(m,p);};
// Smoke and paper in the air, as models that rise, fall and grow.
const puff=tone=>m=>{for(const [x,y,z,r] of [[0,0,0,15],[11,4,3,11],[-11,-3,2,12],[3,8,9,10],[-4,2,-7,9]])blob(m,x,y,z,r,r,r*.9,surface('plain',tone,{grain:.1}),[7,10],.05,3);};
const bright=['#ff6f59','#ffc145','#2ec4b6','#c77dff','#fff1b8','#5aa9ff'];
const paper=seed=>m=>{const rng=randomFrom(seed);for(let i=0;i<26;i++){const x=(rng()-.5)*230,y=(rng()-.5)*130,z=rng()*120,u=rng()*TAU,w=2.4,c=surface('plain',bright[i%6]);cloth(m,[[x-w*Math.cos(u),y-w*Math.sin(u),z],[x+w*Math.cos(u),y+w*Math.sin(u),z+1.4],[x+w*Math.cos(u),y+w*Math.sin(u),z+4],[x-w*Math.cos(u),y-w*Math.sin(u),z+3]],c,[Math.sin(u),-Math.cos(u),.3]);}};
const burst=color=>m=>{const c=surface('glow',color,{glow:2.6});for(let i=0;i<34;i++){const q=i*2.399,e=Math.acos(1-2*(i+.5)/34),d=[Math.sin(e)*Math.cos(q),Math.sin(e)*Math.sin(q),Math.cos(e)];m.bar(d.map(v=>v*34),d.map(v=>v*46),1,c,4);}};
const flame=n=>m=>{const a=surface('glow','#ff7a1f',{glow:1.6}),b=surface('glow','#ffd24a',{glow:2});for(const [i,[x,y,r,h]] of [[0,0,13,54],[-10,4,8,34],[10,-3,8,38],[3,8,6,26]].entries()){const s=1+.22*Math.sin(n*1.9+i*2.1),w=3*Math.sin(n*1.3+i);m.turned(x,y,0,[[r*.75,0],[r,h*.18],[r*.55,h*.55*s],[0,h*s]],i%2?b:a,{sides:9});void w;}m.turned(0,3,0,[[6,0],[7,8],[0,32]],b,{sides:9});};
// The figure for each deed: an action of web/motion.js, and what it holds.
const HAMMER={kind:'hammer',hand:1},MUG={kind:'mug',hand:1};
const poses={stand:{action:'stand'},talk:{action:'talk'},argue:{action:'debate'},cheer:{action:'cheer'},speak:{action:'present',point:1},walk:{action:'walk'},run:{action:'walk'},carry:{action:'walk',carry:'crate'},build:{action:'hammer',prop:HAMMER},dig:{action:'stoop'},eat:{action:'dine',prop:MUG},rest:{action:'lounge'},hide:{action:'huddle'},kneel:{action:'kneel'},reach:{action:'reach'},guard:{action:'watch',prop:{kind:'spear',hand:1}}};
const moods={cheer:92,argue:26,hide:24,kneel:34,run:26,eat:84,speak:70,guard:52};
const looks={village:{ids:[0,1,4,7,9,12,5,3]},child:{ids:[5,0,1,4]},guard:{ids:[7,3,10]},worker:{ids:[3,7,2]},farmer:{ids:[10,1,3]},trader:{ids:[8,9,2]},leader:{ids:[9,8]},stranger:{ids:[11,12,6]},raider:{ids:[4,7,11]},worn:{ids:[0,6,4,11]},doctor:{ids:[5,8,1]},elder:{ids:[10,12]},player:{ids:[2,6,0]}};
// The ground for a scene in each view, in floor units: where its middle is and how tall an
// adult is there. A world without the place that was asked for uses its square.
export const grounds={
  island:{tall:10.4,square:[88,111],shore:[-118,117],field:[290,120],hill:[198,-76]},
  city:{tall:9.8,square:[17,209],field:[24,214],shore:[17,209]},metro:{tall:9,square:[270,262],field:[262,270],shore:[276,256]},
  dystopia:{tall:11,square:[-2,337],hill:[196,414]},
  orbit:{tall:11,square:[77,287],field:[-154,320],hill:[-330,320]},alien:{tall:10.6,square:[0,166],shore:[-66,155],field:[88,276],hill:[-330,320]}
};
const plans=new Map();
// Everything about the scene of a frame that stays the same through the round.
export function planned(run,frame){
  const said=sceneAt(frame);if(!said)return null;
  const key=JSON.stringify([said.scene,said.text]);
  if(!plans.has(key)){if(plans.size>60)plans.delete(plans.keys().next().value);const found=cast(said.scene,said.text);plans.set(key,{found,set:layout(found,hashText(key)),seed:hashText(key),by:said.by});}
  return plans.get(key);
}
export function groundOf(view,place){const g=grounds[view];if(!g)return null;const at=g[place]||g.square;return {at,tall:g.tall,exact:!!g[place]};}
// Returns the drawing of a frame's scene in a world seen from outside, or null without one.
export function tableau(v,view){
  if(!grounds[view]||!(v.state.people>=.5))return null;
  const plan=planned(v.run,v.frame);if(!plan)return null;
  const {found,set,seed}=plan,{at:[A,Q],tall}=groundOf(view,found.place),{t,phase}=v,p=phase,metre=tall/1.75,k=metre/M;
  const suited=v.world==='orbit'||v.world==='alien';
  const draw=(b,city,show)=>{
    const actors=city.actors||city.troupe,floor=city.actors?city.floorAt||(()=>0):city.troupe?.floor||(()=>0);if(!actors||actors.wet?.(A,Q))return;
    const [ra,rb]=city.cam?.right||[1,0],[ta,tb]=city.cam?.toward||[0,1],turn=(x,y)=>[x*ra+y*ta,x*rb+y*tb],front=Math.atan2(rb,ra);
    const at=(x,y)=>{const [a,q]=turn(x,y);return [A+a*metre,Q+q*metre];};
    const thing=(name,make,x,y,{size=1,angle=0,lift=0,shade=0}={})=>{const [a,q]=at(x,y);actors.thing(name,make,a,q,{corners:true,angle:front+angle,turns:16,z:floor(a,q)+lift*metre,size:k*size,shade,r:4});};
    actors.focus?.({at:[A,Q,floor(A,Q)],tall,reach:set.reach,top:set.top});
    const fires=[],settle=v.still?1:smooth(p*7);
    for(const [i,o] of set.pieces.entries()){
      const parts=o.parts?shapes(o.parts).parts:recipe(o.name).parts,state=o.state==='broken'?'broken':'',key='it|'+o.name+(o.parts?'#'+hashText(o.parts.join(';')).toString(36):'')+(state&&'|b'),lift=o.state==='floating'?.7+.12*Math.sin(t*1.3+i):0;
      thing(key,drawParts(parts,{state,seed:hashText(o.name)}),o.x,o.y,{size:o.size*(.4+.6*settle),angle:o.angle,lift,shade:18});
      if(o.state==='burning')fires.push([o.x,o.y+.05,Math.min(3.2,Math.max(1.1,o.tall*.75)),Math.min(o.wide,1.6)]);
    }
    const {core,reach,top}=set,air=new Set(found.air);
    if(air.has('fire')&&!fires.length)fires.push([core.x+core.wide+1.1,core.y-.4,1.5,.5]);
    // Fire is drawn with real flames where the graphics card can, and with models elsewhere.
    for(const [i,[x,y,h,w]] of fires.entries())for(const e of w>.9?[-.55,.5]:[0]){
      const [a,q]=at(x+e*w,y),z=floor(a,q);if(actors.flame)actors.flame(a,q,z,h*metre*settle,.75);
      else thing('flame|'+(Math.floor(t*9+i*2+e*3)%6+6)%6,flame((Math.floor(t*9+i*2+e*3)%6+6)%6),x+e*w,y+.2,{size:h*.8*settle});
    }
    if(air.has('smoke')||fires.length&&!actors.flame)for(let i=0;i<6;i++){const f=(t*.16+i/6)%1,x=(fires[0]?.[0]??core.x)+Math.sin(i*2.3)*.25+f*.9,y=(fires[0]?.[1]??core.y)-.2;thing('puff|'+(i%2),puff(i%2?'#7f8288':'#9b9ea3'),x,y,{size:(.5+1.5*f)*Math.min(1,(1-f)*4),lift:(fires.length?1.2:top*.7)+f*3.4,angle:i});}
    if(air.has('dust')||air.has('splash')){const wet=air.has('splash');for(let i=0;i<8;i++){const f=(t*(wet?.5:.2)+i/8)%1,u=i/8*TAU;thing(wet?'spray':'dust',puff(wet?'#d6edf5':'#c3ad8a'),core.x+Math.cos(u)*(core.wide+.3+f*1.4),core.y+Math.sin(u)*.7,{size:(.25+.6*f)*Math.min(1,(1-f)*3),lift:wet?Math.sin(f*Math.PI)*1.2:.15+f*.6,angle:i});}}
    if(air.has('confetti'))for(let i=0;i<4;i++){const f=(t*.11+i/4)%1;thing('paper|'+i%2,paper(i%2+3),core.x+(i%2?.9:-.9)+.3*Math.sin(t*.7+i),core.y+.5,{lift:3.6*(1-f),angle:t*.12+i*1.6});}
    if(air.has('fireworks'))for(let i=0;i<3;i++){const f=(t*.33+i*.37)%1,n=Math.floor(t*.33+i*.37);if(f<.12)continue;const u=(f-.12)/.88;thing('burst|'+(n+i)%4,burst(bright[(n+i)%4]),core.x+(((n*7+i*5)%7)-3)*.9,core.y-3,{size:(.5+2.1*(1-(1-u)**3))*Math.min(1,(1-u)*3),lift:5+i*.8-u*.5});}
    if(air.has('sparks')||air.has('stars'))for(let i=0;i<4;i++){const f=(t*1.4+i*.31)%1;thing('spark',burst('#ffd76a'),core.x+Math.sin(i*2.1+Math.floor(t*1.4))*core.wide*.7,core.y+.35,{size:.12+.2*f,lift:Math.min(top,1.1)+.35*Math.sin(i*3)});}
    // People. Those on the move cross in front of the subject and start again on the other side.
    for(const [i,a] of set.actors.entries()){
      const pose=poses[a.doing]||poses.stand,look=looks[suited&&!['guard'].includes(a.who)?'village':folkLook(a.who)]||looks.village,id=look.ids[a.i%look.ids.length];let x=a.x,y=a.y,[fx,fy]=a.face,more={};
      if(a.path){const span=reach*2+2.4,way=a.path.way,d=(p*4.6*a.path.speed+a.path.offset)%span;x=way*(d-span/2);[fx,fy]=[way,0];more={phase:paces(d*metre,tall),pace:a.path.speed>1.4?1:.9};}
      const [px,py]=at(x,y),[da,dq]=turn(fx,fy),say=smooth(Math.sin(t*.8+i*2.1)*1.4+.1),debate=smooth(Math.sin(t*1.25+(a.i>>1))*2+.5);
      actors.person(px,py,id,{exact:id,tall,z:floor(px,py),heading:actors.facing(da,dq,px,py),action:pose.action,carry:pose.carry,prop:pose.prop||null,point:pose.point,active:a.doing==='argue'?(a.i%2?1-debate:debate):a.doing==='speak'?1:say,mood:moods[a.doing]??66,outfit:suited?'suit':folkLook(a.who),alpha:1,...more});
    }
  };
  draw.plan=plan;return draw;
}

const folkLook=who=>folk[who]?.look||'village';
