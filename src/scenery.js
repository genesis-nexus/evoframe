import { isThing, PARTS, recipe, shape, shapes, thingOf, things as allThings } from './things.js';

// `scenario.js` reads scenes, so this file keeps to itself what both need.
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
const hashText=s=>{let h=2166136261;for(const ch of s)h=Math.imul(h^ch.charCodeAt(0),16777619);return h>>>0;};

// The scene of an event: who does what, with which things, where. A connected AI writes one
// for what it makes happen; for everything else the words of the event are read here. A scene
// is only a picture. It never changes a number of the run.
//   {"place":"shore","people":[{"who":"guards","count":3,"doing":"guard","at":"left"}],
//    "things":[{"what":"well","count":1,"at":"center","state":"burning"}],"effects":["smoke"]}
// A thing that the catalogue lacks can bring its own "parts" (see things.js).

// ---- What people can be. `look` is an outfit of web/cast.js, `coat` a color.
export const folk={
  villagers:{look:'village',words:'people person villager citizen resident crowd everyone everybody family families neighbor man men woman women settler commuter folk worker_ant audience public'},
  children:{look:'child',words:'child kid kids boy girl pupil student baby'},
  guards:{look:'guard',words:'guard soldier army troop troops police knight sentry watchman warrior patrol militia'},
  builders:{look:'worker',words:'builder worker carpenter miner mason engineer mechanic smith blacksmith laborer crew technician'},
  farmers:{look:'farmer',words:'farmer gardener shepherd fisherman fishermen fisher baker cook miller'},
  traders:{look:'trader',words:'trader merchant seller shopkeeper banker collector buyer peddler'},
  leaders:{look:'leader',words:'leader ruler mayor king queen president minister general captain judge governor mara otto sable rook boss chief'},
  strangers:{look:'stranger',words:'stranger visitor envoy traveler traveller diplomat messenger refugee newcomer ambassador guest foreigner'},
  raiders:{look:'raider',words:'raider pirate thief thieves bandit robber rebel enemy enemies attacker invader spy spies smuggler outlaw'},
  protesters:{look:'worn',words:'protester rioter mob striker marcher demonstrator critic'},
  doctors:{look:'doctor',words:'doctor nurse healer medic scientist scholar inventor professor teacher vet'},
  elders:{look:'elder',words:'elder priest monk grandmother grandfather wise sage'},
  musicians:{look:'player',words:'musician singer dancer actor band artist clown poet drummer performer player juggler choir'}
};
// ---- What they can do.
export const deeds={
  stand:'wait watch stare stay gather listen queue wonder look',
  talk:'talk whisper gossip chat ask greet discuss negotiate meet agree plan laugh complain',
  argue:'argue fight quarrel shout protest attack riot accuse refuse clash duel threaten raid demand',
  cheer:'cheer celebrate dance sing party applaud clap win rejoice play wave parade festival',
  speak:'speak announce teach preach present read explain order proclaim declare command promise lecture perform warn',
  walk:'walk march patrol arrive leave return enter follow travel visit wander go come board sail',
  run:'run flee escape chase rush hurry panic',
  carry:'carry bring steal load haul deliver take fetch move unload pack smuggle collect loot',
  build:'build repair hammer forge make mend construct fix raise assemble break smash destroy invent chop',
  dig:'dig plant harvest farm weed pick bury sow search clean milk tend',
  eat:'eat drink dine feast cook taste share feed',
  rest:'rest sit sleep relax lie camp',
  hide:'hide huddle shelter tremble fear crouch shiver freeze',
  kneel:'kneel pray mourn bow beg weep cry grieve surrender worship',
  reach:'touch sort paint write draw vote hang study test inspect measure lock open close sign count',
  guard:'guard protect defend block seal watch_over'
};
// ---- What fills the air, and what can be the matter with a thing.
export const effects={fire:'fire flame flames blaze inferno ablaze',smoke:'smoke fumes steam ash fog',sparks:'spark sparks lightning electric',fireworks:'firework fireworks',confetti:'confetti petals ribbons streamers',dust:'dust sand rubble collapse',splash:'splash wave waves flood leak',stars:'magic glow glowing sparkle shine'};
export const states={burning:'burn burned burnt burning burns alight',broken:'broken broke breaks collapse collapsed fallen wrecked ruined sunken sinking sinks cracked tilts',big:'big huge giant great enormous tall vast',small:'small tiny little miniature',floating:'floating flying hovering floats flies'};
export const spots=['left','center','right','behind','front'];
// ---- Where. Each world maps these to a patch of its ground (web/tableau.js).
export const places={square:'square street town village market center plaza city church road',shore:'shore beach coast sea seaside harbor harbour dock docks pier port water river bay lake island',field:'field fields farm meadow garden orchard wheat pasture greenhouse',hill:'hill mountain cliff cave forest woods wood border edge outskirts ridge crater'};

const table=(o,f=x=>x)=>{const m=new Map();for(const [k,v] of Object.entries(o)){m.set(k,k);for(const w of f(v).split(' '))if(w&&!m.has(w))m.set(w,k);}return m;};
const peopleOf=table(folk,v=>v.words),deedsOf=table(deeds),effectsOf=table(effects),statesOf=table(states),placesOf=table(places);
const irregular={men:'man',women:'woman',stole:'steal',stolen:'steal',took:'take',taken:'take',brought:'bring',built:'build',made:'make',fled:'flee',ran:'run',sang:'sing',sat:'sit',slept:'sleep',hid:'hide',ate:'eat',drank:'drink',dug:'dig',fought:'fight',left_:'leave',went:'go',came:'come',wept:'weep',broke:'break',met:'meet',won:'win',spoke:'speak',taught:'teach',wrote:'write',hung:'hang',held:'carry',fell:'break',lit:'light',children:'child'};
// The forms that a word may be listed under: "carries", "carried" and "carrying" are "carry".
const forms=w=>[w,irregular[w],w.replace(/ies$/,'y'),w.replace(/ied$/,'y'),w.replace(/es$/,''),w.replace(/s$/,''),w.replace(/ed$/,''),w.replace(/ed$/,'e'),w.replace(/d$/,''),w.replace(/ing$/,''),w.replace(/ing$/,'e'),w.replace(/(.)\1ing$/,'$1'),w.replace(/(.)\1ed$/,'$1')].filter(Boolean);
const look=(map,w)=>{for(const f of forms(w))if(map.has(f))return map.get(f);return null;};
const last=(map,text)=>{const s=String(text||'').toLowerCase().trim();if(map.has(s))return map.get(s);for(const w of s.split(/[^a-z]+/).filter(Boolean).reverse()){const hit=look(map,w);if(hit)return hit;}return null;};
export const whoOf=x=>last(peopleOf,x),deedOf=x=>last(deedsOf,x),effectOf=x=>last(effectsOf,x),stateOf=x=>last(statesOf,x),placeOf=x=>last(placesOf,x);

// ---- Bounds ---------------------------------------------------------------
const GROUPS=4,THINGS=5,AIR=3,NAME=32;
const word=x=>typeof x==='string'?x.toLowerCase().replace(/[^\p{L}\p{N}' -]/gu,' ').replace(/\s+/g,' ').trim().slice(0,NAME):'';
const count=(n,most)=>Number.isFinite(+n)?Math.round(clamp(+n,1,most)):1;
// What a model or a file sent, kept within bounds, or null when nothing in it can be used.
// Names that the catalogue doesn't know stay as they were written, so that the score can say
// what is missing. The result reads back as itself.
export function sceneOf(raw){
  if(!raw||typeof raw!=='object'||Array.isArray(raw))return null;
  const list=(x,n)=>Array.isArray(x)?x.slice(0,n):[],at=x=>spots.includes(x)?{at:x}:{},out={};
  const place=word(raw.place);if(place)out.place=place;
  const people=list(raw.people,GROUPS).map(p=>{const who=word(p?.who),doing=word(p?.doing);return who||doing?{who:who||'villagers',count:count(p.count,8),doing:doing||'stand',...at(p.at)}:null;}).filter(Boolean);
  const things=list(raw.things,THINGS).map(t=>{const what=word(typeof t==='string'?t:t?.what);if(!what)return null;const state=word(t.state),parts=Array.isArray(t.parts)&&!thingOf(what)?t.parts.slice(0,PARTS).filter(p=>shape(p)).map(p=>p.trim().replace(/\s+/g,' ')):[];return {what,count:count(t.count,4),...at(t.at),...(state?{state}:{}),...(parts.length&&shapes(parts)?{parts}:{})};}).filter(Boolean);
  const air=[...new Set(list(raw.effects,AIR).map(word).filter(Boolean))];
  if(people.length)out.people=people;if(things.length)out.things=things;if(air.length)out.effects=air;
  return people.length||things.length||air.length?out:null;
}
// ---- Reading plain words --------------------------------------------------
const numbers={a:1,an:1,one:1,two:2,three:3,four:4,five:5,six:6,seven:7,eight:8,few:3,several:4,many:6,some:3,dozen:8,hundreds:8,thousands:8,both:2};
// Words that name a thing but seldom mean one in a headline.
const loose=new Set(['light','catch','lesson','time','box','boxes','board','map','goods','signal','panel','panels','bed','gun','mast','store','camp','trial','court','paper','papers','band','order','orders','share','make','makes','take','takes','go','goes','come','comes','look','looks','play','stay','stays','great','light','close','plan','plans','open','leave','leaves','move','moves','water','wave','waves','general','wood','raise','raises','draw','count','sign','signs','test','party','band','wise','center','patrol','watch']);
// A scene from the words of an event, such as "Pirates raid the harbor and burn two boats".
// Returns null when the words name nothing that can be drawn.
export function readScene(text){
  const tokens=String(text||'').toLowerCase().replace(/[’']s\b/g,'').match(/[a-z]+|\d+/g)||[],people=[],things=[],air=new Set();let place='',n=0,pending='',doing='';
  for(const [i,w] of tokens.entries()){
    if(/^\d+$/.test(w)){n=Number(w);continue;}if(numbers[w]){n=numbers[w];continue;}
    const who=look(peopleOf,w),deed=look(deedsOf,w),thing=loose.has(w)?null:thingOf(w),state=look(statesOf,w),effect=look(effectsOf,w),where=look(placesOf,w),plural=/(?:s|men|children|people)$/.test(w);
    if(state==='burning'||effect==='fire'){const after=tokens.slice(i+1).some(x=>!loose.has(x)&&thingOf(x)),of=things.at(-1);if(state&&of&&!after){if(!['torch','campfire'].includes(of.what))of.state='burning';}else pending='burning';if(!state)air.add('fire');n=0;continue;}
    // "general" and "band" are people only after "the" or "a".
    if(who&&!(w==='general'&&tokens[i-1]!=='the')){const known=people.find(p=>p.who===who);if(!known)people.push({who,count:count(/^(?:crowd|army|mob|audience|family|police|everyone|everybody)$/.test(w)?5:n||(plural?4:1),8),doing:doing||''});doing='';n=0;continue;}
    if(thing){const known=things.find(t=>t.what===thing);if(!known)things.push({what:thing,count:count(n||(plural&&!/ss$/.test(w)&&thing!=='stairs'?2:1),4),...(pending?{state:pending}:{})});pending='';n=0;if(where&&!place)place=where;continue;}
    if(state){pending=state;continue;}
    if(effect)air.add(effect);
    if(where&&!place)place=where;
    if(deed){const p=people.at(-1);if(p&&!p.doing)p.doing=deed;else if(!people.length)doing=deed;}
    n=0;
  }
  if(pending==='burning'&&!things.length)air.add('fire');
  if(!people.length&&!things.length&&!air.size&&!doing)return null;
  if(!people.length&&(doing||things.length))people.push({who:'villagers',count:3,doing:doing||(things.some(t=>t.state==='burning')?'run':'stand')});
  for(const p of people)p.doing||='stand';
  return sceneOf({place,people,things:things.slice(0,THINGS),effects:[...air].slice(0,AIR)});
}
// Things that the words name and the catalogue lacks: what follows "a", "the" or a number, up
// to the next verb or preposition, when none of it is known.
const little=new Set('is are was were be been am has have had do does did will would can could may might must shall not no nor so if as at by for from in into of off on onto out over per than that this these those to under until up upon via with without within and or but while when where who whom whose which what why how it its he she they we you i me us them his her their our your my all any each every other same such only own just very too more most less least first second third last next new old early late great little long short good bad better best whole half again still yet soon now then here there down away back between across around against through during before after about behind along toward near one two three four five six seven eight nine ten few several many some way ways thing things reason night day days week weeks month months year years round rounds season seasons morning evening noon monday tuesday wednesday thursday friday saturday sunday rest end start start kind sort lot deal turn turns idea shape side middle front left right center top bottom storm storms wind rain flood drought sun sky word words name names question answer hope luck fear trust peace war help care get gets got ends send sends sent beside above below inside outside passes starts keeps blames salute gives gave shows'.split(' '));
const opener=/^(?:a|an|the|their|its|his|her|our|your|my|two|three|four|five|six|seven|eight|every|each|some)$/;
export function unknownIn(text){
  const tokens=String(text||'').toLowerCase().replace(/[’']s\b/g,'').match(/[a-z]+(?:-[a-z]+)?|[.,;:!?]/g)||[],out=new Set(),known=w=>look(peopleOf,w)||thingOf(w)||look(effectsOf,w)||look(placesOf,w)||look(statesOf,w);
  for(const [i,w] of tokens.entries()){
    if(!opener.test(w))continue;let name='';
    for(const x of tokens.slice(i+1,i+5)){if(known(x)){name='';break;}if(/[.,;:!?]/.test(x)||opener.test(x))break;if(little.has(x)){if(name)break;continue;}if(look(deedsOf,x))break;name=x;}
    if(name.length>2)out.add(name);
  }
  return [...out].slice(0,3);
}
// ---- What can be drawn of it, and how much that is --------------------------
// Each part that was asked for counts once: 1 when it is drawn as asked, ½ when something
// close stands in for it and 0 when it is missing. Parts of the event's own words that the
// scene leaves out count as missing too, so a poor scene can't score well.
export function cast(scene,text=''){
  const report=[],note=(name,drawn,as)=>report.push({name,drawn,...(as?{as}:{})}),people=[],things=[],air=[];
  for(const p of scene?.people||[]){
    const who=whoOf(p.who),doing=deedOf(p.doing);people.push({...p,who:who||'villagers',doing:doing||'stand'});
    note(p.who,who?1:.5,who?'':'villagers');if(p.doing!=='stand')note(p.doing,doing?1:.5,doing?'':'stand');
  }
  for(const t of scene?.things||[]){
    const name=thingOf(t.what),made=name?recipe(name):t.parts?shapes(t.parts):null,state=t.state?stateOf(t.state):null;
    if(made)things.push({...t,name:name||t.what,made,own:!name,state});note(t.what,made?1:0);if(t.state&&made)note(t.state,state?1:0);
  }
  for(const e of scene?.effects||[]){const id=effectOf(e);if(id)air.push(id);note(e,id?1:0);}
  const place=scene?.place?placeOf(scene.place):null;if(scene?.place)note(scene.place,place?1:.5,place?'':'open ground');
  const heard=text?readScene(text):null,has=(list,x)=>list.some(y=>y===x);
  for(const t of heard?.things||[])if(!has(things.map(x=>x.name),t.what)&&!has((scene?.things||[]).map(x=>x.what),t.what))note(t.what,0);
  // A role that the scene tells differently, like a thief shown as a stranger, is half right.
  const spare=people.filter(x=>!has((heard?.people||[]).map(y=>y.who),x.who)).map(x=>x.who);
  for(const p of heard?.people||[])if(p.who!=='villagers'&&!has(people.map(x=>x.who),p.who)){const as=spare.shift();note(p.who,as?.5:0,as);}
  for(const w of unknownIn(text))if(!things.some(t=>t.name===w)&&!(scene?.things||[]).some(t=>t.what.includes(w))&&!(scene?.people||[]).some(p=>p.who.includes(w)))note(w,0);
  const score=report.length?Math.round(100*report.reduce((n,r)=>n+r.drawn,0)/report.length):0;
  return {people,things,air,place:place||'square',report,score};
}
export const missingFrom=found=>found.report.filter(r=>!r.drawn).map(r=>r.name);

// ---- What the built-in ruler's decrees look like ----------------------------
const P=(who,count,doing,at)=>({who,count,doing,...(at?{at}:{})}),T=(what,count=1,at,state)=>({what,count,...(at?{at}:{}),...(state?{state}:{})});
export const decreeScenes={
  farm:{place:'field',people:[P('farmers',4,'dig'),P('children',1,'carry')],things:[T('hay',2),T('cart'),T('flower',2)]},
  shelter:{people:[P('builders',4,'build')],things:[T('house'),T('ladder'),T('stump')]},
  settle:{people:[P('strangers',4,'walk'),P('leaders',1,'talk')],things:[T('gate'),T('cart')]},
  feast:{people:[P('villagers',6,'eat'),P('musicians',2,'cheer')],things:[T('table',2),T('bunting'),T('drum')]},
  ration:{people:[P('villagers',4,'stand'),P('guards',2,'guard')],things:[T('sack',2),T('barrel',2),T('sign')]},
  school:{people:[P('children',5,'stand'),P('doctors',1,'speak')],things:[T('blackboard'),T('book')]},
  trade:{place:'shore',people:[P('traders',3,'carry'),P('strangers',2,'talk')],things:[T('boat'),T('crate',2),T('market')]},
  envoy:{people:[P('leaders',1,'talk'),P('strangers',2,'talk')],things:[T('letter'),T('flag',2)]},
  tax:{people:[P('villagers',4,'stand'),P('traders',1,'reach'),P('guards',2,'guard')],things:[T('chest'),T('scales')]},
  guard:{people:[P('guards',5,'walk'),P('villagers',2,'hide')],things:[T('tower'),T('torch',2)]},
  silence:{people:[P('guards',2,'guard'),P('villagers',3,'stand')],things:[T('sign'),T('lock')]},
  arms:{people:[P('builders',3,'build'),P('guards',2,'stand')],things:[T('anvil'),T('weapon',2)],effects:['sparks']},
  bomb:{people:[P('doctors',3,'reach'),P('guards',2,'guard')],things:[T('bomb'),T('crate')]},
  war:{people:[P('guards',4,'argue'),P('raiders',4,'argue')],things:[T('cannon'),T('wall')],effects:['smoke']},
  treaty:{people:[P('leaders',2,'talk'),P('villagers',3,'cheer')],things:[T('letter'),T('flag',2)],effects:['confetti']},
  launch:{people:[P('leaders',1,'stand'),P('villagers',4,'run')],things:[T('rocket')],effects:['fire','smoke']},
  disarm:{people:[P('builders',3,'build'),P('villagers',2,'cheer')],things:[T('campfire'),T('weapon',1,undefined,'broken'),T('cannon',1,undefined,'broken')]},
  vote:{people:[P('villagers',5,'reach'),P('leaders',1,'speak')],things:[T('ballot'),T('sign')]}
};
const riots={people:[P('protesters',5,'argue'),P('guards',2,'guard')],things:[T('wall'),T('torch',2)],effects:['fire','smoke']},fallen={people:[P('protesters',4,'cheer')],things:[T('throne',1,'center','broken'),T('flag')],effects:['dust']};
// The scene of a frame and the words that it stands for. The AI's own scene comes first, then
// a named event of the run, then what the decree looks like.
// Whether words tell of somebody doing something, or of something happening to a thing.
export function eventful(text){const s=readScene(text);return !!s&&(!!s.people?.some(p=>p.doing&&p.who)||!!s.things?.some(t=>t.state));}
export function sceneAt(frame){
  // An event that somebody described with a picture shows when it starts.
  const told=frame?.events?.find(e=>e.scene&&e.at===frame.t);if(told)return {scene:told.scene,text:told.says||told.name,by:told.by||'words'};
  const r=frame?.realm,lead=frame?.journal?.[0];
  if(r&&frame.t>0){
    const own=r.by==='model'?r.scene:null,headline=r.by==='model'?r.asked?.twist?.headline||'':'';
    if(own)return {scene:own,text:headline,by:'model'};
    if(r.news?.includes('The government falls.'))return {scene:fallen,text:'',by:'rules'};
    if(r.news?.includes('Riots break out.'))return {scene:riots,text:'',by:'rules'};
    const read=headline?readScene(headline):null;if(read?.things)return {scene:read,text:headline,by:'words'};
    return r.decree?{scene:decreeScenes[r.decree],text:'',by:'rules'}:null;
  }
  if(!r&&lead&&['agent','schedule'].includes(lead.origin)&&lead.kind==='custom'){const scene=readScene(lead.name);return scene?.things||scene?.effects?{scene,text:lead.name,by:'words'}:null;}
  return null;
}
// ---- Who stands where ------------------------------------------------------
// Metres on the ground: x to the right, y toward the viewer. The first thing is the subject
// and stands in the middle. People stand to its sides, so that nobody hides it.
const side={left:-1,right:1};
export function layout(found,seed=1){
  const pieces=[],actors=[];let L=0,R=0,turn=0,core=null;
  const grown=t=>t.state==='big'?1.7:t.state==='small'?.6:1;
  const copies=found.things.flatMap(t=>Array.from({length:t.count},(_,i)=>({t,i}))).slice(0,9);
  for(const {t,i} of copies){
    const k=grown(t),wide=t.made.wide*k,deep=t.made.deep*k,tall=t.made.tall*k,big=wide>1.6||tall>2.1;let x,y=big?-1.5-deep*.6:-.5-deep*.4;
    if(!core){x=t.at==='left'?-2.2:t.at==='right'?2.2:0;core={x,y,wide,deep};L=x-wide;R=x+wide;}
    else if(t.at==='front'||t.at==='behind'){x=(i-(t.count-1)/2)*(wide*2+.4)+core.x;y=t.at==='front'?1.9:-3.2-deep;}
    else{const s=side[t.at]||(turn++%2?-1:1);if(s>0){x=R+.55+wide;R=x+wide;}else{x=L-.55-wide;L=x-wide;}y+=(hashText(t.name+i)%7-3)*.06;}
    pieces.push({name:t.name,parts:t.own?t.parts:null,x,y,size:k,angle:big?0:((hashText(t.name+seed+i)%9)-4)*.05,state:t.state,wide,deep,tall});
  }
  core||={x:0,y:-.4,wide:.3,deep:.3};
  const room=[0,0],put=(g,i,x,y,face,more={})=>actors.push({who:g.who,i,x,y,face,doing:g.doing,...more});
  // The people of a group stand in rows of two or three beside the subject.
  found.people.forEach((g,j)=>{
    const s=side[g.at]||(j%2?1:-1),n=Math.min(g.count,j>1?4:8),out=room[s>0?1:0],alone=found.people.length===1,opposite=found.people.length>1;
    if(['walk','run','carry'].includes(g.doing)){for(let i=0;i<n;i++)put(g,i,0,1.05+j*.55+(i%2)*.35,[s>0?-1:1,0],{path:{way:s>0?-1:1,offset:i*1.05+(i%3)*.2,speed:g.doing==='run'?1.9:1}});return;}
    const near=core.wide+.62;
    for(let i=0;i<n;i++){
      const e=alone?(i%2?1:-1):s,k=alone?i>>1:i,col=Math.floor(k/2),row=k%2;let x=core.x+e*(near+(alone?0:out*.8)+col*.78),y=core.y+core.deep*.4+.5+row*.8+(col%2)*.18,face=[core.x-x,core.y-y+.15];
      if(g.doing==='guard'){x=core.x+(i%2?1:-1)*(core.wide+.45+(i>>1)*.8);y=core.y+core.deep+.35;face=[(i%2?1:-1)*.25,1];}
      else if(g.doing==='speak'&&i===0){x=core.x+(alone?0:s*.5)+(core.wide<.9?s*(core.wide+.35):0);y=core.y+core.deep+.5;face=[-s*.35,1];}
      else if(g.doing==='argue'&&!opposite){const p=i>>1;x=core.x+(i%2?.55:-.55)+(p-(Math.ceil(n/2)-1)/2)*2.1;y=core.y+core.deep+1.15+(p%2)*.5;face=[i%2?-1:1,0];}
      else if(g.doing==='argue'){x=core.x+s*(.75+col*.8);y=core.y+core.deep+1+row*.85;face=[-s,0];}
      else if(g.doing==='eat'){x=core.x+(k-(Math.ceil(n/2)-1)/2)*.85*(alone?1:1);const b=i%2;x=core.x+((i>>1)-(Math.ceil(n/2)-1)/2)*.85;y=core.y+(b?1:-1)*(Math.min(core.deep,.6)+.55);face=[0,b?-1:1];}
      else if(['kneel','rest','hide'].includes(g.doing)){x=core.x+e*(near*.7+col*.85);y=core.y+core.deep+1+row*.75;face=[(core.x-x)*.8,core.y-y];}
      else if(['build','dig','reach'].includes(g.doing)){x=core.x+e*(core.wide*.55+.5+col*.95);y=core.y+core.deep+.42+row*.85;face=[(core.x-x)*.8,-1];}
      put(g,i,x,y,face);
    }
    room[s>0?1:0]+=Math.ceil(n/2);
  });
  // Nobody stands inside anybody else or inside a thing.
  for(let pass=0;pass<6;pass++)for(const [i,a] of actors.entries()){
    if(a.path)continue;
    for(const b of actors.slice(0,i)){if(b.path)continue;const dx=a.x-b.x,dy=a.y-b.y,d=Math.hypot(dx,dy);if(d<.62){const m=(.62-d)/2+.01,ux=d?dx/d:.8,uy=d?dy/d:.6;a.x+=ux*m;a.y+=uy*m;b.x-=ux*m;b.y-=uy*m;}}
    for(const p of pieces){const w=p.wide+.28,h=p.deep+.26,dx=a.x-p.x,dy=a.y-p.y;if(Math.abs(dx)<w&&Math.abs(dy)<h){if(h-Math.abs(dy)<w-Math.abs(dx)||dy>0)a.y=p.y+h+.02;else a.x=p.x+Math.sign(dx||1)*(w+.02);}}
  }
  const reach=Math.min(9,Math.max(2.6,...pieces.map(p=>Math.abs(p.x)+p.wide),...actors.map(a=>a.path?0:Math.abs(a.x)+.4))),top=Math.max(1.9,...pieces.map(p=>p.tall));
  return {pieces,actors,core,reach,top};
}
// ---- What a model may use ----------------------------------------------------
export const vocabulary=(more=[])=>({who:Object.keys(folk),doing:Object.keys(deeds),things:[...listThings(),...more],effects:Object.keys(effects),state:Object.keys(states),place:Object.keys(places)});

const listThings=()=>[...allThings.keys()];
export { isThing };
