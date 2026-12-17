import test from 'node:test';
import assert from 'node:assert/strict';
import {dividerLayout,gridSpec,trackControl,ratioPair} from '../dist/dividers.js';
import {defaults} from '../dist/parameters.js';
test('tray segments respect shared wall overrides and proportional sizing',()=>{
  assert.equal(dividerLayout(defaults).segments.length,0);
  const grid={...gridSpec(defaults),x:[1,2],y:[1,1],walls:{x0_0:'off',y1_0:'hex'}};
  const {xs,segments}=dividerLayout({...defaults,tray_grid:JSON.stringify(grid)});
  assert.equal(xs[1].size,2*xs[0].size);
  assert.equal(segments.length,3);
  assert.equal(segments.filter(s=>s[6]==='hex').length,1);
});

test('front and cross dividers leave space for the finger grip',()=>{
  const grid={...gridSpec(defaults),x:[1,1],y:[1,5,5],height:100};
  const v={...defaults,tray_grid:JSON.stringify(grid)};
  const center=v.module_width/2-v.panel_thickness-v.tray_side_clearance;
  const {segments}=dividerLayout(v);
  for(const [vertical,start,line,len,t,h] of segments){
    const x=vertical?line:start, y=vertical?start:line;
    if(y<v.tray_wall+14 && x<center+v.grip_radius && x+(vertical?t:len)>center-v.grip_radius)
      assert.ok(v.tray_bottom+h<=v.tray_height-v.grip_radius-1);
  }
  assert.ok(segments.some(s=>s[5]===v.tray_height-v.tray_bottom));
});

test('grip transitions join both levels with a 6 mm radius',()=>{
  const grid={...gridSpec(defaults),x:[1,1],height:100};
  const {segments}=dividerLayout({...defaults,tray_grid:JSON.stringify(grid)});
  const [low,bend,high]=segments;
  assert.equal(bend[3],12);
  assert.equal(bend[7][0][1],low[5]);
  assert.equal(bend[7].at(-1)[1],high[5]);
  assert.ok(bend[7].length>30);
});

test('divider units round trip and preserve relative sibling sizes',()=>{
  for(const [unit,value] of [['percent',25],['mm',30],['ratio',1]]){
    const c=trackControl([1,1,2],0,120,unit);
    assert.equal(c.value,value);
    assert.equal(c.weight(value),1);
    const newWeight=c.weight(c.max);
    assert.ok(Math.abs(120/(newWeight+3)-3)<1e-8);
  }
  assert.equal(trackControl([1,1],0,120,'mm').weight(40),0.5);
  assert.equal(trackControl([1,1],0,120,'percent').weight(75),3);
});

test('integer ratio represents the selected track against all others',()=>{
  assert.deepEqual(ratioPair([1,1,2],0),[1,3]);
  assert.deepEqual(ratioPair([1.5,1],0),[3,2]);
});
