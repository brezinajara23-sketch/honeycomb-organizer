import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { changeTopology, editProperty, cellSettings, newGrid, updateCell } from '../dist/grid.js';
import { assembledParts } from '../dist/grid-stl.js';
import { export3MF } from '../dist/export-3mf.js';
import { strFromU8, unzipSync, zipSync } from '../dist/vendor/fflate.js';

const stl=name=>new Uint8Array(readFileSync(new URL('../dist/'+name,import.meta.url))).buffer;
const parts={module:stl('01-modul.stl'),tray:stl('02-vanicka.stl'),pins:stl('03-ctyri-cepy.stl')};
const model=bytes=>strFromU8(unzipSync(bytes)['3D/3dmodel.model']);

test('changing a shared case color preserves independent tray colors and split inherits colors',()=>{
  const grid=newGrid();
  updateCell(grid,0,0,{...cellSettings(grid,0,0),tray_color:'#123456'});
  editProperty(grid,'case_color','#abcdef');
  assert.equal(cellSettings(grid,1,1).case_color,'#abcdef');
  assert.equal(cellSettings(grid,0,0).tray_color,'#123456');
  const split=changeTopology(grid,{row:0,column:0},'split-right');
  assert.equal(cellSettings(split,0,1).tray_color,'#123456');
});

test('assembled 3MF contains package metadata, separate meshes, and their color resources',()=>{
  const values={...cellSettings(newGrid(),0,0),case_color:'#123456',tray_color:'#fedcba'};
  const data=export3MF(assembledParts([{x:0,z:0,label:'A1',values,parts}]));
  const files=unzipSync(data);
  assert.match(strFromU8(files['_rels/.rels']),/Target="\/3D\/3dmodel.model"/);
  assert.ok(files['[Content_Types].xml']);
  const xml=model(data);
  assert.match(xml,/displaycolor="#123456"/);
  assert.match(xml,/displaycolor="#FEDCBA"/);
  assert.match(xml,/name="A1 – Case" pid="1" pindex="0"/);
  assert.match(xml,/name="A1 – Tray" pid="1" pindex="1"/);
  assert.equal((xml.match(/<item /g)??[]).length,2);
  assert.equal((xml.match(/<triangle /g)??[]).length,
    new DataView(parts.module).getUint32(80,true)+new DataView(parts.tray).getUint32(80,true));
});
test('ZIP can contain independently colored 3MF print files',()=>{
  const values={...cellSettings(newGrid(),0,0),case_color:'#112233',tray_color:'#445566'};
  const data=zipSync({
    'A1-case.3mf':export3MF([{kind:'module',label:'A1',values,stl:parts.module}]),
    'A1-tray.3mf':export3MF([{kind:'tray',label:'A1',values,stl:parts.tray}]),
  });
  const files=unzipSync(data);
  assert.match(model(files['A1-case.3mf']),/displaycolor="#112233"/);
  assert.match(model(files['A1-tray.3mf']),/displaycolor="#445566"/);
});
