// Optional integration check for the standalone HTML. No server or browser driver.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync, mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { inline } from '../bin/inline.js';

const browser=['google-chrome','chromium','chromium-browser'].find(cmd=>
  spawnSync(cmd,['--version'],{timeout:5000,encoding:'utf8'}).status===0);

// Run the checks inside the test document after its bundled module has started.
// The page uses only local fixtures, including a stubbed model response.
async function exercise(){
  const el=id=>document.getElementById(id);
  const check=(ok,why)=>{if(!ok)throw Error(why);};
  const jump=t=>{el('seek').value=t;el('seek').dispatchEvent(new Event('input'));};
  const click=id=>el(id).click();
  const shot=i=>el('shotList').children[i-1].click();
  const fit=()=>check(el('inspect').getBoundingClientRect().right<=innerWidth+1&&el('scrub').clientWidth>=30,'Clipped controls');
  try{
    let calls=0;
    window.fetch=async(url,options)=>{
      calls++;
      check(url==='http://127.0.0.1:11434/v1/chat/completions'&&!options.headers.Authorization,'Unexpected model target');
      const content=JSON.stringify({move:'present',light:'warm',focus:'table',props:['easel']});
      return Response.json({choices:[{message:{content}}]});
    };
    jump(16.5);fit();check(el('gen').textContent.includes('16'),'Office week');
    const enter=document.querySelector('.lane:nth-child(2) .enter');
    enter.click();check(el('stage').classList.contains('inside'),'Enter office');
    enter.click();check(document.querySelectorAll('.lane:not([hidden])').length===3,'Return to comparison');
    click('browse');click('afterHours');click('scenes');
    check(el('shotList').children.length===9,'Director listing');shot(6);
    check(el('source').textContent==='Offline examples','Unfamiliar name');
    click('watch');jump(6.55);fit();check(el('story').textContent.includes('Lantern vigil'),'Watch');
    click('perspective');jump(4.5);click('scenes');
    el('sceneName').value='Seed swap';el('alter').requestSubmit();
    jump(4.5);check(el('story').textContent.includes('Seed swap'),'Branch');
    click('history');document.querySelector('[data-run="0"]').click();jump(4.6);
    check(el('story').textContent.includes('Seed swap')&&calls===0,'Offline reload');
    click('scenes');el('mode').value='chat';el('mode').dispatchEvent(new Event('change'));
    el('directorModel').value='mock';click('redraw');
    await new Promise(resolve=>setTimeout(resolve,80));
    click('history');document.querySelector('[data-run="0"]').click();jump(4.6);click('scenes');
    check(el('source').textContent==='Local chat'&&calls===4,'Model choices and recording');
    document.body.textContent='PLAYER_PASS_'+innerWidth;
  }catch(err){
    document.body.textContent='PLAYER_ERROR_'+err.message;
  }
}

test('Offline app controls, scene history and local direction work on wide and narrow screens',
  {skip:browser?false:'Chrome or Chromium required for optional UI checks'},()=>{
    const dir=mkdtempSync(join(tmpdir(),'evoframe-player-'));
    try{
      const source=readFileSync('web/index.html','utf8')
        .replace('<body>','<body data-start="office">')
        .replace('/*APP_STYLE*/',()=>readFileSync('web/style.css','utf8'))
        .replace('/*APP_SCRIPT*/',()=>inline({app:'web/app.js'})+'\n('+exercise.toString()+')()');
      const path=join(dir,'player.html');writeFileSync(path,source);
      for(const width of [1366,390]){
        // Chrome itself sometimes crashes on a CI machine, which ends it with a signal. Only that
        // is tried again. A check that fails in the page ends with status 0 and fails at once.
        let run;
        for(let attempt=1;attempt<=3;attempt++){
          run=spawnSync(browser,['--headless','--disable-gpu','--disable-background-networking',
            '--user-data-dir='+join(dir,'profile-'+width+'-'+attempt),'--no-first-run','--window-size='+width+',840',
            '--virtual-time-budget=2500','--dump-dom',pathToFileURL(path).href],
            {timeout:30000,maxBuffer:2000000,encoding:'utf8'});
          if(!run.signal)break;
        }
        assert.equal(run.status,0,run.error?.message||run.stderr.slice(-350));
        assert.ok(run.stdout.includes('>PLAYER_PASS_'),run.stdout.slice(-350));
      }
    }finally{rmSync(dir,{recursive:true,force:true});}
  });
