import { clamp } from '../src/scenario.js';
import { district,insignia,light,mix,schemes } from './district.js';

// There are four illuminated bays on each level. A fraction softly fades a
// workstation on or off as the common, interpolated population moves.
export function occupiedBays(people,start){
  return start>0?clamp(people/start*15,0,28):0;
}
export function tower(b,v,w,h,backdrop=true){
  const {poly,line,oval,glow,rect,grad,ctx}=b;
  const {lane,state,t}=v;
  const [key,pale,mid,deep]=schemes[lane];
  if(backdrop)district(b,v,w,h,true);
  const count=occupiedBays(state.people,v.start);
  const floors=state.build>=2?8:7;
  const power=['dark','emergency'].includes(v.cue?.light)?0:clamp(state.stock/38,.45,1)*(count?1:.07);
  const a=.292+.155*Math.sin(t*.15+.22),c=Math.cos(a),s=Math.sin(a);
  let inside=false;
  const p=(x,y,z)=>[x*c-y*s,231+(x*s+y*c)*.211-(inside?60+(z-60)*7/floors:z)];
  const panel=(x,X,y,z,Z,paint)=>poly([p(x,y,z),p(X,y,z),p(X,y,Z),p(x,y,Z)],paint);
  const side=(x,y,Y,z,Z,paint)=>poly([p(x,y,z),p(x,Y,z),p(x,Y,Z),p(x,y,Z)],paint);
  const led=(x,X,y,z,col,r=1)=>light(b,[p(x,y,z),p(X,y,z)],col,r,power);
  function box(x,y,z,rx,ry,d,top,front='#233249',right='#172435'){
    const l=x-rx,r=x+rx,f=y+ry,g=y-ry;
    panel(l,r,f,z,z+d,front);side(r,g,f,z,z+d,right);
    poly([p(l,g,z+d),p(r,g,z+d),p(r,f,z+d),p(l,f,z+d)],top);
  }
  function slab(z,m,d){
    box(0,0,z,m,69,d,'#b3c8d7','#445468','#263247');
    panel(-m,m,69,z+2,z+d-1,'#73859c');
    line([p(-m,69,z+d),p(m,69,z+d),p(m,-69,z+d)],'#daeaff',1.15);
    led(-m,m,69,z+1,key,1.1);
  }
  function bushes(x,y,z,j){
    box(x,y,z,18,14,10,'#172a36','#3b5265','#213246');
    led(x-18,x+18,y+14,z+2,pale,1.05);
    const u=p(x,y,z+9);
    line([u,[u[0],u[1]-25]],'#876244',2);
    for(let i=0;i<18;i++){
      const a=i*2.4,jx=(i<10?12:14)*Math.cos(a)+Math.sin(i*7)*3;
      const jy=i<10?-22+Math.sin(a)*10:-3+Math.sin(a)*3;
      const [x1,y1]=[u[0]+jx*.76,u[1]+jy];
      const r=(i<10?7:5)+Math.sin(j+a);
      const col=['#115252','#227461','#35936e','#1c5d4d'][i%4];
      poly([[x1-r,y1],[x1-r*.45,y1-r],[x1+r*.69,y1-r*.77],[x1+r,y1],[x1,y1+r*1.2]],col);
      poly([[x1-r,y1],[x1-r*.45,y1-r],[x1+r*.69,y1-r*.77],[x1,y1+r*.23]],'#8feb905e');
    }
  }
  glow(0,229,254,68,'#010615df');
  box(0,0,-10,150,104,11,'#354656','#1c2b3d','#0c1a2d');
  box(0,0,1,145,99,4,'#66768a','#2d4059','#263a4c');
  box(0,-6,5,132,82,5,'#526678','#263649');
  for(let i=0;i<4;i++){
    box(0,99-6*i,3*i,58,4,3,'#8298aa','#263449');
    led(-57,57,103-6*i,i*3+3,pale,.9);
  }
  panel(-112,112,62,10,64,'#223748');
  side(112,-62,62,10,64,'#27354b');
  for(let i=-5;i<=5;i++){
    const x=i*18;
    const [gx,gy]=p(x,65,10);
    panel(x-8,x+8,65,10,54,grad(gx,gy-40,gx,gy,'#263c58',mix('#243952',key,power*.45),mix('#314962',pale,power*.73)));
    panel(x-7,x-5,65,10,54,'#c3f7ff7a');
    if(i%2===0)box(x,67,10,1.1,1,45,'#d0e0ef','#97b7d0');
  }
  for(const i of [-1,1]){
    box(i*101,64,10,9,4,50,'#7789a2','#8fa3b8');
    box(i*38,66,10,2,3,45,'#91bad9','#bbcfde');
  }
  box(0,71,51,64,18,5,'#92a8c1','#293e53');
  led(-64,64,89,52,pale,2.4);
  glow(...p(0,88,15),111,48,key+(count?'69':'0b'));
  inside=true;
  for(let i=0;i<floors;i++){
    const z=60+i*57,room=clamp(count-4*i,0,4),lit=Math.min(1,room)*power;
    slab(z,112,6);
    const floor=z+6,ceiling=z+57;
    // Rear wall, ducts, a service core, and the shaded ceiling return.
    const base=mix('#101e30',mid,lit*.62);
    panel(-108,108,-60,floor,ceiling,base);
    side(-108,-60,63,floor,ceiling,mix('#112237',mid,lit*.46));
    box(0,-28,floor,104,32,23,mix('#263449',pale,lit*.39),base);
    for(let j=0;j<4;j++){
      const f=clamp(room-j,0,1),x=(j-1.5)*53;
      const l=mix('#273245',pale,f*.72*power);
      const X=x-10;
      for(const d of [-14,14])box(X+d,27,floor,1.4,1.4,18,'#32455a','#3b5262');
      box(X,23,floor+16,17,13,4,l,mix('#1a283a',pale,.65*f),'#23354b');
      box(X,20,floor+20,5,3,5,'#37405b');
      box(X,21,floor+24,10,2,12,'#6684a3','#162634');
      panel(X-9,X+9,24,floor+25,floor+35,mix('#29455b',pale,f*power));
      if(f>.02){
        ctx.save();ctx.globalAlpha=f;
        if(power)glow(...p(X,22,floor+30),30,24,key+'af');
        for(let row=0;row<3;row++)led(X-7,X+4+row,24,floor+27+row*2,'#ffffff',.56);
        const [u,vv]=p(x+4,44,floor);
        const drop=clamp((50-state.health)*.087,0,5);
        const y=vv+Math.sin(t*2+i+j*1.68)*.6+drop;
        const suit=mix('#365877',pale,.49+.08*(j%3));
        oval(u,y-21,6.5,7,suit);
        line([[u,y-24],[u-5,y-19],[u-13,y-24+Math.sin(t*8+i)*1.1]],suit,4);
        oval(u-3,y-31,4.9,5.9,(i+j)%2?'#d9a07a':'#ab7258');
        oval(u-2,y-33,5,4.7,(i+j)%3?'#241f2b':'#66392d');
        oval(u-5,y-35,2.2,1.2,key+'99');
        ctx.restore();
      }
      box(x+4,46,floor,2,2,11,'#324655');
      box(x+4,49,floor+9,7,2,13,'#51657d','#172b42');
      if(f>.01){
        ctx.save();ctx.globalAlpha=f*power;
        glow(...p(x,40,floor+31),38,48,key+'65');
        ctx.restore();
      }
    }
    // Floor-to-ceiling glazing has light-dependent transmission and reflections.
    const y=p(0,64,floor)[1];
    panel(-108,108,64,floor,ceiling,grad(0,y-51,0,y,mix('#071729',key,.35*lit)+'aa',mix('#081525',key,.33*lit)+'1d','#273b5692'));
    side(108,-62,64,floor,ceiling,mix('#112338',mid,.52*lit)+'ed');
    if(lit>.01){
      ctx.save();ctx.globalAlpha=lit;
      glow(...p(0,63,ceiling-7),155,34,key+'8e');
      led(-106,-106+53*room,65,ceiling-4,pale,2);
      for(let u=0;u<4;u++)line([p(108,28-u*25,floor+1),p(108,28-u*25,ceiling-5)],key+'45',2.5);
      ctx.restore();
    }
    for(let j=0;j<room;j++){
      const u=(j-1.5)*53-12,alpha=clamp(room-j,0,1);
      ctx.save();ctx.globalAlpha=alpha*power;ctx.globalCompositeOperation='screen';
      glow(...p(u,65,floor+32),27,22,key+'c4');
      panel(u-8,u+6,65,floor+29,floor+38,pale+'bd');
      for(let k=0;k<3;k++)panel(u-7,u+4-k,66,floor+30+k*3,floor+31+k*3,'#ffffffb5');
      ctx.restore();
    }
    for(const x of [-106,-53,0,53,106]){
      line([p(x,65,floor),p(x,65,ceiling)],'#17243c',3.6);
      line([p(x-1.5,65,floor),p(x-1.5,65,ceiling)],'#a2bdd9',1.05);
    }
    for(const e of [-54,-26,2,30,58])box(110,e,floor,2,2,52,'#6a85a5','#697b95','#344764');
  }
  inside=false;
  for(const x of [-78,21,39,84]){
    const q=x===21?20:5;
    const dx=Math.min(76,x+105);
    poly([p(x,66,457),p(x+q,66,457),p(x-dx+q,66,457-dx*5.13),p(x-dx,66,457-dx*5.13)],'#d2f6ff12');
  }
  for(const x of [-111,111]){
    box(x,65,11,4,4,449,'#abbed2','#66829c','#26364c');
    line([p(x-3,68,11),p(x-3,68,459)],'#d7eff7',1.5);
    light(b,[p(x,70,11),p(x,70,460)],key,1.4,power);
  }
  for(const y of [-63,-10,53]){
    box(111,y,8,3.5,4,453,'#70869d','#7895b0','#223344');
    line([p(115,y,9),p(115,y,459)],'#91acc6',1.5);
  }
  slab(459,116,9);
  box(0,-2,468,104,58,10,'#c2d3e5','#53677f','#28394e');
  box(0,-4,478,92,51,7,'#667d99','#354965','#253349');
  box(0,-5,485,68,37,33,'#a6b9c9','#344d65','#1d2d41');
  for(let i=0;i<6;i++)for(let sign of [-1,1])
    line([p(24*sign,34,489+i*5),p(65*sign,34,489+i*5)],'#1c2b46',3);
  box(0,32,481,23,9,41,'#c9d9e7','#1a314b');
  box(0,-6,518,62,34,4,'#bdcedd','#476181');
  for(let j=0;j<3;j++)box(-38+38*j,-8,522,13,13,4,'#758499');
  if(count)glow(...p(0,40,500),80,50,key+'66');
  if(count)insignia(b,...p(0,43,501),1.04,lane);
  for(const x of [-53,39]){
    const z=x<0?569:549;
    line([p(x,-19,523),p(x,-19,z)],'#a5b9cb',2);
    for(let i=0;i<4;i++)box(x,-19,523+i*5,2,2,2,'#688096');
    const u=p(x,-19,z);
    glow(...u,22,13,x<0?'#ff584ccc':key+'ba');
    oval(...u,2.5,2.1,x<0?'#ff735e':pale);
    glow(...u,27+Math.cos(t*4)*19,7,'#fff4c95b');
  }
  for(const k of [-1,1]){
    bushes(k*112,81,5,k);bushes(k*79,89,5,k);
    if(count>0){
      for(let j=0;j<2;j++){
        const [x,y]=p(k*(22+j*45+Math.sin(t*.61+j)*19),99-j*6,7);
        b.person(x,y,1.34,t*.92+j*2,j===1?key:'#f8e2c0',false,k*Math.cos(t*.61+j)>0?-1:1,4+j+k);
      }
    }
  }
  glow(0,261,233,19,key+(count?'48':'0d'));
  if(count)for(let xx of [-75,75])glow(...p(xx,102,6),48,18,key+'85');
  if(!count){
    rect(-124,-7,248,49,'#07101ef3');
    for(let y of [-7,42])line([[-124,y],[124,y]],'#fc8266',1.3);
    ctx.save();ctx.fillStyle='#ffa582';ctx.textAlign='center';ctx.font='bold 21px monospace';
    ctx.fillText('NO STAFF',0,25);ctx.restore();
  }
}
