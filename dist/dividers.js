export function gridSpec(v) {
  return v.tray_grid ? JSON.parse(v.tray_grid) : {x:[1],y:[1],walls:{},pattern:'solid',height:80,thickness:1.6};
}

export function dividerLayout(v){
  const spec=gridSpec(v), t=spec.thickness, a=v.tray_wall;
  const width=v.module_width-2*(v.panel_thickness+v.tray_side_clearance);
  const depth=v.module_depth-v.panel_thickness-v.tray_back_clearance;
  function tracks(weights,total){
    const unit=(total-2*a-t*(weights.length-1))/weights.reduce((sum,w)=>sum+w,0);
    let pos=a;
    return weights.map(w=>{
      const track={pos,size:w*unit};
      pos+=track.size+t;
      return track;
    });
  }
  const xs=tracks(spec.x,width),ys=tracks(spec.y,depth);
  const segments=[];
  const height=(v.tray_height-v.tray_bottom)*spec.height/100;
  for(const [i,x] of xs.entries()) for(const [j,y] of ys.entries()){
    function add(axis,start,line,len){
      const shape=spec.walls[axis+i+'_'+j]??spec.pattern;
      if(shape!=='off') segments.push([axis==='x',start,line,len,t,height,shape]);
    }
    // Extend through shared intersections and slightly into the tray walls.
    if(i+1<xs.length) add('x',y.pos-(j?t:0.05),x.pos+x.size,y.size+(j?t:0.05)+(j+1<ys.length?t:0.05));
    if(j+1<ys.length) add('y',x.pos-(i?t:0.05),y.pos+y.size,x.size+(i?t:0.05)+(i+1<xs.length?t:0.05));
  }
  return {xs,ys,segments};
}
