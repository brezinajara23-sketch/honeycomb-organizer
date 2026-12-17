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
test('repeated cuts have quantities and thin panels are blocked',()=>{
  const layout=gridLayout({...newGrid(),columns:4});
  assert.equal(panelPlan(layout,defaults).parts.find(a=>a[0]==='upright')[3],3);
  assert.throws(()=>panelPlan(layout,{...defaults,panel_thickness:1},true),/2.4 mm/);
});

import {spreadPanels} from '../dist/panels.js';
import {combineSTL} from '../dist/grid-stl.js';
import {export3MF} from '../dist/export-3mf.js';
import {strFromU8,unzipSync} from '../dist/vendor/fflate.js';

test('single-file exports place every copy separately without editing the input',()=>{
  const mesh=new ArrayBuffer(134);
  new DataView(mesh).setUint32(80,1,true);
  const groups=[{qty:3,dims:[20,30],mesh,kind:'module',name:'shelf',values:defaults}];
  const data=new DataView(combineSTL(spreadPanels(groups)));
  assert.equal(data.getUint32(80,true),3);
  assert.equal(data.getFloat32(146,true),26);
  assert.equal(data.getFloat32(200,true),36);
  assert.equal(new DataView(mesh).getFloat32(96,true),0);
  const xml=strFromU8(unzipSync(export3MF(spreadPanels(groups)))['3D/3dmodel.model']);
  assert.equal(xml.match(/<item /g).length,3);
  assert.match(xml,/shelf 3/);
});

test('grid pins follow the exposed faces of each cell and omit internal seams',()=>{
  const layout=gridLayout(newGrid());
  const plan=panelPlan(layout,defaults);
  assert.deepEqual(plan.sockets.top,plan.sockets.bottom);
  assert.equal(plan.sockets.top.length,8);
  assert.equal(plan.parts.filter(([name])=>name==='back').length,1);
  for(const c of layout.cells) Object.assign(c.values,{pin_top:false,pin_bottom:false});
  layout.cells[0].values.pin_bottom=true;
  layout.cells[0].values.pin_right=true;
  assert.ok(Object.values(panelPlan(layout,defaults).sockets).every(a=>!a.length));
  layout.cells[0].values.pin_left=true;
  layout.cells[1].values.pin_right=true;
  const {left,right}=panelPlan(layout,defaults).sockets;
  assert.equal(left.length,4);
  assert.deepEqual(left,right);
  assert.ok(left.every(([y,z])=>z>90 && y<defaults.module_depth-defaults.panel_thickness-3));
});

test('narrow 1x2 Flat frame uses only outer corner dovetails and a flush back',()=>{
  const layout=gridLayout({...newGrid(),rows:2,columns:1,widths:[50],heights:[50,50],
    common:{module_depth:55,tray_height:25}});
  const plan=panelPlan(layout,layout.cells[0].values);
  const vars=Object.fromEntries(plan.config.split('\n').map(line=>{
    const [key,value]=line.slice(0,-1).split('=');
    return [key,JSON.parse(value)];
  }));
  for(const [ends,size] of [[vars.xc,50],[vars.yc,100]]){
    assert.equal(ends.length,2);
    assert.ok(ends[0]<14 && ends[1]>size-14);
    assert.equal(ends[0]+ends[1],size);
  }
  assert.equal(plan.parts.find(p=>p[0]==='shelf')[2][1],55-defaults.panel_thickness-0.35);
  assert.equal(plan.parts.filter(p=>p[1]).length,6);
});

test('low frames avoid overlapping rear dovetails',()=>{
  const layout=gridLayout({...newGrid(),rows:1,columns:1,heights:[36],common:{include_tray:false}});
  const p=panelPlan(layout,layout.cells[0].values);
  assert.match(p.config,/yc=\[18\];/);
});

test('open Flat frames omit the back',()=>{
  const plan=panelPlan(gridLayout(newGrid()),{...defaults,open_back:true});
  assert.equal(plan.parts.some(([name])=>name==='back'),false);
});
