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
// Ready-made scenarios with natural disasters. The title in each brief names the run.
export const trials=[
  {id:'tornado',title:'Tornado season',prompt:'“Tornado season”: a coastal city of 140 residents in Queenstown needs reliable power. A tornado in month 4. High winds in month 9. An extreme tornado in month 15 for 2 months. Protect the grid and rebuild.'},
  {id:'flood',title:'The great flood',prompt:'“The great flood”: a megacity of 900 commuters on Tokyo Bay. High winds in month 3. An extreme flood in month 6 for 4 months. An earthquake in month 16. Keep the trains reliable.'},
  {id:'hurricane',title:'Hurricane coast',prompt:'“Hurricane coast”: 40 villagers in Colombo build homes by the sea. A hurricane every 7 seasons. A flood in season 15 for 3 seasons. Can resilience pay off?'},
  {id:'wildfire',title:'The dry years',prompt:'“The dry years”: a herd of 30 deer in Kyoto. A drought in season 3 for 5 seasons. A heatwave in season 9. A wildfire in season 12 for 3 seasons. Spring bloom in season 17. Can the habitat recover?'},
  {id:'meteor',title:'Red planet, hard sky',prompt:'“Red planet, hard sky”: 20 settlers on Mars. A dust devil in sol 4. A marsquake in sol 9. A meteor shower in sol 14 for 2 sols. A cold snap in sol 19. Protect the hull and save oxygen.'},
  {id:'surprise',title:'Anything can happen',prompt:'“Anything can happen”: 32 islanders in Kyoto, where frequent natural disasters may strike at random. Build up food and resilience, and see what survives 30 seasons.'}
];
