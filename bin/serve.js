// Serves the compiled player on this computer only. The player can ask the AI plan that a
// person's own Claude Code or Codex command is signed in to, through two addresses here.
// Keys and local run files stay outside the web root.
import { createServer } from 'node:http';
import { randomBytes, timingSafeEqual } from 'node:crypto';
import { askPlan, findPlans } from './plans.js';

const headers={'Cache-Control':'no-store','Referrer-Policy':'no-referrer','X-Content-Type-Options':'nosniff','X-Frame-Options':'DENY'};
const MOST=80000,AT_ONCE=2;
export function serve(html,{ask=askPlan,find=findPlans}={}){
  // Another page in the same browser can send requests here, but it cannot read this page. So
  // each question has to carry the secret that only this page holds, and has to be addressed
  // to this computer by name.
  const secret=randomBytes(24).toString('hex'),page=html.replace('<head>','<head>\n<meta name="evoframe-local" content="'+secret+'">');
  let busy=0,found=null;
  const local=req=>{const p=server.address()?.port;return [`127.0.0.1:${p}`,`localhost:${p}`].includes(req.headers.host);};
  const known=req=>{
    const given=Buffer.from(String(req.headers['x-evoframe']||'')),own=Buffer.from(secret),origin=req.headers.origin;
    return given.length===own.length&&timingSafeEqual(given,own)&&(!origin||origin==='http://'+req.headers.host);
  };
  const server=createServer(async (req,res)=>{
    const json=(code,x)=>{res.writeHead(code,{...headers,'Content-Type':'application/json; charset=utf-8'});res.end(JSON.stringify(x));};
    if(!local(req)){res.writeHead(403,headers);res.end('Open the player at the address that Evoframe printed.');return;}
    if(['GET','HEAD'].includes(req.method)&&['/','/index.html'].includes(req.url)){
      res.writeHead(200,{...headers,'Content-Type':'text/html; charset=utf-8'});res.end(req.method==='HEAD'?undefined:page);return;
    }
    if(!req.url.startsWith('/ai/')){res.writeHead(404,headers);res.end('Not found');return;}
    if(!known(req))return json(403,{error:'This address answers only the Evoframe player.'});
    if(req.method==='GET'&&req.url==='/ai/plans'){found=await find();return json(200,{plans:found});}
    if(req.method!=='POST'||req.url!=='/ai/ask')return json(404,{error:'Not found'});
    if(busy>=AT_ONCE)return json(429,{error:'Another answer is on its way. Try again in a moment.'});
    busy++;const stop=new AbortController();res.on('close',()=>{if(!res.writableEnded)stop.abort();});
    try{
      let text='';for await(const part of req){text+=part;if(text.length>MOST)throw Error('The request is too long.');}
      const {via,model,instruction,body}=JSON.parse(text);
      json(200,{reply:await ask({via,model,instruction,body,signal:stop.signal})});
    }catch(e){if(!res.destroyed)json(502,{error:String(e.message||e).slice(0,300)});}
    finally{busy--;}
  });
  return server;
}
if(import.meta.url===`file://${process.argv[1]}`||process.argv[1]?.endsWith('serve.js')){
  await import('./build.js');
  const {readFileSync}=await import('node:fs'),port=Number(process.env.PORT||4178);
  const server=serve(readFileSync(new URL('../dist/index.html',import.meta.url),'utf8'));
  server.on('error',e=>{console.error(e.code==='EADDRINUSE'?'Port '+port+' is in use. Try PORT='+(port+1)+' npm start':e.message);process.exit(1);});
  server.listen(port,'127.0.0.1',async ()=>{
    console.log('Evoframe is ready at http://127.0.0.1:'+port);
    for(const p of await findPlans())console.log(p.signedIn?'  '+p.name+' is signed in. Open AI ruler and choose it to let your '+p.plan+' decide.':p.installed?'  '+p.name+' is here, but it is not signed in.':'  '+p.name+' was not found.');
  });
}
