import { parsePrompt } from './scenario.js';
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
