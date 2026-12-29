import { movieHTML } from './assistant.js';
import { wallpaperHTML } from './wallpaper.js';
import { root,inline } from './inline.js';
import { mkdirSync,readdirSync,writeFileSync,readFileSync } from 'node:fs';
import { join } from 'node:path';
const read=p=>readFileSync(join(root,'web',p),'utf8');
const stills=Object.fromEntries(readdirSync(join(root,'web','previews')).filter(f=>f.endsWith('.webp')).sort().map(f=>[f.slice(0,-5),'data:image/webp;base64,'+readFileSync(join(root,'web','previews',f)).toString('base64')]));
const script=inline({app:'web/app.js'},'app');
const html=read('index.html').replace('/*APP_STYLE*/',()=>read('style.css')).replace('/*APP_PREVIEWS*/',()=>JSON.stringify(stills)).replace('/*APP_SCRIPT*/',()=>script);
mkdirSync(join(root,'dist'),{recursive:true});
writeFileSync(join(root,'dist','index.html'),html);
writeFileSync(join(root,'dist','office.html'),html.replace('<body>','<body data-start="office">'));
writeFileSync(join(root,'dist','director.html'),html.replace('<body>','<body data-start="director">'));
// The macOS wallpaper app fills the replay marker with the run a person picks.
writeFileSync(join(root,'dist','wallpaper.html'),wallpaperHTML(null,html));
const demo=JSON.parse(readFileSync(join(root,'examples','colombo-assistant.json'),'utf8'));
writeFileSync(join(root,'dist','colombo-assistant.html'),movieHTML(demo,html));
console.log('Built dist/index.html, dist/office.html, dist/director.html, dist/wallpaper.html and dist/colombo-assistant.html');
