// Trees, shrubs and grass. A few models of each kind are made once, with every branch and leaf
// drawn, and the graphics card sets them down wherever the scene plants one: turned, sized and
// colored its own way, swaying in the wind, with the sun glowing through its leaves. A wood
// costs a few numbers for each tree, so it loads at once and can afford far more detail.
import * as THREE from 'three/webgpu';
import { Fn,abs,attribute,cameraViewMatrix,clamp,cos,dot,float,int,ivec2,max,mix,normalLocal,normalWorld,normalize,positionGeometry,positionViewDirection,positionWorld,pow,select,sin,smoothstep,textureLoad,transformDirection,uniform,varying,vec3,vec4 } from 'three/tsl';
import { chance } from '../web/architect.js';
import { TAU } from '../web/art.js';
import { grain } from './grain.js';
import { daylight } from './skylight.js';

export const PINE=0;
export const BROAD=1;
export const SHRUB=2;
export const FLOWER=3;
export const WHEAT=4;
// The numbers that a planted thing takes in the list from the worker (maker.js).
export const SEED=11;
export const BLADE=8;
// Of each kind this many different models: near, farther off and far away.
const SORTS=[3,2,1];
// Set for each picture: the run's clock, how far it is day, the wind, the sun's light, how much snow lies, and
// the color of things in the sun's glow. `scene` is a spot seen close by: x and z, how far fine
// grass reaches there, and from 0 to 1 how close the eye has come.
export const season={time:uniform(0),wind:uniform(.3),sun:uniform(new THREE.Color()),way:uniform(new THREE.Vector3(0,1,0)),snow:uniform(0),day:uniform(1),scene:uniform(new THREE.Vector4(0,0,1,0))};

// ---- Models ------------------------------------------------------------------
// In the scene's own units for a tree of size 1, standing on the origin, height up.
class Shape{
  constructor(){this.P=[];this.N=[];this.T=[];this.I=[];}
  // `tone` is how much light reaches the spot, how young the leaf is, and 1 for bark.
  at([x,y,z],[a,b,c],shade,young=0,bark=0){const l=Math.hypot(a,b,c)||1;this.P.push(x,y,z);this.N.push(a/l,b/l,c/l);this.T.push(shade,young,bark);return this.P.length/3-1;}
  tri(a,b,c){this.I.push(a,b,c);}
  // A tapering trunk or limb.
  limb(p,q,r0,r1,sides,shade=.8){
    const d=[q[0]-p[0],q[1]-p[1],q[2]-p[2]],l=Math.hypot(...d),u=Math.abs(d[1])/l>.9?[1,0,0]:[0,1,0],s=norm(cross(d,u)),t=norm(cross(s,d));let last=null;
    for(let i=0;i<=sides;i++){const a=i/sides*TAU,n=[0,1,2].map(k=>s[k]*Math.cos(a)+t[k]*Math.sin(a)),e=this.at([0,1,2].map(k=>p[k]+n[k]*r0),n,shade*.8,0,1),f=this.at([0,1,2].map(k=>q[k]+n[k]*r1),n,shade,0,1);if(last){this.tri(last[0],e,last[1]);this.tri(last[1],e,f);}last=[e,f];}
  }
  // A rough ball, dark, that fills a crown from within.
  ball([x,y,z],r,h,shade,[rows,cols],seed){
    const id=[];for(let i=0;i<=rows;i++){const p=i/rows*Math.PI,row=[];for(let j=0;j<=cols;j++){const t=j/cols*TAU,n=[Math.sin(p)*Math.cos(t),-Math.cos(p),Math.sin(p)*Math.sin(t)],e=.86+.28*chance(i*3+seed,(j%cols)*5+1);row.push(this.at([x+n[0]*r*e,y+n[1]*h*e,z+n[2]*r*e],n,shade*(.7+.3*(n[1]*.5+.5))));}id.push(row);}
    for(let i=0;i<rows;i++)for(let j=0;j<cols;j++){this.tri(id[i][j],id[i+1][j+1],id[i][j+1]);this.tri(id[i][j],id[i+1][j],id[i+1][j+1]);}
  }
}
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],norm=v=>{const l=Math.hypot(...v)||1;return v.map(x=>x/l);};
// A pine: whorls of branches that rise a little from the trunk and droop toward the tip, each
// with a comb of twigs on both sides, so that its outline is as ragged as a real one's.
function pine(sort,lod){
  if(lod===2)return spire(sort);
  const m=new Shape(),q=sort*17+3,tall=26+chance(q,3)*7,tiers=[14,8][lod],arms=[8,7][lod],combs=[4,2][lod],wide=7.2+chance(3,q)*1.3;
  m.limb([0,-1,0],[0,tall*.9,0],.8,.12,lod?4:6);
  m.ball([0,tall*.44,0],[1.9,2.3][lod],tall*.34,.3,[3,5],q);
  for(let i=0;i<tiers;i++){
    const k=(i+chance(i,q)*.5)/tiers,y=tall*(.13+k*.84),r=wide*(1-k)**.82*(.78+chance(q,i)*.34)+.35,turn=chance(i+5,q)*TAU;
    for(let j=0;j<arms;j++){
      const t=turn+(j+(chance(i*11+j,q)-.5)*.7)/arms*TAU,c=Math.cos(t),s=Math.sin(t),len=r*(.74+chance(j*5+i,q+2)*.42),sag=len*(.2+.34*(1-k)+chance(j,i+q)*.16),lift=len*.16*k;
      // Along the branch: where it is, and how much light gets there from outside.
      const on=u=>[c*len*u,y+lift*Math.sin(u*2)-sag*u*u,s*len*u],light=u=>.34+.66*u**1.2*(.62+.38*Math.min(1,k+.35));
      for(let e=0;e<combs;e++){
        const u0=e/combs*.9+.06,u1=(e+1.15)/combs*.9+.06,a=on(u0),b=on(u1),w=len*([.36,.44][lod]-.22*Math.abs(u0-.3))*(.8+chance(i+e,j+q)*.4);
        for(const side of [-1,1]){
          // A twig points out to the side and on toward the tip, and hangs below the branch.
          const f=on(Math.min(1,u1+.06)),tip=[f[0]-s*w*side,f[1]-w*(.3+chance(e,j)*.25),f[2]+c*w*side],n=[c*.45-s*.42*side,.78,s*.45+c*.42*side];
          m.tri(m.at(a,[c*.3,.95,s*.3],light(u0)),m.at(b,[c*.4,.9,s*.4],light(u1)),m.at(tip,n,light(u1)*1.04,.35+.5*u1));
        }
      }
      const a=on(.72),b=on(1.04),w=len*.07;m.tri(m.at([a[0]-s*w,a[1],a[2]+c*w],[c*.5,.8,s*.5],light(.8)),m.at([a[0]+s*w,a[1],a[2]-c*w],[c*.5,.8,s*.5],light(.8)),m.at(b,[c*.7,.6,s*.7],1.05,1));
    }
  }
  const top=tall*1.02;for(let i=0;i<3;i++){const t=i/3*TAU+q,c=Math.cos(t),s=Math.sin(t);m.tri(m.at([c*.5,top*.9,s*.5],[c,.5,s],.95,.6),m.at([-s*.3,top*.9,c*.3],[c,.5,s],.95,.6),m.at([0,top,0],[c*.3,1,s*.3],1.05,1));}
  return m;
}
// The same from far away: ragged skirts, one over the other.
function spire(sort){
  const m=new Shape(),q=sort*17+3,tall=30,tiers=5,round=12;
  for(let i=0;i<tiers;i++){
    const k=i/tiers,top=tall*(.42+k*.6),y=tall*(.1+k*.74),r=7.6*(1-k)**.82+.4,peak=m.at([0,top,0],[.2,1,0],.75+.25*k,.3),ring=[];
    for(let j=0;j<round;j++){const t=(j+i*.5)/round*TAU,out=j%2?.66:1,far=r*out*(.84+chance(j+i*7,q)*.32);ring.push(m.at([Math.cos(t)*far,y+(j%2?tall*.045:-chance(j,i+q)*1.2),Math.sin(t)*far],[Math.cos(t),.55,Math.sin(t)],j%2?.5:.8+.2*k,j%2?0:.6));}
    for(let j=0;j<round;j++)m.tri(ring[j],peak,ring[(j+1)%round]);
  }
  return m;
}
// A broadleaf tree: a forked trunk under clumps of single leaves, with gaps that the sky shows
// through. A shrub is the same without a trunk.
function broad(sort,lod,shrub=false){
  const m=new Shape(),q=sort*23+7,wide=shrub?1:6.6+chance(q,4)*1.2,deep=shrub?.72:wide*.86,mid=shrub?.55:13.6+chance(4,q)*1.6,size=shrub?[.34,.5,.72][lod]:[1.3,2.05,3.3][lod];
  const clumps=shrub?[4,3,2][lod]:[14,8,5][lod],leaves=shrub?[11,7,5][lod]:[32,15,7][lod];
  if(!shrub&&lod<2){m.limb([0,-1,0],[.4,mid*.62,.1],1,.6,lod?4:7);if(!lod)for(const t of [.6,2.5,4.4])m.limb([.35,mid*.5,.1],[Math.cos(t+q)*4.2,mid*.98,Math.sin(t+q)*4.2],.46,.14,4);}
  for(let k=0;k<clumps;k++){
    // Clumps lie over the crown, a few of them inside it.
    const inner=k<clumps/6,y=inner?-.1:1-1.66*(k+.5)/clumps,ring=Math.sqrt(Math.max(0,1-y*y)),t=k*2.39996+q,o=inner?.25:.64+chance(k,q)*.14,x=[Math.cos(t)*ring*wide*o,mid+y*deep*o,Math.sin(t)*ring*wide*o],r=wide*(shrub?.5:.36+chance(q,k)*.12);
    m.ball(x,r*.68,r*.6,.34+.16*(y+1)/2,lod===2?[2,4]:lod||shrub?[3,4]:[3,5],q+k);
    for(let i=0;i<leaves;i++){
      const up=1-1.86*(i+.5)/leaves,a=i*2.39996+k,h=Math.sqrt(Math.max(0,1-up*up)),d=[Math.cos(a)*h,up,Math.sin(a)*h],far=r*(.82+chance(i,k+q)*.34),p=[x[0]+d[0]*far,x[1]+d[1]*far*.86,x[2]+d[2]*far];
      // A leaf spray faces out from its clump, tilted its own way; its light comes from the crown's.
      const out=norm([p[0]/wide+d[0]*.5,(p[1]-mid)/deep+d[1]*.5+.25,p[2]/wide+d[2]*.5]),e=norm([d[0]+(chance(i,3+k)-.5)*1.3,d[1]+(chance(k,i+3)-.5)*1.1,d[2]+(chance(i+7,k)-.5)*1.3]),u=norm(cross(e,[chance(k+i,9)-.5,.7,chance(9,i+k)-.5])),v=cross(u,e),s=size*(.7+chance(i+k,q)*.6);
      const depth=Math.min(1,Math.hypot(p[0]/wide,(p[1]-mid)/deep,p[2]/wide)),shade=(.3+.7*depth**1.6)*(.66+.34*clampUnit((p[1]-mid)/deep*.6+.55)),young=clampUnit(out[1]*.7+(chance(k,i)-.4)*.9);
      const c=(a,b,w=0)=>m.at([0,1,2].map(j=>p[j]+u[j]*a*s+v[j]*b*s+e[j]*w*s),[out[0]+u[0]*a*.3,out[1]+u[1]*a*.3,out[2]+u[2]*a*.3],shade,young),l=c(0,-.9),g=c(.55,0,-.16),f=c(0,1),w=c(-.55,0,-.16);
      m.tri(l,g,f);m.tri(l,f,w);
    }
  }
  return m;
}
const clampUnit=x=>Math.min(1,Math.max(0,x));
// Wildflowers on thin stems: a ring of petals round a yellow heart. From far off, just heads.
function flowers(sort,lod){
  const m=new Shape(),q=sort*13+5,many=lod?4:5,petals=lod?4:6;
  for(let i=0;i<many;i++){
    const t=i*2.4+q,r=i?1.05*Math.sqrt(i/many)*1.5:.1,x=Math.cos(t)*r,z=Math.sin(t)*r,tall=1.35+chance(i,q)*1.1,lean=[(chance(q,i)-.5)*.5,(chance(i+3,q)-.5)*.5],top=[x+lean[0],tall,z+lean[1]],size=.34+chance(i,q+4)*.14;
    const a=m.at([x-.035,-.2,z],[0,1,0],.5,0,.4),b=m.at([x+.035,-.2,z],[0,1,0],.5,0,.4),c=m.at(top,[0,1,0],.9,0,.4);m.tri(a,b,c);
    const heart=m.at([top[0],top[1]+.03,top[2]],[0,1,0],1,0,.2),tilt=[lean[0]*.8,lean[1]*.8];
    for(let j=0;j<petals;j++){
      const e=j/petals*TAU+i,f=e+TAU/petals*.52,g=e-TAU/petals*.52,at=(w,k,up)=>[top[0]+Math.cos(w)*size*k,top[1]+up-(Math.cos(w)*tilt[0]+Math.sin(w)*tilt[1])*size*k,top[2]+Math.sin(w)*size*k],n=[Math.cos(e)*.35,1,Math.sin(e)*.35];
      const l=m.at(at(g,.62,.05),n,.92),r1=m.at(at(f,.62,.05),n,.92),p=m.at(at(e,1.05,-.02),n,1.1);if(lod){m.tri(heart,l,p);m.tri(heart,p,r1);}else{const h=m.at([top[0],top[1],top[2]],n,.75);m.tri(h,l,p);m.tri(h,p,r1);}
    }
    if(!lod)for(let j=0;j<5;j++){const w=j/5*TAU,v=(j+1)/5*TAU,k=size*.27;m.tri(heart,m.at([top[0]+Math.cos(w)*k,top[1]+.035,top[2]+Math.sin(w)*k],[0,1,0],.9,0,.2),m.at([top[0]+Math.cos(v)*k,top[1]+.035,top[2]+Math.sin(v)*k],[0,1,0],.9,0,.2));}
  }
  return m;
}
// A handful of wheat: stalks with a leaf, and heavy ears that nod.
function wheat(sort,lod){
  const m=new Shape(),many=lod?7:9;for(let i=0;i<many;i++){
    const t=i*2.4+.7,c=Math.cos(t),s=Math.sin(t),r=1.5*Math.sqrt((i+.4)/many),x=c*r,z=s*r,tall=4.1+chance(i,17)*1.3,a=chance(17,i)*TAU,C=Math.cos(a),D=Math.sin(a),w=lod?.12:.06,top=[x+C*.35,tall,z+D*.35],n=[C*.4,1,D*.4];
    m.tri(m.at([x-D*w,0,z+C*w],n,.42),m.at([x+D*w,0,z-C*w],n,.42),m.at(top,n,.85,.3));
    const ear=lod?.2:.11,tip=[top[0]+C*.7,tall+.35,top[2]+D*.7],low=[top[0]-C*.05,tall-.25,top[2]-D*.05],mid=[(tip[0]+low[0])/2,(tip[1]+low[1])/2,(tip[2]+low[2])/2];
    for(const [u,v,q] of lod?[[-D,C,1]]:[[-D,C,1],[C*.5,D*.5,.85]]){const l=m.at([mid[0]+u*ear,mid[1]+.12,mid[2]+v*ear],n,1,.6),e=m.at([mid[0]-u*ear,mid[1]-.12,mid[2]-v*ear],n,.9*q,.5),p=m.at(low,n,.7,.3),o=m.at(tip,n,1.12,1);m.tri(p,l,o);m.tri(p,o,e);}
    if(!lod)m.tri(m.at([x,tall*.45,z],n,.6),m.at([x-D*.09+C*.3,tall*.62,z+C*.09+D*.3],n,.75,.3),m.at([x-C*1.1,tall*.5,z-D*1.1],n,.9,.5));
  }
  return m;
}
// Three fine blades of grass for a scene seen close by, each bowed by its own weight.
function blades(){
  const m=new Shape();for(let i=0;i<3;i++){
    const t=i*2.1+.4,c=Math.cos(t),s=Math.sin(t),x=Math.cos(t*2.3)*.34*(i?1:0),z=Math.sin(t*2.3)*.34*(i?1:0),tall=.72+chance(i,31)*.5,bow=.22+chance(31,i)*.34,w=.033,ring=[];
    for(let k=0;k<3;k++){const u=k/3,o=bow*u*u,h=tall*(u-.12*u*u),n=[c*(.25+u*.3),1,s*(.25+u*.3)],k2=w*(1-u*.35);ring.push([m.at([x+c*o-s*k2,h,z+s*o+c*k2],n,.42+.5*u,u*.5),m.at([x+c*o+s*k2,h,z+s*o-c*k2],n,.42+.5*u,u*.5)]);}
    for(let k=0;k<2;k++){const [a,b]=ring[k],[d,e]=ring[k+1];m.tri(a,b,e);m.tri(a,e,d);}
    m.tri(...ring[2],m.at([x+c*bow,tall*.86,z+s*bow],[c*.5,1,s*.5],1.15,1));
  }
  return m;
}
// A tuft of grass: blades that bow outward from one root.
function tuft(blades,bent){
  const m=new Shape();for(let i=0;i<blades;i++){
    const t=i/blades*TAU+chance(i,5)*.9,c=Math.cos(t),s=Math.sin(t),tall=.62+chance(i,7)*.5,lean=.2+chance(7,i)*.42,w=(bent?.07:.1)+chance(i,9)*.035,o=.12+chance(9,i)*.16,x=c*o,z=s*o,n=[c*.4,.9,s*.4];
    const a=m.at([x-s*w,0,z+c*w],n,.5),b=m.at([x+s*w,0,z-c*w],n,.5);
    if(!bent){m.tri(a,b,m.at([x+c*lean,tall,z+s*lean],n,1.1,1));continue;}
    const d=m.at([x+c*lean*.36-s*w*.72,tall*.58,z+s*lean*.36+c*w*.72],n,.85,.5),e=m.at([x+c*lean*.36+s*w*.72,tall*.58,z+s*lean*.36-c*w*.72],n,.85,.5);m.tri(a,b,e);m.tri(a,e,d);m.tri(d,e,m.at([x+c*lean,tall,z+s*lean],n,1.15,1));
  }
  return m;
}
const made=new Map();
function shape(key,draw){
  if(!made.has(key)){const s=draw(),g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(Float32Array.from(s.P),3));g.setAttribute('normal',new THREE.BufferAttribute(Float32Array.from(s.N),3));g.setAttribute('tone',new THREE.BufferAttribute(Float32Array.from(s.T),3));g.setIndex(s.I);made.set(key,g);}
  return made.get(key);
}
const model=(kind,sort,lod)=>shape([kind,sort,lod].join(),()=>kind===PINE?pine(sort,lod):kind===FLOWER?flowers(sort,lod):kind===WHEAT?wheat(sort,lod):broad(sort,lod,kind===SHRUB));

// ---- Shaders -----------------------------------------------------------------
// The middle of a pixel can lie just outside a tiny triangle that touches it, where colors run
// on far past those of the corners. One such pixel would glow like a lamp.
const within=(x,most)=>clamp(x,0,most);
// Leaves have no gloss worth its price: they take the sun, and the sky from all around, and
// nothing of the picture of it that other materials mirror.
function matt(){const m=new THREE.MeshLambertNodeMaterial({side:THREE.DoubleSide});m.setupEnvironment=()=>null;return m;}
// The glow of leaves with the sun behind them, seen from their shaded side.
function glowing(color,shade){
  const through=clamp(dot(normalWorld,season.way).negate().mul(.5).add(.5),0,1),toward=pow(clamp(dot(positionViewDirection.negate(),transformDirection(season.way,cameraViewMatrix)),0,1),3);
  return color.mul(vec3(1.05,1.12,.42)).mul(season.sun).mul(through.mul(.07).add(toward.mul(.4))).mul(shade);
}
// Wind leans a plant by the square of its height, in slow gusts that cross the land.
const blown=(p,height,seed)=>{
  const t=season.time,gust=sin(p.x.mul(.07).add(p.z.mul(.05)).sub(t.mul(.9))).mul(.5).add(.6),quick=sin(t.mul(2.3).add(seed.mul(40)).add(p.x.mul(.6)));
  const far=height.mul(height).mul(season.wind).mul(gust.mul(.018).add(quick.mul(.005)));return vec3(far,far.mul(far).mul(-.1),far.mul(.35));
};
// `rows` is the picture that says how the trees of a scene's objects stand (grove.js).
function foliage(rows,{dust,soot}){
  const m=matt(),spot=attribute('spot','vec4'),turn=attribute('turn','vec3'),tint=attribute('tint','vec3'),tone=within(attribute('tone','vec3'),1.2),row=int(turn.y),cell=x=>textureLoad(rows,ivec2(x,row)),state=varying(cell(3).x).setInterpolation('flat'),burnt=state.greaterThan(1.5),torn=state.greaterThan(.5),hue=within(varying(tint),1);
  m.positionNode=Fn(()=>{
    const c=cos(turn.x).toVar(),s=sin(turn.x).toVar(),about=v=>vec3(v.x.mul(c).sub(v.z.mul(s)),v.y,v.x.mul(s).add(v.z.mul(c))),stood=about(positionGeometry).mul(spot.w),p0=stood.add(spot.xyz).toVar();
    // Wheat and flowers give way to the wind far more than wood does; their number says so.
    p0.addAssign(blown(spot.xyz,max(stood.y,0),abs(turn.z)).mul(select(turn.z.lessThan(0),7,1)));
    const a=cell(0).toVar(),b=cell(1).toVar(),d=cell(2).toVar(),p=vec4(p0,1),n=about(attribute('normal','vec3'));
    normalLocal.assign(normalize(vec3(dot(a.xyz,n),dot(b.xyz,n),dot(d.xyz,n)).add(vec3(0,1e-5,0))));return vec3(dot(a,p),dot(b,p),dot(d,p));
  })();
  const w=positionWorld,speck=grain(w.x.add(w.y.mul(.7)),w.z.sub(w.y.mul(.4)),1.3),shade=tone.x,bark=smoothstep(.6,.9,tone.z),stem=smoothstep(.3,.35,tone.z).sub(smoothstep(.45,.5,tone.z)),heart=smoothstep(.1,.15,tone.z).sub(smoothstep(.25,.3,tone.z));
  // No two leaves are the same green, and the young ones at the tips are paler and warmer.
  const leaf=mix(mix(hue,vec3(.1,.2,.05),stem),vec3(.85,.5,.05),heart).mul(speck.r.mul(.5).add(speck.a.mul(.34)).add(.56)).mul(mix(vec3(.86,.92,.94),vec3(1.24,1.16,.84),tone.y)),wood=vec3(.115,.078,.052).mul(speck.a.mul(.8).add(.6));
  const snow=smoothstep(.3,.72,normalWorld.y.add(speck.b.sub(.5).mul(.7))).mul(season.snow).mul(smoothstep(.35,.8,shade)),color=mix(mix(leaf,wood,bark),vec3(.78,.83,.9),snow).mul(shade).toVar();
  m.colorNode=select(burnt,soot.colorNode,vec4(color,1).mul(select(torn,dust,vec4(1))));
  m.emissiveNode=m.colorNode.rgb.mul(daylight(normalWorld)).mul(float(1.9).sub(season.day.mul(.9))).add(select(burnt,vec3(0),glowing(color,shade.mul(bark.oneMinus()).mul(snow.oneMinus()))));return m;
}
// Around a scene seen close by, coarse tufts make room for a `fine` lawn.
function turf(fine=false){
  const m=matt(),spot=attribute('spot','vec4'),turn=attribute('turn','vec3'),tint=attribute('tint','vec3'),tone=within(attribute('tone','vec3'),1.2),hue=within(varying(tint),1);
  m.positionNode=Fn(()=>{
    const c=cos(turn.x).toVar(),s=sin(turn.x).toVar(),about=v=>vec3(v.x.mul(c).sub(v.z.mul(s)),v.y,v.x.mul(s).add(v.z.mul(c))),{scene}=season,there=smoothstep(scene.z,scene.z.mul(.55),spot.xz.sub(scene.xy).length()).mul(scene.w),stood=about(positionGeometry).mul(spot.w).mul(fine?scene.w:float(1).sub(there.mul(.72)));
    normalLocal.assign(normalize(about(attribute('normal','vec3')).mul(vec3(.6,1,.6))));return stood.add(spot.xyz).add(blown(spot.xyz,max(stood.y,0),turn.z).mul(6));
  })();
  const color=hue.mul(mix(vec3(.62,.74,.66),vec3(.98,.95,.72),tone.y)).mul(tone.x).toVar();
  m.colorNode=vec4(color,1);m.emissiveNode=color.mul(daylight(normalWorld)).mul(float(1.9).sub(season.day.mul(.9))).add(glowing(color,tone.x));return m;
}

// ---- Planting ----------------------------------------------------------------
// How each object with trees stands: three rows of a matrix and its state, and one more row
// for trees that stand still for good.
export class Roots{
  constructor(parts){
    this.parts=parts;this.data=new Float32Array(16*(parts.length+1));this.data.set([1,0,0,0, 0,1,0,0, 0,0,1,0, 0,0,0,0]);
    this.rows=new THREE.DataTexture(this.data,4,parts.length+1,THREE.RGBAFormat,THREE.FloatType);this.rows.needsUpdate=true;
  }
  stand(list,state){
    const {data}=this;let fresh=false;const put=(i,x)=>{x=Math.fround(x);if(data[i]!==x){data[i]=x;fresh=true;}};
    for(const [n,i] of this.parts.entries()){
      const part=list[i],o=(n+1)*16;if(part.matrixAutoUpdate)part.updateMatrix();const e=part.matrix.elements,on=part.visible?1:0;
      for(let r=0;r<3;r++)for(let c=0;c<4;c++)put(o+r*4+c,e[c*4+r]*on);put(o+12,state(i));
    }
    if(fresh)this.rows.needsUpdate=true;
  }
  dispose(){this.rows.dispose();}
}
function instanced(base,count,lists,material){
  const g=new THREE.InstancedBufferGeometry();// Its own buffers over the shared numbers, so that one place can go while another stays.
  const own=a=>new THREE.BufferAttribute(a.array,a.itemSize);g.setIndex(own(base.index));for(const [k,a] of Object.entries(base.attributes))g.setAttribute(k,own(a));
  for(const [k,[list,n]] of Object.entries(lists))g.setAttribute(k,new THREE.InstancedBufferAttribute(list,n));g.instanceCount=count;
  const mesh=new THREE.Mesh(g,material);mesh.frustumCulled=false;mesh.receiveShadow=true;return mesh;
}
// Meshes for a list of plants: one for each model.
export function planted(plants,roots,{unit,dust,soot}){
  const sorts=new Map(),material=foliage(roots.rows,{dust,soot}),row=new Map(roots.parts.map((i,n)=>[i,n+1]));
  for(let o=0;o<plants.length;o+=SEED){
    const [kind,,,,,,,,seed,lod]=plants.subarray(o,o+SEED),key=[kind,Math.floor(chance(seed,19)*SORTS[lod]),lod].join();
    if(!sorts.has(key))sorts.set(key,[]);sorts.get(key).push(o);
  }
  return [...sorts].map(([key,list])=>{
    const [kind,sort,lod]=key.split(',').map(Number),n=list.length,spot=new Float32Array(n*4),turn=new Float32Array(n*3),tint=new Float32Array(n*3);
    list.forEach((o,i)=>{const [,a,b,z,s,r,g,c,seed,,part]=plants.subarray(o,o+SEED),k=.86+chance(seed,23)*.28;spot.set([a/unit,z/unit,b/unit,s/unit],i*4);turn.set([chance(seed,29)*TAU,part<0?0:row.get(part),(chance(29,seed)+.001)*(kind<FLOWER?1:-1)],i*3);tint.set([r*k*(.92+chance(seed,31)*.18),g*k,c*k*(.9+chance(31,seed)*.2)],i*3);});
    const mesh=instanced(model(kind,sort,lod),n,{spot:[spot,4],turn:[turn,3],tint:[tint,3]},material);mesh.castShadow=kind<FLOWER;mesh.userData.plant=true;mesh.userData.lod=lod;return mesh;
  });
}
// Meshes for the blades of a meadow, which is sorted from near to far.
export function meadow(blades,near){
  const total=blades.length/BLADE,material=turf();
  return [[0,near,5,true],[near,total,3,false]].filter(([a,b])=>b>a).map(([from,to,count,bent])=>{
    const n=to-from,spot=new Float32Array(n*4),turn=new Float32Array(n*3),tint=new Float32Array(n*3);
    for(let i=0;i<n;i++){const o=(from+i)*BLADE;spot.set(blades.subarray(o,o+4),i*4);tint.set(blades.subarray(o+4,o+7),i*3);const s=blades[o+7];turn.set([s*TAU,0,s],i*3);}
    const mesh=instanced(shape('tuft'+count,()=>tuft(count,bent)),n,{spot:[spot,4],turn:[turn,3],tint:[tint,3]},material);mesh.castShadow=false;mesh.userData.grass=true;return mesh;
  });
}
// Fine grass round a scene that the eye comes close to. It grows only where the meadow does,
// in the meadow's own colors, and the same scene always gets the same blades.
export class Lawn{
  constructor(scene,{count=5200,reach=9}={}){
    Object.assign(this,{count,reach,key:null});const wide=n=>new Float32Array(count*n);
    const mesh=this.mesh=instanced(shape('blades',blades),0,{spot:[wide(4),4],turn:[wide(3),3],tint:[wide(3),3]},turf(true));mesh.castShadow=false;mesh.visible=false;scene.add(mesh);
  }
  // `at` is the middle of the scene, `grass` the meadow of the place and `height` its ground,
  // all in metres. `near` is how close the eye is, from 0 to 1.
  show(at,grass,height,near,size=1){
    const {mesh,count}=this,R=this.reach*size;if(!(near>0)||!grass){season.scene.value.w=0;mesh.visible=false;return;}
    season.scene.value.set(at.x,at.z,R,near);const key=[grass.length,at.x.toFixed(1),at.z.toFixed(1),size].join();
    if(key!==this.key){
      this.key=key;const grown=new Map(),cell=(x,z)=>Math.round(x/1.1)+','+Math.round(z/1.1);
      for(let o=0;o<grass.length;o+=BLADE){const x=grass[o],z=grass[o+2];if(Math.abs(x-at.x)>R+3||Math.abs(z-at.z)>R+3)continue;for(let i=-1;i<2;i++)for(let j=-1;j<2;j++){const k=cell(x+i*1.1,z+j*1.1);if(!i&&!j||!grown.has(k))grown.set(k,o);}}
      const {spot,turn,tint}=mesh.geometry.attributes;let n=0;
      for(let i=0;i<count;i++){
        const r=R*((i+.5)/count)**.62,t=i*2.399963,x=at.x+Math.cos(t)*r+(chance(i,3)-.5)*.3,z=at.z+Math.sin(t)*r+(chance(3,i)-.5)*.3,o=grown.get(cell(x,z));if(o===undefined)continue;
        const s=chance(i,83);spot.array.set([x,height(x,z)-.01,z,(.2+.16*chance(i,79))*(1-.25*(r/R))*size],n*4);turn.array.set([s*TAU,0,s],n*3);const k=.8+chance(83,i)*.45;tint.array.set([grass[o+4]*k,grass[o+5]*k,grass[o+6]*k],n*3);n++;
      }
      for(const a of [spot,turn,tint])a.needsUpdate=true;mesh.geometry.instanceCount=n;
    }
    mesh.visible=mesh.geometry.instanceCount>0;
  }
}
