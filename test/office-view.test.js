import test from 'node:test';
import assert from 'node:assert/strict';
import { officeComparison } from '../src/demos.js';
import { occupiedBays } from '../web/tower.js';
import { officeActivity } from '../web/workplace.js';
import { assemble } from '../web/bakery.js';
import { climateOf } from '../web/climate.js';

test('Tower lights reflect occupancy, with a common starting scale and a finite capacity',()=>{
  assert.equal(occupiedBays(0,40),0);
  assert.equal(occupiedBays(25,0),0);
  assert.equal(occupiedBays(40,40),15);
  assert.equal(occupiedBays(400,400),15);
  assert.equal(occupiedBays(20,40),7.5);
  assert.equal(occupiedBays(400,40),28);
  const r=officeComparison();
  const values=r.lanes.map(l=>occupiedBays(l.frames.at(-1).state.people,l.spec.people));
  assert.ok(values[0]<values[2]&&values[2]<values[1]);
});
test('Office staff appear once each, with no occupied desks after a shutdown',()=>{
  const r=officeComparison();
  for(const lane of r.lanes)for(const frame of lane.frames){
    for(const people of [0,1,3,8,18,40,50,80,2000,frame.state.people]){
      const state={...frame.state,people};
      const {members,working,walker,total}=officeActivity({frame,state,start:r.spec.people});
      assert.equal(total,members+working+Number(walker));
      assert.ok(members<=3&&working>=0&&working<=8);
      assert.equal(total===0,people===0);
    }
  }
});
test('Pressure and mentoring change the visible grouping without changing the headcount',()=>{
  const render=(genes,events=[])=>officeActivity({start:40,state:{people:40},frame:{candidates:[{genes}],events}});
  const normal=render([55,25,20]),meeting=render([25,55,20]);
  const deadline=render([55,25,20],[{effect:'stress'}]);
  assert.equal(normal.total,meeting.total);
  assert.ok(meeting.members>normal.members);
  assert.equal(deadline.members,meeting.members);
  assert.equal(deadline.stressed,true);
});
test('Pieces that are drawn over never join the flat backdrop, so the board and the desks keep their contents',()=>{
  const {objects}=assemble({name:'workplace',args:[climateOf({},null),'green']}),busy=objects.filter(o=>o.shell||o.table||o.printer||o.station!==undefined);
  assert.equal(busy.length,12);
  assert.ok(busy.every(o=>o.live));
});
