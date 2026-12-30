// A renderer for buildings, streets and trees. Models are lit once by a low sun, the
// sky and the light of the night, then kept as images, so a detailed city costs little
// to play back. Coordinates are floor units (a to the lower right, b to the lower left)
// and true height z. The projection matches iso() in art.js.
export const RISE=1.2328;
const VIEW=[.6164,.6164,.49],TAU=Math.PI*2;
const unit=v=>{const l=Math.sqrt(v[0]*v[0]+v[1]*v[1]+v[2]*v[2])||1;return [v[0]/l,v[1]/l,v[2]/l];};
export const SUN=unit([.74,-.4,.6]);
// The sun as people.js expects it: right, away from the viewer, up.
export const rgb=hex=>{const v=parseInt(hex.slice(1,7),16);return [16,8,0].map(s=>((v>>s&255)/255)**2.1);};
const seeds=new Float32Array(65536);
for(let i=0,k=11;i<65536;i++){k=k*16807%2147483647;seeds[i]=k/2147483647;}
export const chance=(x,y=0)=>seeds[(Math.floor(x)*73+Math.floor(y)*179)&65535];
export function noise(x,y){
  const a=Math.floor(x),b=Math.floor(y),u=x-a,v=y-b,s=u*u*(3-2*u),t=v*v*(3-2*v),p=(i,j)=>seeds[((i&255)+((j&255)<<8))];
  return (p(a,b)*(1-s)+p(a+1,b)*s)*(1-t)+(p(a,b+1)*(1-s)+p(a+1,b+1)*s)*t;
}

// ---- Models ----------------------------------------------------------------
// Each surface keeps its own coordinates: u along a wall, v up it, with the size of
// the wall. Materials use them to place windows, so detail stays sharp at any zoom.
export function model(){
  const P=[],N=[],T=[],I=[],M=[],F=[],faces=[];
  const vertex=(p,n,u,v)=>{P.push(p[0],p[1],p[2]);N.push(n[0],n[1],n[2]);T.push(u,v);return P.length/3-1;};
  const tri=(a,b,c,m,f)=>{I.push(a,b,c);M.push(m);F.push(f);};
  const face=(L,H,base,seed)=>faces.push([L,H,base,seed])-1;
  const self={P,N,T,I,M,F,faces,vertex,tri,face,
    // A flat quad, divided so that sky light can vary across it.
    quad(p,q,r,s,mat,{n,size=13,uv,info}={}){
      const U=[q[0]-p[0],q[1]-p[1],q[2]-p[2]],W=[s[0]-p[0],s[1]-p[1],s[2]-p[2]];
      n=n||unit([U[1]*W[2]-U[2]*W[1],U[2]*W[0]-U[0]*W[2],U[0]*W[1]-U[1]*W[0]]);
      const lu=Math.hypot(...U),lw=Math.hypot(...W),f=info??face(lu,lw,p[2],0),x=Math.max(1,Math.ceil(lu/size)),y=Math.max(1,Math.ceil(lw/size)),base=P.length/3,[u0,v0,u1,v1]=uv||[0,0,lu,lw];
      for(let j=0;j<=y;j++)for(let i=0;i<=x;i++){
        const a=i/x,b=j/y,mix=k=>(p[k]*(1-a)+q[k]*a)*(1-b)+(s[k]*(1-a)+r[k]*a)*b;
        vertex([mix(0),mix(1),mix(2)],n,u0+(u1-u0)*a,v0+(v1-v0)*b);
      }
      for(let j=0;j<y;j++)for(let i=0;i<x;i++){const a=base+j*(x+1)+i;tri(a,a+1,a+x+2,mat,f);tri(a,a+x+2,a+x+1,mat,f);}
    },
    // An upright form over a floor outline, listed counterclockwise from above.
    prism(points,z0,z1,mat,{top=mat,seed=1,inset=0,lean=[0,0],smooth=false,cap=true,wide}={}){
      const n=points.length,c=points.reduce((a,p)=>[a[0]+p[0]/n,a[1]+p[1]/n],[0,0]);
      const upper=points.map(([a,b])=>[c[0]+(a-c[0])*(1-inset)+lean[0],c[1]+(b-c[1])*(1-inset)+lean[1]]);
      const out=points.map((p,i)=>{const q=points[(i+1)%n],d=[q[0]-p[0],q[1]-p[1]],l=Math.hypot(...d)||1;return [d[1]/l,-d[0]/l,0];});
      let run=0;const total=points.reduce((a,p,i)=>a+Math.hypot(points[(i+1)%n][0]-p[0],points[(i+1)%n][1]-p[1]),0);
      const shared=smooth?face(wide||total,z1-z0,z0,seed):null;
      points.forEach((p,i)=>{
        const q=points[(i+1)%n],l=Math.hypot(q[0]-p[0],q[1]-p[1]);if(l<.01)return;
        const nn=out[i],P0=[p[0],p[1],z0],Q0=[q[0],q[1],z0],R=[...upper[(i+1)%n],z1],S=[...upper[i],z1];
        if(smooth){
          const prev=out[(i-1+n)%n],next=out[(i+1)%n],na=unit([nn[0]+prev[0],nn[1]+prev[1],inset*.4]),nb=unit([nn[0]+next[0],nn[1]+next[1],inset*.4]);
          const steps=Math.max(1,Math.ceil((z1-z0)/16)),row=[];
          for(let k=0;k<=steps;k++){const w=k/steps,mixp=(A,B)=>[A[0]+(B[0]-A[0])*w,A[1]+(B[1]-A[1])*w,A[2]+(B[2]-A[2])*w];row.push([vertex(mixp(P0,S),na,run,(z1-z0)*w),vertex(mixp(Q0,R),nb,run+l,(z1-z0)*w)]);}
          for(let k=0;k<steps;k++){tri(row[k][0],row[k][1],row[k+1][1],mat,shared);tri(row[k][0],row[k+1][1],row[k+1][0],mat,shared);}
        }else self.quad(P0,Q0,R,S,mat,{info:face(l,z1-z0,z0,seed+i*17),uv:[0,0,l,z1-z0]});
        run+=l;
      });
      if(cap)self.cap(upper,z1,top,seed);
      return upper;
    },
    cap(points,z,mat,seed=1){
      const n=points.length,c=points.reduce((a,p)=>[a[0]+p[0]/n,a[1]+p[1]/n],[0,0]),r=Math.max(...points.map(p=>Math.hypot(p[0]-c[0],p[1]-c[1]))),f=face(r*2,r*2,z,seed);
      const ring=k=>points.map(p=>vertex([c[0]+(p[0]-c[0])*k,c[1]+(p[1]-c[1])*k,z],[0,0,1],p[0]*k+c[0]*(1-k),p[1]*k+c[1]*(1-k)));
      const outer=ring(1),mid=ring(.72),middle=vertex([...c,z],[0,0,1],...c);
      for(let i=0;i<n;i++){const j=(i+1)%n;tri(outer[i],outer[j],mid[j],mat,f);tri(outer[i],mid[j],mid[i],mat,f);tri(mid[i],mid[j],middle,mat,f);}
    },
    box(a,b,z,w,d,h,mat,more={}){return self.prism([[a-w,b-d],[a+w,b-d],[a+w,b+d],[a-w,b+d]],z,z+h,mat,more);},
    // A ledge that follows an outline. The profile lists [outward, up] steps.
    ledge(points,z,profile,mat){
      const n=points.length,edge=k=>points.map((p,i)=>{
        const a=points[(i-1+n)%n],q=points[(i+1)%n],e=unit([p[1]-a[1],a[0]-p[0],0]),f=unit([q[1]-p[1],p[0]-q[0],0]),m=[e[0]+f[0],e[1]+f[1]],s=k/Math.max(.35,1+e[0]*f[0]+e[1]*f[1]);return [p[0]+m[0]*s,p[1]+m[1]*s];
      });
      for(let k=1;k<profile.length;k++){
        const lower=edge(profile[k-1][0]),upper=edge(profile[k][0]),za=z+profile[k-1][1],zb=z+profile[k][1];
        for(let i=0;i<n;i++){const j=(i+1)%n;self.quad([...lower[i],za],[...lower[j],za],[...upper[j],zb],[...upper[i],zb],mat,{size:40});}
      }
    },
    // A turned form such as a dome, tank, column or spire.
    turned(a,b,z,profile,mat,{sides=20,flat=false,twist=0,wide}={}){
      const total=profile.at(-1)[1]-profile[0][1],f=face(wide||TAU*Math.max(...profile.map(p=>p[0])),total,z,3);
      for(let k=1;k<profile.length;k++){
        const [r0,h0]=profile[k-1],[r1,h1]=profile[k],slope=unit([h1-h0,0,r0-r1]);
        for(let i=0;i<sides;i++){
          const A=(i+twist)/sides*TAU,B=(i+1+twist)/sides*TAU,m=(A+B)/2,at=(r,t,h)=>[a+Math.cos(t)*r,b+Math.sin(t)*r,z+h],nn=t=>[Math.cos(t)*slope[0],Math.sin(t)*slope[0],slope[2]];
          const u=t=>t/TAU*(wide||TAU*Math.max(r0,r1)),na=nn(flat?m:A),nb=nn(flat?m:B);
          const p=vertex(at(r0,A,h0),na,u(A),h0),q=vertex(at(r0,B,h0),nb,u(B),h0),r=vertex(at(r1,B,h1),nb,u(B),h1),s=vertex(at(r1,A,h1),na,u(A),h1);
          if(r0>0)tri(p,q,r,mat,f);if(r1>0)tri(p,r,s,mat,f);
        }
      }
    },
    // A slender bar between two points.
    bar(p,q,r,mat,sides=5){
      const t=unit([q[0]-p[0],q[1]-p[1],q[2]-p[2]]),x=unit(Math.abs(t[2])<.9?[t[1],-t[0],0]:[0,t[2],-t[1]]),y=[t[1]*x[2]-t[2]*x[1],t[2]*x[0]-t[0]*x[2],t[0]*x[1]-t[1]*x[0]],f=face(r*6,1,p[2],5);
      const ring=o=>Array.from({length:sides+1},(_,i)=>{const c=Math.cos(i/sides*TAU),s=Math.sin(i/sides*TAU),n=[x[0]*c+y[0]*s,x[1]*c+y[1]*s,x[2]*c+y[2]*s];return vertex([o[0]+n[0]*r,o[1]+n[1]*r,o[2]+n[2]*r],n,i,0);});
      const A=ring(p),B=ring(q);for(let i=0;i<sides;i++){tri(A[i],A[i+1],B[i+1],mat,f);tri(A[i],B[i+1],B[i],mat,f);}
    }
  };
  return self;
}
function pack(m){
  const n=m.P.length/3;
  return {n,t:m.I.length/3,P:Float32Array.from(m.P),N:Float32Array.from(m.N),T:Float32Array.from(m.T),I:Int32Array.from(m.I),M:m.M,F:m.F,faces:m.faces,sky:new Float32Array(n).fill(1)};
}

// ---- Cameras ---------------------------------------------------------------
// The maps use a parallel projection that matches iso(). A panorama has an eye: things
// shrink with distance, uprights stay upright and the horizon lies at the eye's height.
export const parallel={view:VIEW,x:(a,b)=>a-b,y:(a,b,z)=>(a+b)*.49-z*RISE,d:(a,b,z)=>a*VIEW[0]+b*VIEW[1]+z*VIEW[2]};
export const level=(pitch=.22,yaw=0)=>{const c=Math.cos(pitch),s=Math.sin(pitch),C=Math.cos(yaw),Z=Math.sin(yaw);return {view:[Z*c,C*c,s],x:(a,b)=>a*C-b*Z,y:(a,b,z)=>(a*Z+b*C)*s-z*c,d:(a,b,z)=>(a*Z+b*C)*c+z*s};};
// `yaw` turns the eye around the scene. Half a right angle looks at a corner, like iso().
export function panorama([ea,eb,ez],focal,horizon,yaw=0){
  const c=Math.cos(yaw),s=Math.sin(yaw),away=(a,b)=>(ea-a)*s+(eb-b)*c;
  return {eye:[ea,eb,ez],focal,horizon,yaw,right:[c,-s],toward:[s,c],away,x:(a,b)=>focal*((a-ea)*c-(b-eb)*s)/away(a,b),y:(a,b,z)=>horizon+focal*(ez-z)/away(a,b),d:(a,b)=>1e5/away(a,b),
    // The floor point at a distance from the eye and a position across the view.
    floor:(x,far)=>[ea+x*c-far*s,eb-x*s-far*c]};
}

// ---- Light -----------------------------------------------------------------
// Sun shadows come from a depth map. Sky light comes from a map of heights: every
// vertex looks outward and counts how much open sky the city leaves it.
// `cast` marks the models that throw shade, `around` is a finished site that already
// stands there. Works in steps like picture().
// `close` is [a, b, reach]: a second, finer shadow map for the ground near the eye.
// Reads shadow maps, the finest one first. Nine taps soften the edge. The optional normal
// moves the point off its own surface.
export function shades(maps,sun){
  const p1=unit([sun[1],-sun[0],0]),p2=[-sun[2]*p1[1],sun[2]*p1[0],sun[0]*p1[1]-sun[1]*p1[0]];
  return (x,y,z,nx=0,ny=0,nz=0)=>{
    for(let i=0;i<maps.length;i++){
      const {size,k,a,b,depth}=maps[i],g=1/k,skin=g>1.3?g*2:.8,rise=g>1?nz*skin:0,X=x+nx*skin-a,Y=y+ny*skin-b,Z=z+rise,u=size/2+(X*p1[0]+Y*p1[1])*k-1,v=size/2+(X*p2[0]+Y*p2[1]+(Z-60)*p2[2])*k-1;
      if(!(u>1&&v>1&&u<size-4&&v<size-4)){if(i<maps.length-1)continue;return 1;}
      const d=(X+a)*sun[0]+(Y+b)*sun[1]+Z*sun[2]+1.5*Math.max(1,g/1.3),I=Math.floor(u),J=Math.floor(v),fu=u-I,fv=v-J;let sum=0;
      for(let j=0;j<3;j++){const q=(J+j)*size+I,w=j===0?1-fv:j===1?1:fv;sum+=w*((depth[q]<d?1-fu:0)+(depth[q+1]<d?1:0)+(depth[q+2]<d?fu:0));}
      return sum*.25;
    }
    return 1;
  };
}
export function* site(models,half=262,{cast,around,sun=SUN,cell=4,fine=1180,close,veils=[]}={}){
  const p1=unit([sun[1],-sun[0],0]),p2=[-sun[2]*p1[1],sun[2]*p1[0],sun[0]*p1[1]-sun[1]*p1[0]];
  // Veils throw shade and are never seen, such as the ceiling of a room without a roof.
  const parts=models.map(pack),ghosts=veils.map(pack),H=Math.ceil(half*2/cell)+1,heights=around?Float32Array.from(around.heights):new Float32Array(H*H),tints=new Float32Array(H*H*3);yield;
  const map=(size,reach,a,b)=>({size,k:size/(2*reach),a,b,depth:new Float32Array(size*size).fill(-1e9)}),maps=[...(close?[map(around?700:1400,close[2],close[0],close[1])]:[]),map(around?760:fine,half*1.9,0,0)];
  const lift=(x,y,z)=>{const i=Math.round((x+half)/cell),j=Math.round((y+half)/cell);if(i>=0&&j>=0&&i<H&&j<H){const q=j*H+i,first=!around&&!tints[q*3];if(first||z>heights[q]){heights[q]=z;tints.set(coat,q*3);}}};let coat=null;
  const [sx,sy,sz]=sun,count=parts.length+ghosts.length;let work=0;
  for(let e=0;e<count;e++){
    const ghost=e>=parts.length,s=ghost?ghosts[e-parts.length]:parts[e],{P,I,N,M}=s;if(!(ghost||!cast||cast[e]))continue;
    for(let t=0;t<s.t;t++){
      if(++work%6000===0)yield;
      const i=I[t*3]*3,j=I[t*3+1]*3,l=I[t*3+2]*3,ax=P[i],ay=P[i+1],az=P[i+2],bx=P[j],by=P[j+1],bz=P[j+2],cx=P[l],cy=P[l+1],cz=P[l+2];
      if(!ghost&&(N[i+2]>.3||M[t].kind==='leaf')&&Math.min(ax,bx,cx)<half&&Math.max(ax,bx,cx)>-half&&Math.min(ay,by,cy)<half&&Math.max(ay,by,cy)>-half){
        coat=M[t].tone?M[t].tone(ax,ay,az):M[t].wall;
        const n=Math.max(1,Math.ceil(Math.sqrt(Math.max((bx-ax)**2+(by-ay)**2,(cx-ax)**2+(cy-ay)**2))/cell*1.5));
        for(let u=0;u<=n;u++)for(let v=0;v<=n-u;v++){const p=u/n,q=v/n,r=1-p-q;lift(ax*r+bx*p+cx*q,ay*r+by*p+cy*q,az*r+bz*p+cz*q);}
      }
      for(let g=0;g<maps.length;g++){
        const {size,k,a:oa,b:ob,depth}=maps[g],mid=size/2,qx=p2[0]*k,qy=p2[1]*k,qz=p2[2]*k,px=p1[0]*k,py=p1[1]*k;
        const x0=mid+(ax-oa)*px+(ay-ob)*py,x1=mid+(bx-oa)*px+(by-ob)*py,x2=mid+(cx-oa)*px+(cy-ob)*py;let X0=x0<x1?x0:x1,X1=x0>x1?x0:x1;if(x2<X0)X0=x2;if(x2>X1)X1=x2;if(X1<0||X0>=size)continue;
        const y0=mid+(ax-oa)*qx+(ay-ob)*qy+(az-60)*qz,y1=mid+(bx-oa)*qx+(by-ob)*qy+(bz-60)*qz,y2=mid+(cx-oa)*qx+(cy-ob)*qy+(cz-60)*qz;let Y0=y0<y1?y0:y1,Y1=y0>y1?y0:y1;if(y2<Y0)Y0=y2;if(y2>Y1)Y1=y2;if(Y1<0||Y0>=size)continue;
        const ux=x1-x0,uy=y1-y0,vx=x2-x0,vy=y2-y0,area=ux*vy-uy*vx;if(area<1e-9&&area>-1e-9)continue;
        const inv=1/area,d0=ax*sx+ay*sy+az*sz,da=bx*sx+by*sy+bz*sz-d0,db=cx*sx+cy*sy+cz*sz-d0,du=vy*inv,dv=-uy*inv;
        const l0=X0<0?0:Math.floor(X0),l1=X1>size-1?size-1:Math.ceil(X1),m0=Y0<0?0:Math.floor(Y0),m1=Y1>size-1?size-1:Math.ceil(Y1);
        for(let y=m0;y<=m1;y++){const h=y-y0;let w1=((l0-x0)*vy-h*vx)*inv,w2=(ux*h-uy*(l0-x0))*inv;for(let q=y*size+l0,z=y*size+l1;q<=z;q++,w1+=du,w2+=dv){if(w1<-.001||w2<-.001||w1+w2>1.001)continue;const d=d0+w1*da+w2*db;if(d>depth[q])depth[q]=d;}}
      }
    }
  }
  yield;
  // Sky light: every vertex looks around over the map of heights.
  const edge=half+4,height=(x,y)=>{const i=Math.round((x+half)/cell),j=Math.round((y+half)/cell);return i<0||j<0||i>=H||j>=H?0:heights[j*H+i];};
  const turns=12,rc=Array.from({length:turns},(_,i)=>Math.cos(i/turns*TAU)),rs=Array.from({length:turns},(_,i)=>Math.sin(i/turns*TAU)),steps=[5,9,15,24,38,60,95],unitcell=1/cell;
  for(const s of parts){yield;const {N,P,sky}=s;for(let i=0;i<s.n;i++){
    const q=i*3,nx=N[q],ny=N[q+1],nz=N[q+2],x=P[q]+nx*2.5,y=P[q+1]+ny*2.5,z=P[q+2]+.5;if(x>edge||y>edge||x<-edge||y<-edge)continue;
    if(i%9000===8999)yield;
    const gx=(x+half)*unitcell+.5,gy=(y+half)*unitcell+.5,up=(nz>0?nz:0)*.8+.05;let open=0,all=0;
    for(let r=0;r<turns;r++){
      const c=rc[r],e=rs[r],side=c*nx+e*ny,w=(side>0?side*.75:0)+up;let rise=0;
      for(let g=0;g<7;g++){const d=steps[g],u=(gx+c*d*unitcell)|0,v=(gy+e*d*unitcell)|0;if(u<0||v<0||u>=H||v>=H)break;const k=(heights[v*H+u]-z)/d;if(k>rise)rise=k;}
      all+=w;open+=w/(1+rise*rise*1.6+rise*.5);
    }
    sky[i]=open/all;
  }}
  const own=shades(maps,sun),shadow=around?(...p)=>{const q=own(...p);return q&&q*around.shadow(...p);}:own;
  // Follows a mirrored ray until it meets something. Returns its color and distance.
  const seen=[0,0,0,0],mirror=(x,y,z,rx,ry,rz,from=1)=>{
    for(let t=cell*.8*from;t<half*2.4;t*=1.2){
      const i=Math.round((x+rx*t+half)/cell),j=Math.round((y+ry*t+half)/cell);if(i<0||j<0||i>=H||j>=H)return null;
      const q=j*H+i;if(heights[q]>z+rz*t+.6){seen[0]=tints[q*3];seen[1]=tints[q*3+1];seen[2]=tints[q*3+2];seen[3]=t;return seen;}
    }
    return null;
  };
  return {parts,shadow,height,heights,mirror,maps,sun};
}

// A small object on its own, in the sun or in the shade.
export function alone(m,sunny=true){
  const part=pack(m);for(let i=0;i<part.n;i++)part.sky[i]=Math.min(1,.5+part.P[i*3+2]*.05+Math.max(0,part.N[i*3+2])*.3);
  return [part,{shadow:()=>sunny?1:0}];
}
export function turned(m,angle){
  const c=Math.cos(angle),s=Math.sin(angle);
  for(const list of [m.P,m.N])for(let i=0;i<list.length;i+=3){const x=list[i],y=list[i+1];list[i]=x*c-y*s;list[i+1]=x*s+y*c;}
  return m;
}

// ---- Surfaces --------------------------------------------------------------
// A material sets color, relief and light for one point on a wall. Openings have true
// depth: the eye and the sun both reach into them at an angle, so sills catch light
// and lintels throw shade.
export const S={r:0,g:0,b:0,nu:0,nv:0,nn:1,sun:1,occ:1,glass:0,er:0,eg:0,eb:0,gloss:0,pane:0,mirror:0};
// What a material may ask about the view: the slope of the ground and the distance.
export const W={eu:0,ev:0,su:0,sv:0,lit:false,nz:1,far:0};
export const paintS=(c,k=1)=>{S.r=c[0]*k;S.g=c[1]*k;S.b=c[2]*k;};
const warm=[[1,.56,.2],[1,.68,.32],[1,.46,.15],[.62,.82,1]];
function glass(x,y,i,j,seed,o){
  const n=chance(i*7+seed*13,j*11+seed),lit=chance(i*31+seed*5+Math.floor(j/2)*3,j*17+seed*7)<(o.lit??.42);
  S.glass=1;S.pane=n;S.gloss=1;S.nu=(n-.5)*.05;S.nv=(chance(j*5+seed,i)-.5)*.05;S.nn=1;
  paintS(o.tint||[.035,.055,.08],.7+n*.6);
  if(n>.72){S.r+=.05;S.g+=.045;S.b+=.035;}
  if(lit){const c=o.cool&&n<o.cool?warm[3]:warm[Math.floor(n*2.99)],k=(o.glow??1)*(.3+.62*chance(i+seed*3,j*3))*(.66+.34*y);S.er=c[0]*k;S.eg=c[1]*k;S.eb=c[2]*k;}
}
// Test a recessed opening. Returns 0 on the wall, 1 in the reveal and 2 on the back.
let gx=0,gy=0;
function recess(x,y,w,lo,hi,depth,arch){
  const inside=(a,b)=>b>lo&&b<hi&&Math.abs(a)<w&&(!arch||b<hi-w||a*a+(b-hi+w)**2<w*w);
  if(!inside(x,y))return 0;
  gx=x-W.eu*depth;gy=y-W.ev*depth;
  if(!inside(gx,gy)){
    if(gy<=lo){S.nv=1;S.nn=.12;S.nu=0;S.occ*=.9;}else{S.nu=gx>0?-1:1;S.nn=.15;S.nv=0;S.occ*=.62;}
    return 1;
  }
  if(!W.lit||!inside(gx+W.su*depth,gy+W.sv*depth))S.sun=0;
  const near=Math.min(w-Math.abs(gx),hi-gy);S.occ*=.5+.5*Math.min(1,near/(depth*1.2));
  return 2;
}
const cellOf=(u,L,size)=>{const n=Math.max(1,Math.round(L/size)),w=L/n,i=Math.min(n-1,Math.max(0,Math.floor(u/w)));return [i,u-(i+.5)*w,w,n];};
const aged=(u,v,seed,k=.16)=>1+k*(noise(u*.13+seed,v*.07)-.5)+k*.7*(noise(u*.9+seed*3,v*.055)-.5)+k*.5*(noise(u*2.3,v*2.3+seed)-.5);
const FLOOR=7;
// Street level: shop windows between piers, with a bright band of signs above.
function street(u,v,L,seed,o){
  const [i,x,w]=cellOf(u,L,9.5);paintS(o.wall,.82*aged(u,v,seed));
  if(v>9.4&&v<11.2&&o.signs!==false){const n=chance(i+seed*3,5);if(n<.3){S.nv=.2;return;}const c=o.neon[Math.floor(n*o.neon.length)];if(Math.abs(x)<w*.42){paintS(c,.55);S.er=c[0]*1.7;S.eg=c[1]*1.7;S.eb=c[2]*1.7;S.nv=.2;return;}}
  if(recess(x,v,w*.4,.7,9,1.5,o.arcade)===2){
    glass(gx,gy/9,i,3,seed+5,{lit:.9,tint:[.05,.065,.075],glow:1.35});
    if(Math.abs(gx)<.22||Math.abs(gy-6.9)<.2){paintS([.06,.06,.065]);S.glass=0;S.er=S.eg=S.eb=0;}
  }
}
const kinds={
  // Tall fluted piers with recessed, arched bays.
  deco(u,v,L,H,base,seed,o){
    if(base<1&&v<12)return street(u,v,L,seed,{...o,arcade:true});
    const y=base<1?v-12:v,top=base<1?H-12:H,[i,x,w]=cellOf(u,L,o.bay||10.5),end=top-(o.rim??5);paintS(o.wall,aged(u,v,seed));
    if(recess(x,y,w*.36,-1,end,1.7,o.arch!==false)===2){
      const j=Math.floor(gy/FLOOR),f=gy-j*FLOOR,X=gx,flute=Math.abs((X/(w*.36)*3+30)%2-1);
      if(f<2.5||flute<.24){paintS(o.metal||[.1,.085,.075],1+.5*(f/2.5));S.nu=flute<.24?.35:0;S.gloss=.25;if(f<2.5&&f>1.9)S.nv=.5;}
      else glass(X,(f-2.5)/4.5,i*3+Math.floor(X/2.6),j,seed,o);
    }else if(S.nn===1){
      const e=Math.abs(x)-w*.36;if(e>0){const g=((e/(w*.14))*2.6)%1;S.nu=(g-.5)*.8*Math.sign(x);S.occ*=.84+.16*Math.sin(g*Math.PI);}
      if(y>end&&y<end+1.1){S.nv=.6;}
    }
  },
  // Masonry with punched windows, sills and belt courses.
  stone(u,v,L,H,base,seed,o){
    if(base<1&&v<12)return street(u,v,L,seed,o);
    const y=base<1?v-12:v,top=base<1?H-12:H,[i,x,w]=cellOf(u,L,o.bay||6.4),n=Math.max(1,Math.floor((top-1.5)/FLOOR)),fh=(top-1.5)/n,j=Math.min(n,Math.floor(y/fh)),f=y-j*fh;
    paintS(o.wall,aged(u,v,seed)*(.94+.12*chance(Math.floor(u*.8),Math.floor(v*1.6))));
    if(j>=n){S.nv=.25;return;}
    if((j%4===3||j===n-1)&&f>fh-.9){paintS(o.trim||o.wall,1.1);S.nv=f>fh-.4?.8:-.35;return;}
    const half=w*(o.open||.27),hit=recess(x,f,half,1.5,fh-1.3,1.05,o.arched&&j===n-1);
    if(hit===2){glass(gx,(f-1.5)/(fh-2.8),i,j,seed,o);if(Math.abs(gx)<.16||Math.abs(gy-fh*.52)<.15){paintS(o.frame||[.4,.38,.34]);S.glass=0;S.er=S.eg=S.eb=0;}}
    else if(hit===0&&Math.abs(x)<half+.5&&(f>1&&f<=1.5||f>=fh-1.3&&f<fh-.8)){paintS(o.trim||o.wall,1.14);S.nv=f<2?.75:-.2;}
    else if(hit===0&&Math.abs(x)<half&&f<1)S.occ*=.8;
  },
  // Long bands of glass between smooth slabs.
  ribbon(u,v,L,H,base,seed,o){
    if(base<1&&v<12)return street(u,v,L,seed,o);
    const y=base<1?v-12:v,j=Math.floor(y/(o.floor||6)),f=y-j*(o.floor||6);paintS(o.wall,aged(u,v,seed,.1));
    if(recess(0,f,1e6,2.5,(o.floor||6)-.3,1.2)===2){const p=Math.floor(gx/3.4+u/3.4);glass(0,(f-2.5)/3.2,p,j,seed,o);if(Math.abs(((u-W.eu*1.2)/3.4+99)%1-.5)>.455){paintS([.12,.12,.13]);S.glass=0;S.er=S.eg=S.eb=0;}}
    else if(S.nn===1&&f<2.5){S.nv=f>2.1?.6:f<.35?-.5:0;}
  },
  // A curtain wall that mirrors the sky.
  curtain(u,v,L,H,base,seed,o){
    if(base<1&&v<10)return street(u,v,L,seed,o);
    const [i,x,w]=cellOf(u,L,o.bay||4.2),fh=o.floor||6.6,j=Math.floor(v/fh),f=v-j*fh,edge=w/2-Math.abs(x);
    glass(x,f/fh,i,j,seed,o);S.nu*=.7;S.nv*=.7;
    if(f<1.5){paintS(o.tint,1.5);S.er*=.05;S.eg*=.05;S.eb*=.05;S.gloss=.8;}
    if(edge<.2||f<.26){paintS(o.metal||[.3,.33,.36]);S.glass=0;S.gloss=.5;S.er=S.eg=S.eb=0;S.nu=x>0?.5:-.5;if(W.lit)S.sun*=.95;}
    else if(edge<.75&&W.lit&&W.su*x<0)S.sun*=.55;
  },
  // Poured concrete with deep loggias, stains and patched-on machinery.
  brutal(u,v,L,H,base,seed,o){
    const [i,x,w]=cellOf(u,L,o.bay||8),fh=o.floor||7.4,j=Math.floor(v/fh),f=v-j*fh,n=chance(i*3+seed,j*5+seed*2);
    const streak=noise(u*1.7+seed,v*.035);paintS(o.wall,aged(u,v,seed,.3)*(.7+.42*streak));
    if(base<1&&v<9){S.occ*=.8;if(recess(x,v,w*.38,0,7,2.2)===2){glass(gx,.5,i,1,seed+3,{...o,lit:.3});}return;}
    if(Math.abs((v+.4)%(fh*4)-.4)<.4)S.occ*=.6;
    const hit=recess(x,f,w*(n>.8?.22:.4),1.7,fh-.8,n>.8?.9:2.6);
    if(hit===2){
      if(n>.8){paintS([.09,.08,.075]);for(const k of [0,1,2])if(Math.abs(gy-2.6-k*1.2)<.22)S.occ*=.45;}
      else if(gy<3.4&&n<.55){paintS(o.accents[Math.floor(n*19)%o.accents.length],.5+.4*noise(u,v));S.nv=.1;}
      else glass(gx,(f-1.7)/4,i*2+(gx>0),j,seed,o);
    }
  },
  // A facade after decades of neglect: blown windows, floors open to the weather, soot
  // and rust. u and v are measured from the corner and from the street.
  ruin(u,v,L,H,base,seed,o){
    const bay=o.bay||8,fl=9,i=Math.floor(u/bay),j=Math.floor(v/fl),x=u-(i+.5)*bay,f=v-j*fl,n=chance(i*7+seed*13,j*11+seed),hurt=noise(i*.31+seed*2.3,j*.23+seed*1.7)*.8+chance(i+seed,j*3)*.2+v/H*.1;
    const soot=noise(i*.31+seed*2.3,(v/fl-1.4)*.23+seed*1.7),streak=noise(u*.9+seed,v*.022)*.6+noise(u*3.1,v*.05+seed)*.4;
    paintS(o.wall,(.52+.62*streak)*(.82+.3*noise(u*.7,v*.7))*(soot>.6?1-(soot-.6)*1.7:1));
    if(noise(u*.21+seed,v*.05)>.7){S.r=S.r*.7+.05;S.g=S.g*.7+.018;S.b*=.6;}
    if(hurt>(o.open??.64)){
      if(f<1.25){paintS(o.wall,1.05+.3*noise(u*2,v*2));S.nv=f>.9?.8:-.1;return;}
      const sway=noise(u*.8+j*3,v*.4)*2.2;if(f>fl-sway*.7){S.occ*=.5;return;}
      if(recess(x*.2,f,1e6,1.25,fl-.1,6.5)===2||S.nn!==1){const c=Math.abs(((u-W.eu*5)/bay%1+1)%1-.5);paintS(o.wall,c>.42?.42:.12+.12*noise(u,v));S.occ*=.42;S.sun=0;
        if(o.lit&&n<o.lit*.5){S.er=.5;S.eg=.24;S.eb=.07;}}
      return;
    }
    if(recess(x,f,bay*.35,2.3,fl-1.5,1.25)===2){
      if(n<.6){paintS([.02,.02,.022]);S.occ*=.5;if(gy<2.3+chance(i*5+Math.floor(gx*1.7),j)*2.4){S.glass=.8;S.gloss=1;S.pane=n;}}else{paintS([.04,.045,.05]);S.glass=1;S.gloss=1;S.pane=n;S.nu=(n-.8)*.12;S.nv=(chance(j,i+seed)-.5)*.1;}
      if(chance(i*31+seed*5,j*17+seed*7)<(o.lit??.08)){const c=n<.12?[1,.16,.1]:n<.3?[.45,.9,1]:warm[Math.floor(n*2.99)],k=(o.glow??1.5)*(.5+.6*n);S.er=c[0]*k;S.eg=c[1]*k;S.eb=c[2]*k;}
    }else if(S.nn===1&&f<.7&&j%2===0){S.nv=.6;S.r*=1.2;S.g*=1.2;S.b*=1.2;}
  },
  // Torn edges inside a building, where floors and rooms lie open.
  gut(u,v,L,H,base,seed,o){
    const fl=9,j=Math.floor(v/fl),f=v-j*fl,r=noise(u*.35+j*5,seed);paintS(o.wall,.4+.35*noise(u*.6,v*.6));
    if(f<1.3){paintS(o.wall,.95+.4*noise(u*2,v));S.nv=.4;return;}
    if((u%8.5)<1.2){paintS(o.wall,.7);return;}
    if(r>.42){recess(0,f,1e6,1.3,fl-.1,5);paintS(o.wall,.1+.1*noise(u,v));S.occ*=.4;S.sun*=.2;}
  },
  // Open ground between ruins: broken road, dust, gravel and standing water.
  waste(u,v,L,H,base,seed,o,a,b){
    const fine=noise(a*.8,b*.8),grain=chance(a*2.2,b*2.2),broad=noise(a*.022+3,b*.022+8),edge=noise(a*.06,b*.06)*13-6,road=Math.min(Math.abs(a)-27,Math.max(Math.abs(b-216)-15,Math.abs(a)-330))+edge*.55;
    if(road<0){
      const crack=Math.abs(noise(a*.075+5,b*.075)-.5)<.012||Math.abs(noise(a*.16,b*.16+9)-.5)<.012;paintS(o.accents[0],(crack?.32:.8+.24*fine+.16*(grain-.5))*(.8+.4*broad));if(crack)S.nv=.4;
      const worn=noise(a*.5,b*.5)>.44;if(worn&&Math.abs(a)<.7&&((b+990)%22)<11)paintS([.6,.42,.14],.8);else if(worn&&Math.abs(Math.abs(a)-22)<.4)paintS([.5,.48,.44],.7);
    }else{paintS(o.wall,.46+.42*fine+.3*broad+(grain>.86?.35:grain<.12?-.2:0));S.nu=(noise(a*1.3,b*1.3)-.5)*1.1;S.nv=(noise(b*1.3+7,a*1.3)-.5)*1.1;}
    const wet=noise(a*.028+20,b*.045+4)*.8+noise(a*.12,b*.2)*.2;
    if(wet>.655&&Math.abs(a)<175){const k=Math.min(1,(wet-.655)*34);S.r=S.r*(1-k)+.012*k;S.g=S.g*(1-k)+.013*k;S.b=S.b*(1-k)+.016*k;S.nu*=1-k;S.nv*=1-k;S.nu+=(noise(a*.5,b*.9)-.5)*.02*k;S.gloss=k;S.glass=k*.95;S.pane=.3;}
  },
  shed(u,v,L,H,base,seed,o){
    const r=(u*1.15)%1;paintS(o.wall,aged(u,v,seed,.4)*(.88+.2*Math.sin(r*TAU)));S.nu=Math.cos(r*TAU)*.55;
    const [i,x]=cellOf(u,L,o.bay||13);
    if(o.windows!==false&&recess(x,v,2.6,3.2,7.6,.6)===2){glass(gx,(gy-3)/4,i,Math.floor(base),seed,{...o,lit:o.lit??.6});if(Math.abs(gx)<.2){paintS([.1,.1,.1]);S.glass=0;S.er=S.eg=S.eb=0;}}
    if(noise(u*.35+seed,v*.4)>.68){S.r=S.r*.6+.09;S.g=S.g*.6+.035;S.b*=.55;}
  },
  brick(u,v,L,H,base,seed,o){paintS(o.wall,aged(u,v,seed,.2)*(.88+.22*chance(u*1.1+Math.floor(v*2)*.5,v*2)));},
  plain(u,v,L,H,base,seed,o){paintS(o.wall,aged(u,v,seed,o.grain??.14));S.gloss=o.gloss||0;},
  metal(u,v,L,H,base,seed,o){paintS(o.wall,aged(u,v,seed,.12));S.gloss=o.gloss??.9;if(o.ribs){const r=(u*o.ribs)%1;S.nu=Math.cos(r*TAU)*.5;}},
  roof(u,v,L,H,base,seed,o){paintS(o.wall,.84+.18*noise(u*.35,v*.35)+.12*noise(u*2,v*2)-.16*Math.max(0,noise(u*.12+seed,v*.12)-.5));},
  tiles(u,v,L,H,base,seed,o){const r=(v*.55)%1;
    // The graphics card's pictures (W.deep) show each tile: a shadowed lip under every course,
    // joints that step from course to course, and a tone of its own. The canvas keeps its rows.
    if(W.deep){const q=v*.42,row=Math.floor(q),rr=q-row,x=u*.5+row*.5,c=x-Math.floor(x),lip=rr<.2?.38+3.1*rr:1,joint=c<.09?.58:1,tone=.78+.36*chance(Math.floor(x)*1.3+row*.7,row);paintS(o.wall,(.82+.3*rr)*lip*joint*tone);S.nv=(rr-.5)*1.1;S.nu=(c-.5)*.3;return;}
    paintS(o.wall,(.74+.4*r)*(.86+.28*chance(u*.7+Math.floor(v*.55)*.5,v*.55)));S.nv=(r-.5)*.5;},
  leaf(u,v,L,H,base,seed,o){paintS(o.wall,1);},
  glow(u,v,L,H,base,seed,o){paintS(o.wall,.7);const k=o.glow??2.4;S.er=o.wall[0]*k;S.eg=o.wall[1]*k;S.eb=o.wall[2]*k;},
  water(u,v,L,H,base,seed,o){paintS(o.wall,.8+.3*noise(u*.05,v*.05));S.gloss=1;S.glass=.55;S.pane=.5;S.nu=(noise(u*.5,v*.5)-.5)*.16;S.nv=(noise(u*.4+40,v*.6)-.5)*.16;},
  solar(u,v,L,H,base,seed,o){paintS([.02,.04,.13]);S.gloss=1;S.glass=.6;S.pane=chance(u/6,v/6);if((u%6)<.3||(v%6)<.3){paintS([.45,.5,.58]);S.glass=0;}else if((u%2)<.14||(v%2)<.14)paintS([.1,.14,.26]);}
};
export const surface=(kind,color,more={})=>({kind,...more,wall:typeof color==='string'?rgb(color):color,trim:more.trim&&rgb(more.trim),metal:more.metal&&rgb(more.metal),tint:more.tint&&rgb(more.tint),
  frame:more.frame&&rgb(more.frame),accents:(more.accents||['#7d4436','#3f5c66','#8a6d33']).map(rgb),neon:(more.neon||['#ff5c7a','#35d6ff','#ffb437','#8f7bff','#49e6a0','#ff8142']).map(rgb),paint:more.paint||kinds[kind]});

// ---- Pictures --------------------------------------------------------------
// Flood water: silt near the surface, foam where it meets walls and slopes, slow streaks
// of current, and a mirror of whatever stands above it. `d` is its depth along the view.
function swamp(o,a,b,d,far,sea){
  const near=Math.min(1,Math.max(.06,1-far/2600)),n=noise(a*.021+3,b*.034),flow=noise(a*.05+noise(a*.02,b*.03)*5,b*.16),k=Math.min(1,.25+.6*n+(sea?.3:0)),e=.8+.34*(flow-.5)+.16*(noise(a*.3,b*.5)-.5)*near;
  S.r=(o.shallow[0]+(o.deep[0]-o.shallow[0])*k)*e;S.g=(o.shallow[1]+(o.deep[1]-o.shallow[1])*k)*e;S.b=(o.shallow[2]+(o.deep[2]-o.shallow[2])*k)*e;
  S.mirror=.86;S.nu=((noise(a*.17,b*.42)-.5)*.1+(noise(a*.8,b*1.6)-.5)*.09*near)*near*1.5;S.nv=((noise(a*.14+9,b*.36)-.5)*.13+(noise(a*.7+7,b*1.8)-.5)*.1*near)*near*1.5;
  const lap=Math.max(0,1-d/(1.1+1.5*noise(a*.3,b*.3)))*.7,streak=flow>.7?(flow-.7)*2.2*noise(a*.4,b*1.1):0,w=Math.min(.75,lap+streak*near);
  if(w>.02){const c=o.oria?[.4,.7,.85]:[.62,.58,.5];S.r+=(c[0]-S.r)*w;S.g+=(c[1]-S.g)*w;S.b+=(c[2]-S.b)*w;S.mirror*=1-w;}
}
const film=c=>{c*=1.12;return Math.min(1,Math.max(0,(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14)));};
const curve=new Uint8ClampedArray(4097);for(let i=0;i<=4096;i++)curve[i]=Math.round((film((i/1024))**(1/2.1))*255);
export const tone=c=>curve[c<=0?0:c>=3.999?4095:c*1024|0];
export const small={sun:[2.62,2.06,1.45],sky:[.62,.7,.88],bounce:[.4,.31,.24],zenith:[.36,.55,.86],horizon:[.95,.82,.7],moon:[.05,.065,.13],lamp:[.07,.045,.028],spill:[[.05,.02,.04],[.02,.04,.06],[.05,.03,.02]]};
export const clear={sun:[2.62,2.06,1.45],sky:[.62,.7,.88],bounce:[.4,.31,.24],zenith:[.36,.55,.86],horizon:[.95,.82,.7],moon:[.045,.06,.13],lamp:[.2,.115,.055],spill:[[.34,.08,.2],[.06,.2,.32],[.34,.2,.07]]};
// Renders one model in steps, so that a long job can be spread over several frames.
// Yields between bands of rows and returns three pictures of the same shape: daylight,
// moonlight, and the light people make, which is added on top.
// `front` is the depth map of the whole city: anything it hides is never shaded.
// Flood water cuts off whatever stands in it. On the `ground` the water itself appears.
export function* picture(part,lit,scale,light=clear,front=null,cam=parallel,crop=null,ground=false){
  const {eye}=cam,{n,t,P,N,T,I,M,F,faces,sky}=part,sx=new Float32Array(n),sy=new Float32Array(n),sd=new Float32Array(n);
  let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;
  for(let i=0;i<n;i++){
    const a=P[i*3],b=P[i*3+1],z=P[i*3+2];sx[i]=cam.x(a,b,z)*scale*2;sy[i]=cam.y(a,b,z)*scale*2;sd[i]=cam.d(a,b,z);
    if(sx[i]<x0)x0=sx[i];if(sx[i]>x1)x1=sx[i];if(sy[i]<y0)y0=sy[i];if(sy[i]>y1)y1=sy[i];
  }
  let left=Math.floor(x0/2)-1,top=Math.floor(y0/2)-1,right=Math.ceil(x1/2)+1,bottom=Math.ceil(y1/2)+1,whole=true;
  if(crop){const l=Math.floor(crop[0]*scale),u=Math.floor(crop[1]*scale),r=Math.ceil(crop[2]*scale),b=Math.ceil(crop[3]*scale);whole=left>=l&&top>=u&&right<=r&&bottom<=b;left=Math.max(left,l);top=Math.max(top,u);right=Math.min(right,r);bottom=Math.min(bottom,b);}
  const w=right-left,h=bottom-top,sw=w*2;if(!(w>0&&h>0))return null;
  // Rows are finished in bands, so memory stays small however large the picture is.
  const BAND=Math.min(h,Math.max(24,Math.min(96,Math.ceil(60000/w)))),bins=Array.from({length:Math.ceil(h/BAND)},()=>[]),sharp=scale>=1.9,shots=sharp?[0,3]:[0,1,2,3];
  for(let k=0;k<t;k++){
    const a=I[k*3],b=I[k*3+1],c=I[k*3+2],area=(sx[b]-sx[a])*(sy[c]-sy[a])-(sy[b]-sy[a])*(sx[c]-sx[a]);if(area<=0&&!(M[k].two&&area<0))continue;
    if(eye&&!(sd[a]>0&&sd[b]>0&&sd[c]>0&&sd[a]<4e3&&sd[b]<4e3&&sd[c]<4e3))continue;
    if(Math.max(sx[a],sx[b],sx[c])<left*2||Math.min(sx[a],sx[b],sx[c])>right*2)continue;
    const Y0=Math.max(0,Math.floor((Math.min(sy[a],sy[b],sy[c])/2-top)/BAND)),Y1=Math.min(bins.length-1,Math.floor((Math.max(sy[a],sy[b],sy[c])/2-top)/BAND));for(let y=Y0;y<=Y1;y++)bins[y].push(k);
  }
  const size=sw*BAND*2,depth=new Float32Array(size),id=new Int32Array(size),B1=new Float32Array(size),B2=new Float32Array(size);
  const day=new Uint8ClampedArray(w*h*4),dark=new Uint8ClampedArray(w*h*4),glow=new Uint8ClampedArray(w*h*4);
  const [Lx,Ly,Lz]=light.dir||SUN,{fog}=light,[rA,rB]=cam.right||[1,0],[tA,tB]=cam.toward||[0,1];let [Vx,Vy,Vz]=cam.view||VIEW;
  const {sun,sky:air,bounce,zenith,horizon,moon,lamp,spill,lamps,hall}=light,flood=light.flood&&eye?light.flood:null,level=flood?flood.z:-1e9;
  const snow=light.snow?[.78,.84,.92]:null,few=[0,3];
  for(let band=0;band<bins.length;band++){
    yield;
    const from=band*BAND,rows=Math.min(BAND,h-from),sh=rows*2;depth.fill(-1e9);id.fill(0);
    for(const k of bins[band]){
      const a=I[k*3],b=I[k*3+1],c=I[k*3+2],ax=sx[a]-left*2,ay=sy[a]-(top+from)*2,ux=sx[b]-sx[a],uy=sy[b]-sy[a],vx=sx[c]-sx[a],vy=sy[c]-sy[a],inv=1/(ux*vy-uy*vx);
      const X0=Math.max(0,Math.ceil(Math.min(ax,ax+ux,ax+vx)-.5)),X1=Math.min(sw-1,Math.floor(Math.max(ax,ax+ux,ax+vx)-.5)),Y0=Math.max(0,Math.ceil(Math.min(ay,ay+uy,ay+vy)-.5)),Y1=Math.min(sh-1,Math.floor(Math.max(ay,ay+uy,ay+vy)-.5)),d1=vy*inv,d2=-uy*inv,da=sd[a],db=sd[b]-da,dc=sd[c]-da;
      for(let y=Y0;y<=Y1;y++){
        const px=X0+.5-ax,py=y+.5-ay;let w1=(px*vy-vx*py)*inv,w2=(ux*py-px*uy)*inv;
        for(let q=y*sw+X0,e=y*sw+X1;q<=e;q++,w1+=d1,w2+=d2){
          if(w1<-1e-6||w2<-1e-6||w1+w2>1.000001)continue;
          const d=da+w1*db+w2*dc;if(d>depth[q]){depth[q]=d;id[q]=k+1;B1[q]=w1;B2[q]=w2;}
        }
      }
    }
  for(let r=0;r<rows;r++){
    if(r===rows>>1&&rows>40)yield;
    const y=from+r;
    for(let x=0;x<w;x++){
      const cell=(r*sw+x)*2;if(!(id[cell]||id[cell+1]||id[cell+sw]||id[cell+sw+1]))continue;
      let dr=0,dg=0,db=0,nr=0,ng=0,nb=0,er=0,eg=0,eb=0,hits=0;
      if(front&&front.hides(x+left,y+top,depth,cell,sw))continue;
      // Open ground needs fewer samples than edges and windows do.
      const i0=id[cell]-1,i3=id[cell+sw+1]-1,use=!sharp&&i0>=0&&i3>=0&&M[i0].even&&M[i3].even?few:shots;
      for(const s of use){
        const q=cell+(s>>1)*sw+(s&1),k=id[q]-1;if(k<0)continue;
        const m=M[k],a=I[k*3],b=I[k*3+1],c=I[k*3+2],a3=a*3,b3=b*3,c3=c*3;let w1=B1[q],w2=B2[q],w0=1-w1-w2,far=0;
        if(eye){w0*=sd[a];w1*=sd[b];w2*=sd[c];const e=1/(w0+w1+w2);w0*=e;w1*=e;w2*=e;}
        let nx=N[a3]*w0+N[b3]*w1+N[c3]*w2,ny=N[a3+1]*w0+N[b3+1]*w1+N[c3+1]*w2,nz=N[a3+2]*w0+N[b3+2]*w1+N[c3+2]*w2;
        let pa=P[a3]*w0+P[b3]*w1+P[c3]*w2,pb=P[a3+1]*w0+P[b3+1]*w1+P[c3+1]*w2,pz=P[a3+2]*w0+P[b3+2]*w1+P[c3+2]*w2;
        const under=pz<level,sunk=under?level-pz:0;if(under&&!ground)continue;
        const u=T[a*2]*w0+T[b*2]*w1+T[c*2]*w2,v=T[a*2+1]*w0+T[b*2+1]*w1+T[c*2+1]*w2,open=sky[a]*w0+sky[b]*w1+sky[c]*w2;
        let l=1/Math.sqrt(nx*nx+ny*ny+nz*nz);nx*=l;ny*=l;nz*=l;
        if(under){const e=sunk/(eye[2]-pz);pa+=(eye[0]-pa)*e;pb+=(eye[1]-pb)*e;pz=level;nx=ny=0;nz=1;}
        if(eye){Vx=eye[0]-pa;Vy=eye[1]-pb;Vz=eye[2]-pz;far=Math.sqrt(Vx*Vx+Vy*Vy+Vz*Vz);Vx/=far;Vy/=far;Vz/=far;}
        // The wall's own axes: u runs along it, v climbs it.
        const flat=nz>.93;let ux,uy,vx,vy,vz;
        if(flat){ux=1;uy=0;vx=0;vy=1;vz=0;}else{l=1/Math.sqrt(nx*nx+ny*ny);ux=-ny*l;uy=nx*l;vx=-nx*nz*l;vy=-ny*nz*l;vz=1/l;}
        const gnx=nx,gny=ny,gnz=nz;
        const vn=Math.max(.12,Vx*nx+Vy*ny+Vz*nz),ln=Lx*nx+Ly*ny+Lz*nz;
        W.eu=(Vx*ux+Vy*uy)/vn;W.ev=(Vx*vx+Vy*vy+Vz*vz)/vn;W.lit=ln>.02;W.su=W.lit?(Lx*ux+Ly*uy)/ln:0;W.sv=W.lit?(Lx*vx+Ly*vy+Lz*vz)/ln:0;
        S.nu=S.nv=0;S.nn=1;S.sun=1;S.occ=1;S.glass=0;S.gloss=0;S.mirror=0;S.er=S.eg=S.eb=0;W.nz=nz;W.far=far;
        if(under)swamp(flood,pa,pb,sunk,far,m.kind==='water');else{const f=faces[F[k]];m.paint(u,v,f[0],f[1],f[2],f[3],m,pa,pb,pz);}
        if(S.nu||S.nv||S.nn!==1){nx=nx*S.nn+ux*S.nu+vx*S.nv;ny=ny*S.nn+uy*S.nu+vy*S.nv;nz=nz*S.nn+vz*S.nv;l=1/Math.sqrt(nx*nx+ny*ny+nz*nz);nx*=l;ny*=l;nz*=l;}
        if(snow&&!under&&!(hall&&pa>hall[0]&&pb>hall[1]&&pa<hall[2]&&pb<hall[3]&&pz>hall[4]&&pz<hall[5])&&nz>.6&&!S.glass&&m.kind!=='water'&&m.kind!=='glow'&&!m.bare){const e=Math.min(1,(nz-.6)*5)*(.7+.3*noise(pa*.2,pb*.2));S.r+=(snow[0]-S.r)*e;S.g+=(snow[1]-S.g)*e;S.b+=(snow[2]-S.b)*e;}
        let nl=nx*Lx+ny*Ly+nz*Lz,shade=nl>0&&S.sun>0?lit.shadow(pa,pb,pz,gnx,gny,gnz)*S.sun:0;
        let thick=0;
        if(m.kind==='leaf'&&!under){
          // Leaves scatter light. Each clump catches it at its own angle.
          const g=noise(pa*1.9+pz*1.3,pb*1.9-pz)-.5,g2=noise(pa*4.6-pz*2,pb*4.6+pz*3)-.5;nl+=g*.75+g2*.55;thick=.12*Math.max(0,.5+g);
          const edge=Vx*nx+Vy*ny+Vz*nz;if(edge<.34+g2*.62){continue;}
          S.occ=.5+.5*Math.min(1,Math.max(0,nz*.6+.55+g));
        }
        const direct=Math.max(0,nl)*shade+thick*shade,o=open*S.occ,up=.5+.5*nz;
        let R=S.r*(sun[0]*direct+air[0]*o*up+bounce[0]*S.occ*(.35+.65*open)*(1.15-up)),G=S.g*(sun[1]*direct+air[1]*o*up+bounce[1]*S.occ*(.35+.65*open)*(1.15-up)),B=S.b*(sun[2]*direct+air[2]*o*up+bounce[2]*S.occ*(.35+.65*open)*(1.15-up));
        const low=(pz<-.5?.12:Math.exp(-pz/24))*S.occ,hue=noise(pa*.02+9,pb*.02+4)*2.6,za=spill[hue|0],zb=spill[Math.min(2,(hue|0)+1)],zk=hue%1,zone=[za[0]+(zb[0]-za[0])*zk,za[1]+(zb[1]-za[1])*zk,za[2]+(zb[2]-za[2])*zk],pool=.25+1.5*noise(pa*.055,pb*.055)**2;
        let Rn=S.r*moon[0]*o*(1+up),Gn=S.g*moon[1]*o*(1+up),Bn=S.b*moon[2]*o*(1+up);
        let Re=S.r*(lamp[0]*low+zone[0]*low*pool)+S.er,Ge=S.g*(lamp[1]*low+zone[1]*low*pool)+S.eg,Be=S.b*(lamp[2]*low+zone[2]*low*pool)+S.eb;
        // Lamps in a hall light the things around them.
        if(lamps&&!m.dull&&pa>hall[0]&&pb>hall[1]&&pa<hall[2]&&pb<hall[3]&&pz>hall[4]&&pz<hall[5]){
          let e0=.1,e1=.1,e2=.1;for(let i=0;i<lamps.length;i++){const {at,rgb}=lamps[i],x=at[0]-pa,y=at[1]-pb,z=at[2]-pz,d=x*x+y*y+z*z,f=(nx*x+ny*y+nz*z)/Math.sqrt(d);if(f<-.25)continue;const p=(f+.25)*.8*2600/(d+900);e0+=rgb[0]*p;e1+=rgb[1]*p;e2+=rgb[2]*p;}
          const o1=S.occ*(.4+.6*open);Re+=S.r*e0*o1;Ge+=S.g*e1*o1;Be+=S.b*e2*o1;
        }
        if(S.glass||S.gloss){
          const nv=Math.max(0,nx*Vx+ny*Vy+nz*Vz),rx=2*nv*nx-Vx,ry=2*nv*ny-Vy,rz=2*nv*nz-Vz,fres=.12+.88*(1-nv)**4;
          // Reflections see the sky above a broken line of rooftops.
          const roofs=.1+.26*noise(Math.atan2(ry,rx)*5+pa*.02,pb*.02+S.pane),h0=Math.max(0,Math.min(1,(rz-roofs)*7+.5)),sk=Math.min(1,Math.max(0,rz*1.35)),k0=(S.glass?Math.max(.34,fres)*S.glass:S.gloss*fres*.6)*(.35+.65*open)*S.occ;
          R+=k0*((horizon[0]+(zenith[0]-horizon[0])*sk)*h0+.09*(1-h0));G+=k0*((horizon[1]+(zenith[1]-horizon[1])*sk)*h0+.08*(1-h0));B+=k0*((horizon[2]+(zenith[2]-horizon[2])*sk)*h0+.085*(1-h0));
          Rn+=k0*.035;Gn+=k0*.05;Bn+=k0*.1;
          const sp=Math.max(0,rx*Lx+ry*Ly+rz*Lz),glint=sp**(S.glass?90:26)*S.gloss*shade*(S.glass?3.2:.5);R+=sun[0]*glint;G+=sun[1]*glint;B+=sun[2]*glint;
        }
        if(S.mirror){
          // Still water mirrors the land behind it and the sky above.
          const nv=Math.max(0,nx*Vx+ny*Vy+nz*Vz),rx=2*nv*nx-Vx,ry=2*nv*ny-Vy,rz=Math.max(.012,2*nv*nz-Vz),f=S.mirror*(.06+.94*(1-nv)**2.6),sk=Math.min(1,rz*1.5),look=lit.mirror;
          let a0=horizon[0]+(zenith[0]-horizon[0])*sk,b0=horizon[1]+(zenith[1]-horizon[1])*sk,c0=horizon[2]+(zenith[2]-horizon[2])*sk,n0=.02,n1=.03,n2=.07;
          // Three looks, slightly apart, soften the edges as ripples do.
          if(look){const a=a0,b=b0,c=c0;let na=0,nb=0,nc=0,nk=0;for(let g=-1;g<2;g++){const hit=look(pa,pb,pz,rx+g*.045,ry-g*.03,rz*(1+g*.12),1+g*.13);if(!hit){na+=a;nb+=b;nc+=c;continue;}const h=fog?Math.exp(-(far+hit[3])/fog.length*.8):1,gray=(hit[0]+hit[1]+hit[2])*.11,A=(hit[0]*.67+gray)*(sun[0]*.42+air[0]*.6),D=(hit[1]*.67+gray)*(sun[1]*.42+air[1]*.6),E=(hit[2]*.67+gray)*(sun[2]*.42+air[2]*.6);na+=a+(A-a)*h;nb+=b+(D-b)*h;nc+=c+(E-c)*h;nk++;}
            a0=na/3;b0=nb/3;c0=nc/3;const dim=1-nk*.2;n0*=dim;n1*=dim;n2*=dim;}
          R=R*(1-f)+a0*f;G=G*(1-f)+b0*f;B=B*(1-f)+c0*f;Rn=Rn*(1-f)+n0*f;Gn=Gn*(1-f)+n1*f;Bn=Bn*(1-f)+n2*f;
          const sp=Math.max(0,rx*Lx+ry*Ly+rz*Lz)**240*shade*S.mirror*5;R+=sun[0]*sp;G+=sun[1]*sp;B+=sun[2]*sp;
        }
        let fade=1;
        if(fog){
          // Dust lies thickest near the ground and glows where the sun stands behind it.
          const k=1-Math.exp(-Math.max(0,far-fog.near)/fog.length*(.3+.7*Math.exp(-Math.max(0,pz)/fog.height))),g=fog.glow?Math.exp(-((((Vx*rA+Vy*rB)/Math.max(.2,Vx*tA+Vy*tB)+fog.sun)*2.1)**2)):0,u=Math.min(1,Math.max(0,(pz-eye[2])/far*2.6+.12));fade=1-k;
          const lo=fog.day,hi=fog.high,s=fog.glow||lo;
          R=R*fade+k*(lo[0]+(hi[0]-lo[0])*u+s[0]*g*(1-u));G=G*fade+k*(lo[1]+(hi[1]-lo[1])*u+s[1]*g*(1-u));B=B*fade+k*(lo[2]+(hi[2]-lo[2])*u+s[2]*g*(1-u));
          Rn=Rn*fade+k*fog.night[0];Gn=Gn*fade+k*fog.night[1];Bn=Bn*fade+k*fog.night[2];
        }
        dr+=R;dg+=G;db+=B;nr+=Rn;ng+=Gn;nb+=Bn;er+=Re*fade;eg+=Ge*fade;eb+=Be*fade;hits++;
      }
      if(!hits)continue;
      const q=(y*w+x)*4,k=1/hits;day[q]=tone(dr*k);day[q+1]=tone(dg*k);day[q+2]=tone(db*k);
      const a=dark[q]=tone(nr*k),b=dark[q+1]=tone(ng*k),c=dark[q+2]=tone(nb*k);hits*=4/use.length;day[q+3]=dark[q+3]=hits*63.75;
      // Lit pixels keep their brightness in alpha, so the picture can be added to any other.
      const A=tone((nr+er)*k)-a,B=tone((ng+eg)*k)-b,C=tone((nb+eb)*k)-c,peak=Math.max(A,B,C);
      if(peak>1){glow[q]=A*255/peak;glow[q+1]=B*255/peak;glow[q+2]=C*255/peak;glow[q+3]=peak*hits*.25;}
    }
  }}
  return {day,dark,glow,w,h,x:left/scale,y:top/scale,scale,whole};
}

// The nearest surface of a whole city, one value per pixel. Parts below `level` are under water.
export function* skyline(parts,scale,cam=parallel,crop=null,level=-1e9){
  let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;const shapes=parts.map(({n,t,P,I,M})=>{
    const X=new Float32Array(n),Y=new Float32Array(n),D=new Float32Array(n);
    for(let i=0;i<n;i++){const a=P[i*3],b=P[i*3+1],z=P[i*3+2];X[i]=cam.x(a,b,z)*scale;Y[i]=cam.y(a,b,z)*scale;D[i]=cam.d(a,b,z);if(X[i]<x0)x0=X[i];if(X[i]>x1)x1=X[i];if(Y[i]<y0)y0=Y[i];if(Y[i]>y1)y1=Y[i];}
    return [X,Y,D,I,M,t,P];
  });
  if(crop){x0=Math.max(x0,crop[0]*scale);y0=Math.max(y0,crop[1]*scale);x1=Math.min(x1,crop[2]*scale);y1=Math.min(y1,crop[3]*scale);}
  const left=Math.floor(x0)-2,top=Math.floor(y0)-2,w=Math.max(4,Math.ceil(x1)+2-left),h=Math.max(4,Math.ceil(y1)+2-top),near=new Float32Array(w*h).fill(-1e9);
  let turn=0;
  for(const [X,Y,D,I,M,t,P] of shapes){if(++turn%16===0)yield;for(let k=0;k<t;k++){
    if(M[k].kind==='leaf')continue;
    const a=I[k*3],b=I[k*3+1],c=I[k*3+2],ax=X[a]-left,ay=Y[a]-top,ux=X[b]-X[a],uy=Y[b]-Y[a],vx=X[c]-X[a],vy=Y[c]-Y[a],area=ux*vy-uy*vx;if(!(area>0)||cam.eye&&!(D[a]>0&&D[b]>0&&D[c]>0&&D[a]<4e3&&D[b]<4e3&&D[c]<4e3))continue;
    const X0=Math.max(0,Math.ceil(Math.min(ax,ax+ux,ax+vx)-.5)),X1=Math.min(w-1,Math.floor(Math.max(ax,ax+ux,ax+vx)-.5)),Y0=Math.max(0,Math.ceil(Math.min(ay,ay+uy,ay+vy)-.5)),Y1=Math.min(h-1,Math.floor(Math.max(ay,ay+uy,ay+vy)-.5));
    for(let y=Y0;y<=Y1;y++)for(let x=X0;x<=X1;x++){
      const px=x+.5-ax,py=y+.5-ay,w1=(px*vy-vx*py)/area,w2=(ux*py-px*uy)/area;if(w1<0||w2<0||w1+w2>1)continue;
      if(level>-1e8&&P[a*3+2]+w1*(P[b*3+2]-P[a*3+2])+w2*(P[c*3+2]-P[a*3+2])<level)continue;
      const d=D[a]+w1*(D[b]-D[a])+w2*(D[c]-D[a]);if(d>near[y*w+x])near[y*w+x]=d;
    }
  }}
  return {hides(x,y,depth,q,sw){
    x-=left;y-=top;if(x<1||y<1||x>=w-1||y>=h-1)return false;
    const nearest=Math.max(depth[q],depth[q+1],depth[q+sw],depth[q+sw+1]),own=cam.eye?nearest*1.02:nearest+6;if(own<-1e8)return true;
    for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++)if(near[(y+j)*w+x+i]<own)return false;
    return true;
  }};
}
