// Treat a short single-pointer gesture as selection, leaving orbit and pinch alone.
export function bindCellPointer(canvas, pick, hover, select, open = () => {}) {
  const starts=new Map();
  let previous=null;
  canvas.addEventListener('pointerdown', event=>{
    starts.set(event.pointerId,{x:event.clientX,y:event.clientY,moved:event.button!==0});
    if(starts.size>1) for(const start of starts.values()) start.moved=true;
    hover(null);
  },true);
  canvas.addEventListener('pointermove',event=>{
    const start=starts.get(event.pointerId);
    if(start) {
      if(Math.hypot(event.clientX-start.x,event.clientY-start.y)>5) start.moved=true;
    } else if(!starts.size && event.pointerType!=='touch') hover(pick(event));
  });
  // Capture before the camera controls release pointer capture.
  canvas.addEventListener('pointerup',event=>{
    const start=starts.get(event.pointerId);
    starts.delete(event.pointerId);
    if(!start || start.moved || Math.hypot(event.clientX-start.x,event.clientY-start.y)>5) {
      previous=null;
      return;
    }
    const cell=pick(event);
    if(!cell) { previous=null; return; }
    const sameCell=previous && previous.row===cell.row && previous.column===cell.column;
    if(sameCell && event.timeStamp-previous.time<=400 &&
        Math.hypot(event.clientX-previous.x,event.clientY-previous.y)<=24){
      previous=null;
      open(cell);
      return;
    }
    previous={row:cell.row,column:cell.column,time:event.timeStamp,x:event.clientX,y:event.clientY};
    select(cell);
  },true);
  for(const name of ['pointercancel','lostpointercapture'])
    canvas.addEventListener(name,event=>{
      if(starts.delete(event.pointerId)) previous=null;
    });
  canvas.addEventListener('pointerleave',()=>hover(null));
}
