import { getLocal } from './local.js';
import { liveOffice,asRecipe } from './run.js';
import { input } from './signals.js';
const [mode='guarded',world='42',draw='1']=process.argv.slice(2);
if(!['sample','top','guarded'].includes(mode))throw Error('Use guarded, sample or top.');
const model=await getLocal(process.env.LAB_MODEL||'laya',process.env.LAB_PORT||11434);
console.error('Local model',model.name,model.digest,'via Ollama',model.version);
const result=await liveOffice(async key=>{
  const score=await model.evaluate(input(key));
  console.error('Scored',key,'in',score.ms+' ms');
  return score;
},{mode,worldSeed:Number(world),drawSeed:Number(draw)});
for(const s of result.steps){
  const b=result.run.frames[s.week].state;
  console.error('Week',s.week,s.guard?'rule':'Laya',s.choice,'·',b.people,'staff ·',b.health,'morale ·',b.backlog,'backlog');
}
console.error(result.cache.size,'model requests for',result.steps.length,'weeks');
process.stdout.write(JSON.stringify(asRecipe(result,'Local Laya · '+mode),null,2)+'\n');
