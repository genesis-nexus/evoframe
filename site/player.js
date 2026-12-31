// Added to the end of the player's app.js by the website's build. It runs in the same scope, so it
// can start runs. It gives the player links that open a run, and an embedded mode that
// the home page drives with messages.
{
  const SITE_ISLAND={planet:'earth',location:'kyoto',hour:8,length:6};
  const pick=(o,k)=>Object.hasOwn(o,k)?o[k]:null;
  const placeRun=id=>{const p=places.find(q=>q.id===id);return p&&simulate(located(parsePrompt(packs[p.world].demo),p.environment));};
  const presets={office:officeComparison,seasons:islandComparison,studio:directorDemo};
  // A plan is four splits of 100 points, written as farm-protect-build, joined by dots.
  const planOf=text=>{
    const rows=String(text||'').split('.').map(r=>r.split('-').map(Number));
    if(rows.length!==4||rows.some(r=>r.length!==3||r.some(x=>!Number.isInteger(x)||x<0||x>100)||r[0]+r[1]+r[2]!==100))return null;
    return rows;
  };
  const islandSpec=()=>islandComparison().spec;
  const planRun=rows=>compare(islandSpec(),[{controller:'model',name:'Your plan',decisions:Object.fromEntries(rows.map((w,i)=>[1+i*6,w]))},{controller:'resilience'}]);
  function openLink(){
    const q=new URLSearchParams(location.hash.slice(1));
    try{
      const text=(q.get('p')||'').slice(0,1500).trim(),rows=q.has('plan')&&planOf(q.get('plan'));
      const next=text?simulate(located(parsePrompt(text))):rows?planRun(rows):q.has('world')?placeRun(q.get('world')):q.has('show')?pick(presets,q.get('show'))?.():q.has('disaster')?(t=>t&&simulate(located(parsePrompt(t.prompt))))(trials.find(t=>t.id===q.get('disaster'))):null;
      if(!next)return false;
      releasePlace();showRun(next,{play:!reduced});
      if(q.get('show')==='studio')jump(1.12,reduced);
      const at=Number(q.get('at'));if(at>0)jump(at,reduced);
      return true;
    }catch(e){notify(e.message,8000);return false;}
  }
  const embedded=/^#embed\b/.test(location.hash)&&window.parent!==window;
  if(!embedded){
    openLink();
    window.addEventListener('hashchange',openLink);
  }else{
    // The home page sends the decisions so far. The scene plays the new rounds and then
    // holds the last one while the visitor decides.
    $('stage').classList.add('movie','wallpaper');
    const say=m=>window.parent.postMessage({evoframe:true,...m},location.origin);
    let target=0,held=true,rate=1,beat=0,idle=0,shown='',sleeping=false;
    // Drawing a place whose pictures are still arriving is slow, so until it is complete the
    // scene is drawn a few times a second behind the still picture. After that it keeps to
    // 30 frames per second, or 20 when this computer delivers its frames late.
    let settledAt=0,calm=0,lastDraw=0,late=16.7,slot=32;const born=performance.now();
    const loading=now=>!settledAt&&now-born<(deep.starting?90000:30000)&&!(target>0&&camera&&!camera.waiting&&now-born>9000);
    const spec=islandSpec();
    const future=(()=>{const r=begin(spec);for(let t=1;t<=24;t++)if(!advance(r,[40,35,25],'model'))break;return r;})();
    const build=rows=>{const r=begin(spec);r.ahead=future;for(let i=0;i<rows.length;i++)for(let t=1+i*6;t<=6+i*6;t++)if(!advance(r,rows[i],'model'))break;return r;};
    const setRun=rows=>{const keep=time;run=build(rows);lastUI='';dirty=true;pace.reset({hold:9000});time=Math.min(keep,run.frames.length-.001);};
    showRun(build([]),{remember:false,play:false});
    resetCamera();
    // While the round is held, people, boats and water keep moving.
    const base=drawFrame;
    draw=function(){
      const w=canvas.clientWidth,h=canvas.clientHeight,{center,heightUnit,widthUnit}=viewSettings({width:w,height:h,film:false});
      // The graphics card draws the village where it can. The canvas only steps in where the
      // card can't, so the page never pays for both.
      const eye={clock:idle,center:.49,heightUnit:Math.min(heightUnit,760),widthUnit};
      if(deep.draw(run,time,{...eye,settled:false,even:slot})){camera={deep:true};dirty=deep.fresh;return;}
      if(deep.starting){camera={waiting:true,pending:true};dirty=true;return;}
      camera=base(canvas,run,time,{clock:idle,center:.49,heightUnit:Math.min(heightUnit,760),widthUnit,static:reduced,reduced,settled:false,live:pace.live(),budget:8,steady:true,whole:true});
      dirty=!!camera.pending;
    };
    tick=function(now){
      const dt=Math.min(.15,(now-(beat||now))/1000);beat=now;
      if(!sleeping&&!document.hidden){
        late+=(Math.min(120,dt*1000)-late)*.04;if(settledAt&&now-settledAt>3000)slot=late>22?48:late<18?32:slot;
        const waiting=loading(now),gap=waiting?250:settledAt?slot:120;
        if(!waiting){
          if(!reduced)idle+=dt;
          if(time<target){time=reduced?target:Math.min(target,time+dt*rate);}
        }
        const round=Math.floor(time+.001),state=[round,time>=target,waiting].join();
        if(state!==shown){shown=state;say({type:'round',round,done:time>=target,waiting});}
        if(now-lastDraw>=gap-2&&(!reduced||dirty||waiting||time<target)){
          lastDraw=now;draw();
          if(!settledAt){calm=camera&&!camera.pending&&!camera.waiting?calm+1:0;if(calm>=3)settledAt=now;}
        }
      }
      requestAnimationFrame(tick);
    };
    window.addEventListener('message',e=>{
      if(e.origin!==location.origin||e.source!==window.parent||!e.data?.evoframe)return;
      const m=e.data;
      if(m.type==='plan'&&Array.isArray(m.rows)&&m.rows.length<=4){
        try{setRun(m.rows.map(r=>r.map(Number)));rate=Number(m.rate)||1;target=Math.min(m.rows.length*6,run.frames.length-1);if(m.reset){time=0;idle=0;}shown='';}catch(err){say({type:'error',message:err.message});}
      }
      if(m.type==='sleep'){sleeping=!!m.on;beat=0;dirty=true;}
    });
    say({type:'ready'});
  }
}
