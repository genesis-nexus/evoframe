// Reads what a short action asks people to do, such as "Triage the backlog" or "Raise the
// storm walls". It only picks a picture for the action. It never changes the experiment.
const small=/^(?:the|a|an|all|our|your|their|every|each|everyone|everybody|whole|crews?|staff|teams?|people|engineers?|workers?|villagers?|settlers?|citizens?|residents?|wardens?|volunteers?|we|to|and|or|with|for|of|on|in|at|by|from|into|up|out|then|before|after|this|that|week|weekly|daily|day|days|now|today|together|again|more|new|open|run|hold|keep|start|make|get|do|have|set|go|let|help|as|its|it|is|are|be|no|not|one|two|three|next|last|first|until|while|through|during)$/;
// Words that name an intent, then words that only hint at it. A star accepts any ending.
const shared={
  pair:['pair* budd* mentor* coach* shadow* onboard* cross-train* tutor* handover* handoff* pager rotat* on-call pull','junior* senior* newcomer* rota skill* knowledge runbook* cover gap* review*'],
  listen:['one-on-one check-in* listen* console* comfort* wellbeing retention retain* reassur* apologi* trust morale support* sit','check talk* thank* honest* openly leavers rebuild* recover*'],
  sort:['triage* prioriti* reprioriti* scope* sort sorts sorting plan plans planned planning roadmap* checklist* estimat* organis* organiz* schedul* prepare* prep','backlog priorit* risk* list* target* drop cut agree review* incident* goal* rebalanc* workload* deadline'],
  rest:['rest rests resting relax* recover* recharg* unwind* pause* breath* nap naps sleep* holiday* vacation* slow* stop*','evening* weekend* calm quiet* protect* break* overtime'],
  eat:['lunch* dinner* breakfast* meal* feast* eat eats eating cook* bake bakes baking ration rations kitchen* feed feeds feeding granar* potluck* snack* picnic* supper* soup* barbecue*','food* bread* share* table* serve*'],
  carry:['carry carries carrying store stores storing stock stocks stocking haul* unload* transport*','stack* grain* suppl* crate* timber sack* parcel* move* load*'],
  tend:['tend tends tending plant plants planting sow sows sowing harvest* graz* forag* watering irrigat* grow grows growing weed* dig digs digging prun* cultivat* compost* farm* garden* crop* cistern*','grove* care* seed* field* orchard* soil water pasture* pick*'],
  repair:['repair* mend mends mending fix fixes fixing patch* seal seals sealing reinforc* brace braces bracing shore weld* restor* maint* upgrad* insulat* install* connect* unblock*','line* pole* hull breach* junction* road* bridge* strengthen* server*'],
  hide:['shelter* huddl* hide hides hiding evacuat* crouch* bunker* refuge*','snow storm* safe* cave* wind* protect* cover drill*'],
  teach:['teach* training workshop* lecture* present presents presentation demonstrat* explain* lesson*','class* learn* share'],
  gather:['gather* retro retros assembl* town-hall','session* circle meet* openly']
};
const indoors={
  hire:['hire hires hired hiring interview* recruit* requisition* vacanc* candidate* role roles offer offers backfill*','shortlist* opening* post fill freeze'],
  ship:['ship ships shipping deploy* releas* finish* test tests testing sprint* clear clears clearing debug* refactor* automat* write writes writing document*','ticket* backlog launch* deliver* regression feature* deadline customer* item* queue close']
};
const outdoors={
  heal:['clinic* nurs* heal heals healing medic* treat treats treating hospital* vaccin* bandag* sick injur* wounded','care* doctor* patient* health'],
  wall:['wall* levee* dike* dyke* sandbag* barricad* barrier* terrace* embankment* seawall* rampart* dam dams','flood* storm* fortif* raise* defen* trench*'],
  build:['build* construct* erect* home homes house houses housing cabin* hut huts roof* high-rise* barn*','dome* habitat* raise* foundation* tower* block*'],
  mend:['track* rail* lay lays laying wire wires wiring clear clears clearing','line* junction* road*'],
  power:['reactor* generator* heater* oxygen turbine* solar electric* batter* furnace* boiler* pump* engine engines grid power','shift* energy light* air winter'],
  walk:['patrol* inspect* scout* march* migrat* lead leads leading walk* guard* watch* survey* explor* trek* hike* herd cross crosses crossing follow follows','ridge lake* route* night move* trail* border* perimeter']
};
const compile=lists=>Object.entries(lists).map(([id,sets])=>[id==='mend'?'repair':id,sets.map(s=>s.split(' ').map(w=>w.endsWith('*')?{stem:w.slice(0,-1)}:{whole:w}))]);
const office=compile({...indoors,...shared}),place=compile({...outdoors,...shared});
export function intentOf(label,world='office'){
  const said=(label.toLowerCase().replace(/\b(?:one|1)[ :-](?:on|to)?[ -]?(?:one|1)s?\b/g,'one-on-one').replace(/\bcheck(?:ing)?[ -]?(?:in(s?)|(?:up )?on)\b/g,'check-in$1').replace(/\bon[ -]?call\b/g,'on-call').match(/[\p{L}\p{N}]+(?:-[\p{L}\p{N}]+)*/gu)||[]).filter(w=>!small.test(w));
  const score=new Map();
  for(const [i,word] of said.entries())for(const [id,sets] of world==='office'?office:place){
    const at=sets.findIndex(list=>list.some(r=>r.stem?word.startsWith(r.stem):r.whole===word));if(at<0)continue;
    // The word that leads the phrase counts most, and one hint alone names nothing.
    const s=score.get(id)||{sum:0,sure:0};s.sum+=(at?1:2)*(i===0?1.8:i===1?1.1:.8);s.sure+=at?.5:1;score.set(id,s);
  }
  return [...score].filter(([,s])=>s.sure>=1).sort((a,b)=>b[1].sum-a[1].sum)[0]?.[0]||null;
}
