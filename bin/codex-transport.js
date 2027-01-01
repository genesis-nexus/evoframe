// Asks a model through the local Codex command, so a run can use the ChatGPT plan that command
// is signed in to, with no API key in Evoframe. Each call is one turn in an empty folder with
// a read-only sandbox, no saved session and no user configuration. The signed-in account's
// own limits and billing apply.
import { spawn } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

export function codexTransport({command=process.env.EVOFRAME_CODEX_BIN||'codex',timeout=150000}={}){
  return ({model,instruction,body,signal})=>new Promise((resolve,reject)=>{
    const folder=mkdtempSync(join(tmpdir(),'evoframe-ask-')),file=join(folder,'reply.txt');
    const args=['exec','--ephemeral','--ignore-user-config','--skip-git-repo-check','--sandbox','read-only','--cd',folder,'--output-last-message',file,
      ...(model&&model!=='default'?['--model',model]:[]),'-'];
    const child=spawn(command,args,{cwd:folder,stdio:['pipe','ignore','pipe'],signal});
    let err='';
    const timer=setTimeout(()=>child.kill('SIGTERM'),timeout),done=()=>{clearTimeout(timer);rmSync(folder,{recursive:true,force:true});};
    child.stderr.setEncoding('utf8').on('data',d=>{err=(err+d).slice(-2000);});
    child.stdin.on('error',()=>{/* the command left before it read everything */});
    child.on('error',e=>{done();reject(Error(e.code==='ENOENT'?'Codex is not installed or not on PATH. Set EVOFRAME_CODEX_BIN to its path.':'Codex could not run: '+e.message));});
    child.on('close',code=>{
      let reply='';try{reply=readFileSync(file,'utf8');}catch{/* there was no reply */}
      done();
      if(code||!reply.trim())return reject(Error('Codex returned no result'+(code?' (exit '+code+')':'')+'. '+(err.trim().split('\n').at(-1)||'')));
      resolve(reply);
    });
    child.stdin.end(instruction+'\n\nAnswer with the JSON object alone. Do not run commands or read files.\n\n'+body);
  });
}
