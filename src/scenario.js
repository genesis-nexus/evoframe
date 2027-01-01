import { activityName, promptScenes, schedule } from './activities.js';
import { eventful, sceneOf } from './scenery.js';
import { normalizePlace } from './environment.js';
import { disasters,surpriseLevels } from './disasters.js';
import { MAX_STEPS,MAX_EVENTS,LONG_RUN,lengthen } from './eras.js';
import { isRuler,idea,ruleBook } from './rulebook.js';
export { MAX_STEPS,MAX_EVENTS,LONG_RUN };
// World packs share the same three stocks and policy genes, but use different transition functions.
export const packs = {
  island: {title:'Tidehaven', stock:'Food', people:'Villagers', health:'Resilience', unit:'Season', start:32, supply:74, health0:65,
    actions:['Terrace farming','Storm shelters','New homes'], loss:'crop loss', gain:'bumper harvest', hazard:'storm', icon:'waves',
    demo:'Can 32 islanders build a thriving village with limited food and a storm every six seasons?'},
  office: {title:'The growing studio', stock:'Cash', people:'Staff', health:'Morale', unit:'Week', start:40,supply:72,health0:73,
    actions:['Delivery','Mentoring','Hiring'],loss:'client loss',gain:'new contract',hazard:'deadline', icon:'office',
    demo:'A studio of 40 engineers must protect morale and deliver software during a hiring freeze from week 5 to week 10.'},
  orbit: {title:'Red frontier',stock:'Oxygen',people:'Crew',health:'Hull integrity',unit:'Sol',start:18,supply:66,health0:71,
    actions:['Oxygen recovery','Hull repairs','Habitat growth'],loss:'oxygen leak',gain:'supply ship',hazard:'dust storm',icon:'planet',
    demo:'18 settlers on Mars face a dust storm on sol 7. Keep oxygen flowing until a supply ship arrives on sol 15.'},
  city: {title:'Sunport',stock:'Power',people:'Residents',health:'Reliability',unit:'Month',start:120,supply:62,health0:68,
    actions:['Generation','Maintenance','Construction'],
    demo:'A coastal city of 120 residents needs reliable power for its hospital, factories and homes. Build solar farms and survive a blackout in month 6.'},
  wild: {title:'Pine valley',stock:'Forage',people:'Herd',health:'Habitat',unit:'Season',start:26,supply:67,health0:74,
    actions:['Foraging','Migration','Breeding'],loss:'drought',gain:'spring bloom',hazard:'winter',icon:'leaf',
    demo:'A herd of 26 deer evolves in an alpine valley. A harsh winter returns every four seasons. Can the forest recover?'},
  metro: {title:'Meridian City',stock:'Transit',people:'Commuters',health:'Livability',unit:'Month',start:900,supply:63,health0:66,
    actions:['Rail lines','Public services','High-rises'],
    demo:'A megacity of 900 commuters runs on its elevated trains. Rush-hour crunch in month 5. A typhoon in month 9. New investment in month 14. Keep it reliable.'},
  dystopia: {title:'Ashport',stock:'Energy',people:'Citizens',health:'Hope',unit:'Month',start:600,supply:56,health0:46,
    actions:['Reactor output','Mutual aid','Megablocks'],
    demo:'Ashport, 2149. 600 citizens live in stacked megablocks under smog and surveillance. Acid storm in month 6. Blackout in month 11. A relief convoy in month 16. Can hope survive?'},
  alien: {title:'Glowwood',stock:'Biolight',people:'Settlers',health:'Harmony',unit:'Cycle',start:24,supply:62,health0:70,
    actions:['Light harvest','Tending the grove','New pods'],
    demo:'24 settlers share a glowing forest on Oria with the creatures that live there. A spore storm returns every seven cycles. A seed bloom in cycle 11.'}
};
export const effects = ['shortage','storm','aid','freeze','stress','boom',...Object.keys(disasters)];
export const goals = ['balanced','growth','resilience','reserves'];
export const clamp = (x,a=0,b=100) => Math.min(b,Math.max(a,x));
export function hashText(s) {
  let h=2166136261;
  for(const ch of s) h=Math.imul(h^ch.charCodeAt(0),16777619);
  return h>>>0;
}
export function randomFrom(seed) {
  let a=seed>>>0;
  return ()=>{
    a=(a+0x6D2B79F5)|0;
    let t=Math.imul(a^(a>>>15),1|a);
    t=(t+Math.imul(t^(t>>>7),61|t))^t;
    return ((t^(t>>>14))>>>0)/4294967296;
  };
}
function finite(x,min,max,key) {
  if(!Number.isFinite(x)||x<min||x>max) throw Error('Expected '+key+' between '+min+' and '+max+'.');
  return x;
}
function words(x,len) {
  if(typeof x!=='string'||!x.trim()) throw Error('Missing scenario text.');
  return x.trim().replace(/[\x00-\x1F]/g,' ').slice(0,len);
}
export function policy(g) {
  if(!Array.isArray(g)||g.length!==3) throw Error('A strategy needs three weights.');
  let w=g.map(x=>finite(x,0,100,'weight'));
  let sum=w.reduce((a,b)=>a+b,0);
  if(!sum) throw Error('Strategy weights cannot all be zero.');
  // Assign the rounding remainder to the largest gene. Re-normalizing an exported policy is exact.
  const units=w.map(x=>Math.round(100000*x/sum));
  units[w.indexOf(Math.max(...w))]+=100000-units.reduce((a,b)=>a+b,0);
  return units.map(x=>x/100000);
}
export function decision(raw){
  if(Array.isArray(raw))return policy(raw);
  if(!raw||typeof raw!=='object'||!Array.isArray(raw.weights))throw Error('A strategy needs three weights.');
  const weights=policy(raw.weights);
  return raw.activity===undefined?weights:{weights,activity:activityName(raw.activity)};
}
// A turn changes who leads, how, or the luck of the run from one generation on. Everything
// before it stays as it was, so a branch is a complete spec and replays like any other.
const MAX_TURNS=60;
function turnList(raw,n,ruled){
  if(!Array.isArray(raw)||raw.length>MAX_TURNS)throw Error('A run holds up to '+MAX_TURNS+' changes.');
  return raw.map(x=>{
    if(!x||typeof x!=='object')throw Error('Invalid change.');
    const out={at:Math.round(finite(x.at,1,n,'the round of a change'))};
    if(x.goal!==undefined){if(!goals.includes(x.goal))throw Error('Invalid objective.');out.goal=x.goal;}
    if(x.plan!==undefined)out.plan=policy(x.plan);
    if(x.seed!==undefined)out.seed=Math.round(finite(x.seed,0,4294967295,'seed'));
    if(ruled){
      if(x.ruler!==undefined){if(!isRuler(x.ruler))throw Error('Unknown ruler.');out.ruler=x.ruler;}
      if(x.whisper!==undefined)out.whisper=idea(x.whisper);
      if(x.rules!==undefined)out.rules=ruleBook(x.rules);
    }
    if(Object.keys(out).length<2)throw Error('A change needs something to change.');
    return out;
  }).map((x,i)=>[x,i]).sort((a,b)=>a[0].at-b[0].at||a[1]-b[1]).map(([x])=>x);
}
function realmOf(raw,world){
  if(!raw||!isRuler(raw.ruler??'caretaker'))throw Error('Unknown ruler.');
  if(world==='office'||world==='wild')throw Error('Only a village, a city or a colony can have a ruler.');
  return {ruler:raw.ruler??'caretaker',rules:ruleBook(raw.rules??[])};
}
const props=['factory','tower','housing','solar','clinic','park','depot','lab'];
function cityDesign(raw={}) {
  const k=packs.city;
  const zones=raw.zones??['housing','tower','clinic','factory','lab','solar','depot','park','housing'];
  if(!Array.isArray(zones)||zones.length!==9||!zones.every(z=>props.includes(z)))throw Error('City scenes need nine supported districts.');
  const actions=raw.actions??k.actions;
  if(!Array.isArray(actions)||actions.length!==3)throw Error('Provide three city policy names.');
  const rates=raw.rates??[1,1,1];
  if(!Array.isArray(rates)||rates.length!==3)throw Error('Provide three city policy rates.');
  return {people:words(raw.people??k.people,15),stock:words(raw.stock??k.stock,15),health:words(raw.health??k.health,15),
    unit:words(raw.unit??k.unit,10),zones:[...zones],actions:actions.map(a=>words(a,23)),rates:rates.map(x=>finite(x,.7,1.3,'policy rate'))};
}
export function packFor(s){
  return s.world==='city'?{...packs.city,...s.design}:packs[s.world];
}
export function validateSpec(raw) {
  if(!raw||typeof raw.world!=='string'||!Object.hasOwn(packs,raw.world)) throw Error('Choose one of these worlds: '+Object.keys(packs).join(', ')+'.');
  let world=raw.world, k=packs[world], n=Math.round(finite(raw.steps??24,2,MAX_STEPS,'generations'));
  if(!goals.includes(raw.goal??'balanced')) throw Error('Invalid objective.');
  if(!Array.isArray(raw.events??[])||(raw.events||[]).length>MAX_EVENTS) throw Error('Invalid event list.');
  const events=(raw.events||[]).map(e=>{
    if(!e||!effects.includes(e.effect)) throw Error('Unknown event effect.');
    return {at:Math.round(finite(e.at,1,n,'event time')),effect:e.effect,name:words(e.name,48),
      duration:Math.round(finite(e.duration??1,1,MAX_STEPS,'duration')),force:finite(e.force??1,0.1,2,'intensity'),
      // Nobody can know about an event before the generation in which it was added.
      ...(e.since!==undefined?{since:Math.round(finite(e.since,1,Math.round(e.at),'event notice'))}:{}),
      // An event that somebody described keeps the words and the picture of it. They change no number.
      ...(e.says!==undefined?{says:words(e.says,160)}:{}),...(e.scene&&sceneOf(e.scene)?{scene:sceneOf(e.scene),...(e.by==='model'?{by:'model'}:{})}:{})};
  }).sort((a,b)=>a.at-b.at);
  if(raw.surprises&&!Object.hasOwn(surpriseLevels,raw.surprises))throw Error('Surprise disasters are rare or often.');
  if(!Array.isArray(raw.policies??[])||(raw.policies||[]).length>6)throw Error('Expected up to six initial strategies.');
  if(raw.horizon!==undefined&&raw.horizon!==0&&!(Number.isInteger(raw.horizon)&&raw.horizon>=1&&raw.horizon<=24))throw Error('A planning horizon is 1 to 24 generations.');
  return {world,...(raw.environment?{environment:normalizePlace(raw.environment)}:{}),...(world==='city'?{design:cityDesign(raw.design)}:{}),title:words(raw.title??k.title,46),prompt:words(raw.prompt??k.demo,1500),
    steps:n,seed:Math.round(finite(raw.seed??1,0,4294967295,'seed')),goal:raw.goal??'balanced',
    people:Math.round(finite(raw.people??k.start,1,1000000,'population')),stock:finite(raw.stock??k.supply,0,100),
    health:finite(raw.health??k.health0,0,100),pressure:finite(raw.pressure??1,0.4,2,'pressure'),
    ...(raw.capacity!==undefined?{capacity:finite(raw.capacity,2,1000,'capacity')}:{}),
    ...(raw.activities!==undefined?{activities:schedule(raw.activities,n)}:{}),events,...(raw.surprises?{surprises:raw.surprises}:{}),...(raw.horizon?{horizon:raw.horizon}:{}),
    ...(raw.realm?{realm:realmOf(raw.realm,world)}:{}),...(raw.turns?.length?{turns:turnList(raw.turns,n,!!raw.realm)}:{}),policies:(raw.policies??[]).map(policy)};
}
const numbers={one:1,two:2,three:3,four:4,five:5,six:6,seven:7,eight:8,nine:9,ten:10,twelve:12,twenty:20};
function inferWorld(q){
  if(/\boria\b|\baliens?\b|extraterrestrial|exoplanet|first contact|two suns|glowing (?:forest|plants?)|xeno/.test(q))return 'alien';
  if(/dystopi|cyberpunk|megablocks?|surveillance|\bashport\b|earth 2149|authoritarian|post-apocalyp/.test(q))return 'dystopia';
  if(/mega-?cit(?:y|ies)|metropolis|commuters?|elevated trains?|subways?|skyscrapers?|rush[- ]hour/.test(q))return 'metro';
  if(/\bmars\b|\bvenus\b|planets?|\bspace\b|moon|orbit|oxygen|asteroid|martian|astronaut/.test(q)) return 'orbit';
  if(/city|cities|urban|public transit|infrastructure|factory|factories|hospital|solar|economy|traders?|robots?|districts?|warehouse|logistics|transport|manufactur|energy grid|power grid|assembly line/.test(q))return 'city';
  if(/office|studio|teams?|worker|engineer|compan(y|ies)|boss|morale|deliver|software|startup|business|manager|workplace|employee|staff|firms?|agents?\b/.test(q))return 'office';
  if(/forest|rabbit|wolf|wolves|fox|deer|herd|animal|species|birds?|wild|ecosystem|predator|forage|evolv.*prey/.test(q))return 'wild';
  return 'island';
}
// Common wordings of a disaster share its usual name, so that each planet can use its own.
const title=(effect,words)=>{
  const name=words[0].toUpperCase()+words.slice(1),plain=words.replace(/turnado/,'tornado').replace(/e?s$/,'').replace(/^heat wave$/,'heatwave');
  if(!disasters[effect])return name;
  return ['meteor','wind'].includes(effect)&&!/asteroid/.test(words)||disasters[effect].name.toLowerCase().startsWith(plain)||/^flood|twister/.test(words)?disasters[effect].name:name;
};
export function parsePrompt(text,options={}) {
  const prompt=words(text,1500), q=prompt.toLowerCase().replace(/\b(one|two|three|four|five|six|seven|eight|nine|ten|twelve|twenty)\b/g,m=>numbers[m]);
  const world=options.world||inferWorld(q), k=packs[world];
  const pop=q.match(/\b(\d+)\s*(?:[- ]person\b|humans?|people|residents?|citizens?|robots?|traders?|commuters?|patients?|drivers?|settlers?|villagers?|workers?|farmers?|crew|employees?|engineers?|deer|creatures?|colonists?|astronauts?|explorers?|pioneers?|islanders?|agents?|rabbits?|survivors?|staff|developers?|animals?)/);
  // “In month 6 for 4 months” tells how long an event lasts, not how long the run is.
  const span=q.replace(/((?:week|season|gen(?:eration)?|sol|day|month|year|round|cycle)\s*\d+),? (?:for|over) \d+ \w+/g,'$1');
  const steps=clamp(Number(options.steps||span.match(/(?:for|over|across|simulate|run) (\d+) (?:weeks?|seasons?|generations?|sols?|days?|months?|years?|rounds?|cycles?)/)?.[1]||span.replace(/\bevery \d+ generations?\b/g,'').match(/\b(\d+) generations?\b/)?.[1]||hours(span)||24),2,MAX_STEPS);
  // Recurring events in a short run keep the old limits, so earlier prompts parse the same way.
  const most=steps>LONG_RUN?MAX_EVENTS:120,longest=Math.max(120,steps);
  const events=[];
  const patterns=[
    ['flood',/tsunami|storm surge|tidal wave|flash floods?|floods?\b|flooding/],
    ['tornado',/tornado(?:es|s)?|turnados?|twisters?|dust devils?|whirlwinds?/],
    ['wind',/(?:high|strong|violent|gale[- ]force|fierce) winds?|dust gales?|gales?\b|windstorms?/],
    ['hurricane',/hurricanes?|typhoons?|cyclones?/],
    ['blizzard',/blizzards?|snowstorms?|cold snaps?/],
    ['drought',/droughts?/],
    ['heatwave',/heat ?waves?|solar flares?|heat surges?|extreme heat/],
    ['wildfire',/wildfires?|forest fires?|bush ?fires?|firestorms?/],
    ['earthquake',/earthquakes?|(?:mars|moon|venus)quakes?|aftershocks?|tremors?/],
    ['meteor',/meteor(?:ite)?s?(?: showers?| strikes?)?|asteroid(?: strikes?| impacts?)?/],
    ['freeze',/hiring freeze|freeze hiring|no (?:growth|hiring)|hiring ban/],
    ['shortage',/famine|food shortage|oxygen leak|crop failure|blackout|power outage|client loss|recession|scarcity/],
    ['storm',/dust storm|spore storm|acid storm|\b(?:sand|thunder|rain|hail|ice)?storm|winter/],
    ['aid',/supply ship|resupply|aid arrives|rainfall|bountiful harvest|new contract|spring bloom|seed bloom|investment|relief(?: convoy)?/],
    ['stress',/deadline|burnout|overwork|overtime|predator|wolves|crunch|performance reviews?/],
    ['boom',/migration wave|new recruits|baby boom|new settlers|immigration|growth spurt/]
  ];
  // Some disasters may strike on their own. Their time and place are drawn as the run goes on.
  const wild=q.match(/(?:random|surprise|unexpected|unpredictable|sudden) (?:natural )?disasters?|disasters? (?:can|may|could|might) (?:strike|happen|hit)|disaster[- ]prone|(?:frequent|rare|occasional) (?:natural )?disasters?/);
  // The title names the run. It schedules nothing. A quoted scene is only an activity.
  const quoted=/\b(?:scene|activity|event)\s*[:=]?\s*["“][^"”]*["”]/gi;
  const eventText=q.replace(quoted,' ').replace(/["“][^"”]{2,44}["”]/,' ').replace(/\b(?:start(?:ing|s)? in|begin(?:ning|s)? in|during) winter\b/g,'');
  const danger=text=>patterns.some(([effect,re])=>disasters[effect]&&re.test(text));
  const clock=text=>text.match(/(?:week|season|gen(?:eration)?|sol|day|month|year|round|cycle)\s*(\d+)/)?.[1]||text.match(/(?:on|after|at|from) (\d+)\b/)?.[1]||text.match(/every (\d+)(?:st|rd|th|nd)?/)?.[1];
  const untimed=[];
  for(const sentence of eventText.split(/[.;!?\n]/)){
    // A list of disasters is read item by item. Without a time of its own, an item takes
    // the time of the next one.
    const clauses=sentence.split(/\b(?:then|until|and|followed by)\b/).flatMap(c=>{const parts=c.split(',');return parts.filter(danger).length>1?parts:[c];});
    for(const [i,clause] of clauses.entries()){
      let rest=clause;
      for(const [effect,re] of patterns){
        const hit=rest.match(re),wide=disasters[effect];
        if(!hit||/\b(?:no|without|prevent|avoid)\s+(?:(?:an?|the)\s+)?$/.test(rest.slice(0,hit.index)))continue;
        if(wide)rest=rest.slice(0,hit.index)+' '.repeat(hit[0].length)+rest.slice(hit.index+hit[0].length);
        const shared=wide&&!clock(clause)&&!/\bthen\b|followed by/.test(sentence)?clauses.slice(i+1).find(c=>danger(c)&&clock(c)):null,said=shared||clause;
        const nth=said.match(/every (\d+)(?:st|rd|th|nd)?/),named=clock(said);
        const at=Number(named||Math.ceil(steps*(effect==='aid'?.68:.33)));
        const end=Number(said.match(/(?:to|through|-)\s*(?:week|season|gen(?:eration)?|sol|day|month|year|round|cycle)?\s*(\d+)/)?.[1]||0);
        const duration=clamp(end?end-at+1:Number(said.match(/for (\d+) (?:weeks?|months?|seasons?|sols?|days?|years?|rounds?|cycles?)/)?.[1]||(effect==='freeze'?steps:wide?.lasts??1)),1,longest);
        const event={effect,name:title(effect,hit[0]),force:/harsh|severe|massive|extreme|devastat|catastroph/.test(clause)?1.45:/\b(?:mild|minor|small|weak)\b/.test(clause)?.6:1,duration};
        if(wide&&!named){untimed.push(event);continue;}
        for(let t=Math.max(1,at);t<=steps&&events.length<most;t+=Number(nth?.[1])||steps)events.push({at:t,...event});
      }
    }
  }
  // Disasters without any time spread over the run.
  untimed.forEach((e,i)=>{if(events.length<most)events.push({at:Math.max(1,Math.round(steps*(i+1)/(untimed.length+1))),...e});});
  const goal=/morale|reliable|reliability|resilien|protect|safety|habitat|surviv/.test(q)?'resilience':
    /save|wealth|reserve|profit|oxygen|food security/.test(q)?'reserves':/expand|growth|grow|populat|double/.test(q)?'growth':'balanced';
  let design;
  if(world==='city'){
    const zones=['housing','tower','clinic','factory','lab','solar','depot','park','housing'];
    const local=[[/factory|factories|manufactur|assembly line/,'factory'],[/public transit|logistics|warehouse/,'depot'],[/green|parks?/,'park'],[/hospital|clinic|patients?/,'clinic'],[/solar|power grid/,'solar'],[/research|robot|lab/,'lab']];
    local.forEach(([re,name],i)=>{if(re.test(q))zones[i]=name;});
    design={zones};
    if(/robot/.test(q))Object.assign(design,{people:'Robots',stock:'Charge',health:'Uptime',actions:['Charging','Repair','Assembly']});
    if(/patients?/.test(q))Object.assign(design,{people:'Patients',stock:'Supplies',health:'Capacity',actions:['Restocking','Scheduling','Admissions']});
  }
  const named=prompt.replace(/\b(week|season|generation|turn|round|month|day|sol|for|every) (one|two|three|four|five|six|seven|eight|nine|ten|twelve|twenty)\b/gi,
    (_,unit,n)=>unit+' '+numbers[n.toLowerCase()]);
  // “Week 5: tornado” is weather, which the evaluator already knows.
  const activities=promptScenes(named,steps,label=>patterns.some(([,re])=>re.test(label.toLowerCase())),world==='office'?null:eventful);
  return validateSpec(lengthen({world,prompt,design,...(activities.length?{activities}:{}),title:prompt.replace(quoted,'').match(/["“]([^"”]{2,44})["”]/)?.[1]||k.title,
    seed:options.seed??hashText(prompt),goal,events,...(wild?{surprises:/frequent|often|constant|prone/.test(q)?'often':'rare'}:{}),steps,people:pop?clamp(+pop[1],1,1e6):k.start,
    stock:/limited|scarce|hungry|low (?:oxygen|food|cash|forage)/.test(q)?47:/abundant|plenty|rich/.test(q)?93:k.supply,
    health:/fragile|unhappy|low morale/.test(q)?36:k.health0,pressure:/hostile|scarce|limited|struggl|harsh/.test(q)?1.2:/peaceful|abundan|gentle/.test(q)?.8:1}));
}
// “A 2-hour run” asks for playback time. Normal speed shows 800 generations an hour.
function hours(text){
  const n=text.match(/\b(\d+(?:\.\d+)?)[- ]hours? (?:long )?(?:run|experiment|simulation)\b|\b(?:run|play|last)s? (?:for )?(\d+(?:\.\d+)?) hours?\b/);
  return n?Math.round(Number(n[1]??n[2])*800):0;
}
