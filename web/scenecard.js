import { cast,sceneAt } from '../src/scenery.js';
import { things } from '../src/things.js';
import { forget,pack,SHELF,stock,unpack } from './library.js';
import { icon } from './icons.js';

// Tells how much of an event the picture shows: a line under the caption, and a panel with
// every part that was asked for and the drawings learned so far.
const $=id=>document.getElementById(id),esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const by={model:'Your AI described this scene.',words:'This scene was read from the words of the event.',rules:'This is how this decree always looks.'};
export function sceneNow(run,t){
  if(run.lanes||run.trace)return null;const said=sceneAt(run.frames[Math.min(Math.floor(t),run.frames.length-1)]);
  return said?{...said,found:cast(said.scene,said.text)}:null;
}
export function sceneLine(now){
  if(!now||now.by==='rules')return '';
  const {report}=now.found,drawn=report.filter(r=>r.drawn).length,missing=report.filter(r=>!r.drawn).map(r=>r.name);
  return 'Drawn: '+drawn+' of '+report.length+(missing.length?' · Missing: '+missing.join(', '):'');
}
export function scenePanel(api,run,t){
  const now=sceneNow(run,t);
  function show(){
    const {things:own,wanted,bytes}=stock(),list=now?.found.report||[];
    api.open('What the picture shows',(now?'<p class="lede">'+by[now.by]+(now.text?' “'+esc(now.text)+'”':'')+'</p><p class="score"><strong>'+now.found.score+'%</strong> of it is in the picture.</p><ul class="report">'+list.map(r=>'<li data-drawn="'+r.drawn+'">'+icon(r.drawn?'check':'x')+'<span>'+esc(r.name)+(r.as?'<small>shown as '+esc(r.as)+'</small>':r.drawn?'':'<small>not drawn</small>')+'</span></li>').join('')+'</ul>':'<p class="lede">Nothing special happens in this round.</p>')+
      '<h3>Drawings</h3><p>The app knows '+things.size+' things. '+(own.length?'Your AI has designed '+own.length+' more, kept in this browser ('+Math.max(1,Math.round(bytes/1000))+' of '+SHELF.bytes/1000+' KB). When the shelf is full, the least used go first.':'When your AI needs something else, it designs it from simple shapes, and this browser keeps it for next time.')+'</p>'+
      (own.length?'<ul class="shelf">'+own.map(x=>'<li><span>'+esc(x.name)+'<small>used '+x.uses+(x.uses===1?' time':' times')+'</small></span><button type="button" data-forget="'+esc(x.name)+'" aria-label="Forget '+esc(x.name)+'">'+icon('x')+'</button></li>').join('')+'</ul>':'')+
      (wanted.length?'<p class="tipline">Still wanted: '+wanted.slice(0,12).map(w=>esc(w.name)).join(', ')+'.</p>':'')+
      '<div class="actions"><button type="button" class="secondary" id="packDrawings"'+(own.length?'':' disabled')+'>Save my drawings</button><button type="button" class="secondary" id="openDrawings">Add drawings</button><input type="file" id="addDrawings" accept=".json,application/json" hidden></div>');
    for(const el of $('content').querySelectorAll('[data-forget]'))el.onclick=()=>{forget(el.dataset.forget);show();};
    $('packDrawings').onclick=()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([pack()],{type:'application/json'}));a.download='evoframe-drawings.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000);};
    $('openDrawings').onclick=()=>$('addDrawings').click();
    $('addDrawings').onchange=async e=>{try{const n=unpack(await e.target.files[0].text());api.notify(n+(n===1?' drawing':' drawings')+' added.');show();}catch(err){api.notify(err.message);}};
  }
  show();
}
