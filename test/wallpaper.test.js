// The wallpaper page replays a person's own run offline, with no controls.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { movieHTML } from '../bin/assistant.js';
import { in3D, savedRunData, wallpaper3D, wallpaperHTML } from '../bin/wallpaper.js';
import { packs, parsePrompt, recipe, simulate } from '../src/engine.js';
import { located } from '../src/environment.js';
import { importRun } from '../src/trace.js';

const template='<html><head></head><body><main id="stage"></main><!--EVOFRAME_REPLAY--></body></html>';
const data=recipe(simulate(located(parsePrompt(packs.island.demo))),true);

test('a replay file and a saved movie give the same run',()=>{
  const fromJSON=savedRunData(JSON.stringify(data));
  const fromMovie=savedRunData(movieHTML(data,template));
  assert.deepEqual(fromMovie,fromJSON);
  assert.equal(importRun(JSON.stringify(fromMovie)).frames.length,importRun(JSON.stringify(data)).frames.length);
});

test('a page without a run, or a file that is not a run, is refused',()=>{
  assert.throws(()=>savedRunData(template),/no saved run/);
  assert.throws(()=>savedRunData('{"hello":1}'));
});

test('the wallpaper page sets the mode, keeps the run inert and blocks the network',()=>{
  const sneaky={...data,spec:{...data.spec,title:'</script><script>alert(1)</script>'}};
  const page=wallpaperHTML(sneaky,template);
  assert.match(page,/<body data-mode="wallpaper">/);
  assert.match(page,/connect-src 'none'/);
  assert.equal(page.match(/<script/g).length,1);
  assert.equal(savedRunData(page).spec.title,sneaky.spec.title);
  // The app fills the replay slot itself, so the empty page keeps it.
  assert.match(wallpaperHTML(null,template),/<!--EVOFRAME_REPLAY-->/);
});

test('the player hides its controls and loops in wallpaper mode',()=>{
  const app=readFileSync(new URL('../web/app.js',import.meta.url),'utf8');
  const style=readFileSync(new URL('../web/style.css',import.meta.url),'utf8');
  assert.match(app,/dataset\.mode==='wallpaper'/);
  assert.match(app,/if\(finished\(\)&&wallpaper\)rest\(now\)/);
  assert.match(app,/window\.evoframeWallpaper=\{/);
  assert.match(style,/\.wallpaper:not\(\.captions\) \.director\{display:none\}/);
});

test('the wallpaper keeps one camera and draws at full sharpness',async()=>{
  const app=readFileSync(new URL('../web/app.js',import.meta.url),'utf8');
  // No cinema camera, no following and no breathing or shaking view.
  assert.doesNotMatch(app,/if\(wallpaper\)\{\s*filmMode=true/);
  assert.match(app,/follow:!wallpaper&&/);
  assert.match(app,/steady:wallpaper/);
  assert.match(app,/wallpaper\?sharp:pace\.live\(\)/);
  const { drawFrame }=await import('../web/scene.js');
  const run=simulate(located(parsePrompt(packs.wild.demo)));
  const canvas=()=>{const calls=[];const ctx=new Proxy({getTransform:()=>({a:1,b:0,c:0,d:1,e:0,f:0}),canvas:{width:1600,height:1000}},{get:(o,k)=>k in o?o[k]:(...a)=>{calls.push([k,a]);return new Proxy({},{get:()=>()=>{}});},set:()=>true});return {width:1600,height:1000,getContext:()=>ctx,calls};};
  const views=[1.2,5.5,11.8].map(t=>{const c=canvas();try{drawFrame(c,run,t,{steady:true,clock:t*4.5});}catch{}return JSON.stringify(c.calls.find(([k])=>k==='setTransform')?.[1]);});
  assert.ok(views[0]);
  assert.equal(new Set(views).size,1);
});

test('island, alpine valley and Glowwood runs play in 3D, and every other run in the canvas player',()=>{
  const wild=recipe(simulate(located(parsePrompt(packs.wild.demo))),true);
  assert.equal(in3D(wild),true);
  assert.equal(in3D(recipe(simulate(located(parsePrompt(packs.island.demo))),true)),true);
  assert.equal(in3D(recipe(simulate(located(parsePrompt(packs.alien.demo))),true)),true);
  assert.equal(in3D(recipe(simulate(located(parsePrompt(packs.office.demo))),true)),false);
  assert.equal(in3D({...wild,lanes:[]}),false);
  const page=wallpaper3D(wild,'<html><head></head><body data-mode="wallpaper"><!--EVOFRAME_REPLAY--></body></html>');
  assert.equal(savedRunData(page).spec.world,'wild');
  assert.match(page,/connect-src 'none'/);
  assert.throws(()=>wallpaper3D(wild,'<html><body></body></html>'),/out of date/);
});
