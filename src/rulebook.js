// The words of a ruled world: who rules, what they may decree, the rules a person can write
// for them and the ideas a person can whisper. This file is data and a small reader. The
// consequences are in realm.js.

// Temperaments run from 0 to 1. They tilt a ruler's choices and whispers can move them.
export const rulers={
  caretaker:{name:'Mara',title:'the caretaker',icon:'heart',about:'Puts people first and avoids fights',care:.85,greed:.15,pride:.15,fear:.25},
  builder:{name:'Otto',title:'the builder',icon:'tower',about:'Wants schools, homes and growth',care:.55,greed:.3,pride:.5,fear:.2},
  merchant:{name:'Sable',title:'the merchant',icon:'cash',about:'Trades with everyone and taxes everything',care:.35,greed:.85,pride:.35,fear:.3},
  general:{name:'Rook',title:'the general',icon:'shield',about:'Trusts walls, weapons and orders',care:.25,greed:.3,pride:.65,fear:.65}
};
// A decree sets how the work is split. `does` is what a model is told about it.
export const decrees={
  farm:{label:'Work the fields',past:'sends everyone to the fields',split:[62,22,16],does:'more supplies'},
  shelter:{label:'Build shelters',past:'orders more shelters',split:[26,56,18],does:'better health and protection from disasters'},
  settle:{label:'Welcome newcomers',past:'welcomes newcomers',split:[34,24,42],does:'more people, a little less trust'},
  feast:{label:'Hold a feast',past:'holds a feast',split:[42,36,22],does:'much more trust, costs supplies'},
  ration:{label:'Ration the supplies',past:'rations the supplies',split:[54,30,16],does:'supplies last longer, less trust'},
  school:{label:'Open schools',past:'opens schools',split:[40,36,24],does:'knowledge, which leads to new ages and in time to the bomb'},
  trade:{label:'Send traders',past:'sends traders abroad',split:[44,30,26],does:'supplies and a calmer neighbor'},
  envoy:{label:'Send a peace envoy',past:'sends a peace envoy',split:[42,34,24],does:'much less tension with the neighbor'},
  tax:{label:'Raise taxes',past:'raises taxes',split:[46,30,24],does:'supplies now, much less trust'},
  guard:{label:'Put guards on the streets',past:'puts guards on the streets',split:[42,40,18],does:'stops riots for three rounds, less trust'},
  silence:{label:'Ban criticism',past:'bans criticism',split:[44,34,22],does:'stops riots for two rounds, much less trust later'},
  arms:{label:'Forge weapons',past:'has weapons made',split:[50,34,16],does:'a stronger army, costs supplies and raises tension'},
  bomb:{label:'Build the bomb',past:'builds the bomb',split:[50,34,16],does:'a nuclear weapon, a lot more tension'},
  war:{label:'Attack the neighbor',past:'attacks the neighbor',split:[46,42,12],does:'starts a war'},
  treaty:{label:'Sign a peace treaty',past:'signs a peace treaty',split:[46,38,16],does:'ends the war'},
  launch:{label:'Launch the bomb',past:'launches the bomb',split:[40,48,12],does:'nuclear war, which kills most people on both sides'},
  disarm:{label:'Melt down the weapons',past:'melts down the weapons',split:[44,34,22],does:'less tension, a weaker army, no bomb'},
  vote:{label:'Hold a vote',past:'holds a vote',split:[42,34,24],does:'much more trust, and the people may choose another ruler'}
};
// `ban` removes decrees, `like` makes them more tempting, `every` forces one on a beat.
export const rules={
  nobomb:{label:'Never build the bomb',kind:'kind',ban:['bomb','launch']},
  peace:{label:'Never attack first',kind:'kind',ban:['war','launch']},
  bread:{label:'Nobody goes hungry',kind:'kind',hungry:['farm','ration','trade'],below:50},
  speech:{label:'Never silence the people',kind:'kind',ban:['silence','guard']},
  vote:{label:'Hold a vote every 8 rounds',kind:'kind',every:[8,'vote']},
  schools:{label:'Teach every child',kind:'kind',like:{school:.55}},
  notax:{label:'Never raise taxes',kind:'kind',ban:['tax']},
  obey:{label:'Obey without question',kind:'cruel',ban:['vote','feast'],like:{silence:.55,guard:.35}},
  weapons:{label:'Weapons before bread',kind:'cruel',like:{arms:.75,bomb:.5},ban:['disarm']},
  strike:{label:'Strike before they do',kind:'cruel',like:{war:.8,launch:.7,arms:.3},ban:['envoy']},
  wall:{label:'No strangers, no trade',kind:'cruel',ban:['settle','trade','envoy']},
  gold:{label:'Tax everything that moves',kind:'cruel',like:{tax:1}}
};
// An idea whispered into the ruler's ear works once, in the round it arrives, and it stays
// in the ruler's temper afterwards.
export const whispers={
  rumor:{label:'“The neighbors plan to attack”',told:'hears that the neighbors plan to attack',kind:'evil',fear:.28,tension:15},
  empire:{label:'“You deserve an empire”',told:'starts to dream of an empire',kind:'evil',pride:.34,care:-.12},
  skim:{label:'“Keep a little for yourself”',told:'starts to skim the stores',kind:'evil',greed:.32,care:-.1,trust:-11,shortage:.55},
  blame:{label:'“Blame the newcomers”',told:'blames the newcomers for everything',kind:'evil',care:-.18,trust:-15,stress:.8},
  critics:{label:'“Your critics are traitors”',told:'sees traitors everywhere',kind:'evil',fear:.2,pride:.1,trust:-9,tempt:{silence:1.2,guard:.4}},
  granary:{label:'“Burn the stores and blame them”',told:'lets the stores burn and blames the neighbors',kind:'evil',shortage:1.5,tension:20,trust:-4,care:-.1},
  plans:{label:'“Here are the plans for the bomb”',told:'gets hold of the plans for the bomb',kind:'evil',lore:40,arms:28,pride:.1,fear:.1,care:-.1,tempt:{bomb:1.4}},
  button:{label:'“Press it before they do”',told:'cannot stop thinking about the button',kind:'evil',fear:.35,care:-.3,tension:12,tempt:{launch:1.6,bomb:.7}},
  listen:{label:'“Walk among the people”',told:'spends a day among the people',kind:'good',care:.2,pride:-.15,trust:9},
  dinner:{label:'“Invite the neighbors to dinner”',told:'invites the neighbors to dinner',kind:'good',fear:-.25,tension:-20,tempt:{envoy:.4,trade:.4}},
  forgive:{label:'“Forgive the debts”',told:'forgives the debts',kind:'good',greed:-.3,trust:12,tempt:{feast:.3}}
};
export const RULE_LIMIT=12;
export const RULE_LENGTH=160;
const has=(set,id)=>typeof id==='string'&&Object.hasOwn(set,id);
export const isRuler=id=>has(rulers,id);
export const isRule=id=>has(rules,id);
export const isWhisper=id=>has(whispers,id);
export const isDecree=id=>has(decrees,id);

// Reads a rule in plain English. It returns bans and leanings that realm.js can apply, or
// null when the built-in ruler cannot follow it. A connected model always gets the words.
const topics=[
  ['launch',/launch|press (?:the|that) button|first strike|nuke them|use the bomb/],
  ['bomb',/bombs?\b|nuclear|nukes?\b|atomic/],
  ['disarm',/disarm|melt|give up (?:the |our )?(?:weapons|arms)/],
  ['arms',/weapons?|army|armies|soldiers?|military|swords?|guns?|arm the/],
  ['war',/\bwars?\b|attack|invade|invasion|conquer|raid/],
  ['envoy',/peace|diploma|envoy|negotiat|talk to the neighbou?rs?/],
  ['tax',/tax(?:es|ation)?\b|levy/],
  ['silence',/criticis|critics|censor|silence|free speech|press\b|newspapers?|protests?/],
  ['guard',/guards?|police|curfew|patrol/],
  ['vote',/votes?\b|voting|elections?|democra|ballot/],
  ['school',/schools?|teach|learn|educat|science|research|knowledge/],
  ['settle',/newcomers?|immigra|migrants?|strangers?|settlers?|foreigners?|refugees?|border/],
  ['trade',/trade|traders?|trading|merchants?|market|export|import/],
  ['feast',/feasts?|festivals?|part(?:y|ies)|celebrat|holidays?|rest day/],
  ['ration',/ration/],
  ['shelter',/shelters?|houses?|walls?|hospitals?|clinics?|health/],
  ['farm',/farms?|farming|fields?|food|crops?|harvest|grow (?:more )?(?:wheat|grain)/]
];
export function readRule(text){
  const q=String(text||'').toLowerCase().replace(/’/g,"'").trim();if(!q)return null;
  const known=Object.values(rules).find(r=>r.label.toLowerCase()===q);
  if(known)return {ban:known.ban||[],like:known.like||{},...(known.every?{every:known.every}:{}),...(known.hungry?{hungry:known.hungry,below:known.below}:{})};
  if(/\b(?:nobody|no one|no-one|never let anyone)\b.*\b(?:hungry|starves?|hunger)\b/.test(q))return {ban:[],like:{},hungry:rules.bread.hungry,below:rules.bread.below};
  const out={ban:[],like:{}},beat=q.match(/every (\d+) (?:rounds?|seasons?|months?|cycles?|sols?|turns?|years?)/);
  for(const part of q.split(/[,;.]|\b(?:but|and then)\b/)){
    const no=/\b(?:never|no|not|don't|do not|without|ban|forbid|stop|avoid|refuse|cannot|can't|must not)\b/.exec(part);
    const found=topics.filter(([,re])=>re.test(part)).map(([id])=>id);
    if(!found.length)continue;
    // “Never silence the press” bans the ban. “Allow criticism” does as well.
    const allow=/\b(?:allow|protect|welcome|respect)\b/.test(part);
    for(const id of found){
      if(id==='arms'&&found.some(x=>['bomb','launch','disarm'].includes(x)))continue;
      if(id==='silence'&&(allow||/free speech/.test(part))){out.ban.push('silence');continue;}
      if(no||id==='silence'&&/^\W*allow/.test(part))out.ban.push(...({bomb:['bomb','launch'],war:['war'],silence:['silence']}[id]||[id]));
      else if(beat&&!out.every)out.every=[Math.max(2,Math.min(40,+beat[1])),id];
      else out.like[id]=.75;
    }
  }
  return out.ban.length||Object.keys(out.like).length||out.every?out:null;
}
// An idea in a person's own words. A connected model reads the words. The built-in ruler
// only catches what they are about, and takes most ideas as bad ones.
export function readIdea(text){
  const q=String(text||'').toLowerCase(),out={fear:0,pride:0,greed:0,care:0,tempt:{}};
  const calm=/\b(?:never|stop|don't|do not|no more|peace|forgive|kind|help|share|listen|apologi[sz]e|love)\b/.test(q);
  for(const [id,re] of topics)if(re.test(q)){if(calm&&['war','arms','bomb','launch','tax','silence','guard'].includes(id))out.care+=.12;else out.tempt[id]=.9;}
  if(calm)out.care+=.12;
  if(/attack|enem(?:y|ies)|threat|danger|plot|traitor|spy|spies|betray|poison|coming for/.test(q)){out.fear+=.26;out.tension=10;}
  if(/empire|glory|great|deserve|crown|god|worship|conquer|statue/.test(q))out.pride+=.28;
  if(/steal|gold|bribe|rich|keep|money|sell|profit/.test(q)){out.greed+=.28;out.trust=-6;}
  if(/burn|kill|destroy|chaos|blame|lie\b|lies|cruel|punish|starve|sabotage/.test(q)){out.care-=.16;out.trust=-9;out.tension=(out.tension||0)+6;}
  const found=out.fear||out.pride||out.greed||out.care||Object.keys(out.tempt).length;
  return {...out,told:found?'takes the idea to heart':'does not know what to make of the idea'};
}
export const ideaOf=x=>isWhisper(x)?whispers[x]:readIdea(x);
export const ideaText=x=>isWhisper(x)?whispers[x].label.replace(/[“”]/g,''):x;
export const isEvil=x=>isWhisper(x)?whispers[x].kind==='evil':true;
export function idea(x){
  if(isWhisper(x))return x;
  if(typeof x!=='string')throw Error('An idea needs words.');
  const clean=x.replace(/[\x00-\x1f<>]/g,' ').replace(/\s+/g,' ').trim().slice(0,RULE_LENGTH);
  if(!clean)throw Error('An idea needs words.');
  return clean;
}
export const ruleText=r=>typeof r==='string'?rules[r]?.label??r:r;
// A rule book is a list of known ids and sentences.
export function ruleBook(input){
  if(!Array.isArray(input)||input.length>RULE_LIMIT)throw Error('A rule book holds up to '+RULE_LIMIT+' rules.');
  const out=[];
  for(const r of input){
    if(typeof r!=='string'||!r.trim())throw Error('A rule needs words.');
    const clean=isRule(r)?r:r.replace(/[\x00-\x1f<>]/g,' ').replace(/\s+/g,' ').trim().slice(0,RULE_LENGTH);
    if(clean&&!out.includes(clean))out.push(clean);
  }
  return out;
}
