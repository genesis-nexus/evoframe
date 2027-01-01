#!/usr/bin/env node
// Moves drawings that players saved from their app into the catalogue that ships with it:
//   node bin/things.js                          lists the catalogue and its size
//   node bin/things.js evoframe-drawings.json   checks each drawing and adds the sound ones
import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { bytes, LIMIT, shapes, thingOf, things } from '../src/things.js';

const file=new URL('../src/things.js',import.meta.url);
// Works out which lines join the catalogue, and says why the others do not.
export function review(data,room=LIMIT-bytes){
  if(data?.format!=='evoframe/drawings-1'||!data.things||typeof data.things!=='object')throw Error('This file holds no drawings.');
  const lines=[],notes=[];
  for(const [raw,parts] of Object.entries(data.things)){
    const name=raw.toLowerCase().trim(),found=/^[a-z][a-z -]{1,31}$/.test(name)&&Array.isArray(parts)?shapes(parts):null;
    if(!found){notes.push(name.slice(0,32)+': not a sound drawing');continue;}
    if(thingOf(name)){notes.push(name+': the catalogue already draws this as '+thingOf(name));continue;}
    const clean=parts.map(p=>String(p).trim().replace(/\s+/g,' ')),line=name+'|'+(name.endsWith('s')?'':name+'s')+'|'+clean.join(';');
    if(/[`\\$|]/.test(clean.join(''))){notes.push(name+': holds a character that does not belong in a drawing');continue;}
    if(line.length+1>room){notes.push(name+': no room left. The catalogue keeps to '+LIMIT/1000+' KB');continue;}
    room-=line.length+1;lines.push(line);notes.push(name+': added, '+found.parts.length+' shapes, '+line.length+' bytes');
  }
  return {lines,notes};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  if(process.argv[2]){
    const {lines,notes}=review(JSON.parse(readFileSync(process.argv[2],'utf8'))),source=readFileSync(file,'utf8'),end=source.indexOf('\n`;\nconst lines=');
    if(end<0)throw Error('The catalogue has moved in src/things.js.');
    if(lines.length)writeFileSync(file,source.slice(0,end+1)+lines.join('\n')+source.slice(end));
    console.log(notes.join('\n'));
  }else console.log([...things.keys()].join(', ')+'\n'+things.size+' things, '+(bytes/1000).toFixed(1)+' of '+LIMIT/1000+' KB');
}
