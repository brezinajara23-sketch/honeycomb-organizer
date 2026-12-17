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
      if(shape==='off') return;
      const vertical=axis==='x';
      const end=start+len;
      const radius=v.grip_radius+1;
      const left=width/2-radius, right=width/2+radius;
      const reach=a+Math.max(14,radius);
      const nearGrip=vertical ? line<right && line+t>left : line<reach;
      const low=Math.max(0,v.tray_height-v.tray_bottom-radius);
      function piece(begin,finish,h,profile=[]){
        if(finish-begin>0.001 && h>0.001)
          segments.push([vertical,begin,line,finish-begin,t,h,profile.length?'solid':shape,profile]);
      }
      if(!nearGrip || low>=height){
        piece(start,end,height);
        return;
      }
      const r=Math.min(6,(height-low)/2);
      // Two tangent quarter circles connect the flat ledge to the full wall.
      // Clip the same curve to each grid segment so row boundaries line up.
      function bend(origin,sign){
        const points=[];
        for(let k=0;k<=16;k++){
          const angle=k*Math.PI/32;
          points.push([r*Math.sin(angle),low+r*(1-Math.cos(angle))]);
        }
        for(let k=0;k<=16;k++){
          if(k===0 && height-low<=2*r+1e-6)continue;
          const angle=k*Math.PI/32;
          points.push([r+r*(1-Math.cos(angle)),height-r+r*Math.sin(angle)]);
        }
        const begin=Math.max(start,Math.min(origin,origin+sign*2*r));
        const finish=Math.min(end,Math.max(origin,origin+sign*2*r));
        if(finish-begin<=0.001)return;
        const path=points.map(([d,z])=>[origin+sign*d,z]);
        if(sign<0)path.reverse();
        const profile=[];
        for(let k=1;k<path.length;k++){
          const [x0,z0]=path[k-1], [x1,z1]=path[k];
          if(x1<=begin || x0>=finish)continue;
          if(!profile.length)profile.push([0,z0+(z1-z0)*(begin-x0)/(x1-x0)]);
          const x=Math.min(finish,x1);
          profile.push([x-begin,x===x1?z1:z0+(z1-z0)*(x-x0)/(x1-x0)]);
        }
        piece(begin,finish,height,profile);
      }
      if(!vertical){
        piece(start,Math.min(end,left-2*r),height);
        bend(left,-1);
      }
      const edge=vertical?reach:right;
      piece(vertical?start:Math.max(start,left),Math.min(end,edge),low);
      bend(edge,1);
      piece(Math.max(start,edge+2*r),end,height);
    }
    // Extend through shared intersections and slightly into the tray walls.
    if(i+1<xs.length) add('x',y.pos-(j?t:0.05),x.pos+x.size,y.size+(j?t:0.05)+(j+1<ys.length?t:0.05));
    if(j+1<ys.length) add('y',x.pos-(i?t:0.05),y.pos+y.size,x.size+(i?t:0.05)+(i+1<xs.length?t:0.05));
  }
  return {xs,ys,segments};
}

// A track's fraction is its weight divided by the sum of all weights.
// Keep sibling weights stable while dragging so their ratios survive.
export function trackControl(weights,index,available,unit){
  const siblings=weights.filter((_,k)=>k!==index);
  const rest=siblings.reduce((sum,w)=>sum+w,0);
  const fraction=weights[index]/(rest+weights[index]);
  const scale=unit==='mm'?available:100;
  const display=f=>unit==='ratio'?rest*f/(1-f):scale*f;
  const minFraction=3/available;
  const maxFraction=1-minFraction*rest/Math.min(...siblings);
  return {
    value:display(fraction),
    min:display(minFraction),
    max:display(maxFraction),
    weight(value){
      if(unit==='ratio')return value;
      return rest*value/(scale-value);
    }
  };
}

// Recover the smallest integer pair for existing fractional track weights.
export function ratioPair(weights,index){
  const rest=weights.reduce((sum,w,k)=>k===index?sum:sum+w,0);
  const ratio=weights[index]/rest;
  for(let b=1;b<=10000;b++){
    const a=Math.round(ratio*b);
    if(a>0 && (Math.abs(a/b-ratio)<1e-9 || b===10000))return [a,b];
  }
  return [1,10000];
}
