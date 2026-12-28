// Only the compiled player is served. Keys and local run files stay outside the web root.
import './build.js';
import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
const port=Number(process.env.PORT||4178);
const html=readFileSync(new URL('../dist/index.html',import.meta.url));
createServer((req,res)=>{
  if(!['GET','HEAD'].includes(req.method)||!['/','/index.html'].includes(req.url)){
    res.writeHead(404);res.end('Not found');return;
  }
  res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store','Referrer-Policy':'no-referrer',
    'X-Content-Type-Options':'nosniff','X-Frame-Options':'DENY'});
  res.end(req.method==='HEAD'?undefined:html);
}).listen(port,'127.0.0.1',()=>console.log('Evoframe is ready at http://127.0.0.1:'+port));
