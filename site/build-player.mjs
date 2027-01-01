// Makes the website's player page from the engine's own build: node site/build-player.mjs <out.html>
import { readFileSync,writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join } from 'node:path';
import { root } from '../bin/inline.js';
import { player } from './player-page.js';
execFileSync(process.execPath,[join(root,'bin/build.js')],{stdio:'ignore'});
const read=p=>readFileSync(join(root,p),'utf8');
writeFileSync(process.argv[2],player(read('dist/index.html'),read('site/player.js')));
