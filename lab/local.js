import { verify } from './signals.js';

// Restricted to an installed local Laya tag. No fallback to chat or cloud.
export function localhost(port=11434){
  if(!/^[0-9]{1,5}$/.test(String(port))||Number(port)<1||Number(port)>65535)throw Error('Invalid local Ollama port.');
  return 'http://127.0.0.1:'+Number(port);
}
export async function getLocal(name='laya',port=11434){
  const base=localhost(port);
  if(!/^laya(?::[a-zA-Z0-9_.-]+)?$/.test(name)||/cloud/i.test(name))throw Error('Choose a local Laya tag.');
  const get=async route=>{
    const r=await fetch(base+route,{signal:AbortSignal.timeout(10000),redirect:'error'});
    if(!r.ok)throw Error('Check the local Ollama service.');
    return r.json();
  };
  const {version}=await get('/api/version');
  const tags=await get('/api/tags');
  const model=tags.models?.find(m=>m.name===(name.includes(':')?name:name+':latest'));
  if(!model||model.remote_model||model.remote_host||!model.digest)throw Error('Install Laya locally with ollama pull '+name+'.');
  return {name,version,digest:model.digest,format:model.details?.quantization_level,
    async evaluate(input){
      const t=performance.now();
      const response=await fetch(base+'/v1/systemone',{method:'POST',headers:{'Content-Type':'application/json'},
        body:JSON.stringify({model:name,...input}),redirect:'error',credentials:'omit',signal:AbortSignal.timeout(90000)});
      if(!response.ok)throw Error('Local decision failed with HTTP '+response.status+'. Check your Ollama version and model.');
      const json=await response.json();
      const answer=verify(json?.answers?.action,Object.keys(input.questions.action.criteria));
      return {...answer,ms:Math.round(performance.now()-t)};
    }};
}
