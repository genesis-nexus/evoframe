import { stroll } from './people.js';
import { iso, TAU } from './art.js';
import { randomFrom, clamp } from '../src/scenario.js';
const coast=[[-463,9],[-423,-12],[-430,-30],[-365,-61],[-355,-85],[-288,-118],[-255,-112],[-179,-151],[-110,-144],[-42,-171],[71,-160],[114,-134],[187,-143],[238,-109],[271,-116],[325,-85],[328,-60],[369,-42],[355,-20],[398,3],[402,31],[360,52],[350,79],[285,111],[249,105],[183,142],[145,137],[71,175],[32,172],[10,178],[-33,171],[-67,155],[-125,165],[-190,135],[-228,143],[-309,109],[-315,89],[-380,75],[-397,55],[-464,29]];
const shoreline=(p,y,scale=1)=>p.map(([u,v])=>[u*scale,v*scale+y]);
const rocks=[[-526,-26,1.2],[-552,-10,.5],[-482,93,.75],[-405,119,1.4],[-366,131,.6],[-225,191,.9],[-173,212,.5],[-116,238,.85],[102,223,.6],[163,206,1.05],[289,166,.6],[366,135,1.35],[391,126,.74],[452,66,1.02],[510,38,.7],[562,-49,1.25],[-452,-87,.56],[343,-129,.78]];
export function shore(b,t,snow){
  const {line,poly,oval,stone,at}=b;
  for(let n=5;n>0;n--){
    line([...shoreline(coast,39,1+n*.026),[coast[0][0]*(1+n*.026),coast[0][1]*(1+n*.026)+39]],n===1?'#dcfff594':'#73ffe622',n===1?6:21);
  }
  poly(shoreline(coast,46,1.04),'#57e5c683');
  poly(shoreline(coast,42,1.026),'#b8eed1');
  poly(shoreline(coast,40,1.022),snow?'#e1fbff':'#ffe0a1');
  for(let [x,y,z] of rocks){
    oval(x+4,y+2,z*16,z*6,'#063f523a');
    line([[x-16*z,y+2],[x-4*z,y+6*z],[x+16*z,y+1]],'#aff6e9a6',1.6);
    stone(x,y,z);stone(x-12*z,y+2,z*.36);
  }
  // Small skerries in the distance.
  for(const [x,y,s] of [[-474,-141,.68],[515,109,.67],[-385,-194,.35],[408,-169,.52]]){
    at(x,y,s,()=>{
      oval(0,0,62,23,'#71e2d45e');oval(0,0,48,17,'#cff7db90');
      stone(-10,2,2.4);stone(17,0,1.6);stone(-36,3,.73);
      b.pine(-9,-16,1,1,snow);b.pine(8,-9,.69,0,snow);
    });
  }
}
function cliff(b,pts,height,cold){
  const {poly,line}=b;
  const rng=randomFrom(1129);
  const palette=cold?['#7593a3','#63889d','#59758c','#415873']:['#c78761','#e7a870','#ac6750','#8e5546'];
  for(let i=0;i<pts.length;i++){
    const [x,y]=pts[i],[u,v]=pts[(i+1)%pts.length];
    if(u>x)continue;
    let len=Math.max(1,Math.floor(Math.hypot(x-u,y-v)/19));
    const at=(j,z)=>[x+(u-x)*j/len,y+(v-y)*j/len+z];
    for(let j=0;j<len;j++){
      let h=height+rng()*5, lit=v<y;
      let color=palette[(lit?0:2)+(rng()>.47?1:0)];
      poly([at(j,-1),at(j+1,-1),at(j+1,h),at(j,h)],color);
      poly([at(j,h*.38),at(j+1,h*.51),at(j+1,h),at(j,h)],'#622f3026');
      poly([at(j,0),at(j+1,0),at(j+1,h*.28),at(j+.4,h*.58)],'#532e3329');
      poly([at(j,h*.76),at(j+.65,h*.73),at(j+1,h),at(j,h)],'#eacab434');
      line([at(j,h-2),at(j+1,h-2)],'#422e4142',4);
      poly([at(j,0),at(j+1,0),at(j+1,7+rng()*3),at(j,6)],cold?'#cfe6ed':(lit?'#8bb740':'#5b8b32'));
    }
  }
}
function peak(b,x,y,s,cold){
  const {at,poly}=b;
  at(x,y,s,()=>{
    const a=cold?'#f2faff':'#c2c7aa',d=cold?'#43648c':'#556f72';
    poly([[-113,0],[-64,-58],[-54,-85],[-35,-101],[-13,-145],[9,-148],[32,-113],[47,-101],[86,-22],[110,-5],[8,25]],d);
    poly([[-113,0],[-64,-58],[-54,-85],[-35,-101],[-13,-145],[4,-141],[-19,-47],[-66,10]],a);
    poly([[-64,-58],[-35,-101],[-36,-60],[-87,-6]],'#8c9d91');
    poly([[-19,-47],[4,-141],[25,-81],[16,-48],[42,13],[-7,25],[-66,10]],cold?'#84abcb':'#7e9284');
    poly([[-19,-47],[4,-141],[6,-72],[-9,-20],[-54,5]],'#ffffff30');
    poly([[4,-141],[32,-113],[35,-78],[58,-37],[70,0],[35,-12],[20,-78]],'#41596b');
    poly([[47,-101],[67,-41],[87,-21],[92,0],[73,-10]],'#657982');
    poly([[-53,-86],[-35,-101],[-13,-145],[9,-148],[33,-113],[49,-90],[26,-103],[19,-90],[2,-106],[-10,-83],[-18,-99],[-31,-87],[-27,-105]],'#f7fff2');
    poly([[9,-148],[33,-113],[49,-90],[26,-103],[19,-90],[2,-106],[-10,-83]],'#bbdbe2');
    poly([[-111,1],[-71,-33],[-60,-25],[-28,-47],[-19,-29],[8,-41],[64,-15],[91,5],[12,35]],cold?'#bcdce0':'#6c9950');
    poly([[-111,1],[-71,-33],[-60,-25],[-28,-47],[-58,-5]],cold?'#edf3f4':'#abc558');
  });
}
function water(b,x,y,w,h,t){
  const {at,poly,grad,line,oval}=b;
  at(x,y,1,()=>{
    poly([[-w/2,0],[w/2,0],[w*.67,h],[-w*.68,h]],grad(-w/2,0,w/2,0,'#baffff','#60dacd','#2fa9c4','#8eece3'));
    for(let i=0;i<13;i++){
      let d=((t*(.85+i%3*.08)+i*.347)%1),v=(i/12-.5)*w;
      line([[v*(1+d*.21),d*d*h],[v*(1+d*.3),Math.min(h,d*d*h+h*.27)]],i%2?'#f8ffffb0':'#e5ffff68',i%3+1);
      oval(v*1.3,h-1+Math.sin(i+t*6)*2,5+(i%3),3+(i%5),'#e6ffffc9');
      oval(v*1.5,h-d*12,1.3,1.4,'#efffffcc');
    }
    line([[-w*.8,h+4],[-w*.42,h+8],[w*.3,h+9],[w*.9,h+1]],'#b2fffcb5',1.4);
  });
}
function river(b,t){
  const {poly,line,oval,grad}=b;
  const l=[[-77,-55],[-91,-26],[-69,-7],[-19,7],[5,24],[-2,45],[-64,67],[-83,95],[-71,119],[-27,146],[-30,172]];
  const r=[[-5,-55],[-4,-37],[18,-26],[61,-8],[84,20],[79,50],[48,69],[-4,88],[-7,106],[29,130],[27,173]];
  for(let pts of [l,r]){
    line(pts,'#578549',13);line(pts,'#f2d794',8);line(pts,'#a0f4da',4);
  }
  poly([...l,...[...r].reverse()],grad(-100,60,70,20,'#56d6bf','#24bcb8','#208fa7','#40d4c3'));
  for(let i=0;i<42;i++){
    let a=(i*.618)%1,v=(i*3.735+t*.75)%9.99,j=Math.floor(v),f=v-j;
    const q=(n,k)=>l[n][k]*(1-a)+r[n][k]*a;
    let x=q(j,0)*(1-f)+q(j+1,0)*f,y=q(j,1)*(1-f)+q(j+1,1)*f;
    oval(x,y,1.5+i%6,.7,'#d8fffca6');
  }
  oval(-45,-38,47,18,'#7de1ce');
  water(b,-42,-113,43,79,t);water(b,-1,171,54,48,t);
}
function bridge(b,x,y,s=1){
  b.at(x,y,s,()=>{
    const {poly,line,rect}=b;
    const p=(u,v)=>[u,.32*u+v-8*Math.cos(u/65*1.57)];
    for(let i=-60;i<=60;i+=30)rect(...p(i,4),5,21,'#63412f');
    for(let j=-60;j<60;j+=7.5){
      poly([p(j,-12),p(j+7.3,-12),p(j+7.3,10),p(j,10)],j%3?'#efb76e':'#f1cb88');
      poly([p(j,10),p(j+7.3,10),p(j+7.3,15),p(j,15)],'#8c563d');
    }
    for(let a of [-10,10]){
      const points=[];
      for(let j=-60;j<=60;j+=20){
        points.push(p(j,a-12));line([p(j,a),p(j,a-13)],'#714734',3.3);
      }
      line(points,'#b26236',3.4);line(points,'#ffcd87',1.45);
    }
  });
}
function cabin(b,x,y,s,type,t,night,hall=false,damaged=false){
  const {at,poly,line,box,oval,glow}=b;
  at(x,y,s,()=>{
    poly([[-33,0],[1,19],[59,3],[50,-11],[3,-20]],'#24443343');
    const roofs=b.pal.snow?['#ffffff','#cee5ed','#6d909e']:damaged?['#b78858','#945647','#643926']:[['#ff9960','#f36435','#b83c2b'],['#ffbc51','#ed7836','#a64a28'],['#6bbed0','#3985a0','#285672'],['#f78641','#d74a2f','#9f2d2e']][type%4];
    const p=(a,d,z)=>iso(0,0,a,d,z);
    const h=hall?41:25;
    box(0,0,16,21,h,'#ffc988','#fff1bd','#e09b63');
    for(const z of [0,h-2,...(hall?[21]:[])])line([p(-16,21,z),p(16,21,z),p(16,-21,z)],'#90502c',2.6);
    poly([p(-16,21,h),p(0,21,h+20),p(16,21,h)],'#ffefbf');
    line([p(0,21,h),p(0,21,h+17)],'#a25936',2.2);
    for(let a of [-15,15])line([p(a,21,0),p(a,21,h)],'#a35a37',2.5);
    const windowColor=night>.3&&!damaged?'#fff2a1':'#385463';
    for(const d of [-13,2,14]){
      for(const z of hall?[6,26]:[7]){
        poly([p(16,d-4,z),p(16,d+4,z),p(16,d+4,z+10),p(16,d-4,z+10)],windowColor);
        line([p(16,d-5,z),p(16,d+5,z)],'#ffe391',2);
        line([p(16,d,z),p(16,d,z+10)],'#facc86',1.2);
        if(!damaged){const a=p(16,d,z+5);b.lamp(x+s*a[0],y+s*a[1],19*s);}
        if(night>.3&&!damaged)glow(...p(16,d,z+5),13,15,'#ffd14a80');
      }
    }
    poly([p(-5,21,0),p(5,21,0),p(5,21,16),p(-5,21,16)],'#78442b');
    oval(...p(0,21,h+6),3,3,windowColor);
    for(let dir of [-1,1]){
      const ridge=p(0,25,h+21),ridge2=p(0,-25,h+21),side=p(21*dir,25,h-3),back=p(21*dir,-25,h-3);
      poly([ridge,ridge2,back,side],roofs[dir<0?0:1]);
      for(let j=-21;j<25;j+=5)line([p(0,j,h+21),p(21*dir,j,h-3)],'#9f332722',1.3);
      line([ridge,side,back],roofs[2],3.7);line([ridge,side],roofs[0],1.6);
    }
    line([p(0,25,h+21),p(0,-25,h+21)],roofs[0],3);
    if(damaged){
      poly([p(7,9,h+14),p(18,3,h),p(13,-9,h+5),p(6,-6,h+10)],'#422e24');
      line([p(-7,21,6),p(7,21,15)],'#b68c53',3.5);
      return;
    }
    const [u,v]=p(9,-11,h+5);
    box(u,v,3,3,18,'#d7ad83','#fff2ce','#ca8d63');box(u,v-16,4,4,3,'#9a563c');
    for(let j=0;j<4;j++){
      let d=(j/4+t*.28+x*.01+12)%1;
      oval(u+14*d+Math.sin(7*d)*3,v-20-d*31,2+6*d,2+4*d,'rgba(255,255,243,'+(.6*(1-d))+')');
    }
    if(hall){
      box(0,-h-15,9,9,32,'#ffe8b0','#fff0bf','#cf8e60');
      poly([[-20,-h-47],[0,-h-77],[20,-h-47],[0,-h-38]],'#c24531');
      poly([[-20,-h-47],[0,-h-77],[0,-h-38]],'#fb7f3a');
      oval(-8,-h-32,4.8,5.4,'#86503c');oval(-8,-h-32,3.4,4.1,'#ffe8b0');
      b.flag(0,-h-74,.86,t);
    }
  });
}
function mill(b,x,y,s,t){
  b.at(x,y,s,()=>{
    const {poly,oval,at,line,rect,grad}=b;
    oval(12,0,48,14,'#183a303a');
    poly([[-29,-2],[-17,-77],[18,-77],[30,-2],[9,10],[-10,9]],grad(-22,0,22,0,'#ffedc5','#fff9d7','#d49465'));
    poly([[14,-75],[19,-75],[31,-2],[9,10]],'#b87c55ab');
    poly([[-24,-74],[-6,-100],[3,-103],[27,-73],[2,-65]],'#c43825');
    poly([[-24,-74],[-6,-100],[3,-103],[2,-65]],'#fa6534');
    line([[-25,-74],[2,-65],[26,-74]],'#8c4336',4);
    line([[-26,-20],[4,-10],[28,-18]],'#ab6942',4);
    rect(-9,-14,9,20,'#693f35');rect(11,-39,6,10,'#654635');
    for(let i=0;i<4;i++){
      at(-7,-66,1,()=>{
        line([[0,0],[0,-66]],'#704533',3.7);
        poly([[1,-14],[12,-19],[15,-63],[1,-66]],'#fff4cf');
        for(let j=21;j<66;j+=8)line([[1,-j],[13,-j]],'#ddae78',1);
        line([[0,-65],[15,-63],[12,-19]],'#bf8550',1.8);
      },t*.55+i*TAU/4);
    }
    oval(-7,-66,7,7,'#8d5036');oval(-9,-68,4,4,'#ffe0a4');
  });
}
function field(b,x,y,s,f){
  const {at,box,line}=b;
  at(x,y,s,()=>{
    box(0,0,34,26,2,'#b0793f','#916133','#815730');
    for(let n=-30;n<34;n+=6){
      const p=(v,h)=>iso(0,0,n,v,h);
      if(b.pal.snow)line([p(24,4),p(-24,4)],'#e4faff',6);
      if((n+30)/65>f*1.45){line([p(24,3),p(-24,3)],b.pal.snow?'#9fc2cb':'#82502d',3);continue;}
      line([p(24,4),p(-24,4)],'#e39a33',6);
      line([p(24,6),p(-24,6)],f>.27?'#ffce38':'#ce9639',4);
      for(let v=-23;v<25;v+=5){
        line([p(v,4),p(v,5+f*12)],'#fdb932',2.7);
        line([p(v,5+f*12),p(v,7+f*12)],'#fff28b',2.5);
      }
    }
    for(let s of [-1,1]){
      for(let v=-26;v<=30;v+=14)line([iso(0,0,34*s,v),iso(0,0,34*s,v,10)],'#955835',2.8);
      line([iso(0,0,34*s,-26,6),iso(0,0,34*s,28,6)],'#ffdf98',2.3);
    }
  });
}
function boat(b,x,y,s,t){
  b.at(x,y+Math.sin(t*2+x)*2,s,()=>{
    const {oval,poly,line,rect}=b;
    oval(0,5,34,7,'#09354442');
    poly([[-34,-3],[-15,8],[11,10],[33,0],[10,-8]],'#8a4d31');
    poly([[-34,-3],[3,1],[33,0],[22,8],[-15,8]],'#ff8955');
    line([[-34,-3],[3,2],[33,0]],'#fff4c5',2);
    rect(0,-47,2.5,46,'#7c4933');
    poly([[-2,-46],[-3,-7],[-30,-8]],'#fff9d5');poly([[4,-40],[25,-9],[5,-6]],'#ffbe64');
    poly([[-2,-46],[-3,-7],[-12,-7]],'#d3e6d3');
    b.flag(1,-41,.5,t);
    for(let i=0;i<4;i++)oval(30+i*14+((t*15)%14),6+Math.sin(i*3)*4,11-i*1.8,.8,'#e4fffbaa');
  });
}
function lighthouse(b,t,night) {
  b.at(442,-63,.94,()=>{
    const {oval,line,poly,grad,rect}=b;
    oval(1,15,64,25,'#8beadf73');oval(0,12,55,22,'#fff6cb');
    b.stone(-9,6,3.5);b.stone(25,10,1.7);b.stone(-37,13,1.4);
    oval(0,-13,34,12,'#83ab48');
    for(let i=0;i<4;i++){
      const d=17-i*1.7,v=-14-i*17;
      poly([[-d,v],[-d+1.7,v-18],[d-1.7,v-18],[d,v],[0,v+4]],i%2?grad(-d,0,d,0,'#ff8751','#e84f33','#b33830'):grad(-d,0,d,0,'#fff9d4','#ffe9bc','#ba8665'));
    }
    rect(-5,-29,7,17,'#5b3934');oval(0,-82,17,6,'#474858');rect(-9,-97,18,15,'#fff692');
    for(let i of [-9,0,9])rect(i,-97,2,16,'#524139');
    poly([[-16,-96],[0,-110],[16,-96],[0,-91]],'#eb4c32');b.flag(0,-107,.65,t);
    b.glow(0,-89,22,18,'#ffeb7399');
    if(night>.3)poly([[0,-90],[175,-100+40*Math.sin(t*.8)],[175,-40+40*Math.sin(t*.8)]],'#fff8ae42');
    line([[-12,-80],[0,-76],[14,-81]],'#323c4b',2.4);
  });
}
function deer(b,x,y,s,t,i){
  b.at(x,y,s,()=>{
    const {poly,line,rect,oval}=b;
    b.shade(0,0,14,4);
    for(let k=0;k<4;k++){
      let u=-8+(k%2)*13+Math.floor(k/2)*3;
      line([[u,-10],[u+Math.sin(t*4+k*3)*2,1]],'#643b24',2.2);
    }
    b.box(0,-9,8,4,7,i%3?'#e48a42':'#f9b551');
    poly([[-11,-10],[-16,-21],[-10,-23],[-5,-11]],'#c1753c');
    b.box(-14,-20,4,3,5,'#ffaf52');
    oval(-18,-23,1,1.3,'#251b23');
    rect(8,-10,4,4,'#fff4cf');
    if(i%3===1)for(let j of [-1,1]){
      line([[-13,-24],[-14+j*5,-29],[-14+j*6,-35]],'#6d472c',2);
      line([[-14+j*5,-30],[-13+j*9,-32]],'#6d472c',1.7);
    }
  });
}
export function valley(b,view) {
  const {t,seed,night,state,storm,world,frame,phase}=view;
  const {poly,line,grad,oval,pine,tree,stone,ctx,path}=b;
  const wild=world==='wild', snow=b.pal.snow||wild&&storm;
  const rng=randomFrom(seed), plants=randomFrom(seed+17);
  shore(b,t,snow);
  if(!wild)lighthouse(b,t,night);
  cliff(b,coast,38,wild);
  const green=wild?'#8cbe6c':'#a5cf51';
  poly(coast,b.pal.land?grad(-85,-135,68,156,...b.pal.land):snow?'#d0e6e0':grad(-100,-170,50,160,'#679953',green,state.stock<35?'#dac152':'#c1dc60'));
  ctx.save();path(coast,true);ctx.clip();
  for(let i=0;i<115;i++){
    let x=rng()*920-460,y=rng()*330-160;
    poly([[x,y],[x+33,y-19],[x+77,y+2],[x+33,y+22]],i%2?'#e2f76c16':'#256f4110');
  }
  b.specks(0,0,930,320,600,seed+279,snow?['#c9ecff','#efffff','#99bfca']:['#ffe863','#f9ffe2','#679842','#68993c']);
  if(view.env&&(view.dry||state.health<38)){
    for(let i=0;i<55;i++){
      const x=rng()*840-420,y=rng()*280-140;
      poly([[x,y],[x+29,y-12],[x+65,y+2],[x+21,y+13]],'#b872383d');
      line([[x,y],[x+7,y-7],[x+19,y-4],[x+26,y-7]],'#934a342e',1.3);
    }
  }
  if(view.env&&state.health>73){
    for(let i=0;i<44;i++)b.specks(rng()*775-380,rng()*220-110,28,15,10,i,['#f688a5','#ffffff','#ffdd47']);
  }
  if(!wild){
    const paths=[[[-351,16],[-247,48],[-142,15],[-56,46],[6,75],[122,30],[185,3],[293,42],[385,-6]],
      [[-285,-51],[-245,-5],[-142,15],[-89,-11]],[[-247,48],[-238,90],[-149,131],[-95,105]],[[122,30],[119,90],[215,116],[300,71]]];
    for(let pts of paths){line(pts,'#bcab58',14);line(pts,'#f0cd7e',11);line(pts,'#ffe2a266',7);}
  }
  ctx.restore();
  peak(b,17,-129,.87,true);peak(b,-196,-117,.79,wild);peak(b,-103,-120,1.11,true);
  peak(b,96,-119,.55,wild);
  const ledge=[[-184,-97],[-137,-122],[-69,-128],[-29,-139],[46,-115],[67,-80],[15,-69],[-14,-85],[-64,-87],[-107,-69],[-167,-72]];
  cliff(b,ledge,43,true);poly(ledge,snow?'#bde1dc':'#719954');
  poly([[-72,-120],[-50,-131],[-26,-130],[-18,-117],[-23,-106],[-60,-105]],'#3db5b8');
  for(let i=0;i<19;i++){
    let x=-174+i*11;
    if(x<-73||x>-16)pine(x,-98+Math.sin(i*23)*13,.52+plants()*.72,i%4,snow);
  }
  for(let i=0;i<10;i++){
    let side=i%2===1?-1:1;
    stone(-43+side*(31+plants()*21),-79+plants()*40,1+plants()*1.1);
  }
  river(b,t);
  // Sort the buildings, groves and moving characters along the camera axis.
  const items=[];
  const add=(y,f)=>items.push({y,f});
  function grove(x,y,w,h,n,scale=1){
    for(let i=0;i<n;i++){
      const dx=x+(plants()-.5)*w,dy=y+(plants()-.5)*h,z=scale*(.64+plants()*.7);
      const k=plants()>.75?2:i%2?1:3;
      add(dy,()=>i%5===2&&!snow?tree(dx,dy,z,wild?1:2):pine(dx,dy,z,k,snow));
    }
  }
  grove(-310,-74,81,43,15,1.06);grove(-199,-67,79,54,16,1.04);
  grove(-375,-13,51,52,11);grove(62,-64,80,56,18);grove(230,-81,118,40,22,1.1);
  grove(306,-41,78,36,13,.97);grove(-108,131,54,30,8,.78);
  grove(72,131,62,30,7,.7);grove(-381,37,45,29,5,.74);grove(349,43,51,32,9,.76);
  for(let [x,y,z] of [[-58,39,.72],[-96,52,.7],[15,121,.55],[56,80,.78],[-101,-31,1.05],[-423,26,.83],[58,-14,.64],[326,71,.74],[-318,70,.9],[143,113,.7]]){
    stone(x,y,z);stone(x+12,y+4,z*.45);
    add(y+3,()=>tree(x+6,y+4,z*1.18,Math.abs(x)%4));
  }
  if(wild){
    grove(-272,21,78,57,18,1.25);grove(148,-35,92,73,18,1.28);
    grove(-195,102,109,22,11,.92);grove(245,81,115,35,9,1.04);
    for(let i=0;i<Math.floor(state.build/2);i++)grove(105+(i%4)*54,89-Math.floor(i/4)*39,24,18,4,.65);
    const count=clamp(Math.ceil(state.people/view.start*13),0,55);
    if(view.env)for(let i=0;i<Math.floor(state.stock/10);i++)grove(-200+45*i,118-(i%3)*69,26,15,2,.56);
    for(let i=0;i<count;i++){
      const dir=i%2?1:-1;
      const x=dir*(120+plants()*148)+Math.cos(i+t*.32)*27,y=plants()*75+9+Math.sin(i+t*.32)*12;
      add(y,()=>deer(b,x,y,.68+i%4*.082,t+i,i));
    }
    for(let i=0;i<(view.env?Math.floor(state.stock/3):15);i++){
      const x=118+plants()*167,y=30+plants()*64;
      b.specks(x,y,33,16,11,i,['#ffde62','#ff6f37','#fff4db']);
    }
  }else{
    add(-8,()=>mill(b,151,-8,1.17,t));
    add(40,()=>field(b,210,28,1.15,state.stock/100));
    add(65,()=>field(b,285,50,.82,state.stock/100));
    add(92,()=>field(b,188,81,.82,state.stock/100));
    const buildings=[[-265,-34,1.08,0,true],[-166,-13,.95,3],[-320,15,.91,1],[-161,64,1.01,0],[-248,93,.85,2],[-313,64,.78,0],[250,-26,.81,0],[-106,12,.75,1],[95,79,.73,2],[-212,116,.72,0],[-345,-29,.76,3],[309,3,.72,1],[-189,30,.78,0],[118,117,.61,3],[15,-36,.69,0],[-362,45,.6,2],[206,-51,.72,1]];
    buildings.forEach(([x,y,z,k,hall],i)=>{
      const extra=view.env?clamp((state.people/view.start-1)*4,0,6):0;
      const a=i<5?1:clamp(state.structures+extra-(i-5),0,1);
      if(a)add(y,()=>cabin(b,x,y,z*a,k,t,night,hall,view.env&&!hall&&(state.health<34&&i%2===0||state.people===0)));
      if(view.env&&i===Math.floor(5+state.structures+extra)&&!a&&state.people>0){
        add(y,()=>{
          b.box(x,y,12,16,3,'#d69a66');
          for(let u of [-1,1])for(let d of [-1,1])b.box(...iso(x,y,u*12,d*16),1.3,1.3,17,'#bf7652');
          line([iso(x,y,-12,16,17),iso(x,y,12,16,17),iso(x,y,12,-16,17)],'#edc183',2.5);
        });
      }
    });
    if(view.env){
      for(let j=0;j<Math.floor(state.health/6);j++){
        const x=349-j*10,y=76+j*4;
        add(y+9,()=>b.box(x,y,5.4,4,12+(j%4===0?5:0),'#f4deae','#d19761','#ad8050'));
      }
      for(let j=0;j<Math.floor(state.stock/7.2);j++){
        const x=-91+14*(j%4),y=-3+6.3*(j%4);
        add(y,()=>b.box(x-22,y-12*Math.floor(j/4),6,6,10,'#ffcb69','#db9138','#ba6833'));
      }
      for(let [x,y] of [[-240,46],[-108,28],[-68,34],[45,87],[142,24],[222,127]]){
        add(y,()=>{line([[x,y],[x,y-15]],'#754c2b',2.8);b.rect(x-3,y-20,6,7,'#ffd560');b.lamp(x,y-17,22);});
      }
      b.lamp(144,-56,19);
    }
    add(61,()=>bridge(b,-13,61,1.12));
    for(const [x,y,k,s] of [[-327,39,2,1.13],[-228,1,1,.89],[-208,67,0,.79],[-110,81,1,.85],[-284,99,0,.94],[123,33,0,.94],[332,-9,1,.82],[195,-30,2,1.17],[263,97,1,.82]])add(y,()=>tree(x,y,s,k));
    // Moving workers travel along the paths to the selected activity.
    const count=clamp(Math.round(15*state.people/view.start*(1-night*.55)),0,49);
    for(let i=0;i<count;i++){
      const [x0,y0,x1,y1]=[[-327,24,-248,47],[-243,47,-147,16],[-132,17,48,81],[53,73,133,24],[183,1,333,44],[-239,63,-149,131],[113,40,117,104]][i%7];
      const aside=i%4,{x,y:flat,...gait}=stroll([x0,y0+aside],[x1,y1+aside],t*(.27+.05*(i%3))+i*4.1,1.2);
      const y=flat-(i%7===2?Math.sin((x-x0)/(x1-x0)*Math.PI)*11:0);
      // Everyone has an errand. Farm hands shoulder a hoe, others carry goods or wave.
      const carry=i%7===4||i%7===5?'tool':[null,'basket',null,'crate',null][i%5],hello=carry?0:clamp(Math.sin(t*.6+i*2.3)*5-4,0,1);
      add(y+11,()=>b.person(x,y,1.2,t+i,['#b5523a','#4d7896','#c9a24f','#d9cfae','#6d8a5c'][i%5],i%3===1,1,i,{...gait,carry,wave:hello,mood:state.health}));
    }
    add(180,()=>{
      for(let j=0;j<12;j++)b.box(224+j*6,133+j*3,3,13,5,'#d69961','#99613c','#7e4a2f');
      for(let j=0;j<4;j++)for(let d of [-1,1])b.box(224+j*22+d*11,134+j*11-d*5,2,2,14,'#ab734b');
      b.box(253,139,6,7,10,'#e2a459');b.box(268,147,5,5,9,'#edb065');
      b.flag(295,158,1,t);
    });
    if(view.env&&state.stock>76)boat(b,-122+Math.cos(t*.22)*37,241,.75,t+1);
    boat(b,-326+Math.sin(t*.17)*45,197+Math.sin(t*.29)*14,1.03,t);
    if(frame.events.some(e=>e.effect==='aid')){
      const x=318+320*(1-phase)**3,y=183+78*(1-phase)**3;
      boat(b,x,y,1.18,t);
      for(let i=0;i<3;i++)b.box(x+12+i*9,y+1+i*2,4,4,7,'#ffc177');
    }
    boat(b,342+Math.sin(t*.21+3)*41,203+Math.cos(t*.32)*14,.72,t+1);
  }
  items.sort((a,b)=>a.y-b.y).forEach(o=>o.f());
}
