import { test } from 'node:test';
import assert from 'node:assert/strict';
import { changeTopology, gridLayout, joinedCorners, newGrid, updateCell, cellSettings } from '../dist/grid.js';

const first={row:0,column:0};
for(const direction of ['right','down']) {
  test('split '+direction+' keeps external dimensions and unrelated settings',()=>{
    const grid=newGrid();
    updateCell(grid,1,1,{...cellSettings(grid,1,1),hole_shape:'circle'});
    const next=changeTopology(grid,first,'split-'+direction);
    const layout=gridLayout(next);
    assert.deepEqual([layout.width,layout.height,layout.cells.length],[280,180,5]);
    assert.equal(layout.cells.at(-1).values.hole_shape,'circle');
    const merged=gridLayout(changeTopology(next,first,'merge-'+direction));
    assert.deepEqual([merged.width,merged.height,merged.cells.length],[280,180,4]);
  });
}
test('staggered cells only join sockets that align',()=>{
  const {cells}=gridLayout(changeTopology(newGrid(),first,'split-right'));
  assert.deepEqual(joinedCorners(cells[0],cells),[true,false]);
  assert.deepEqual(joinedCorners(cells[1],cells),[false,true]);
});
test('incompatible neighbor cannot be merged',()=>{
  const next=changeTopology(newGrid(),first,'split-down');
  assert.equal(changeTopology(next,first,'merge-right'),null);
});
test('unused tracks are reclaimed after a split and merge',()=>{
  let grid=newGrid();
  for(let i=0;i<4;i++){
    grid=changeTopology(grid,first,'split-right');
    assert.equal(grid.columns,3);
    grid=changeTopology(grid,first,'merge-right');
    assert.equal(grid.columns,2);
  }
  assert.equal(gridLayout(grid).width,280);
});
test('a successful topology edit marks the layout until a full reset',()=>{
  const edited=changeTopology(newGrid(),first,'split-right');
  const joined=changeTopology(edited,first,'merge-right');
  assert.equal(edited.topologyEdited,true);
  assert.equal(joined.topologyEdited,true);
  assert.equal(Boolean(newGrid().topologyEdited),false);
});
