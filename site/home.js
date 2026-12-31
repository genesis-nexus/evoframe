// The part of the website's home page that runs the engine: scripted example reigns, and a hundred
// futures of whatever a visitor writes. It has no key and sends nothing anywhere.
import { drawFan, nearest, tones } from '../web/fan.js';
import { parsePrompt, simulate } from '../src/engine.js';
import { located } from '../src/environment.js';
import { fromLink, future, futures, leaderName, summarize, toLink } from '../src/multiverse.js';
import { ages, ageOf, endings, endingOf, neighbor } from '../src/realm.js';
import { decrees, rulers, ruleText, ideaText } from '../src/rulebook.js';
import { packFor } from '../src/scenario.js';

const $=id=>document.getElementById(id),esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';'),fmt=n=>Math.round(n).toLocaleString('en-US');
const calm=matchMedia('(prefers-reduced-motion: reduce)').matches;
const near=(el,then,margin='300px')=>new IntersectionObserver((all,o)=>{if(all.some(e=>e.isIntersecting)){o.disconnect();then();}},{rootMargin:margin}).observe(el);
const seen=(el,set)=>new IntersectionObserver(all=>set(all.at(-1).isIntersecting),{threshold:.25}).observe(el);
const people=spec=>spec.world==='orbit'?'crew':spec.world==='wild'?'deer':spec.world==='office'?'staff':packFor(spec).people.toLowerCase();

// ---- Example reigns: the rulings in site/reigns/ were written ahead, not made live by a model
{
  const data=JSON.parse($('reignData').textContent),runs=data.map(d=>fromLink(d.link).run);
  let which=0,t=0,timer=0,shown=false,playing=!calm;
  const root=$('reigns'),view=$('reignView');
  $('reignTabs').innerHTML=data.map((d,i)=>'<button type="button" role="tab" id="reign'+i+'" aria-controls="reignView" aria-selected="false"><b>'+esc(d.title)+'</b><span>'+esc(d.short)+'</span></button>').join('');
  const run=()=>runs[which],steps=()=>run().frames.length-1;
  function chart(){
    const box=$('reignChart'),W=640,H=128,frames=run().frames,X=i=>8+(W-16)*i/run().spec.steps,Y=v=>H-22-(H-34)*v/100;
    const line=k=>frames.map((f,i)=>(i?'L':'M')+X(i).toFixed(1)+' '+Y(f.realm[k]).toFixed(1)).join('');
    const marks=(run().spec.turns||[]).filter(x=>x.whisper).map(x=>'<g class="whisper"><path d="M'+X(x.at)+' 6V'+(H-22)+'"/><circle cx="'+X(x.at)+'" cy="7" r="5"/></g>').join('');
    box.setAttribute('viewBox','0 0 '+W+' '+H);
    box.innerHTML=marks+'<g class="all"><path class="trust" d="'+line('trust')+'"/><path class="tension" d="'+line('tension')+'"/></g><clipPath id="reignSoFar"><rect id="reignClip" x="0" y="0" height="'+H+'" width="0"/></clipPath><g clip-path="url(#reignSoFar)"><path class="trust" d="'+line('trust')+'"/><path class="tension" d="'+line('tension')+'"/></g><path id="reignNow" class="now"/><text x="8" y="'+(H-5)+'">Round 0</text><text x="'+(W-8)+'" y="'+(H-5)+'" text-anchor="end">'+run().spec.steps+'</text>';
    box.move=i=>{$('reignClip').setAttribute('width',X(i));$('reignNow').setAttribute('d','M'+X(i)+' 4V'+(H-22));};
  }
  function pick(i,auto){
    which=i;t=auto?0:calm?steps():0;const d=data[i],s=run().spec;
    for(const [j,b] of [...$('reignTabs').children].entries()){b.setAttribute('aria-selected',String(i===j));b.tabIndex=i===j?0:-1;}
    $('reignPicture').src=d.still;$('reignPicture').alt=d.alt;
    $('reignBook').innerHTML=s.realm.rules.length?s.realm.rules.map(r=>'<li>'+esc(ruleText(r))+'</li>').join(''):'<li class="none">No rules at all</li>';
    $('reignWatch').href='play/#'+d.link;chart();$('reignSeek').max=steps();show();
  }
  function show(){
    const f=run().frames[t],r=f.realm,s=run().spec,named=rulers[r.ruler],over=t===steps(),whisper=(s.turns||[]).find(x=>x.at===t&&x.whisper);
    $('reignRound').textContent='Round '+t+' of '+s.steps;$('reignSeek').value=t;$('reignSeek').setAttribute('aria-valuetext','Round '+t);
    $('reignWho').textContent=r.vacant?'Nobody is in charge':named.name+', '+named.title+(r.decree?': '+decrees[r.decree].label.toLowerCase():'');
    $('reignSay').textContent=t===0?data[which].start:r.by==='model'&&r.say?'“'+r.say+'”':f.story;
    $('reignNews').textContent=t===0?'':r.by==='model'?(r.news||[]).filter(n=>!/hears a whisper/.test(n)).join(' '):'';
    $('reignWhisper').hidden=!whisper;if(whisper)$('reignWhisper').innerHTML='<b>Whispered:</b> '+esc(ideaText(whisper.whisper));
    const set=(id,v)=>{$(id).querySelector('dd').textContent=v;};
    set('rPeople',fmt(f.state.people));set('rTrust',Math.round(r.trust)+'%');set('rTension',Math.round(r.tension)+'%');set('rAge',ages[ageOf(r.lore)].replace(' age',''));
    $('rPeople').querySelector('dt').textContent=people(s)[0].toUpperCase()+people(s).slice(1);
    const end=endings[endingOf(run())];$('reignEnd').hidden=!over;$('reignEnd').className='reignEnd '+end.tone;$('reignEnd').textContent=data[which].end;
    view.dataset.mood=r.nuclear?'dark':r.war||r.tension>75?'tense':'';
    $('reignChart').move(t);$('reignPlay').setAttribute('aria-label',playing&&!over?'Pause':over?'Play again':'Play');$('reignPlay').dataset.state=playing&&!over?'pause':'play';
  }
  function beat(){
    clearTimeout(timer);if(!shown||!playing||document.hidden)return;
    // Long lines stay long enough to be read.
    const f=run().frames[t],words=(($('reignSay').textContent+' '+$('reignNews').textContent).match(/\S+/g)||[]).length;
    timer=setTimeout(()=>{if(t<steps()){t++;show();beat();}else{playing=false;show();}},Math.min(6500,1300+words*210+(f.realm.nuclear===t?1500:0)));
  }
  for(const [i,b] of [...$('reignTabs').children].entries()){b.onclick=()=>{playing=!calm;pick(i);beat();};
    b.onkeydown=e=>{const d={ArrowRight:1,ArrowDown:1,ArrowLeft:-1,ArrowUp:-1}[e.key];if(!d)return;e.preventDefault();const n=(i+d+data.length)%data.length;$('reign'+n).focus();$('reign'+n).click();};}
  $('reignPlay').onclick=()=>{if(t===steps()){t=0;playing=true;}else playing=!playing;show();beat();};
  $('reignSeek').oninput=()=>{t=+$('reignSeek').value;playing=false;show();beat();};
  document.addEventListener('visibilitychange',beat);
  pick(1,true);seen(root,on=>{shown=on;beat();});
}

// ---- A hundred futures of the visitor's own world
{
  const form=$('composer'),box=$('scenario'),fan=$('homeFan'),wrap=$('futures');let job=0,run=null,digest=null,hover=null,grow=1,raf=0;
  const paint=()=>{if(run)drawFan(fan,{list:digest?.list||[],marks:grow>=1?digest||{}:{},lines:[{track:own,active:true}],steps:run.spec.steps,grow,hover,unit:'Round'});};
  let own=null;
  const link=r=>'play/#'+toLink(r);
  function card(key,label,f){
    const who=people(run.spec),el=$('f-'+key),r=future(run,f);el.hidden=false;el.href=link(r);
    el.innerHTML='<small>'+label+'</small><b>'+fmt(f.people)+' <span>'+who+'</span></b><em>'+esc(leaderName(f.leader,run.spec))+(f.people?'':', gone in round '+f.end)+'</em><i>Watch in 3D</i>';
  }
  function tell(){
    const n=digest.list.length,best=digest.groups[0],last=digest.groups.at(-1),alive=digest.list.filter(f=>f.people>0).length;
    $('futuresSay').textContent=(alive===n?'All '+n+' futures last to the end. ':alive+' of '+n+' futures last to the end. ')+leaderName(best.leader,run.spec)+' does best, with '+fmt(best.middle)+' '+people(run.spec)+' in a typical future. '+leaderName(last.leader,run.spec)+' ends with '+fmt(last.middle)+'.';
  }
  function start(text){
    const id=++job;let spec;
    try{spec=located(parsePrompt(text));}catch(e){$('futuresSay').textContent=e.message;return;}
    if(spec.steps>400)spec={...spec,steps:400,events:spec.events.filter(e=>e.at<=400)};
    run=simulate(spec);own=summarize(run).track;digest=null;grow=0;hover=null;
    $('futuresSay').textContent='Running the futures of your world…';for(const k of ['best','typical','worst'])$('f-'+k).hidden=true;
    const work=futures(run,0);
    const slice=()=>{
      if(id!==job)return;const end=performance.now()+7;let r;
      do{r=work.next();}while(!r.done&&performance.now()<end);
      if(!r.done){setTimeout(slice,3);return;}
      digest=r.value;card('best','Best',digest.best);card('typical','Typical',digest.typical);card('worst','Worst',digest.worst);tell();
      cancelAnimationFrame(raf);const t0=performance.now(),go=now=>{if(id!==job)return;grow=calm?1:Math.min(1,(now-t0)/1500);grow=1-(1-grow)**2;if(now-t0>=1500)grow=1;paint();if(grow<1)raf=requestAnimationFrame(go);};raf=requestAnimationFrame(go);
    };
    slice();
  }
  // The form used to open the player. Now the futures come first, on this page.
  form.addEventListener('submit',e=>{e.preventDefault();e.stopImmediatePropagation();const text=box.value.trim();if(text)start(text);else box.focus();},true);
  $('ideas').addEventListener('click',e=>{if(e.target.closest('button'))setTimeout(()=>start(box.value.trim()),0);});
  const at=e=>{const b=fan.getBoundingClientRect();return digest?nearest(fan,e.clientX-b.left,e.clientY-b.top,{list:digest.list,steps:run.spec.steps}):null;};
  fan.onpointermove=e=>{const f=at(e);if(f===hover)return;hover=f;fan.style.cursor=f?'pointer':'';$('fanSay').textContent=f?leaderName(f.leader,run.spec)+': '+fmt(f.people)+' '+people(run.spec)+(f.people?' at the end.':', gone in round '+f.end+'.'):idle;paint();};
  const idle=$('fanSay').textContent;
  fan.onpointerleave=()=>{hover=null;$('fanSay').textContent=idle;paint();};
  fan.onclick=e=>{const f=at(e);if(f)location.href=link(future(run,f));};
  addEventListener('resize',()=>{if(digest)paint();});
  near(wrap,()=>start(box.value.trim()));
}
// ---- Copying the start commands says so in place.
for(const b of document.querySelectorAll('[data-os]'))b.onclick=()=>{for(const o of document.querySelectorAll('[data-os]')){o.setAttribute('aria-pressed',String(o===b));$('os-'+o.dataset.os).hidden=o!==b;}};
export const used=[tones,neighbor];
