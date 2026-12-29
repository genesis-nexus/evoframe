import { noise } from './architect.js';
import { picturePaper } from './cityscape.js';
import { TAU } from './art.js';
import { still } from './previews.js';
import { packs } from '../src/engine.js';
import { packFor,clamp } from '../src/scenario.js';
import { planets } from '../src/environment.js';

// The world map. Every place appears near its planet inside a sphere of glass, which holds
// a picture of the real scene. A place that was visited shows how it was left. `body` names
// a globe, `at` its position on that globe in longitude and latitude, and the two layouts
// give the sphere's position for wide and tall screens.
export const places=[
  {id:'tidehaven',world:'island',environment:{planet:'earth',location:'kyoto'},body:'earth',at:[135,35],wide:[-110,-318],tall:[52,-800],size:1},
  {id:'pines',world:'wild',environment:{planet:'earth',location:'tromso'},body:'earth',at:[19,69],wide:[-560,-262],tall:[-300,-690],size:1},
  {id:'meridian',world:'metro',environment:{planet:'earth',location:'tokyo'},body:'earth',at:[140,36],wide:[62,-68],tall:[322,-560],size:1.12},
  {id:'studio',world:'office',environment:{planet:'earth',location:'colombo'},body:'earth',at:[80,7],wide:[-668,52],tall:[-300,-346],size:.96},
  {id:'sunport',world:'city',environment:{planet:'earth',location:'queenstown'},body:'earth',at:[168,-45],wide:[-168,318],tall:[190,-190],size:1.08},
  {id:'moon',world:'orbit',environment:{planet:'moon',location:'tranquility'},body:'moon',wide:[166,-336],tall:[-350,-112],size:.72},
  {id:'mars',world:'orbit',environment:{planet:'mars',location:'gale'},body:'mars',wide:[366,-226],tall:[-268,182],size:.88},
  {id:'venus',world:'orbit',environment:{planet:'venus',location:'ishtar'},body:'venus',wide:[200,176],tall:[188,72],size:.82},
  {id:'glowwood',world:'alien',environment:{planet:'oria',location:'glassfen'},body:'oria',wide:[636,-172],tall:[-252,572],size:.96},
  {id:'ashport',world:'dystopia',environment:{planet:'future',location:'ashport'},body:'future',wide:[518,198],tall:[178,446],size:.96}
];
const titles={moon:'Tranquility base',mars:'Red frontier',venus:'Cloudtop colony'};
export const placeTitle=p=>titles[p.id]||packs[p.world].title;
// Globes: center and radius for wide and tall screens.
export const bodies={
  earth:{wide:[-338,12,262],tall:[-6,-452,232],tilt:[108,14]},moon:{wide:[254,-292,56],tall:[-262,-32,56],tilt:[0,8]},mars:{wide:[462,-138,94],tall:[-170,268,92],tilt:[30,-6]},
  venus:{wide:[290,262,86],tall:[282,150,84],tilt:[60,4]},oria:{wide:[742,-62,108],tall:[-150,664,104],tilt:[20,16]},future:{wide:[626,312,108],tall:[282,540,104],tilt:[96,24]}
};
export const extent={wide:[-800,-432,896,446],tall:[-450,-920,450,826]};
// Coarse outlines of the continents, in degrees. Noise turns them into coasts.
const lands=[
  [[-10,36],[-9,43],[-2,44],[-4,48],[2,51],[8,54],[10,57],[20,55],[28,60],[22,63],[25,66],[18,63],[11,59],[5,60],[14,68],[28,71],[42,67],[60,69],[70,73],[90,75],[105,78],[130,73],[160,70],[180,69],[190,66],[178,62],[163,60],[162,56],[157,51],[156,59],[143,59],[137,54],[141,52],[135,43],[129,41],[129,35],[126,34],[125,39],[121,40],[122,37],[119,35],[122,31],[120,26],[114,22],[108,21],[106,18],[109,12],[105,9],[102,12],[100,13],[103,5],[103,1],[100,6],[98,10],[97,17],[94,16],[91,22],[87,21],[80,15],[80,10],[77,8],[73,17],[72,21],[67,25],[57,26],[56,27],[50,30],[48,30],[52,25],[56,25],[59,22],[52,16],[43,13],[39,21],[35,28],[34,31],[36,36],[28,37],[26,40],[23,37],[19,42],[13,45],[18,40],[15,38],[9,44],[3,43],[0,39],[-5,36]],
  [[-6,35],[10,37],[11,33],[20,31],[32,31],[35,27],[37,21],[43,12],[51,12],[44,2],[40,-4],[40,-15],[35,-20],[35,-25],[28,-33],[18,-34],[12,-17],[13,-6],[9,4],[-5,5],[-13,9],[-17,15],[-16,22],[-9,30]],
  [[114,-22],[122,-18],[130,-12],[136,-12],[137,-17],[141,-17],[142,-11],[146,-19],[153,-26],[150,-37],[144,-39],[138,-34],[131,-32],[124,-33],[115,-34]],
  [[79.2,10],[81.6,8.6],[82.2,6.6],[80.3,5.4],[79.2,7]],[[129,31],[131,35],[136,37],[139,40],[140,45],[146,44],[142,40],[141,35],[135,33]],[[95,6],[99,4],[106,-3],[106,-6.5],[101,-3],[97,2]],[[105,-6],[115,-7],[115,-9],[106,-8]],
  [[109,1],[113,3],[117,7],[119,5],[117,0],[116,-4],[110,-3]],[[119,-5],[120,1],[125,1.6],[122,-2],[123,-5]],[[131,-1],[138,-2],[146,-6],[150,-10],[143,-9],[138,-8],[133,-4]],[[119,18],[122,18],[126,8],[122,7],[120,14]],[[43,-16],[50,-12],[50,-17],[47,-25],[44,-23]],
  [[172,-34],[179,-38],[175,-41.5],[173,-41]],[[166,-46],[172,-40.5],[174,-42],[170,-46.5]],[[120,22],[121,25.4],[122.4,25],[121,22]],[[-5,50],[1,51],[0,53],[-3,58.6],[-6,57],[-4,54]],[[-168,66],[-150,71],[-125,70],[-95,69],[-82,63],[-94,59],[-80,52],[-60,54],[-66,45],[-75,38],[-81,26],[-97,27],[-97,18],[-83,9],[-105,20],[-124,40],[-133,56],[-158,57]],
  [[-80,8],[-62,10],[-50,0],[-35,-7],[-48,-27],[-65,-42],[-68,-54],[-75,-48],[-71,-20],[-81,-5]]
];
let mask=null;
function land(lon,lat){
  if(!mask){
    mask=new Float32Array(360*180);
    for(const p of lands){const xs=p.map(q=>q[0]),ys=p.map(q=>q[1]);for(let y=Math.floor(Math.min(...ys));y<=Math.max(...ys);y++)for(let x=Math.floor(Math.min(...xs));x<=Math.max(...xs);x++){
      let inside=false;for(let i=0,j=p.length-1;i<p.length;j=i++)if((p[i][1]>y+.5)!==(p[j][1]>y+.5)&&x+.5<(p[j][0]-p[i][0])*(y+.5-p[i][1])/(p[j][1]-p[i][1])+p[i][0])inside=!inside;
      if(inside)mask[(y+90)*360+((x+180)%360+360)%360]=1;}}
    for(let y=0;y<14;y++)mask.fill(1,y*360,y*360+360);
  }
  const x=((lon+180-.5)%360+360)%360,y=clamp(lat+89.5,0,178.99),i=Math.floor(x),j=Math.floor(y),u=x-i,v=y-j,m=(a,b)=>mask[b*360+a%360];
  return (m(i,j)*(1-u)+m(i+1,j)*u)*(1-v)+(m(i,j+1)*(1-u)+m(i+1,j+1)*u)*v;
}
const fbm=(x,y,n=5)=>{let s=0,a=.5;for(let k=0;k<n;k++){s+=a*noise(x+k*19,y+k*7);x*=2.03;y*=2.03;a*=.5;}return s;};
const blend=(a,b,k)=>[a[0]+(b[0]-a[0])*k,a[1]+(b[1]-a[1])*k,a[2]+(b[2]-a[2])*k],smooth=(a,b,x)=>{const k=clamp((x-a)/(b-a),0,1);return k*k*(3-2*k);};
// Each surface returns a color, a height, the share of cloud, its shine and its own light.
const surfaces={
  earth(lon,lat){
    const u=lon*.055+30,v=lat*.055+30,coast=land(lon+(fbm(u*4,v*4,4)-.47)*9,lat+(fbm(u*4+50,v*4,4)-.47)*9)+(fbm(u*7,v*7,3)-.45)*.35,h=fbm(u*2.4+9,v*2.4),dry=smooth(.42,.66,fbm(u*.8+70,v*.8))*(1-smooth(16,34,Math.abs(Math.abs(lat)-25)))+(lon>32&&lon<68&&lat>14&&lat<46?.65:0)+(lat<-15&&lon>112?.6:0),ice=smooth(62,76,Math.abs(lat)+(h-.5)*22);
    const cloud=smooth(.5,.7,fbm(u*1.5+lat*.03,v*2.4+11))*.95;
    if(coast<.5){const depth=smooth(.02,.5,coast);return {c:blend(blend([.012,.07,.2],[.04,.3,.42],depth),[.75,.85,.9],ice*.7),h:0,cloud,shine:1-ice,glow:0};}
    let c=blend([.07,.22,.045],[.17,.28,.07],h);c=blend(c,[.56,.4,.2],clamp(dry,0,.95));c=blend(c,[.33,.27,.2],smooth(.56,.72,h)*.7);c=blend(c,[.82,.87,.92],ice);
    return {c,h:h*1.3*smooth(.5,.8,coast),cloud,shine:0,glow:smooth(.6,.72,fbm(u*9,v*9,3))*smooth(.62,.5,Math.abs(lat)/90)};
  },
  future(lon,lat){
    const u=lon*.055+30,v=lat*.055+30,coast=land(lon+(fbm(u*4,v*4,4)-.47)*9,lat+(fbm(u*4+50,v*4,4)-.47)*9)+(fbm(u*7,v*7,3)-.45)*.5,h=fbm(u*2.4+9,v*2.4),crack=smooth(.028,.0,Math.abs(fbm(u*3+5,v*3)-.48)),cloud=smooth(.46,.7,fbm(u*1.3+lat*.05,v*2+60))*.85;
    if(coast<.6)return {c:blend([.02,.035,.05],[.1,.1,.075],smooth(.05,.6,coast)),h:0,cloud,shine:.5,glow:0,dusty:1};
    return {c:blend([.13,.075,.05],[.3,.17,.1],h),h:h*1.4*smooth(.6,.9,coast),cloud,shine:0,glow:Math.max(crack*.8,smooth(.55,.66,fbm(u*10,v*10,3))*1.3),dusty:1};
  },
  mars(lon,lat){const u=lon*.05+12,v=lat*.05+40,h=fbm(u*2,v*2,6),d=fbm(u*.9+31,v*.9),ice=smooth(72,82,Math.abs(lat)+(h-.5)*20),valley=smooth(.03,0,Math.abs(v-40+.25*Math.sin(u*.9)-.35))*smooth(9,11,u)*smooth(16,14,u);return {c:blend(blend([.5,.17,.07],[.26,.085,.05],smooth(.42,.62,d)),[.88,.84,.8],ice).map(x=>x*(1-valley*.6)),h:h*1.5-valley,cloud:smooth(.66,.8,fbm(u+5,v*2))*.35,shine:0,glow:0};},
  moon(lon,lat){const u=lon*.06+50,v=lat*.06+20;let h=fbm(u*2,v*2,4)*.6;for(let k=0;k<3;k++){const s=[.9,1.9,4][k],i=Math.floor(u*s),j=Math.floor(v*s);for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++){const x=i+a+noise(i+a+.5,j+b+k*9+.5),y=j+b+noise(j+b+3.5,i+a+k*5+.5),r=Math.hypot(u*s-x,v*s-y)/(.2+.3*noise(x*3,y*3));if(r<1.25)h+=(r<1?-.4*(1-r*r):.22*(1.25-r)*4)/s;}}const sea=smooth(.45,.6,fbm(u*.7+9,v*.7));return {c:blend([.5,.5,.52],[.2,.2,.23],sea),h:h*.62,cloud:0,shine:0,glow:0};},
  venus(lon,lat){const u=lon*.03+8,v=lat*.075+20,w=fbm(u*2+fbm(u*3,v*2)*1.8,v*1.7+fbm(u*2+9,v)*1.2);return {c:blend([.72,.42,.16],[.98,.86,.6],smooth(.3,.68,w)),h:w*.5,cloud:0,shine:0,glow:0};},
  oria(lon,lat){const u=lon*.05+60,v=lat*.05+9,h=fbm(u*2,v*2,6),sea=smooth(.49,.47,h),vein=smooth(.03,0,Math.abs(fbm(u*2.4+20,v*2.4)-.47));return {c:blend(blend([.1,.33,.26],[.3,.12,.42],smooth(.5,.7,h)),[.03,.11,.28],sea),h:h*1.3*(1-sea),cloud:smooth(.55,.75,fbm(u*1.2+40,v*2))*.7,shine:sea,glow:vein*(1-sea)*1.2,bio:1};}
};
const airs={earth:[.32,.6,1],future:[.95,.42,.2],mars:[.95,.5,.3],moon:[.3,.33,.4],venus:[1,.78,.42],oria:[.5,.52,1]},suns={earth:[1.5,1.42,1.28],future:[1.35,.8,.5],mars:[1.5,1.35,1.2],moon:[1.5,1.48,1.42],venus:[1.4,1.3,1.1],oria:[1.4,1.2,1.35]};
const lens=c=>Math.round(255*Math.min(1,Math.max(0,(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14)))**(1/2.1));
export function project(body,[lon,lat]){const [L,B]=bodies[body].tilt.map(x=>x*Math.PI/180),a=lon*Math.PI/180-L,b=lat*Math.PI/180;return [Math.cos(b)*Math.sin(a),-(Math.cos(B)*Math.sin(b)-Math.sin(B)*Math.cos(b)*Math.cos(a)),Math.sin(B)*Math.sin(b)+Math.cos(B)*Math.cos(b)*Math.cos(a)];}
// Paints one globe, row by row, lit from the upper left.
export function* globe(ctx,name,R){
  const pad=1.16,size=Math.ceil(R*2*pad),out=new Uint8ClampedArray(size*size*4),paint=surfaces[name],air=airs[name],sun=suns[name],[L,B]=bodies[name].tilt.map(x=>x*Math.PI/180),cb=Math.cos(B),sb=Math.sin(B),S=[-.52,-.5,.69],deg=180/Math.PI;
  const at=(x,y,z)=>{const Z=z*cb+y*sb,Y=-y*cb+z*sb,q=paint((Math.atan2(x,Z)+L)*deg,Math.asin(clamp(Y,-1,1))*deg);return q;};
  for(let j=0;j<size;j++){
    if(j%6===5)yield;
    for(let i=0;i<size;i++){
      const x=(i+.5-size/2)/R,y=(j+.5-size/2)/R,r=Math.hypot(x,y),q=(j*size+i)*4;
      if(r>1){const k=Math.exp(-(r-1)*(name==='moon'?60:21))*.62*clamp(.6-(x*S[0]+y*S[1])/r*-1*.7+.1,.05,1)*clamp((pad-r)/.05,0,1);if(k<.01)continue;for(let c=0;c<3;c++)out[q+c]=lens(air[c]*1.1);out[q+3]=k*255;continue;}
      const z=Math.sqrt(1-r*r),g=at(x,y,z),e=.012,gx=at(Math.min(.999,x+e),y,Math.sqrt(Math.max(0,1-(x+e)**2-y*y))),gy=at(x,y+e,Math.sqrt(Math.max(0,1-x*x-(y+e)**2))),bump=g.h&&gx.h&&gy.h?.085/e:0;
      let nx=x-(gx.h-g.h)*bump*.55,ny=y-(gy.h-g.h)*bump*.55,nz=z;const l=1/Math.hypot(nx,ny,nz);nx*=l;ny*=l;nz*=l;
      const flat=x*S[0]+y*S[1]+z*S[2],day=smooth(-.14,.22,flat),nl=Math.max(0,nx*S[0]+ny*S[1]+nz*S[2])*day,cl=g.cloud*smooth(0,.16,z),shade=1-cl*.5,edge=(1-z)**3;
      const hx=S[0],hy=S[1],hz=S[2]+1,hl=1/Math.hypot(hx,hy,hz),spec=g.shine?Math.max(0,(x*hx+y*hy+z*hz)*hl)**70*g.shine*1.5*(1-cl):0,lamp=g.glow*(1-day)*(1-cl*.7);
      for(let c=0;c<3;c++){
        let v=g.c[c]*(sun[c]*nl*shade*1.35+.035)+spec*sun[c];
        const white=g.dusty?[.5,.32,.22][c]:g.bio?[.75,.7,1][c]:.95;v=v*(1-cl)+white*cl*(sun[c]*Math.max(0,flat)*day+.03);
        v+=lamp*(g.bio?[.2,1,.8][c]:[1,.55,.2][c])*.95+(g.bio?g.glow*[.05,.32,.26][c]:0);v=v*(1-edge*.75)+air[c]*edge*(day*1.25+.04);out[q+c]=lens(v);
      }
      out[q+3]=255*clamp((1-r)*R+.5,0,1);if(out[q+3]<255){out[q+3]=255*Math.max(out[q+3]/255,.62);}
    }
  }
  return {canvas:picturePaper(ctx,size,size,out),reach:pad};
}
const ease=k=>k*k*(3-2*k);
export function mountAtlas(api){
  const root=document.getElementById('atlas'),canvas=root.querySelector('canvas'),labels=root.querySelector('.labels'),ctx=canvas.getContext('2d');
  const models=new Map(),globes=new Map();
  let open=false,view={x:0,y:0,z:1},goal=null,layout='wide',job=null,flight=null,here=null,drag=null,pinch=null,moved=false,last=0,origin=null;
  const pointers=new Map(),calm=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const buttons=new Map(places.map(p=>{
    const el=document.createElement('button');el.type='button';el.className='placeLabel';el.dataset.place=p.id;el.innerHTML='<strong></strong><small></small>';el.querySelector('strong').textContent=placeTitle(p);
    el.onclick=()=>{if(!moved)travel(p);};el.onfocus=()=>{if(el.matches(':focus-visible'))reveal(p);};labels.append(el);return [p.id,el];
  }));
  const spot=p=>p[layout],scale=()=>fit()*view.z;
  function fit(){const [a,b,c,d]=extent[layout],W=canvas.clientWidth,H=canvas.clientHeight,top=H>560?64:44,bottom=16;return Math.min((W-8)/(c-a),(H-top-bottom)/(d-b));}
  const screen=(x,y)=>{const s=scale(),[a,b,c,d]=extent[layout],H=canvas.clientHeight,top=H>560?64:44;return [canvas.clientWidth/2+(x-(a+c)/2-view.x)*s,(H+top-16)/2+(y-(b+d)/2-view.y)*s];};
  function bound(){const [a,b,c,d]=extent[layout],s=scale(),x=Math.max(0,(c-a)/2+60-canvas.clientWidth/2/s),y=Math.max(0,(d-b)/2+60-canvas.clientHeight/2/s);view.x=clamp(view.x,-x,x);view.y=clamp(view.y,-y,y);}
  function reveal(p){const [x,y]=spot(p),[a,b,c,d]=extent[layout];goal={x:x-(a+c)/2,y:y-(b+d)/2,z:view.z};}
  function resize(){const d=Math.min(2,devicePixelRatio||1);canvas.width=Math.max(2,Math.round(canvas.clientWidth*d));canvas.height=Math.max(2,Math.round(canvas.clientHeight*d));layout=canvas.clientWidth/canvas.clientHeight<.95?'tall':'wide';}
  function status(){
    here=api.current();
    for(const p of places){
      const el=buttons.get(p.id),log=api.journal(p.id),now=p.id===here;el.classList.toggle('here',now);el.setAttribute('aria-current',now?'location':'false');
      const run=log?.run,f=run&&run.frames[Math.min(Math.floor(log.time),run.frames.length-1)],k=run&&packFor(run.spec);
      const planet=planets[p.environment.planet],[name,area]=planet.sites[p.environment.location];
      el.querySelector('small').textContent=(now?'You are here':f?'Visited':p.environment.planet==='earth'?name+', '+area:planet.name+' · '+(name===placeTitle(p)?area:name))+(f?' · '+k.unit+' '+f.t+' · '+Math.round(f.state.health)+'% '+k.health.toLowerCase():'');
    }
  }
  // A picture bends toward the edge of its sphere, as if seen through thick glass.
  const LENS=420;
  function bend(image,sx,sy,size){
    const flat=document.createElement('canvas'),out=document.createElement('canvas');flat.width=flat.height=out.width=out.height=LENS;const x=flat.getContext('2d',{willReadFrequently:true}),y=out.getContext('2d');
    x.imageSmoothingQuality='high';x.drawImage(image,sx,sy,size,size,0,0,LENS,LENS);const from=x.getImageData(0,0,LENS,LENS),to=y.createImageData(LENS,LENS),B=to.data,C=from.data,h=LENS/2;
    for(let j=0;j<LENS;j++)for(let i=0;i<LENS;i++){
      const u=(i+.5-h)/h,v=(j+.5-h)/h,r=Math.hypot(u,v),q=(j*LENS+i)*4;if(r>1)continue;
      const k=.8+.2*r**3.2,X=clamp(Math.round(h+u*k*h),0,LENS-1),Y=clamp(Math.round(h+v*k*h),0,LENS-1),p=(Y*LENS+X)*4,edge=r**5,light=clamp(-(u*.5+v*.62)*1.3,0,1),shade=1-.62*edge*(1-light*.75);
      for(let c=0;c<3;c++)B[q+c]=C[p+c]*shade+[150,196,214][c]*edge*light*.75;B[q+3]=255*clamp((1-r)*h,0,1);
    }
    y.putImageData(to,0,0);return out;
  }
  function gather(){
    for(const p of places){if(models.has(p.id))continue;const image=still(p.id);if(!image)continue;const size=image.naturalHeight*.84;models.set(p.id,{canvas:bend(image,(image.naturalWidth-size)*(p.look??.5),image.naturalHeight*.08,size),ready:performance.now()});return;}
  }
  // The place that is left behind keeps its light, its season and its weather.
  function remember(id){const view=id&&api.view?.();if(!view||!view.width)return;const size=Math.min(view.width,view.height*.8);models.set(id,{canvas:bend(view,(view.width-size)/2,(view.height-size)*.42,size),ready:performance.now()});}
  function polish(){
    // Globes sharpen a few rows at a time.
    const end=performance.now()+7;
    do{
      if(!job){const name=Object.keys(bodies).find(n=>!globes.has(n));if(!name)return;const r=bodies[name][layout][2];job={name,work:globe(ctx,name,Math.min(360,Math.round(r*Math.min(1.5,Math.max(.7,fit()*(canvas.width/canvas.clientWidth||1)*1.15)))))};}
      const r=job.work.next();if(r.done){globes.set(job.name,{...r.value,since:performance.now()});job=null;}
    }while(performance.now()<end);
  }
  function backdrop(W,H,t){
    const g=ctx.createRadialGradient(W*.2,H*.12,0,W*.4,H*.4,Math.hypot(W,H)*.75);g.addColorStop(0,'#1d3a63');g.addColorStop(.35,'#0f2142');g.addColorStop(1,'#050a18');ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
    const cloud=(x,y,r,c)=>{const q=ctx.createRadialGradient(x,y,0,x,y,r);q.addColorStop(0,c);q.addColorStop(1,'transparent');ctx.fillStyle=q;ctx.fillRect(x-r,y-r,2*r,2*r);};
    cloud(W*.86,H*.16,W*.36,'#5a2f8a3d');cloud(W*.7,H*.86,W*.3,'#8a3a2a2e');cloud(W*.1,H*.86,W*.34,'#1f6f8a2b');
    for(let i=0;i<260;i++){const d=.25+noise(i*3.7,1)*.75,x=((noise(i*7.3,3)*1.35-.17)*W-view.x*scale()*d*.22+4*W)%(W*1.1)-W*.05,y=((noise(5,i*5.1)*1.35-.17)*H-view.y*scale()*d*.22+4*H)%(H*1.1)-H*.05,r=.45+d*d*1.15;ctx.globalAlpha=(.25+.6*d)*(calm?1:.75+.25*Math.sin(t*(.6+d)+i));ctx.fillStyle=i%9===0?'#ffd9a8':i%7===0?'#a8d0ff':'#ffffff';ctx.beginPath();ctx.arc(x,y,r,0,TAU);ctx.fill();}
    ctx.globalAlpha=1;
  }
  // A dotted line shows the way from one place to another.
  function trail(from,to,k,t){
    const [x0,y0]=screen(...from),[x1,y1]=screen(...to),mx=(x0+x1)/2-(y1-y0)*.18,my=(y0+y1)/2-Math.abs(x1-x0)*.2-20,at=u=>[(1-u)*(1-u)*x0+2*u*(1-u)*mx+u*u*x1,(1-u)*(1-u)*y0+2*u*(1-u)*my+u*u*y1];
    ctx.fillStyle='#c4f978';for(let i=0;i<=34;i++){const u=i/34;if(u>k)break;const [x,y]=at(u);ctx.globalAlpha=.25+.75*(u/Math.max(.01,k));ctx.beginPath();ctx.arc(x,y,1.7,0,TAU);ctx.fill();}
    ctx.globalAlpha=1;const [x,y]=at(k),[u,v]=at(Math.min(1,k+.02)),a=Math.atan2(v-y,u-x);ctx.save();ctx.translate(x,y);ctx.rotate(a);const g=ctx.createRadialGradient(0,0,0,0,0,18);g.addColorStop(0,'#eaffc0c0');g.addColorStop(1,'transparent');ctx.fillStyle=g;ctx.fillRect(-18,-18,36,36);ctx.fillStyle='#f6ffe6';ctx.beginPath();ctx.moveTo(9,0);ctx.lineTo(-6,-5);ctx.lineTo(-3,0);ctx.lineTo(-6,5);ctx.fill();ctx.restore();
  }
  function paint(now){
    const d=canvas.width/canvas.clientWidth,W=canvas.clientWidth,H=canvas.clientHeight,t=now/1000,s=scale();ctx.setTransform(d,0,0,d,0,0);backdrop(W,H,t);
    for(const [name,b] of Object.entries(bodies)){
      const [x,y,r]=b[layout],[X,Y]=screen(x,y),R=r*s,g=globes.get(name);if(X+R*1.3<0||X-R*1.3>W||Y+R*1.3<0||Y-R*1.3>H)continue;
      if(name==='oria')ring(X,Y,R,Math.PI,TAU);
      if(name==='future'){ctx.save();ctx.translate(X,Y);for(let i=0;i<3;i++){ctx.rotate(t*.05*(i%2?-1:1)+i);ctx.beginPath();ctx.ellipse(0,0,R*(1.22+i*.07),R*(1.2+i*.05),0,i,i+4.4);ctx.lineWidth=1.2;ctx.strokeStyle=['#ff9a5a66','#ffd0a03d','#b06cff55'][i];ctx.stroke();}ctx.restore();}
      if(g){const k=calm?1:clamp((now-g.since)/500,0,1),q=R*g.reach;ctx.globalAlpha=k;ctx.imageSmoothingQuality='high';ctx.drawImage(g.canvas,X-q,Y-q,q*2,q*2);ctx.globalAlpha=1;}
      else{const c=airs[name].map(v=>Math.round(v*120)).join(',');ctx.fillStyle='rgba('+c+',.28)';ctx.beginPath();ctx.arc(X,Y,R,0,TAU);ctx.fill();}
      if(name==='oria')ring(X,Y,R,0,Math.PI);
    }
    for(const p of places){
      const [x,y]=spot(p),bob=calm?0:Math.sin(t*.8+x)*3,[X,Y]=screen(x,y+bob),m=models.get(p.id),r=86*p.size*s;
      if(p.at){
        // A thread of light ties the model to its place on the globe.
        const [px,py]=project(p.body,p.at),[bx,by,br]=bodies[p.body][layout],[A,B]=screen(bx+px*br,by+py*br),low=Y+(B>Y?r*.94:-r*.94),g=ctx.createLinearGradient(A,B,X,low);g.addColorStop(0,'#eaffc8d0');g.addColorStop(1,'#c4f97810');ctx.strokeStyle=g;ctx.lineWidth=1.3;ctx.beginPath();ctx.moveTo(A,B);ctx.quadraticCurveTo((A+X)/2+(B>Y?0:12*s),(B+low)/2-14*s,X,low);ctx.stroke();
        const pulse=calm?.5:(t*.6+x*.01+40)%1;ctx.strokeStyle='rgba(196,249,120,'+(1-pulse)*.8+')';ctx.beginPath();ctx.ellipse(A,B,3+pulse*9,(3+pulse*9)*.62,0,0,TAU);ctx.stroke();ctx.fillStyle='#eaffc8';ctx.beginPath();ctx.arc(A,B,2.4,0,TAU);ctx.fill();
      }
      const now=p.id===here,halo=ctx.createRadialGradient(X,Y,r*.9,X,Y,r*1.42);halo.addColorStop(0,now?'#c4f97866':'#7fd6ff3d');halo.addColorStop(1,'transparent');ctx.fillStyle=halo;ctx.fillRect(X-r*1.5,Y-r*1.5,r*3,r*3);
      ctx.fillStyle='#0b1a2ee8';ctx.beginPath();ctx.arc(X,Y,r,0,TAU);ctx.fill();
      if(m){const k=calm?1:ease(clamp((performance.now()-m.ready)/500,0,1)),q=r*(.92+.08*k);ctx.globalAlpha=k;ctx.imageSmoothingQuality='high';ctx.drawImage(m.canvas,X-q,Y-q,q*2,q*2);ctx.globalAlpha=1;}
      // Glass: a bright window at the upper left, light that pools below and a thin rim.
      const shine=ctx.createRadialGradient(X-r*.42,Y-r*.5,0,X-r*.42,Y-r*.5,r*.62);shine.addColorStop(0,'#ffffff7a');shine.addColorStop(.35,'#ffffff24');shine.addColorStop(1,'#ffffff00');ctx.save();ctx.beginPath();ctx.arc(X,Y,r,0,TAU);ctx.clip();ctx.fillStyle=shine;ctx.fillRect(X-r,Y-r,2*r,2*r);
      const pool=ctx.createRadialGradient(X+r*.3,Y+r*.78,0,X+r*.3,Y+r*.78,r*.6);pool.addColorStop(0,'#cfeaff3a');pool.addColorStop(1,'transparent');ctx.fillStyle=pool;ctx.fillRect(X-r,Y-r,2*r,2*r);ctx.restore();
      ctx.lineWidth=now?2.4:1.4;ctx.strokeStyle=now?'#d6ff96':'#d9f1ffb0';ctx.beginPath();ctx.arc(X,Y,r,0,TAU);ctx.stroke();ctx.lineWidth=2.6;ctx.strokeStyle='#ffffffb8';ctx.beginPath();ctx.arc(X,Y,r*.93,Math.PI*1.12,Math.PI*1.38);ctx.stroke();
      const ground=Y+r+7,el=buttons.get(p.id),hidden=X<-40||X>W+40||Y<20||Y>H+20,key=el.className+el.textContent+W;if(el.key!==key){el.key=key;el.half=el.offsetWidth/2;}
      // Labels of places in view stay inside the screen.
      const inside=X>0&&X<W&&W>el.half*2+12?clamp(X,el.half+6,W-el.half-6):X;el.style.transform='translate('+inside.toFixed(1)+'px,'+ground.toFixed(1)+'px) translateX(-50%)';el.style.visibility=hidden?'hidden':'';
    }
    if(flight)trail(origin||spot(flight.place),spot(flight.place),ease(clamp((now-flight.start)/flight.cruise,0,1)),t);
  }
  function ring(X,Y,R,from,to){ctx.save();ctx.translate(X,Y);ctx.rotate(-.32);for(const [k,w,c] of [[1.52,.1,'#cdbcff66'],[1.7,.035,'#ffe2f255'],[1.82,.07,'#8fb4ff4d']]){ctx.beginPath();ctx.ellipse(0,0,R*k,R*k*.24,0,from,to);ctx.lineWidth=R*w;ctx.strokeStyle=c;ctx.stroke();}ctx.restore();}
  function frame(now){
    if(!open)return;
    const dt=Math.min(.06,(now-last)/1000||0);last=now;gather();polish();
    if(flight){
      const u=clamp((now-flight.start-flight.cruise*.55)/flight.dive,0,1),k=ease(u),[x,y]=spot(flight.place),[a,b,c,d]=extent[layout];
      view.x=flight.from.x+(x-(a+c)/2-flight.from.x)*k;view.y=flight.from.y+(y-20-(b+d)/2-flight.from.y)*k;view.z=flight.from.z*Math.pow(flight.zoom/flight.from.z,k*k);
      root.style.opacity=String(1-ease(clamp((u-.68)/.32,0,1)));
      if(u>.66&&!flight.landed){flight.landed=true;api.travel(flight.place);}
      if(u>=1){hide();return;}
    }else if(goal){const k=calm?1:1-Math.exp(-dt*7);view.x+=(goal.x-view.x)*k;view.y+=(goal.y-view.y)*k;view.z+=(goal.z-view.z)*k;bound();if(Math.hypot(goal.x-view.x,goal.y-view.y)<.5&&Math.abs(goal.z-view.z)<.004)goal=null;}
    paint(now);requestAnimationFrame(frame);
  }
  function travel(p){
    if(flight)return;if(p.id===here){close();return;}
    const home=places.find(q=>q.id===here);origin=home?spot(home):null;goal=null;root.classList.add('leaving');
    flight={place:p,start:performance.now(),cruise:calm?1:850,dive:calm?1:900,from:{...view},zoom:4.6};
    root.querySelector('[role=status]').textContent='Traveling to '+placeTitle(p);
  }
  function hide(){
    open=false;flight=null;root.hidden=true;root.style.opacity='';root.classList.remove('leaving');api.closed();}
  function close(){if(!open||flight)return;hide();}
  function show(){
    if(open)return;open=true;root.hidden=false;root.style.opacity='';resize();status();remember(here);last=performance.now();
    const p=places.find(q=>q.id===here),[a,b,c,d]=extent[layout];goal={x:0,y:0,z:1};view=p?{x:(spot(p)[0]-(a+c)/2)*.8,y:(spot(p)[1]-(b+d)/2)*.8,z:calm?1:2.2}:{x:0,y:0,z:1.3};
    root.querySelector('[role=status]').textContent='';requestAnimationFrame(frame);(buttons.get(here)||root.querySelector('.closeMap')).focus({preventScroll:true});
  }
  function zoom(k,cx=canvas.clientWidth/2,cy=canvas.clientHeight/2){
    if(flight)return;goal=null;const s=scale(),z=clamp(view.z*k,1,4.2),q=fit()*z,H=canvas.clientHeight,top=H>560?64:44,px=cx-canvas.clientWidth/2,py=cy-(H+top-16)/2;view.x+=px/s-px/q;view.y+=py/s-py/q;view.z=z;bound();
  }
  root.onpointerdown=e=>{if(e.target.closest('.mapTools'))return;pointers.set(e.pointerId,[e.clientX,e.clientY]);moved=false;goal=null;drag={x:e.clientX,y:e.clientY,view:{...view}};if(pointers.size===2){const [p,q]=[...pointers.values()];pinch={d:Math.hypot(p[0]-q[0],p[1]-q[1])};moved=true;}};
  root.onpointermove=e=>{
    if(!pointers.has(e.pointerId)||flight)return;pointers.set(e.pointerId,[e.clientX,e.clientY]);
    if(pinch&&pointers.size===2){const [p,q]=[...pointers.values()],d=Math.hypot(p[0]-q[0],p[1]-q[1]);zoom(d/pinch.d,(p[0]+q[0])/2,(p[1]+q[1])/2);pinch.d=d;return;}
    if(!drag)return;const x=e.clientX-drag.x,y=e.clientY-drag.y;if(!moved&&Math.hypot(x,y)<6)return;moved=true;view.x=drag.view.x-x/scale();view.y=drag.view.y-y/scale();bound();
  };
  const lift=e=>{
    const tap=!moved&&pointers.has(e.pointerId)&&pointers.size===1&&e.type==='pointerup'&&!e.target.closest('button');pointers.delete(e.pointerId);if(pointers.size<2)pinch=null;if(!pointers.size)drag=null;
    if(tap){const s=scale();let best=null,near=1e9;for(const p of places){const [X,Y]=screen(...spot(p)),d=Math.hypot((e.clientX-X)/1.2,e.clientY-Y)/s;if(d<84*p.size&&d<near){near=d;best=p;}}if(best)travel(best);}
  };
  root.onpointerup=root.onpointercancel=lift;
  root.onwheel=e=>{e.preventDefault();zoom(Math.exp(-e.deltaY*.0012),e.clientX,e.clientY);};
  root.querySelector('.closeMap').onclick=close;root.querySelector('.closer').onclick=()=>zoom(1.35);root.querySelector('.farther').onclick=()=>zoom(1/1.35);
  root.onkeydown=e=>{if(e.key==='Escape'){e.preventDefault();close();}else if(e.key==='+'||e.key==='=')zoom(1.35);else if(e.key==='-')zoom(1/1.35);};
  addEventListener('resize',()=>{if(open){const old=layout;resize();if(old!==layout){goal={x:0,y:0,z:1};globes.clear();job=null;}bound();}});
  return {show,close,isOpen:()=>open,travel,places};
}
