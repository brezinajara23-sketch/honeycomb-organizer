import { test } from 'node:test';
import assert from 'node:assert/strict';
import { bindCellPointer } from '../dist/cell-pointer.js';

test('a click or tap selects, a drag or pinch leaves selection alone',()=>{
  const canvas=new EventTarget();
  const cell={row:1,column:0};
  const picks=[], highlights=[];
  bindCellPointer(canvas,()=>cell,value=>highlights.push(value),value=>picks.push(value));
  const emit=(type,x,pointerId=1)=>canvas.dispatchEvent(Object.assign(new Event(type),{
    pointerId,clientX:x,clientY:20,button:0,pointerType:'mouse'
  }));
  emit('pointermove',10);
  assert.equal(highlights.at(-1),cell);
  emit('pointerdown',10);
  emit('pointerup',10);
  emit('pointerdown',10);
  emit('pointermove',30);
  emit('pointerup',10);
  emit('pointerdown',10);
  emit('pointerdown',20,2);
  emit('pointerup',10);
  emit('pointerup',20,2);
  assert.deepEqual(picks,[cell]);
});
