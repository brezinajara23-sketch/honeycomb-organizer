import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {defaults, pinSides, sideBlockPositions, sideBlockHeight, sideSocketInset, maximumTrayHeight, trayBaseHeight, validate} from '../dist/parameters.js';
import {editProperty, gridLayout, joinedCorners, sideJoinedCorners, newGrid, updateCell, cellSettings} from '../dist/grid.js';
import {assembledParts} from '../dist/grid-stl.js';
import {makeSource} from '../dist/source.js';
import {draft} from '../dist/draft.js';

test('disabling pins and guides independently changes available tray height',()=>{
  const bare={...defaults,pin_top:false,pin_bottom:false,include_guides:false};
  assert.equal(trayBaseHeight(bare),bare.panel_thickness);
  assert(trayBaseHeight({...bare,include_guides:true})>trayBaseHeight(bare));
  assert(trayBaseHeight({...bare,pin_bottom:true})>trayBaseHeight(bare));
  assert(maximumTrayHeight(bare)>maximumTrayHeight(defaults));
  assert.equal(validate({...bare,corner_width:999,rail_width:0,pin_length:1}),null);
});

test('both cells must have pins enabled for a stacked joint',()=>{
  const grid=newGrid();
  updateCell(grid,1,0,{...cellSettings(grid,1,0),pin_top:false,pin_bottom:false});
  let {cells}=gridLayout(grid);
  assert.deepEqual(joinedCorners(cells[0],cells),[false,false]);
  assert.deepEqual(joinedCorners(cells[1],cells),[true,true]);
  for(const name of pinSides) editProperty(grid,name,false);
  cells=gridLayout(grid).cells;
  const stl=name=>new Uint8Array(readFileSync(new URL('../dist/'+name,import.meta.url))).buffer;
  const parts={module:stl('01-modul.stl'),tray:stl('02-vanicka.stl'),pins:stl('03-ctyri-cepy.stl')};
  assert(![...assembledParts(cells.map(cell=>({...cell,parts})) )].some(part=>part.kind==='pins'));
});

test('draft removes the corresponding geometry and SCAD export preserves both switches',()=>{
  const bare={...defaults,pin_top:false,pin_bottom:false,include_guides:false};
  assert(draft({...bare,pin_bottom:true}).length>draft(bare).length);
  assert(draft({...bare,include_guides:true}).length>draft(bare).length);
  const template=readFileSync(new URL('../dist/organizer.scad',import.meta.url),'utf8');
  const scad=makeSource(template,bare,'modul');
  assert.match(scad,/pin_top = false/);
  assert.match(scad,/include_guides = false/);
});

test('top and bottom socket options match only across facing sides',()=>{
  const grid=newGrid();
  editProperty(grid,'pin_bottom',false);
  let {cells}=gridLayout(grid);
  assert.deepEqual(joinedCorners(cells[0],cells),[false,false]);
  updateCell(grid,0,0,{...cellSettings(grid,0,0),pin_top:false,pin_bottom:true});
  cells=gridLayout(grid).cells;
  assert.deepEqual(joinedCorners(cells[0],cells),[true,true]);
  updateCell(grid,1,0,{...cellSettings(grid,1,0),pin_top:false,pin_bottom:true});
  cells=gridLayout(grid).cells;
  assert.deepEqual(joinedCorners(cells[0],cells),[false,false]);
});

test('one-sided sockets reduce tray clearance only on their own side',()=>{
  const base={...defaults,include_guides:false};
  const top={...base,pin_top:true,pin_bottom:false},bottom={...base,pin_top:false,pin_bottom:true};
  assert.equal(trayBaseHeight(top),defaults.panel_thickness);
  assert.equal(trayBaseHeight(bottom),defaults.panel_thickness+defaults.socket_depth);
  assert.equal(maximumTrayHeight(top),maximumTrayHeight(bottom));
  assert(maximumTrayHeight(top)>maximumTrayHeight(base));
});

test('legacy saved cells retain their previous socket sides',()=>{
  const grid=newGrid();
  grid.cells['0,0']={include_pins:true,pin_side:'top'};
  grid.cells['0,1']={include_pins:false,pin_side:'both'};
  assert.deepEqual(pinSides.map(k=>cellSettings(grid,0,0)[k]),[true,false,false,false]);
  assert.deepEqual(pinSides.map(k=>cellSettings(grid,0,1)[k]),[false,false,false,false]);
});

test('matching left and right sockets add four horizontal pins on their seam',()=>{
  const grid=newGrid();
  for(const name of pinSides) editProperty(grid,name,false);
  updateCell(grid,0,0,{...cellSettings(grid,0,0),pin_right:true});
  updateCell(grid,0,1,{...cellSettings(grid,0,1),pin_left:true});
  const {cells}=gridLayout(grid);
  assert.deepEqual(sideJoinedCorners(cells[1],cells),[true,true,true,true]);
  assert.deepEqual(sideJoinedCorners(cells[3],cells),[false,false,false,false]);
  const stl=name=>new Uint8Array(readFileSync(new URL('../dist/'+name,import.meta.url))).buffer;
  const parts={module:stl('01-modul.stl'),tray:stl('02-vanicka.stl'),pins:stl('03-ctyri-cepy.stl')};
  const pins=[...assembledParts(cells.map(cell=>({...cell,parts})))].filter(part=>part.kind==='pins');
  assert.equal(pins.length,1);
  const buffer=new DataView(pins[0].stl);
  assert.equal(buffer.byteLength,parts.pins.byteLength);
  const xs=[];
  for(let f=0;f<buffer.getUint32(80,true);f++) for(let j=0;j<3;j++)
    xs.push(buffer.getFloat32(96+f*50+j*12,true));
  assert(Math.abs(Math.min(...xs)-(140-defaults.pin_length/2))<1e-4);
  assert(Math.abs(Math.max(...xs)-(140+defaults.pin_length/2))<1e-4);
});

test('side sockets sit halfway up each reinforcement without changing tray limits',()=>{
  const values={...defaults,pin_left:true,pin_right:true};
  const [low,high]=sideBlockPositions(values);
  const half=sideBlockHeight(values)/2, inset=sideSocketInset(values);
  assert.equal(low+half,inset);
  assert.equal(high+half,values.module_height-inset);
  assert(Math.abs(maximumTrayHeight(values)-59.7)<1e-8);
  assert.equal(validate({...values,tray_height:59.7}),null);
  assert.equal(validate({...values,tray_height:59.8})[0],'tray_height');
});
