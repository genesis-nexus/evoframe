import { S,W,chance,noise,paintS,rgb,surface,tone } from './architect.js';
import { M } from './blocks.js';
import { SPAN,REACH,skyPictures } from './climate.js';
import { picturePaper } from './cityscape.js';
import { TAU } from './art.js';
import { alpha,hash } from './skyline.js';
import { mix } from './district.js';
import { randomFrom,clamp } from '../src/scenario.js';

// Ground, water, trees and sky for scenes that run to the horizon.
export const smooth=(a,b,x)=>{const k=clamp((x-a)/(b-a),0,1);return k*k*(3-2*k);};
export const fbm=(x,y,n=4)=>{let s=0,a=.5;for(let k=0;k<n;k++){s+=a*noise(x+k*19,y+k*7);x*=2.03;y*=2.03;a*=.5;}return s;};
export const ridge=(x,y,n=5)=>{let s=0,a=.5,w=1;for(let k=0;k<n;k++){const r=1-Math.abs(2*noise(x+k*13,y+k*29)-1);s+=a*r*r*w;w=clamp(r*1.6,0,1);x*=2.07;y*=2.07;a*=.5;}return s;};
// Mountains as [a, b, height, radius]. Their flanks are cut by gullies.
export const peaks=(list,seed=1)=>(a,b)=>{let h=0;for(const [x,y,tall,r] of list){const dx=a-x,dy=(b-y)*1.1,far=dx*dx+dy*dy;if(far<r*r){const d=Math.sqrt(far)/r;const k=(1-d)**1.25,c=ridge(a/r*2.3+seed+x,b/r*2.3+y);h=Math.max(h,tall*k*(.62+.85*c));}}return h;};
// Dry mud breaks into plates. Returns how close a point lies to a crack, from 0 to 1.
export function crack(a,b,size=6){
  const x=a/size,y=b/size,i=Math.floor(x),j=Math.floor(y);let f=9,g=9;
  for(let v=-1;v<2;v++)for(let u=-1;u<2;u++){const dx=i+u+.15+.7*chance((i+u)*1.7,(j+v)*2.3)-x,dy=j+v+.15+.7*chance((j+v)*1.3,(i+u)*2.9)-y,d=dx*dx+dy*dy;if(d<f){g=f;f=d;}else if(d<g)g=d;}
  return smooth(.17,.03,Math.sqrt(g)-Math.sqrt(f));
}
const mixed=[0,0,0],blend=(a,b,k)=>{for(let i=0;i<3;i++)mixed[i]=a[i]+(b[i]-a[i])*k;return mixed;};
// Living ground. Slope, height and a slow noise decide between grass, soil, rock and
// snow. `mark` may paint paths or fields on top, `tall` is the height of the snow line.
// Low ground turns to beach, except where `green` says otherwise.
export function soil(c,{mark,tall=400,seed=1,green}={}){
  const [grass,meadow,earth,rock,sand]=[c.grass,c.meadow,c.soil,c.rock,c.sand].map(rgb),bright=[.86,.9,.95],own=surface('ground',c.grass,{paint(u,v,L,H,base,s,o,a,b,z){
    const near=clamp(1.25-W.far/1500,0,1),n=fbm(a*.011+seed,b*.011,3),f=near?noise(a*.7,b*.7):.5,g=near?chance(a*2.4,b*2.4):.5,slope=W.nz,patch=noise(a*.05+9,b*.05);
    blend(grass,meadow,smooth(.36,.66,n+(patch-.5)*.3));let k=.8+.3*(f-.5)*near+.34*(patch-.5)+.18*(g-.5)*near;
    const cliff=smooth(.88,.7,slope+(f-.5)*.1+(ridge(a*.013,b*.013,3)-.45)*.16),shore=green?.(a,b)?0:smooth(3.6,1.2,z+(patch-.5)*2),dirt=smooth(.62,.76,noise(a*.034+40,b*.034)+(f-.5)*.12*near)*(c.stars===1?.22:c.dry?.9:.42);
    let R=mixed[0],G=mixed[1],B=mixed[2];const to=(q,w)=>{R+=(q[0]-R)*w;G+=(q[1]-G)*w;B+=(q[2]-B)*w;};
    if(c.barren){to(sand,smooth(.5,.72,fbm(a*.006+3,b*.02+seed,3))*.7);if(c.stars!==1){const ripple=Math.sin((b*.32+noise(a*.03,b*.03)*9))*near;S.nv=ripple*.16;}}
    to(earth,dirt);to(sand,shore*(1-cliff));
    if(c.cracked&&near>.25&&cliff<.4){const dry=smooth(.46,.62,noise(a*.018+7,b*.018)+(f-.5)*.12)*(near-.25)*1.33;if(dry>.03){to([.42,.31,.2],dry*.55);k*=1-crack(a,b)*.62*dry;}}
    if(cliff>0){const crag=ridge(a*.021+z*.008,b*.021-z*.011,4),strata=.5+.5*noise(a*.016,z*.09+noise(a*.02,b*.02)*3)+.7*(crag-.35);to([rock[0]*strata,rock[1]*strata,rock[2]*strata],cliff);const cut=(c.stars===1?1.1:3.4)*cliff;S.nu+=(crag-ridge(a*.021+z*.008+.09,b*.021-z*.011,4))*cut;S.nv+=(crag-ridge(a*.021+z*.008,b*.021-z*.011+.09,4))*cut;}
    const white=c.snowline>=2?0:smooth(tall*c.snowline-40,tall*c.snowline+60,z+(patch-.5)*90)*smooth(.6,.8,slope+(ridge(a*.017,b*.017,3)-.4)*.22);if(white>0&&!c.light.snow){to(bright,white);k+=(1-k)*white;}
    mark?.(a,b,z,near,to);S.r=R*k;S.g=G*k;S.b=B*k;
    if(near>.1&&!c.barren&&cliff<.5){S.nu+=(f-.5)*.5*near;S.nv+=(chance(b*2.1,a*2.1)-.5)*.45*near;if(g>.9945&&shore<.1&&dirt<.1&&!c.light.snow)paintS(c.petals?[.8,.45,.55]:patch>.5?[.8,.62,.14]:[.72,.7,.66],.9);}
  }});
  own.even=true;
  own.tone=(a,b,z)=>{const n=fbm(a*.011+seed,b*.011,2);blend(grass,meadow,smooth(.36,.66,n));if(c.light.snow||c.snowline<2&&z>tall*c.snowline)return bright;return z>90?[rock[0],rock[1],rock[2]]:[mixed[0],mixed[1],mixed[2]];};
  return own;
}
// Water with a mirrored shore. `depth` tells how deep it is at a floor point.
export function water(c,depth,{calm=1,tint,drain}={}){
  // Storms roughen the water, floods carry silt out to it, and a drought lowers it.
  calm*=1-.65*(c.rough||0);const silt=c.flood?rgb(c.mud[1]):null,low=c.drain?(a,b)=>(typeof drain==='function'?drain(a,b):drain||0)*c.drain:null,bed=rgb(c.barren?c.sand:'#b59468');
  const deep=rgb(tint?.[0]||c.deep),shallow=rgb(tint?.[1]||c.shallow),mat=surface('water',c.deep,{paint(u,v,L,H,base,s,o,a,b){
    let d=depth(a,b);if(low){d-=low(a,b);if(d<.05){const n=noise(a*.05,b*.05),wet=smooth(-2.2,0,d),e=(.72+.4*n)*(1-.45*wet)*(1-.6*crack(a,b,7));paintS(bed,e);S.nu=(noise(a*.9,b*.9)-.5)*.3;S.gloss=wet*.5;return;}}
    const k=1-Math.exp(-Math.max(0,d)/2.6),near=clamp(1-W.far/2600,.05,1),rough=(1-calm)*.5+.12;
    blend(shallow,deep,k);paintS(mixed,(.42+.4*(1-k))*(.9+.2*noise(a*.02,b*.05)));S.mirror=.92*smooth(-.4,1.4,d);
    S.nu=((noise(a*.16,b*.5)-.5)*.12+(noise(a*.7,b*1.7)-.5)*.08*near)*rough*near*2;S.nv=((noise(a*.13+9,b*.42)-.5)*.16+(noise(a*.6+7,b*1.9)-.5)*.1*near)*rough*near*2;
    if(silt){const w=.3+.4*noise(a*.008+5,b*.014);S.r+=(silt[0]*.7-S.r)*w;S.g+=(silt[1]*.7-S.g)*w;S.b+=(silt[2]*.7-S.b)*w;}
    if(c.rough>.55&&!c.light.snow){const cap=noise(a*.055+noise(b*.02,a*.02)*3,b*.17),from=.8-.14*c.rough;if(cap>from){const w=Math.min(.8,(cap-from)*5)*near*noise(a*.5,b*.9);S.r+=(.8-S.r)*w;S.g+=(.85-S.g)*w;S.b+=(.88-S.b)*w;S.mirror*=1-w;}}
    const foam=smooth(1.15,.15,d+(noise(a*.22,b*.22)-.5)*1.5)+.75*smooth(.26,.0,Math.abs(d-2.1-noise(a*.05,b*.05)*1.4))*smooth(.42,.62,noise(a*.12,b*.12));
    if(foam>.02&&!c.light.snow){const w=Math.min(1,foam)*(1-calm*.55);S.r+=(.82-S.r)*w;S.g+=(.86-S.g)*w;S.b+=(.86-S.b)*w;S.mirror*=1-w;}
  }});mat.even=true;return mat;
}
// A mesh that is fine near the eye and coarse far away. `skip` drops cells.
export function sheet(m,cam,height,mat,{near=120,far=26000,cols=128,wide=.86,ratio=1.021,step,skip}={}){
  const rows=[];for(let d=near,s=ratio;d<far;d*=s,s=step?step(d):d>5200?1.4:d>900?1+(ratio-1)*1.45:ratio)rows.push(d);rows.push(far);
  const f=m.face(1,1,0,1),pts=rows.map(d=>Array.from({length:cols+1},(_,i)=>{const [a,b]=cam.floor((i/cols-.5)*2*(d*wide+46),d);return [a,b,height(a,b)];})),id=pts.map(r=>r.map(()=>-1));
  const at=(j,i)=>{if(id[j][i]<0){const [a,b,z]=pts[j][i],e=Math.max(1.2,rows[j]*.004),gx=(height(a+e,b)-height(a-e,b))/(2*e),gy=(height(a,b+e)-height(a,b-e))/(2*e),l=Math.hypot(gx,gy,1);id[j][i]=m.vertex([a,b,z],[-gx/l,-gy/l,1/l],a,b);}return id[j][i];};
  for(let j=1;j<rows.length;j++)for(let i=0;i<cols;i++){
    const q=[pts[j][i],pts[j][i+1],pts[j-1][i+1],pts[j-1][i]];if(skip&&skip(q))continue;
    m.tri(at(j,i),at(j,i+1),at(j-1,i+1),mat,f);m.tri(at(j,i),at(j-1,i+1),at(j-1,i),mat,f);
  }
}
// ---- Trees -----------------------------------------------------------------
const coats=new Map(),coat=(kind,color,more)=>{const key=kind+color;if(!coats.has(key))coats.set(key,surface(kind,color,more));return coats.get(key);};
export const needle=color=>coat('needle',color,{paint(u,v,L,H,base,s,o,a,b,z){const n=noise(a*1.7+z,b*1.7),k=noise(a*.5+z*.6,b*.5);paintS(o.wall,.5+.62*n+.34*(k-.5));S.nu=(n-.5)*.9;S.nv=(noise(b*2.1,a*2.1+z)-.5)*.9;S.occ=.55+.45*Math.min(1,v/Math.max(1,H)*1.5);}});
export const canopy=color=>coat('canopy',color,{paint(u,v,L,H,base,s,o,a,b,z){const n=noise(a*1.5+z*1.1,b*1.5-z*.7),q=noise(a*3.4-z,b*3.4+z*2),k=noise(a*.28,b*.28+z*.2);paintS(o.wall,.44+.5*n+.36*q+.42*(k-.5));S.nu=(n-.5)*1.2+(q-.5)*.8;S.nv=(noise(b*1.7+z,a*1.7)-.5)*1.3;S.occ=.5+.3*n+.25*q;}});
// `lod` 0 is a full tree, 1 a simple one, 2 a shape for distant woods.
export function pine(m,a,b,z,s,color,seed=1,lod=0){
  const mat=needle(color),tall=(24+chance(seed,3)*9)*s,tiers=lod===2?1:lod?4:7,sides=lod===2?6:lod?8:16;
  if(lod<2)m.bar([a,b,z-1],[a,b,z+tall*.3],.9*s,M.timber,5);
  for(let i=0;i<tiers;i++){
    const k=i/tiers,low=z+tall*(.14+k*.76),high=z+tall*Math.min(1,.14+(k+1.55/tiers)*.86),r=(7.4*(1-k*.86)+chance(seed,i)*.8)*s,q=chance(i,seed)*6,f=m.face(r*6,high-low,z,seed),tip=m.vertex([a,b,high],[0,0,1],0,high-low);let last;
    for(let j=0;j<=sides;j++){const t=(j%sides)/sides*TAU+q,e=j%2&&lod<2?(lod?.76:.7+chance(j,seed+i)*.12):1,c=Math.cos(t),n=Math.sin(t),v=m.vertex([a+c*r*e,b+n*r*e,low-(lod?0:(1-e)*-2*s)],[c*.8,n*.8,.6],j*r*6/sides,0);if(j)m.tri(last,v,tip,mat,f);last=v;}
  }
}
export function broadleaf(m,a,b,z,s,color,seed=1,lod=0){
  const mat=canopy(color);
  if(!lod){
    m.bar([a,b,z-1],[a+s*.6,b,z+9*s],1*s,M.timber,7);for(const q of [.6,2.5,4.4])m.bar([a+s*.5,b,z+7*s],[a+Math.cos(q+seed)*4.6*s,b+Math.sin(q+seed)*4.6*s,z+12*s],.5*s,M.timber,5);
    for(let k=0;k<9;k++){const q=k*2.4+seed,o=k<5?5.4:k<8?3:0,r=(k<5?4.5:k<8?4.3:4.4)*(.86+chance(seed,k)*.32)*s;blob(m,a+Math.cos(q)*o*s,b+Math.sin(q)*o*s,z+(k<5?12.4:k<8?16.8:20)*s+chance(k,seed)*1.4*s,r,r,r*.84,mat,[7,11],.15,seed*3+k);}return;
  }
  const n=lod===2?1:2;if(lod<2)m.bar([a,b,z-1],[a,b,z+8*s],.8*s,M.timber,4);
  for(let k=0;k<n;k++){const r=(k?5.6:7.6)*s,x=a+(k?Math.cos(seed)*4*s:0),y=b+(k?Math.sin(seed)*4*s:0),c=z+(lod===2?8:k?11:14)*s;blob(m,x,y,c,r,r,r*.86,mat,lod===2?[4,6]:[5,8],.16,seed+k);}
}
export function blob(m,a,b,z,x,y,h,mat,[rows,cols]=[7,12],rough=0,seed=1){
  const f=m.face(x*3,h*2,z,seed),grid=[];for(let i=0;i<=rows;i++){const p=i/rows*Math.PI,row=[];for(let j=0;j<=cols;j++){const t=j/cols*TAU,n=[Math.sin(p)*Math.cos(t),Math.sin(p)*Math.sin(t),-Math.cos(p)],e=1+rough*(chance(i*3+seed,(j%cols)*5)-.5)*2;row.push(m.vertex([a+n[0]*x*e,b+n[1]*y*e,z+n[2]*h*e],n,j,i*h*2/rows));}grid.push(row);}
  for(let i=0;i<rows;i++)for(let j=0;j<cols;j++){m.tri(grid[i][j],grid[i][j+1],grid[i+1][j+1],mat,f);m.tri(grid[i][j],grid[i+1][j+1],grid[i+1][j],mat,f);}
}
// Woods: places a tree wherever `where` allows it. Detail follows the distance.
export function woods(m,cam,c,height,where,{count=400,seed=1,near=130,far=2600,wide=.8,mixed:share=.3,size=1}={}){
  let n=0;for(let i=0;i<count;i++){
    const q=near*(far/near)**(((i+.5)/count)**.82),[a,b]=cam.floor((chance(i,seed)-.5)*2*(q*wide+30),q),k=where(a,b,q);if(!(chance(seed+3,i)<k))continue;
    const z=height(a,b),s=(.72+chance(i,seed+5)*.62)*size,lod=q<430?0:q<1050?1:2;if(chance(seed+9,i)<share)broadleaf(m,a,b,z,s*.9,c.leaves[i%3],i,Math.max(1,lod));else pine(m,a,b,z,s,c.needles[i%3],i,lod);n++;
  }
  return n;
}
export function boulder(m,a,b,z,s,color,seed=1){blob(m,a,b,z,s*(1+chance(seed,1)*.6),s*(.8+chance(seed,2)*.6),s*(.6+chance(seed,3)*.4),coat('stoneface',color,{paint(u,v,L,H,base,q,o,x,y,h){const n=noise(x*.6+h,y*.6),k=noise(x*2.2,y*2.2+h);paintS(o.wall,.62+.5*n+.2*(k-.5));S.nu=(n-.5)*.8;S.nv=(k-.5)*.6;}}),[5,8],.3,seed);}
// ---- Sky -------------------------------------------------------------------
const skies=new Map(),horizons=new Map();
// Paints a sky within the time given. It is finished once `work` is gone.
export function skyFor(ctx,c,cam,budget){
  const key=c.key+'|'+cam.focal,start=performance.now();
  if(!skies.has(key)){if(skies.size>5)skies.delete(skies.keys().next().value);skies.set(key,{work:skyPictures(c,cam.focal)});}
  const s=skies.get(key);
  while(s.work){const r=s.work.next();if(r.done){const {air,clouds,W:x,H:y,w:X,h:Y}=r.value;s.air=air.map(p=>picturePaper(ctx,x,y,p));s.clouds=clouds?.map(p=>picturePaper(ctx,X,Y,p));s.work=null;}else if(budget!==undefined&&performance.now()-start>budget)break;}
  return s;
}
export function heavens(b,v,w,h,c,cam,night,extra){
  // The sky belongs to the land in view, which may still be that of the last season.
  c=v.shown||c;
  const {ctx,rect,oval,grad}=b,{t}=v,top=cam.horizon-REACH*cam.focal;let s=skyFor(ctx,c,cam,v.budget);
  if(s.work){v.pending=true;const last=horizons.get(cam);if(last){s=last.s;c=last.c;}}else horizons.set(cam,{s,c});
  const flat=a=>mix(a[0],a[1],night),hex=q=>'#'+q.map(x=>tone(x).toString(16).padStart(2,'0')).join('');
  rect(-w,-h,2*w,2*h,flat([hex(c.low),hex(c.night)]));if(!s.air)return;
  ctx.save();ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
  const lay=(pair,x,y,W,H)=>{if(night<.995)ctx.drawImage(pair[0],x,y,W,H);if(night>.005){ctx.globalAlpha=night;ctx.drawImage(pair[1],x,y,W,H);ctx.globalAlpha=1;}};
  lay(s.air,-Math.max(w,SPAN/2),top,2*Math.max(w,SPAN/2),cam.horizon-top);if(top>-h)rect(-w,-h,2*w,top+h+1,flat([hex(c.top),hex(c.night.map(q=>q*.42))]));
  // Stars, then whatever stands in this sky, then the clouds in front of it.
  const stars=Math.max(night,c.stars||0)*(c.stars===1?1:1);
  if(stars>.03){const rng=randomFrom(4711);for(let i=0;i<360;i++){const x=(rng()-.5)*2600,y=cam.horizon-8-rng()**1.4*780,r=.35+rng()**3*1.25,k=rng();if(Math.abs(x)>w||y<-h)continue;ctx.globalAlpha=stars*(.3+.6*k)*(c.stars===1?1:.7+.3*Math.sin(t*(.7+k)+i));oval(x,y,r,r,k>.86?'#ffdcae':k<.14?'#b6d2ff':'#ffffff');}ctx.globalAlpha=1;}
  if(c.aurora&&night>.1){ctx.globalCompositeOperation='lighter';ctx.globalAlpha=night;for(let i=0;i<150;i++){const x=i*9-675,y=cam.horizon-60-34*Math.sin(x/130+t*.12)-18*Math.sin(x/61-t*.19);rect(x,y-150,9.5,150,grad(0,y,0,y-150,'#3dffb000',alpha('#46ffb4',.16+.1*Math.sin(x/47+t*.4)),'#7a6bff00'));}ctx.globalCompositeOperation='source-over';ctx.globalAlpha=1;}
  extra?.();
  if(s.clouds){const drift=((t*1.1)%SPAN),W=SPAN;ctx.globalAlpha=1;const [x,y,H]=[-W/2+(c.cloud==='heap'?Math.sin(t*.008)*60:Math.sin(t*.01)*30),top,cam.horizon-top];if(drift>=0)lay(s.clouds,x,y,W,H);}
  ctx.restore();v.fury?.sky(b,cam,w,h);
}
// Light that dances on open water. `spots` are floor points that the eye can see.
export function glitter(b,cam,spots,t,night,{color='#ffffff',power=1}={}){
  const {ctx}=b;ctx.save();ctx.globalCompositeOperation='lighter';ctx.fillStyle=color;
  for(let i=0;i<spots.length;i++){const [a,q,far]=spots[i],k=Math.sin(t*(.9+hash(i,1)*1.3)+i*2.1);if(k<.2)continue;const x=cam.x(a+Math.sin(t*.2+i)*4,q),y=cam.y(a,q,0),l=(5+hash(i,2)*15)*cam.focal/far;ctx.globalAlpha=(k-.2)*.26*power*(1-night*.55);ctx.beginPath();ctx.ellipse(x,y,l*.32,Math.max(.35,.45*cam.focal/far),0,0,TAU);ctx.fill();}
  ctx.restore();
}
export function openWater(cam,height,{count=170,near=200,far=2600,wide=.7,seed=1}={}){
  const out=[];for(let i=0;i<count*3&&out.length<count;i++){
    const d=near*(far/near)**(((i+.5)/(count*3))**.7),[a,b]=cam.floor((hash(i,seed)-.5)*2*d*wide,d);if(height(a,b)>-1.2)continue;
    let clear=true;for(let k=1;k<26&&clear;k++){const q=k/26,x=a+(cam.eye[0]-a)*q,y=b+(cam.eye[1]-b)*q;if(height(x,y)>cam.eye[2]*q+1)clear=false;}if(clear)out.push([a,b,d]);
  }
  return out;
}
// A lit globe for the sky, painted once. `kind` is earth or moon.
const globes=new Map();
export function globe(ctx,kind,size=220){
  if(globes.has(kind))return globes.get(kind);
  const out=new Uint8ClampedArray(size*size*4),sun=[-.62,-.38,.68];
  for(let j=0;j<size;j++)for(let i=0;i<size;i++){
    const x=(i+.5)/size*2-1,y=(j+.5)/size*2-1,d=Math.hypot(x,y),q=(j*size+i)*4;if(d>1)continue;
    const z=Math.sqrt(1-d*d),l=clamp(x*sun[0]+y*sun[1]+z*sun[2],0,1),u=Math.atan2(x*.92+y*.3,z)*1.3+4,v=Math.asin(clamp(y*.95-x*.28,-1,1))*1.3+2;let c;
    if(kind==='earth'){
      const land=fbm(u*1.5+2,v*1.6+5,5),dry=fbm(u*2.2+9,v*2.2,3),pole=smooth(1.02,1.24,Math.abs(v-2)),cover=smooth(.5,.66,fbm(u*2.1+20,v*3.4+Math.sin(u*2)*.5,5)),k=smooth(.5,.53,land);
      c=[.012+.02*k,.06,.2].map((o,n)=>o+([.16+.2*dry,.17+.08*dry,.055+.04*dry][n]-o)*k);c=c.map(o=>o+(.85-o)*Math.max(pole*.9,cover*.86));
    }else{const maria=smooth(.46,.6,fbm(u*1.1+1,v*1.1+3,4)),n=fbm(u*6,v*6,3);c=[.6,.59,.56].map(o=>o*(1-.55*maria)*(.75+.5*n));}
    const rim=kind==='earth'?(1-z)**2.6*.9*(l*.9+.05):0;
    for(let n=0;n<3;n++)out[q+n]=tone(c[n]*l*2.1+[.12,.34,.85][n]*rim+(kind==='earth'?.002:.004));out[q+3]=255*clamp((1-d)*size*.5,0,1);
  }
  globes.set(kind,picturePaper(ctx,size,size,out));return globes.get(kind);
}
