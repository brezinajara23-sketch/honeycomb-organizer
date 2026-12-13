import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {newGrid,editProperty,updateCell,cellSettings,gridLayout} from '../dist/grid.js';
import {defaults,maximumTrayHeight,validate,holeShapes} from '../dist/parameters.js';
import {gridSTL} from '../dist/grid-stl.js';
import {draft} from '../dist/draft.js';

const file=name=>new Uint8Array(readFileSync(new URL('../dist/'+name,import.meta.url))).buffer;
const parts={module:file('01-modul.stl'),tray:file('02-vanicka.stl'),pins:file('03-ctyri-cepy.stl')};
const count=b=>new DataView(b).getUint32(80,true);
const entries=g=>gridLayout(g).cells.map(c=>({...c,parts}));
test('2x2 grid and independent overrides',()=>{
 const g=newGrid();
 assert.deepEqual(entries(g).map(c=>c.label),['A1','B1','A2','B2']);
 updateCell(g,1,1,{...defaults,tray_height:35});
 editProperty(g,'module_width',152);
 assert.equal(gridLayout(g).width,304);
 assert.equal(cellSettings(g,1,1).tray_height,35);
 assert.equal(cellSettings(g,0,1).tray_height,48);
});
test('tray clears the corner sockets',()=>{
 const h=maximumTrayHeight(defaults);
 assert.equal(validate({...defaults,tray_height:h}),null);
 assert.equal(validate({...defaults,tray_height:h+.1})[0],'tray_height');
});
test('all eight draft patterns have finite vertices',()=>{
 assert.equal(Object.keys(holeShapes).length,8);
 for(const hole_shape in holeShapes) for(const tray of [true,false]){
  const mesh=draft({...defaults,hole_shape},tray);
  assert(mesh.length>0 && mesh.length%9===0 && mesh.every(Number.isFinite));
 }
});
test('STL contains four modules, four trays and two sets of pins in place',()=>{
 const data=gridSTL(entries(newGrid())),v=new DataView(data);
 const body=count(parts.module)+count(parts.tray), pins=count(parts.pins);
 assert.equal(count(data),body*4+pins*2);
 assert.equal(data.byteLength,84+50*count(data));
 const max=[0,0,0],min=[Infinity,Infinity,Infinity];
 for(let i=0;i<count(data);i++) for(let j=0;j<3;j++){
  const p=[0,1,2].map(k=>v.getFloat32(96+50*i+12*j+4*k,true));
  p.forEach((a,k)=>{max[k]=Math.max(a,max[k]);min[k]=Math.min(a,min[k]);});
  if(i>=body && i<body+pins){
   assert(Math.abs(p[2]-90)<4.21);
   assert(Math.min(...[7.5,132.5].map(x=>Math.abs(p[0]-x)))<2.41);
   assert(Math.min(...[7.5,147.5].map(y=>Math.abs(p[1]-y)))<2.41);
  }
 }
 assert.deepEqual(max,[280,155,180]);assert.deepEqual(min,[0,0,0]);
});
test('single row without trays has no pins',()=>{
 const grid=newGrid();grid.rows=1;editProperty(grid,'include_tray',false);
 assert.equal(count(gridSTL(entries(grid))),count(parts.module)*2);
});
test('English labels and error messages',async()=>{
 globalThis.localStorage={getItem:()=> 'en'};
 try {
  const {t}=await import('../dist/language.js?test');
  const {fields}=await import('../dist/parameters.js');
  for(const [,label] of fields)assert.notEqual(t(label),label);
  assert.match(t(validate({...defaults,pin_length:16})[1]),/Pin length/);
 } finally {delete globalThis.localStorage;}
});
