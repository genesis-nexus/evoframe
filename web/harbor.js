import { S,noise,surface } from './architect.js';
import { asphalt,grass,paving } from './blocks.js';
import { broadleaf,peaks,sheet,smooth,soil,water } from './landscape.js';
import { quarter,streets } from './outskirts.js';
import { hash } from './skyline.js';
import { clamp } from '../src/scenario.js';

// The town around the studio. Both office views look out on it: streets and towers, a
// shore with trees, open sea and hills behind.
const coast=[[900,980],[-200,640],[-420,360],[-700,40],[-1100,-400],[-1900,-1240],[-3200,-2700],[-20000,-19000]];
const shoreAt=b=>{for(let i=1;i<coast.length;i++)if(b>=coast[i][0]){const [q,x]=coast[i-1],[p,y]=coast[i];return y+(x-y)*clamp((b-p)/(q-p),0,1);}return coast.at(-1)[1];};
export const inland=(a,b)=>shoreAt(b)-a+(noise(a*.02,b*.02)-.5)*26;
const hills=peaks([[-2600,-1500,420,1000],[-3400,-2700,560,1300],[-1500,-3600,430,1000],[60,-3300,330,760],[1200,-3600,470,980],[-4200,-700,480,1300]],6);
export const terrain=(a,b)=>{const s=inland(a,b);return hills(a,b)+(s<0?Math.max(-16,s*.5):Math.min(0,(s-18)*.4));};
const urban=(a,b)=>inland(a,b)>20&&hills(a,b)<4&&Math.hypot(a,b)<2300+300*noise(a*.003,b*.003);
// `free` keeps an area clear, and `low` limits the height of what stands there. `reach`
// tells how large things appear, so that detail follows the size on the screen. `park`
// turns an area into open green, and `mark` paints paths there.
export function town(m,cam,c,leaf,{free=()=>false,low=()=>1e9,reach=1,near=210,park:green=()=>false,mark}={}){
  const pave=paving('#c2b9aa',{accent:'#a8775c'}),lawn=grass(c.grass),street=asphalt(streets(-34,8),{}),wild=soil(c,{tall:900,seed:5,mark,green}),cold=c.light.snow;
  const floor=surface('street','#4a4e57',{bare:cold,land:true,paint(...p){const a=p[7],b=p[8];if(urban(a,b)&&!green(a,b)){street.paint(...p.slice(0,6),street,a,b);if(cold){const n=.35+.4*smooth(.4,.7,noise(a*.2,b*.2));S.r+=(.62-S.r)*n;S.g+=(.67-S.g)*n;S.b+=(.74-S.b)*n;}}else wild.paint(...p);}});floor.tone=wild.tone;
  sheet(m,cam,terrain,floor,{near,wide:.92,cols:110,peaks:true});sheet(m,cam,()=>-9,water(c,(a,b)=>-9-terrain(a,b),{calm:.45}),{near,wide:.92,cols:96,skip:q=>q.every(p=>terrain(p[0],p[1])>-6)});
  const growth=(a,b)=>{const g=(x,y,r)=>Math.exp(-((a-x)**2+(b-y)**2)/(r*r));return 38+230*g(-760,-420,300)+190*g(-520,-900,240)+150*g(-1200,120,320)+60*g(-300,-300,260);};
  for(let i=-24;i<=8;i++)for(let j=-24;j<=8;j++){
    const a=i*98,b=j*98,far=cam.away(a,b)*reach,x=cam.x(a,b);if(!(far>60)||Math.abs(x)>760+30000/far||free(a,b))continue;
    if(![[-40,-40],[40,-40],[40,40],[-40,40]].every(([p,q])=>urban(a+p,b+q)))continue;
    const seed=Math.floor(hash(i+3,j+11)*9000),park=hash(j,i+5)<.09;quarter(m,a,b,Math.min(low(a,b),430,growth(a,b)*(.6+.75*hash(seed,2))),seed,{far,park,eye:cam.eye[0],pave:park?lawn:pave});
    if(park&&far<1300)for(let n=0;n<13;n++)broadleaf(m,a+(hash(n,seed)-.5)*64,b+(hash(seed,n)-.5)*64,1.3,.6+hash(n,3)*.3,leaf[n%3],n,far>560?1:0);
  }
  for(let i=0;i<70;i++){const b=-240-i*24,a=shoreAt(b)-26,far=cam.away(a,b)*reach;if(!(far>60)||free(a,b)||Math.abs(cam.x(a,b))>900)continue;broadleaf(m,a,b,terrain(a,b)-.5,.62+hash(i,3)*.24,leaf[i%3],i,far>560?1:0);}
}
