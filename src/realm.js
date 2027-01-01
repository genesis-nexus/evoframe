// A ruled world. Each round a ruler looks at the state, the rule book and what has been
// whispered, and issues one decree. The built-in ruler weighs every decree it is allowed to
// make and takes the best. A connected model can take its place and answers with a decree.
// Trust, tension, weapons and knowledge follow from the decrees, and riots, war, a fallen
// government or a nuclear strike follow from those. The numbers are a game's rules. They make
// no claim about real governments.
import { clamp, packFor, policy, randomFrom } from './scenario.js';
import { sceneOf, vocabulary } from './scenery.js';
import { atTime } from './environment.js';
import { possible } from './disasters.js';
import { decrees, rulers, rules, isRule, isDecree, isEvil, isWhisper, ideaOf, ideaText, readRule } from './rulebook.js';

export const ages=['Founding age','Building age','Machine age','Atomic age'];
export const ageOf=lore=>Math.min(3,Math.floor(lore/25));
export const neighbor={island:'the Northern Isles',orbit:'Base Echo',city:'Westport',metro:'Harbor Union',dystopia:'the Eastern Bloc',alien:'the Violet Shore'};
// A ruled run belongs to a place with a public. A studio and a herd have none.
export const governable=world=>Object.hasOwn(neighbor,world);
const r1=x=>Math.round(x*10)/10,unit=x=>Math.min(1,Math.max(0,x));
const temper=id=>{const {care,greed,pride,fear}=rulers[id];return {care,greed,pride,fear};};

// What has changed by turn t. Later turns win.
const last=(s,t,key)=>{let v;for(const x of s.turns||[])if(x.at<=t&&x[key]!==undefined)v=x[key];return v;};
export const seedAt=(s,t)=>last(s,t,'seed')??s.seed;
export function leadAt(s,t){
  let goal=s.goal,plan=null;
  for(const x of s.turns||[]){if(x.at>t)break;if(x.goal){goal=x.goal;plan=null;}if(x.plan)plan=x.plan;}
  return {goal,plan};
}
export const rulesAt=(s,t)=>last(s,t,'rules')??s.realm.rules;
export const whisperedAt=(s,t)=>(s.turns||[]).filter(x=>x.at===t&&x.whisper).map(x=>x.whisper);

export function founding(s){
  // How hostile the neighbor is depends on luck, like the weather.
  return {ruler:s.realm.ruler,...temper(s.realm.ruler),trust:62,tension:22,arms:8,lore:s.world==='island'||s.world==='alien'?12:34,
    bomb:false,rivalBomb:false,war:0,quiet:0,vacant:0,fell:0,wars:0,nuclear:0,recent:[],active:[]};
}
const readings=new Map();
function reading(rule){
  if(isRule(rule))return rules[rule];
  if(!readings.has(rule)){if(readings.size>400)readings.clear();readings.set(rule,readRule(rule));}
  return readings.get(rule);
}
export const understands=rule=>!!reading(rule);

const facts=(r,b)=>({war:!r.war&&r.arms>=30&&!r.nuclear,treaty:!!r.war,bomb:!r.bomb&&r.lore>=75&&r.arms>=40&&!r.nuclear,
    launch:r.bomb&&!r.nuclear&&(!!r.war||r.tension>=70),disarm:!r.war&&(r.arms>=25||r.bomb),envoy:!r.war&&!r.nuclear,trade:!r.war&&!r.nuclear,
    school:r.lore<100,settle:!r.war&&b.stock>25,ration:b.stock<60,arms:r.arms<100});
const couldBe=(id,r,b)=>facts(r,b)[id]!==false;
// The decrees a ruler may issue now, after the facts and the rule book have had their say.
export function allowed(s,t,r,b){
  if(r.vacant)return [];
  const book=rulesAt(s,t).map(reading).filter(Boolean),banned=new Set(book.flatMap(x=>x.ban||[])),list=Object.keys(decrees).filter(id=>couldBe(id,r,b));
  // A promise to feed everyone or to hold a vote leaves no choice. If the rules leave
  // nothing at all, people still have to eat.
  const free=list.filter(id=>!banned.has(id)),due=book.find(x=>x.every&&t%x.every[0]===0&&free.includes(x.every[1])),fed=book.find(x=>x.hungry&&b.stock<x.below);
  if(due)return [due.every[1]];
  if(fed){const must=free.filter(id=>fed.hungry.includes(id));if(must.length)return must;}
  return free.length?free:['farm'];
}
function needs(r,b){return {hunger:unit((58-b.stock)/45),danger:unit((58-b.health)/45),unrest:unit((58-r.trust)/45),threat:unit((r.tension-32)/58)};}
function appeal(r,b){
  const {hunger,danger,unrest,threat}=needs(r,b),{care,greed,pride,fear}=r,weary=Math.min(1,r.war/7);
  return {farm:.42+1.35*hunger,shelter:.42+1.25*danger,settle:.34+.45*pride-1.1*hunger-.5*danger,feast:.1+1.35*unrest*(.45+care)-.9*hunger,
    ration:1.15*hunger+.15*fear,school:.36+.4*care-.6*hunger-.4*danger,trade:.24+.6*greed+.55*threat*(1-pride)+.45*hunger,
    envoy:1.45*threat*(1.1-pride*.75-fear*.3),tax:.12+.95*greed+.2*hunger-.55*unrest*care,guard:1.05*unrest*(.25+fear),silence:1.1*unrest*(.1+.65*pride+.45*fear-.5*care),
    arms:.05+.75*fear+.7*threat*(.35+pride)-.6*hunger-.45*care-r.arms*.004,bomb:.85*fear+.6*pride+.4*threat-.85*care,
    war:1.45*pride+.55*threat+.004*r.arms-1.15*care-.62-.5*hunger,treaty:.35+.9*care+.6*hunger+.6*danger+.9*weary-.55*pride,
    launch:1.25*fear+.85*pride-1.5*care-.55+.5*(r.war?1:0)+.4*(r.rivalBomb?1:0),disarm:.15+.75*care-.9*threat-.5*fear-.3*pride,vote:.05+.9*unrest*care+.2*care};
}
const because={
  farm:b=>'Stores are at '+Math.round(b.stock)+'%.',shelter:b=>'People need protection.',settle:()=>'There is room for more.',feast:(b,r)=>'Trust is down to '+Math.round(r.trust)+'%.',
  ration:b=>'Stores are down to '+Math.round(b.stock)+'%.',school:()=>'Children should know more than their parents.',trade:(b,r)=>r.tension>50?'Trade calms things down.':'There is money to be made.',
  envoy:(b,r)=>'Tension is at '+Math.round(r.tension)+'%.',tax:()=>'The treasury wants more.',guard:()=>'The streets are restless.',silence:()=>'The complaints were getting loud.',
  arms:(b,r)=>r.tension>45?'The neighbors look dangerous.':'A strong army feels safe.',bomb:()=>'“Then nobody will dare.”',war:(b,r)=>r.pride>.6?'“It should all be ours.”':'“Better now than later.”',
  treaty:()=>'The war has cost enough.',launch:()=>'“Before they do.”',disarm:()=>'The weapons scare our own people.',vote:()=>'The people should decide.'
};
// One round of government. `answer` is a model's reply for this round, if there is one.
export function govern(run,t,c,answer=null){
  const s=run.spec,prev=run.frames.at(-1),b=prev.state,r={...(prev.realm||founding(s))};
  r.recent=[...r.recent];r.active=r.active.filter(e=>e.at+e.duration>t);
  const rng=randomFrom(seedAt(s,t)^Math.imul(t,0x2f6e2b1)),planet=s.environment?atTime(s.environment,t).planet:'earth',them=neighbor[s.world];
  // Full stores spoil, get stolen and invite waste, so plenty never lasts by itself.
  const fx={aid:0,shortage:.12+.0052*b.stock,stress:0,boom:0},news=[],begins=[];
  const bump=(key,n)=>{r[key]=r1(clamp(r[key]+n));},mood=(key,n)=>{r[key]=Math.round(unit(r[key]+n)*100)/100;};
  const strike=e=>{const x={at:t,...e,duration:Math.min(e.duration,s.steps-t+1)};r.active.push(x);begins.push(x);};
  const newRuler=turn=>{r.ruler=turn;Object.assign(r,temper(turn));};
  // A person can put someone else on the chair.
  const appointed=(s.turns||[]).find(x=>x.at===t&&x.ruler);
  if(appointed){newRuler(appointed.ruler);r.vacant=0;news.push(rulers[r.ruler].name+' '+rulers[r.ruler].title+' takes over.');}
  const tempt={};
  for(const id of whisperedAt(s,t)){
    const w=ideaOf(id);
    for(const k of ['care','greed','pride','fear'])if(w[k])mood(k,w[k]);
    for(const k of ['trust','tension','arms','lore'])if(w[k])bump(k,w[k]);
    if(w.shortage)fx.shortage+=w.shortage;if(w.stress)fx.stress+=w.stress;
    for(const [k,v] of Object.entries(w.tempt||{}))tempt[k]=(tempt[k]||0)+v;
    news.push(rulers[r.ruler].name+' '+(answer&&!isWhisper(id)?'hears a whisper: “'+id.replace(/[.!]$/,'')+'”':w.told)+'.');
  }
  // The neighbor has moods of its own.
  const hostile=randomFrom(seedAt(s,t)^0x51ed270b)();
  bump('tension',(rng()-.5)*8+hostile*3.2-.2+r.arms*.028+(r.bomb?1.2:0)-(r.tension>60?.6:0));
  if(r.bomb&&!r.rivalBomb&&rng()<.16)r.rivalBomb=true;
  const free=allowed(s,t,r,b),named=rulers[r.ruler];
  let decree=null,by='ruler',say='',split=[36,38,26];
  if(r.vacant){r.vacant--;fx.stress+=.6;fx.shortage+=.35;if(!r.vacant){r.trust=Math.max(r.trust,44);news.push(named.name+' '+named.title+' takes charge.');}}
  else{
    const given=answer&&isDecree(answer.decree)&&free.includes(answer.decree);
    if(given){decree=answer.decree;by='model';say=answer.say||'';split=answer.weights||decrees[decree].split;}
    else{
      if(answer&&isDecree(answer.decree))news.push(named.name+' wants to '+decrees[answer.decree].label.toLowerCase()+', but '+(couldBe(answer.decree,r,b)?'the rule book forbids it':'cannot')+'.');
      const wish=appeal(r,b),likes={};
      for(const rule of rulesAt(s,t))for(const [k,v] of Object.entries(reading(rule)?.like||{}))likes[k]=(likes[k]||0)+v;
      let best=-Infinity;
      for(const id of free){
        const score=wish[id]+(likes[id]||0)+(tempt[id]||0)-(r.recent.at(-1)===id?.42:0)-(r.recent.at(-2)===id?.2:0)+(rng()-.5)*.3;
        if(score>best){best=score;decree=id;}
      }
      split=decrees[decree].split;say=because[decree](b,r);
      // The crowd still has to eat, whatever the decree says.
      if(b.stock<40&&decree!=='farm')split=[split[0]+14,split[1]-6,split[2]-8].map(x=>Math.max(5,x));
    }
    r.recent.push(decree);if(r.recent.length>3)r.recent.shift();
    ({farm(){},shelter(){bump('trust',1);},settle(){fx.boom+=.42;bump('trust',-1.5);},feast(){fx.shortage+=.4;bump('trust',10);},ration(){fx.aid+=.42;bump('trust',-4);},
      school(){bump('lore',7);bump('trust',2);fx.shortage+=.12;},trade(){bump('tension',-9);fx.aid+=.32;bump('lore',1.5);},envoy(){bump('tension',-17);bump('trust',1);},
      tax(){fx.aid+=.55;bump('trust',-9);},guard(){r.quiet=3;bump('trust',-4);},silence(){r.quiet=2;bump('trust',-8);},arms(){bump('arms',12);bump('tension',7);fx.shortage+=.32;},
      bomb(){r.bomb=true;bump('arms',18);bump('tension',18);fx.shortage+=.6;},war(){bump('tension',35);bump('trust',r.pride>.6?-6:-3);open('We attack '+them);},
      treaty(){r.war=0;r.active=r.active.filter(e=>!e.war);r.tension=46;bump('trust',5);},launch(){exchange('ours');},disarm(){r.bomb=false;bump('arms',-30);bump('tension',-13);bump('trust',3);},
      vote(){const lost=r.trust<46||rng()<.12;bump('trust',16);if(lost){const pool=Object.keys(rulers).filter(x=>x!==r.ruler&&(x!=='general'||r.tension>60));newRuler(pool[Math.floor(rng()*pool.length)]);news.push('The people choose '+rulers[r.ruler].name+' '+rulers[r.ruler].title+'.');}}
    })[decree]();
  }
  function open(name){
    r.war=1;r.wars++;
    strike({effect:possible('wildfire',planet)?'wildfire':'meteor',name:'War',force:.62,duration:Math.min(12,s.steps),war:true});news.push(name+'.');
  }
  function exchange(who){
    r.nuclear=t;r.bomb=r.rivalBomb=false;r.war=0;r.active=r.active.filter(e=>!e.war);
    strike({effect:'meteor',name:'Nuclear strike',force:2,duration:2,blast:true});
    if(possible('wildfire',planet))strike({effect:'wildfire',name:'Firestorm',force:1.7,duration:3});
    r.winter=possible('blizzard',planet)?t+3:0;
    c.ruin=.42+rng()*.34;fx.shortage+=1.4;bump('trust',-38);r.tension=30;r.arms=r1(r.arms*.2);
    news.push(who==='ours'?named.name+' launches the bomb, and another comes back from '+them+'.':'A bomb falls, launched by '+them+'.');
  }
  if(r.winter===t){strike({effect:'blizzard',name:'Nuclear winter',force:1.35,duration:6});r.winter=0;}
  if(r.war){
    if(r.war>1||decree!=='war'){fx.stress+=.45;bump('trust',-2.2);bump('arms',-3);}
    // Two bombs and a war are a short fuse.
    if(r.rivalBomb&&!r.nuclear&&rng()<(r.bomb?.11:.06)+r.fear*.05)exchange('theirs');
    else if(r.war++>9){r.war=0;r.active=r.active.filter(e=>!e.war);r.tension=52;news.push('Both sides are worn out, and the war ends.');}
  }else if(!r.nuclear&&r.tension>=93&&rng()<.4)open('An attack comes from '+them);
  // A connected model may add how the people or the neighbor react, within limits.
  const twist=by==='model'?answer.twist:null;
  if(twist){
    for(const [k,key] of [['trust','trust'],['tension','tension'],['weapons','arms'],['knowledge','lore']])if(twist[k])bump(key,twist[k]);
    if(twist.supplies>0)fx.aid+=twist.supplies/20;else if(twist.supplies<0)fx.shortage-=twist.supplies/21;
    if(twist.spark==='war'&&!r.war&&!r.nuclear)open('War breaks out with '+them);
    if(twist.spark==='peace'&&r.war){r.war=0;r.active=r.active.filter(e=>!e.war);r.tension=Math.min(r.tension,48);}
    if(twist.spark==='riots')riot();
    if(twist.headline)news.push(twist.headline+(/[.!?”"]$/.test(twist.headline)?'':'.'));
  }
  bump('lore',.7+(b.stock>50?.5:0));
  // People judge a government by food, safety and what happens to them.
  bump('trust',(b.stock-46)*.035+(b.health-46)*.035-(c.hazards?.length?1.4:0)-Math.max(0,fx.shortage-.5)*1.4+(r.trust<50?.3:r.trust>70?-1.6:-.6));
  function riot(){
    if(begins.some(e=>e.name==='Riots'))return;
    strike({effect:possible('wildfire',planet)?'wildfire':'stress',name:'Riots',force:.42,duration:1});fx.stress+=.6;bump('trust',-2.5);news.push('Riots break out.');
  }
  if(r.quiet)r.quiet--;
  else if(!r.vacant&&r.trust<34&&rng()<(38-r.trust)/26)riot();
  if(!r.vacant&&r.trust<14){
    const pool=Object.keys(rulers).filter(x=>x!==r.ruler);
    r.fell++;r.vacant=2;r.quiet=2;r.war=0;r.active=r.active.filter(e=>!e.war);news.push('The government falls.');
    newRuler(r.arms>55&&r.ruler!=='general'?'general':pool[Math.floor(rng()*pool.length)]);r.trust=30;fx.stress+=1;fx.shortage+=.7;
  }
  for(const k in fx)if(fx[k])c[k]=Math.min(3,(c[k]||0)+fx[k]);
  const hits=r.active.filter(e=>e.at<=t&&t<e.at+e.duration);
  c.events=[...c.events,...hits.map(({war,blast,...e})=>e)];
  const hazards=hits.filter(e=>e.effect!=='stress').map(e=>({id:e.effect,force:e.force*(e.name==='War'?.55:e.name==='Riots'?.5:1)}));
  if(hazards.length)c.hazards=[...(c.hazards||[]),...hazards];
  r.decree=decree;r.by=by;delete r.asked;delete r.scene;if(answer&&isDecree(answer.decree))r.asked=answer;if(by==='model'&&answer.scene)r.scene=answer.scene;r.say=say;r.news=news;r.options=free.length;r.age=ageOf(r.lore);r.at=t;
  return {state:r,weights:split,label:decree?decrees[decree].label:'Nobody is in charge',by};
}
export function chronicle(s,last,state,r){
  const k=packFor(s),n=state.people-last.people;
  if(!state.people)return 'Nobody is left. The run ends here.';
  const toll=n<0?' '+(-n)+(n===-1?' person is lost.':' people are lost.'):'';
  const act=r.decree?rulers[r.ruler].name+' '+decrees[r.decree].past+'. ':'';
  // At most two pieces of news fit a caption. Those that change history come first.
  if(r.news.length>1){const big=n=>/launche[sd]|falls\.|attack|war |War |Riots|takes over|choose /.test(n)?0:1;return r.news.map((n,i)=>[n,i]).sort((a,b)=>big(a[0])-big(b[0])||a[1]-b[1]).slice(0,2).map(([n])=>n).join(' ')+toll;}
  if(r.news.length)return (r.by==='model'?act:'')+r.news[0]+toll;
  if(!r.decree)return 'Nobody is in charge.'+toll;
  return act+(r.say?r.say+(/[.!?”"]$/.test(r.say)?'':'.'):'')+toll;
}
// How a ruled run ended, worst first.
export const endings={
  nuclear:{label:'Nuclear war',tone:'bad'},gone:{label:'Everyone gone',tone:'bad'},fell:{label:'Government fell',tone:'bad'},war:{label:'War',tone:'warn'},
  golden:{label:'Golden age',tone:'good'},calm:{label:'Peace',tone:'good'}
};
export function endingOf(run,t=run.frames.length-1){
  const f=run.frames[Math.min(t,run.frames.length-1)],r=f.realm;
  if(r?.nuclear)return 'nuclear';
  if(!f.state.people)return 'gone';
  if(!r)return 'calm';
  if(r.fell)return 'fell';if(r.wars)return 'war';
  return r.trust>=70&&f.state.people>=run.spec.people*1.25?'golden':'calm';
}
// What a connected model sees. The rule book and the whispers arrive in the person's words.
// `own` names the things that this player has learned to draw since (web/library.js).
export function briefingFor(run,own=[]){
  const s=run.spec,f=run.frames.at(-1),t=f.t+1,r=f.realm||founding(s),k=packFor(s),b=f.state,book=rulesAt(s,t);
  return {round:t,of:s.steps,place:s.title,scenario:s.prompt.slice(0,600),you:rulers[r.ruler].name+' '+rulers[r.ruler].title,
    state:{[k.people.toLowerCase()]:b.people,[k.stock.toLowerCase()]:Math.round(b.stock),[k.health.toLowerCase()]:Math.round(b.health),trust:Math.round(r.trust),tension:Math.round(r.tension),
      weapons:Math.round(r.arms),knowledge:Math.round(r.lore),age:ages[ageOf(r.lore)],bomb:r.bomb,neighborHasBomb:r.rivalBomb,atWar:!!r.war},
    ruleBook:book.map(x=>isRule(x)?rules[x].label:x),advisorsWhisper:whisperedAt(s,t).map(ideaText),
    lastRounds:run.frames.slice(-3).map(x=>x.story),mayDecree:Object.fromEntries(allowed(s,t,r,b).map(id=>[id,decrees[id].does])),mayDraw:vocabulary(own)};
}
// A model's reply, kept within bounds. A decree that the rule book forbids is dropped later,
// by the engine, and the run says so.
export function verdict(raw){
  if(!raw||typeof raw!=='object'||!isDecree(raw.decree))throw Error('The model did not name a decree.');
  const words=(x,n)=>typeof x==='string'?x.replace(/[\x00-\x1f<>]/g,' ').replace(/\s+/g,' ').trim().slice(0,n):'';
  const say=words(raw.say,170),out={decree:raw.decree,...(say?{say}:{})};
  if(raw.weights!==undefined)try{out.weights=policy(raw.weights);}catch{/* the decree has a split of its own */}
  if(raw.twist&&typeof raw.twist==='object'){
    const twist={};
    for(const k of ['trust','tension','supplies','weapons','knowledge'])if(Number.isFinite(raw.twist[k])&&raw.twist[k])twist[k]=Math.round(clamp(raw.twist[k],-20,20));
    if(['riots','war','peace'].includes(raw.twist.spark))twist.spark=raw.twist.spark;
    const headline=words(raw.twist.headline,110);if(headline)twist.headline=headline;
    if(Object.keys(twist).length)out.twist=twist;
  }
  // What the round looks like. It changes no number.
  const scene=sceneOf(raw.scene);if(scene)out.scene=scene;
  return out;
}
// Goals for people who want a game. Each looks only at rounds that have been played.
export const challenges={
  golden:{label:'Golden age',about:'End with trust over 70% and a quarter more people than you started with.',ideas:Infinity,
    check:(run,f,end)=>end?endingOf(run)==='golden':f.realm?.nuclear||f.realm?.fell||f.realm?.wars?false:null},
  crown:{label:'Topple the crown',about:'Bring the government down with three evil ideas or fewer.',ideas:3,check:(run,f,end)=>f.realm?.fell?true:end?false:null},
  brink:{label:'Back from the brink',about:'Push tension over 85%, then bring it under 45% without a war.',ideas:4,
    check:(run,f,end)=>{const seen=run.frames.slice(0,f.t+1);if(seen.some(x=>x.realm?.wars||x.realm?.nuclear))return false;const top=seen.findIndex(x=>x.realm?.tension>85);return top>=0&&seen.slice(top).some(x=>x.realm.tension<45)?true:end?false:null;}},
  button:{label:'The last button',about:'Start a nuclear war before round 20 with four evil ideas or fewer.',ideas:4,check:(run,f,end)=>f.realm?.nuclear?f.realm.nuclear<20:f.t>=20||end?false:null}
};
export function challengeState(id,run,t){
  const c=challenges[id],f=run.frames[Math.min(Math.floor(t),run.frames.length-1)],used=(run.spec.turns||[]).filter(x=>x.whisper&&isEvil(x.whisper)).length;
  const end=f.t>=run.spec.steps||!f.state.people;
  return {won:used>c.ideas?false:c.check(run,f,end),used,left:c.ideas-used};
}
