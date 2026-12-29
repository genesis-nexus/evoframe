import { S,chance,noise,paintS,rgb,surface } from './architect.js';
import { M,array,chamfer,dish,ring } from './blocks.js';
import { TAU } from './art.js';

// Parts for settlements on other worlds: glass domes, tunnels, greenhouses, a rocket,
// rovers and airships. Each part is our own design and stands on a floor point.
const unit=([x,y,z])=>{const l=Math.hypot(x,y,z)||1;return [x/l,y/l,z/l];};
const frame=rgb('#d8d6d0'),seam=rgb('#8f9298');
export const hull=surface('hull','#e4e1da',{accents:['#d9622e'],paint(u,v,L,H,base,s,o){
  paintS(o.wall,.9+.14*noise(u*.3+s,v*.4)+.05*chance(Math.floor(u/7),Math.floor(v/5)+s));S.gloss=.25;
  if((u%7)<.22||(v%5)<.2){paintS(seam);S.occ=.8;return;}
  if(H>4&&v>H-1.5&&v<H-.6){paintS(o.accents[0]);return;}
  const n=Math.max(1,Math.round(L/8)),w=L/n,x=u-(Math.floor(u/w)+.5)*w,y=v-Math.min(3,H*.5);
  if(H>4.4&&x*x+y*y<1.9){if(x*x+y*y>1.1){paintS([.3,.31,.33]);S.gloss=.6;}else{paintS([.04,.05,.07]);S.glass=1;S.gloss=1;S.er=1;S.eg=.66;S.eb=.3;}}
}});
// Glass panes over a garden. u and v are the two sides of a triangle.
const pane=(low,high,shine)=>surface('pane','#cfe6ea',{paint(u,v,L,H,base,s,o,a,b,z){
  const e=Math.min(u,v,1-u-v);if(e<.052){paintS(frame,.95);S.gloss=.4;return;}
  const h=Math.min(1,Math.max(0,(z-base)/Math.max(1,H))),n=noise(a*.22+z*.1,b*.22),g=noise(a*.6,z*.7+b*.3),leaf=Math.max(0,1-h*1.5)*(.55+.9*n);
  const mix=(i)=>high[i]*(.45+.4*h)+(low[i]*(.5+.8*g)-high[i]*(.45+.4*h))*Math.min(1,leaf);S.r=mix(0);S.g=mix(1);S.b=mix(2);
  S.glass=.62;S.gloss=1;S.pane=chance(s,L);const k=(.12+.46*(1-h)**1.5)*(.4+.9*g);S.er=shine[0]*k;S.eg=shine[1]*k;S.eb=shine[2]*k;
}});
const garden=pane(rgb('#3f8a36'),rgb('#7fb9c8'),[1,.72,.36]),living=pane(rgb('#b07a48'),rgb('#6fa8bd'),[1,.6,.26]),grow=pane(rgb('#5fae4a'),rgb('#9fd0c4'),[.62,.2,.56]);
// Triangles of an icosahedron, split and pushed out to a sphere. Only the upper half stays.
const cuts=new Map();
function geodesic(n){
  if(cuts.has(n))return cuts.get(n);
  const g=(1+Math.sqrt(5))/2,V=[[0,1,g],[0,-1,g],[1,g,0],[-1,g,0],[g,0,1],[-g,0,1],[0,1,-g],[0,-1,-g],[1,-g,0],[-1,-g,0],[g,0,-1],[-g,0,-1]].map(unit),out=[];
  const faces=[];for(let i=0;i<12;i++)for(let j=i+1;j<12;j++)for(let k=j+1;k<12;k++){const d=(p,q)=>Math.hypot(p[0]-q[0],p[1]-q[1],p[2]-q[2]);if(d(V[i],V[j])<1.1&&d(V[j],V[k])<1.1&&d(V[i],V[k])<1.1)faces.push([V[i],V[j],V[k]]);}
  for(const [A,B,C] of faces){const at=(i,j)=>unit([0,1,2].map(k=>A[k]+(B[k]-A[k])*i/n+(C[k]-A[k])*j/n));for(let i=0;i<n;i++)for(let j=0;j<n-i;j++){out.push([at(i,j),at(i+1,j),at(i,j+1)]);if(i+j<n-1)out.push([at(i+1,j),at(i+1,j+1),at(i,j+1)]);}}
  const kept=out.filter(t=>t.some(p=>p[2]>.04)).map(t=>{const c=[0,1,2].map(k=>t[0][k]+t[1][k]+t[2][k]),n=[(t[1][1]-t[0][1])*(t[2][2]-t[0][2])-(t[1][2]-t[0][2])*(t[2][1]-t[0][1]),(t[1][2]-t[0][2])*(t[2][0]-t[0][0])-(t[1][0]-t[0][0])*(t[2][2]-t[0][2]),(t[1][0]-t[0][0])*(t[2][1]-t[0][1])-(t[1][1]-t[0][1])*(t[2][0]-t[0][0])];return n[0]*c[0]+n[1]*c[1]+n[2]*c[2]<0?[t[0],t[2],t[1]]:t;});
  cuts.set(n,kept);return kept;
}
export function biosphere(m,a,b,z,r,{fine=r>36?5:4,flat=.84,kind='garden',seed=1}={}){
  const low=6.4,mat=kind==='living'?living:garden,skirt=[[r+3.4,-4],[r+3.4,1.2],[r+1.6,2],[r+1.6,low-.6],[r+.6,low]];
  m.turned(a,b,z,skirt.slice(0,3),M.concrete,{sides:36});m.turned(a,b,z+2,[[r+1.6,0],[r+1.6,low-2.6]],hull,{sides:36});m.turned(a,b,z,skirt.slice(3),M.white,{sides:36});
  geodesic(fine).forEach((t,i)=>{const q=t.map(p=>{const k=p[2]<0?1/Math.hypot(p[0],p[1]):1;return [a+p[0]*k*r,b+p[1]*k*r,z+low+Math.max(0,p[2])*r*flat];}),U=[q[1][0]-q[0][0],q[1][1]-q[0][1],q[1][2]-q[0][2]],V=[q[2][0]-q[0][0],q[2][1]-q[0][1],q[2][2]-q[0][2]],n=unit([U[1]*V[2]-U[2]*V[1],U[2]*V[0]-U[0]*V[2],U[0]*V[1]-U[1]*V[0]]);
    if(!Number.isFinite(n[0])||Math.hypot(...n)<.5)return;const f=m.face(i,r*flat,z+low,seed*31+i);m.tri(m.vertex(q[0],n,0,0),m.vertex(q[1],n,1,0),m.vertex(q[2],n,0,1),mat,f);});
  const top=z+low+r*flat;m.turned(a,b,top-.6,[[2.6,0],[2.6,1.4],[1.4,2],[.3,2.4],[.2,7],[0,7]],M.white,{sides:12});m.turned(a,b,top+6,[[.5,0],[.5,.8],[0,1]],M.beacon,{sides:8});
}
// A round tunnel that lies half in the ground. Ribs and small windows follow it.
export function tunnel(m,p,q,z,r=4.6){
  const l=Math.hypot(q[0]-p[0],q[1]-p[1]),d=[(q[0]-p[0])/l,(q[1]-p[1])/l],s=[-d[1],d[0]],n=8,at=(k,i,o=0)=>{const t=Math.PI*i/n;return [p[0]+d[0]*k+s[0]*Math.cos(t)*(r+o),p[1]+d[1]*k+s[1]*Math.cos(t)*(r+o),z-.6+Math.sin(t)*(r+o)];},f=m.face(l,r*3.14,z,2);
  const strip=(from,to,o,mat)=>{for(let i=0;i<n;i++){const nn=k=>{const t=Math.PI*k/n;return [s[0]*Math.cos(t),s[1]*Math.cos(t),Math.sin(t)];},w=[m.vertex(at(from,i,o),nn(i),from,i*r*.39),m.vertex(at(to,i,o),nn(i),to,i*r*.39),m.vertex(at(to,i+1,o),nn(i+1),to,(i+1)*r*.39),m.vertex(at(from,i+1,o),nn(i+1),from,(i+1)*r*.39)];m.tri(w[0],w[2],w[1],mat,f);m.tri(w[0],w[3],w[2],mat,f);m.tri(w[0],w[1],w[2],mat,f);m.tri(w[0],w[2],w[3],mat,f);}};
  for(let k=0;k<l-.1;k+=12)strip(k,Math.min(l,k+12),0,hull);for(let k=0;k<=l;k+=12)strip(Math.max(0,k-.9),Math.min(l,k+.9),.7,M.concrete);
}
// Long houses of glass where the food grows.
export function greenhouse(m,a,b,z,w,d,h=11){
  const n=9,k=Math.round(w*2/7),at=(i,t,o=0)=>{const q=Math.PI*t/n;return [a-w+2*w*i/k,b+Math.cos(q)*(d+o),z+1+Math.sin(q)*(h+o)];};
  m.box(a,b,z-3,w+1,d+1,4,M.concrete);
  for(let i=0;i<k;i++)for(let t=0;t<n;t++){const p=[at(i,t),at(i+1,t),at(i+1,t+1),at(i,t+1)],q=Math.PI*(t+.5)/n,nn=unit([0,Math.cos(q)/d,Math.sin(q)/h]),f=m.face(i*7+t,h,z+1,i*3+t);
    m.tri(m.vertex(p[0],nn,0,0),m.vertex(p[3],nn,0,1),m.vertex(p[1],nn,1,0),grow,f);m.tri(m.vertex(p[2],nn,0,0),m.vertex(p[1],nn,0,1),m.vertex(p[3],nn,1,0),grow,f);}
  for(let i=0;i<=k;i+=2)for(let t=0;t<n;t++)m.bar(at(i,t,.3),at(i,t+1,.3),.5,M.white,4);
  for(const s of [-1,1]){const x=a+s*(w+.1),f=m.face(d*2,h,z,4),mid=m.vertex([x,b,z+1],[s,0,0],d,0);for(let t=0;t<n;t++){const p=at(0,t),q=at(0,t+1),A=m.vertex([x,p[1],p[2]],[s,0,0],p[1]-b+d,p[2]-z),B=m.vertex([x,q[1],q[2]],[s,0,0],q[1]-b+d,q[2]-z);s>0?m.tri(mid,A,B,hull,f):m.tri(mid,B,A,hull,f);}}
  m.box(a+w+3,b,z,3.4,4,6.4,hull,{top:M.white});
}
// A pressurised house on legs, lying on its side.
export function capsule(m,a,b,z,l,r){
  const n=16,f=m.face(l*2,r*6.28,z,6),c=z+r+3.4,at=(x,i,k=1)=>{const q=i/n*TAU;return [a+x,b+Math.cos(q)*r*k,c+Math.sin(q)*r*k];},nn=i=>[0,Math.cos(i/n*TAU),Math.sin(i/n*TAU)];
  for(const [x0,x1,o,mat] of [[-l,l,1,hull],[-l+3,-l+4.4,1.06,M.red],[l-4.4,l-3,1.06,M.red],[-.8,.8,1.06,M.concrete]])for(let i=0;i<n;i++){const v=[m.vertex(at(x0,i,o),nn(i),x0+l,i*r*.39),m.vertex(at(x1,i,o),nn(i),x1+l,i*r*.39),m.vertex(at(x1,i+1,o),nn(i+1),x1+l,(i+1)*r*.39),m.vertex(at(x0,i+1,o),nn(i+1),x0+l,(i+1)*r*.39)];m.tri(v[0],v[2],v[1],mat,f);m.tri(v[0],v[3],v[2],mat,f);}
  for(const s of [-1,1])for(const [k0,k1,x0,x1] of [[1,.8,0,2.6],[.8,.3,2.6,4.2],[.3,0,4.2,4.4]])for(let i=0;i<n;i++){const p=[at(s*(l+x0),i,k0),at(s*(l+x0),i+1,k0),at(s*(l+x1),i+1,k1),at(s*(l+x1),i,k1)];if(s>0)p.reverse();const e=Math.cos((i+.5)/n*TAU),g=Math.sin((i+.5)/n*TAU);m.quad(p[0],p[1],p[2],p[3],M.white,{size:20,n:unit([s*(x1-x0>1?.8:1),e*.6,g*.6])});}
  for(const x of [-.66,.66])for(const s of [-1,1])m.bar([a+x*l,b+s*r*.9,z-2],[a+x*l,b+s*r*.6,c-r*.5],.7,M.steel,6);
  m.box(a+l*.3,b+r+1.4,z+2.6,3.2,2.2,6.6,hull,{top:M.white});for(let i=0;i<4;i++)m.box(a+l*.3,b+r+4.4+i*1.3,z,2.6,.7,2.6-i*.7,M.steel);
}
export function control(m,a,b,z){
  m.turned(a,b,z-3,[[13,0],[13,4],[11,8]],M.concrete,{sides:24});m.turned(a,b,z+5,[[8.4,0],[6,20],[6,34]],hull,{sides:24});m.turned(a,b,z+37,[[6,0],[12.6,4],[12.6,5]],M.white,{sides:28});
  m.turned(a,b,z+42,[[12.2,0],[14,7]],M.glassroof,{sides:20,flat:true});m.turned(a,b,z+49,[[15,0],[15,1.4],[11,3],[4,4.4],[0,4.6]],M.white,{sides:28});m.turned(a,b,z+53,[[2.4,0],[2.4,3],[.5,4],[.3,20],[0,20]],M.steel,{sides:10});m.turned(a,b,z+72,[[.7,0],[.7,1],[0,1.4]],M.beacon,{sides:8});dish(m,a-5,b+3,z+52,3.6);
}
const heat=surface('shield','#33363d',{paint(u,v,L,H,base,s,o){const j=Math.floor(v/2.2),i=Math.floor(u/2.2+(j%2)*.5);paintS(o.wall,.75+.5*chance(i,j));if((v%2.2)<.16||((u/2.2+(j%2)*.5)%1)<.07)S.occ=.6;}});
// The supply ship. It stands on four legs, with fins and a ring of windows.
export function rocket(m,a,b,z,s=1){
  const r=8*s;m.turned(a,b,z+7*s,[[r*.86,0],[r,2*s],[r,16*s]],heat,{sides:32});m.turned(a,b,z+23*s,[[r,0],[r,34*s]],hull,{sides:32});m.turned(a,b,z+57*s,[[r,0],[r+.2*s,0],[r+.2*s,3*s],[r,3*s]],M.red,{sides:32});
  m.turned(a,b,z+60*s,[[r,0],[r*.96,8*s],[r*.8,17*s],[r*.54,25*s],[r*.24,31*s],[0,33.6*s]],M.white,{sides:32});for(let i=0;i<10;i++){const q=(i+.5)/10*TAU,x=a+Math.cos(q)*r*.98,y=b+Math.sin(q)*r*.98;m.turned(x,y,z+66*s,[[0,0],[1.3*s,.4*s],[1.3*s,2.4*s],[0,2.8*s]],M.bulb,{sides:8});}
  for(let i=0;i<4;i++){const q=(i+.5)/4*TAU,c=Math.cos(q),n=Math.sin(q),at=(k,h,o=0)=>[a+c*r*k-n*o,b+n*r*k+c*o,z+h*s];for(const o of [-.5,.5])m.quad(at(.9,36,o),at(2.1,16,o),at(2.2,6,o),at(.9,12,o),{...M.red,two:true},{size:12,n:[-n*o*2,c*o*2,.1]});m.bar(at(1,14),at(2.2,1),.9*s,M.steel,7);m.turned(a+c*r*2.2,b+n*r*2.2,z,[[2.6*s,0],[2.4*s,.8*s],[0,1.2*s]],M.dark,{sides:12});}
  for(const q of [.3,2.4,4.5])m.turned(a+Math.cos(q)*r*.42,b+Math.sin(q)*r*.42,z+2.6*s,[[2.7*s,0],[1.6*s,4.6*s]],M.dark,{sides:12});
}
export function gantry(m,a,b,z,h){
  for(const [x,y] of [[-4,-4],[4,-4],[4,4],[-4,4]])m.bar([a+x,b+y,z],[a+x,b+y,z+h],.55,M.red,5);
  for(let q=0;q<h;q+=9){for(const [p,o] of [[[-4,4],[4,4]],[[4,4],[4,-4]],[[4,-4],[-4,-4]],[[-4,-4],[-4,4]]]){m.bar([a+p[0],b+p[1],z+q],[a+o[0],b+o[1],z+q],.34,M.red,4);m.bar([a+p[0],b+p[1],z+q],[a+o[0],b+o[1],z+q+9],.26,M.red,4);}if(q%18===9)m.box(a,b,z+q,4.6,4.6,.5,M.steel);}
  for(const q of [.5,.82])m.box(a-13,b,z+h*q,10,1.7,2,M.steel,{top:M.white});m.box(a,b,z+h,5,5,1,M.steel);m.bar([a,b,z+h],[a,b,z+h+12],.4,M.steel,4);m.turned(a,b,z+h+12,[[.7,0],[.7,1],[0,1.4]],M.beacon,{sides:8});
}
export function landing(m,a,b,z,r){
  const mark=surface('pad','#8a8884',{accents:['#e8e4da','#d9622e'],paint(u,v,L,H,base,s,o,x,y){const d=Math.hypot(x-a,y-b),q=Math.atan2(y-b,x-a);paintS(o.wall,.8+.3*noise(x*.4,y*.4)-(.34*Math.exp(-((d/r)**2)*5)));if((((x+999)%16)<.3||((y+999)%16)<.3)&&d<r*.95)S.occ=.7;if(Math.abs(d-r*.8)<.9)paintS(o.accents[0],.8);if(Math.abs(d-r*.92)<1.6&&((q/TAU*24+24)%2)<1)paintS(o.accents[1],.8);if(Math.abs(d-r*.46)<.7)paintS(o.accents[0],.7);}});
  m.turned(a,b,z-4,[[r+5,0],[r+1,5]],M.concrete,{sides:44});m.cap(ring(a,b,r+1,44),z+1,mark);for(let i=0;i<14;i++){const q=i/14*TAU;m.turned(a+Math.cos(q)*(r-1),b+Math.sin(q)*(r-1),z+1,[[.9,0],[.9,.9],[0,1.2]],M.bulb,{sides:8});}
}
export function vessel(m,a,b,z,r,h){
  for(let i=0;i<4;i++){const q=(i+.5)/4*TAU;m.bar([a+Math.cos(q)*r*.9,b+Math.sin(q)*r*.9,z-2],[a+Math.cos(q)*r*.9,b+Math.sin(q)*r*.9,z+7],.6,M.steel,5);}
  m.turned(a,b,z+4,[[0,0],[r*.7,1],[r,4],[r,h],[r*.7,h+3],[0,h+4.4]],M.white,{sides:24});for(const q of [.22,.8])m.turned(a,b,z+4+h*q,[[r+.05,0],[r+.35,.2],[r+.35,1.1],[r+.05,1.3]],M.steel,{sides:24});m.box(a,b+r+.2,z+9,1.1,.35,h-6,M.dark);
}
// A radio dish on a pedestal. It looks up and to the left of the viewer.
export function radio(m,r){
  m.turned(0,0,0,[[r*.34,0],[r*.24,r*.5],[r*.2,r*.8]],M.white,{sides:14});const n=22,k=5,ax=unit([-.5,.52,.7]),x=unit([ax[1],-ax[0],0]),y=[ax[1]*x[2]-ax[2]*x[1],ax[2]*x[0]-ax[0]*x[2],ax[0]*x[1]-ax[1]*x[0]],o=[0,0,r*1.05],plate={...M.white,two:true};
  const at=(i,j)=>{const q=i/n*TAU,e=j/k*r,h=e*e/(r*2.1);return [0,1,2].map(c=>o[c]+(x[c]*Math.cos(q)+y[c]*Math.sin(q))*e+ax[c]*h);},nn=(i,j)=>{const q=(i+.5)/n*TAU,e=(j+.5)/k*.95;return unit([0,1,2].map(c=>ax[c]-(x[c]*Math.cos(q)+y[c]*Math.sin(q))*e));};
  for(let i=0;i<n;i++)for(let j=0;j<k;j++)m.quad(at(i,j),at(i+1,j),at(i+1,j+1),at(i,j+1),plate,{size:40,n:nn(i,j)});for(let i=0;i<n;i++)m.bar(at(i,k),at(i+1,k),r*.03,M.steel,4);
  const f=[0,1,2].map(c=>o[c]+ax[c]*r*.95);for(let i=0;i<3;i++)m.bar(at(i*n/3|0,k),f,r*.022,M.steel,4);m.bar(f,[0,1,2].map(c=>f[c]-ax[c]*r*.16),r*.09,M.red,8);m.bar([0,0,r*.7],[0,1,2].map(c=>o[c]+ax[c]*r*.02),r*.16,M.dark,8);
}
export { array };
const tyre=surface('plain','#22242a'),cabin=surface('curtain','#cfd6da',{tint:'#243441',floor:9,bay:4.4,signs:false,lit:1});
export const rover=(color='#e9e4d8',{cargo=false}={})=>m=>{
  const c=surface('metal',color,{gloss:.4});for(const x of [-7,0,7])for(const s of [-1,1]){m.bar([x,s*4.6,2.3],[x,s*6.2,2.3],2.3,tyre,12);m.bar([x,s*2,3.4],[x,s*4.8,2.3],.5,M.steel,5);}
  m.prism(chamfer(0,0,10,3.8,1),3.4,5.2,M.dark,{top:M.steel});m.prism(chamfer(5.6,0,4.6,3.7,1.2),5.2,8,c,{});m.prism(chamfer(5.8,0,4.5,3.6,1.2),8,11,cabin,{top:c,inset:.16});
  if(cargo){m.box(-4.4,0,5.2,4.6,3.2,4,M.red,{top:M.white});m.box(-4.4,0,9.2,2.6,2,2,M.white);}else{m.quad([.6,3.4,7.6],[-9.6,3.4,7.6],[-9.6,-3.4,9.4],[.6,-3.4,9.4],surface('solar','#1c3f7a'),{size:20});m.box(-4.4,0,5.2,3.6,2.4,2.6,c);}
  m.bar([1.6,-2.6,8],[1.6,-2.6,15],.22,M.steel,4);m.turned(1.6,-2.6,14.6,[[.6,0],[.6,.7],[0,1]],M.beacon,{sides:6});for(const s of [-1,1])m.box(10.2,s*2.4,5.8,.3,.7,.7,M.bulb);
};
export const airship=(stripe='#d9622e')=>m=>{
  const skin=surface('plain','#efe6d2',{grain:.08}),band=surface('plain',stripe),n=14,k=18,at=(i,j)=>{const x=-1+2*i/n,r=Math.sqrt(Math.max(0,1-x*x))**.86*(x<0?.94:1),q=j/k*TAU;return [x*46,Math.cos(q)*r*13,34+Math.sin(q)*r*13];};
  for(let i=0;i<n;i++)for(let j=0;j<k;j++){const p=[at(i,j),at(i+1,j),at(i+1,j+1),at(i,j+1)],q=(j+.5)/k*TAU,x=-1+2*(i+.5)/n;p.reverse();m.quad(p[0],p[1],p[2],p[3],j===1||j===k/2-2?band:skin,{size:40,n:unit([x*.5,Math.cos(q),Math.sin(q)])});}
  for(const [y,h] of [[1,0],[-1,0],[0,1],[0,-1]]){const t=[[-30,y*8,34+h*8],[-46,y*19,34+h*19],[-52,y*19,34+h*19],[-45,y*3,34+h*3]];m.quad(t[0],t[1],t[2],t[3],{...band,two:true},{size:20,n:y?[0,.2,1]:[0,1,.2]});}
  m.prism(chamfer(4,0,13,3.6,1.6),14,20,cabin,{top:M.white});m.prism(chamfer(4,0,12,3,1.4),12.6,14,M.white);for(const s of [-1,1]){m.bar([-10,s*8,19],[-3,s*8,19],1.8,M.steel,8);m.bar([-6,s*2,18],[-6,s*8,19],.5,M.steel,4);}
};
export const lander=m=>{
  m.turned(0,0,6,[[4,0],[9,2],[9,10],[5,14]],surface('metal','#d49a3e',{gloss:.8}),{sides:8,flat:true});m.turned(0,0,20,[[6,0],[6.4,5],[4,10],[2,11],[0,11]],M.white,{sides:16});m.turned(0,0,2.4,[[3.4,0],[1.6,4]],M.dark,{sides:12});
  for(let i=0;i<4;i++){const q=(i+.5)/4*TAU,c=Math.cos(q),s=Math.sin(q);m.bar([c*8,s*8,12],[c*15,s*15,1],.6,M.steel,5);m.bar([c*8,s*8,7],[c*15,s*15,1],.4,M.steel,4);m.turned(c*15,s*15,0,[[2.4,0],[2,.8],[0,1]],M.dark,{sides:10});}
};
