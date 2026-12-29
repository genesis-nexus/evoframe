import { passerby } from './people.js';
// The scene is drawn in world units. Ground coordinates use a 2:1 axonometric projection.
import { randomFrom, clamp } from '../src/scenario.js';
export const TAU=Math.PI*2;
export const iso=(x,y,a,b,z=0)=>[x+a-b,y+(a+b)*.49-z];
export function tint(color,n){
  const v=parseInt(color.slice(1),16);
  return 'rgb('+[16,8,0].map(i=>clamp((v>>i&255)+n,0,255)).join(',')+')';
}
export function brushes(ctx,view={}) {
  const pal=view.pal||{},lights=view.lights||[];
  function lamp(x,y,r,kind){lights.push([x,y,r,kind]);}
  function path(pts,closed){
    ctx.beginPath();ctx.moveTo(...pts[0]);
    for(let i=1;i<pts.length;i++)ctx.lineTo(...pts[i]);
    if(closed)ctx.closePath();
  }
  function poly(pts,color){path(pts,true);ctx.fillStyle=color;ctx.fill();}
  function line(pts,color,w=1){
    path(pts,false);ctx.lineWidth=w;ctx.strokeStyle=color;ctx.stroke();
  }
  function oval(x,y,w,h,color,angle=0){
    ctx.fillStyle=color;ctx.beginPath();ctx.ellipse(x,y,Math.abs(w),Math.abs(h),angle,0,TAU);ctx.fill();
  }
  function rect(x,y,w,h,color){ctx.fillStyle=color;ctx.fillRect(x,y,w,h);}
  function grad(x,y,u,v,...colors){
    const g=ctx.createLinearGradient(x,y,u,v);
    colors.forEach((c,i)=>g.addColorStop(i/(colors.length-1),c));return g;
  }
  function glow(x,y,w,h,col){
    ctx.save();ctx.translate(x,y);ctx.scale(w,h);
    const g=ctx.createRadialGradient(0,0,0,0,0,1);g.addColorStop(0,col);g.addColorStop(1,'transparent');
    rect(-1,-1,2,2,g);ctx.restore();
  }
  function at(x,y,s,draw,angle=0){
    ctx.save();ctx.translate(x,y);ctx.rotate(angle);ctx.scale(s,s);draw();ctx.restore();
  }
  const shade=(x,y,w,h)=>oval(x+w*.18,y+1,w,h,'#18372f35');
  function box(x,y,w,d,h,top,left,right){
    const pts=(a,b,z)=>iso(x,y,a,b,z);
    const f=pts(w,d,0),l=pts(-w,d,0),r=pts(w,-d,0);
    const A=pts(-w,-d,h),B=pts(w,-d,h),C=pts(w,d,h),D=pts(-w,d,h);
    poly([l,f,C,D],left||tint(top,-24));poly([f,r,B,C],right||tint(top,-48));
    poly([A,B,C,D],top); return [A,B,C,D];
  }
  function stone(x,y,s,palette=['#b3bfc0','#7d969d','#506e80','#3b5762']){
    at(x,y,s,()=>{
      const [a,b,c,d]=palette;
      poly([[-11,-2],[-5,-10],[2,-11],[8,-6],[11,0],[2,4],[-7,3]],c);
      poly([[-11,-2],[-5,-10],[1,-5],[-1,4],[-7,3]],b);
      poly([[-5,-10],[2,-11],[8,-6],[1,-5]],a);
      poly([[8,-6],[11,0],[2,4],[1,-5]],d);
    });
  }
  function palm(x,y,s){
    at(x,y,s,()=>{
      shade(0,-2,13,4);
      line([[0,0],[-4,-18],[1,-36]],'#794531',4.2);
      line([[-2,0],[-6,-18],[-1,-36]],'#dc9155',1.6);
      for(let i=0;i<7;i++){
        const a=i*TAU/7,dx=Math.cos(a)*26,dy=Math.sin(a)*13;
        const breeze=Math.cos(x+i+view.t*1.7)*2.5;
        poly([[0,-35],[dx*.68,-49+dy*.7],[dx+breeze,-34+dy],[dx*.45,-39+dy*.5]],i%2?'#1e8056':'#3aa653');
        poly([[0,-35],[dx*.68,-49+dy*.7],[dx+breeze,-34+dy]],i%2?'#60bd63':'#abda49');
      }
      oval(0,-32,3.8,3.8,'#965832');
    });
  }
  function pine(x,y,s,kind=0,snow=false){
    if(pal.tropical&&kind!==1)return palm(x,y,s*1.07);
    if((pal.autumn||pal.region==='blossom'&&pal.spring)&&kind!==1)return tree(x,y,s*1.26,kind);
    if(pal.sand&&kind!==3)return stone(x,y,s*1.37,['#ffd176','#d78643','#b26c40','#834342']);
    snow=snow||pal.snow;
    const [a,b,c]=[['#a1d665','#54a651','#246852'],['#6ebe70','#309863','#195754'],['#b7dc55','#76b040','#3a7939'],['#67bb84','#289575','#116058']][kind%4];
    at(x,y,s,()=>{
      poly([[-9,-3],[5,3],[31,-6],[18,-10]],'#1e4a422e');
      shade(0,-2,10,4);rect(-2,-17,4,17,'#815942');
      for(let i=0;i<3;i++){
        let w=14-i*2.5,h=-9-i*10;
        poly([[-w,h],[0,h-24],[w,h],[3,h+5]],c);
        poly([[-w,h],[0,h-24],[2,h+5]],b);
        poly([[-w,h],[0,h-24],[-6,h+2]],a);
        poly([[2,h+5],[0,h-24],[8,h+2]],'#042e370e');
        if(snow){
          poly([[-w*.74,h-6],[0,h-24],[w*.75,h-6],[3,h-8],[0,h-5],[-5,h-9]],'#c6e7ed');
          poly([[-w*.74,h-6],[0,h-24],[0,h-5],[-5,h-9]],'#f6fffa');
        }
      }
    });
  }
  function tree(x,y,s,kind=0){
    const [a,b,c,d]=pal.snow?['#ffffff','#d0e8f4','#6eabc0','#538899']:
      pal.autumn?(kind%2?['#ffe46d','#f89a2d','#ef5924','#bc4228']:['#ffb757','#ed6a35','#d94521','#a52824']):
      pal.spring&&pal.region==='blossom'?['#fff4f9','#ffcfdd','#f484ab','#bf6986']:
      [['#def473','#9acd48','#64a834','#367637'],['#ffc84b','#f99a36','#db6543','#a64129'],['#abed6b','#70c74b','#3b9951','#21695a'],['#ffd775','#eda334','#da8030','#ae5125']][kind%4];
    at(x,y,s,()=>{
      shade(0,0,15,5);poly([[-7,-1],[7,3],[29,-5],[13,-11]],'#224c4324');
      rect(-2.7,-23,5,23,'#664a3a');
      line([[0,-7],[-7,-14]],'#795032',2);
      poly([[-16,-21],[-12,-33],[0,-40],[14,-30],[17,-17],[7,-10],[-8,-10]],c);
      poly([[-16,-21],[-12,-33],[0,-40],[4,-23],[-8,-10]],b);
      poly([[-12,-33],[0,-40],[12,-32],[4,-23]],a);
      poly([[12,-32],[17,-17],[4,-23]],b);
      poly([[17,-17],[7,-10],[-8,-10],[4,-23]],d);
      poly([[-16,-21],[-12,-33],[4,-23]],'#ffffff22');
    });
  }
  function person(x,y,s,t,coat='#ff8a4c',hat=false,dir=1,id=10,more){
    passerby(this,x,y,s,t,coat,hat,dir,id,more);
  }
  function flag(x,y,s,t,color='#ff5b33'){
    at(x,y,s,()=>{
      line([[0,0],[0,-26]],'#704738',1.5);oval(0,-26,1.8,1.8,'#ffdb6c');
      const v=Math.sin(t*4+x)*2;
      poly([[0,-25],[8,-24+v],[19,-24-v],[15,-20-v],[18,-17-v],[8,-16+v],[0,-18]],color);
      poly([[8,-24+v],[19,-24-v],[15,-20-v],[18,-17-v],[8,-16+v]],'#b6282545');
    });
  }
  function specks(x,y,w,h,n,seed,pal){
    const rng=randomFrom(seed);
    for(let i=0;i<n;i++){
      let dx=(rng()-.5)*w,dy=(rng()-.5)*h,size=.35+1.6*rng();
      oval(x+dx,y+dy,size,size*.6,pal[i%pal.length]);
    }
  }
  return {live:view.live?{count:0,cap:140,hold:.07,...view.live}:null,lamp,pal,ctx,path,poly,line,rect,oval,grad,glow,at,shade,box,stone,pine,tree,person,flag,specks};
}
