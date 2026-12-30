// Stages every quarter of every week of a run and checks that the run itself never changes.
//   cd gpu && npm ci && node check.js [run.json]
import assert from 'node:assert/strict';
import { mkdtempSync,readFileSync,rmSync,writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { importRun } from '../src/trace.js';
import { here,script } from './bundle.js';
const dir=mkdtempSync(join(tmpdir(),'evoframe-gpu-'));
try{
  const file=join(dir,'staging.mjs');writeFileSync(file,await script('staging.js',{format:'esm'}));const {stageAt}=await import(pathToFileURL(file));
  const run=importRun(readFileSync(process.argv[2]||join(here,'../examples/three-bosses.json'),'utf8')),before=JSON.stringify(run);let moments=0,people=0;
  for(const [lane,l] of (run.lanes||[run]).entries())for(let t=0;t<l.frames.length;t+=.25){
    const settings={lane,officeView:'floor',clock:t*4.5},a=stageAt(l,t,settings),b=stageAt(l,t,settings),plain=x=>JSON.stringify([x.people,x.chairs,x.props.map(({draw,...p})=>p),x.marks,x.labels]);
    assert.equal(plain(a),plain(b),'the same moment is staged the same way');assert.ok(a.people.every(p=>[p.a,p.b,p.z,p.heading].every(Number.isFinite)));moments++;people+=a.people.length;
  }
  assert.equal(JSON.stringify(run),before,'drawing leaves the recorded decisions untouched');console.log('Staged '+moments+' moments with '+people+' figures. The run stayed unchanged.');
}finally{rmSync(dir,{recursive:true,force:true});}
