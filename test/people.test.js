import test from 'node:test';
import assert from 'node:assert/strict';
import { cast,dress } from '../web/cast.js';
import { STANCE,STRIDE,actions,deskMoment,deskPose,footfall,meetingPose,talkStanding,walk } from '../web/motion.js';
import { add,bones,reach,skeleton } from '../web/body.js';
import { coworker,stroll } from '../web/people.js';
import { brushes } from '../web/art.js';

const distance=(a,b)=>Math.hypot(...add(a,b,-1));
const joints=(pose,id)=>{const s=skeleton(pose,dress(id).look,.4);return [s.head,...s.arms.flatMap(a=>[a.elbow,a.wrist]),...s.legs.flatMap(l=>[l.knee,l.ankle])];};

test('Limbs keep their length, including targets that are out of reach',()=>{
  for(const target of [[.3,.1,-.2],[0,0,-.01],[2,1,3],[-.4,.1,.05]]){
    const {joint,end}=reach([0,0,0],target,bones.upper,bones.fore,[-.5,.2,-.6]);
    assert.ok(Math.abs(distance([0,0,0],joint)-bones.upper)<1e-6);
    assert.ok(Math.abs(distance(joint,end)-bones.fore)<1e-6);
  }
});
test('A planted foot holds its place while the body moves over it',()=>{
  // The contact point is the heel, the sole or the ball, depending on the tilt.
  const contact=p=>{
    const f=footfall(p),o=f.pitch>0?.105:f.pitch<0?-.05:0,c=Math.cos(f.pitch),s=Math.sin(f.pitch);
    return [p*STRIDE+f.x+o*c-.08*s-o,f.z-o*s-.08*c];
  };
  const [x]=contact(.2);
  for(let p=0;p<STANCE;p+=.01){
    const [at,height]=contact(p);
    assert.ok(Math.abs(at-x)<1e-6,'The foot slides at '+p);assert.ok(Math.abs(height)<1e-6);
  }
  for(let p=STANCE;p<1;p+=.01)assert.ok(footfall(p).z>.07,'The foot drags at '+p);
});
test('Movement is continuous, at any morale and between any two actions',()=>{
  const step=1/30,move=(a,b)=>Math.max(...a.map((p,i)=>distance(p,b[i])));
  const smooth=(name,id,pose,seconds)=>{
    // Narrow down on the quickest moments. A real jump keeps its size as time shrinks.
    const at=t=>joints(pose(t),id),spans=[];
    let last=at(0);
    for(let t=step;t<seconds;t+=step){
      const now=at(t);assert.ok(now.flat().every(Number.isFinite),name+' is not finite');
      spans.push([move(now,last),t-step]);last=now;
    }
    for(let [size,from] of spans.sort((a,b)=>b[0]-a[0]).slice(0,6)){
      assert.ok(size/step<5,name+' '+id+' moves too fast at '+from.toFixed(2));
      for(let k=step/2;k>1e-4;k/=2){
        const middle=at(from+k),first=move(at(from),middle),second=move(middle,at(from+2*k));
        if(second>first)from+=k;size=Math.max(first,second);
      }
      assert.ok(size<.004,name+' '+id+' jumps '+(size*100).toFixed(1)+' cm at '+from.toFixed(3));
    }
  };
  cast.forEach((_,id)=>{
    for(const mood of [8,45,92])smooth('desk '+mood,id,t=>deskPose(id,t+id*40,mood,mood===45),90);
    smooth('walk',id,t=>walk(t*.9,id,{mood:60}),3);
    smooth('meeting',id,t=>meetingPose(t,id,{active:.5+.5*Math.sin(t)}),30);
    smooth('presenting',id,t=>talkStanding(t,id,{point:.5+.5*Math.sin(t)}),30);
  });
});
test('Habits differ between people and follow morale',()=>{
  const seen=(id,mood)=>{const n={};for(let t=0;t<9000;t+=3){const {name}=deskMoment(id,t,mood);n[name]=(n[name]||0)+1;}return n;};
  const reader=seen(3,85),listener=seen(0,85),tired=seen(0,12);
  assert.ok(listener.groove>0&&!reader.groove);
  assert.ok(reader.think>(listener.think||0));
  assert.ok(tired.slump>0&&tired.rub>0&&!listener.slump);
  for(const name of Object.keys({...reader,...listener,...tired}))assert.ok(actions[name]);
});
test('Walkers face their direction of travel and rest at each end',()=>{
  const go=swing=>stroll([0,0],[100,0],swing,1);
  assert.ok(Math.abs(go(0).heading)<1e-9);assert.ok(Math.abs(go(Math.PI).heading-Math.PI)<1e-9);
  assert.ok(go(Math.PI/2).pace<1e-9);
  assert.ok(go(.1).phase>go(0).phase&&go(Math.PI+.1).phase>go(Math.PI).phase);
});

// A minimal canvas is enough to exercise the renderer without a native package.
class Canvas{
  constructor(width,height){this.width=width;this.height=height;this.drawn=[];}
  getContext(){
    const canvas=this;let m={a:1,b:0,c:0,d:1,e:0,f:0};const saved=[];
    return this.ctx??={canvas,save:()=>saved.push({...m}),restore:()=>{m=saved.pop();},translate:(x,y)=>{m.e+=x*m.a;m.f+=y*m.d;},
      scale:(x,y)=>{m.a*=x;m.d*=y;},rotate(){},setTransform:(a,b,c,d,e,f)=>{m={a,b,c,d,e,f};},getTransform:()=>({...m}),
      createImageData:(w,h)=>({width:w,height:h,data:new Uint8ClampedArray(w*h*4)}),
      putImageData(image,x,y,l,t,w,h){canvas.pixels=[];for(let j=0;j<h;j++)canvas.pixels.push(...image.data.subarray(j*image.width*4,(j*image.width+w)*4));},
      drawImage(source){canvas.drawn.push(source.pixels);}};
  }
}
function render(draw,view){
  const canvas=new Canvas(200,220),ctx=canvas.getContext();
  ctx.translate(100,190);ctx.scale(1.6,1.6);draw(brushes(ctx,view));return canvas.drawn;
}
const solid=p=>{let n=0;for(let i=3;i<p.length;i+=4)if(p[i]===255)n++;return n;};
test('Figures render the same way each time, and furniture hides them',()=>{
  const person=options=>b=>coworker(b,0,0,2,4.2,{action:'desk',seat:true,heading:2,...options});
  const [a]=render(person()),[again]=render(person());
  assert.ok(solid(a)>1500);assert.deepEqual(a,again);
  const [hidden]=render(person({block:[[-60,60,-60,60,0,34]]}));
  assert.ok(solid(hidden)>200&&solid(hidden)<solid(a)*.75);
});
test('Only live playback reuses a figure, for a single frame',()=>{
  const canvas=new Canvas(200,220),ctx=canvas.getContext();ctx.translate(100,190);
  const frame=(t,live)=>{coworker(brushes(ctx,{live}),0,0,1,t,{action:'stand'});return canvas.drawn.at(-1);};
  const first=frame(1,true);
  assert.equal(frame(1.02,true),first);assert.notDeepEqual(frame(1.3,true),first);
  const still=frame(2,false);assert.notEqual(frame(2.02,false),still);
});
