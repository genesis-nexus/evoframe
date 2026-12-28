import { clamp } from '../src/scenario.js';

// Figures are drawn in a local rig, left facing, with their origin on the floor.
// The front arm, jacket, far arm, and rolling seat have separate draw orders.
const cast=[
  ['#bc7552','#211c29','#5399b6','#176181'],
  ['#df976b','#231c21','#c97144','#873c2d'],
  ['#a36043','#241c28','#ffbd65','#cb6e3f'],
  ['#e6ae87','#5d3936','#6987ce','#36467b'],
  ['#8c513c','#201c29','#dce6f5','#889ab9'],
  ['#d88d5f','#3a2523','#53b797','#2c6e74'],
  ['#ca8464','#281b25','#9e8bd9','#5b4f98'],
  ['#b66c4f','#252230','#d0e6e8','#66829a'],
  ['#e4af8b','#a24e2c','#37789b','#24395c'],
  ['#9c5942','#1d1821','#cb6672','#762e55'],
  ['#dda272','#3d2626','#6eab89','#3c756c'],
  ['#b97a59','#342126','#765d95','#392f5b'],
  ['#c37c54','#1d2127','#44b3b6','#306479']
];
function limb(b,a,d,r1,r2,paint){
  const x=d[0]-a[0],y=d[1]-a[1],len=Math.hypot(x,y)||1;
  const n=y/len,m=-x/len;
  b.poly([[a[0]+n*r1,a[1]+m*r1],[d[0]+n*r2,d[1]+m*r2],[d[0]-n*r2,d[1]-m*r2],[a[0]-n*r1,a[1]-m*r1]],paint);
  b.oval(...a,r1,r1,paint);b.oval(...d,r2,r2,paint);
}
function head(b,x,y,id,t,tilt,hat,face){
  const {ctx,poly,oval,grad,line}=b;
  const [skin,hair]=cast[id];
  const bob=id===1||id===6||id===9;
  const bun=id===2||id===5;
  const curl=id===4||id===7;
  b.at(x,y,1,()=>{
    if(bob){
      oval(3.9,3,7.3,11.8,hair,-.21);
      poly([[-1,0],[9,-1],[13,13],[5,11],[2,14]],hair);
    }
    if(bun){oval(7.7,-6.5,5.4,5.3,hair);oval(6,-8.1,3.9,1.4,'#ffe0c333',-.3);}
    const color=grad(-8,-4,6,7,skin,skin,'#704038');
    oval(-.4,0,7.9,9.65,color);
    poly([[-7.9,-1],[-10,2.4],[-8.2,3.3],[-7.2,7.5],[-4.5,9.3],[1,8],[-1,-1]],color);
    line([[-8.4,1.2],[-9.1,2.4]],'#ffe8bdad',1);
    const glass=id===0||id===4||id===8||id===10;
    const wink=Math.sin(t*2+id*11.17)>.996;
    if(face){
      line([[-6.9,-1.6],[-4,-1.8]],hair,.94);
      oval(-5.77,.5,.88,wink?.2:1.02,'#301f2b');
      line([[-7.6,5.8],[-5.1,5.7]],'#783b36',.8);
      if(glass){
        oval(-6.2,.7,3,2.35,'#87ceee47');
        ctx.strokeStyle='#223347';ctx.lineWidth=1;ctx.stroke();
        line([[-3.2,.4],[1.4,1]],'#25324a',1.15);line([[-7.8,-.55],[-6,-1]],'#d8f9ff',.8);
      }
    }
    if(id===3||id===7||id===10){
      poly([[-7.7,5.9],[-4.3,6.4],[-1,4.9],[1,-2],[5,-1],[3,6],[-2.9,10],[-6.4,9.4]],hair);
    }
    oval(1,-3.9,8.6,7.1,hair,.13);
    oval(5.4,-.1,4.6,7.2,hair,.2);
    poly([[-8.5,-6],[-3,-9],[3,-7],[1.9,-1],[-5.8,-4.4],[-9,-3.3]],hair);
    if(!face)oval(2,-.7,7.7,8.8,hair,.17);
    if(curl)for(let j=0;j<8;j++)oval(-5+2*j,-6.8+Math.sin(j*2.35)*1.4+Math.max(0,j-5)*2.5,3.4,3.45,hair);
    if(bob)oval(6.6,1.3,4.1,9.6,hair,-.18);
    oval(-.58,-8.5,5.8,1.27,'#fff7dc24',-.091);
    oval(1.06,2.26,1.94,2.41,skin);
    if(id===1||id===5||id===9)oval(.76,4.45,.76,.95,'#f9c97f');
    if(id===0||id===6){
      line([[-4,-9],[1,-11],[5,-9],[4,2]],'#323649',2.65);
      line([[-4,-10],[2,-11.4],[5,-8]],'#8a9eaf',.84);
      oval(3,1.2,3.6,4.6,'#101e2d');oval(3.8,1.2,2.6,3.4,'#526275');
      line([[2,1],[3.7,.3]],'#a5edff',1);
    }
    if(hat){
      oval(0,-5,11,3,'#f1a641');oval(1,-7,8,5.5,'#ffc85d');
      line([[-8,-6],[8,-6]],'#a86c37',1);
    }
  },tilt);
}
function shoes(b,x,y,id){
  const c=id%3?'#1b2339':'#cddae5';
  b.poly([[x-8,y-1],[x-4,y-4],[x+2,y-4],[x+3.7,y-.8],[x+2.5,y+2],[x-5,y+1.5],[x-8,y]],c);
  b.line([[x-7,y],[x-2,y+1],[x+3,y+.8]],'#b2c6d1',1.2);
}
export function chair(b,x,y,dir,occupied=false){
  b.at(x,y,1,()=>{
    const {ctx,oval,poly,line,grad}=b;
    ctx.scale(dir,1);
    oval(1,1,21,8,'#0413243d');
    for(let i=0;i<5;i++){
      const a=i*1.257+.3,X=Math.cos(a)*15,Y=Math.sin(a)*6;
      line([[0,-5],[X,Y-1]],'#27364d',2.6);
      line([[0,-6],[X,Y-2]],'#7b94a9',1);
      oval(X,Y,2.5,2.31,'#10182d');
    }
    line([[0,-5],[0,-22]],'#253548',5);line([[-1.2,-7],[-1.2,-19]],'#91a9bc',1.5);
    oval(0,-20,15,7,'#122437');oval(0,-23,15,6,grad(-11,-25,7,-18,'#5a6e82','#37475c'));
    if(!occupied)backrest(b);
  });
}
function backrest(b){
  const {poly,line,grad}=b;
  poly([[7,-22],[4,-43],[8,-49],[17,-53],[23,-50],[20,-29],[15,-23]],'#1b2b3e');
  poly([[10,-23],[8,-43],[10,-48],[19,-51],[22,-49],[20,-30],[18,-27]],grad(8,-46,19,-28,'#546c80','#203146'));
  for(let j=0;j<7;j++)line([[10,-43+j*2],[20,-47+j*2]],'#9cbdcf3d',.85);
  line([[7,-45],[9,-49],[18,-52],[21,-51]],'#a3b7c6',1.15);
  line([[15,-23],[17,-36]],'#122438',3);
  line([[10,-23],[-1,-23],[-1,-30]],'#15273a',2.2);
  line([[-6,-30],[3,-30]],'#1e2c3c',3.1);
}
export function coworker(b,x,y,id,t,options={}){
  const {seated=false,facing=1,action='type',mood=73,size=1,hat=false,coat,phase=0}=options;
  id=(id%cast.length+cast.length)%cast.length;
  const [skin,hair,shirt,shadow]=cast[id];
  const fabric=coat||shirt,fold=coat?'#244459':shadow;
  const {ctx,grad,poly,oval,line}=b;
  const tired=clamp((67-mood)/57,0,1);
  const carry=action==='carry',cheer=action==='cheer',debate=action==='debate';
  const walk=action==='walk'||carry,talk=action==='talk'||action==='present'||debate;
  const u=t+id*3.173;
  const breath=Math.cos(u*2.46),nod=Math.sin(u*2.8+.8);
  const sway=walk?Math.abs(Math.sin(phase)):0;
  b.at(x,y,size,()=>{
    ctx.scale(facing,1);
    const hip=seated?-24:-40+1.7*sway-(cheer?Math.max(0,Math.sin(u*5))*4:0);
    if(!seated)oval(0,1,15.4,5.4,'#00132348');
    for(const k of [-1,1]){
      const a=walk?Math.sin(phase+(k>0?0:Math.PI)):0;
      const lift=walk?Math.max(0,Math.cos(phase)*k):0;
      const foot=[(seated?-17:0)-a*15+k*5.1,(seated?-5:-1.8)+k*3-lift*7.5-a*6];
      const knee=[(seated?-17:-2.1)+k*5.8-a*6-lift*4,(seated?-23:-19)+k*3-lift*5-a*2.3];
      const pants=k===-1?'#1a2436':id%4===1?'#394964':'#263548';
      limb(b,[k*4,hip],knee,5.6,4.5,pants);
      limb(b,knee,[foot[0],foot[1]-2.2],4.3,2.9,pants);
      line([[knee[0]-2,knee[1]],[foot[0]-2,foot[1]-3]],'#daebff33',1.4);
      shoes(b,...foot,id);
    }
    const pause=Math.max(0,Math.sin(u*.94)-.55)*2;
    const lean=seated?2.8+tired*6.3+(talk?-1.4:1.2*pause):1+breath*.6;
    const xx=-lean,S=hip-24+breath*.52+(seated?tired*3.65:0);
    const fabricG=grad(xx-11,S,xx+9,hip,fabric,fabric,fold);
    function arm(front){
      const k=front?1:-1;
      const armX=xx+(front?.8:-5),armY=S+2+3.7*k;
      const sh=[armX,armY],wob=Math.cos(u*9+1.2*k);
      let el=[armX-1,armY+13],hand=[armX-6,armY+24];
      if(cheer){
        const wave=Math.sin(u*4.3+k);
        el=[armX+12*k+wave*3,armY-7];hand=[el[0]+k*4+wave*5,el[1]-14+3*wave];
      }else if(carry){
        el=[armX-3,armY+11];hand=[armX-16,armY+9];
      }else if(debate&&front){
        const push=Math.max(0,Math.sin(u*4));
        el=[armX-7,armY+7];hand=[armX-19-push*4,armY+5-11*push];
      }else if(walk){
        el=[armX+6.3*k*Math.sin(phase),armY+13];
        hand=[armX-3+11*k*Math.sin(phase),armY+25-3*Math.abs(Math.sin(phase))];
      }else if(talk&&front){
        const lift=action==='present'?.58+.42*Math.cos(u*2.2):(.5+.5*Math.sin(u*2.3))**2;
        el=[armX-10,armY+8-11*lift];
        hand=[armX-23,armY+6-18*lift+2.6*nod];
      }else if(seated){
        el=[armX-3,armY+12];
        hand=[-21.4-k*4+1.3*Math.cos(u*3.3+k*.6),-43+3*k+.73*wob];
        if(tired>.7&&front){
          const q=clamp((Math.cos(u*1.15)+.24)*2,0,1);
          hand=[hand[0]*(1-q)+(xx-8)*q,hand[1]*(1-q)+(S-6)*q];
          el=[(1-q)*el[0]+(xx-8)*q,el[1]-2*q];
        }
      }
      const col=front?fabric:fold;
      limb(b,sh,el,4.35,3.3,col);
      limb(b,el,hand,3.07,2.1,skin);
      const cuff=el.map((v,i)=>v*.62+hand[i]*.38);
      limb(b,el,cuff,3.2,2.86,col);
      oval(...hand,3.38,2.41,skin,-.35);
      if(front)line([[armX-2,armY-1],[el[0]-1.6,el[1]-2]],'#fff7cc3c',1.4);
    }
    arm(false);
    poly([[-8,hip-2],[xx-9,S+8],[xx-8,S],[xx-4,S-3],[xx+5,S-2],[xx+10,S+2],[9,hip+1],[5,hip+3],[-4,hip+3]],fabricG);
    line([[xx+8,S+4],[7,hip-5],[6,hip]],fold,2.6);
    poly([[xx-5,S-8],[xx+2,S-7],[xx+3,S-1],[xx-3,S+3],[xx-6,S+1]],skin);
    poly([[xx-5,S+1],[xx+3,S-1],[xx+6,S+1],[xx-2,S+5]],'#fff6de95');
    line([[xx-6,S+4],[-6,hip-3]],'#1c324325',1.5);
    const bob=nod*(talk?1.3:.45);
    head(b,xx-2.8,S-10.1+bob,id,u,-.04-tired*.33+nod*.054,hat,true);
    if(carry){
      const y=hip-10;
      poly([[-26,y-13],[-6,y-13],[-5,y],[-26,y]],'#d89d5f');
      poly([[-26,y-13],[-32,y-16],[-32,y-4],[-26,y]],'#975d38');
      poly([[-26,y-13],[-32,y-16],[-13,y-16],[-6,y-13]],'#ffd398');
      line([[-21,y-16],[-15,y-13],[-15,y-7]],'#ffebb2',3);
      oval(-25,y-22,4.4,6,'#56a670',-.46);oval(-20,y-20,4.5,3.1,'#9fce67',-.75);
      poly([[-28,y-20],[-19,y-20],[-20,y-14],[-26,y-14]],'#ece6cc');
    }
    arm(true);
    if(seated)backrest(b);
  });
}
export function passerby(b,x,y,s,t,coat,hat,dir=1,index=10,action='walk'){
  coworker(b,x,y,index,t,{action,phase:t*6.4,coat,hat,size:s*.204,facing:dir});

}
