// Makes the engine part of the website's home page and the recorded reigns it shows:
// node site/build-home.mjs <home.js> <reigns.json>
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { inline, root } from '../bin/inline.js';
import { reignOf } from './reign.mjs';
import { toLink } from '../src/multiverse.js';
const order=['village-kind','village-whispers','city-taxes','mars-brink'];
writeFileSync(process.argv[2],inline({home:'site/home.js'}));
writeFileSync(process.argv[3],JSON.stringify(order.map(id=>{const {game:g,run}=reignOf(join(root,'site/reigns',id+'.json'));return {title:g.title,...g.page,link:toLink(run)};})));
