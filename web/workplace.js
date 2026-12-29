import { clamp,randomFrom } from '../src/scenario.js';
import { iso,TAU } from './art.js';
import { district,skyline,air,light,schemes,insignia,mix } from './district.js';
import { linear } from './raster.js';
import { deskMoment,floorTime,STRIDE } from './motion.js';
import { chair,coworker,along,spot,METRE } from './people.js';

const P=(x,y,z=0)=>iso(0,8,x,y,z);
function surface(b,x,y,w,h,z,col){
  b.poly([P(x,y,z),P(x+w,y,z),P(x+w,y+h,z),P(x,y+h,z)],col);
}
function cabinet(b,x,y,z,w,d,h,...c){b.box(...P(x,y,z),w,d,h,...c);}
function plant(b,x,y,size,t=0){
  const {oval,poly,grad,line}=b;
  b.at(x,y,size,()=>{
    oval(1,0,19,7,'#091d2d45');
    const white=grad(-12,-6,14,-5,'#c2cac5','#f6f4e6','#819ba6','#4b6476');
    oval(0,-1,10,4.3,'#617281');
    poly([[-10,0],[-14,-21],[14,-21],[10,0]],white);
    oval(0,-21,14,5.1,'#dde8e3');oval(0,-21,12,4.1,'#41332a');
    for(let i=0;i<14;i++){
      const a=2.39*i;
      const u=(i<7?13:25)*Math.cos(a)+Math.sin(t*.72+i)*1.1;
      const v=(i<7?-57:-38)+12*Math.sin(a);
      const m=[u*.43,-21+(v+21)*.48-3];
      line([[i%4-2,-22],m,[u,v]],i%2?'#366a46':'#1f5145',1.15);
      const front=i%2?'#4aab6d':'#1d8065';
      const s=[u*.68-6,v+2],d=[u*.87+5,v+10];
      const tip=[u*1.16,v-8];
      poly([m,s,tip,d],i<6?'#247157':'#145748');
      poly([m,s,tip],i<8?front:i%2?'#69ad52':'#38a678');
      line([m,tip],'#dbf8af64',.77);
    }
  });
}
function cup(b,x,y,color){
  const {oval,poly,line}=b;
  oval(x+1,y+1,5.3,1.9,'#0c263936');
  line([[x+2,y-6],[x+5,y-6],[x+5,y-3],[x+3,y-2]],color,1.4);
  poly([[x-3,y],[x-3.6,y-8],[x+3.6,y-8],[x+3,y]],color);
  oval(x,y,3,1.2,color);oval(x,y-8,3.6,1.55,'#fff6e0');oval(x,y-8,2.97,1.1,'#573529');
  line([[x-1.9,y-7],[x-1.7,y-2]],'#fff5d689',.9);
}
function stack(b,x,y,n,col){
  const {box,line}=b;
  for(let i=0;i<n;i++){
    const a=x+Math.sin(i*19)*2.1,d=y-i*2.4;
    box(a,d,9,7,2.25,i%3?'#fff7e3':col,'#d2bca0','#938e84');
    if(i===n-1)line([[a-4,d-4],[a+2,d-1]],'#557082',.7);
  }
}
function couch(b,x,y,w,color){
  b.at(...P(x,y),1,()=>{
    const {box,line}=b;
    const p=(x,y,z=0)=>iso(0,0,x,y,z);
    for(let a of [-w+4,w-4])for(let d of [-13,13])box(...p(a,d),2,2,9,'#34435b');
    box(0,-6,w,18,12,color);
    box(...p(0,-16,15),w,4,24,mix(color,'#ffffff',.25),color,mix(color,'#152538',.3));
    for(let j of [-1,1]){
      box(...p(j*(w-3),0,15),3.5,18,13,mix(color,'#ffffff',.33),color);
      box(...p(j*(w/2-3.2),4,17),w/2-3.8,13,5,mix(color,'#ffffff',.3),color);
    }
    box(...p(w-16,-8,22),10,4,12,'#ffdf9a','#efa15e');
    line([p(-w,-12,37),p(w,-12,37)],'#ffffff55',1.4);
  });
}
function floor(b,v,key){
  const {line,ctx,grad,poly,glow,box}=b;
  const {n,d,wet}=air(v);
  glow(0,101,565,260,'#020717ed');
  box(0,40,242,188,23,'#243145','#1d3148','#101e34');
  box(0,22,244,190,9,'#abbacc','#7892a6','#364f68');
  box(0,15,241,187,7,'#8b979e','#304964','#223952');
  const rim=[P(-242,188,-15),P(242,188,-15),P(242,-188,-15)];
  light(b,rim,key,1.55,.77);line([P(-240,186,0),P(240,186,0),P(240,-186,0)],'#ddecf8',2);
  const rng=randomFrom(7208);
  for(let i=-240;i<240;i+=20)for(let j=-186;j<186;j+=62){
    const q=rng();
    surface(b,i,j,19.86,61.9,0,mix('#c09d79','#e5c7a3',q*.79));
    for(let k=0;k<2;k++)line([P(i+2+q*8+k*6,j+5),P(i+2.4+q*8+k*6,j+19+q*33)],'#a8653f32',.56);
  }
  surface(b,-240,-186,480,372,.1,grad(0,-203,0,224,'#172a46a0','#c5d6dd36','#f2cc9223'));
  surface(b,-72,-147,285,314,.3,grad(0,-122,0,158,'#445968','#8999a0','#6c8796'));
  for(let j=0;j<20;j++)line([P(-72,-147+16*j),P(213,-147+16*j)],'#e8eef434',.66);
  for(let i=0;i<16;i++)line([P(-72+i*19,-147),P(-72+i*19,167)],'#19314446',.66);
  surface(b,-225,27,127,134,.2,'#2f4b5f');surface(b,-222,30,121,128,.3,'#547283');
  for(let j=0;j<22;j++)line([P(-222,30+j*6),P(-101,30+j*6)],'#e8eef424',.8);
  // Sunlight is projected onto the floor, with a break at every mullion.
  if(n<.99&&!wet){
    ctx.save();ctx.globalAlpha=(1-n)*(.52+d*.42);
    for(let i=0;i<5;i++){
      const x=-99+i*65,e=57;
      poly([P(x,-179),P(x+e,-179),P(x+e-77,38),P(x-77,38)],grad(...P(x,-180),...P(x-77,38),'#fff3c8c4','#fff3c823'));
    }
    ctx.restore();
  }
  if(n>.08)surface(b,-240,-186,480,372,.4,'rgba(13,30,57,'+.52*n+')');
}
function walls(b,v,key){
  const {ctx,poly,line,grad,glow}=b;
  const {haze,d}=air(v);
  for(let right of [false,true]){
    const e=right?240:186;
    const p=(u,z)=>right?P(u,-186,z):P(-240,u,z);
    const q=(a,A,z,Z,col)=>poly([p(a,z),p(A,z),p(A,Z),p(a,Z)],col);
    const path=(a,A,z,Z)=>[p(a,z),p(A,Z)];
    const pts=[p(-e,0),p(e,0),p(e,141),p(-e,141)];
    ctx.save();b.path(pts,true);ctx.clip();
    skyline(b,v,right?-66:-436,-358,right?515:400,right?419:390);
    q(-e,e,0,141,grad(...p(-e,99),...p(e,64),'#1d3e5652','#80edff22','#4375aa42'));
    const count=right?8:6;
    for(let j=0;j<count;j++){
      const u=-e+j*2*e/count,u2=u+2*e/count;
      poly([p(u+8,137),p(u+27,137),p(u+62,6),p(u+43,6)],'#f0fbff1d');
      q(u,u2,6,135,grad(...p(u,6),...p(u,125),'#9ce8ff24','#11294911','#19263560'));
      q(u,u2,0,13,'#354b5a');
      q(u,u+5,0,141,'#1f3544');
      q(u+1,u+2.2,0,140,'#9bbbc8');
      q(u+4,u+6,0,140,'#0d2537');
    }
    for(const z of [15,110,134]){
      q(-e,e,z,z+3.2,'#263952');
      line(path(-e,e,z+3.6,z+3.6),'#a3bfd3',1);
    }
    ctx.restore();
    q(-e,e,133,141,'#11283c');
    light(b,path(-e,e,133,133),right?'#ffe6bd':key,1.85,.93);
    for(const u of [-e,e]){
      const a=right?u:-240,f=right?-186:u;
      cabinet(b,a,f,0,4.3,4.3,142,'#d1edff','#587283','#203b51');
      line([P(a-2,f+4,0),P(a-2,f+4,142)],'#a0c6d7',1.15);
    }
    const up=right?P(0,-191,142):P(-245,0,142);
    b.box(...up,right?245:7,right?7:191,4,'#829baa','#455f74','#22364a');
  }
  // Walnut acoustic panels, recessed brand and coffee counter.
  const panel=(x,X,z,Z,col)=>poly([P(x,-178,z),P(X,-178,z),P(X,-178,Z),P(x,-178,Z)],col);
  panel(-239,-119,1,137,'#3d2f2c');
  for(let i=0;i<16;i++){
    const x=-237+i*7.3;
    panel(x,x+5,0,137,i%2?'#996844':'#ad7445');
    line([P(x,-177,0),P(x,-177,137)],'#e4ae75',1.16);
  }
  panel(-212,-151,56,115,'#203244');
  const [x,y]=P(-181,-176,86);
  ctx.save();ctx.translate(x,y);ctx.transform(1,.49,0,1,0,0);
  insignia(b,0,0,1.32,v.lane,key);ctx.restore();
  cabinet(b,-171,-161,0,56,15,34,'#5a493d','#9d6843','#6c4833');
  for(let i=0;i<5;i++)cabinet(b,-216+i*22,-146,3,10.5,1.5,28,'#a16d47',i%2?'#be8554':'#c68c56');
  cabinet(b,-171,-161,34,57,16,3,'#eee4d5','#c5ad95','#988671');
  cabinet(b,-202,-161,37,10,8,19,'#8398a2','#263746','#415567');
  cabinet(b,-202,-153,38,9,5,2,'#9eb8c1');
  cup(b,...P(-200,-151,40),'#ffeca3');
  for(let k=0;k<3;k++)cup(b,...P(-176+k*11,-153,37),['#f9f6dc','#b34c2f','#f9eddf'][k]);
  plant(b,...P(-126,-159,37),.56);
  // The meeting board conveys morale and outstanding work with plotted history.
  const r=(u,z)=>P(-233,u,z),sign=(u,U,z,Z,col)=>poly([r(u,z),r(U,z),r(U,Z),r(u,Z)],col);
  sign(19,162,36,125,'#344e62');sign(22,159,39,122,'#eef4ea');
  for(let k=0;k<5;k++)line([r(31,53+k*13),r(149,53+k*13)],'#aec5c5',.85);
  for(let k=0;k<3;k++)sign(34+16*k,45+16*k,102,113,['#f5ac44','#dd7664','#54a4b7'][k]);
  sign(93,147,107,111,'#51728b');
  const hist=v.run.frames.slice(Math.max(0,v.frame.t-8),v.frame.t+1);
  for(const [j,col] of ['#d27c36','#1b8994'].entries()){
    const dots=hist.map(({state:s},i)=>r(146-i*13.9,j?51+s.health*.44:51+Math.min(s.backlog,100)*.4));
    if(dots.length>1)line(dots,col,2.8);
    for(const pt of dots)b.oval(...pt,2.3,2.3,col);
  }
  line([r(20,39),r(158,39)],'#e9dcca',2.7);
  glow(...P(56,-170,108),224,93,mix(haze,'#ffd085',d)+'42');
}

// Ceiling light from the front of the room, with the windows as a rim behind.
function studio(v){
  const {night:n}=v,{wet,haze}=air(v),mixed=(a,b)=>a.map((x,i)=>x+(b[i]-x)*n);
  const window=linear(haze,wet?.36:.62);
  return {dir:[-.4,-.36,.843],key:mixed([1.06,1,.9],[1.3,1.12,.92]),sky:mixed([.42,.46,.52],[.42,.5,.7]),
    ground:mixed([.27,.22,.17],[.27,.22,.21]),rim:mixed(window,[.5,.74,1.15]),shadow:.4};
}
const team=[4,2,6,0,1,5,7,3];
function workstation(b,x,y,i,v,active){
  const {line,poly,box,oval,grad,glow}=b,{t,state,room}=v;
  const [ox,oy]=P(x,y);
  // The middle column faces the others, so neighbors sit back to back.
  const s=i%3===1?-1:1,id=team[i],moment=active?deskMoment(id,t,state.health,v.stressed):null;
  b.at(ox,oy,1,()=>{
    const p=(x,y,z=0)=>iso(0,0,x*s,y*s,z);
    const cub=(x,y,z,w,d,h,...col)=>box(...p(x,y,z),w,d,h,...col);
    // Aluminum frame, a drawer unit and a veneer desktop.
    for(const d of [-31*s,31*s]){
      for(const a of [-17,10])cub(a,d,0,1.8,2.1,31,'#485c6d','#263746','#1a2c41');
      cub(-4,d,1,15,1.6,2.4,'#728594','#334455');
    }
    const drawers=!(i%3);
    if(drawers)cub(-5,-23,2,11,10,26,'#eeeeeb','#d3d8db','#94a4ae');
    const day=v.night<.56;
    const top=grad(-39,-46,27,-20,day?'#f4c997':'#b38f6d',day?'#fff3d1':'#d9c5ae',day?'#ebc49b':'#98836f');
    cub(-5,0,29,19,37,3.4,top,'#ad7952','#976242');
    line([iso(0,0,-19-5*s,37,32.5),iso(0,0,19-5*s,37,32.5),iso(0,0,19-5*s,-37,32.5)],'#fff6d0b8',1.2);
    cub(-3,0,32.5,13,20,.65,'#344454');
    const color=i%4===2?'#8bd8ff':'#77eeed',n=Math.min(8,Math.max(0,Math.ceil((state.backlog-(i*11)%24)/8)));
    const screen=()=>{
      cub(-14,0,33,5,9,1.1,'#203044');cub(-15,0,34,1.5,2.6,9,'#536272');
      const q=(d,z)=>p(-12,d,z),face=(d,D,z,Z,col)=>poly([q(d,z),q(D,z),q(D,Z),q(d,Z)],col);
      cub(-15,0,40,2.8,19,23.5,'#5b7485','#1a293d',s<0?'#2a3a4d':'#172438');
      if(s<0){
        // From behind, a monitor shows its mount and a halo from the screen.
        const r=(d,z)=>p(-18,d,z);
        poly([r(-6,47),r(6,47),r(6,57),r(-6,57)],'#1b2838');oval(...r(0,52),2.1,2.4,active?color+'cc':'#5a6b7b');
        if(active)light(b,[p(-12,19,63.6),p(-12,-19,63.6)],color,.9,.75);
        return;
      }
      face(-17.6,17.6,41.5,62,active?'#12253b':'#263547');
      if(!active)return;
      glow(...p(-8,0,51),31,27,color+'3c');
      face(-17.6,17.6,59.5,62,i%2?'#3696ad':'#3877b1');
      face(11.5,17.6,41.6,59.6,'#3e5871');
      for(let k=0;k<5;k++){
        const z=57.5-k*3.1;
        face(13.8,15.8,z-1.1,z+.7,k%2?'#6bc1e2':'#b8d5dd');
        if(i%4!==3){
          const len=(1+Math.cos(t*.61+2.62*k+i))*.5*12;
          face(-len-1,7-k%3,z-1.2,z,['#c2ffbf','#ebb16c','#a6cbff'][k%3]);
        }else face(5-k*4.1,8-k*4.1,43,47+8*Math.abs(Math.sin(k*4.1+t*.52)),k%2?'#89dcd8':'#5cbbff');
      }
      oval(...p(-11,10,40.8),.72,.72,color);
    };
    const things=()=>{
      cub(5,2,33,4,9.5,.9,'#273046');
      for(let j=0;j<3;j++)line([p(3+j*2,-6.6,34),p(3+j*2,10.6,34)],'#b4c5cf',.7);
      oval(...p(9,-12,33.4),3,1.9,'#e5e4de',-.45);
      if(i===2||i===6)plant(b,...p(-10,-29,32),.38,t);
      if(active&&!moment.cup)cup(b,...p(9,-18,33),['#f48b41','#e1edff','#32768c'][i%3]);
      if(n)stack(b,...p(-6,27,33),n,'#f5a451');
      else if(i%2===0)cub(-6,27,33,8,6,1.35,'#4b83a9','#385362');
    };
    if(s<0){things();screen();}else{screen();things();}
    // The figure is lit by its screen and hidden by whatever stands in front.
    const seat=active?23:32,near=(a,A,d,D,z,Z)=>{
      const u=[(a-seat)*s,(A-seat)*s].sort((x,y)=>x-y),w=[d*s,D*s].sort((x,y)=>x-y);return [...u,...w,z,Z];
    };
    const block=[near(-24,14,-37,37,29,32.4),near(-17.8,-12.2,-19,19,40,63.5),near(-19,-9,-9,9,32,34.1),near(-16.5,-13.5,-2.6,2.6,34,43)];
    for(const d of [-31,31])for(const a of [-17,10])block.push(near(a-1.8,a+1.8,d-2.1,d+2.1,0,31));
    if(drawers)block.push(near(-16,6,-33,-13,2,28));
    if(n)block.push(near(-14,2,21,33,33,33+n*2.4));
    const [cx,cy]=p(seat,0),heading=along(-s,0);
    if(!active){chair(b,cx,cy,heading,{swivel:[.7,-.4,1.1,.3][i%4],block,light:room});return;}
    const power=.28+1.25*v.night;
    coworker(b,cx,cy,id,t,{action:'desk',seat:true,heading,mood:state.health,stressed:v.stressed,moment,block,
      prop:moment.name==='sip'&&moment.cup?{kind:'mug',hand:1}:moment.name==='phone'?{kind:'phone',hand:1}:null,
      light:{...room,near:{at:spot((-10-seat)*s,0,52),rgb:linear(color,power)}}});
  });
}
function meeting(b,v,people){
  const {line,grad,oval,box,glow}=b;
  const {t,state,room:base}=v;
  const [u,y]=P(-159,94);
  const activation=people>0,talk=floorTime(t,people),mood=state.health;
  const room={...base,near:{at:[0,0,.9],rgb:linear('#ffd9a0',.12+.4*v.night)}};
  const top=grad(u-63,y-41,u+68,y,'#d79867','#ffdfab','#e4ac6f');
  const l=P(-201,97),r=P(-118,92),third=P(-163,46);
  const table=(a,d)=>[[33.4,9],[31,15],[27,21],[21,27],[15,31],[9,33.4]].map(([w,h])=>[-159-w-a,-159+w-a,94-h-d,94+h-d,27.4,31.8]).concat([[-163-a,-155-a,90-d,98-d,0,28]]);
  if(people>=3){
    coworker(b,...third,11,t,{action:'present',heading:along(0,1),mood,active:talk.voice(0),point:talk.point,size:1.01,light:room});
  }
  oval(u,y,36,14,'#0c293957');oval(u,y-2,23,11,'#172d43');
  box(u,y-1,4,4,29,'#7b9fab','#596979','#32465b');
  oval(u,y-28,47.5,23.4,'#895236');
  oval(u,y-31.8,47.5,23.4,top);
  const rim=[];
  for(let i=0;i<17;i++)rim.push([u+47.5*Math.cos(i*TAU/32),y-31.8+23.3*Math.sin(i*TAU/32)]);
  line(rim,'#fff4c9',1.1);
  if(activation){
    box(u-13,y-30,8,11,1,'#214561');
    box(u-10,y-31,6,10,1,'#a2c6df');
    box(u-2,y-35,1.3,10,14,'#93a5b6','#123144','#889da8');
    oval(u+1,y-42,1.75,1.7,'#e7f5f4');
    cup(b,u+8,y-44,'#2e6e7d');
    cup(b,u+14,y-22,'#fff1e1');
    glow(u-5,y-44,18,11,'#90f6ff30');
  }
  // Views are turns of the head toward the presenter, the left and the right seat.
  const seatAt=(at,spot,index,id,heading,views)=>{
    const block=table(...spot);
    if(people<index)return chair(b,...at,heading,{swivel:.5*(index-1.5),block,light:room});
    coworker(b,...at,id,t,{action:'meeting',seat:true,heading,mood,block,light:room,
      active:people>1?talk.voice(people>=3?index:index-1):0,look:people>1?talk.view(people>=3?views:views.slice(1)):0});
  };
  seatAt(l,[-201,97],1,9,along(1,0),[.93,0,-.06]);
  seatAt(r,[-118,92],2,10,along(-1,0),[-.78,.06,0]);
}
function shadows(b,v){
  const {oval,poly,glow}=b;
  const shadow=(x,y,w,d,h)=>{
    const rr=(dx,dy)=>P(x+dx,y+dy);
    poly([rr(-w,-d),rr(w,-d),rr(w+h,d-h*.35),rr(h*.5-w,d)],'#0b1c3036');
    glow(...rr(2,5),w*1.8+d,(w+d)*.71,'#05152d78');
  };
  for(let i=0;i<8;i++)shadow(-28+(i%3)*99,-97+Math.floor(i/3)*108,30,31,22);
  shadow(-163,94,34,34,26);shadow(-158,-96,28,16,23);
  shadow(-153,-164,54,12,20);
}
function shelf(b,v){
  // Shared print station in the foreground. Pending work accumulates here.
  const {state}=v;
  const cub=(x,y,z,w,d,h,...col)=>cabinet(b,x,y,z,w,d,h,...col);
  cub(157,146,0,49,20,25,'#3a5164','#273a4b','#1c3043');
  for(let i=0;i<6;i++){
    cub(120+15*i,166,3,7,1,18,'#678193','#435669','#1c3145');
    cub(120+15*i,167,17,3,1,1,'#bad2dd');
  }
  cub(157,146,25,50,21,3,'#d7af85','#ad8059','#886144');
  cub(170,143,28,16,12,15,'#e6e9e8','#acc3cf','#8ea3b5');
  cub(170,143,43,16,12,4,'#566875','#273a4d');
  cub(170,143,47,14,10,3,'#d6e0e5');
  cub(170,156,37,10,1,4,'#233950');
  if(state.people>0)b.oval(...P(184,156,39),1.2,1.2,'#8dffce');
  if(state.backlog>0)for(let i=0;i<2;i++)stack(b,...P(125+i*11,147-i*12,28),Math.max(0,Math.min(12,Math.ceil((state.backlog-i*36)/5))),'#f69953');
  plant(b,...P(201,147,28),.56,v.t);
}
export function officeActivity(v){
  const fraction=v.start>0?v.state.people/v.start:0;
  const g=v.frame.candidates[0]?.genes||[1,1,1];
  const stressed=v.frame.events.some(e=>e.effect==='stress');
  const emphasis=g[1]>g[0]&&g[1]>g[2];
  const huddle=stressed||emphasis||g[2]>g[0];
  const total=Math.min(12,Math.max(v.state.people>=.5?1:0,Math.round(fraction*9)));
  const members=total>=4&&huddle?Math.min(3,total-2):total>10?3:total>6?2:0;
  const walker=total>5&&(huddle||total>8);
  return {total,members,walker,working:Math.min(8,total-members-Number(walker)),stressed};
}
export function workplace(b,v,w,h){
  const {line,glow,ctx,grad,rect,poly}=b,{state,t,lane,night}=v;
  const [key]=schemes[lane];
  district(b,v,w,h,false);
  glow(0,-93,507,326,key+'19');
  floor(b,v,key);shadows(b,v);walls(b,v,key);
  const jobs=[];
  const add=(depth,fn)=>jobs.push([depth,fn]);
  const {total,members,walker,working,stressed}=officeActivity(v);
  v.stressed=stressed;v.room=studio(v);
  for(const [a,d,r] of [[-211,-134,1],[-213,163,1.22],[213,-154,1.15],[213,75,.86],[-91,-157,1.19]]){
    add(a+d,()=>plant(b,...P(a,d),r,t));
  }
  add(-229,()=>{
    couch(b,-157,-66,40,'#238786');
    b.oval(...P(-154,-14),29,12,'#1f304836');
    cabinet(b,-156,-14,0,8,6,15,'#4c5662');
    cabinet(b,-156,-14,15,21,11,3,'#f5d1aa','#af7f5b','#7d5c46');
    plant(b,...P(-154,-14,18),.37,t);
  });
  add(-76,()=>meeting(b,v,members));
  const order=[3,1,5,0,4,2,6,7];
  for(let i=0;i<8;i++){
    const x=-28+i%3*99,y=-97+Math.floor(i/3)*108;
    add(x+y,()=>workstation(b,x,y,i,v,order.indexOf(i)<working));
  }
  // The central aisle stays clear of desks, glass and the meeting table.
  if(walker){
    const lap=t*.048+.09,u=lap%1,a=-76,d=12-125*Math.cos(u*TAU),speed=Math.sin(u*TAU);
    // Slow down at each end, turn on the spot and keep stepping forward.
    const turn=clamp((speed+.17)/.34,0,1),k=turn*turn*(3-2*turn);
    const path=u<.5?125*(1-Math.cos(u*TAU)):250+125*(1+Math.cos(u*TAU)),carry=['mug','laptop','phone'][Math.floor(lap)%3];
    const hello=carry==='laptop'&&state.health>52?clamp(Math.min(u-.2,.33-u)*22,0,1):0;
    add(a+d+3,()=>coworker(b,...P(a,d),8,t,{action:'walk',heading:along(0,-1)+Math.PI*k,phase:path/(METRE*STRIDE),
      pace:Math.min(1,Math.abs(speed)*2.6),carry,wave:hello,mood:state.health,light:v.room}));
  }
  add(299,()=>shelf(b,v));
  for(const [,paint] of jobs.sort((a,b)=>a[0]-b[0]))paint();
  // Suspended luminaires and the low glass balustrade stay in front of the set.
  const dim=total===0?.11:.97;
  for(const [a,d,l] of [[-22,-143,156],[172,-139,83],[-182,31,83]]){
    const A=P(a-l*.5,d,119),B=P(a+l*.5,d,119);
    for(const k of [-.39,.39])line([P(a+l*k,d,123),P(a+l*k,d,150)],'#98b4c582',1.35);
    line([A,B],'#203548',6);
    light(b,[[A[0],A[1]+2],[B[0],B[1]+2]],'#fff0cf',2.65,dim);
    glow(...P(a,d,112),62,23,'#ffe4b838');
  }
  for(let axis=0;axis<2;axis++){
    const p=(u,z)=>axis?P(237,u,z):P(u,184,z);
    const limit=axis?184:237;
    poly([p(-limit,0),p(limit,0),p(limit,18),p(-limit,18)],grad(...p(0,18),...p(0,0),'#86ecff21','#badcf21f'));
    line([p(-limit,18),p(limit,18)],'#d7f3faba',1.3);
    for(let k=0;k<=6;k++){
      const z=-limit+limit*2*k/6;
      line([p(z,0),p(z,18)],'#799aaa',1.65);
    }
  }
  if(total){
    glow(...P(-129,-157,104),136,109,'#ffa85425');
    glow(...P(-142,62,56),119,96,'#ffd78519');
  }
  if(night>.01){
    ctx.save();ctx.globalAlpha=night;
    rect(-w,-h,w*2,h*2,'#020a2b62');
    ctx.globalCompositeOperation='screen';
    if(total){
      glow(-169,-116,210,128,'#fa9a3945');
      glow(...P(-155,-155,58),133,82,'#ffaa596c');
      if(members)glow(...P(-159,94,52),114,73,'#ffe68d50');
      light(b,[P(-236,-184,132),P(236,-184,132)],'#ffc884',2.3,.65);
      light(b,[P(-238,-180,132),P(-238,181,132)],key,2.1,.62);
      glow(97,-36,277,148,key+'32');
      for(let i=0;i<working;i++){
        const j=order[i],back=j%3===1;
        glow(...P(j%3*99-28+(back?6:-15),-97+Math.floor(j/3)*108,back?48:52),back?30:51,back?26:45,back?'#47eaff4a':'#47eaff94');
      }
    }
    ctx.restore();
  }
  if(!total)rect(-w,-h,w*2,h*2,'#040c25ac');
}
