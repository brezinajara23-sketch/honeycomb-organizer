import {sideSocketInset,trayBaseHeight} from './parameters.js';
import { connections, joinedCorners, sideJoinedCorners } from './grid.js';
// One binary STL with separate closed shells in their assembled positions.
// Match the back-down module rotation used in viewer.js. Trays are fully inserted.
export function* assembledParts(entries) {
  for(const key of connections(entries).keys) if(key.a.parts.pins) yield {kind:'pins',values:key.a.values,label:key.a.label,stl:placedKey(key.a.parts.pins,key)};
  for (const entry of entries) {
    const {x,z,values:v,parts,label}=entry;
    for (const kind of ['module','tray','pins']) {
      if(kind==='pins' && v.connection==='butterfly') continue;
      if(!parts[kind] || (kind==='tray' && !v.include_tray)) continue;
      const data=new DataView(parts[kind]);
      const n=data.getUint32(80,true);
      if(!n || data.byteLength!==84+n*50) throw Error('Invalid binary STL');
      const offsets=Array.from({length:n},(_,i)=>84+50*i);
      const vertical=kind==='pins'?joinedCorners(entry,entries):null;
      const faces=vertical?offsets.filter(offset=>vertical[Number(data.getFloat32(offset+12,true)>5.5)]):offsets;
      if(faces.length) yield {kind,label,values:v,stl:orientPart(data,faces,kind,x,z,v)};
      if(kind==='pins'){
        const sides=sideJoinedCorners(entry,entries);
        const horizontal=offsets.filter(offset=>sides[pinIndex(data,offset)]);
        if(horizontal.length) yield {kind,label,values:v,stl:orientPart(data,horizontal,'side-pins',x,z,v)};
      }
    }
  }
}

function pinIndex(data,offset) {
  return 2*Number(data.getFloat32(offset+12,true)>5.5) + Number(data.getFloat32(offset+16,true)>5.5);
}

function orientPart(data, used, kind, x, z, v) {
  const out=new DataView(new ArrayBuffer(84+50*used.length));
  out.setUint32(80,used.length,true);
  let dst=84;
  const module=kind==='module', pins=kind==='pins', sidePins=kind==='side-pins';
  const d=v.module_depth, wall=v.panel_thickness;
  for(const start of used){
    let dx=x,dy=0,dz=z;
    if(pins){
      // The print file groups four pins on an 11 mm pitch.
      const c=v.corner_width/2;
      dx+=data.getFloat32(start+12,true)>5.5?v.module_width-c-11:c;
      dy=data.getFloat32(start+16,true)>5.5?d-c-11:c;
      dz-=v.pin_length/2;
    } else if(sidePins){
      const index=pinIndex(data,start), margin=v.corner_width/2, inset=sideSocketInset(v);
      dx-=v.pin_length/2;
      dy=index%2?d-margin-11:margin;
      dz+=index>=2?v.module_height-inset+11:inset;
    } else if(!module){
      dx+=wall+v.tray_side_clearance;
      dz+=trayBaseHeight(v);
    }
    for(let j=0;j<48;j+=12){
      const a=data.getFloat32(start+j,true),b=data.getFloat32(start+j+4,true),c=data.getFloat32(start+j+8,true);
      out.setFloat32(dst+j,(sidePins?c:a)+(j?dx:0),true);
      out.setFloat32(dst+j+4,(module?-c:b)+(j?(module?d:dy):0),true);
      out.setFloat32(dst+j+8,(sidePins?-a:module?b:c)+(j?dz:0),true);
    }
    dst+=50;
  }
  return out.buffer;
}

export function gridSTL(entries) {
  return combineSTL(assembledParts(entries));
}

export function combineSTL(objects) {
  const parts=[...objects].map(part=>new Uint8Array(part.stl,84));
  const size=parts.reduce((sum,part)=>sum+part.length,0);
  const bytes=new Uint8Array(84+size);
  new DataView(bytes.buffer).setUint32(80,size/50,true);
  let offset=84;
  for(const part of parts) {
    bytes.set(part,offset);
    offset+=part.length;
  }
  return bytes.buffer;
}

// The printable key is upright. Rotate its long axis onto X for a deck joint.
function placedKey(buffer,{b,side,y,start}){
  const out=new DataView(buffer.slice(0));
  for(let i=84;i<out.byteLength;i+=50) for(let j=0;j<48;j+=12){
    const p=i+j, u=out.getFloat32(p,true),v=out.getFloat32(p+4,true),w=out.getFloat32(p+8,true);
    out.setFloat32(p,(side?-v:w)+(j?(side?b.x:start):0),true);
    out.setFloat32(p+4,u+(j?y:0),true);
    out.setFloat32(p+8,(side?w:v)+(j?(side?start:b.z):0),true);
  }
  return out.buffer;
}
