// The way to the AI plans on this computer. It exists only when the page comes from
// `npm start`, which gives the page a secret that no other page can read.
const secret=globalThis.document?.querySelector('meta[name=evoframe-local]')?.content||'';
const headers={'Content-Type':'application/json','X-Evoframe':secret};
async function talk(path,options={}){
  let r;try{r=await fetch(path,{...options,headers,cache:'no-store'});}catch(e){if(options.signal?.aborted)throw e;throw Error('Evoframe’s local server has stopped. Run npm start again.');}
  const data=await r.json().catch(()=>({}));if(!r.ok)throw Error(data.error||'The local server returned '+r.status+'.');return data;
}
export const helper={
  here:!!secret,
  async plans(){return (await talk('/ai/plans')).plans;},
  transport:via=>async ({model,instruction,body,signal})=>(await talk('/ai/ask',{method:'POST',body:JSON.stringify({via,model,instruction,body}),signal})).reply
};
