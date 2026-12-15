import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {defaults, maximumTrayHeight, trayBaseHeight, validate} from '../dist/parameters.js';
import {editProperty, gridLayout, joinedCorners, newGrid, updateCell, cellSettings} from '../dist/grid.js';
import {assembledParts} from '../dist/grid-stl.js';
import {makeSource} from '../dist/source.js';
import {draft} from '../dist/draft.js';

test('disabling pins and guides independently changes available tray height',()=>{
  const bare={...defaults,include_pins:false,include_guides:false};
  assert.equal(trayBaseHeight(bare),bare.panel_thickness);
  assert(trayBaseHeight({...bare,include_guides:true})>trayBaseHeight(bare));
  assert(trayBaseHeight({...bare,include_pins:true})>trayBaseHeight(bare));
  assert(maximumTrayHeight(bare)>maximumTrayHeight(defaults));
  assert.equal(validate({...bare,corner_width:999,rail_width:0,pin_length:1}),null);
});

test('both cells must have pins enabled for a stacked joint',()=>{
  const grid=newGrid();
  updateCell(grid,1,0,{...cellSettings(grid,1,0),include_pins:false});
  let {cells}=gridLayout(grid);
  assert.deepEqual(joinedCorners(cells[0],cells),[false,false]);
  assert.deepEqual(joinedCorners(cells[1],cells),[true,true]);
  editProperty(grid,'include_pins',false);
  cells=gridLayout(grid).cells;
  const stl=name=>new Uint8Array(readFileSync(new URL('../dist/'+name,import.meta.url))).buffer;
  const parts={module:stl('01-modul.stl'),tray:stl('02-vanicka.stl'),pins:stl('03-ctyri-cepy.stl')};
  assert(![...assembledParts(cells.map(cell=>({...cell,parts})) )].some(part=>part.kind==='pins'));
});

test('draft removes the corresponding geometry and SCAD export preserves both switches',()=>{
  const bare={...defaults,include_pins:false,include_guides:false};
  assert(draft({...bare,include_pins:true}).length>draft(bare).length);
  assert(draft({...bare,include_guides:true}).length>draft(bare).length);
  const template=readFileSync(new URL('../dist/organizer.scad',import.meta.url),'utf8');
  const scad=makeSource(template,bare,'modul');
  assert.match(scad,/include_pins = false/);
  assert.match(scad,/include_guides = false/);
});

test('top and bottom socket options match only across facing sides',()=>{
  const grid=newGrid();
  editProperty(grid,'pin_side','top');
  let {cells}=gridLayout(grid);
  assert.deepEqual(joinedCorners(cells[0],cells),[false,false]);
  updateCell(grid,0,0,{...cellSettings(grid,0,0),pin_side:'bottom'});
  cells=gridLayout(grid).cells;
  assert.deepEqual(joinedCorners(cells[0],cells),[true,true]);
  updateCell(grid,1,0,{...cellSettings(grid,1,0),pin_side:'bottom'});
  cells=gridLayout(grid).cells;
  assert.deepEqual(joinedCorners(cells[0],cells),[false,false]);
});

test('one-sided sockets reduce tray clearance only on their own side',()=>{
  const base={...defaults,include_guides:false};
  const top={...base,pin_side:'top'},bottom={...base,pin_side:'bottom'};
  assert.equal(trayBaseHeight(top),defaults.panel_thickness);
  assert.equal(trayBaseHeight(bottom),defaults.panel_thickness+defaults.socket_depth);
  assert.equal(maximumTrayHeight(top),maximumTrayHeight(bottom));
  assert(maximumTrayHeight(top)>maximumTrayHeight(base));
});
