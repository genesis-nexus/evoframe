// Lines, flags, paper and light that the canvas player draws straight onto the picture. The
// recorder kept their places in the room, so here they hang in it.
import * as THREE from 'three/webgpu';
import { attribute,float,length,max,select,smoothstep,uv,vec4 } from 'three/tsl';
import { K,FLOOR,metres } from './surfaces.js';
import { unfilm } from './town.js';
import { insignia } from '../web/district.js';

const colors=new Map();
function rgba(c){
  if(colors.has(c))return colors.get(c);let v=[1,1,1,1];
  if(typeof c==='string'&&c[0]==='#'){const h=c.length<6?[...c.slice(1)].map(x=>x+x).join(''):c.slice(1);v=[0,2,4].map(i=>parseInt(h.slice(i,i+2),16)/255);v.push(h.length>6?parseInt(h.slice(6,8),16)/255:1);}
  else if(typeof c==='string'){const n=c.match(/[\d.]+/g)?.map(Number)||[];v=[n[0]/255,n[1]/255,n[2]/255,n[3]??1];}
  v=[unfilm(v[0]),unfilm(v[1]),unfilm(v[2]),v[3]];if(colors.size>4000)colors.clear();colors.set(c,v);return v;
}
// The canvas player blends in the space of the screen, where faint light over a dark room stays
// faint. Light adds up differently here, so faint paint is thinned to match.
const thin=(c,a,add)=>add?a**1.75:a<.6&&c[0]+c[1]+c[2]>.9?a**1.6:a;
// Added light keeps a little white, or it turns to its purest hue over a dark wall.
const soften=c=>{const l=(c[0]+c[1]+c[2])/3;return [c[0]*.6+l*.5,c[1]*.6+l*.5,c[2]*.6+l*.5,c[3]];};
class Sheet{
  constructor(scene,add,size=9000){
    this.size=size;this.add=add;const g=this.geometry=new THREE.BufferGeometry();this.P=new Float32Array(size*3);this.C=new Float32Array(size*4);this.U=new Float32Array(size*3);
    for(const [name,list,n] of [['position',this.P,3],['paint',this.C,4],['soft',this.U,3]]){const a=new THREE.BufferAttribute(list,n);a.setUsage(THREE.DynamicDrawUsage);g.setAttribute(name,a);}
    const m=new THREE.MeshBasicNodeMaterial({side:THREE.DoubleSide,transparent:true,depthWrite:false,fog:false,blending:add?THREE.AdditiveBlending:THREE.NormalBlending}),c=attribute('paint','vec4'),s=attribute('soft','vec3');
    const fade=select(s.z.greaterThan(.5),max(float(1).sub(length(s.xy)),0).pow(1.7),float(1));m.colorNode=vec4(c.rgb,1);m.opacityNode=c.a.mul(fade);
    this.mesh=new THREE.Mesh(g,m);this.mesh.frustumCulled=false;this.mesh.renderOrder=add?6:5;scene.add(this.mesh);this.n=0;
  }
  put(p,c,a,u=0,v=0,soft=0){const i=this.n++;if(i>=this.size)return;this.P[i*3]=p.x;this.P[i*3+1]=p.y;this.P[i*3+2]=p.z;this.C[i*4]=c[0];this.C[i*4+1]=c[1];this.C[i*4+2]=c[2];this.C[i*4+3]=thin(c,c[3]*a,this.add);this.U[i*3]=u;this.U[i*3+1]=v;this.U[i*3+2]=soft;}
  quad(p,q,r,s,c,a,soft=0){this.put(p,c,a,-1,-1,soft);this.put(q,c,a,1,-1,soft);this.put(r,c,a,1,1,soft);this.put(p,c,a,-1,-1,soft);this.put(r,c,a,1,1,soft);this.put(s,c,a,-1,1,soft);}
  finish(){const n=Math.min(this.n,this.size);this.geometry.setDrawRange(0,n);for(const name of ['position','paint','soft'])this.geometry.attributes[name].needsUpdate=true;this.mesh.visible=n>0;this.n=0;}
}
export class Decor{
  constructor(scene){this.scene=scene;this.flat=new Sheet(scene,false);this.light=new Sheet(scene,true,4000);this.labels=new Map();}
  draw({marks,labels},camera){
    const right=new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld,0),up=new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld,1),eye=camera.position,v=()=>new THREE.Vector3();
    // Everything sits a hair in front of the surface that it belongs to.
    const at=([a,b,z,x,y],near=.006)=>{const p=metres(a,b,z).addScaledVector(right,x/K).addScaledVector(up,y/K);return p.addScaledVector(v().subVectors(eye,p).normalize(),near);};
    for(const m of marks){
      const c=m.add?soften(rgba(m.color)):rgba(m.color),sheet=m.add?this.light:this.flat;
      if(m.kind==='poly'){const p=m.pts.map(q=>at(q));for(let i=2;i<p.length;i++){sheet.put(p[0],c,m.alpha);sheet.put(p[i-1],c,m.alpha);sheet.put(p[i],c,m.alpha);}}
      else if(m.kind==='line'||m.kind==='beam'){
        const p=m.pts.map(q=>at(q,.009)),w=m.w/K/2;
        const strip=(P,k,color,a,to)=>{let left=m.dash?m.dash[0]/K:1e9,on=true,i=0;for(let j=1;j<P.length;j++){let from=P[j-1];const d=v().subVectors(P[j],P[j-1]);let l=d.length();if(l<1e-5)continue;d.divideScalar(l);const s=v().crossVectors(d,v().subVectors(eye,from)).normalize().multiplyScalar(k);
          while(l>1e-6){const step=Math.min(l,left),next=from.clone().addScaledVector(d,step);if(on)to.quad(from.clone().sub(s),next.clone().sub(s),next.clone().add(s),from.clone().add(s),color,a);from=next;l-=step;left-=step;if(left<1e-6){on=!on;i++;left=m.dash?m.dash[i%m.dash.length]/K:1e9;}}}};
        if(m.kind==='beam'){strip(p,w*5,[c[0],c[1],c[2],1],.1*m.alpha,this.light);strip(p,w,[c[0]*.8+.25,c[1]*.8+.25,c[2]*.8+.25,1],m.alpha,this.light);}else strip(p,w,c,m.alpha,sheet);
      }else{
        const p=at(m.pts[0],.02),x=right.clone().multiplyScalar(m.w/K),y=up.clone().multiplyScalar(m.h/K),q=(i,j)=>p.clone().addScaledVector(x,i).addScaledVector(y,j);
        if(m.kind==='glow')this.light.quad(q(-1,-1),q(1,-1),q(1,1),q(-1,1),c,m.alpha,1);
        else for(let i=0;i<14;i++){const A=i/14*Math.PI*2,B=(i+1)/14*Math.PI*2;sheet.put(p,c,m.alpha);sheet.put(q(Math.cos(A),Math.sin(A)),c,m.alpha);sheet.put(q(Math.cos(B),Math.sin(B)),c,m.alpha);}
      }
    }
    this.flat.finish();this.light.finish();for(const l of this.labels.values())l.visible=false;
    for(const l of labels)this.label(l);
  }
  // Lettering and the sign of each team are drawn once and hung on the wall.
  label({text,insignia:lane,basis:[o,x,z,rising],color}){
    const key=[text??'sign'+lane,color].join('|');
    if(!this.labels.has(key)){
      const canvas=document.createElement('canvas'),sign=lane!==undefined,W=sign?256:512,H=sign?256:64;canvas.width=W;canvas.height=H;const g=canvas.getContext('2d');let wide,tall;
      if(sign){g.translate(W/2,H/2);const s=W/78;wide=78;tall=78;const pen={ctx:g,line(p,c,w){g.beginPath();p.forEach((q,i)=>g[i?'lineTo':'moveTo'](...q));g.lineWidth=w;g.strokeStyle=c;g.stroke();},glow(X,Y,w,h,c){const r=g.createRadialGradient(0,0,0,0,0,w);r.addColorStop(0,c);r.addColorStop(1,'transparent');g.fillStyle=r;g.fillRect(-w,-w,2*w,2*w);},at(X,Y,k,draw){g.save();g.scale(s*k,s*k);draw();g.restore();}};insignia(pen,0,0,1.15,lane,color);}
      else{g.font='700 42px system-ui,sans-serif';g.textBaseline='middle';g.fillStyle=color;g.fillText(text,4,H/2);wide=W*9.6/42;tall=H*9.6/42;}
      const t=new THREE.CanvasTexture(canvas);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;const m=new THREE.MeshBasicNodeMaterial({map:t,transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:sign?THREE.AdditiveBlending:THREE.NormalBlending}),mesh=new THREE.Mesh(new THREE.PlaneGeometry(wide/K,tall/K),m);
      // The letters start at the point; the sign has it in the middle.
      if(!sign)mesh.geometry.translate(wide/2/K-4*9.6/42/K,0,0);mesh.renderOrder=7;this.scene.add(mesh);this.labels.set(key,mesh);
    }
    const mesh=this.labels.get(key),O=metres(...o),X=metres(...x).sub(O).normalize(),Y=metres(...z).sub(O).normalize(),Z=new THREE.Vector3().crossVectors(X,Y);if(!rising){Y.negate();Z.negate();}
    mesh.visible=true;mesh.matrixAutoUpdate=false;mesh.matrix.makeBasis(X,Y,Z).setPosition(O.addScaledVector(Z,.012));mesh.matrixWorldNeedsUpdate=true;
  }
}
