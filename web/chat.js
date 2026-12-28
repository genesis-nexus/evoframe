import { checkpoint, chatMessage, readReply } from '../src/companion.js';
import { parsePrompt, packFor } from '../src/scenario.js';
import { located } from '../src/environment.js';
import { withPlace } from './studio.js';
import { controllerName } from '../src/comparison.js';

const $=id=>document.getElementById(id);
let draft=null;

export function chatPanel(api){
  const text=$('prompt').value.trim(),current=api.currentRun();
  if(!text&&current.trace){api.notify('Describe a scenario first. Recorded traces have no controllable population.');return;}
  const spec=text?withPlace(parsePrompt(text)):located(current.spec);
  const key=JSON.stringify(spec);
  if(draft?.key!==key)draft={key,choices:[],adaptive:false,reply:''};
  const d=draft,n=Math.min(4,spec.steps),k=packFor(spec);

  function render(){
    const point=checkpoint(spec,d.choices,n,'balanced','Chat strategy');
    const r=point.report;
    api.open('Run with ChatGPT or Claude',`
      <div class="chatRun">
        <p>Use your usual chat. Evoframe sends nothing automatically. Review the prompt before sharing it.</p>
        <div class="chatState">
          <div class="row"><strong id="chatName"></strong><span id="chatTurn"></span></div>
          <div class="chatStats"></div>
          <div class="chatTrack">${Array.from({length:n},(_,i)=>'<span class="'+(i<d.choices.length?'done':!d.adaptive||i===d.choices.length?'now':'')+'"></span>').join('')}</div>
        </div>
        <div class="chatModes">
          <button aria-pressed="${!d.adaptive}" id="singleChat">One reply</button>
          <button aria-pressed="${d.adaptive}" id="loopChat">${n} checkpoints</button>
        </div>
        <small id="explainMode"></small>
        <div class="row copyRow"><details><summary>Review prompt</summary></details><button id="copyChat" class="secondary">Copy prompt</button></div>
        <textarea id="outgoing" readonly hidden spellcheck="false" aria-label="Prompt to copy"></textarea>
        <label>Paste the JSON reply
          <textarea id="incoming" spellcheck="false" autocomplete="off" maxlength="6000" rows="3" placeholder='{"id":"…","choices":[…]}'></textarea>
        </label>
        <small id="chatNote" role="status"></small>
        <div class="error" id="chatError" role="alert"></div>
        <div class="actions">
          <button class="flat" id="chatUndo">${d.choices.length?'Undo decision':'Try sample reply'}</button>
          <button class="primary" id="applyChat">${!d.adaptive||r.remaining.length===1?'Play comparison':'Advance to next decision'}</button>
        </div>
      </div>`);
    $('chatName').textContent=r.place+' · '+spec.title;
    $('chatTurn').textContent='Turn '+r.state.turn+' / '+r.turns;
    const stats=$('content').querySelector('.chatStats');
    const values=[[k.people,r.state.population],[k.stock,r.state.reserves+'%'],[k.health,r.state.health+'%']];
    if(r.world==='office')values.push(['Backlog',r.state.backlog]);
    for(const [label,value] of values){
      const cell=document.createElement('div'),number=document.createElement('b'),name=document.createElement('small');
      name.textContent=label;number.textContent=value;cell.append(number,name);stats.append(cell);
    }
    $('explainMode').textContent=d.adaptive?'Ask for turns '+r.next.join('–')+'. Each new prompt includes the result of your previous choice.':
      'Plan all '+n+' decisions in one reply. Watch your chat strategy alongside the local '+controllerName('balanced',spec).toLowerCase()+' strategy.';
    const out=$('outgoing'),incoming=$('incoming'),note=$('chatNote'),details=$('content').querySelector('details');
    const message=chatMessage(spec,point,d.adaptive);
    out.value=message;incoming.value=d.reply;
    incoming.oninput=()=>{d.reply=incoming.value;$('chatError').textContent='';};
    details.ontoggle=()=>{out.hidden=!details.open;};
    $('copyChat').onclick=async()=>{
      try{await navigator.clipboard.writeText(message);note.textContent='Copied. Paste into your chat, then bring the reply back here.';}
      catch{details.open=true;out.hidden=false;out.focus();out.select();note.textContent='Copy the selected text into your chat.';}
    };
    function toggle(next){
      if(d.adaptive===next)return;
      d.adaptive=next;d.choices=[];d.reply='';render();
    }
    $('singleChat').disabled=!!d.choices.length;
    $('singleChat').onclick=()=>toggle(false);$('loopChat').onclick=()=>toggle(true);
    $('chatUndo').onclick=()=>{
      if(d.choices.length){d.choices.pop();d.reply='';render();return;}
      const sample=[[38,40,22],[44,38,18],[35,42,23],[40,32,28]];
      d.reply=incoming.value=JSON.stringify({id:point.tag,choices:sample.slice(0,d.adaptive?1:n)});
      note.textContent='Illustrative weights generated locally. No assistant was called.';
      $('chatError').textContent='';
    };
    $('applyChat').onclick=()=>{
      try{
        const rows=readReply(incoming.value,point,d.adaptive);
        const choices=[...d.choices,...rows];
        const next=checkpoint(spec,choices,n,'balanced','Chat strategy');
        if(!next.run){
          d.choices=choices;d.reply='';render();
          $('chatNote').textContent='Turn '+next.report.state.turn+' computed. Copy the updated prompt for the next decision.';
          return;
        }
        draft=null;api.close(false);api.show(next.run,{play:true});
        if(text){$('prompt').value='';api.resize();}
        api.notify('Recorded choices · No API calls. Save the run to replay offline.');
      }catch(e){$('chatError').textContent=e.message;}
    };
  }
  render();
}
