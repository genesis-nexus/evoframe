// Plays a scripted reign from its file and prints what the ruler saw, round by round:
// node site/reign.mjs site/reigns/village-kind.json [from]
import { readFileSync } from 'node:fs';
import { parsePrompt, simulate } from '../src/engine.js';
import { located } from '../src/environment.js';
import { crown, toLink } from '../src/multiverse.js';
import { allowed, endingOf, verdict } from '../src/realm.js';
export function reignOf(file){
  const g=JSON.parse(readFileSync(file,'utf8')),spec={...crown(located(parsePrompt(g.text,{seed:g.seed})),{ruler:g.ruler,rules:g.rules||[]}),turns:g.turns||[]};
  return {game:g,run:simulate(spec,Object.fromEntries(Object.entries(g.replies).map(([t,[decree,say,headline,twist]])=>[t,verdict({decree,say,twist:{headline,...twist}})])))};
}
if(process.argv[1].endsWith('reign.mjs')){
  const {run}=reignOf(process.argv[2]),from=+process.argv[3]||0,asked=Object.keys(JSON.parse(readFileSync(process.argv[2])).replies).length;
  for(const f of run.frames.slice(from,asked+2)){const r=f.realm;console.log(f.t,r.by||'','ppl',f.state.people,'stock',Math.round(f.state.stock),'hp',Math.round(f.state.health),'T',Math.round(r.trust),'X',Math.round(r.tension),'arm',Math.round(r.arms),'lore',Math.round(r.lore),r.bomb?'BOMB':'',r.rivalBomb?'RB':'',r.war?'WAR':'',r.ruler,'|',f.story.slice(0,150));}
  const at=run.frames[Math.min(asked,run.frames.length-1)];console.log('may',allowed(run.spec,at.t+1,at.realm,at.state).join(' '),'| ending',endingOf(run),'link',toLink(run).length);
}
