import { bytes,shapes,thingOf } from '../src/things.js';

// The drawings that this player has learned. When a connected AI needs a thing that the
// catalogue lacks, it designs one from simple shapes. The design is checked and kept in this
// browser, so the next scene has it at once, and the model is told that it is there. What is
// used least makes room when the shelf is full, so it never grows past its limits.
export const SHELF={things:80,bytes:48000},KEY='evoframe.drawings';
let shelf=null;
const fresh=()=>({things:{},wanted:{}});
function open(){
  if(shelf)return shelf;shelf=fresh();
  try{const saved=JSON.parse(localStorage.getItem(KEY)||'null');for(const [name,x] of Object.entries(saved?.things||{}))put(name,x.parts,x.uses,x.last);for(const [name,n] of Object.entries(saved?.wanted||{}).slice(0,60))if(+n>0)shelf.wanted[name.slice(0,32)]=+n;}catch{/* a private window keeps nothing */}
  return shelf;
}
const size=()=>JSON.stringify(shelf.things).length;
function put(name,parts,uses=1,last=Date.now()){
  if(typeof name!=='string'||!/^[\p{L}\p{N}' -]{2,32}$/u.test(name)||thingOf(name)||!Array.isArray(parts)||!shapes(parts))return false;
  shelf.things[name]={parts:parts.map(p=>p.trim().replace(/\s+/g,' ')),uses:Math.max(1,+uses||1),last:+last||0};delete shelf.wanted[name];return true;
}
function keep(){
  // The least used go first, and among those the ones that nobody has seen for longest.
  for(;;){const list=Object.entries(shelf.things);if(list.length<=SHELF.things&&size()<=SHELF.bytes)break;list.sort(([,a],[,b])=>a.uses-b.uses||a.last-b.last);delete shelf.things[list[0][0]];}
  const wanted=Object.entries(shelf.wanted).sort((a,b)=>b[1]-a[1]).slice(0,60);shelf.wanted=Object.fromEntries(wanted);
  try{localStorage.setItem(KEY,JSON.stringify(shelf));}catch{/* full or private: it lasts for this visit */}
}
// The names to offer to a model, the most used first.
export const learned=()=>Object.entries(open().things).sort(([,a],[,b])=>b.uses-a.uses).map(([name])=>name).slice(0,60);
export const drawing=name=>open().things[name]?.parts||null;
// Takes in what a scene brings, and lends it what the shelf already has. The scene keeps a copy
// of each design, so that a saved or shared run looks the same everywhere.
export function furnish(scene){
  open();let changed=false;
  for(const t of scene?.things||[]){
    if(thingOf(t.what))continue;
    if(t.parts){if(put(t.what,t.parts,(shelf.things[t.what]?.uses||0)+1))changed=true;}
    else if(shelf.things[t.what]){t.parts=shelf.things[t.what].parts;shelf.things[t.what].uses++;shelf.things[t.what].last=Date.now();changed=true;}
    else{shelf.wanted[t.what]=(shelf.wanted[t.what]||0)+1;changed=true;}
  }
  if(changed)keep();return scene;
}
export function forget(name){open();delete shelf.things[name];keep();}
// A file of drawings to pass on, and the way back in. Every design is checked again.
export const pack=()=>JSON.stringify({format:'evoframe/drawings-1',things:Object.fromEntries(Object.entries(open().things).map(([name,x])=>[name,x.parts]))},null,1);
export function unpack(text){
  const data=JSON.parse(text);if(data?.format!=='evoframe/drawings-1'||!data.things||typeof data.things!=='object')throw Error('This file holds no drawings.');
  open();let n=0;for(const [name,parts] of Object.entries(data.things).slice(0,SHELF.things))if(put(name.toLowerCase(),parts))n++;
  if(!n)throw Error('None of these drawings could be read, or all of them are in the catalogue already.');keep();return n;
}
export const stock=()=>{open();return {things:Object.entries(shelf.things).map(([name,x])=>({name,uses:x.uses,parts:x.parts.length})).sort((a,b)=>b.uses-a.uses),wanted:Object.entries(shelf.wanted).map(([name,n])=>({name,n})),bytes:size(),core:bytes};};
