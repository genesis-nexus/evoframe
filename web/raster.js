// A small deferred renderer for figures. Meshes are built in metres in a frame
// with x to the right of the screen, y away from the viewer and z up. The camera
// matches the 2:1 floor in art.js, so figures and furniture share one projection.
export const PER_METRE=50;
// Meshes and shading simplify as figures shrink. Scale is in pixels per metre.
export const detail=scale=>scale<34?0:scale<142?1:2;
const SS=2,RISE=Math.sqrt(1-.49*.49);
let SIN=.49,COS=RISE,right=[Math.SQRT1_2,-Math.SQRT1_2],front=[Math.SQRT1_2,Math.SQRT1_2];
// Turns the camera for the figures that follow. `sin` is the sine of its pitch and `yaw`
// the direction of the eye around the scene. Without arguments it returns to the map view.
export function aim(sin=.49,yaw=Math.PI/4){SIN=sin;COS=Math.sqrt(1-sin*sin);const c=Math.cos(yaw),s=Math.sin(yaw);right=[c,-s];front=[s,c];}

// Colors are lit in linear light. A square root is close to the display curve.
export function linear(hex,k=1){
  const v=parseInt(hex.slice(1,7),16);
  return [16,8,0].map(s=>((v>>s&255)/255)**2*k);
}
const library=[null];
// kind: 0 hard, 1 cloth, 2 skin, 3 hair, 4 glowing, 5 occluder. An optional paint
// function gets the surface coordinates, a color to change and whether the view is close.
export function material(color,kind=1,more={}){
  const m={kind,rgb:linear(color),gloss:0,fine:false,paint:null,two:false,...more,id:library.length};
  library.push(m);return m;
}
const HOLE=material('#000000',5);

let vCap=0,tCap=0,P,N,L,S,I,TM,nv=0,nt=0;
function room(v,t){
  if(nv+v>vCap){
    vCap=Math.max(vCap*2,nv+v,4096);
    const grow=(old,n)=>{const a=new Float32Array(vCap*n);if(old)a.set(old);return a;};
    P=grow(P,3);N=grow(N,3);L=grow(L,3);S=grow(S,3);
  }
  if(nt+t>tCap){
    tCap=Math.max(tCap*2,nt+t,8192);
    const a=new Int32Array(tCap*3),m=new Uint16Array(tCap);
    if(I){a.set(I);m.set(TM);}I=a;TM=m;
  }
}
export function reset(){nv=0;nt=0;}
// Rows run along the axis of a form, columns run around it. Columns wrap when the
// first and last share a position. Normals follow from neighboring vertices.
export function grid(rows,cols,mat,put,wrap=true){
  room(rows*cols,(rows-1)*(cols-1)*2);
  const base=nv,out=[0,0,0,0,0,0];
  for(let r=0;r<rows;r++)for(let c=0;c<cols;c++){
    put(r,c,out);
    const i=(base+r*cols+c)*3;
    for(let k=0;k<3;k++){P[i+k]=out[k];L[i+k]=out[3+k];}
  }
  const at=(r,c)=>(base+r*cols+c)*3;
  for(let r=0;r<rows;r++)for(let c=0;c<cols;c++){
    const a=wrap&&c===0?at(r,cols-2):at(r,Math.max(0,c-1)),d=wrap&&c===cols-1?at(r,1):at(r,Math.min(cols-1,c+1));
    const e=at(Math.max(0,r-1),c),f=at(Math.min(rows-1,r+1),c),i=at(r,c);
    let ux=P[d]-P[a],uy=P[d+1]-P[a+1],uz=P[d+2]-P[a+2];
    const vx=P[f]-P[e],vy=P[f+1]-P[e+1],vz=P[f+2]-P[e+2];
    if(ux*ux+uy*uy+uz*uz<1e-12){
      // At a pole, borrow the neighboring ring so the cap stays smooth.
      const q=r===0?1:rows-2,g=at(q,wrap&&c===0?cols-2:Math.max(0,c-1)),h=at(q,wrap&&c===cols-1?1:Math.min(cols-1,c+1));
      ux=P[h]-P[g];uy=P[h+1]-P[g+1];uz=P[h+2]-P[g+2];
    }
    const x=uy*vz-uz*vy,y=uz*vx-ux*vz,z=ux*vy-uy*vx,l=Math.sqrt(x*x+y*y+z*z)||1;
    N[i]=x/l;N[i+1]=y/l;N[i+2]=z/l;
  }
  const pick=typeof mat==='function';
  for(let r=0;r<rows-1;r++)for(let c=0;c<cols-1;c++){
    const a=base+r*cols+c,m=(pick?mat(r,c):mat).id;
    let j=nt*3;
    I[j++]=a;I[j++]=a+1;I[j++]=a+cols+1;I[j++]=a;I[j++]=a+cols+1;I[j]=a+cols;
    TM[nt++]=m;TM[nt++]=m;
  }
  nv+=rows*cols;
}
// Rigid parts such as a head are built once, then stamped through a frame.
export function bake(draw){
  const a=nv,b=nt;draw();
  const part={n:nv-a,t:nt-b,P:P.slice(a*3,nv*3),N:N.slice(a*3,nv*3),L:L.slice(a*3,nv*3),I:I.slice(b*3,nt*3).map(i=>i-a),M:TM.slice(b,nt)};
  nv=a;nt=b;return part;
}
export function stamp(part,at,frame,size=1,flip=1){
  room(part.n,part.t);
  const {f,s,u}=frame,base=nv;
  for(let i=0,j=nv*3;i<part.n*3;i+=3,j+=3){
    const x=part.P[i]*size,y=part.P[i+1]*size*flip,z=part.P[i+2]*size;
    const a=part.N[i],b=part.N[i+1]*flip,c=part.N[i+2];
    for(let k=0;k<3;k++){
      P[j+k]=at[k]+f[k]*x+s[k]*y+u[k]*z;
      N[j+k]=f[k]*a+s[k]*b+u[k]*c;
      L[j+k]=part.L[i+k];
    }
  }
  for(let i=0;i<part.t;i++){
    I[(nt+i)*3]=base+part.I[i*3];
    I[(nt+i)*3+1]=base+part.I[i*3+(flip<0?2:1)];
    I[(nt+i)*3+2]=base+part.I[i*3+(flip<0?1:2)];
    TM[nt+i]=part.M[i];
  }
  nv+=part.n;nt+=part.t;
}
// Scenery that can hide part of a figure is written to depth and never colored.
// Bounds are in floor units along the two floor axes and up the screen. Their
// oversized normal keeps them out of the figure's own bounds.
export function occluder([a0,a1,b0,b1,z0,z1]){
  room(8,12);
  const k=Math.SQRT2/PER_METRE,base=nv;
  for(const z of [z0,z1])for(const [a,b] of [[a0,b0],[a1,b0],[a1,b1],[a0,b1]]){
    const i=nv++*3;
    P[i]=(a*right[0]+b*right[1])*k;P[i+1]=-(a*front[0]+b*front[1])*k;P[i+2]=z/(PER_METRE*RISE);N[i+2]=2;
  }
  for(const [a,b,c,d] of [[4,5,6,7],[3,2,6,7],[1,2,6,5]])for(const t of [[a,b,c],[a,c,d]]){
    for(let j=0;j<3;j++)I[nt*3+j]=base+t[j];
    TM[nt++]=HOLE.id;
  }
}
let cap=0,depth,id,B1,B2,pixels,words,shadeCap=0,shade,blur;
function canvasFor(ctx,store,w,h){
  if(!store.canvas||store.canvas.width<w||store.canvas.height<h){
    const W=Math.max(w+8,store.canvas?.width||64),H=Math.max(h+8,store.canvas?.height||96);
    store.canvas=typeof OffscreenCanvas==='function'?new OffscreenCanvas(W,H):
      typeof document==='object'?Object.assign(document.createElement('canvas'),{width:W,height:H}):new ctx.canvas.constructor(W,H);
    // Written pixel by pixel, so it stays in main memory instead of crossing to the graphics card.
    store.brush=store.canvas.getContext('2d',{willReadFrequently:true});
  }
  if(!pixels||pixels.width<w||pixels.height<h){
    pixels=store.brush.createImageData(Math.max(w,pixels?.width||192),Math.max(h,pixels?.height||256));
    words=new Uint32Array(pixels.data.buffer,pixels.data.byteOffset,pixels.width*pixels.height);
  }
}
function raster(w,h){
  const n=w*h;
  if(n>cap){cap=n*1.3|0;depth=new Float32Array(cap);id=new Int32Array(cap);B1=new Float32Array(cap);B2=new Float32Array(cap);}
  // Local references let the engine keep these buffers in registers.
  const far=depth,tag=id,u1=B1,u2=B2,I0=I,S0=S,M0=TM,count=nt;
  far.fill(1e9,0,n);tag.fill(0,0,n);
  for(let t=0,q=0;t<count;t++,q+=3){
    const a=I0[q]*3,b=I0[q+1]*3,c=I0[q+2]*3;
    const ax=S0[a],ay=S0[a+1],bx=S0[b],by=S0[b+1],cx=S0[c],cy=S0[c+1],ux=bx-ax,uy=by-ay,vx=cx-ax,vy=cy-ay;
    const area=ux*vy-vx*uy;
    if(area>=0&&(area===0||!library[M0[t]].two&&M0[t]!==HOLE.id))continue;
    let x0=ax<bx?ax:bx,x1=ax>bx?ax:bx,y0=ay<by?ay:by,y1=ay>by?ay:by;
    if(cx<x0)x0=cx;if(cx>x1)x1=cx;if(cy<y0)y0=cy;if(cy>y1)y1=cy;
    x0=Math.ceil(x0-.5);x1=Math.floor(x1-.5);y0=Math.ceil(y0-.5);y1=Math.floor(y1-.5);
    if(x0<0)x0=0;if(y0<0)y0=0;if(x1>=w)x1=w-1;if(y1>=h)y1=h-1;
    if(x0>x1||y0>y1)continue;
    const inv=1/area,az=S0[a+2],dz1=S0[b+2]-az,dz2=S0[c+2]-az,d1=vy*inv,d2=-uy*inv;
    for(let y=y0;y<=y1;y++){
      const py=y+.5-ay,px=x0+.5-ax;
      let w1=(px*vy-vx*py)*inv,w2=(ux*py-px*uy)*inv,entered=false;
      for(let i=y*w+x0,e=y*w+x1;i<=e;i++,w1+=d1,w2+=d2){
        if(w1<-1e-6||w2<-1e-6||w1+w2>1.000001){if(entered)break;continue;}
        entered=true;
        const z=az+w1*dz1+w2*dz2;
        if(z<far[i]){far[i]=z;tag[i]=t+1;u1[i]=w1;u2[i]=w2;}
      }
    }
  }
}
function fill(ax,ay,bx,by,cx,cy,w,h,value){
  const shade0=shade;
  let x0=Math.floor(Math.min(ax,bx,cx)),x1=Math.floor(Math.max(ax,bx,cx)),y0=Math.floor(Math.min(ay,by,cy)),y1=Math.floor(Math.max(ay,by,cy));
  if(x0<0)x0=0;if(y0<0)y0=0;if(x1>=w)x1=w-1;if(y1>=h)y1=h-1;
  if(x1-x0<2&&y1-y0<2&&value){for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++)shade0[y*w+x]=value;return true;}
  const ux=bx-ax,uy=by-ay,vx=cx-ax,vy=cy-ay,area=ux*vy-vx*uy;
  if(area<1e-6&&area>-1e-6)return false;
  const inv=1/area;
  for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
    const px=x+.5-ax,py=y+.5-ay,w1=(px*vy-vx*py)*inv,w2=(ux*py-px*uy)*inv;
    if(w1>-.03&&w2>-.03&&w1+w2<1.03)shade0[y*w+x]=value;
  }
  return false;
}
function soften(from,to,count,lines,step,skip,r){
  const k=1/(2*r+1);
  for(let j=0;j<lines;j++){
    let sum=0;const o=j*skip;
    for(let i=0;i<=r&&i<count;i++)sum+=from[o+i*step];
    for(let i=0;i<count;i++){
      to[o+i*step]=sum*k;
      if(i+r+1<count)sum+=from[o+(i+r+1)*step];
      if(i-r>=0)sum-=from[o+(i-r)*step];
    }
  }
}
// The figure's outline is laid on the floor along the light, softened, and taken
// away again wherever furniture covers the floor. A coarse map is enough for this.
function castShadow(w,h,ox,oy,scale,kx,ky){
  const n=w*h;
  if(n>shadeCap){shadeCap=n*1.3|0;shade=new Float32Array(shadeCap);blur=new Float32Array(shadeCap);}
  shade.fill(0,0,n);
  let holes=false;
  const p=P,I0=I,M0=TM,count=nt,k=SIN*scale,lx=kx*scale,ly=ky*k,none=HOLE.id;
  for(let t=0;t<count;t++){
    if(M0[t]===none){holes=true;continue;}
    const q=t*3,a=I0[q]*3,b=I0[q+1]*3,c=I0[q+2]*3;
    // Triangles come in pairs. If one is smaller than a cell, the pair needs only one mark.
    if(fill(ox+p[a]*scale-lx*p[a+2],oy-p[a+1]*k+ly*p[a+2],ox+p[b]*scale-lx*p[b+2],oy-p[b+1]*k+ly*p[b+2],ox+p[c]*scale-lx*p[c+2],oy-p[c+1]*k+ly*p[c+2],w,h,1)&&(t&1)===0)t++;
  }
  const r=Math.max(1,Math.round(scale*.03));
  soften(shade,blur,w,h,1,w,r);soften(blur,shade,h,w,w,1,Math.max(1,r>>1));
  if(holes)for(let t=0,q=0;t<nt;t++,q+=3)if(TM[t]===HOLE.id){
    const v=j=>{const i=I[q+j]*3;return [ox+P[i]*scale,oy-(P[i+1]*SIN+P[i+2]*COS)*scale];};
    fill(...v(0),...v(1),...v(2),w,h,0);
  }
}
// Default light: a soft key over the viewer's left shoulder and a cool sky.
export const daylight={dir:[-.52,-.5,.69],key:[1.14,1.06,.93],sky:[.36,.42,.5],ground:[.21,.18,.16],rim:[.34,.42,.52],shadow:.36};
// Current light, unpacked once per figure.
let sr=0,sg=0,sb=0,close=false,lx,ly,lz,k0,k1,k2,s0,s1,s2,g0,g1,g2,r0,r1,r2,hx,hy,hz,near,n0,n1,n2,p0,p1,p2;
function setLight({dir,key,sky,ground,rim,near:lamp}){
  [lx,ly,lz]=dir;[k0,k1,k2]=key;[s0,s1,s2]=sky;[g0,g1,g2]=ground;[r0,r1,r2]=rim;
  const l=1/Math.hypot(lx,ly-COS,lz+SIN);hx=lx*l;hy=(ly-COS)*l;hz=(lz+SIN)*l;
  near=!!lamp;if(lamp){[n0,n1,n2]=lamp.rgb;[p0,p1,p2]=lamp.at;}
}
const tone=[0,0,0],EDGE=[.24,.17,.12,.13];
function shadeSample(i,lit,ao){
  const t=(id[i]-1)*3,b=B1[i],c=B2[i],a=1-b-c,mat=library[TM[id[i]-1]],kind=mat.kind;
  const p=I[t]*3,q=I[t+1]*3,r=I[t+2]*3;
  let nx=N[p]*a+N[q]*b+N[r]*c,ny=N[p+1]*a+N[q+1]*b+N[r+1]*c,nz=N[p+2]*a+N[q+2]*b+N[r+2]*c;
  const l=1/(Math.sqrt(nx*nx+ny*ny+nz*nz)||1);nx*=l;ny*=l;nz*=l;
  // Facing toward the viewer. A reversed cloth surface shades from its inside.
  let nv=nz*SIN-ny*COS;
  if(nv<0&&mat.two){nx=-nx;ny=-ny;nz=-nz;nv=-nv;}
  nv=nv<0?0:nv>1?1:nv;
  const rgb=mat.rgb;let cr=rgb[0],cg=rgb[1],cb=rgb[2],gloss=mat.gloss;
  if(mat.paint){
    tone[0]=cr;tone[1]=cg;tone[2]=cb;
    const more=mat.paint(L[p]*a+L[q]*b+L[r]*c,L[p+1]*a+L[q+1]*b+L[r+1]*c,L[p+2]*a+L[q+2]*b+L[r+2]*c,tone,close);
    cr=tone[0];cg=tone[1];cb=tone[2];if(more!==undefined)gloss=more;
  }
  if(kind===4){sr+=cr;sg+=cg;sb+=cb;return;}
  const nl=nx*lx+ny*ly+nz*lz,up=.5+.5*nz,low=1-up;
  let dr,dg,db;
  if(kind===2){
    // Red light travels further under skin than green or blue.
    dr=(nl+.3)*.769;dg=(nl+.17)*.855;db=(nl+.12)*.893;
    dr=dr<0?0:dr*(.3+.7*lit);dg=dg<0?0:dg*(.12+.88*lit);db=db<0?0:db*(.08+.92*lit);
  }else{dr=(nl+.08)*.926;dr=dr<0?0:dr*lit;dg=db=dr;}
  let R=k0*dr+(s0*up+g0*low)*ao,G=k1*dg+(s1*up+g1*low)*ao,B=k2*db+(s2*up+g2*low)*ao;
  if(near){
    const X=P[p]*a+P[q]*b+P[r]*c-p0,Y=P[p+1]*a+P[q+1]*b+P[r+1]*c-p1,Z=P[p+2]*a+P[q+2]*b+P[r+2]*c-p2;
    const d2=X*X+Y*Y+Z*Z,f=-(nx*X+ny*Y+nz*Z)/Math.sqrt(d2);
    if(f>-.2){const k=(f+.2)*.833/(1+d2*3.2)*ao;R+=n0*k;G+=n1*k;B+=n2*k;}
  }
  cr*=R;cg*=G;cb*=B;
  // Rim light from the sky behind, strongest on cloth fibers and hair.
  const edge=(1-nv)*(1-nv)*(1-nv)*(ny>0?1:.35)*ao*EDGE[kind];
  cr+=r0*edge;cg+=r1*edge;cb+=r2*edge;
  if(gloss>0){
    let s=nx*hx+ny*hy+nz*hz;
    if(s>.55){
      s*=s;s*=s;s*=s;if(kind!==3)s*=s;if(kind===0)s*=s;
      s*=gloss*(.25+.75*lit);
      // Hair tints its highlights. Other surfaces reflect the light itself.
      if(kind===3){const m=1.95/(cr+cg+cb+.06);cr+=k0*s*(.35+cr*m);cg+=k1*s*(.35+cg*m);cb+=k2*s*(.35+cb*m);}
      else{cr+=k0*s;cg+=k1*s;cb+=k2*s;}
    }
  }
  sr+=cr;sg+=cg;sb+=cb;
}
const gamma=new Uint8ClampedArray(4097);
for(let i=0;i<=4096;i++)gamma[i]=Math.round(Math.sqrt(i/4096)*255);
const encode=c=>{if(c>.8)c=.8+.2*(1-Math.exp((.8-c)*2.5));return gamma[c*4096|0];};
// Contact shading looks around each pixel, then walks toward the light.
const around=[[1,0],[-1,0],[0,1],[0,-1],[.7,.7],[-.7,.7],[.7,-.7],[-.7,-.7]],toLight=[.035,.075,.13,.21,.32];
const tap=new Int32Array(8),mx=new Int32Array(5),my=new Int32Array(5),mz=new Float64Array(5);
const shared={};
// Draw everything built since reset() at the brush's current transform. A store
// keeps the finished image, so live playback can show it again with redraw().
export function paint(ctx,light=daylight,store=shared){
  store.w=0;
  // Very large figures render at a capped resolution and are enlarged. Playback caps
  // them sooner. A paused view or an exported frame gets the finer version.
  const at=ctx.getTransform(),full=Math.abs(at.a)*PER_METRE,q=Math.min(1,(store.cap||260)/full);
  const scale=full*q,m={e:at.e*q,f:at.f*q},W=Math.ceil(ctx.canvas.width*q),H=Math.ceil(ctx.canvas.height*q);
  if(!nt||full<1)return;
  // Bounds of the figure and of its shadow, in pixels from the origin.
  let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9,u0=1e9,u1=-1e9,v0=1e9,v1=-1e9;
  const kx=light.dir[0]/light.dir[2],ky=light.dir[1]/light.dir[2];
  for(let i=0;i<nv*3;i+=3){
    if(N[i+2]===2)continue;
    const z=P[i+2],x=P[i],y=P[i+1]*SIN+z*COS,u=x-kx*z,v=(P[i+1]-ky*z)*SIN;
    if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y;
    if(u<u0)u0=u;if(u>u1)u1=u;if(v<v0)v0=v;if(v>v1)v1=v;
  }
  const level=detail(scale),pad=level?Math.ceil(scale*.09)+1:2,soft=Math.ceil(scale*.07)+1;
  const fx=Math.floor(m.e+x0*scale)-pad,fy=Math.floor(m.f-y1*scale)-pad;
  const left=Math.max(0,Math.min(fx,Math.floor(m.e+u0*scale)-soft)),top=Math.max(0,Math.min(fy,Math.floor(m.f-v1*scale)-soft));
  const w=Math.min(W,Math.max(Math.ceil(m.e+x1*scale)+pad,Math.ceil(m.e+u1*scale)+soft))-left;
  const h=Math.min(H,Math.max(Math.ceil(m.f-y0*scale)+pad,Math.ceil(m.f-v0*scale)+soft))-top;
  if(w<=0||h<=0)return;
  // Samples cover only the visible part of the figure itself.
  const bx=Math.max(left-pad,fx),by=Math.max(top-pad,fy),bw=Math.min(left+w+pad,Math.ceil(m.e+x1*scale)+pad)-bx,bh=Math.min(top+h+pad,Math.ceil(m.f-y0*scale)+pad)-by;
  const seen=bw>2*pad&&bh>2*pad,sw=bw*SS,sh=bh*SS;
  if(seen){
    const ox=(m.e-bx)*SS,oy=(m.f-by)*SS,k=scale*SS;
    for(let i=0;i<nv*3;i+=3){
      S[i]=ox+P[i]*k;S[i+1]=oy-(P[i+1]*SIN+P[i+2]*COS)*k;S[i+2]=P[i+1]*COS-P[i+2]*SIN;
    }
    raster(sw,sh);
  }
  const step=Math.max(1,scale/30),cw=Math.ceil(w/step)+2,ch=Math.ceil(h/step)+2;
  castShadow(cw,ch,(m.e-left)/step+.5,(m.f-top)/step+.5,scale/step,kx,ky);
  canvasFor(ctx,store,w,h);
  const out=pixels.data,stride=pixels.width,px=scale*SS;
  setLight(light);close=level>1;
  const taps=level>1?8:level?4:0,walk=level>1?5:level?3:0;
  for(let i=0;i<8;i++){const r=(i&1?.045:.085)*px;tap[i]=Math.round(around[i][0]*r)+Math.round(around[i][1]*r)*sw;}
  for(let i=0;i<5;i++){
    const d=toLight[level>1?i:i+1];mx[i]=Math.round(lx*d*px);my[i]=Math.round(-(ly*SIN+lz*COS)*d*px);mz[i]=(ly*COS-lz*SIN)*d;
  }
  const tags=id,far=depth,M0=TM,dim=shade,wide=words,each=8/taps,hole=HOLE.id,inv=1/step;
  let ao=1,lit=1;
  for(let y=0;y<h;y++){
    const sy=y*inv,cy=sy|0,ty=sy-cy,row=cy*cw,Y=y+top-by,inside=seen&&Y>=0&&Y<bh,tone0=y*stride;
    let known=false;
    for(let x=0;x<w;x++){
      const o=tone0+x,X=x+left-bx;
      let n=0,hidden=0,first=-1,same=true,tag=0,i=0;
      if(inside&&X>=0&&X<bw){
        i=(Y*sw+X)*SS;
        const q0=tags[i];
        if(q0&&q0===tags[i+1]&&q0===tags[i+sw]&&q0===tags[i+sw+1]){
          tag=M0[q0-1];if(tag===hole)hidden=4;else{n=4;first=i;}
        }else for(let k=0;k<4;k++){
          const j=k<2?i+k:i+sw+k-2,q=tags[j];
          if(!q)continue;
          const g=M0[q-1];
          if(g===hole){hidden++;continue;}
          n++;if(first<0){first=j;tag=g;}else if(g!==tag)same=false;
        }
      }
      let floor=0;
      if(n+hidden<4){
        const sx=x*inv,cx=sx|0,tx=sx-cx,e=row+cx,a=dim[e],b=dim[e+1],c=dim[e+cw],d=dim[e+cw+1];
        if(a+b+c+d>0)floor=((a+(b-a)*tx)*(1-ty)+(c+(d-c)*tx)*ty)*light.shadow*(1-(n+hidden)*.25);
      }
      if(!n){wide[o]=floor>.004?(floor*255)<<24|34<<16|14<<8|6:0;known=false;continue;}
      // Neighboring pixels share contact shading on a checkerboard.
      if(level&&(!known||!same||(x+y&1)===0)){
        const z=far[first];let hits=0;
        for(let k=0;k<taps;k++){
          const d=z-far[first+tap[k]];
          if(d>.012&&d<.34)hits+=(d>.062?1:(d-.012)*20)*(1-d*2.5*.4);
        }
        ao=1-hits*each*.135;if(ao<.22)ao=.22;
        const u=first%sw,v=(first-u)/sw;let block=0;
        for(let k=0;k<walk;k++){
          const U=u+mx[k],V=v+my[k];
          if(U<0||V<0||U>=sw||V>=sh)break;
          const d=z+mz[k]-far[V*sw+U];
          if(d>.014+k*.004&&d<.26)block+=level>1?.42:.5;
        }
        lit=block>.86?.14:1-block;known=true;
      }
      sr=sg=sb=0;let used=1;
      if(same&&n===4&&!library[tag].fine)shadeSample(i,lit,ao);
      else{
        used=0;
        for(let k=0;k<4;k++){
          const j=k<2?i+k:i+sw+k-2,q=tags[j];
          if(!q||M0[q-1]===hole||close&&same&&n===4&&(k===1||k===2))continue;
          shadeSample(j,lit,ao);used++;
        }
      }
      const f=n*.25,all=f+floor*(1-f),g=1/used,c=o*4;
      if(all>.999){wide[o]=255<<24|encode(sb*g)<<16|encode(sg*g)<<8|encode(sr*g);continue;}
      const a=f/all,b=1-a;
      out[c]=encode(sr*g)*a+6*b;out[c+1]=encode(sg*g)*a+14*b;out[c+2]=encode(sb*g)*a+34*b;out[c+3]=all*255;
    }
  }
  store.brush.putImageData(pixels,0,0,0,0,w,h);
  Object.assign(store,{w,h,x:left/q-at.e,y:top/q-at.f,q});
  redraw(ctx,store);
}
export function redraw(ctx,{canvas,w,h,x,y,q}){
  if(!w)return;
  const at=ctx.getTransform();
  let X=at.e+x,Y=at.f+y;
  // Whole pixels stay whole. Resampling would make a resting figure shimmer.
  if(q===1){X=Math.round(X);Y=Math.round(Y);}
  ctx.save();ctx.setTransform(1,0,0,1,0,0);
  ctx.drawImage(canvas,0,0,w,h,X,Y,w/q,h/q);
  ctx.restore();
}
