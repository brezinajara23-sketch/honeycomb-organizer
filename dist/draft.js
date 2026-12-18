import {dividerLayout} from './dividers.js';
import {pinMode,hasTopSockets,hasBottomSockets,hasGuides,sideBlockHeight,sideBlockPositions,trayBaseHeight} from './parameters.js';
import { ShapeUtils, Vector2 } from './vendor/three.module.min.js';

// Interactive geometry only. The export path always uses OpenSCAD.
// Clip boundary openings against the same inset rectangle as OpenSCAD.
function clip(points,axis,edge,sign) {
  const inside = point => sign*(point[axis]-edge)>=0;
  if (points.every(inside)) return points;
  const output=[];
  let previous=points.at(-1);
  for (const point of points) {
    if (inside(previous)!==inside(point) && previous[axis]!==edge && point[axis]!==edge) {
      const t=(edge-previous[axis])/(point[axis]-previous[axis]);
      const cut=previous.clone().lerp(point,t);
      cut[axis]=edge;
      output.push(cut);
    }
    if (inside(point)) output.push(point);
    previous=point;
  }
  return output;
}

function openings(w,h,bx,by,p,s,g,grip) {
  const stagger = p==='circle'||p==='hex', tri=p==='triangle', root=Math.sqrt(3);
  const dy=(tri?s*root/2:p==='horizontal'?s/3:s)+g;
  const dx=tri?s/2+2*g/root:stagger?dy*root/2:(p==='vertical'?s/3:s)+g;
  const n=({hex:6,diamond:4,octagon:8,square:4})[p]||12;
  const phase=p==='octagon'||p==='square'?Math.PI/n:0;
  const radius=phase?s/2/Math.cos(phase):p==='hex'?s/root:s/2;
  const shape=tri?[[-s/2,-s*root/4],[s/2,-s*root/4],[0,s*root/4]]:
    Array.from({length:n},(_,i)=>{
      const a=phase+2*Math.PI*i/n, x=Math.cos(a),y=Math.sin(a);
      if(p==='horizontal'||p==='vertical'){
        const u=x*s/6+(x>0?s/3:-s/3),v=y*s/6;
        return p==='horizontal'?[u,v]:[-v,u];
      }
      return [radius*x,radius*y];
    });
  const result=[];
  for(let i=-Math.ceil(w/2/dx);i<=w/2/dx+1;i++)
    for(let j=-Math.ceil(h/2/dy);j<=h/2/dy+1;j++){
      const odd=Math.abs(i)%2,x=w/2+i*dx,y=h/2+(j+(stagger?odd/2:0))*dy;
      if(grip && Math.hypot(x-w/2,h-y)<grip+s*.75) continue;
      let ring=shape.map(([u,v])=>new Vector2(x+u,y+(tri&&odd?-v:v)));
      ring=clip(clip(ring,'x',bx,1),'x',w-bx,-1);
      ring=clip(clip(ring,'y',by,1),'y',h-by,-1);
      if(ring.length>=3 && Math.abs(ShapeUtils.area(ring))>1e-6) result.push(ring.reverse());
    }
  return result;
}

export function draft(v,tray=false){
  const t=v.panel_thickness, a=tray?v.tray_wall:t,b=tray?v.tray_bottom:t;
  const W=v.module_width-(tray?2*(t+v.tray_side_clearance):0);
  const D=v.module_depth-(tray?t+v.tray_back_clearance:0), H=tray?v.tray_height:v.module_height;
  const p=tray&&v.tray_hole_shape!=='same'?v.tray_hole_shape:v.hole_shape;
  const s=(tray&&v.tray_hole_size)||v.hex_across_flats,g=(tray&&v.tray_hole_web)||v.hex_web;
  const out=[],border=v.panel_border;
  function panel(name,w,h,thick,map,pattern=p,profile=[]){
    const grip=name==='front'?v.grip_radius:0;
    const ring=[new Vector2(0,0),new Vector2(w,0),new Vector2(w,h)];
    if(grip) for(let i=0;i<=16;i++) ring.push(new Vector2(w/2+grip*Math.cos(i*Math.PI/16),h-grip*Math.sin(i*Math.PI/16)));
    ring.push(new Vector2(0,h));
    if(profile.length) ring.splice(2,ring.length-2,...profile.slice().reverse().map(([x,z])=>new Vector2(x,z)));
    const holes=!name||v[(tray?'tray_':'module_')+name+'_solid']?[]:
      openings(w,h,name==='floor'?v.tray_bottom_side_border:border,border,pattern,s,g,grip);
    const faces=ShapeUtils.triangulateShape(ring,holes);
    const points=[ring,...holes].flat();
    const layer=z=>points.map(q=>map(q.x,q.y,z));
    const low=layer(0),high=layer(thick);
    for(const [i,j,k] of faces) out.push(...low[k],...low[j],...low[i],...high[i],...high[j],...high[k]);
    let offset=0;
    for(const loop of [ring,...holes]){
      for(let i=offset;i<offset+loop.length;i++){
        const j=i===offset+loop.length-1?offset:i+1;
        out.push(...low[i],...low[j],...high[j],...low[i],...high[j],...high[i]);
      }
      offset+=loop.length;
    }
  }
  panel(tray?'floor':'bottom',W,D,b,(x,y,z)=>[x,y,z]);
  if(tray || !v.open_back) panel('back',W,H,a,(x,z,y)=>[x,D-y,z]);
  for(const x of [0,W-a]) panel(x?'right':'left',D,H,a,(y,z,u)=>[x+u,y,z]);
  if(tray){
    panel('front',W,H,a,(x,z,y)=>[x,a-y,z]);
    if(v.tray_grid) for(const [vertical,start,line,len,t,height,pattern,profile] of dividerLayout(v).segments){
      const solid=pattern==='solid'||Math.min(len,height)<=2*border;
      panel(solid?null:'divider',len,height,t,vertical?
        (u,z,x)=>[line+x,start+u,b+z]:(u,z,y)=>[start+u,line+t-y,b+z],pattern,profile);
    }
  }
  else {
    panel('top',W,D,t,(x,y,z)=>[x,y,H-t+z]);
    const c=v.corner_width,l=v.socket_depth;
    if(hasGuides(v)) for(const x of [t,W-t-v.rail_width]) panel(null,v.rail_width,D-t,trayBaseHeight(v)-t,(u,y,z)=>[x+u,y,t+z]);
    if(pinMode(v) && (v.pin_left || v.pin_right)){
      const size=sideBlockHeight(v);
      const sides=[...(v.pin_left?[0]:[]),...(v.pin_right?[W-t-l]:[])];
      for(const x of sides) for(const y of [0,D-c]) for(const z of sideBlockPositions(v))
        panel(null,t+l,c,size,(u,r,k)=>[x+u,y+r,z+k]);
    }
    const corners=[...(hasBottomSockets(v)?[t]:[]),...(hasTopSockets(v)?[H-t-l]:[])];
    for(const x of [0,W-c]) for(const y of [0,D-c]) for(const z of corners)
      panel(null,c,c,l,(u,r,k)=>[x+u,y+r,z+k]);
    for(let i=0;i<out.length;i+=3) [out[i+1],out[i+2]]=[out[i+2],D-out[i+1]];
  }
  return new Float32Array(out);
}
