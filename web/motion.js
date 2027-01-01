import { clamp } from '../src/scenario.js';
import { cast } from './cast.js';

// Every pose is a pure function of the scene clock and a figure's index. Scrubbing
// and replays therefore show the same gesture at the same moment. Distances are in
// metres in the figure's own frame: x ahead, y to its left, z up.
const TAU=Math.PI*2;
const smooth=x=>{x=clamp(x,0,1);return x*x*(3-2*x);};
const hash=(a,b=0)=>{const x=Math.sin(a*127.1+b*311.7+17.3)*43758.5453;return x-Math.floor(x);};
// Smooth random wandering between -1 and 1.
export function drift(t,seed){
  const i=Math.floor(t),k=smooth(t-i);return (hash(i,seed)*(1-k)+hash(i+1,seed)*k)*2-1;
}
// Eased interpolation through [time, value] keys. Values are numbers or vectors.
export function track(t,keys){
  if(t<=keys[0][0])return keys[0][1];
  for(let i=1;i<keys.length;i++)if(t<keys[i][0]){
    const [a,p]=keys[i-1],[b,q]=keys[i];return blend(p,q,smooth((t-a)/(b-a)));
  }
  return keys.at(-1)[1];
}
export function blend(a,b,k){
  if(k<=0)return a;if(k>=1)return b;
  if(typeof a==='number')return a+(b-a)*k;
  if(Array.isArray(a))return a.map((v,i)=>blend(v,b[i],k));
  if(a&&typeof a==='object'&&b){const o={...a};for(const key in a)if(key in b)o[key]=blend(a[key],b[key],k);return o;}
  return k<.5?a:b;
}
const palm={in:k=>[0,-k,0],down:[0,0,-1],up:[0,0,1],back:[-1,0,0],front:[1,0,0]};
const grip=(at,aim,face,curl=.35,more={})=>({at,aim,hold:1,palm:face,out:.1,fore:-.8,curl,push:0,grab:0,spot:[0,0,0],...more});
// A hand that touches the face. The spot is in head space, with a nearby point to pass through.
const touch=(at,spot,aim,face,curl,more={})=>grip(at,aim,face,curl,{grab:1,spot,fore:.45,...more});
const chin=(q=0)=>touch([.2,-.05,1.02],[.098,-.03,-.205],[-.08,.24,.96],[-1,.05,-.1],.95+.1*q,{out:.12});
export function expression(t,id,mood,talk=0){
  const u=t+id*3.17,beat=Math.floor(u/3.4),at=hash(beat,id)*2.6,s=u-beat*3.4-at;
  const twice=hash(beat,id+9)>.8,shut=x=>x>0&&x<.17?Math.sin(x/.17*Math.PI):0;
  const lid=1-Math.max(shut(s),twice?shut(s-.27):0),low=clamp((45-mood)/45,0,1),high=clamp((mood-55)/40,0,1);
  const voice=talk*(.5+.5*Math.sin(u*2.3+id))**.3*Math.abs(Math.sin(u*11.3)*.6+Math.sin(u*7.1+1)*.5);
  return {lid:lid*(1-.38*low),look:[.55*drift(u*.8,id),.3*drift(u*.6,id+4)],smile:.24+.55*high-.75*low+.12*drift(u*.3,id+2),
    open:clamp(voice*.75,0,1),frown:low*.9,brow:.3*drift(u*.5,id+7)+talk*.35*Math.sin(u*1.7)};
}
// ---- On foot --------------------------------------------------------------
export function stand(t,id,mood=70){
  const u=t*(.8+.2*cast[id%cast.length].tempo)+id*5.3,low=clamp((50-mood)/50,0,1),air=Math.sin(u*1.55);
  // Weight settles over one leg, then the other. The feet stay planted.
  const w=Math.sin(u*.34+Math.sin(u*.21)*1.3),side=clamp(w*2.4,-1,1),turnout=.17;
  const hang=k=>grip([.05+.012*Math.sin(u*.9+k),k*(.212+.01*side*k),.862],[.2,-.03*k,-1],palm.in(k),.42,{out:.06});
  return {root:[0,-.034*side,.926-.006*Math.abs(side)],hips:[.05*side,.01,.062*side],spine:[-.04*side,.015+.17*low-.02*air*.35,-.085*side],
    neck:[.32*drift(u*.27,id+1),-.05+.28*low+.03*air*.4,.03*side+.06*drift(u*.31,id+3)],hands:[hang(1),hang(-1)],
    feet:[1,-1].map(k=>({at:[k*(id%2?.035:-.035),k*.105,.08],yaw:k*turnout,pitch:0,toe:0,out:.12})),slump:low};
}
// A walking gait keyed to distance. A planted foot keeps its place on the floor.
export const STRIDE=1.16,STANCE=.62;
export function footfall(p,stride=STRIDE){
  p-=Math.floor(p);
  const travel=stride*STANCE,ball=.105,heel=.05,h=.08;
  const lie=q=>travel*(.44-q/STANCE);
  // Toe down is positive. The foot rolls from its heel, over the sole, to the ball.
  const tilt=q=>q<.09?-.34*(1-smooth(q/.09)):q>.36?.86*smooth((q-.36)/(STANCE-.36))**1.35:0;
  const plant=(x,a)=>{
    const o=a>0?ball:-heel;
    return [x+o-o*Math.cos(a)+h*Math.sin(a),o*Math.sin(a)+h*Math.cos(a)];
  };
  if(p<STANCE){
    const a=tilt(p),[x,z]=plant(lie(p),a);return {x,z,pitch:a,toe:Math.max(0,Math.min(.62,a)),planted:true};
  }
  const q=(p-STANCE)/(1-STANCE),[x0,z0]=plant(lie(STANCE),tilt(STANCE)),[x1,z1]=plant(lie(0),tilt(0));
  const k=q*q*(3-2*q),slow=-travel/STANCE*(1-STANCE);
  const x=x0+(x1-x0)*k+slow*(q*(1-q)**2-q*q*(1-q));
  return {x,z:z0*(1-smooth(q*1.5))+z1*smooth((q-.3)/.7)+.105*Math.sin(Math.PI*smooth(q))*(1-.45*q)+h*.0,
    pitch:track(q,[[0,.86],[.22,1.02],[.62,.12],[.86,-.3],[1,-.34]]),toe:.62*(1-smooth(q*2.6)),planted:false};
}
export function walk(phase,id,{mood=70,pace=1,carry=null,stride=STRIDE}={}){
  const who=cast[id%cast.length],low=clamp((55-mood)/55,0,1),lively=(1.12-.42*low)*(1.12-.35*who.ease);
  const a=phase*TAU,c=Math.cos(a),s=Math.sin(a),sway=who.female?1.3:1;
  const foot=k=>{
    const f=footfall(phase+(k<0?0:.5),stride);
    return {at:[f.x,k*(who.female?.062:.082),f.z],yaw:k*.09,pitch:f.pitch,toe:f.toe,out:.04};
  };
  const swing=k=>{
    const q=c*k,ahead=Math.max(0,q),reach=.235*lively;
    return grip([.035+q*reach+.03*ahead,k*(.216-.05*ahead),.862+.085*ahead*lively-.012*Math.max(0,-q)],[.2+.55*ahead-.3*Math.max(0,-q),-.06*k,-1+.35*ahead],palm.in(k),.5,{out:.04,push:q*.5});
  };
  const pose={root:[0,-.021*Math.sin(a+.35),.926-.02*Math.cos(2*a-.5)],hips:[.105*c*sway,.045,.05*s*sway],
    spine:[-.2*c*lively,.045+.2*low+.016*Math.cos(2*a),-.062*s*sway],neck:[.095*c+.05*Math.sin(phase*.7+id),-.09+.3*low-.018*Math.cos(2*a),.014*s],
    hands:[swing(1),swing(-1)],feet:[foot(1),foot(-1)],slump:low*.8};
  if(carry)hold(pose,carry,Math.cos(2*a-.5));
  return pace>=1?pose:blend({...stand(phase,id,mood)},pose,smooth(pace));
}
// Hands take a carried object. The free arm keeps swinging.
function hold(pose,kind,bounce=0){
  const z=.008*bounce;
  if(kind==='crate'||kind==='basket')for(const [i,k] of [[0,1],[1,-1]])pose.hands[i]=grip([.30,k*.185,1.035+z],[.95,-.22*k,.1],[0,-k*.8,.55],.3,{out:.45});
  if(kind==='mug')pose.hands[1]=grip([.27,-.17,1.12+z],[.75,.55,.25],[-.2,1,0],.95,{out:.35});
  if(kind==='laptop')pose.hands[0]=grip([.13,.265,.985+z],[.6,-.05,-.75],[.1,-1,.1],.55,{out:-.1});
  if(kind==='phone'){pose.hands[1]=grip([.27,-.09,1.2+z],[.45,.25,.85],[-.75,.15,.5],.45,{out:.2});pose.neck=[pose.neck[0]*.4-.08,.3,0];}
  if(kind==='lamp')pose.hands[1]=grip([.3,-.2,1.02+z],[.85,.1,.35],[0,.95,.1],1.1,{out:.3});
  if(kind==='tool')pose.hands[1]=grip([.17,-.17,1.2+z],[.35,.45,.8],[.1,.9,-.35],1.05,{out:.2});
  return pose;
}
export function wave(pose,t,k){
  const swingArm=Math.sin(t*9)*.075,up=grip([.12,-.33+swingArm,1.52],[.05,swingArm*3,1],palm.front,.05,{out:.7});
  return blend(pose,{...pose,hands:[pose.hands[0],up],spine:[pose.spine[0],pose.spine[1]-.03,pose.spine[2]+.05]},k);
}
// Conversational gestures: a preparation, a stroke on the beat and a rest.
function speak(t,id,amount){
  const who=cast[id%cast.length],u=t*who.tempo*.62+id*1.7,beat=Math.floor(u),q=u-beat;
  const stroke=track(q,[[0,0],[.22,1],[.34,.62],[.5,1],[.6,.7],[.82,.18],[1,0]])*amount*(1.15-.4*who.ease);
  const kind=Math.floor(hash(beat,id+31)*4),turnTo=drift(t*.45,id+6);
  return {stroke,kind,turnTo,beat:Math.sin(t*5.2+id)*.5*amount};
}
export function talkStanding(t,id,{mood=70,active=1,point=0}={}){
  const pose=stand(t,id,mood),{stroke:s,kind,turnTo,beat}=speak(t,id,active);
  const rest=k=>grip([.24,k*.075,1.02],[.72,-.68*k,.1],[-.25,-k*.6,.5],.5,{out:.42});
  const open=k=>grip([.36+.03*beat,k*.24,1.13+.02*beat],[.85,k*.3,.25],[.12,-k*.35,.93],.18,{out:.4});
  const count=grip([.29,-.13,1.2+.018*beat],[.35,.35,.85],[-.55,.75,.2],.62,{out:.3});
  pose.hands=[blend(rest(1),kind===1||kind===3?open(1):rest(1),s),blend(rest(-1),kind===2?count:open(-1),kind?s:s*.45)];
  pose.neck=[.5*turnTo*active,.04-.05*s,.05*drift(t*.7,id)];pose.spine=[pose.spine[0]+.16*turnTo*active,pose.spine[1]-.02,pose.spine[2]];
  if(point>0){
    // The right arm finds the board while the eyes go there and back to the room.
    const eyes=smooth(Math.sin(t*1.3+id)*1.6+.4),arm=grip([.1,-.5,1.3+.05*Math.sin(t*1.9)],[.12,-1,.24],[.3,.1,-.9],.12,{out:.25});
    const next={...pose,hands:[pose.hands[0],arm],spine:[pose.spine[0]-.34,pose.spine[1],pose.spine[2]],neck:[-.75*eyes,-.04,0]};
    return blend(pose,next,smooth(point));
  }
  return pose;
}
// Joy looks different on everyone: arms in the air, applause or a raised fist.
export function celebrate(t,id,{mood=80}={}){
  const who=cast[id%cast.length],u=t*(.85+.2*who.tempo)+id*1.7,beat=Math.abs(Math.sin(u*4.2)),kind=id%3,swell=smooth(drift(u*.32,id)*1.2+1.3);
  const p=stand(t,id,mood),clap=.5+.5*Math.sin(u*11),up=(kind===1?.02:.075)*beat*swell;
  const hands=k=>grip([.31,k*(.025+.085*clap),1.24+.02*beat],[.82,-.3*k,.5],palm.in(k),.12,{out:.55});
  const high=k=>grip([.05+.03*Math.sin(u*2.1+k),k*(.27+.08*Math.sin(u*4.2+k*.6)),1.83+.04*beat],[-.05,.25*k*Math.sin(u*4.2),1],palm.front,.1,{out:.3,fore:-.2});
  const fist=grip([.12,-.23,1.62+.17*beat],[.1,.05,1],[.1,.95,0],1.35,{out:.5,fore:-.1}),hip=grip([.03,.235,1.0],[-.35,-.6,-.55],[-.2,-.95,.1],.5,{out:1.1});
  const act=kind===0?[high(1),high(-1)]:kind===1?[hands(1),hands(-1)]:[hip,fist];
  p.hands=p.hands.map((h,i)=>blend(hands(i?-1:1),act[i],swell));
  p.root=[p.root[0],p.root[1]+.02*Math.sin(u*2.1),p.root[2]-.03*(1-beat)+up];p.feet=p.feet.map((f,i)=>({...f,at:[f.at[0],f.at[1],f.at[2]+up],pitch:up>.03?.5*beat*swell:.12*beat*(i===Math.floor(u/1.5)%2?1:0),toe:up>.03?.4*beat*swell:.1*beat}));
  p.hips=[p.hips[0]+.1*Math.sin(u*2.1),p.hips[1],p.hips[2]+.05*Math.sin(u*4.2)];p.spine=[.07*Math.sin(u*2.1),-.04*swell,.05*Math.sin(u*4.2)];p.neck=[.12*drift(u*.5,id+1),-.1*swell,.06*Math.sin(u*4.2)];
  p.mood={smile:1,open:.55*swell*beat,brow:.6};p.k=1;p.talk=0;return p;
}
// Two sides of an argument. The one who speaks leans in and stresses each point. The other
// waits with folded arms or hands on hips.
export function argue(t,id,{mood=45,active=1}={}){
  const u=t*1.15+id*2.1,jab=Math.max(0,Math.sin(u*6.1))**2*active,p=stand(t,id,mood),wide=smooth(Math.sin(u*1.3)*1.6);
  const point=grip([.4+.09*jab,-.12,1.27+.03*jab],[1,.12,.12],[0,.85,-.5],.55,{out:.3}),open=k=>grip([.34,k*.3,1.12+.05*jab],[.75,.45*k,.35],[.15,-.3*k,.94],.15,{out:.5});
  const fold=[grip([.2,-.1,1.13],[.1,-1,.08],[-.95,0,.1],.4,{out:.55}),grip([.24,.09,1.09],[.05,1,.05],[-.95,0,.1],.4,{out:.6})],hips=[1,-1].map(k=>grip([.03,k*.235,1.0],[-.35,-.6*k,-.55],[-.2,-.95*k,.1],.5,{out:1.15}));
  const wait=id%2?hips:fold,speech=[blend(open(1),grip([.12,.2,.95],[.7,-.2,-.6],palm.in(1),.5),1-wide),blend(open(-1),point,1-wide*.8)];
  p.hands=[0,1].map(i=>blend(wait[i],speech[i],active));p.spine=[.05*Math.sin(u*2),.05+.12*active+.05*jab,.02];p.neck=[.05*drift(u,id),-.04+.07*jab-.04*(1-active),(1-active)*.1*Math.sin(u*.9)];
  p.talk=active;p.mood={smile:-.75,frown:.95,brow:-.35,lid:.9};p.k=1;return p;
}
// ---- Work and rest on foot ------------------------------------------------
// What people do in a scene. Each act repeats on its own beat, so a group never moves as one.
const lean=(p,k,down=0)=>{p.spine=[p.spine[0],p.spine[1]+k,p.spine[2]];p.neck=[p.neck[0]*.4,p.neck[1]-k*.35+down,p.neck[2]];return p;};
export const chores={
  // A card moves from one side of a board to the other.
  reach(t,id,mood){
    const p=stand(t,id,mood),u=(t*.31+id*.37)%1,x=track(u,[[0,.2],[.18,.2],[.5,-.3],[.66,-.3],[1,.2]]),near=track(u,[[0,0],[.1,1],[.6,1],[.74,0],[1,0]]);
    p.hands=[p.hands[0],blend(grip([.26,-.16,1.16],[.8,.2,.5],palm.down,.5,{out:.3}),grip([.44,x-.04,1.46+.05*Math.sin(u*TAU)],[.8,x*.5,.6],[.6,0,-.8],.3,{out:.35}),near)];
    p.spine=[x*.4*near,.03+.05*near,0];p.neck=[x*.5*near,-.12*near,0];return p;
  },
  // A long swing up, a short one down.
  hammer(t,id,mood){
    const p=stand(t,id,mood),u=(t*.95+id*.31)%1,k=track(u,[[0,0],[.52,1],[.7,0],[1,0]]),jolt=track(u,[[0,0],[.69,0],[.72,1],[.86,0]]);
    p.hands=[grip([.42,.1,.86],[.9,-.3,-.2],palm.down,.8,{out:.35}),blend(grip([.44,-.08,.92],[.86,.1,-.3],palm.in(-1),1.2,{out:.4}),grip([.1,-.26,1.56],[-.2,.1,1],palm.in(-1),1.2,{out:.75}),k)];
    lean(p,.42-.2*k+.03*jolt,.16);p.root=[p.root[0]-.05,p.root[1],p.root[2]-.05];p.feet=[{...p.feet[0],at:[.17,.12,.08]},{...p.feet[1],at:[-.2,-.14,.08],yaw:-.3}];return p;
  },
  // Bent low over a bed, with both hands in the soil.
  stoop(t,id,mood){
    const p=stand(t,id,mood),u=(t*.24+id*.41)%1,up=track(u,[[0,0],[.6,0],[.72,1],[.86,1],[1,0]]),work=(1-up)*Math.sin(t*3.1+id);
    const low={...p,root:[-.2,0,.62],hips:[0,.42,0],spine:[0,.86,.03*work],neck:[0,-.2,0],feet:[{at:[.12,.13,.08],yaw:.12,pitch:0,toe:0,out:.5},{at:[-.3,-.13,.1],yaw:-.12,pitch:.62,toe:.62,out:.5}],
      hands:[grip([.5+.04*work,.12,.2],[.4,-.1,-.9],palm.in(1),.7,{out:.3}),grip([.52-.05*work,-.11,.16+.03*work],[.4,.1,-.9],palm.in(-1),.8,{out:.3})]};
    p.hands=[grip([.3,.14,1.0],[.85,-.4,.1],[0,-.8,.6],.5,{out:.4}),grip([.3,-.14,1.02],[.85,.4,.1],[0,.8,.6],.5,{out:.4})];lean(p,.14,.2);return blend(low,p,up);
  },
  // Food from a bowl, or a sip from a cup, between two words with the neighbor.
  dine(t,id,mood){
    const p=stand(t,id,mood),u=(t*.19+id*.43)%1,k=track(u,[[0,0],[.12,1],[.26,1],[.38,0],[1,0]]);
    p.hands=[grip([.27,.1,1.06],[.6,-.7,.1],[0,-.2,1],.55,{out:.4}),blend(grip([.28,-.12,1.12],[.75,.55,.25],[-.2,1,0],.95,{out:.35}),touch([.26,-.05,1.4],[.15,-.05,-.13],[.35,.75,.45],[-.6,.75,0],.95,{out:.45,fore:.3}),k)];
    p.neck=[.35*drift(t*.4,id)*(1-k),.04-.14*k,.05*drift(t*.5,id+2)];p.tilt=k;p.talk=.5*(1-k)*smooth(drift(t*.3,id+5)*2);p.mood={smile:.6};p.k=.7;return p;
  },
  // Cross-legged on the floor, or with the knees up and a look at the sky.
  lounge(t,id,mood){
    const p=stand(t,id,mood),air=Math.sin(t*1.2+id),knees=id%3===1,ease=drift(t*.24,id);
    p.root=[0,0,.13];p.hips=[0,-.12,0];p.spine=[.06*ease,knees?-.02:.16+.02*air,.03*ease];p.neck=[.3*drift(t*.3,id+1),knees?-.18:.02,.08*ease];
    p.feet=knees?[1,-1].map(k=>({at:[.46,k*.13,.08],yaw:k*.12,pitch:0,toe:0,out:.15})):[1,-1].map(k=>({at:[.25+.05*k,-k*.13,.07],yaw:k*1.15,pitch:.5,toe:0,out:3}));
    p.hands=knees?[grip([-.24,.24,.06],[-.7,.4,-.4],palm.down,.1,{out:.8,fore:-1}),grip([-.24,-.24,.06],[-.7,-.4,-.4],palm.down,.1,{out:.8,fore:-1})]:[grip([.24,.2,.3],[.8,-.1,-.4],palm.down,.4,{out:.5}),grip([.25,-.1,.42+.02*air],[.7,.6,.2],[-.2,1,0],.95,{out:.5})];
    p.slump=.2;p.mood={smile:.5,lid:.8};p.k=.8;return p;
  },
  // Close together, small and with folded arms.
  huddle(t,id,mood){
    const p=stand(t,id,mood),chill=.006*Math.sin(t*17+id);
    p.hands=[grip([.2,-.1+chill,1.02],[.1,-1,.08],[-.95,0,.1],.5,{out:.4}),grip([.24,.09+chill,.98],[.05,1,.05],[-.95,0,.1],.5,{out:.45})];
    p.root=[p.root[0]-.06,p.root[1],.8];p.hips=[p.hips[0],.12,0];lean(p,.3,.12);p.feet=[{...p.feet[0],at:[.1,.1,.08]},{...p.feet[1],at:[-.06,-.1,.08]}];p.slump=.8;return p;
  },
  // On both knees, with the head low and the hands together.
  kneel(t,id,mood){
    const p=stand(t,id,mood),air=.012*Math.sin(t*1.1+id),bow=.16+.1*smooth(drift(t*.22,id)*1.5+.4);
    p.root=[-.12,0,.5];p.hips=[0,.06,0];p.spine=[0,.12+bow+air,0];p.neck=[0,.3+air,0];p.feet=[1,-1].map(k=>({at:[-.5,k*.12,.07],yaw:0,pitch:.9,toe:.9,out:.2}));
    p.hands=[1,-1].map(k=>grip([.24,k*.035,.98],[.35,0,.94],palm.in(k),.12,{out:.45}));p.slump=.4;p.mood={smile:0,lid:.45};p.k=.4;return p;
  },
  // Upright, with a spear in one hand and eyes on whoever comes.
  watch(t,id,mood){
    const p=stand(t,id,mood);p.hands=[p.hands[0],grip([.2,-.34,1.12],[.75,-.1,.35],palm.in(-1),.95,{out:.5})];p.neck=[.45*drift(t*.35,id+1),-.02,0];p.spine=[p.spine[0],-.02,0];p.k=.6;p.mood={smile:0,frown:.35};return p;
  },
  // Looks over a shoulder at a screen and points something out.
  guide(t,id,mood){
    const p=stand(t,id,mood),show=smooth(drift(t*.5,id+3)*2+.6);
    p.hands=[grip([.16,.2,.94],[.5,-.2,-.8],palm.in(1),.5,{out:.6}),blend(grip([.26,-.16,1.04],[.8,.3,.2],[0,.7,.7],.4,{out:.4}),grip([.52,-.06+.03*Math.sin(t*1.7),1.16],[1,.05,-.05],[0,.6,-.8],.3,{out:.3}),show)];
    lean(p,.3,.04);p.talk=.7*show;p.k=.6;p.mood={smile:.4};return p;
  }
};
// ---- Seated ---------------------------------------------------------------
export function sit(t,id,mood=70){
  const who=cast[id%cast.length],low=clamp((62-mood)/62,0,1),u=t*who.tempo+id*3.1,air=Math.sin(u*1.6);
  const cross=hash(id,77)>.55;
  return {seated:true,root:[-.075,0,.575],hips:[0,-.1+.1*low,0],spine:[0,.17+.24*low+.07*who.ease*0+.012*air,.02*drift(u*.23,id)],
    neck:[0,.05+.22*low-.01*air,0],swivel:.1,recline:.02,slump:low,
    hands:[1,-1].map(k=>grip([.24,k*.13,.70],[.9,-.35*k,-.2],palm.down,.35)),
    // Some people tuck a foot back or stretch one leg under the desk.
    feet:cross?[{at:[.24,.09,.105],yaw:.15,pitch:.42,toe:.42,out:.3},{at:[.45,-.12,.08],yaw:-.12,pitch:0,toe:0,out:.1}]:
      [{at:[.41,.13,.08],yaw:.14,pitch:0,toe:0,out:.1},{at:[.36,-.13,.08],yaw:-.14,pitch:0,toe:0,out:.1}]};
}
const DESK=.82;
function type(t,id,mood,hurry=1){
  const pose=sit(t,id,mood),who=cast[id%cast.length],u=t*who.tempo*hurry+id*7.7;
  // Keys arrive in bursts, with a pause to read what was written.
  const burst=smooth(drift(u*.43,id+11)*1.9+.95),glance=smooth(drift(u*.37,id+5)*2.2-.35);
  pose.hands=[1,-1].map(k=>({...grip([.365+.012*drift(u*2.6,id+k),k*(.098+.012*drift(u*3.1,id+3*k)),DESK+.005*burst*Math.abs(Math.sin(u*9+k))],[.94,-.2*k,-.12],palm.down,.42,{out:.22}),
    taps:[0,1,2,3].map(j=>.36*burst*Math.max(0,Math.sin(u*(12.4+j*1.3)+j*2.1+k*1.4))**3)}));
  pose.neck=[pose.neck[0]+.07*drift(u*.4,id+2),pose.neck[1]+.05+.2*glance,.035*drift(u*.3,id+8)];
  return pose;
}
function mouse(t,id,mood){
  const pose=type(t,id,mood),u=t+id;
  pose.hands=[{...grip([.315,.13,DESK-.004],[.8,-.6,-.05],palm.down,.4,{out:.3})},grip([.33+.028*drift(u*1.7,id),-.34+.035*drift(u*1.9,id+1),DESK+.004],[.97,.12,-.1],palm.down,.34,{out:.35})];
  pose.neck=[.1*drift(u*.5,id)-.02,.03+.1*pose.slump,.05*drift(u*.4,id+6)];pose.spine=[-.05,pose.spine[1]+.05,-.04];
  return pose;
}
const aside=(p,a)=>{const c=Math.cos(a),s=Math.sin(a);return [p[0]*c-p[1]*s,p[0]*s+p[1]*c,p[2]];};
// Swivel a pose with the chair, including the hands and feet.
function swing(pose,a){
  pose.swivel=a;pose.hips=[a,pose.hips[1],pose.hips[2]];pose.root=[...aside(pose.root,a)];
  pose.hands=pose.hands.map(h=>({...h,at:aside(h.at,a),aim:aside(h.aim,a),palm:aside(h.palm,a)}));
  pose.feet=pose.feet.map(f=>({...f,at:aside(f.at,a*.92),yaw:f.yaw+a*.92}));
  return pose;
}
export const actions={
  type:{make:(s,t,id,m)=>type(t,id,m)},
  rush:{make:(s,t,id,m)=>{const p=type(t,id,m,1.45);p.spine=[p.spine[0],p.spine[1]+.13,p.spine[2]];p.neck=[p.neck[0],p.neck[1]-.1,p.neck[2]];return p;}},
  mouse:{make:(s,t,id,m)=>mouse(t,id,m)},
  read:{make:(s,t,id,m)=>{
    const p=mouse(t,id,m);p.spine=[.06,p.spine[1]+.22,.05];p.neck=[0,-.14,.07];p.hands[0]=touch([.31,.03,1.0],[.1,.035,-.2],[-.08,-.24,.96],[-1,-.05,-.1],.95,{out:.4});p.face={brow:-.3,frown:.25};return p;
  }},
  groove:{make:(s,t,id,m)=>{
    const p=type(t,id,m),b=t*TAU*1.55+id,k=Math.sin(b);
    p.neck=[.1*Math.sin(b*.25),.06+.13*Math.max(0,k)*1.3,.1*Math.sin(b*.5)];p.spine=[.05*Math.sin(b*.5),p.spine[1]-.05+.02*k,.045*Math.sin(b*.5)];
    p.feet=p.feet.map((f,i)=>i?{...f,pitch:-.26*Math.max(0,k),at:[f.at[0],f.at[1],.08+.012*Math.max(0,k)]}:f);p.face={smile:.6,lid:.72};return p;
  }},
  sip:{wide:true,cup:s=>s>.95&&s<5.55,make:(s,t,id,m)=>{
    const cup=grip([.313,-.505,DESK-.015],[.85,-.53,0],[.47,.88,0],.95,{out:.4}),turnTo=.95;
    const chestAt=grip(aside([.27,-.07,1.0],turnTo),aside([.62,.74,.1],turnTo),aside([-.6,.7,0],turnTo),.95,{out:.35});
    const lip=touch(aside([.27,-.07,1.0],turnTo),[.136,-.084,-.122],aside([.6,.65,.35],turnTo),aside([-.7,.7,0],turnTo),.95,{out:.42,fore:.35});
    const p=type(t,id,m),a=track(s,[[.9,.1],[2,turnTo],[4.7,turnTo],[5.6,.1]]),free=p.hands[0],sipping=track(s,[[2,0],[2.6,1],[3.3,1],[3.8,0],[4.1,0],[4.4,.8],[4.7,0]]);
    p.neck=[.16,.05-.2*sipping,0];p.spine=[track(s,[[0,0],[.8,-.22],[1.5,0]]),track(s,[[0,p.spine[1]],[.8,.38],[1.8,.08],[4.6,.08],[5.4,.36],[6.2,p.spine[1]]]),track(s,[[0,0],[.8,-.1],[1.6,0]])];
    p.hands=[free,p.hands[1]];const q=swing({...p,hands:[grip([.17,.15,.665],[.85,-.3,-.35],palm.down,.35),p.hands[1]]},a);
    q.hands=[blend(free,q.hands[0],smooth((a-.1)/.85)),track(s,[[0,p.hands[1]],[.9,cup],[1.9,chestAt],[2.6,lip],[3.3,lip],[3.9,chestAt],[4.4,lip],[4.8,chestAt],[5.55,cup],[6.4,p.hands[1]]])];
    q.recline=.1*smooth((a-.1)/.85);q.face={lid:1-.75*sipping,smile:.35,look:[0,-.2]};
    q.tilt=sipping;return q;
  }},
  think:{make:(s,t,id,m)=>{
    const p=sit(t,id,m),q=Math.sin(t*1.7+id);
    p.spine=[.05,.2+.1*p.slump,.06];p.neck=[.24+.1*drift(t*.5,id),-.12+.16*p.slump,.12];
    p.hands=[grip([.27,-.02,DESK+.01],[.2,-1,0],palm.down,.35,{out:.6}),chin(q)];
    p.swivel=.16;p.face={look:[.6,.85],brow:.5,smile:-.05};return p;
  }},
  stretch:{make:(s,t,id,m)=>{
    const p=sit(t,id,m),k=Math.sin(clamp((s-.6)/4.4,0,1)*Math.PI),e=.03*Math.sin(t*2.3);
    p.spine=[.1*Math.sin(t*.9),.0-.26*k,.14*Math.sin(t*1.1)*k];p.neck=[0,-.34*k,.1*Math.sin(t*1.1)*k];
    p.hands=[1,-1].map(j=>grip([.02-.1*k,j*(.17-.06*k)+e,1.18+.36*k],[-.15,-.45*j,1],[.9,0,.3],.35,{out:.9}));
    p.recline=.24*k;p.face={lid:1-.95*k,open:m<55?.9*k:.12*k,brow:.7*k,smile:m<55?-.1:.5};
    p.feet=p.feet.map((f,i)=>({at:[.4+.1*k,(i?-1:1)*.13,.08],yaw:f.yaw,pitch:0,toe:0,out:.1}));return p;
  }},
  recline:{make:(s,t,id,m)=>{
    const p=sit(t,id,m);p.spine=[0,-.12,0];p.neck=[.25*drift(t*.35,id),.02,0];
    p.hands=[1,-1].map(j=>touch([-.1,j*.2,1.2],[-.112,j*.115,-.03],[-.22,-.96*j,.16],[.96,-.22*j,0],.3,{out:2.4}));
    p.recline=.27+.02*Math.sin(t*1.3);p.feet=p.feet.map((f,i)=>({at:[.52-.1*i,(i?-1:1)*.1,.09],yaw:f.yaw,pitch:-.12,toe:0,out:.1}));
    p.face={smile:.5,look:[.4,.5]};return swing(p,.42);
  }},
  phone:{wide:true,make:(s,t,id,m)=>{
    const p=sit(t,id,m),{stroke:k,kind}=speak(t,id,1);
    p.spine=[0,.02,-.05];p.neck=[.1*drift(t*.6,id),.03,-.12];
    p.hands=[blend(grip([.24,.12,.68],[.85,-.35,-.2],palm.down,.35),kind%2?grip([.38,.22,1.02],[.86,.2,.3],[.1,-.3,.95],.15,{out:.4}):grip([.33,.16,1.0],[.7,-.3,.5],[-.2,-.9,.3],.4,{out:.35}),k),
      touch([.1,-.19,1.08],[.032,-.112,-.112],[-.27,.1,.95],[.1,.98,0],.42,{out:.5,fore:.5})];
    p.recline=.12;p.talk=.85;return swing(p,.95);
  }},
  chat:{wide:true,make:(s,t,id,m)=>{
    const p=sit(t,id,m),{stroke:k,kind,beat}=speak(t,id,1),rest=j=>grip([.22,j*.12,.69],[.88,-.35*j,-.2],palm.down,.35);
    const open=j=>grip([.36,j*(.2+.02*beat),.98+.03*beat],[.86,.25*j,.35],[.1,-.35*j,.92],.16,{out:.4});
    p.spine=[.1*drift(t*.5,id),.08,.04*beat];p.neck=[.14*drift(t*.7,id+1),.02+.07*Math.max(0,Math.sin(t*4.1)),.09*drift(t*.8,id+2)];
    p.hands=[blend(rest(1),open(1),.12+.88*k*(kind===1||kind===2)),blend(rest(-1),open(-1),.12+.88*k*(kind!==1))];
    p.talk=.8;p.face={smile:.55};return swing(p,1.18);
  }},
  cheer:{make:(s,t,id,m)=>{
    const p=sit(t,id,m),k=track(s,[[0,0],[.5,.25],[.75,1],[1.05,.45],[1.3,1],[1.6,.5],[1.85,1],[3.2,.8],[4,0]]);
    p.spine=[.05,.02-.1*k,0];p.neck=[.1,-.14*k,.06];p.hands=[1,-1].map(j=>grip([.2-.1*k,j*(.24+.12*k),1.0+.4*k],[-.05,.05*j,1],[-.5,-.8*j,0],1.3,{out:.7,fore:-.1}));
    p.face={smile:1,open:.75*k,brow:.8*k};return swing(p,.5);
  }},
  rub:{make:(s,t,id,m)=>{
    const p=sit(t,id,m),q=.012*Math.sin(t*4.4);
    p.spine=[0,.34,0];p.neck=[0,.34,.04];p.hands=[grip([.33,.03,DESK+.01],[.35,-.9,0],palm.down,.35,{out:.6}),touch([.3,-.06,1.0],[.142,-.04+q,-.105],[-.2,.24,.95],[-1,.05,-.2],.42,{out:.3})];
    p.face={lid:.05,frown:.8,smile:-.4};return p;
  }},
  slump:{make:(s,t,id,m)=>{
    const p=sit(t,id,m),q=.012*Math.sin(t*1.5);
    p.spine=[0,.52,0];p.neck=[0,.42+q,0];p.hands=[1,-1].map(j=>touch([.38,j*.09,.98],[.128,j*.088,.0],[-.5,-.12*j,.86],[-.8,-.35*j,-.45],.45,{out:.2,fore:.9}));
    p.face={lid:.12,frown:1,smile:-.7};return p;
  }}
};
// What a person at a desk is doing. The clock is divided into moments, and each
// moment eases out of the working pose and back into it.
export function deskMoment(id,t,mood=70,stressed=false){
  const n=((id%cast.length)+cast.length)%cast.length,who=cast[n],length=7.2/(.75+.25*who.tempo),u=(t+hash(id,3)*31)/length+1000;
  const slot=Math.floor(u),s=(u-slot)*length,low=clamp((52-mood)/52,0,1),high=clamp((mood-58)/30,0,1);
  const list=[['type',5+(stressed?0:1)],['mouse',2.4],['read',1.3+low]];
  if(stressed)list.push(['rush',8]);
  if(low>.02)list.push(['rub',7*low],['slump',mood<26?8*(1-mood/26):0]);
  const free=(stressed?.3:1)*(1-.8*low);
  for(const [name,weight] of Object.entries(who.habits)){
    if(name==='cheer'&&high<=0)continue;
    list.push([name,weight*free*(name==='cheer'?high:name==='chat'?.5+.6*high:1)]);
  }
  let pick=hash(slot,id*7+1)*list.reduce((a,b)=>a+b[1],0),name='type';
  for(const [key,weight] of list){if((pick-=weight)<0){name=key;break;}}
  return {name,s,length,k:smooth(Math.min(s,length-s)/.8),cup:!!actions[name].cup?.(s)};
}
export function deskPose(id,t,mood=70,stressed=false,moment=deskMoment(id,t,mood,stressed)){
  const base=type(t,id,mood),act=actions[moment.name];
  if(moment.name==='type')return base;
  const next=act.make(moment.s,t,id,mood),k=moment.k,pose=blend(base,next,k);
  pose.mood=next.face;pose.talk=(next.talk||0)*k;pose.k=k;pose.tilt=next.tilt||0;
  return pose;
}
export function meetingPose(t,id,{mood=70,active=0,look=0}={}){
  const p=sit(t,id,mood),{stroke:s,kind,beat}=speak(t,id,active),z=.775;
  const rest=k=>grip([.29,k*.09,z],[.6,-.8*k,0],palm.down,.4,{out:.45});
  const open=k=>grip([.38,k*.2,.97+.03*beat],[.86,.2*k,.32],[.1,-.35*k,.92],.16,{out:.4});
  p.hands=[blend(rest(1),open(1),kind===1||kind===3?s:0),blend(rest(-1),open(-1),kind!==1?s:0)];
  // Listeners nod along, and now and then rest their chin on a hand.
  const nod=active?0:.09*Math.max(0,Math.sin(t*3.6+id))*smooth(drift(t*.5,id+3)*2),muse=active?0:smooth(drift(t*.16,id+21)*3-.6);
  p.spine=[look*.35,.1+.16*p.slump+.06*active,.03*beat];p.neck=[look*.55+.1*drift(t*.4,id),.02+nod+.16*p.slump,.05*drift(t*.5,id+9)];
  if(muse>0)p.hands[1]=blend(p.hands[1],chin(),muse);
  p.talk=active*.8;p.mood={smile:.2+.3*active};p.k=.6;p.swivel=0;return p;
}
// Turns pass between the presenter (0) and the people at the table. Attention
// moves to the next voice as the last one finishes.
export function floorTime(t,count){
  const length=5.6,u=t/length+400,slot=Math.floor(u),s=(u-slot)*length,at=i=>hash(i,53)<.5||count<2?0:1+Math.floor(hash(i,54)*(count-1));
  const now=at(slot),before=at(slot-1),k=smooth(s/.7);
  return {voice:i=>(i===now?k:0)+(i===before?1-k:0),view:list=>list[before]*(1-k)+list[now]*k,point:now===0&&hash(slot,55)<.62?smooth((s-.6)/.7)*smooth((length-.4-s)/.7):0};
}
