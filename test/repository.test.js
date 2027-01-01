// What keeps the repository safe to publish: one version, pinned CI and pages with a policy.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync, writeFileSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { root } from '../bin/inline.js';
import { claudeTransport } from '../bin/claude-transport.js';
const read=p=>readFileSync(join(root,p),'utf8');

test('the connector and the macOS app carry the package version',()=>{
  const {version}=JSON.parse(read('package.json'));
  const hello={jsonrpc:'2.0',id:1,method:'initialize',params:{protocolVersion:'2025-06-18',capabilities:{},clientInfo:{name:'test',version:'1'}}};
  const reply=spawnSync(process.execPath,[join(root,'bin/mcp.js')],{input:JSON.stringify(hello)+'\n',encoding:'utf8'});
  assert.equal(JSON.parse(reply.stdout).result.serverInfo.version,version);
  assert.equal(/CFBundleShortVersionString<\/key><string>([^<]+)/.exec(read('mac/EvoframeWallpaper/Info.plist'))[1],version);
});

test('workflows pin every action to a commit and start with read access',()=>{
  const dir='.github/workflows/';
  for(const f of readdirSync(join(root,dir))){
    const text=read(dir+f);
    for(const [,use] of text.matchAll(/uses:\s*(\S+)/g))assert.match(use,/@[0-9a-f]{40}$/,f+' uses '+use);
    assert.match(text,/^permissions:\n  contents: read$/m,f);
  }
});

test('every page blocks inline handlers, plugins and a changed base',()=>{
  for(const f of ['web/index.html','lab/template.html','gpu/page.html','gpu/world.html','gpu/wallpaper.html']){
    const policy=/http-equiv="Content-Security-Policy" content="([^"]+)"/.exec(read(f))?.[1]||'';
    for(const rule of ["default-src 'none'","script-src-attr 'none'","base-uri 'none'","form-action 'none'"])assert.ok(policy.includes(rule),f+' lacks '+rule);
    // No handler may be written into the markup, as the policy would stop it.
    assert.doesNotMatch(read(f),/<[a-z][^>]*\son[a-z]+=/i,f);
  }
});

test('links between the documents lead somewhere',()=>{
  const docs=['README.md','CONTRIBUTING.md','SECURITY.md','CODE_OF_CONDUCT.md','AGENTS.md','gpu/README.md','lab/README.md',...readdirSync(join(root,'docs')).filter(f=>f.endsWith('.md')).map(f=>'docs/'+f)];
  for(const f of docs)for(const [,to] of read(f).matchAll(/\]\(([^)\s#]+)(?:#[^)]*)?\)/g)){
    if(/^[a-z]+:/.test(to)||to.startsWith('dist/'))continue;
    assert.ok(existsSync(join(root,dirname(f),to)),f+' links to '+to);
  }
});

test('a Claude command that leaves before it reads the question is an error, not a crash',{skip:process.platform==='win32'},async()=>{
  const dir=mkdtempSync(join(tmpdir(),'evoframe-test-')),command=join(dir,'claude');
  try{
    writeFileSync(command,'#!/bin/sh\nexec 0<&-\necho "Not signed in" >&2\nexit 1\n',{mode:0o755});
    const ask=claudeTransport({command});
    // The body is larger than a pipe holds, so that writing it always fails.
    await assert.rejects(ask({model:'haiku',instruction:'x',body:'y'.repeat(300000)}),/Not signed in/);
  }finally{rmSync(dir,{recursive:true,force:true});}
});
