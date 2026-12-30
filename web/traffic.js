// Vehicles and animals that keep their distance. Each mover has a plan: the road it drives
// and how fast, or where it wants to be at each moment. The world steps from the start of the
// clock at a fixed rate, so a moment is drawn the same way however the clock reached it, in
// the player, on replay and in a film. A car brakes behind the one ahead and gives way at a
// crossing to whoever gets there first; an animal steps round the others and drifts back to
// its plan. Only the picture moves this way: the recorded run is never touched.
const DT=.2,EVERY=25,KEEP=60;
const worlds=new Map();
function world(key,make){
  let w=worlds.get(key);
  if(!w){if(worlds.size>12)worlds.delete(worlds.keys().next().value);w={start:make(),marks:new Map(),last:null};worlds.set(key,w);}
  return w;
}
// The state after n steps, from the nearest saved state before it.
function stateAt(w,n,step){
  let from=0,state=w.start;
  if(w.last&&w.last.n<=n){from=w.last.n;state=w.last.state;}
  else for(const [k,s] of w.marks)if(k<=n&&k>from){from=k;state=s;}
  state=state.map(x=>({...x}));
  for(let k=from;k<n;k++){step(state,k*DT);if((k+1)%EVERY===0&&!w.marks.has(k+1)){w.marks.set(k+1,state.map(x=>({...x})));if(w.marks.size>KEEP)w.marks.delete(w.marks.keys().next().value);}}
  w.last={n,state};return state;
}
function moment(key,make,step,t){
  const w=world(key,make),f=Math.max(0,t)/DT,n=Math.floor(f),a=stateAt(w,n,step),b=stateAt(w,n+1,step);w.last={n,state:a};
  return {a,b,k:f-n};
}

// Cars, buses and vans on looping roads. Each car is {path,at,speed,len,width}: `path` is a
// route (s → [a,b,heading]), `at` where the car starts and `speed` its pace on a clear road,
// in floor units a second. Returns each car's place and heading at time t, and whether it
// stands still.
export function traffic(key,cars,t){
  // Cars start clear of each other: one placed on another waits further back along its road.
  const make=()=>{const state=[];for(const c of cars){let s=c.at;for(let k=0;k<c.path.total/8;k++){const [a,b,h]=c.path(s);if(!state.some((o,j)=>{const [x,y,g]=cars[j].path(o.s);return inside(a,b,x,y,g,(c.len+cars[j].len)/2+4,(c.width+cars[j].width)/2);}))break;s-=8;}state.push({s,u:c.speed});}return state;};
  const step=(state)=>{
    // Where each car is, and the road it will cover next: a corridor as wide as the car.
    const pose=state.map((x,i)=>cars[i].path(x.s)),ahead=state.map((x,i)=>Array.from({length:LOOK},(_,k)=>cars[i].path(x.s+k*SPAN)));
    // The bounds of each corridor, so that cars far apart are passed over at once.
    const bound=ahead.map((list,i)=>{let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;for(const [x,y] of list){x0=Math.min(x0,x);y0=Math.min(y0,y);x1=Math.max(x1,x);y1=Math.max(y1,y);}const r=cars[i].len/2+cars[i].width;return [x0-r,y0-r,x1+r,y1+r];});
    for(let i=0;i<cars.length;i++){
      const [a,b,h]=pose[i],me=cars[i],u=state[i].u;let gap=1e9;
      for(let j=0;j<cars.length;j++){
        if(j===i)continue;const [x,y,g]=pose[j],other=cars[j],A=bound[i],B=bound[j];if(A[0]>B[2]||B[0]>A[2]||A[1]>B[3]||B[1]>A[3])continue;
        // Behind us: not ours to watch.
        if((x-a)*Math.cos(h)+(y-b)*Math.sin(h)<0)continue;
        // A car standing in our corridor: stop short of it. Two that stand in each other's
        // way, nose to nose at a corner, take turns by their order.
        const reach=(me.width+other.width)/2+1,hit=(k,o,p)=>{for(let n=0;n<LOOK;n++){const [P,Q]=ahead[k][n];if(inside(P,Q,...pose[o].slice(0,3),cars[o].len/2+cars[k].width/2,reach))return n;}return -1;},block=hit(i,j);
        if(block>=0&&!(i<j&&(a-x)*Math.cos(g)+(b-y)*Math.sin(g)>0&&hit(j,i)>=0)){gap=Math.min(gap,block*SPAN-me.len/2);continue;}
        // A car that will cross our corridor: whoever gets there first goes first.
        if(Math.cos(g-h)>.5)continue;
        // Lanes side by side going opposite ways never meet.
        if(Math.cos(g-h)<-.95&&Math.abs(-(x-a)*Math.sin(h)+(y-b)*Math.cos(h))>reach&&Math.abs(Math.sin(pose[j][2]-ahead[j][LOOK-1][2]))<.05&&Math.abs(Math.sin(h-ahead[i][LOOK-1][2]))<.05)continue;
        let meet=-1,theirs=-1;
        for(let k=0;k<LOOK&&meet<0;k++){const [p,q]=ahead[i][k];for(let m=0;m<LOOK;m++){const [P,Q]=ahead[j][m];if(Math.abs(P-p)<reach&&Math.abs(Q-q)<reach){meet=k;theirs=m;break;}}}
        if(meet<0)continue;
        const mine=(meet*SPAN)/Math.max(u,2),them=(theirs*SPAN)/Math.max(state[j].u,2);
        if(them<mine||them===mine&&j<i)gap=Math.min(gap,meet*SPAN-me.len/2-reach);
      }
      const want=me.speed*Math.min(1,Math.max(0,(gap-5)/22));
      state[i].nu=u+Math.min(Math.max(want-u,-70*DT),14*DT);
    }
    for(const x of state){x.u=Math.max(0,x.nu);x.s+=x.u*DT;delete x.nu;}
  };
  const {a,b,k}=moment(key,make,step,t);
  return a.map((x,i)=>{const s=x.s+(b[i].s-x.s)*k,[p,q,h]=cars[i].path(s);return {a:p,b:q,heading:h,s,still:b[i].s-x.s<.02};});
}
// How far a car looks ahead, in steps of SPAN floor units.
const LOOK=12,SPAN=6;
// Whether a floor point lies within a box about (x,y) turned to g: `long` and `wide` are half sizes.
function inside(p,q,x,y,g,long,wide){const c=Math.cos(g),s=Math.sin(g),dx=p-x,dy=q-y;return Math.abs(dx*c+dy*s)<long&&Math.abs(-dx*s+dy*c)<wide;}

// Animals that wander by a plan, plan(i,t) → {a,b,...}. Each keeps `room` from the others,
// steps aside when one comes close, both keeping to the same hand so that two never meet head on,
// and drifts back to its plan. Returns the plan of each
// with its place moved.
export function herd(key,count,plan,t,{room=10}={}){
  const make=()=>Array.from({length:count},()=>({x:0,y:0,vx:0,vy:0}));
  const step=(state,time)=>{
    const at=state.map((o,i)=>{const p=plan(i,time);return [p.a+o.x,p.b+o.y];});
    for(let i=0;i<count;i++){
      const o=state[i];let fx=-o.x*1.2-o.vx*2.2,fy=-o.y*1.2-o.vy*2.2;
      for(let j=0;j<count;j++){if(j===i)continue;const dx=at[i][0]-at[j][0],dy=at[i][1]-at[j][1],d=Math.hypot(dx,dy);if(d<room*1.6){const push=(room*1.6-d)/room*24,l=d||1,ux=d?dx/l:1,uy=d?dy/l:0,side=.8;fx+=(ux-uy*side)*push;fy+=(uy+ux*side)*push;}}
      o.nvx=o.vx+fx*DT;o.nvy=o.vy+fy*DT;
    }
    for(const o of state){o.vx=o.nvx;o.vy=o.nvy;o.x+=o.vx*DT;o.y+=o.vy*DT;delete o.nvx;delete o.nvy;}
  };
  const {a,b,k}=moment(key,make,step,t);
  return a.map((o,i)=>{const p=plan(i,t);return {...p,a:p.a+o.x+(b[i].x-o.x)*k,b:p.b+o.y+(b[i].y-o.y)*k};});
}
// How long a vehicle of each kind is, in floor units, as its model is drawn.
export const carLength=kind=>/bus/.test(kind)?23:/rover/.test(kind)?21:/van|hauler/.test(kind)?15:13;
// And how wide, with mirrors and wheels.
export const carWidth=kind=>/rover|hauler/.test(kind)?13:/bus|van/.test(kind)?7:6;
