const {core,q,sig,scene,env}=modules;
const {table,survey,results,median,changed}=experiment;
core.checkTable(table);
const $=id=>document.getElementById(id);
const text=(id,content)=>$(id).textContent=content;
const num=n=>n.toLocaleString('en-US');
const value=n=>Number(n.toFixed(1)).toString();
const diff=n=>(n>.049?'+':'')+value(n).replace('-','−');
const colors={mentor:'#84d7ff',deliver:'#ffb47a',balance:'#d3b3ff',hire:'#abefb1'};
const modes={guarded:'Laya + rules',sample:'Weighted draw',top:'Top choice',rules:'Rules only',uniform:'Random'};
const metrics=[['people','Team'],['health','Morale'],['stock','Cash'],['backlog','Backlog']];
let mode='guarded',week=1,seed=1,edits={},example=false,original,result;
const canvas=$('film'),reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
let officeView='floor';
for(const key of ['floor','tower'])$(key).onclick=()=>{
  officeView=key;
  for(const button of ['floor','tower'])$(button).setAttribute('aria-pressed',button===key);
  canvas.setAttribute('aria-label',key==='floor'?'Office floor. Figures represent groups.':'Office tower. Lit windows reflect relative staffing.');
  paint(performance.now());
};
let playing=false,start=0,previous=0,tween=0;
const duration=2300;
function recalc(){
  original=core.simulateOffice(table,{mode,drawSeed:seed});
  result=Object.keys(edits).length?core.simulateOffice(table,{mode,drawSeed:seed,edits}):original;
  show();
}
function pause(){
  playing=false;
  text('play',week===13?'↻ Replay':'▶ Play');
}
function choose(id){
  pause();
  // Keep only the fixed prefix. Later weeks react to the new state.
  for(const key of Object.keys(edits))if(Number(key)>=week)delete edits[key];
  edits[week]=id;
  example=false;
  recalc();
}
function goTo(n){pause();week=n;show();}
function clear(){
  pause();edits={};example=false;
  recalc();
}
function nextDraw(){
  if(mode==='top'||mode==='rules')return;
  seed=seed===4294967295?0:seed+1;
  week=1;clear();
}
function displayCount(n){
  text('countLabel',num(survey.counts[n])+' paths finish with '+n+' engineers');
}
const bars={},largest=Math.max(...Object.values(survey.counts));
for(const [p,count] of Object.entries(survey.counts)){
  const b=document.createElement('button'),span=document.createElement('span');
  b.style.setProperty('--bar',Math.max(3,count/largest*97)+'px');
  span.textContent=p;b.append(span);
  b.setAttribute('aria-label','Load an example ending with '+p+' engineers from '+num(count)+' paths');
  b.onmouseenter=b.onfocus=()=>displayCount(p);
  b.onmouseleave=b.onblur=()=>displayCount(result.run.frames.at(-1).state.people);
  b.onclick=()=>{
    pause();
    edits=Object.fromEntries(survey.examples[p].map((a,i)=>[i+1,a]));
    example=true;week=13;recalc();
    $('timeline').lastElementChild.focus({preventScroll:true});
    document.querySelector('.film').scrollIntoView({block:'nearest',behavior:reduced?'instant':'smooth'});
  };
  $('counts').append(b);bars[p]=b;
}
const choices={};
for(const id of q.ids){
  const b=document.createElement('button');
  b.className='choice';b.style.setProperty('--tone',colors[id]);
  b.innerHTML=`<span class="dot" aria-hidden="true"></span><b>${q.actions[id].label}</b><span class="rail"><i></i></span><small></small>`;
  b.onclick=()=>choose(id);
  $('choices').append(b);
  choices[id]=b;
}
const timeline=Array.from({length:13},(_,i)=>{
  const b=document.createElement('button');b.textContent=i+1;
  b.onclick=()=>goTo(i+1);$('timeline').append(b);
  return b;
});
function show(){
  const step=result.steps[week-1],frame=result.run.frames[week],prev=result.run.frames[week-1].state;
  const place=env.atTime(result.run.spec.environment,week),p=table.scores[step.signal].probabilities;
  const manual=Object.hasOwn(edits,week);
  const label=example?'Example path':manual?'Your choice':step.guard?'Rule applied':
    mode==='guarded'||mode==='sample'?'Weighted draw':modes[mode];
  text('source',label);
  text('event',[...new Set([frame.journal[0].name,...frame.events.map(e=>e.name)])].join(' · '));
  text('place',place.seasonName+'  ·  '+place.clock+'  ·  '+place.phase);
  text('status','Week '+week+' / 13   ·   '+q.actions[step.choice].label);
  text('weekTitle','Week '+week);
  text('brief',sig.observation(step.signal));
  text('play',playing?'Ⅱ Pause':week===13?'↻ Replay':'▶ Play');
  $('stats').innerHTML=metrics.map(([key,title])=>{
    const v=frame.state[key],d=v-prev[key],change=(key==='backlog'?-1:1)*d;
    const tone=change>.049?'good':change<-.049?'bad':'';
    return `<div class="stat" title="${title}   ${prev[key]} → ${v}"><span>${title}</span><div><strong>${value(v)}</strong><small class="${tone}">${Math.abs(d)<.05?'—':diff(d)}</small></div></div>`;
  }).join('');
  for(const [id,b] of Object.entries(choices)){
    const active=step.choice===id,allowed=Object.hasOwn(p,id);
    b.disabled=!allowed;
    b.setAttribute('aria-pressed',active);
    b.querySelector('small').textContent=allowed?(p[id]*100).toFixed(1)+'%':'Frozen';
    b.querySelector('i').style.setProperty('--w',((p[id]||0)*100)+'%');
    b.title=allowed?q.actions[id].description:'No hiring in weeks 5 through 10.';
  }
  showOrder(step.signal);
  const tip=example?'This is one path from the full count.':manual?'You set this week. Later weeks adapt.':
    step.guard?'A rule takes priority over the scores.':
    mode==='rules'||mode==='uniform'?'Weights shown for comparison only.':
    mode==='top'?'The highest weight wins.':'A seeded draw uses the saved weights.';
  const [d,m,h]=step.weights;
  text('why',tip+' '+d+'% delivery, '+m+'% mentoring, '+h+'% hiring.');
  result.steps.forEach((s,i)=>{
    const b=timeline[i];
    b.style.setProperty('--tone',colors[s.choice]);
    b.setAttribute('aria-pressed',week===s.week);
    b.classList.toggle('pinned',Object.hasOwn(edits,s.week));
    b.title='Week '+s.week+' · '+q.actions[s.choice].label+(Object.hasOwn(edits,s.week)?' · fixed':'');
    b.setAttribute('aria-label',b.title);
  });
  const final=result.run.frames.at(-1).state,base=original.run.frames.at(-1).state;
  const fixed=Object.keys(edits).length;
  const compare=(key,title)=>value(final[key])+' '+title+(fixed?' ('+diff(final[key]-base[key])+')':'');
  text('difference',[compare('people','staff'),compare('health','morale'),compare('backlog','backlog')].join(' · '));
  $('reset').disabled=!fixed;$('another').disabled=mode==='rules'||mode==='top';
  text('seed',fixed?'Change vs unedited run':$('another').disabled?'Fixed strategy':'Draw seed '+seed);
  for(const [p,b] of Object.entries(bars))b.setAttribute('aria-pressed',Number(p)===final.people);
  displayCount(final.people);
  paint(performance.now());
}
// An optional inspection view. It reads the two saved responses and never
// changes the path, the edits or the draw.
let orderOpen=false;
function showOrder(key){
  const o=sig.orderEffect(table,key),pct=x=>(x*100).toFixed(1)+'%';
  const name=id=>q.actions[id].label;
  const summary=$('orderSummary');
  summary.textContent=o.changed?'Reversing the menu changes the top choice from '+name(o.forward)+' to '+name(o.reversed)+'.':
    'Reversing the menu keeps '+name(o.forward)+' on top.';
  summary.classList.toggle('flip',o.changed);
  $('orderRows').innerHTML='<div class="orderRow small"><span>Action</span><span>Usual order</span><span>Reversed</span><span class="shift">Change</span></div>'+
    o.rows.map(r=>`<div class="orderRow" style="--tone:${colors[r.id]}"><b>${name(r.id)}</b><span class="${r.id===o.forward?'top':''}">${pct(r.forward)}</span><span class="${r.id===o.reversed?'top':''}">${pct(r.reversed)}</span><span class="shift">${diff(r.delta*100)} pts</span></div>`).join('');
  $('order').hidden=!orderOpen;
}
$('orderToggle').onclick=()=>{
  orderOpen=!orderOpen;
  $('orderToggle').setAttribute('aria-pressed',orderOpen);
  $('orderToggle').textContent=orderOpen?'Hide comparison':'Compare reversed menu';
  $('order').hidden=!orderOpen;
};
function paint(now){
  if(!result||!canvas.width||!canvas.height)return;
  const phase=playing&&!reduced?Math.min(.999,Math.max(0,(now-start)/duration)):0;
  scene.drawFrame(canvas,result.run,week+phase,{officeView,clock:(week+phase)*4.5,static:reduced,reduced,settled:!playing||!tween||reduced,live:playing&&!reduced&&{cap:140,hold:0},center:.56,widthUnit:938,heightUnit:675});
}
function resize(){
  const rect=canvas.getBoundingClientRect(),d=Math.min(2,devicePixelRatio||1);
  canvas.width=Math.round(rect.width*d);canvas.height=Math.round(rect.height*d);
  paint(performance.now());
}
function tick(now){
  if(playing&&now-start>=duration){
    if(week===13)pause();
    else{week++;start=tween=now;show();}
  }
  if(!reduced&&now-previous>=40){paint(now);previous=now;}
  requestAnimationFrame(tick);
}
$('play').onclick=()=>{
  if(playing){pause();paint(performance.now());return;}
  if(week===13)week=1;
  start=performance.now();playing=true;tween=0;show();
};
$('mode').onchange=e=>{mode=e.target.value;clear();};
$('reset').onclick=clear;
$('another').onclick=nextDraw;
$('export').onclick=()=>{
  const label=example?'Example path':modes[mode]+(Object.keys(edits).length?' + edits':'');
  const recipe=core.asRecipe(result,label);
  const a=document.createElement('a');
  const url=URL.createObjectURL(new Blob([JSON.stringify(recipe,null,2)],{type:'application/json'}));
  a.href=url;a.download='evoframe-colombo-'+mode+'-'+seed+'.json';
  document.body.append(a);a.click();a.remove();
  setTimeout(()=>URL.revokeObjectURL(url),20000);
};
$('method').onclick=()=>{pause();$('guide').showModal();$('guide').scrollTop=0;};
$('results').onclick=()=>{pause();$('guide').showModal();$('guide').scrollTop=$('benchmark').offsetTop-74;};
$('close').onclick=()=>$('guide').close();
text('paths',num(survey.visited));text('exact',num(survey.exact));text('rounded',num(survey.rounded));
text('inference','Stock Laya scored 17 possible descriptions of hiring, pressure, cash, backlog and readiness to grow. The model ran through Ollama '+table.model.version+' on a local CPU. Its median warm request took '+(median/1000).toFixed(2)+' seconds in this test. Reversing the menu changed the top choice in '+changed+' of 17 descriptions. This file looks up the saved scores for the current situation, so it works offline. No model was trained for this office.');
text('explanation','Seven weeks offer four choices and six weeks offer three. That gives 4⁷ × 3⁶ = '+num(survey.visited)+' complete paths. We ran each one through the same engine with world seed 42. We counted distinct combinations of final staff, cash, morale and backlog. Staff is a whole number. The other three use two decimal places. Rounding those to whole units leaves '+num(survey.rounded)+' endings. Looking instead at team size and whole morale in weeks 4, 8 and 13 gives '+num(survey.arcs)+' distinct histories.');
$('metrics').innerHTML=results.map(row=>`<tr><td>${modes[row.mode]}</td><td>${num(row.uniqueEndings)}</td><td>${row.people}</td><td>${value(row.health)}</td><td>${value(row.backlog)}</td></tr>`).join('');
$('mode').value=mode;
recalc();resize();
new ResizeObserver(resize).observe(canvas);
document.addEventListener('visibilitychange',()=>{if(document.hidden&&playing)pause();});
requestAnimationFrame(tick);
