// Trees for the graphics card, where a camera that can come close shows their form. A pine
// is a trunk with whorls of drooping, ridged branches that shorten toward a leader, and a
// broadleaf tree a forked trunk under a crown of many small, uneven clumps of leaves. Both
// keep the colors, materials and sizes of the canvas player's trees, and lose detail with
// distance as they do.
import { chance,surface } from '../web/architect.js';
import { TAU } from '../web/art.js';
import { blob,boulder,canopy,needle,smooth } from '../web/landscape.js';

// Bark, darker and greyer than the timber of houses.
const bark=surface('plain','#5c4636',{grain:.45});

export function pine(m,a,b,z,s,color,seed=1,lod=0){
  const mat=needle(color),tall=(24+chance(seed,3)*9)*s,lean=[(chance(seed,7)-.5)*.07,(chance(seed,8)-.5)*.07],f=m.face(40*s,tall,z,seed);
  const tiers=lod===2?4:lod?7:11,arms=lod===2?7:lod?8:9,ridged=lod<2,at=h=>[a+lean[0]*(h-z),b+lean[1]*(h-z)];
  if(lod<2)m.bar([a,b,z-1],[...at(z+tall*.42),z+tall*.42],.85*s,bark,5);
  // A dark core keeps light from showing through between the branches.
  const core=(h0,h1,r0,sides)=>{const [x0,y0]=at(h0),[x1,y1]=at(h1),top=m.vertex([x1,y1,h1],[0,0,1],0,1);let last;for(let j=0;j<=sides;j++){const t=j/sides*TAU,c=Math.cos(t),n=Math.sin(t),v=m.vertex([x0+c*r0,y0+n*r0,h0],[c*.8,n*.8,.5],j/sides,0);if(j)m.tri(last,v,top,mat,f);last=v;}};
  core(z+tall*.2,z+tall*1.03,(lod?4.6:3.4)*s,lod===2?6:8);
  for(let i=0;i<tiers;i++){
    const k=i/tiers,h=z+tall*(.2+k*.76),r=7.6*s*Math.pow(1-k,.9)*(.86+chance(seed,i)*.28),droop=r*(lod===2?.26:.4+chance(i,seed)*.14),[cx,cy]=at(h),turn=chance(i+7,seed)*TAU;
    for(let j=0;j<arms;j++){
      const q=turn+j/arms*TAU+(chance(i*13+j,seed)-.5)*.5,c=Math.cos(q),n=Math.sin(q),len=r*(.78+chance(j*7+i,seed+2)*.4),w=len*(.3+chance(j,i+seed)*.08);
      const up=[c*.55,n*.55,.83],root=m.vertex([cx,cy,h+r*.42],up,0,0),tip=m.vertex([cx+c*len,cy+n*len,h-droop*len/r],[c*.7,n*.7,.4],1,1);
      const side=o=>m.vertex([cx+c*len*.52-n*w*o,cy+n*len*.52+c*w*o,h+r*.04],[c*.4-n*.5*o,n*.4+c*.5*o,.75],.5+o*.3,.5);
      const left=side(-1),right=side(1);
      if(ridged){const crest=m.vertex([cx+c*len*.5,cy+n*len*.5,h+r*.2],up,.5,.5);m.tri(root,left,crest,mat,f);m.tri(left,tip,crest,mat,f);m.tri(root,crest,right,mat,f);m.tri(crest,tip,right,mat,f);}
      else{m.tri(root,left,tip,mat,f);m.tri(root,tip,right,mat,f);}
    }
  }
}
export function broadleaf(m,a,b,z,s,color,seed=1,lod=0){
  const mat=canopy(color),crown=z+(lod===2?9.5:13.5)*s,wide=(lod===2?5.6:6.4)*s*(.9+chance(seed,4)*.25),deep=wide*.8;
  if(lod<2){m.bar([a,b,z-1],[a+s*.5,b,z+8.5*s],.95*s,bark,6);if(!lod)for(const q of [.6,2.5,4.4])m.bar([a+s*.45,b,z+7*s],[a+Math.cos(q+seed)*4.4*s,b+Math.sin(q+seed)*4.4*s,z+12.5*s],.45*s,bark,4);}
  // Clumps lie over the crown's outside, upper ones smaller, around a few inner ones.
  const count=lod===2?3:lod?7:18,grid=lod===2?[4,6]:lod?[5,7]:[6,9];
  for(let k=0;k<count;k++){
    const inner=k<Math.ceil(count/5),q=k*2.39996+seed,y=inner?0:(chance(k,seed+5)*1.7-.75),ring=inner?.25:Math.sqrt(Math.max(0,1-y*y*.55));
    const r=(inner?.62:.42+chance(seed,k)*.16)*wide*(1-Math.max(0,y)*.18);
    const x=a+Math.cos(q)*ring*wide*.7,y2=b+Math.sin(q)*ring*wide*.7,h=crown+y*deep*.62;
    blob(m,x,y2,h,r,r*(.9+chance(k,seed)*.2),r*.82,mat,grid,lod?.14:.16,seed*5+k);
    if(!inner)sprigs(m,x,y2,h,r,mat,seed*7+k,lod===2?4:lod?9:20);
  }
}
// Small leaf sprays all over a clump, so its outline and its light read as leaves and not as
// a smooth ball.
function sprigs(m,x,y,z,r,mat,seed,n){
  const f=m.face(r,r,z,seed);
  for(let i=0;i<n;i++){
    const t=chance(i,seed)*TAU,up=-.2+chance(seed,i)*1.15,ring=Math.sqrt(Math.max(0,1-up*up)),d=[Math.cos(t)*ring,Math.sin(t)*ring,up],s=r*(.42+chance(i+5,seed)*.3);
    const u=[-d[1],d[0],0].map(v=>v/Math.max(.2,ring)),v=[d[1]*u[2]-d[2]*u[1],d[2]*u[0]-d[0]*u[2],d[0]*u[1]-d[1]*u[0]],o=[x+d[0]*r*1.02,y+d[1]*r*1.02,z+d[2]*r*.86],tw=chance(i,seed+3)*TAU,c=Math.cos(tw),sn=Math.sin(tw);
    const corner=(p,q)=>{const e=p*c-q*sn,g=p*sn+q*c;return m.vertex([o[0]+(u[0]*e+v[0]*g)*s,o[1]+(u[1]*e+v[1]*g)*s,o[2]+(u[2]*e+v[2]*g)*s],d,p,q);};
    const n0=corner(-1,0),n1=corner(0,-.7),n2=corner(1,0),n3=corner(0,.7);m.tri(n0,n1,n2,mat,f);m.tri(n0,n2,n3,mat,f);
  }
}
// Woods, as in the canvas player, with these trees.
export function woods(m,cam,c,height,where,{count=400,seed=1,near=130,far=2600,wide=.8,mixed:share=.3,size=1,cover=null,lawn=null,green=null}={}){
  let n=0;for(let i=0;i<count;i++){
    const q=near*(far/near)**(((i+.5)/count)**.82),[a,b]=cam.floor((chance(i,seed)-.5)*2*(q*wide+30),q),k=where(a,b,q);if(!(chance(seed+3,i)<k))continue;
    const z=height(a,b),s=(.72+chance(i,seed+5)*.62)*size,lod=q<430?0:q<1050?1:2;
    // Toward the snow the woods thin to a tree line, and only pines climb that high.
    if(chance(seed+13,i)<smooth(135,200,z))continue;if(z<160&&chance(seed+9,i)<share)broadleaf(m,a,b,z,s*.9,c.leaves[i%3],i,Math.max(1,lod));else pine(m,a,b,z,s,c.needles[i%3],i,lod);n++;
  }
  // Ground cover only where the scene says open ground lies, away from its paths and buildings.
  if(cover)undergrowth(m,cam,c,height,{seed,open:cover,lawn,green});
  return n;
}
// Shrubs, tufts of grass, wildflowers and stones over the open ground between the woods,
// so that no slope below the snow lies bare. The herd's meadow keeps its grass and flowers
// but no shrubs or stones, and so do the foxes' trails, so the animals walk clear.
const blooms=['#f2c230','#e8693c','#f6f0e2','#c56ab8','#7fa2e6'].map(x=>surface('plain',x)),grassy=['#6f9a34','#83a83c','#5c8a2e'].map(x=>canopy(x)),shrubs=['#4f7a2c','#5f8a34','#3f6a2a','#7d8f38'].map(x=>canopy(x));
// Where the valley's foxes trot: centers and radii of their loops.
export const TRAILS=[[60,300,60],[400,120,55],[230,450,50]];
const herd=(a,b)=>a>30&&a<462&&b>24&&b<472||TRAILS.some(([x,y,r])=>Math.hypot(a-x,(b-y)/.8)<r+12);
export function undergrowth(m,cam,c,height,{count=3400,seed=1,near=170,far=1150,open=()=>true,lawn=null,green=null}={}){
  const f=m.face(4,2,0,seed),winter=!!c.light?.snow;
  // A green, [a, b, radius], gets points of its own, so a lawn round a village is dense.
  const extra=green?2400:0;
  for(let i=0;i<count+extra;i++){
    const g=i>=count,ang=chance(i,seed+41)*TAU,rr=green?Math.sqrt(chance(seed+42,i))*green[2]:0,
      q=g?Math.hypot(green[0]+Math.cos(ang)*rr-cam.eye[0],green[1]+Math.sin(ang)*rr-cam.eye[1]):near*(far/near)**chance(i,seed+21),
      [a,b]=g?[green[0]+Math.cos(ang)*rr,green[1]+Math.sin(ang)*rr]:cam.floor((chance(seed+22,i)-.5)*2*(q*.9+40),q),z=height(a,b);
    // Lawns, as round a village, take only grass and flowers; other open ground takes all.
    const low=lawn?.(a,b);if(z<1.4||z>150||!(low||open(a,b)))continue;
    const kind=low?.3+chance(i,seed+23)*.5:chance(i,seed+23),k=1+q/900;
    if(kind<.24&&!herd(a,b)){
      // A shrub: a few rough clumps of leaves around a low center.
      const n=3+Math.floor(chance(i,24)*3),r=(1.3+chance(i,25)*1.4)*k;
      for(let j=0;j<n;j++){const t=j*2.4+i,o=j?r*.9:0;blob(m,a+Math.cos(t)*o,b+Math.sin(t)*o,z+r*.75,r*(.75+chance(j,i)*.4),r*(.75+chance(i,j)*.4),r*.7,shrubs[(i+j)%4],[3,5],.3,i*7+j);}
    }else if(kind<.3&&!herd(a,b)){boulder(m,a,b,z,(1.2+chance(i,26)**2*4)*k,c.rock,i);}
    else if(kind<.72){
      // A tuft of grass: blades that lean out from one root.
      const tall=(2.2+chance(i,27)*1.8)*k*(low?.6:1),mat=grassy[i%3];
      for(let j=0;j<7;j++){const t=j/7*TAU+i,lean=.5+chance(j,i)*.6,w=.32*k,base=[a+Math.cos(t)*.4*k,b+Math.sin(t)*.4*k],n=[Math.cos(t)*.5,Math.sin(t)*.5,.85];
        const p0=m.vertex([base[0]-Math.sin(t)*w,base[1]+Math.cos(t)*w,z],n,0,0),p1=m.vertex([base[0]+Math.sin(t)*w,base[1]-Math.cos(t)*w,z],n,1,0),tip=m.vertex([base[0]+Math.cos(t)*lean*tall*.6,base[1]+Math.sin(t)*lean*tall*.6,z+tall],n,.5,1);m.tri(p0,p1,tip,mat,f);m.tri(p1,p0,tip,mat,f);}
    }else if(!winter){
      // Wildflowers: small heads of one color on short stems.
      const mat=blooms[Math.floor(chance(i,28)*blooms.length)],n=4+Math.floor(chance(i,29)*4);
      for(let j=0;j<n;j++){const x=a+(chance(j,i+3)-.5)*3.4*k,y=b+(chance(i+3,j)-.5)*3.4*k,h=z+(1+chance(j,i)*.9)*k,s=.42*k;
        for(const t of [0,Math.PI/2]){const u=[Math.cos(t)*s,Math.sin(t)*s],p0=m.vertex([x-u[0],y-u[1],h],[0,0,1],0,0),p1=m.vertex([x,y,h+s*.8],[0,0,1],.5,1),p2=m.vertex([x+u[0],y+u[1],h],[0,0,1],1,0),p3=m.vertex([x,y,h-s*.8],[0,0,1],.5,0);m.tri(p0,p2,p1,mat,f);m.tri(p2,p0,p1,mat,f);m.tri(p0,p3,p2,mat,f);m.tri(p2,p3,p0,mat,f);}}
    }
  }
}
