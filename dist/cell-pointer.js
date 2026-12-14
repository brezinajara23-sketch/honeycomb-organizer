// Treat a short single-pointer gesture as selection, leaving orbit and pinch alone.
export function bindCellPointer(canvas, pick, hover, select) {
  const starts=new Map();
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
    if(!start || start.moved || Math.hypot(event.clientX-start.x,event.clientY-start.y)>5) return;
    const cell=pick(event);
    if(cell) select(cell);
  },true);
  for(const name of ['pointercancel','lostpointercapture'])
    canvas.addEventListener(name,event=>starts.delete(event.pointerId));
  canvas.addEventListener('pointerleave',()=>hover(null));
}
