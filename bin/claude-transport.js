// Asks Claude through the local Claude Code command in print mode, so a long run can use the
// plan that command is signed in to, with no API key in Evoframe. Each call is one turn with
// no tools, no MCP servers, no settings files and no saved session, from an empty folder, so
// the request holds only Evoframe's short instruction and briefing. The signed-in account's
// own limits and billing apply. If that command is signed in with an API key, the key's
// account pays for the calls.
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

export const claudeUsage={calls:0,input:0,output:0,cached:0,cost:0};
export function claudeTransport({command=process.env.EVOFRAME_CLAUDE_BIN||'claude',timeout=120000}={}){
  return ({model,instruction,body,signal})=>new Promise((resolve,reject)=>{
    const folder=mkdtempSync(join(tmpdir(),'evoframe-ask-'));
    const args=['-p','--model',model,'--system-prompt',instruction,'--tools','','--strict-mcp-config',
      '--setting-sources','','--no-session-persistence','--output-format','json'];
    const child=spawn(command,args,{cwd:folder,stdio:['pipe','pipe','pipe'],signal});
    let out='',err='';
    const timer=setTimeout(()=>child.kill('SIGTERM'),timeout);
    const done=()=>{clearTimeout(timer);rmSync(folder,{recursive:true,force:true});};
    child.stdout.setEncoding('utf8').on('data',d=>{out+=d;if(out.length>200000)child.kill('SIGTERM');});
    child.stderr.setEncoding('utf8').on('data',d=>{err=(err+d).slice(-2000);});
    child.on('error',e=>{done();reject(Error(e.code==='ENOENT'?'Claude Code is not installed or not on PATH. Set EVOFRAME_CLAUDE_BIN to its path.':'Claude Code could not run: '+e.message));});
    child.on('close',code=>{
      done();
      let data;
      try{data=JSON.parse(out);}catch{return reject(Error('Claude Code returned no result'+(code?' (exit '+code+')':'')+'. '+err.trim().split('\n').at(-1)));}
      if(data.is_error||typeof data.result!=='string')return reject(Error('Claude Code reported an error: '+String(data.result||data.subtype||'unknown').slice(0,200)));
      const u=data.usage||{};
      claudeUsage.calls++;
      claudeUsage.input+=(u.input_tokens||0)+(u.cache_creation_input_tokens||0);
      claudeUsage.cached+=u.cache_read_input_tokens||0;
      claudeUsage.output+=u.output_tokens||0;
      claudeUsage.cost+=Number(data.total_cost_usd)||0;
      resolve(data.result);
    });
    // The command may leave before it reads everything, for example when it is not signed in.
    // Its exit, handled above, says why, so a closed pipe must not stop Evoframe.
    child.stdin.on('error',()=>{});
    child.stdin.end(body);
  });
}
