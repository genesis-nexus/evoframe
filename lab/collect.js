import { getLocal } from './local.js';
import { keys, input, rubric } from './signals.js';
import { writeFileSync, renameSync } from 'node:fs';
const port=process.env.LAB_PORT||11434;
const local=await getLocal(process.env.LAB_MODEL||'laya',port);
const {name,version,digest,format}=local;
const table={rubric,model:{name,version,digest,format},scores:{},reversed:{}};
const file=new URL('data/laya.json',import.meta.url),tmp=new URL('data/laya.tmp',import.meta.url);
for(const inverted of [false,true]){
  for(const key of keys){
    const score=await local.evaluate(input(key,inverted));
    table[inverted?'reversed':'scores'][key]=score;
    console.log(inverted?'Reverse':'Primary',key,score.choice,score.ms+' ms');
  }
}
writeFileSync(tmp,JSON.stringify(table,null,2)+'\n');
renameSync(tmp,file);
