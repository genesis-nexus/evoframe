import { grid,bake,stamp } from './raster.js';
import { props,grain } from './cast.js';

// Vectors are [x,y,z]. A frame holds unit axes: f forward, s to the left, u up.
export const add=(a,b,k=1)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k];
export const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
export const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const size3=a=>Math.sqrt(a[0]*a[0]+a[1]*a[1]+a[2]*a[2]);
export const unit=a=>{const l=size3(a)||1;return [a[0]/l,a[1]/l,a[2]/l];};
const mid=(a,b,k)=>[a[0]+(b[0]-a[0])*k,a[1]+(b[1]-a[1])*k,a[2]+(b[2]-a[2])*k];
const spin=(a,b,t)=>{const c=Math.cos(t),s=Math.sin(t);return [[a[0]*c+b[0]*s,a[1]*c+b[1]*s,a[2]*c+b[2]*s],[b[0]*c-a[0]*s,b[1]*c-a[1]*s,b[2]*c-a[2]*s]];};
// Yaw turns left, pitch bends forward, roll leans left.
export function turn({f,s,u},yaw=0,pitch=0,roll=0){
  if(yaw)[f,s]=spin(f,s,yaw);
  if(pitch)[u,f]=spin(u,f,pitch);
  if(roll)[u,s]=spin(u,s,roll);
  return {f,s,u};
}
export const world=(o,{f,s,u},[x,y,z])=>[o[0]+f[0]*x+s[0]*y+u[0]*z,o[1]+f[1]*x+s[1]*y+u[1]*z,o[2]+f[2]*x+s[2]*y+u[2]*z];
export const facing=a=>({f:[Math.cos(a),Math.sin(a),0],s:[-Math.sin(a),Math.cos(a),0],u:[0,0,1]});
// Two-bone inverse kinematics. Bone lengths hold even when the target is too far.
export function reach(root,target,l1,l2,pole){
  let d=add(target,root,-1),len=size3(d)||1e-6;
  const far=(l1+l2)*.9985,close=Math.abs(l1-l2)+.02,use=Math.min(far,Math.max(close,len));
  d=[d[0]/len,d[1]/len,d[2]/len];
  const end=add(root,d,use),a=(l1*l1-l2*l2+use*use)/(2*use),h=Math.sqrt(Math.max(0,l1*l1-a*a));
  const side=unit(add(pole,d,-dot(pole,d)));
  return {joint:add(add(root,d,a),side,h),end,bend:side};
}
const TAU=Math.PI*2;
// Rings are [center, front axis, axis, width, front depth, back depth, power, label].
function tube(rings,cols,mat,fold){
  const n=rings.length,cos=[],sin=[];
  for(let c=0;c<=cols;c++){const a=(c/cols-.5)*TAU;cos.push(Math.cos(a));sin.push(Math.sin(a));}
  let ring,o,f,t,p,label,last=-1,sx,sy,sz;
  grid(n,cols+1,mat,(r,c,out)=>{
    if(r!==last){
      last=r;ring=rings[r];[o,f,t]=ring;p=ring[6]??2;label=ring[7]??r/(n-1);
      sx=t[1]*f[2]-t[2]*f[1];sy=t[2]*f[0]-t[0]*f[2];sz=t[0]*f[1]-t[1]*f[0];
    }
    const a=(c/cols-.5)*TAU;let x=cos[c],y=sin[c];
    if(p!==2){x=Math.sign(x)*Math.abs(x)**(2/p);y=Math.sign(y)*Math.abs(y)**(2/p);}
    const more=fold?fold(a,label,r):0,k=x*((x>0?ring[4]:ring[5])+more),w=y*(ring[3]+more);
    out[0]=o[0]+f[0]*k+sx*w;out[1]=o[1]+f[1]*k+sy*w;out[2]=o[2]+f[2]*k+sz*w;
    out[3]=a;out[4]=label;out[5]=y;
  });
}
const lathe=(o,{f,u},list,cols,mat)=>tube(list.map(([z,r,b=r],i)=>[add(o,u,z),f,u,r,b,b,2,i/(list.length-1)]),cols,mat);
export function box(o,frame,[x,y,z],mat,round=5){
  const {f,u}=frame;
  tube([[-z,.02],[-z,1],[z,1],[z,.02]].map(([h,k])=>[add(o,u,h),f,u,y*k,x*k,x*k,round,h]),round>8?12:16,mat);
}
function rod(a,b,r,mat,cols=6,r2=r){
  const t=unit(add(b,a,-1)),f=unit(cross(t,Math.abs(t[2])<.9?[0,0,1]:[1,0,0]));
  tube([[a,f,t,r*.2,r*.2,r*.2],[a,f,t,r,r,r],[b,f,t,r2,r2,r2],[b,f,t,r2*.2,r2*.2,r2*.2]],cols,mat);
}
function cord(points,r,mat,cols=5,front){
  tube(points.map((p,i)=>{
    const t=unit(add(points[Math.min(points.length-1,i+1)],points[Math.max(0,i-1)],-1));
    const f=unit(cross(t,front||(Math.abs(t[2])<.85?[0,0,1]:[1,0,0])));
    const w=typeof r==='function'?r(i/(points.length-1)):r;return [p,f,t,w,w,w];
  }),cols,mat);
}
// Interpolates [position, ...values] rows with a smooth curve through the points.
function profile(rows,x){
  let i=1;while(i<rows.length-1&&rows[i][0]<x)i++;
  const a=rows[i-1],b=rows[i],k=Math.min(1,Math.max(0,(x-a[0])/(b[0]-a[0]))),e=rows[i-2]||a,g=rows[i+1]||b;
  return a.slice(1).map((v,j)=>{
    const w=b[j+1],m=(w-e[j+1])/(b[0]-e[0])*(b[0]-a[0]),n=(g[j+1]-v)/(g[0]-a[0])*(b[0]-a[0]),q=k*k,c=q*k;
    return v*(2*c-3*q+1)+m*(c-2*q+k)+w*(3*q-2*c)+n*(c-q);
  });
}

// ---- Head -----------------------------------------------------------------
// z, half width, front, back, ring offset and squareness, around the ear line.
const skull=[[-.12,.008,.010,.012,.056,2],[-.114,.026,.028,.036,.048,2.1],[-.102,.042,.043,.056,.039,2.2],[-.084,.0535,.058,.074,.028,2.35],
  [-.062,.0600,.0700,.084,.019,2.4],[-.038,.0655,.0785,.091,.011,2.35],[-.014,.0705,.0830,.096,.006,2.25],[.010,.0742,.0862,.099,.003,2.2],
  [.032,.0758,.0900,.100,.001,2.2],[.055,.0752,.0890,.099,0,2.15],[.076,.0690,.0790,.090,0,2.1],[.095,.0560,.0630,.074,0,2],[.109,.0370,.0420,.050,0,2],[.1185,.003,.004,.004,0,2]];
const bump=(x,m,s)=>Math.exp(-((x-m)**2)/(2*s*s));
function headPoint(a,z,look,out,grow=0){
  const [w,d,b,c,p]=profile(skull,z);
  let x=Math.cos(a),y=Math.sin(a);
  x=Math.sign(x)*Math.abs(x)**(2/p);y=Math.sign(y)*Math.abs(y)**(2/p);
  const slim=look.female?.955:1,jaw=z<-.03&&look.female?1-.09*Math.min(1,(-.03-z)/.05):1;
  let Y=y*(w*slim*jaw+grow),X=c+x*((x>0?d:b)+grow);
  if(!grow&&x>0){
    const ay=Math.abs(Y),m=look.female?.6:1;
    const ridge=z>-.0315?.0035+.0205*Math.max(0,(.016-z)/.0475)**1.25:.024*Math.max(0,1-(-.0315-z)/.009);
    const breadth=z>-.0315?.0062+.0052*Math.max(0,Math.min(1,(.012-z)/.04)):.0112;
    X+=ridge*(z<.02?1:Math.max(0,1-(z-.02)/.012))*Math.exp(-((ay/breadth)**2)*.9);
    X+=.0052*bump(ay,.0115,.0045)*bump(z,-.0325,.0052);
    X-=.0085*bump(ay,.03,.0105)*bump(z,.004,.0085);
    X+=.0034*bump(ay,.031,.0075)*bump(z,.0025,.0055);
    X+=.0042*m*bump(z,.0215,.0052)*bump(ay,.022,.018);
    X+=.0032*bump(ay,.043,.012)*bump(z,-.024,.011);
    X+=.0048*bump(ay,0,.0155)*(bump(z,-.0555,.0036)+1.15*bump(z,-.0675,.0042));
    X-=.0034*bump(ay,0,.021)*(bump(z,-.0612,.0021)+bump(z,-.0785,.0055));
    X+=.0052*bump(ay,0,.0135)*bump(z,-.099,.0095);
  }
  out[0]=X;out[1]=Y;out[2]=z;
}
// Columns gather around the face, rows around the eyes, nose and mouth.
function headGrid(look,mat,rows,cols,shape,span=1,top=.1185){
  const lines=[];
  for(let i=0;i<=rows;i++){
    const t=i/rows;lines.push(-.12+(.12+top)*(t+.055*Math.sin(TAU*t)*(shape?0:1)));
  }
  grid(rows+1,cols+1,mat,(r,c,out)=>{
    const t=c/cols*2-1,a=Math.PI*span*(shape?t:t*(.55+.45*t*t));
    if(shape)shape(a,lines[r],out);
    else{headPoint(a,lines[r],look,out);out[3]=out[0];out[4]=out[1];out[5]=out[2];}
  },span===1);
}
const hairline=[[0,.074],[.45,.074],[.85,.053],[1.12,.018],[1.3,-.004],[1.46,-.004],[1.62,.012],[1.85,.004],[2.15,-.05],[2.6,-.078],[Math.PI,-.082]];
const rampUp=(x,a,b)=>{x=Math.max(0,Math.min(1,(x-a)/(b-a)));return x*x*(3-2*x);};
const styles={
  //        crown  sides  front lift  swept  lumps  edge
  crop:   [.0145,.0050,.0075,.3,.0045,.013],
  side:   [.022,.0065,.021,1,.005,.014],
  fade:   [.013,.0022,.009,0,.003,.008],
  curls:  [.030,.021,.016,0,.011,.012],
  bob:    [.018,.017,.009,.55,.002,.014],
  long:   [.017,.015,.009,.65,.002,.014],
  bun:    [.011,.0085,.004,.3,.002,.008],
  topknot:[.013,.009,.005,.1,.004,.008]
};
function hairCap(look,mat,rows,cols){
  const style=styles[look.cut],[crown,sides,lift,swept,lumps,edge]=style;
  headGrid(look,mat,rows,cols,(a,z,out)=>{
    const front=Math.max(0,Math.cos(a)),fall=look.cut==='bob'||look.cut==='long';
    // Longer hair parts off center and frames the face. Short hair lifts off the brow.
    const away=Math.abs(a-.22),line=profile(hairline,Math.abs(a))[0]+(fall?(.012-.034*rampUp(away,.12,.75)*(1-rampUp(Math.abs(a),.8,1.15))):.002);
    const part=swept*Math.sin(a+.5)*front*.006;
    let t=sides+(crown-sides)*rampUp(z,.01,.085)+lift*front**2*rampUp(z,.045,.09);
    t+=lumps*(grain(Math.sin(a)*5+9,z*62+Math.cos(a)*4)+.55*grain(Math.sin(a)*11,z*130+Math.cos(a)*9));
    if(fall)t-=.007*Math.exp(-((a-.22)**2)/.012)*rampUp(z,.05,.09);
    // The shell dives below the scalp at the hairline and closes over the crown.
    const cover=rampUp(z-line-part,-.004,edge),top=rampUp(z,.07,.1185),d=t*(.55+.45*cover)*cover-.0055*(1-cover);
    headPoint(a,z,look,out,d*Math.sqrt(1-top*top*.9995)+(z>.1184?-.003:0));
    out[2]+=d*top;
    out[3]=a*1.4+(z>.05?out[1]*22:0);out[4]=z*3+out[0]*4;out[5]=0;
  });
}
function hairFall(look,mat,cols){
  // A single volume behind the face carries bobs and longer hair.
  const long=look.cut==='long';
  const rows=long?[[-.232,-.090,.040,.010,.018],[-.215,-.088,.066,.022,.032],[-.17,-.078,.079,.034,.040],[-.12,-.060,.086,.046,.050],[-.07,-.045,.091,.062,.064],[-.02,-.033,.0925,.062,.080],[.03,-.024,.090,.052,.089],[.07,-.018,.074,.04,.078],[.1,-.014,.03,.02,.03]]:
    [[-.108,-.036,.058,.040,.046],[-.1,-.036,.083,.062,.064],[-.07,-.034,.093,.072,.074],[-.03,-.030,.0955,.070,.084],[.02,-.024,.092,.056,.091],[.065,-.018,.077,.042,.082],[.1,-.014,.03,.02,.03]];
  tube(rows.map(([z,x,w,d,b])=>[[x,0,z],[1,0,0],[0,0,1],w,d,b,2.2,z*3]),cols,mat);
}
function bakeHead(kit,level){
  const {look,mat}=kit,rows=[9,17,30][level],cols=[9,18,34][level],extras=look.extras||[];
  const axes={f:[1,0,0],s:[0,1,0],u:[0,0,1]};
  return bake(()=>{
    headGrid(look,mat.face,rows,cols);
    if(level&&look.cut!=='scarf')for(const k of [-1,1]){
      const n=[4,5,10][level],m=[6,6,12][level];
      grid(n+1,m+1,mat.ear,(r,c,out)=>{
        const v=(r/n-.5)*Math.PI,a=c/m*TAU,q=Math.cos(v),x=Math.cos(a)*q*.0165,y=Math.sin(a)*q*.0085,z=Math.sin(v)*.031;
        out[0]=-.008+x-z*.22;out[1]=k*(.0765*(look.female?.955:1)+y-x*.35);out[2]=-.006+z+x*.1;
        if(k<0){out[0]=-.008+Math.cos(-a)*q*.0165-z*.22;out[1]=k*(.0765*(look.female?.955:1)+Math.sin(-a)*q*.0085-Math.cos(a)*q*.0165*.35);}
        out[3]=Math.sin(k<0?-a:a);out[4]=(x*x+z*z*.4)/.0002;out[5]=0;
      });
    }
    if(look.cut==='scarf'){
      headGrid(look,mat.scarf,rows,cols,(a,z,out)=>{
        const open=Math.abs(a)<1.02+z*1.4?rampUp(z,-.09,-.12)+rampUp(z,.047,.062):1,k=Math.min(1,open);
        const top=rampUp(z,.07,.1185);headPoint(a,z,look,out,(.0125*k-.006*(1-k)+.0022*Math.sin(z*52+a*2)*k)*Math.sqrt(1-top*top*.9995)+(z>.1184?-.003:0));
        out[2]+=.013*top;out[3]=a;out[4]=z*3;out[5]=0;
      });
      tube([[-.285,-.012,.105,.118,.085],[-.262,-.012,.142,.132,.112],[-.225,-.012,.132,.122,.106],[-.185,-.008,.1,.1,.095],[-.15,-.004,.079,.084,.086],[-.118,0,.072,.076,.092],[-.08,-.004,.074,.058,.098],[-.03,-.004,.078,.03,.105]].map(([z,x,w,d,b])=>[[x,0,z],[1,0,0],[0,0,1],w,d,b,2,z*3]),cols,mat.scarf);
    }else if(look.cut!=='helmet'){
      hairCap(look,mat.hair,rows,cols);
      if(look.cut==='bob'||look.cut==='long')hairFall(look,mat.hair,cols);
      if(look.cut==='bun'||look.cut==='topknot'){
        const top=look.cut==='topknot',o=top?[-.028,0,.137]:[-.108,0,.034],r=top?.036:.041;
        grid(9,13,mat.hair,(i,c,out)=>{
          const v=(i/8-.5)*Math.PI,a=c/12*TAU,q=r*(1+.09*Math.sin(a*2+v*4));
          out[0]=o[0]+Math.cos(a)*Math.cos(v)*q;out[1]=o[1]+Math.sin(a)*Math.cos(v)*q;out[2]=o[2]+Math.sin(v)*q*.92;out[3]=a+v*2;out[4]=v;out[5]=0;
        });
      }
    }
    if(level&&look.beard>.4)headGrid(look,mat.beard,rows*.6|0,cols*.6|0,(a,z,out)=>{
      const aa=Math.abs(a),y=Math.sin(aa)*.06;
      const chin=rampUp(-z,.044+.034*Math.exp(-((y/.024)**2)),.056+.034*Math.exp(-((y/.024)**2)));
      const tache=bump(z,-.047,.0042)*rampUp(.03-y,0,.006),burn=rampUp(aa,1.02,1.16)*rampUp(-z,-.004,.012);
      const k=Math.min(1,Math.max(chin,tache,burn))*rampUp(1.42-aa,0,.12);
      headPoint(a,z,look,out,(.0035+.0085*look.beard*rampUp(-z,.03,.09))*k-.006*(1-k)+.0022*k*grain(a*24,z*260));
      out[3]=a;out[4]=z*3;out[5]=0;
    },.47,.012);
    if(level<1&&!extras.includes('helmet'))return;
    if(extras.includes('glasses')){
      const r=level>1?.0019:.0026,turns=level>1?16:10;
      for(const k of [-1,1]){
        const ring=[];
        for(let i=0;i<=turns;i++){
          const a=i/turns*TAU,p=2.7,cx=Math.cos(a),sy=Math.sin(a);
          const Y=.0325+Math.sign(cx)*Math.abs(cx)**(2/p)*.0215,Z=.0005+Math.sign(sy)*Math.abs(sy)**(2/p)*.0165;
          ring.push([.1015-(Y-.012)*.24,k*Y,Z]);
        }
        cord(ring,r,mat.frame,level>1?5:4,[1,0,0]);
        cord([[.0915,k*.054,.007],[.062,k*.077,.008],[.0,k*.0805,.008],[-.014,k*.080,-.002]],r,mat.frame,4,[0,0,1]);
      }
      cord([[.1005,-.011,.003],[.1055,0,.006],[.1005,.011,.003]],r,mat.frame,4,[0,0,1]);
    }
    if(extras.includes('headphones')){
      const arc=[];for(let i=0;i<=12;i++){const a=i/12*Math.PI;arc.push([-.012,Math.cos(a)*.094,.012+Math.sin(a)*.128]);}
      cord(arc,.0066,mat.phones,6,[1,0,0]);
      for(const k of [-1,1])for(const [m,a,b,r] of [[mat.pad,.071,.088,.035],[mat.phones,.088,.103,.031]]){
        const t=[0,k,0];
        tube([[a,.3],[a,1],[b-.004,1],[b,.82],[b,.05]].map(([y,q])=>[[-.010,k*y,-.004],[1,0,0],t,r*q*1.12,r*q*.9,r*q*.9]),level>1?14:9,m);
      }
    }
    if(extras.includes('earrings'))for(const k of [-1,1])lathe([.002,k*.081,-.05],axes,[[0,.001],[.004,.0055],[.010,.0045],[.014,.001]],6,mat.gold);
    if(extras.includes('helmet')){
      const n=[8,12,18][level],m=[12,18,28][level];
      grid(n+1,m+1,(r,c)=>{
        const v=(r+.5)/n-.5,a=Math.abs((c+.5)/m*2-1);return a<.31&&v>-.24&&v<.21?mat.visor:mat.helmet;
      },(r,c,out)=>{
        const v=(r/n-.5)*Math.PI,a=(c/m-.5)*TAU,q=Math.cos(v);
        const glass=Math.abs(a)<1&&v>-.75&&v<.68?.006:0;
        out[0]=.004+Math.cos(a)*q*(.158+glass);out[1]=Math.sin(a)*q*.147;out[2]=.004+Math.sin(v)*(.158+glass);out[3]=a;out[4]=Math.sin(v)*.15;out[5]=0;
      });
      lathe([0,0,-.17],axes,[[0,.09],[.012,.122],[.034,.122],[.046,.095]],m,mat.pack);
    }
  });
}
function bakeHat(kit,level){
  const cols=[12,18,28][level];
  return bake(()=>{
    lathe([0,0,.058],{f:[1,0,0],u:[0,0,1]},[[-.026,.182,.19],[-.012,.15,.158],[.002,.112,.12],[.008,.094,.106],[.018,.092,.105],[.06,.084,.096],[.082,.062,.07],[.09,.003]],cols,kit.mat.straw);
    lathe([0,0,.066],{f:[1,0,0],u:[0,0,1]},[[0,.096,.108],[.018,.0945,.1065]],cols,kit.mat.band);
  });
}
const baked=new Map();
function rigid(kit,level,name,make){
  const key=kit.key+'|'+level+'|'+name;
  if(!baked.has(key))baked.set(key,make(kit,level));
  return baked.get(key);
}

// ---- Skeleton -------------------------------------------------------------
export const bones={thigh:.43,shin:.42,upper:.285,fore:.25};
// Height above the crotch, half width, front, back, for an average build.
const torso=[[0,.07,.055,.07],[.04,.135,.085,.108],[.09,.160,.098,.124],[.14,.162,.1,.114],[.2,.150,.1,.092],[.26,.146,.103,.087],[.33,.155,.110,.094],
  [.4,.168,.112,.102],[.46,.176,.112,.108],[.51,.174,.1,.105],[.548,.162,.086,.096],[.58,.130,.073,.088],[.606,.096,.063,.078],[.632,.064,.056,.066]];
export function skeleton(pose,look,heading){
  const [tall,broad]=look.build,base=facing(heading),o=[0,0,0];
  const place=p=>world(o,base,p);
  const lift=pose.seated?1:tall,hips=turn(base,...pose.hips),root=place([pose.root[0],pose.root[1],pose.root[2]*lift]);
  // The spine bends progressively from the pelvis to the top of the ribs.
  const [sy,sp,sr]=pose.spine,curve=[];
  let at=add(root,hips.u,-.11*tall);
  for(let i=0;i<=16;i++){
    const h=i/16*.64,k=rampUp(h,.08,.42),frame=turn(hips,sy*k,sp*k,sr*k);
    curve.push([at,frame]);at=add(at,frame.u,.04*tall);
  }
  const spine=h=>{
    const q=Math.min(15.999,Math.max(0,h/.04)),i=Math.floor(q),k=q-i;
    return [mid(curve[i][0],curve[i+1][0],k),k<.5?curve[i][1]:curve[i+1][1]];
  };
  const [ribs,chest]=spine(.53),neck=spine(.63)[0],[ny,np,nr]=pose.neck;
  const stem=turn(chest,ny*.4,np*.45,nr*.5),face=turn(chest,ny,np,nr);
  const skullAt=add(add(neck,stem.u,.077*tall),face.u,.078*tall);
  const head=add(skullAt,face.f,.008);
  const arms=[1,-1].map((k,i)=>{
    const h=pose.hands[i];let goal=place([h.at[0],h.at[1],h.at[2]*lift]);
    // A hand at the face follows the head, wherever the spine carries it.
    if(h.grab>0)goal=mid(goal,world(head,face,h.spot.map(v=>v*1.09*tall)),h.grab);
    const rise=Math.max(0,(goal[2]-ribs[2])*.12);
    const joint=add(add(add(ribs,chest.s,k*.166*broad),chest.u,-.006+rise-(pose.slump||0)*.018),chest.f,-.006+(h.push||0)*.04+(pose.slump||0)*.02);
    const pole=add(add(add([0,0,0],chest.u,-.6),chest.f,h.fore),chest.s,k*(.06+h.out));
    const {joint:elbow,end,bend}=reach(joint,goal,bones.upper*tall,bones.fore*tall,pole);
    const along=unit(add(end,elbow,-1)),aim=unit(add(along,unit(place(h.aim)),h.hold*2.2));
    let palm=place(h.palm);palm=unit(add(palm,aim,-dot(palm,aim)));
    return {side:k,shoulder:joint,elbow,wrist:end,bend,aim,palm,curl:h.curl,chest};
  });
  const legs=[1,-1].map((k,i)=>{
    const p=pose.feet[i],toe=facing(heading+p.yaw),flat=turn(toe,0,p.pitch);
    const hip=add(add(root,hips.s,k*.086*(look.female?1.03:1)),hips.u,-.03*tall),ankle=place([p.at[0],p.at[1],p.at[2]+(tall-1)*.08]);
    const pole=add(add(hips.f,toe.f,.6),hips.s,k*(p.out??.12));
    const {joint:knee,end}=reach(hip,ankle,bones.thigh*tall,bones.shin*tall,pole);
    return {side:k,hip,knee,ankle:end,foot:flat,toe:p.toe};
  });
  return {base,root,hips,spine,chest,ribs,neck,stem,face,head,arms,legs,tall};
}
// Points and tangents along a limb, rounded through the joint.
function limb(a,b,c,soft,ts){
  const l1=size3(add(b,a,-1)),l2=size3(add(c,b,-1)),all=l1+l2;
  const d1=unit(add(b,a,-1)),d2=unit(add(c,b,-1));
  let hinge=cross(d1,d2);if(size3(hinge)<.02)hinge=null;
  return ts.map(t=>{
    const x=t*all;
    if(x<l1-soft)return [add(a,d1,x),d1,hinge];
    if(x>l1+soft)return [add(b,d2,x-l1),d2,hinge];
    const k=(x-l1+soft)/(2*soft),p=add(b,d1,-soft),q=add(b,d2,soft);
    return [mid(mid(p,b,k),mid(b,q,k),k),unit(mid(d1,d2,k)),hinge];
  });
}
const sleeves={hoodie:[.012,1,.031],knit:[.010,1,.030],shirt:[.0085,.98,.029],blazer:[.0125,.97,.033],tee:[.011,.36,.05],tunic:[.012,.72,.043],suit:[.022,1.02,.042]};
const armShape=[[-.05,.036,.040],[-.02,.040,.044],[.03,.0485,.051],[.1,.0525,.054],[.2,.0475,.05],[.36,.0425,.046],[.5,.040,.041],[.58,.0415,.0405],[.72,.036,.035],[.9,.0275,.0245],[1.02,.0262,.0205]];
const legShape=[[-.1,.045,.055],[-.04,.066,.074],[.02,.077,.086],[.12,.080,.088],[.3,.0735,.077],[.44,.0605,.063],[.5,.056,.06],[.6,.0555,.0605],[.7,.054,.062],[.85,.041,.044],[.98,.035,.038]];
function sweep(points,mat,cols,size,front,cuts,fold){
  tube(points.map(([p,t,hinge],i)=>{
    let f=hinge?unit(cross(hinge,t)):front;f=unit(add(f,t,-dot(f,t)));
    const [w,d,b=d]=size(i);return [p,f,t,w,d,b,2.05,cuts[i]];
  }),cols,mat,fold);
}
function hand(arm,mat,level,size){
  const {wrist,aim,palm,side,curl}=arm;
  // Thumb side: right-handed for the left hand, mirrored for the right.
  const thumb=unit(cross(palm,aim)).map(v=>v*side),back=palm.map(v=>-v);
  const at=(x,y,z)=>world(wrist,{f:aim,s:thumb,u:palm},[x*size,y*size,z*size]);
  const cols=[6,8,10][level],bent=(d,a)=>{const c=Math.cos(a),s=Math.sin(a);return [d[0]*c+palm[0]*s,d[1]*c+palm[1]*s,d[2]*c+palm[2]*s];};
  const rows=[[-.012,.0255,.0195],[.008,.027,.0185],[.032,.036,.0175],[.06,.0405,.0155],[.084,.0395,.0135],[.092,.030,.0085]];
  if(level<1){
    const a=curl*1.1,cols=5,t1=bent(aim,a*.5),t2=bent(aim,a*1.4),p=at(.08,0,0),q=add(p,t1,.035*size);
    tube([[at(-.01,0,0),back,aim,.026,.02,.02],[p,back,t1,.040,.018,.018],[add(q,t2,.035*size),back,t2,.018,.008,.008]],cols,mat);
    return;
  }
  tube(rows.map(([x,w,d])=>[at(x,.002,0),back,aim,w*size,d*size,d*size,2.6]),cols,mat);
  const joints=level>1?3:2;
  for(let j=0;j<4;j++){
    const long=[.070,.078,.073,.057][j],r=[.0088,.0092,.0088,.0076][j]*size;
    let p=at(.082-(j===3?.006:0),.029-j*.0192,0),d=aim;
    const rings=[[add(p,aim,-.012*size),back,aim,r,r,r]];
    const c=curl*(1+.08*j)+[.0,.05,.09,.16][j]*(1-curl)+(arm.taps?.[j]||0);
    for(let k=0;k<joints;k++){
      const a=c*([.62,1.5,2.15][k]*(joints===2?1.15:1)),n=[0,1,2].map(i=>aim[i]*Math.sin(a)-palm[i]*Math.cos(a));
      d=bent(aim,a);
      p=add(p,d,long/joints*size);rings.push([p,n,d,r*(.97-k*.08),r*(.95-k*.09),r*(.95-k*.09)]);
    }
    const last=rings.at(-1);rings.push([add(last[0],last[2],r*.7),last[1],last[2],r*.35,r*.3,r*.3]);
    tube(rings,level>1?7:5,mat);
  }
  const t1=unit([0,1,2].map(i=>aim[i]*.62+thumb[i]*(.72-curl*.35)+palm[i]*(.25+curl*.5))),t2=unit([0,1,2].map(i=>aim[i]*.86+thumb[i]*(.25-curl*.5)+palm[i]*(.25+curl*.7)));
  const p0=at(.014,.018,.004),p1=add(p0,t1,.042*size),p2=add(p1,t2,.032*size);
  tube([[p0,back,t1,.0135*size,.0125*size,.0125*size],[p1,back,t1,.0112*size,.0105*size,.0105*size],[p2,back,t2,.0085*size,.0078*size,.0078*size],[add(p2,t2,.006*size),back,t2,.003*size,.003*size,.003*size]],level>1?7:5,mat);
}
function shoe(leg,mat,level,size){
  const {ankle,foot,toe}=leg,cols=[6,9,16][level];
  // Heel to toe: position, half width, height. The sole stays flat on the floor.
  const last=[[-.066,.010,.036],[-.062,.024,.060],[-.045,.033,.079],[-.01,.0365,.094],[.03,.0365,.093],[.065,.0395,.074],[.10,.0445,.058],[.135,.0445,.048],[.168,.0365,.041],[.184,.022,.031],[.19,.006,.018]].filter((_,i)=>[[0,2,5,8,10],[0,1,2,3,5,6,8,9,10]][level]?.includes(i)??true);
  const floor=-.08,ball=.105,bend=turn(foot,0,-toe),pivot=world(ankle,foot,[ball*size,0,floor+.004]);
  grid(last.length,cols+1,mat,(r,c,out)=>{
    const [x,w,h]=last[r],a=(c/cols-.5)*TAU,cz=Math.cos(a),y=-Math.sin(a);
    const z=cz>0?h*(.42+.58*Math.abs(cz)**.85):h*.42*(1-Math.min(1,Math.abs(cz)*1.9)),Y=Math.sign(y)*Math.abs(y)**.8*w;
    let p;
    if(x<=ball)p=world(ankle,foot,[x*size,Y*size,floor+z*size]);
    else p=world(pivot,bend,[(x-ball)*size,Y*size,z*size-.004]);
    out[0]=p[0];out[1]=p[1];out[2]=p[2];out[3]=a;out[4]=x;out[5]=z;
  });
}
// ---- Figure ---------------------------------------------------------------
export function figure(kit,sk,level,extra={}){
  const {look,mat}=kit,[,broad,waist,thick]=look.build,{tall}=sk;
  const suit=look.top==='suit',woman=look.female,cols=[8,16,24][level];
  const [gap,cut,wide]=sleeves[look.top];
  const girth=h=>{
    let [w,d,b]=profile(torso,h);
    const belly=bump(h,.22,.07),bust=bump(h,.4,.045),hip=bump(h,.09,.05);
    w*=1+(broad-1)*rampUp(h,.25,.45)+(waist-1)*belly+(woman?.05*hip-.07*bump(h,.25,.055):0);
    d*=1+(waist-1)*1.9*belly;d+=woman?.024*bust:.006*bump(h,.44,.05);b+=woman?.008*hip:0;
    return [w,d,b];
  };
  const trunk=(from,to,n,m,ease,flare=0,hang=false)=>{
    const rings=[];
    for(let i=0;i<=n;i++){
      const h=from+(to-from)*i/n,[p,f]=sk.spine(h),[w,d,b]=girth(hang?Math.max(h,.1):h),e=ease+flare*(1-rampUp(h,from,from+.09));
      rings.push([p,f.f,f.u,w+e,d+e,b+e,2.25,h-from]);
    }
    if(hang){const [p,f]=sk.spine(to+.004);rings.push([p,f.f,f.u,.04,.035,.04,2,to-from]);}
    // Cloth gathers above the belt and creases where the body bends.
    const seed=look.build[0]*97,soft=look.top==='blazer'?.55:look.top==='knit'?.7:1;
    tube(rings,cols,m,level&&hang?(a,t)=>soft*(1-rampUp(t,.4,.52))*(.012*grain(Math.sin(a)*1.3+t*4+seed,Math.cos(a)*1.3+t*13+seed)+.008*grain(Math.sin(a)*2.6-t*9,Math.cos(a)*2.2+t*30+seed)*(1-t)):null);
  };
  // Trousers, belt and legs.
  trunk(0,.17,[2,5,8][level],mat.legs,.004);
  if(level&&look.top==='shirt')trunk(.143,.163,1,mat.belt,.0115);
  const hem=look.top==='tunic'?-.035:look.top==='blazer'?.035:look.top==='shirt'?.157:.075;
  const loose=look.top==='hoodie'?.017:look.top==='blazer'?.0145:suit?.026:look.top==='shirt'?.009:.0115;
  trunk(hem,.632,[6,13,22][level],mat.top,loose,look.top==='tunic'?.042:look.top==='blazer'?.012:look.top==='shirt'?.003:.004,true);
  const legT=[[-.07,.1,.42,.56,.99],[-.08,-.01,.12,.3,.43,.5,.57,.72,.88,.95,.99],[-.08,-.04,0,.05,.12,.2,.28,.36,.42,.46,.5,.54,.58,.64,.72,.8,.87,.93,.97,.995]][level];
  for(const leg of sk.legs){
    const pts=limb(leg.hip,leg.knee,leg.ankle,.07,legT);
    const baggy=suit?.02:.0075;
    sweep(pts,mat.legs,[6,10,16][level],i=>{
      const t=legT[i];let [w,d]=profile(legShape,t);
      const hemW=.0505+(suit?.012:0);
      w=Math.max(w*thick+baggy,hemW*rampUp(t,.5,.75));d=Math.max(d*thick+baggy,(hemW+.006)*rampUp(t,.5,.75));
      return [w,d];
    },sk.hips.f,legT,level?(a,t)=>(.0045+.010*bump(t,.5,.09)+.012*bump(t,.96,.06)+.007*bump(t,.06,.07))*grain(Math.sin(a)*1.4+t*5+leg.side*3,Math.cos(a)*1.2+t*26+leg.side*5):null);
    shoe(leg,mat.shoe,level,tall*(woman?.9:1));
  }
  // Arms, cuffs and hands.
  const all=[-.02,.03,.09,.16,.24,.33,.42,.48,.53,.6,.7,.8,.9,.97,1.01],mids=[-.02,.03,.11,.25,.42,.5,.58,.75,.92,1.01],few=[-.02,.06,.44,.58,1.01],armT=[few,mids,all][level];
  for(const arm of sk.arms){
    const pts=limb(arm.shoulder,arm.elbow,arm.wrist,.05,armT);
    // Begin inside the shoulder so the sleeve grows out of the torso.
    const out=arm.chest.s.map(v=>v*arm.side),down=pts[1][1],round=(k,d,u)=>[add(add(arm.shoulder,out,d),arm.chest.u,u),unit(mid(out,down,k)),pts[1][2]];
    pts[0]=round(.12,-.066,.006);pts[1]=round(.5,-.014,.001);
    const slim=thick*(woman?.93:1),inner=i=>profile(armShape,armT[i]).map(v=>v*slim);
    const back=add(arm.bend.map(v=>-v),[0,0,0]);
    if(cut<.95)sweep(pts,mat.skin,[6,8,14][level],inner,back,armT);
    const ts=armT.filter(t=>t<cut-.02).concat(cut),sl=limb(arm.shoulder,arm.elbow,arm.wrist,.05,ts);sl[0]=pts[0];sl[1]=pts[1];
    sweep(sl,mat.sleeve,[6,10,16][level],i=>{
      const [w,d]=profile(armShape,ts[i]).map(v=>v*slim);
      const g=gap*rampUp(ts[i],-.05,.12);
      return [Math.max(w+g,wide*rampUp(ts[i],.5,.9)),Math.max(d+g,wide*rampUp(ts[i],.5,.9))];
    },back,ts,level?(a,t)=>(.004+.0095*bump(t,.52,.13)+.006*bump(t,.94,.08))*grain(Math.sin(a)*1.3+t*6+arm.side*4,Math.cos(a)*1.2+t*24+arm.side*7):null);
    if(level){
      const band=limb(arm.shoulder,arm.elbow,arm.wrist,.05,[cut-.045,cut-.04,cut+.004,cut+.006]),[w,d]=profile(armShape,cut).map(v=>v*slim);
      const g=Math.max(gap,wide-w)+.0022;
      sweep(band,mat.cuff,[8,10,16][level],i=>i===3?[w*.8,d*.8]:i===0?[w+g-.004,d+g-.004]:[w+g,d+g],back,[0,.3,.7,1]);
    }
    hand(arm,mat.hand,level,tall*(woman?.9:1)*1.04);
  }
  // Neck, collar and head.
  const under=add(sk.neck,sk.chest.u,-.05),f=sk.stem.f,skullBase=add(add(sk.head,sk.face.u,-.055*tall),sk.face.f,-.022);
  const nw=woman?.046:.055;
  tube([[under,sk.chest.f,sk.chest.u,nw*1.35,nw*1.15,nw*1.2],[sk.neck,f,sk.stem.u,nw*1.02,nw*.93,nw*1.02],[mid(sk.neck,skullBase,.55),f,sk.stem.u,nw*.94,nw*.9,nw*.98],[skullBase,f,sk.face.u,nw*.98,nw*1.05,nw]],[6,10,18][level],mat.skin);
  if(!suit&&look.cut!=='scarf'&&(level||look.top==='hoodie')){
    const base=add(sk.neck,sk.chest.u,-.028),cf=sk.chest.f,cu=sk.chest.u,lean=unit(add(cu,cf,.32));
    if(look.top==='shirt'||look.top==='blazer'){
      tube([[add(base,cu,.004),cf,lean,nw*1.42,nw*1.24,nw*1.24],[add(base,cu,.034),cf,lean,nw*1.2,nw*1.14,nw*1.14],[add(base,cu,.046),cf,lean,nw*1.24,nw*1.2,nw*1.16],[add(base,cu,.024),cf,lean,nw*1.52,nw*1.42,nw*1.32]],cols,mat.collar);
    }else if(look.top==='hoodie'){
      tube([[add(base,cf,-.012),cf,cu,.098,.07,.098],[add(add(base,cu,.026),cf,-.02),cf,lean,.094,.078,.108],[add(add(base,cu,.052),cf,-.022),cf,lean,.078,.074,.092],[add(add(base,cu,.044),cf,-.012),cf,lean,.062,.062,.068]],cols,mat.top);
    }else if(level)tube([[add(base,cu,.008),cf,cu,nw*1.36,nw*1.24,nw*1.24],[add(base,cu,.022),cf,cu,nw*1.24,nw*1.14,nw*1.14],[add(base,cu,.018),cf,cu,nw*1.05,nw,nw]],cols,mat.collar);
  }
  stamp(rigid(kit,level,'head',bakeHead),sk.head,sk.face,tall*1.09);
  if(extra.hat||look.hat)stamp(rigid(kit,level,'hat',bakeHat),sk.head,sk.face,tall*1.09);
  if((look.extras||[]).includes('lanyard')&&level){
    const spot=(h,y,lift)=>{const [p,q]=sk.spine(h),[,d]=girth(h);return add(add(add(p,q.f,d+loose+lift),q.s,y),[0,0,0]);};
    for(const k of [-1,1])cord([spot(.58,k*.062,-.016),spot(.52,k*.05,.003),spot(.42,k*.026,.005),spot(.33,k*.004,.005)],.0042,mat.lanyard,4);
    const [,q]=sk.spine(.3);box(spot(.295,0,.008),q,[.0025,.024,.034],mat.badge,8);
  }
  if(suit){
    const [p,q]=sk.spine(.36);
    box(add(p,q.f,-.19),q,[.075,.15,.2],mat.pack,6);
    for(const k of [-1,1])lathe(add(add(p,q.f,-.215),q.s,k*.075),{f:q.f,u:q.u},[[-.19,.01],[-.18,.052],[.2,.052],[.225,.01]],10,mat.helmet);
  }
  carry(kit,sk,extra.prop,level);
}
// Objects are attached to the hands, so they follow the gesture.
function carry(kit,sk,prop,level){
  if(!prop)return;
  const arm=sk.arms[prop.hand??1],grip=add(add(arm.wrist,arm.aim,.075),arm.palm,.04),cols=[8,12,18][level];
  if(prop.kind==='mug'){
    const u=unit(prop.up?world([0,0,0],sk.base,prop.up):[0,0,1]),f=unit(cross(u,arm.palm)),o=add(grip,u,-.05);
    lathe(o,{f,u},[[0,.004],[0,.034],[.012,.038],[.094,.040],[.096,.035],[.078,.033]],cols,props.mug);
    lathe(o,{f,u},[[.078,.033],[.079,.001]],cols,props.coffee);
  }else if(prop.kind==='phone'){
    const f=arm.palm,u=arm.aim,s=cross(u,f);
    box(add(add(arm.wrist,arm.aim,.09),arm.palm,.017),{f,s,u},[.0045,.034,.071],props.phone,6);
  }else if(prop.kind==='laptop'){
    const f=sk.chest.s,u=unit(add(sk.chest.u,sk.chest.f,.35)),s=cross(u,f);
    box(add(add(add(arm.wrist,arm.palm,.03),u,.03),sk.chest.f,.05),{f,s,u},[.009,.155,.108],props.laptop,8);
  }else if(prop.kind==='crate'||prop.kind==='basket'){
    const o=mid(sk.arms[0].wrist,sk.arms[1].wrist,.5),c=add(add(o,sk.chest.f,.09),[0,0,1],.05),fr=facing(Math.atan2(sk.base.f[1],sk.base.f[0]));
    if(prop.kind==='crate'){box(c,fr,[.13,.17,.1],props.crate,9);}
    else{lathe(add(c,[0,0,1],-.1),fr,[[0,.004],[0,.12],[.09,.165],[.14,.17],[.14,.15],[.1,.14],[.1,.002]],cols,kit.mat.straw);
      for(let i=0;i<5;i++)lathe(add(c,[Math.cos(i*2.4)*.075,Math.sin(i*2.4)*.075,.02+.01*(i%2)]),fr,[[-.045,.004],[-.03,.035],[0,.047],[.03,.036],[.045,.004]],8,kit.mat.lanyard);}
  }else if(prop.kind==='hammer'){
    // The handle leaves the fist upward and forward, so the head lands on the strike.
    const along=unit(add(arm.aim.map(v=>v*.9),cross(arm.aim,arm.palm),.5)),top=add(grip,along,.27);
    rod(add(grip,along,-.07),top,.014,props.wood,6);box(top,{f:unit(cross(along,sk.base.s)),s:sk.base.s,u:along},[.075,.026,.028],props.iron,6);
  }else if(prop.kind==='spear'){
    // Stands on the ground beside the foot, whatever the hand does.
    const foot=[grip[0],grip[1],.02],top=[grip[0],grip[1],2.12],f=facing(0);
    rod(foot,top,.014,props.wood,6);lathe(top,f,[[-.02,.002],[0,.03],[.05,.032],[.22,.002]],6,props.steel);
  }else if(prop.kind==='tool'){
    // Rests over the shoulder with the blade behind.
    const along=unit(add(sk.base.f.map(v=>-v*.84),[0,0,1],.55)),low=add(grip,along,-.3),top=add(grip,along,.92);
    rod(low,top,.013,props.wood,6);box(add(top,[0,0,1],-.05),turn(sk.base,0,-.5),[.014,.085,.08],props.iron,6);
  }
}
// ---- Chair ----------------------------------------------------------------
const seats=new Map();
export function chairMesh(level,swivel=0,recline=0,heading=0){
  const key=level;
  if(!seats.has(key)){
    const X=[1,0,0],Z=[0,0,1],ax={f:X,s:[0,1,0],u:Z};
    const base=bake(()=>{
      const wheel=level>1?9:6;
      for(let i=0;i<5;i++){
        const a=i*TAU/5+.4,p=[Math.cos(a)*.29,Math.sin(a)*.29,.068],w=[Math.cos(a)*.3,Math.sin(a)*.3,.03];
        rod([0,0,.105],p,.021,props.shell,6,.013);
        if(level)tube([[-.018,.3],[-.018,1],[.018,1],[.018,.3]].map(([y,k])=>[add(w,[-Math.sin(a),Math.cos(a),0],y),Z,[-Math.sin(a),Math.cos(a),0],.029*k,.029*k,.029*k]),wheel,props.rubber);
      }
      lathe([0,0,0],ax,[[.075,.01],[.08,.046],[.13,.042],[.14,.028],[.25,.028],[.25,.02],[.39,.02],[.4,.07],[.415,.1],[.42,.005]],level>1?12:6,props.steel);
    });
    const seat=bake(()=>{
      tube([[.408,.05,.05],[.412,.225,.22],[.43,.248,.245],[.458,.246,.245],[.474,.225,.225],[.476,.02,.02]].map(([z,w,d])=>[[.03,0,z],X,Z,w,d,d,3.4,z]),[8,14,24][level],props.seat);
      if(level)for(const k of [-1,1]){
        cord([[-.06,k*.235,.42],[-.05,k*.285,.44],[-.03,k*.29,.6],[.0,k*.285,.655]],.014,props.shell,6);
        tube([[-.10,.4],[-.095,.9],[0,1],[.11,.95],[.118,.4]].map(([x,q])=>[[x+.02,k*.282,.667],Z,X,.036*q,.016*q,.014*q,3]),8,props.shell);
      }
      cord([[-.12,0,.41],[-.26,0,.425],[-.305,0,.52],[-.30,0,.66]],.02,props.shell,6);
    });
    const back=bake(()=>{
      const n=[3,5,12][level],m=[4,6,16][level];
      const at=(r,c)=>{
        const v=r/n,y=(c/m*2-1),w=(.205+.03*Math.sin(v*Math.PI))*(v>.93?.9:1);
        return [-.245-.045*Math.sin(v*2.6+.2)*.9+.05*y*y-.03*v+.03,y*w,.57+v*.44];
      };
      grid(n+1,m+1,props.mesh,(r,c,out)=>{const p=at(r,c);out[0]=p[0];out[1]=p[1];out[2]=p[2];out[3]=c/m;out[4]=r/n;out[5]=0;},false);
      const rim=[];
      for(let c=0;c<=m;c++)rim.push(at(0,c));for(let r=1;r<=n;r++)rim.push(at(r,m));for(let c=m-1;c>=0;c--)rim.push(at(n,c));for(let r=n-1;r>=0;r--)rim.push(at(r,0));
      cord(rim,.0135,props.shell,level>1?5:4,[1,0,0]);
    });
    seats.set(key,[base,seat,back]);
  }
  const [base,seat,back]=seats.get(key),frame=facing(heading+swivel);
  stamp(base,[0,0,0],facing(heading+.2));stamp(seat,[0,0,0],frame);
  // The back hinges just under the seat.
  const tilt=turn(frame,0,-recline),hinge=world([0,0,0],frame,[-.2,0,.44]),o=world(hinge,tilt,[.2,0,-.44]);
  stamp(back,o,tilt);
}
