// The deer of the valley, for a herd (herd.js). The canvas player draws them small, from a few
// round shapes; here each has one smooth skin (beast.js) on the same legs and the same stride,
// so both views show the same animal in the same place and step.
import { Skin,blend,clampUnit,knee,smooth,tone } from './beast.js';

export const STEPS=32;
// Poses of a deer that stands: its head goes down to graze in DIPS steps, or turns to look.
const DIPS=10,LOOKS=6;
const C=Object.fromEntries(Object.entries({back:'#6d4426',coat:'#99633a',flank:'#a8744a',pale:'#dcc6a4',white:'#efe6d6',leg:'#7d5233',dark:'#2c201b',bone:'#b59a78',tip:'#e6dac2',eye:'#120c0a'}).map(([k,c])=>[k,tone(c)]));

// A deer with a leg at `p` of its stride, or standing when `p` is null, with its head down by
// `dip` and turned by `look`, both from 0 to 1.
export function body({p=null,dip=0,look=0,antlers=false}){
  const m=new Skin(),beat=p===null?0:Math.sin(p*Math.PI*4),bob=beat*.2,nod=p===null?0:Math.sin(p*Math.PI*4+.9)*.28,sway=p===null?0:Math.sin(p*Math.PI*2)*.12,turn=look*.95;
  // From the rump to the nose, with the head up and with it down in the grass.
  const up=[[9.2,15.9],[9.75,16.75],[10.9,16.5],[12.1,15.75],[13.25,15.1],[13.6,14.9]],down=[[9.6,5.2],[10.35,4.45],[11.2,3.55],[11.85,2.25],[12.35,1.05],[12.45,.7]];
  const neckUp=[[6.1,11.9],[7.75,13.9]],neckDown=[[6.5,10.5],[8.35,7.9]],round=(x,z,k)=>{const r=x-5.2,a=turn*k;return [5.2+r*Math.cos(a),r*Math.sin(a),z];};
  const between=(a,b)=>{const k=dip,mid=Math.sin(k*Math.PI)*1.3;return [a[0]+(b[0]-a[0])*k+mid,a[1]+(b[1]-a[1])*k];},shape=[[1.35,1.55,2],[.86,1.05,1.3],[.68,.84,.92],[.84,.74,.94],[.9,.72,.92],[.56,.5,.55],[.42,.38,.38],[.08,.06,.08]];
  const front=[...neckUp.map((a,i)=>between(a,neckDown[i])),...up.map((a,i)=>between(a,down[i]))].map(([x,z],i)=>[...round(x,z+bob*.6+nod*(i+1)/8*(1-dip),clampUnit((i+1)/5)),...shape[i]]);
  const trunk=[[-7.1,0,11.5,.2,.2,.2],[-6.6,0,11.4,1.35,1.15,1.7],[-5.2,sway,11.2,2.05,1.75,2.6],[-3.3,sway*.6,10.95,2.02,1.75,2.3],[-1,0,10.75,2.02,1.8,2.25],[1.5,0,10.7,2.08,1.95,2.65],[3.9,0,10.95,1.85,2.2,2.75]].map(([x,y,z,...r])=>[x,y,z+bob,...r]);
  m.tube([...trunk,...front],44,14,(u,high,side)=>{
    const k=u*14,belly=smooth(-.35,-.8,high)*smooth(1.2,2.6,k)*smooth(6.2,4.9,k),throat=smooth(-.3,-.85,high)*smooth(6.6,7.4,k)*smooth(11.6,10.8,k),rump=smooth(1.9,.7,k)*smooth(.62,.2,high),spine=smooth(.72,.98,high)*smooth(.8,1.6,k)*smooth(11,9,k);
    let c=blend(C.coat,C.flank,smooth(.3,-.3,high));c=blend(c,C.back,spine*.75);c=blend(c,C.pale,Math.max(belly,throat*.85));c=blend(c,C.white,rump);
    // The bridge of the nose is dark, with a pale ring behind a wet black tip.
    c=blend(c,C.back,smooth(9.6,11.4,k)*smooth(.1,.8,high)*.6);c=blend(c,C.pale,smooth(11.5,12,k)*.8);const nose=smooth(12.35,12.6,k);return [blend(c,C.dark,nose),nose*.95];
  });
  // What sits on the head stands by where the head points.
  const [poll,brow,cheek]=[front[3],front[4],front[5]],f=blend([0,0,0],[cheek[0]-poll[0],cheek[1]-poll[1],cheek[2]-poll[2]],1/(Math.hypot(cheek[0]-poll[0],cheek[1]-poll[1],cheek[2]-poll[2])||1)),l=(()=>{const h=Math.hypot(f[0],f[1])||1;return [-f[1]/h,f[0]/h,0];})(),t=[f[1]*l[2]-f[2]*l[1],f[2]*l[0]-f[0]*l[2],f[0]*l[1]-f[1]*l[0]];
  const on=(x,y,z,...r)=>[0,1,2].map(i=>poll[i]+f[i]*x+l[i]*y+t[i]*z).concat(r),flick=p===null?0:Math.sin(p*Math.PI*2)*.12;
  for(const s of [-1,1]){
    m.tube([on(-.1,s*.5,.45,.1,.1,.1),on(-.35,s*1.1,.95,.34,.16,.16),on(-.75,s*(1.95+flick),1.55,.46,.13,.13),on(-1.15,s*(2.75+flick),2,.06,.04,.04)],6,6,(u,high)=>[high<0?blend(C.pale,C.coat,.35):blend(C.coat,C.dark,smooth(.8,1,u)*.8)],f);
    m.tube([on(1.05,s*.68,.28,.03,.03,.03),on(1.22,s*.78,.28,.2,.2,.2),on(1.4,s*.79,.27,.22,.2,.2),on(1.6,s*.72,.25,.03,.03,.03)],5,6,()=>[C.eye,1]);
    if(antlers){
      const horn=(list,rows)=>m.tube(list,rows,5,u=>[blend(C.bone,C.tip,smooth(.6,1,u)),.25]);
      horn([on(.1,s*.42,.5,.3,.3,.3),on(-.7,s*1.25,2.3,.24,.24,.24),on(-1.5,s*2.5,4.4,.2,.2,.2),on(-.9,s*3.1,6.7,.15,.15,.15),on(.5,s*2.7,8.3,.03,.03,.03)],11);
      horn([on(.05,s*.6,.9,.18,.18,.18),on(.9,s*.9,1.7,.14,.14,.14),on(1.7,s*.95,2.9,.03,.03,.03)],5);
      horn([on(-1.25,s*2.05,3.6,.17,.17,.17),on(-.1,s*2.25,4.5,.13,.13,.13),on(.75,s*2.1,5.8,.03,.03,.03)],5);
      horn([on(-1.35,s*2.95,5.6,.15,.15,.15),on(-2.2,s*3.4,6.9,.11,.11,.11),on(-2.3,s*3.5,8.1,.03,.03,.03)],5);
    }
  }
  const tail=p===null?0:sway*3;m.tube([[-6.5,0,12.4+bob,.3,.25,.3],[-7.25,tail*.3,12+bob,.5,.3,.34],[-7.75,tail*.7,10.9+bob,.44,.26,.3],[-7.85,tail,9.9+bob,.06,.05,.05]],6,6,(u,high)=>[high>0?blend(C.coat,C.back,.5):C.white]);
  for(const [x,s,o,hind] of [[-4.6,1.2,0,true],[4.1,1.1,.25,false],[-4.6,-1.2,.5,true],[4.1,-1.1,.75,false]]){
    // Where the hoof is in its beat: on the ground moving back, or lifted moving forward.
    let fx=0,lift=0;if(p!==null){const u=((p+o)%1+1)%1;if(u<.62)fx=1.9-3.8*u/.62;else{const w=(u-.62)/.38;fx=-1.9+3.8*(w*w*(3-2*w));lift=Math.sin(w*Math.PI)*(hind?1.5:1.9);}}
    // The ankle hangs over the hoof, and folds back as the leg swings forward.
    const fold=clampUnit(lift/1.9),ball=[x+fx,s*.92,lift],ankle=[ball[0]-.42-fold*.75,s*.94,lift+1.35-fold*.3],hip=[x+(hind?-.25:.15),s,hind?9.9:9.5],j=knee(hip,ankle,hind?5:4.75,hind?4.75:4.15,hind?-1:1);
    const leg=(u,high,side)=>{const inner=smooth(.1,.9,-side*s),low=smooth(.3,.62,u),hoof=smooth(.76,.8,u);let c=blend(C.coat,C.leg,low);c=blend(c,C.pale,inner*.55*(1-low*.5));return [blend(c,C.dark,hoof),hoof*.5];};
    const at=(a,b,k)=>blend(a,b,k).slice(0,3);
    if(hind)m.tube([[hip[0]+.1,s*.55,hip[2]+1.3,.5,.8,.9],[hip[0]+.3,s*1.02,hip[2]-1.3,.92,1.42,1.5],[...at(hip,j,.5).map((q,i)=>q+[.35,0,0][i]),.78,1.12,1.08],[...at(hip,j,.83),.5,.66,.72],[...j,.38,.5,.62],[...at(j,ankle,.3),.29,.34,.36],[...at(j,ankle,.75),.26,.29,.29],[...ankle,.34,.4,.4],[...at(ankle,ball,.55),.3,.33,.33],[ball[0]+.1,ball[1],ball[2]+.42,.38,.46,.42],[ball[0]+.2,ball[1],ball[2]+.03,.42,.58,.46],[ball[0]+.2,ball[1],ball[2],.02,.02,.02]],26,8,leg);
    else m.tube([[hip[0]-.1,s*.55,hip[2]+1.5,.45,.8,.8],[hip[0]+.05,s*1,hip[2]-1,.82,1.28,1.25],[...at(hip,j,.55),.6,.86,.84],[...at(hip,j,.86),.42,.52,.52],[...j,.4,.5,.46],[...at(j,ankle,.3),.28,.32,.32],[...at(j,ankle,.75),.25,.28,.28],[...ankle,.33,.39,.39],[...at(ankle,ball,.55),.29,.32,.32],[ball[0]+.1,ball[1],ball[2]+.42,.37,.45,.41],[ball[0]+.2,ball[1],ball[2]+.03,.41,.57,.45],[ball[0]+.2,ball[1],ball[2],.02,.02,.02]],26,8,leg);
  }
  return m;
}
// Every pose of a doe or a stag, in the order in which gait() names them.
export const stags=antlers=>[...Array.from({length:STEPS},(_,i)=>({p:i/STEPS})),...Array.from({length:DIPS+1},(_,i)=>({dip:i/DIPS})),...Array.from({length:LOOKS},(_,i)=>({look:(i+1)/LOOKS}))].map(pose=>({part:scale=>[body({...pose,antlers}).part(scale)]}));
// The two poses that an animal of a scene stands between, and how far. `head` is 1 with the
// head in the grass, 0 with it up, and below that as it turns to look about.
export function gait({name='',stride=null,head=/g1$/.test(name)?1:0}){
  const pair=(a,b,x,n)=>{const i=Math.min(n-1,Math.floor(x*n));return [i?a+i:b,a+i+1,x*n-i];};
  if(stride!==null){const at=stride*STEPS;return [Math.floor(at)%STEPS,Math.floor(at+1)%STEPS,at%1];}
  return head>=0?pair(STEPS,STEPS,clampUnit(head),DIPS):pair(STEPS+DIPS,STEPS,clampUnit(-head),LOOKS);
}
