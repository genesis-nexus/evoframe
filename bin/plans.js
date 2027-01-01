// The AI plans on this computer that the local player can use. Evoframe never sees a sign-in:
// it starts the command that is already signed in and reads its answer.
import { spawn } from 'node:child_process';
import { claudeTransport } from './claude-transport.js';
import { codexTransport } from './codex-transport.js';

const commands={claude:()=>process.env.EVOFRAME_CLAUDE_BIN||'claude',codex:()=>process.env.EVOFRAME_CODEX_BIN||'codex'};
export const plans={
  claude:{name:'Claude Code',plan:'Claude plan',status:['auth','status','--json'],models:[['haiku','Haiku, fastest'],['sonnet','Sonnet'],['opus','Opus, strongest']],ask:claudeTransport},
  codex:{name:'Codex',plan:'ChatGPT plan',status:['login','status'],models:[['default','Your usual Codex model']],ask:codexTransport}
};
function run(command,args,timeout=8000){
  return new Promise(resolve=>{
    let out='';const child=spawn(command,args,{stdio:['ignore','pipe','pipe']}),timer=setTimeout(()=>child.kill('SIGTERM'),timeout);
    for(const s of [child.stdout,child.stderr])s.setEncoding('utf8').on('data',d=>{out=(out+d).slice(0,8000);});
    child.on('error',()=>{clearTimeout(timer);resolve({found:false,ok:false,out:''});});
    child.on('close',code=>{clearTimeout(timer);resolve({found:true,ok:code===0,out});});
  });
}
// Says only whether a command is there and signed in. Names and addresses stay behind.
export async function findPlans(){
  return Promise.all(Object.entries(plans).map(async ([id,p])=>{
    const r=await run(commands[id](),p.status);let signedIn=r.ok;
    if(id==='claude'&&r.ok)try{signedIn=JSON.parse(r.out).loggedIn!==false;}catch{/* an older version prints plain text */}
    if(id==='codex'&&/not logged in/i.test(r.out))signedIn=false;
    return {id,name:p.name,plan:p.plan,models:p.models,installed:r.found,signedIn:r.found&&signedIn};
  }));
}
const made={};
export function askPlan({via,model,instruction,body,signal}){
  if(!Object.hasOwn(plans,via))throw Error('Unknown plan.');
  if(typeof model!=='string'||!/^[\w.:\-]{1,80}$/.test(model))throw Error('Choose a model.');
  if(typeof instruction!=='string'||typeof body!=='string'||instruction.length+body.length>60000)throw Error('The request is too long.');
  return (made[via]??=plans[via].ask())({model,instruction,body,signal});
}
