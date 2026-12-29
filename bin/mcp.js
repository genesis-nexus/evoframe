#!/usr/bin/env node
// Local stdio only. No HTTP listener or background service.
import { tools, instructions, callTool } from './assistant.js';

const info={name:'evoframe',version:'0.4.0'};
const capabilities={tools:{}};
const legacy=['2025-11-25','2025-06-18','2025-03-26','2024-11-05'];
const current='2026-07-28',versions=[current,...legacy];
const prefix='io.modelcontextprotocol/';
let initialized=false;
const send=message=>process.stdout.write(JSON.stringify({jsonrpc:'2.0',...message})+'\n');
const error=(id,code,message,data)=>send({id,error:{code,message,data}});

function receive(line){
  let req;
  try{req=JSON.parse(line);}catch{return error(null,-32700,'Parse error');}
  if(req?.jsonrpc!=='2.0'||typeof req.method!=='string')return error(null,-32600,'Invalid request');
  const {id,method,params={}}=req;
  if(id===undefined)return; // notifications, including notifications/initialized
  if(typeof id!=='string'&&!Number.isSafeInteger(id))return error(null,-32600,'Invalid request ID');
  if(!params||Array.isArray(params)||typeof params!=='object')return error(id,-32602,'Invalid parameters');
  const meta=params._meta, version=meta?.[prefix+'protocolVersion'];
  if(version!==undefined&&version!==current)return error(id,-32022,'Unsupported protocol version',{requested:version,supported:versions});
  const modern=version===current;
  if(modern&&(!meta[prefix+'clientInfo']||!meta[prefix+'clientCapabilities']))return error(id,-32602,'Missing client metadata');
  const reply=result=>send({id,result:modern?{resultType:'complete',_meta:{[prefix+'serverInfo']:info},...result}:result});
  // MCP 2026-07-28 requires cache hints on cacheable results. Zero means always refetch.
  const cache=modern?{ttlMs:0,cacheScope:'private'}:{};
  if(method==='server/discover'&&modern)return reply({...cache,supportedVersions:versions,capabilities,instructions});
  if(method==='initialize'&&!modern){
    if(typeof params.protocolVersion!=='string')return error(id,-32602,'Missing protocol version');
    initialized=true;
    return reply({protocolVersion:legacy.includes(params.protocolVersion)?params.protocolVersion:legacy[0],
      capabilities,serverInfo:info,instructions});
  }
  if(method==='ping')return reply({});
  if(!modern&&!initialized)return error(id,-32600,'Initialize first');
  if(method==='tools/list')return reply({...cache,tools});
  if(method!=='tools/call')return error(id,-32601,'Method not found');
  if(!tools.some(t=>t.name===params.name))return error(id,-32602,'Unknown tool');
  try{return reply(callTool(params.name,params.arguments));}
  catch(e){return reply({isError:true,content:[{type:'text',text:e.message}]});}
}

// Bound unfinished frames as well as complete lines. Continue after invalid input.
let pending='',overflow=false;
process.stdin.setEncoding('utf8');
for await(const chunk of process.stdin){
  let start=0;
  while(start<chunk.length){
    const end=chunk.indexOf('\n',start);
    if(!overflow)pending+=chunk.slice(start,end<0?chunk.length:end);
    if(pending.length>131072){pending='';overflow=true;}
    if(end<0)break;
    if(overflow)error(null,-32600,'Message too large');
    else if(pending.trim())receive(pending);
    overflow=false;pending='';start=end+1;
  }
}
if(pending.trim()&&!overflow)receive(pending);
