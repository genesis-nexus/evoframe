import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
import { bytes, LIMIT, PARTS, recipe, shapes, thingOf, things } from '../src/things.js';
import { cast, decreeScenes, eventful, folk, layout, readScene, sceneAt, sceneOf, vocabulary } from '../src/scenery.js';
import { decrees } from '../src/rulebook.js';
import { briefingFor, verdict } from '../src/realm.js';
import { advance, begin, recipe as record, parsePrompt, simulate } from '../src/engine.js';
import { located } from '../src/environment.js';
import { importRun } from '../src/trace.js';
import { branch, crown, fromLink, guessEffect, toLink } from '../src/multiverse.js';
import { review } from '../bin/things.js';

const piano=['box 0 0 .5 1.5 .7 .6 black','box 0 .4 .9 1.4 .3 .08 white'];
const village=()=>located(parsePrompt('A coastal village with sixty people',{seed:4}));

test('every drawing in the catalogue is sound, and the catalogue stays small',()=>{
  assert.ok(bytes<LIMIT,'The catalogue has '+bytes+' bytes. Take out what is used least before adding more.');
  for(const [name,parts] of things){
    const list=parts.split(';'),made=recipe(name);
    assert.ok(made,name);assert.equal(made.parts.length,list.length,name+' has a shape that cannot be read');
    assert.ok(list.length<=PARTS,name);assert.ok(made.wide<9&&made.deep<9&&made.tall<13,name+' is too large');
    assert.equal(thingOf(name),name);
  }
});

test('words become a scene',()=>{
  const pirates=readScene('Pirates raid the harbor and burn two boats');
  assert.equal(pirates.people[0].who,'raiders');assert.deepEqual(pirates.things.map(t=>[t.what,t.count,t.state]),[['boat',2,'burning']]);assert.equal(pirates.place,'shore');
  assert.equal(readScene('Three guards protect the barn').people[0].count,3);
  assert.equal(readScene('Prices hold steady'),null);
  assert.ok(eventful('Pirates raid the harbor'));assert.ok(!eventful('the population doubles'));
});

test('what a model sends is bounded, and reading it twice changes nothing',()=>{
  const wild={place:'x'.repeat(400),people:Array.from({length:40},()=>({who:'Wizards<script>',count:1e9,doing:'juggling'})),things:Array.from({length:40},(_,i)=>({what:'thing '+i,count:-5,parts:Array.from({length:400},()=>'box 0 0 0 1e9 1 1 red')})),effects:Array(50).fill('smoke')};
  const scene=sceneOf(wild);
  assert.ok(scene.people.length<=4&&scene.things.length<=5&&scene.effects.length<=2);
  assert.ok(JSON.stringify(scene).length<6000);assert.deepEqual(sceneOf(scene),scene);
  for(const bad of [null,5,'boat',[],{},{people:'all'},{things:[null,{}]}])assert.doesNotThrow(()=>sceneOf(bad));
  assert.equal(shapes(['box 0 0','sphere 1 2 3']),null);assert.equal(shapes('ball 0 0 0 NaN 1 1 red'),null);
});

test('the score says what is missing',()=>{
  const all=cast(readScene('Farmers milk the cows'),'Farmers milk the cows');assert.ok(all.score>=80,all.score);
  const text='Two children ride a gondola',poor=cast(sceneOf({people:[{who:'children',count:2,doing:'stand'}]}),text);
  assert.ok(poor.report.some(r=>r.name==='gondola'&&!r.drawn));assert.ok(poor.score<all.score);
  const own=cast(sceneOf({things:[{what:'piano',count:1,parts:piano}]}),'A piano falls');assert.ok(own.report.some(r=>r.name==='piano'&&r.drawn===1));
});

test('nobody stands inside a thing, in any scene of a decree',()=>{
  for(const id of Object.keys(decrees))assert.ok(decreeScenes[id],id+' has no scene');
  const own=['Three guards protect the barn from rats','Doctors carry beds past the broken bridge','Pirates burn two boats at the harbor','A huge crowd dances around the statue'].map(x=>readScene(x));
  for(const scene of [...Object.values(decreeScenes),...own])for(const seed of [1,2,3]){
    const set=layout(cast(scene),seed);
    for(const p of set.pieces)for(const a of set.actors){
      const m=p.parts?shapes(p.parts):recipe(p.name);if(m.tall<.6)continue;
      assert.ok(Math.abs(a.x-p.x)>m.wide*p.size*.8||Math.abs(a.y-p.y)>m.deep*p.size*.8,JSON.stringify([scene,p.name,a]));
    }
    assert.ok(set.reach<16);
  }
});

test('a model ruler sees what can be drawn, and its scene is kept, shared and replayed',()=>{
  const run=begin(crown(village(),{ruler:'caretaker',rules:[]}));
  const brief=briefingFor(run,['piano']);assert.ok(brief.mayDraw.things.includes('piano')&&brief.mayDraw.things.includes('boat'));assert.ok(JSON.stringify(brief).length<9000);
  const answer=verdict({decree:Object.keys(brief.mayDecree)[0],weights:[40,30,30],say:'Music!',twist:{headline:'A piano rolls into the square'},scene:{place:'square',things:[{what:'piano',count:1,parts:piano}]}});
  const frame=advance(run,answer);
  assert.equal(sceneAt(frame).by,'model');assert.deepEqual(sceneAt(frame).scene.things[0].parts,piano);
  while(advance(run)){/* to the end */}
  const plain=advance(begin(run.spec),{...answer,scene:undefined});assert.deepEqual(plain.state,run.frames[1].state,'a scene must not change a number');
  assert.equal(run.frames[2].realm.scene,undefined);
  assert.deepEqual(importRun(JSON.stringify(record(run))).frames,run.frames);
  assert.deepEqual(fromLink(toLink(run,1)).run.frames,run.frames);
});

test('an event in plain words joins a run with its picture',()=>{
  const words='Pirates raid the harbor and burn two boats',scene=readScene(words),run=simulate(village());
  assert.equal(guessEffect(words,['aid','shortage','wildfire']),'shortage');assert.equal(guessEffect('A wedding on the beach',['aid','boom']),'boom');
  const next=branch(run,5,{event:{effect:'shortage',name:words,says:words,scene}});
  assert.equal(sceneAt(next.frames[6]).text,words);assert.equal(sceneAt(next.frames[7]),null);
  assert.deepEqual(fromLink(toLink(next,6)).run.frames,next.frames);assert.deepEqual(importRun(JSON.stringify(record(next))).frames,next.frames);
  const told=parsePrompt('A coastal village. '+words+' in season 4.');
  assert.deepEqual(told.activities,[{name:words,at:4,duration:1}]);assert.ok(sceneAt(simulate(told).frames[4]));
  assert.equal(parsePrompt('An island village. Storm in season 5. Double the population by season 10.').activities,undefined);
});

test('drawings are learned, lent, limited and passed on',async()=>{
  const kept={};globalThis.localStorage={getItem:k=>kept[k]??null,setItem:(k,v)=>{kept[k]=v;}};
  try{
    const {drawing,furnish,learned,pack,SHELF,stock,unpack}=await import('../web/library.js');
    furnish({things:[{what:'piano',count:1,parts:piano}]});assert.deepEqual(learned(),['piano']);
    const later={things:[{what:'piano',count:1},{what:'gondola',count:1},{what:'boat',count:1}]};furnish(later);
    assert.deepEqual(later.things[0].parts,piano);assert.equal(stock().wanted[0].name,'gondola');assert.equal(later.things[2].parts,undefined);
    const letters='abcdefghijklmnopqrstuvwxyz';
    for(let i=0;i<200;i++)furnish({things:[{what:'zq'+letters[i%26]+letters[Math.floor(i/26)]+'x',count:1,parts:Array.from({length:12},()=>piano[0])}]});
    assert.ok(stock().things.length<=SHELF.things&&stock().bytes<=SHELF.bytes);assert.ok(drawing('piano'),'what is used most stays');
    const file=pack();assert.ok(unpack(file)>0);assert.throws(()=>unpack('{"things":{}}'));
    const {lines,notes}=review({format:'evoframe/drawings-1',things:{piano,boat:piano,'bad`':piano,empty:[]}});
    assert.equal(lines.length,1);assert.equal(notes.length,4);assert.ok(shapes(lines[0].split('|')[2]));
    assert.equal(review(JSON.parse(file),50).lines.length,0,'nothing is added past the limit');
  }finally{delete globalThis.localStorage;}
});

test('the model hears about every kind of person and the format of a drawing',()=>{
  const v=vocabulary();assert.deepEqual(v.who,Object.keys(folk));
  const source=readFileSync(new URL('../src/model.js',import.meta.url),'utf8');for(const kind of ['box','ball','tube','bar','roof','wheel'])assert.ok(source.includes('"'+kind+' '),kind);
});
