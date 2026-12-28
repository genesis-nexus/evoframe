import { activityName, promptScenes, schedule } from './activities.js';
import { normalizePlace } from './environment.js';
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
    demo:'A herd of 26 deer evolves in an alpine valley. A harsh winter returns every four seasons. Can the forest recover?'}
};
export const effects = ['shortage','storm','aid','freeze','stress','boom'];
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
  if(!raw||typeof raw.world!=='string'||!Object.hasOwn(packs,raw.world)) throw Error('Choose an island, office, city, orbit or wild world.');
  let world=raw.world, k=packs[world], n=Math.round(finite(raw.steps??24,2,120,'generations'));
  if(!goals.includes(raw.goal??'balanced')) throw Error('Invalid objective.');
  if(!Array.isArray(raw.events??[])||(raw.events||[]).length>120) throw Error('Invalid event list.');
  const events=(raw.events||[]).map(e=>{
    if(!e||!effects.includes(e.effect)) throw Error('Unknown event effect.');
    return {at:Math.round(finite(e.at,1,n,'event time')),effect:e.effect,name:words(e.name,48),
      duration:Math.round(finite(e.duration??1,1,120,'duration')),force:finite(e.force??1,0.1,2,'intensity')};
  }).sort((a,b)=>a.at-b.at);
  if(!Array.isArray(raw.policies??[])||(raw.policies||[]).length>6)throw Error('Expected up to six initial strategies.');
  return {world,...(raw.environment?{environment:normalizePlace(raw.environment)}:{}),...(world==='city'?{design:cityDesign(raw.design)}:{}),title:words(raw.title??k.title,46),prompt:words(raw.prompt??k.demo,1500),
    steps:n,seed:Math.round(finite(raw.seed??1,0,4294967295,'seed')),goal:raw.goal??'balanced',
    people:Math.round(finite(raw.people??k.start,1,1000000,'population')),stock:finite(raw.stock??k.supply,0,100),
    health:finite(raw.health??k.health0,0,100),pressure:finite(raw.pressure??1,0.4,2,'pressure'),
    ...(raw.activities!==undefined?{activities:schedule(raw.activities,n)}:{}),events,policies:(raw.policies??[]).map(policy)};
}
const numbers={one:1,two:2,three:3,four:4,five:5,six:6,seven:7,eight:8,nine:9,ten:10,twelve:12,twenty:20};
function inferWorld(q){
  if(/\bmars\b|\bvenus\b|planets?|\bspace\b|moon|orbit|oxygen|asteroid|martian|astronaut/.test(q)) return 'orbit';
  if(/city|cities|urban|public transit|infrastructure|factory|factories|hospital|solar|economy|traders?|robots?|districts?|warehouse|logistics|transport|manufactur|energy grid|power grid|assembly line/.test(q))return 'city';
  if(/office|studio|teams?|worker|engineer|compan(y|ies)|boss|morale|deliver|software|startup|business|manager|workplace|employee|staff|firms?|agents?\b/.test(q))return 'office';
  if(/forest|rabbit|wolf|wolves|fox|deer|herd|animal|species|birds?|wild|ecosystem|predator|forage|evolv.*prey/.test(q))return 'wild';
  return 'island';
}
export function parsePrompt(text,options={}) {
  const prompt=words(text,1500), q=prompt.toLowerCase().replace(/\b(one|two|three|four|five|six|seven|eight|nine|ten|twelve|twenty)\b/g,m=>numbers[m]);
  const world=options.world||inferWorld(q), k=packs[world];
  const pop=q.match(/\b(\d+)\s*(?:[- ]person\b|humans?|people|residents?|citizens?|robots?|traders?|patients?|drivers?|settlers?|villagers?|workers?|farmers?|crew|employees?|engineers?|deer|creatures?|colonists?|astronauts?|islanders?|agents?|rabbits?|survivors?|staff|developers?|animals?)/);
  const steps=clamp(Number(options.steps||q.match(/(?:for|over|across|simulate|run) (\d+) (?:weeks?|seasons?|generations?|sols?|days?|months?|years?|rounds?)/)?.[1]||q.replace(/\bevery \d+ generations?\b/g,'').match(/\b(\d+) generations?\b/)?.[1]||24),2,120);
  const events=[];
  const patterns=[
    ['freeze',/hiring freeze|freeze hiring|no (?:growth|hiring)|hiring ban/],
    ['shortage',/drought|famine|food shortage|oxygen leak|crop failure|blackout|power outage|client loss|recession|scarcity/],
    ['storm',/dust storm|storm|cyclone|hurricane|winter|flood|tsunami|blizzard|earthquake|wildfire/],
    ['aid',/supply ship|resupply|aid arrives|rainfall|bountiful harvest|new contract|spring bloom|investment|relief/],
    ['stress',/deadline|burnout|overwork|overtime|predator|wolves|crunch|performance reviews?/],
    ['boom',/migration wave|new recruits|baby boom|new settlers|immigration|growth spurt/]
  ];
  const eventText=q.replace(/\b(?:scene|activity|event)\s*[:=]?\s*["“][^"”]*["”]/g,'').replace(/\b(?:start(?:ing|s)? in|begin(?:ning|s)? in|during) winter\b/g,'');
  for(const clause of eventText.split(/[.;!?\n]|\b(?:then|until|and|followed by)\b/)){
    for(const [effect,re] of patterns){
      const hit=clause.match(re);
      if(!hit||/\b(?:no|without|prevent|avoid)\s+(?:(?:an?|the)\s+)?$/.test(clause.slice(0,hit.index)))continue;
      const nth=clause.match(/every (\d+)(?:st|rd|th|nd)?/);
      const at=Number(clause.match(/(?:week|season|gen(?:eration)?|sol|day|month|year|round)\s*(\d+)/)?.[1]||clause.match(/(?:on|after|at|from) (\d+)\b/)?.[1]||nth?.[1]||Math.ceil(steps*(effect==='aid'?.68:.33)));
      const end=Number(clause.match(/(?:to|through|-)\s*(?:week|season|gen(?:eration)?|sol|day|month|year|round)?\s*(\d+)/)?.[1]||0);
      const duration=clamp(end?end-at+1:Number(clause.match(/for (\d+) (?:weeks?|seasons?|sols?|days?)/)?.[1]||(effect==='freeze'?steps:1)),1,120);
      for(let t=Math.max(1,at);t<=steps&&events.length<120;t+=Number(nth?.[1])||steps){
        events.push({at:t,effect,name:hit[0][0].toUpperCase()+hit[0].slice(1),force:/harsh|severe|massive|extreme|devastat/.test(clause)?1.45:1,duration});
      }
    }
  }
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
  const activities=promptScenes(named,steps);
  return validateSpec({world,prompt,design,...(activities.length?{activities}:{}),title:prompt.replace(/\b(?:scene|activity|event)\s*[:=]?\s*["“][^"”]*["”]/gi,'').match(/["“]([^"”]{2,44})["”]/)?.[1]||k.title,
    seed:options.seed??hashText(prompt),goal,events,steps,people:pop?clamp(+pop[1],1,1e6):k.start,
    stock:/limited|scarce|hungry|low (?:oxygen|food|cash|forage)/.test(q)?47:/abundant|plenty|rich/.test(q)?93:k.supply,
    health:/fragile|unhappy|low morale/.test(q)?36:k.health0,pressure:/hostile|scarce|limited|struggl|harsh/.test(q)?1.2:/peaceful|abundan|gentle/.test(q)?.8:1});
}
