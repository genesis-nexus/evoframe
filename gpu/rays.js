// Sun rays: light that the air itself scatters, seen where trees, houses and peaks cut it into
// beams. For each pixel of a small picture a walk goes from the eye to what the pixel shows, and
// asks the sun's own shadow map at every step whether the sun reaches there. Beams therefore
// stand where the shadows on the ground say they do, and cost the same however much is in view.
import * as THREE from 'three/webgpu';
import { Fn,If,Loop,clamp,dot,exp,float,floor,getViewPosition,int,max,min,mod,pow,rtt,screenCoordinate,sqrt,texture,uniform,uv,vec2,vec3,vec4 } from 'three/tsl';

const STEPS=18,SMALL=.25;
// `depth` says how far each pixel lies, `way` points to the sun, and the map reaches as far as
// `reach` metres round `middle`.
export function sunRays({depth,camera,sun,way,middle,reach}){
  // The map is made with the first picture, so an empty one keeps its place until then.
  const blank=new THREE.DepthTexture(1,1);blank.compareFunction=THREE.LessEqualCompare;const map=texture(blank),turn=uniform(new THREE.Matrix4()),sunny=uniform(new THREE.Color()),low=uniform(6),back=uniform(camera.projectionMatrixInverse),world=uniform(camera.matrixWorld),size=new THREE.Vector2();
  const walk=Fn(({renderer})=>{
    const at=uv(),d=depth.sample(at).r.toVar(),eye=world.mul(vec4(0,0,0,1)).xyz.toVar(),far=world.mul(vec4(getViewPosition(at,d,back),1)).xyz,line=far.sub(eye).toVar(),long=line.length().toVar(),dir=line.div(long).toVar(),sum=float(0).toVar();
    // Only the stretch that the map covers.
    const from=eye.sub(vec3(middle.x,middle.y,middle.z)).toVar(),b=dot(from,dir).toVar(),h=b.mul(b).sub(dot(from,from)).add(reach*reach).toVar();
    If(h.greaterThan(0),()=>{
      const r=sqrt(h),start=max(b.negate().sub(r),0).toVar(),end=min(b.negate().add(r),long).toVar(),step=end.sub(start).div(STEPS).toVar();
      If(step.greaterThan(0),()=>{
        // Neighbors start a little apart, four by four, and the picture is read back over the same
        // four by four, so few steps look like many.
        const px=floor(mod(screenCoordinate.xy,4)),shift=mod(px.x.mul(5).add(px.y.mul(7)).add(px.x.mul(px.y).mul(3)),16).add(.5).div(16);
        Loop({start:int(0),end:int(STEPS),type:'int'},({i})=>{
          const p=eye.add(dir.mul(start.add(step.mul(float(i).add(shift))))).toVar(),s=turn.mul(vec4(p,1)).toVar(),q=s.xyz.div(s.w),z=renderer.coordinateSystem===THREE.WebGPUCoordinateSystem?q.z.mul(2).sub(1):q.z;
          sum.addAssign(map.sample(vec2(q.x,q.y.oneMinus())).compare(z.sub(.0008)).mul(exp(max(p.y,0).div(low).negate())));
        });
        sum.mulAssign(step);
      });
    });
    // Air sends most of the light on ahead, so beams are strongest when the eye looks to the sun.
    const ahead=clamp(dot(dir,way),0,1);return vec4(vec3(float(1).sub(exp(sum.mul(-.012))).mul(pow(ahead,3).mul(1.3).add(.3))),1);
  })();
  const small=rtt(walk,null,null,{resolutionScale:SMALL,type:THREE.HalfFloatType,depthBuffer:false}),texel=uniform(new THREE.Vector2()),draw=small.updateBefore.bind(small);
  let on=false;
  small.updateBefore=frame=>{if(!on)return;const t=sun.shadow.map?.depthTexture;if(!t)return;map.value=t;turn.value.copy(sun.shadow.matrix);return draw(frame);};
  const soft=Fn(()=>{const see=(x,y)=>small.sample(uv().add(vec2(x,y).mul(texel))).r;return see(-1,-1).add(see(1,-1)).add(see(-1,1)).add(see(1,1)).mul(.25);})();
  return {
    light:soft.mul(vec3(sunny)),
    // `strength` is 0 when there is nothing to see, and then the picture costs nothing.
    set(color,strength,height,renderer){on=strength>.002;sunny.value.copy(color).multiplyScalar(on?strength:0);low.value=height;renderer.getDrawingBufferSize(size);texel.value.set(1/Math.max(1,size.x*SMALL),1/Math.max(1,size.y*SMALL));}
  };
}
