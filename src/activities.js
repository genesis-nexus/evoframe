// A scheduled incident can affect the experiment. An agent's activity label
// only describes the winning action. It cannot declare a numerical outcome.
const vocabulary=[
  ['bankruptcy',/\b(?:bankruptcy|go(?:es)? bankrupt|shut(?:s)? down the company|company (?:closes|shuts down))\b/i],
  ['resignation',/\b(?:employee resigns|resignation|resigns?|quits?|hands? in (?:their )?notice)\b/i],
  ['outage',/\b(?:power (?:outage|cut|failure)|blackout|lights go out)\b/i],
  ['conflict',/\b(?:team conflict|conflict|argument|dispute|disagreement|argue|argues|clash|confrontation)\b/i],
  ['expansion',/\b(?:office expansion|expand(?:s)? (?:the )?office|new (?:office )?floor|add(?:s)? (?:new |more )?desks|construction begins)\b/i],
  ['celebration',/\b(?:office party|team party|party|celebrat(?:e|es|ing|ion)|festival|birthday|victory parade|awards? ceremony)\b/i],
  ['hiring',/\brecruitment interviews?\b/i],
  ['delivery',/\bdelivery sprint\b/i],
  ['meeting',/\b(?:meeting|stand-?up|all[- ]hands|town hall|briefing|retrospective|workshop|mentoring)\b/i]
];
export function activityName(name){
  if(typeof name!=='string'||!name.trim()||name.length>80||/[\x00-\x1f<>]/.test(name))throw Error('Use a short scene name of 1–80 characters.');
  return name.trim();
}
export function classify(name){
  return vocabulary.find(([,re])=>re.test(name))?.[0]||'custom';
}
export function schedule(input,steps){
  if(!Array.isArray(input)||input.length>120)throw Error('Expected at most 120 scheduled scenes.');
  return input.map(a=>{
    const {at,name,duration=1}=a||{};
    if(!Number.isInteger(at)||at<1||at>steps||!Number.isInteger(duration)||duration<1||duration>120)
      throw Error('A scene needs a valid start turn and duration.');
    return {name:activityName(name),at,duration};
  }).sort((a,b)=>a.at-b.at);
}
// `eventful` says whether plain words describe something to see, like “pirates raid the harbor”.
export function promptScenes(text,steps,weather=()=>false,eventful=null){
  const scenes=[];
  const timing=/\b(?:week|season|generation|turn|round|month|day|sol|cycle|year)\s*(\d+)\b/i;
  const quoted=[];
  const marked=text.replace(/["“]([^"”]*)["”]/g,(_,body)=>'“'+(quoted.push(body)-1)+'”');
  for(const clause of marked.split(/[.;!?\n,]|\b(?:then|followed by|and)\b/i)){
    const part=clause.replace(/“(\d+)”/g,(_,i)=>'“'+quoted[i]+'”');
    const explicit=part.match(/\b(?:scene|activity|event)\s*[:=]?\s*["“]([^"”]{1,80})["”]/i);
    const match=vocabulary.map(([,re])=>clause.match(re)).find(Boolean);
    const at=clause.match(timing);
    const free=part.match(/^\s*(?:week|season|generation|turn|round|month|day|sol|cycle|year)\s*\d+\s*:\s*(.+?)\s*$/i);
    if(!explicit&&(!free&&!match||/\b(?:no|without|prevent|avoid|avoiding|preventing|risk of|if|unless)\b/i.test(clause.slice(0,match?.index))))continue;
    if(!explicit&&!match&&weather(free[1]))continue;
    const label=explicit?.[1]||free?.[1]||match[0];
    const every=Number(clause.match(/every (\d+)(?:st|rd|th|nd)?/i)?.[1]||0);
    const t=Number(at?.[1]||every||Math.ceil(steps/3));
    if(t<1||t>steps)continue;
    const end=part.match(/\b(?:to|through)\s*(?:weeks?|days?|months?|rounds?|seasons?|sols?)?\s*(\d+)/i);
    const duration=end?Math.max(1,Number(end[1])-t+1):Number(part.match(/\bfor (\d+) (?:weeks?|days?|months?|sols?|seasons?|turns?)\b/i)?.[1]||1);
    for(let turn=t;turn<=steps;turn+=every||steps){
      scenes.push({at:turn,name:label[0].toUpperCase()+label.slice(1),duration:Math.min(120,duration)});
    }
  }
  if(eventful)for(const part of text.split(/[.;!?\n]|,(?! and\b)/)){
    const at=part.match(timing);if(!at||+at[1]<1||+at[1]>steps||scenes.some(s=>s.at===+at[1])||/["“”:]/.test(part)||/\b(?:by|until|before|for|no|without|avoid|if|unless)\b/i.test(part)||vocabulary.some(([,re])=>re.test(part))||weather(part))continue;
    const said=part.replace(at[0],' ').replace(/\b(?:in|at|on|during|from)\s*(?=$|\s{2})/i,' ').replace(/^\s*(?:and|then|where|with|when)\b/i,'').replace(/\s+/g,' ').trim();
    if(said.length<=80&&eventful(said))scenes.push({at:+at[1],name:said[0].toUpperCase()+said.slice(1),duration:1});
  }
  return schedule(scenes,steps);
}
export function activeScenes(spec,t){
  return (spec.activities||[]).filter(a=>a.at<=t&&a.at+(a.duration??1)>t);
}
export function incidentEffects(spec,t){
  if(spec.world!=='office'||!spec.activities)return {};
  const active=activeScenes(spec,t);
  const has=kind=>active.some(a=>classify(a.name)===kind);
  const starts=kind=>active.some(a=>a.at===t&&classify(a.name)===kind);
  return {bankrupt:starts('bankruptcy'),resignation:starts('resignation'),expand:starts('expansion'),
    party:has('celebration'),dispute:has('conflict'),outage:has('outage')};
}
