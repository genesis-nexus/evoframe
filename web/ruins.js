import { chance,model,noise,surface } from './architect.js';
import { M,chamfer,rect } from './blocks.js';

// Buildings that time and neglect have opened up. A ruin is a grid of cells, and each
// cell stops at its own height, so the broken outline is real and catches the light.
const TAU=Math.PI*2,FLOOR=9;
const stone=(wall,more)=>surface('ruin',wall,{lit:.07,...more});
export const R={
  umber:stone('#6b5a50'),ash:stone('#6f6c6c',{bay:7}),slate:stone('#565a63',{bay:9}),clay:stone('#7a5c4b',{bay:7.4}),soot:stone('#4a4547',{bay:8.6}),
  mega:stone('#5c5358',{bay:5.4,open:.7,lit:.16}),far:stone('#6a5d58',{bay:9,lit:.05}),
  gut:surface('gut','#7d6c60'),slabs:surface('plain','#7a6e66',{grain:.5,land:true}),rubble:surface('plain','#75685d',{grain:.7,land:true}),dark:surface('plain','#2f2b2d',{grain:.4}),
  rust:surface('metal','#74432c',{gloss:.25}),iron:surface('metal','#4a4a50',{gloss:.4}),rebar:surface('metal','#5a3a2a',{gloss:.2})
};
// Adds a part that was modeled on its own, turned, tilted and scaled. `lift` also moves
// the height that its materials measure from.
export function graft(m,draw,{a=0,b=0,z=0,yaw=0,tilt=0,roll=0,size=1,lift=false}){
  const part=model();draw(part);const base=m.P.length/3,info=m.faces.length,[cy,sy,ct,st,cr,sr]=[Math.cos(yaw),Math.sin(yaw),Math.cos(tilt),Math.sin(tilt),Math.cos(roll),Math.sin(roll)];
  const spin=(x,y,q)=>{const X=x*ct+q*st,Q=-x*st+q*ct,Y=y*cr-Q*sr,Z=y*sr+Q*cr;return [X*cy-Y*sy,X*sy+Y*cy,Z];};
  for(let i=0;i<part.P.length;i+=3){const p=spin(part.P[i]*size,part.P[i+1]*size,part.P[i+2]*size);m.P.push(p[0]+a,p[1]+b,p[2]+z);m.N.push(...spin(part.N[i],part.N[i+1],part.N[i+2]));}
  for(const x of part.T)m.T.push(x);for(const i of part.I)m.I.push(i+base);for(const x of part.M)m.M.push(x);for(const f of part.F)m.F.push(f+info);for(const f of part.faces)m.faces.push(lift?[f[0],f[1]*size,f[2]*size+z,f[3]]:f);
}
export function chunk(m,a,b,z,s,seed,mat=R.rubble){
  graft(m,p=>{const w=s*(.6+chance(seed,1)),d=s*(.5+chance(seed,2)*.8),h=s*(.18+chance(seed,3)*.6);p.prism([[-w,-d*.8],[w*.7,-d],[w,d*.6],[-w*.6,d]],-h/2,h/2,mat,{seed});if(chance(seed,9)>.62)for(let i=0;i<3;i++)p.bar([w*.6,(i-1)*d*.4,0],[w*1.5+i,(i-1)*d*.5,h*(i-.6)],.12*Math.min(2,s*.3),R.rebar,4);},
    {a,b,z:z+s*.12,yaw:chance(seed,4)*TAU,tilt:(chance(seed,5)-.5)*1.1,roll:(chance(seed,6)-.5)*1.1});
}
export function antenna(m,a,b,z,h,seed=1){
  const r=h*.035;for(const [x,y] of [[-1,-1],[1,-1],[1,1],[-1,1]])m.bar([a+x*r,b+y*r,z],[a,b,z+h*.62],.32,R.iron,4);
  for(let i=0;i<6;i++){const k=i/6,q=r*(1-k);m.bar([a-q,b+q,z+h*.62*k],[a+q*.84,b+q*.84,z+h*.62*(k+.16)],.2,R.iron,4);}
  m.bar([a,b,z+h*.6],[a,b,z+h],.4,R.iron,5);for(let i=0;i<3;i++){const q=z+h*(.66+i*.09),l=(3-i)*1.4;m.bar([a-l,b,q],[a+l,b,q],.2,R.iron,4);}
  if(seed%2===0)m.turned(a,b,z+h,[[0,0],[1.3,1.1],[0,2.4]],M.beacon,{sides:8});
}
// `wreck` is the share of the height that may be missing, `cell` the size of a cell.
export function ruin(m,a,b,z,w,d,h,{seed=1,cell=12,wreck=.35,mat=R.umber,frames=true,masts=1,ledges=false,lean=0}={}){
  const n=Math.max(2,Math.round(w*2/cell)),k=Math.max(2,Math.round(d*2/cell)),cw=w*2/n,cd=d*2/k,q=chance(seed,1)*TAU,cos=Math.cos(q),sin=Math.sin(q),cache=[];
  const H=(i,j)=>{
    if(i<0||j<0||i>=n||j>=k)return 0;
    return cache[j*n+i]??=(()=>{const x=(i+.5)/n-.5,y=(j+.5)/k-.5,t=Math.max(0,(x*cos+y*sin)*1.9-.12+(noise(i*.55+seed*3.1,j*.55+seed)-.5)*1.3+(chance(i+seed,j*5)>.86?.35:0));return Math.max(1,Math.round(h*(1-wreck*Math.min(1,t))/FLOOR))*FLOOR;})();
  };
  const at=(x,y,q)=>[x+lean*q,y,z+q];
  for(let i=0;i<n;i++)for(let j=0;j<k;j++){
    const top=H(i,j),x0=a-w+i*cw,x1=x0+cw,y0=b-d+j*cd,y1=y0+cd,u=i*cw,v=j*cd;
    for(const [ni,nj,p,r,u0,u1,L] of [[i,j-1,[x0,y0],[x1,y0],u,u+cw,w*2],[i+1,j,[x1,y0],[x1,y1],v,v+cd,d*2],[i,j+1,[x1,y1],[x0,y1],w*2-u-cw,w*2-u,w*2],[i-1,j,[x0,y1],[x0,y0],d*2-v-cd,d*2-v,d*2]]){
      const low=H(ni,nj);if(top<=low)continue;const outside=ni<0||nj<0||ni>=n||nj>=k,side=ni<i?3:nj<j?0:ni>i?1:2;
      m.quad(at(...p,low),at(...r,low),at(...r,top),at(...p,top),outside?mat:R.gut,{size:cell<18?24:60,uv:[u0,low,u1,top],info:m.face(L,h,0,seed+side*5)});
    }
    m.quad(at(x0,y0,top),at(x1,y0,top),at(x1,y1,top),at(x0,y1,top),R.slabs,{size:20,uv:[x0,y0,x1,y1],n:[0,0,1]});
    const c=chance(i*3+seed,j*7),edge=i===0||j===0||i===n-1||j===k-1;
    if(frames&&top>FLOOR*3){
      // Bare floors and columns outlast the walls.
      const levels=top<h*.97&&c>.35?1+Math.floor(c*3.4):0;
      for(let f=1;f<=levels;f++){const Z=top+f*FLOOR,s=1-f*.1*chance(i,j+f);if(f<levels||c>.6)m.box((x0+x1)/2+lean*Z,(y0+y1)/2,z+Z-1.1,cw*.5*s,cd*.5*s,1.1,R.slabs);for(const [x,y] of [[x0+1,y1-1],[x1-1,y1-1],[x1-1,y0+1]])if(chance(x,y+f)>.22)m.bar(at(x,y,Z-FLOOR),at(x,y,Z-(f===levels?chance(f,x)*5:0)),.55,R.slabs,4);}
      if(c>.5)for(let r=0;r<4;r++){const x=x0+cw*chance(r,i+seed),y=y0+cd*chance(j,r+seed);m.bar(at(x,y,top+levels*FLOOR-2),at(x+(chance(r,c*9)-.5)*4,y+(chance(c*7,r)-.5)*4,top+levels*FLOOR+3+chance(r,j)*8),.2,R.rebar,3);}
      if(c<.3)for(let r=0;r<2;r++)chunk(m,x0+cw*chance(i,r+3)+lean*top,y0+cd*chance(r+5,j),z+top,2.4+chance(r,i)*2.6,seed+i*7+j*3+r);
    }
    if(ledges&&edge)for(let f=1;f*FLOOR<top;f++){if(chance(i*5+j,f+seed)<.24)continue;const g=chance(f,i+j*3)*1.4+.5;if(j===k-1)m.box((x0+x1)/2,y1+g/2,z+f*FLOOR-.2,cw*.5,g,1.1,R.slabs);if(i===n-1)m.box(x1+g/2,(y0+y1)/2,z+f*FLOOR-.2,g,cd*.5,1.1,R.slabs);if(i===0)m.box(x0-g/2,(y0+y1)/2,z+f*FLOOR-.2,g,cd*.5,1.1,R.slabs);}
  }
  if(masts){
    let best=[0,0];for(let i=0;i<n;i++)for(let j=0;j<k;j++)if(H(i,j)>H(...best))best=[i,j];
    for(let s=0;s<masts;s++){const i=Math.min(n-1,best[0]+(s%2)),j=Math.min(k-1,best[1]+(s>>1)),t=H(i,j);antenna(m,a-w+(i+.5)*cw+lean*t,b-d+(j+.5)*cd,z+t,h*(.17-s*.035)+8,seed+s);}
  }
  return H;
}
// Shattered concrete that has slid down against a wall.
export function heap(m,a,b,z,r,h,seed=1){
  const n=12,k=16,f=m.face(r*2,r*2,z,seed),grid=[],hat=(x,y)=>{const q=Math.hypot(x,y)/r;return q>=1?-1:h*(1-q)**1.3*(.55+.9*noise(x*.13+seed*3,y*.13+7))+noise(x*.6,y*.6+seed)*h*.13;};
  for(let i=0;i<=n;i++){const row=[];for(let j=0;j<=k;j++){const q=i/n*r,t=j/k*TAU,x=Math.cos(t)*q,y=Math.sin(t)*q,e=.8,gx=(hat(x+e,y)-hat(x-e,y))/(2*e),gy=(hat(x,y+e)-hat(x,y-e))/(2*e),l=Math.hypot(gx,gy,1);row.push(m.vertex([a+x,b+y,z+hat(x,y)],[-gx/l,-gy/l,1/l],x,y));}grid.push(row);}
  for(let i=0;i<n;i++)for(let j=0;j<k;j++){m.tri(grid[i][j],grid[i+1][j],grid[i+1][j+1],R.rubble,f);m.tri(grid[i][j],grid[i+1][j+1],grid[i][j+1],R.rubble,f);}
  for(let i=0;i<r*1.1;i++){const q=chance(seed,i)**.7*r*1.12,t=chance(i,seed+4)*TAU,x=Math.cos(t)*q,y=Math.sin(t)*q;chunk(m,a+x,b+y,z+Math.max(0,hat(x,y)),1.2+chance(i,seed+8)**2*5.4,seed*17+i,i%5?R.rubble:R.slabs);}
  for(let i=0;i<4;i++){const t=chance(i,seed+3)*TAU,x=Math.cos(t)*r*.5,y=Math.sin(t)*r*.5,l=r*(.5+.4*chance(seed,i+6));m.bar([a+x,b+y,z+h*.2],[a+x+Math.cos(t+1)*l,b+y+Math.sin(t+1)*l,z+h*(.5+chance(i,seed)*.9)],.55,i%2?R.rust:R.slabs,4);}
}
// The Bastion: a tower that braces itself against the ground with four great struts.
export function bastion(m,a,b,z,h){
  const p=(w,d,x=0,y=0)=>[a+x,b+y,z,w,d];
  ruin(m,...p(30,30),h,{seed:5,cell:10,wreck:.07,mat:R.mega,masts:4});
  for(const [x,y,w,d,k,s] of [[-34,4,9,22,.86,7],[34,-2,9,20,.78,9],[2,33,20,8,.7,11],[-18,34,7,8,.92,13],[22,33,6,8,.56,15]])ruin(m,a+x,b+y,z,w,d,h*k,{seed:s,cell:9,wreck:.16,mat:R.mega,masts:s===7?1:0});
  for(const [x,y] of [[-1,.35],[1,.35],[-.75,-.8],[.8,-.75]]){
    const foot=[a+x*128,b+y*96,z],head=[a+x*30,b+y*26,z+h*.4],lerp=(k,q=0)=>[foot[0]+(head[0]-foot[0])*k,foot[1]+(head[1]-foot[1])*k,foot[2]+(head[2]-foot[2])*k+q];
    m.bar(foot,head,5.2,R.dark,4);m.bar(lerp(0,-1),lerp(.92,-24),3.2,R.iron,4);for(let i=1;i<9;i++)m.bar(lerp(i/9.4),lerp((i+.5)/9.4,-24*(i/9.4)-3),1.1,R.rust,4);
    m.prism(chamfer(foot[0],foot[1],15,12,4),z-2,z+13,R.slabs,{inset:.2});
  }
  for(const k of [.24,.47,.69]){m.prism(chamfer(a,b+3,47-k*8,44-k*8,12),z+h*k,z+h*k+4,R.dark,{});for(const [x,y] of [[-40,20],[40,16],[0,44]])m.box(a+x*(1-k*.2),b+y,z+h*k+4,3,3,3,k===.47?M.beacon:R.iron);}
  m.prism(rect(a,b+46,16,14),z,z+26,R.dark,{inset:.14});m.box(a,b+58.4,z,7,1,15,R.iron);for(let i=0;i<5;i++)m.box(a-12+i*6,b+59.4,z+18,1.4,.4,1.4,M.beacon);
}
// A length of raised highway that ends in mid-air.
export function overpass(m,a0,a1,b,z,{w=15,drop=0,seed=1}={}){
  const n=Math.max(2,Math.round((a1-a0)/12)),h=i=>z-drop*Math.max(0,i/n-.62)**2*6.9;
  for(let i=0;i<n;i++){const x0=a0+(a1-a0)*i/n,x1=a0+(a1-a0)*(i+1)/n,q0=h(i),q1=h(i+1),cut=i===n-1?5:0;
    m.quad([x0,b-w,q0],[x1-cut,b-w,q1],[x1,b+w,q1],[x0,b+w,q0],R.slabs,{size:14,n:[0,0,1]});m.quad([x1,b+w,q1-5],[x0,b+w,q0-5],[x0,b+w,q0+3],[x1,b+w,q1+3],R.slabs,{size:14});m.quad([x1,b+w-1.6,q1-12],[x0,b+w-1.6,q0-12],[x0,b+w-1.6,q0-5],[x1,b+w-1.6,q1-5],R.dark,{size:14});
    m.quad([x0,b+w,q0-12],[x1,b+w,q1-12],[x1,b-w,q1-12],[x0,b-w,q0-12],R.dark,{size:20});if(i%2&&chance(i,seed)>.3)for(let k=0;k<3;k++)m.bar([x0+k*4,b+w,q0+3],[x0+k*4,b+w,q0+7],.25,R.iron,4);}
  for(let i=1;i<n;i+=4){const x=a0+(a1-a0)*i/n;m.prism(chamfer(x,b,5,7,1.6),-6,h(i)-12,R.slabs,{seed:i});m.prism(rect(x,b,7,w),h(i)-17,h(i)-12,R.slabs);}
  for(let r=0;r<9;r++)m.bar([a1-3,b-w+r*w*.25,h(n)-3-r%3*3],[a1+4+chance(r,seed)*11,b-w+r*w*.25,h(n)-6-chance(seed,r)*14],.28,R.rebar,3);
}
