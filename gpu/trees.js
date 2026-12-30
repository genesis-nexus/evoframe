// Trees for the graphics card, where a camera that can come close shows their form. A pine
// is a trunk with whorls of drooping, ridged branches that shorten toward a leader, and a
// broadleaf tree a forked trunk under a crown of many small, uneven clumps of leaves. Both
// keep the colors, materials and sizes of the canvas player's trees, and lose detail with
// distance as they do.
import { chance,surface } from '../web/architect.js';
import { TAU } from '../web/art.js';
import { blob,canopy,needle } from '../web/landscape.js';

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
    blob(m,a+Math.cos(q)*ring*wide*.7,b+Math.sin(q)*ring*wide*.7,crown+y*deep*.62,r,r*(.9+chance(k,seed)*.2),r*.82,mat,grid,lod?.22:.3,seed*5+k);
  }
}
// Woods, as in the canvas player, with these trees.
export function woods(m,cam,c,height,where,{count=400,seed=1,near=130,far=2600,wide=.8,mixed:share=.3,size=1}={}){
  let n=0;for(let i=0;i<count;i++){
    const q=near*(far/near)**(((i+.5)/count)**.82),[a,b]=cam.floor((chance(i,seed)-.5)*2*(q*wide+30),q),k=where(a,b,q);if(!(chance(seed+3,i)<k))continue;
    const z=height(a,b),s=(.72+chance(i,seed+5)*.62)*size,lod=q<430?0:q<1050?1:2;if(chance(seed+9,i)<share)broadleaf(m,a,b,z,s*.9,c.leaves[i%3],i,Math.max(1,lod));else pine(m,a,b,z,s,c.needles[i%3],i,lod);n++;
  }
  return n;
}
