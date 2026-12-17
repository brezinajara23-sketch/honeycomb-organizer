import {spreadPanels} from './panels.js';
import {partColor} from './colors.js';

// Convert print coordinates into cabinet coordinates. Mirrored panels
// need the opposite winding so their exterior faces remain visible.
function position(mesh,transform,mirror){
  const data=new DataView(mesh);
  const count=data.getUint32(80,true);
  const vertices=new Float32Array(count*9);
  const order=mirror?[0,2,1]:[0,1,2];
  let out=0;
  for(let f=0;f<count;f++){
    for(const k of order){
      const offset=96+50*f+12*k;
      vertices.set(transform(data.getFloat32(offset,true),data.getFloat32(offset+4,true),
        data.getFloat32(offset+8,true)),out);
      out+=3;
    }
  }
  return vertices;
}

function entry(part,mesh){
  return {parts:{tray:mesh},values:{tray_color:partColor(part.values,part.kind)}};
}

export function previewParts(groups,plan,layout,assembled){
  if(!assembled)return Array.from(spreadPanels(groups),part=>entry(part,part.stl));
  const {width,height,depth,cells}=layout;
  const {cols,rows,rise,shelfRise}=plan.placement;
  const t=plan.values.panel_thickness;
  const entries=[];
  for(const group of groups){
    for(let i=0;i<group.qty;i++){
      const transforms={
        bottom:(x,y,z)=>[x,y,z],
        top:(x,y,z)=>[x,y,height-z],
        left:(x,y,z)=>[z,x,y],
        right:(x,y,z)=>[width-z,x,y],
        back:(x,y,z)=>[x,depth-z,y],
        upright:(x,y,z)=>[cols[i]+t/2-z,y,x],
        shelf:(x,y,z)=>[x,y,rows[i]-t/2+z],
      };
      let transform=transforms[group.name];
      if(group.kind==='tray'){
        const cell=cells.find(c=>c.label+'-tray'===group.name);
        const base=cell.z?cell.z+t/2+shelfRise:t+rise;
        transform=(x,y,z)=>[cell.x+t+cell.values.tray_side_clearance+x,y,base+z];
      }
      const mirrored=['top','right'].includes(group.name);
      entries.push(entry(group,position(group.mesh,transform,mirrored)));
    }
  }
  return entries;
}
