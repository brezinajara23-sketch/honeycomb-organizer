import { test } from 'node:test';
import assert from 'node:assert/strict';
import { defaults } from '../dist/parameters.js';
import { fitsBuildVolume, printPartDimensions, validBuildVolume } from '../dist/printer-fit.js';

test('build volume accepts a 90 degree turn on the plate and checks Z separately',()=>{
  assert.equal(fitsBuildVolume([190,100,150],[120,200,150]),true);
  assert.equal(fitsBuildVolume([190,100,151],[120,200,150]),false);
  assert.equal(fitsBuildVolume([190,121,150],[120,200,150]),false);
});
test('case uses its back-down print orientation and an omitted tray has no envelope',()=>{
  const values={...defaults,module_width:130,module_depth:160,module_height:90};
  assert.deepEqual(printPartDimensions(values).case,[130,90,160]);
  assert.equal(printPartDimensions(values).tray[2],values.tray_height);
  assert.equal(printPartDimensions({...values,include_tray:false}).tray,undefined);
});
test('saved printer dimensions must be three finite positive measurements',()=>{
  assert.equal(validBuildVolume([180,180.5,220]),true);
  for(const dimensions of [[0,180,180],[180,180,Infinity],[180],null])
    assert.equal(validBuildVolume(dimensions),false);
});
