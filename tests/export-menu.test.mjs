import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

test('export menu keeps ZIP payload choices and all download actions',()=>{
  const html=readFileSync(new URL('../dist/index.html',import.meta.url),'utf8');
  const keys=(src,attr)=>Array.from(src.matchAll(new RegExp('data-'+attr+'="([^"]+)"','g')),m=>m[1]);
  assert.deepEqual(keys(html,'format'),['3mf','stl','zip']);
  assert.deepEqual(keys(html,'inner'),['3mf','stl']);
  const [files,archives]=html.split('data-output="file"')[1].split('data-output="zip"');
  assert.deepEqual(keys(files,'export'),['assembled','panel-grid-single','cell-assembly','panels-single','module','tray','pins']);
  assert.deepEqual(keys(archives.split('</div>')[0],'export'),['grid','panel-grid','panels']);
  assert.equal(keys(html,'export').length,11);
});
