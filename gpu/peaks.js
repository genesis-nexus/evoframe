// Mountains for the graphics card. The canvas player shapes each peak as a cone cut by ridged
// noise, which reads well as a painting but, lit from the side in 3D, shows as long parallel
// folds. Here each peak has spurs instead: sharp ridges that run from the summit down every
// side and split into more as they go, with gullies between them, the way rock erodes. The
// footprint and height of each peak stay as the scene lists them, so trees, snow and paths
// keep their places. The canvas player and its replays are untouched.
import { fbm,ridge } from '../web/landscape.js';

// Mountains as [a, b, height, radius], as in the scene's own list.
export const peaks=(list,seed=1)=>(a,b)=>{
  let h=0;
  for(const [x,y,tall,r] of list){
    const dx=(a-x)/r,dy=(b-y)*1.1/r,d=Math.hypot(dx,dy);if(d>=1)continue;
    // Spurs: ridged noise around the summit, whose count grows down the slope, so ridges
    // branch. A slow warp bends them so no two sides match.
    const t=Math.atan2(dy,dx),w=fbm(a/r*1.6+seed+x*.001,b/r*1.6+y*.001,3)-.5,spread=1.5*(1+d*1.5),u=Math.cos(t+w*.9)*spread,v=Math.sin(t+w*.9)*spread;
    const spur=ridge(u+seed*3.1+x*.01,v+y*.01,5),fine=ridge(a/r*5.5+seed+x,b/r*5.5+y,3);
    // The cone falls steeply near the top and eases toward the foot.
    // Near the summit the spurs merge into one crest; lower down they stand out more.
    const k=(1-d)**1.35,crest=Math.max(0,1-d*3.2),reach=.35+.65*Math.min(1,d*2.2);
    h=Math.max(h,tall*k*(.92+(spur-.5)*.7*reach+(fine-.5)*.12*reach)+tall*crest*crest*.1);
  }
  return h;
};
