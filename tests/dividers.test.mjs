import test from 'node:test';
import assert from 'node:assert/strict';
import {dividerLayout,gridSpec} from '../dist/dividers.js';
import {defaults} from '../dist/parameters.js';
test('tray segments respect shared wall overrides and proportional sizing',()=>{
  assert.equal(dividerLayout(defaults).segments.length,0);
  const grid={...gridSpec(defaults),x:[1,2],y:[1,1],walls:{x0_0:'off',y1_0:'hex'}};
  const {xs,segments}=dividerLayout({...defaults,tray_grid:JSON.stringify(grid)});
  assert.equal(xs[1].size,2*xs[0].size);
  assert.equal(segments.length,3);
  assert.equal(segments.filter(s=>s[6]==='hex').length,1);
});
