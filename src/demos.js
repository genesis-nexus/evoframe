import { parsePrompt } from './scenario.js';
import { simulate } from './engine.js';
import { compare } from './comparison.js';
import { located } from './environment.js';

// These are original synthetic inputs. The two experiments are also shipped as portable replays.
export function officeComparison(){
  const spec=located(parsePrompt('“One office, three bosses” starts with 40 engineers in Colombo. Hiring freeze from week 5 to week 10. A deadline in week 8. Performance reviews in week 14. Run 20 weeks.'));
  return compare(spec,['growth','resilience','reserves'].map(controller=>({controller})));
}
export function islandComparison(){
  const spec=parsePrompt('Can 32 islanders build a thriving village with limited food and a storm every six generations?',{seed:2645680042});
  return compare(located(spec,{planet:'earth',location:'kyoto',hour:8,length:6}));
}

export function directorDemo(){
  const spec=parsePrompt('“Studio after hours” follows 40 engineers in Colombo for 9 weeks. Office party in week 1. Team conflict in week 2. An employee resigns in week 3. Office expansion in week 4. Power outage in week 5. Scene “Lantern vigil” in week 6. Scene “Prototype exhibition” in week 7. Scene “Community food delivery” in week 8. Bankruptcy in week 9.',{seed:42});
  return simulate(located(spec,{planet:'earth',location:'colombo',hour:13,length:3}));
}
