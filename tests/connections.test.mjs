import {test} from 'node:test';
import assert from 'node:assert/strict';
import {defaults,maximumTrayHeight,hasPins,validate} from '../dist/parameters.js';
import {newGrid,connections,gridLayout,editProperty,joinedPinCount,changeTopology} from '../dist/grid.js';
import {panelPlan} from '../dist/panels.js';
import {printPartDimensions} from '../dist/printer-fit.js';
import {assembledParts} from '../dist/grid-stl.js';

test('tracks and disabled hardware free the pin clearance',()=>{
  for(const connection of ['none','slide','butterfly']){
    const v={...defaults,connection,pin_left:true,pin_right:true};
    assert(!hasPins(v));
    assert(maximumTrayHeight(v)>maximumTrayHeight(defaults));
    assert.equal(validate(v),null);
    if(connection!=='none') assert.equal(validate({...v,panel_thickness:2})[0],'panel_thickness');
    assert.deepEqual(printPartDimensions(v).case,connection==='slide'?[141.2,91.2,155]:[140,90,155]);
  }
});
test('mixed edges get warnings and never receive phantom pins',()=>{
  const g=newGrid();
  g.cells['0,0']={connection:'slide'};
  const {cells}=gridLayout(g);
  assert.deepEqual(connections(cells).conflicts,['A2–A1']);
  assert.equal(joinedPinCount(cells[0],cells),0);
  assert.throws(()=>panelPlan(gridLayout(g),defaults,true),/Flat/);
  g.cells['0,0'].connection='none';
  assert.equal(panelPlan(gridLayout(g),defaults).sockets.top.length,4);
});
test('staggered cells share two keys per contact and report offset pin pairs',()=>{
  const g=changeTopology(newGrid(),{row:0,column:0},'split-right');
  assert.equal(connections(gridLayout(g).cells).partial.length,2);
  editProperty(g,'connection','butterfly');
  const {cells}=gridLayout(g);
  assert.equal(connections(cells).keys.length,6);
  g.widths[0]=15;
  assert.equal(connections(gridLayout(g).cells).short.length,1);
});
test('assembled keys lie along each matching edge',()=>{
  const g=newGrid();
  for(const [k,v] of [['connection','butterfly'],['pin_left',true],['pin_right',true]]) editProperty(g,k,v);
  const {cells}=gridLayout(g);
  const pins=new ArrayBuffer(134);
  new DataView(pins).setUint32(80,1,true);
  const keys=[...assembledParts(cells.map(c=>({...c,parts:{pins}})))];
  assert.equal(keys.length,8);
  const positions=keys.map(k=>[96,100,104].map(i=>new DataView(k.stl).getFloat32(i,true)));
  assert(positions.some(p=>String(p)==='60,7,90'));
  assert(positions.some(p=>String(p)==='140,17,35'));
});
