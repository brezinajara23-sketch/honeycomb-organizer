import {test} from 'node:test';
import assert from 'node:assert/strict';
import {newGrid,gridLayout,changeTopology} from '../dist/grid.js';
import {defaults} from '../dist/parameters.js';
import {panelPlan} from '../dist/panels.js';

test('single frame has five panels and preserves rear clearance',()=>{
  const layout=gridLayout({...newGrid(),rows:1,columns:1});
  layout.cells[0].values.tray_back_clearance=1;
  const p=panelPlan(layout,defaults);
  assert.equal(p.parts.filter(a=>a[1]).length,5);
  assert.equal(p.parts.at(-1)[4].tray_back_clearance,4);
  assert.deepEqual(p.oversize([180,180,180]),[]);
});
test('2x2 shares one back, one shelf and one upright',()=>{
  const p=panelPlan(gridLayout(newGrid()),defaults);
  assert.deepEqual(p.parts.filter(a=>a[1]).map(a=>a[0]),['bottom','top','left','right','back','upright','shelf']);
  assert.deepEqual(p.oversize([180,180,180]).map(a=>a[0]),['bottom','top','back','shelf']);
  assert.equal(p.parts.length,11);
});
test('staggered splits cannot accidentally add a divider across a tray',()=>{
  const grid=changeTopology(newGrid(),{row:0,column:0},'split-right');
  assert.throws(()=>panelPlan(gridLayout(grid),defaults,true),/continuous/);
});
test('repeated cuts have quantities and thin clips are blocked',()=>{
  const layout=gridLayout({...newGrid(),columns:4});
  assert.equal(panelPlan(layout,defaults).parts.find(a=>a[0]==='upright')[3],3);
  assert.throws(()=>panelPlan(layout,{...defaults,panel_thickness:1},true),/2.4 mm/);
});
