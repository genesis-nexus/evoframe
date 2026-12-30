// Mountains for the graphics card. The canvas player shapes each peak as a cone cut by ridged
// noise, which reads well as a painting but, lit from the side in 3D, shows as long parallel
// folds. Here each peak has spurs instead: sharp ridges that run from the summit down every
// side and split into more as they go, with gullies between them, the way rock erodes. The
// footprint and height of each peak stay as the scene lists them, so trees, snow and paths
// keep their places. The canvas player and its replays are untouched.
import { fbm,ridge } from '../web/landscape.js';

// Mountains as [a, b, height, radius], as in the scene's own list.
// The list is varied first, so peaks don't stand as a row of like pyramids: the tallest
// becomes a broad massif, the others vary in height and width, each gets a lower shoulder to
// one side, and a long, low range stands behind them.
function vary(list,seed){
  const top=Math.max(...list.map(p=>p[2])),hash=(x,y,k)=>{const s=Math.sin(x*.0131+y*.0173+k*7.1+seed)*43758.5;return s-Math.floor(s);},out=[];
  for(const [x,y,tall,r] of list){
    const lead=tall===top,t=lead?tall*1.22:tall*(.66+.42*hash(x,y,1)),w=r*(lead?1.3:.82+.38*hash(x,y,2));out.push([x,y,t,w]);
    const q=hash(x,y,3)*Math.PI*2,o=w*(.38+.18*hash(x,y,4));out.push([x+Math.cos(q)*o,y+Math.sin(q)*o*.6,t*(.5+.14*hash(x,y,5)),w*.55]);
  }
  if(list.length>=5){const far=Math.min(...list.map(p=>p[1]))-700;for(let i=0;i<9;i++){const k=i/8,x=-3600+k*7200+(hash(i,far,6)-.5)*500;out.push([x,far-hash(i,far,7)*500,top*(.42+.2*hash(i,far,8)),700+hash(i,far,9)*350]);}}
  return out;
}
export const peaks=(given,seed=1)=>{const list=vary(given,seed);return (a,b)=>{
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
};};
