// One binary STL with separate closed shells in their assembled positions.
// Match the back-down module rotation used in viewer.js. Trays are fully inserted.
export function gridSTL(entries) {
  const sources=[];
  let count=0;
  for (const {x,z,values:v,parts} of entries) {
    for (const kind of ['module','tray','pins']) {
      if (kind==='tray' && !v.include_tray || kind==='pins' && !z) continue;
      const data=new DataView(parts[kind]);
      const n=data.getUint32(80,true);
      if (!n || data.byteLength!==84+n*50) throw Error('Invalid binary STL');
      count+=n;
      sources.push({data,n,kind,x,z,v});
    }
  }
  const out=new DataView(new ArrayBuffer(84+50*count));
  out.setUint32(80,count,true);
  let dst=84;
  for(const {data,n,kind,x,z,v} of sources){
    const module=kind==='module', pins=kind==='pins';
    const d=v.module_depth, wall=v.panel_thickness;
    for(let i=0;i<n;i++,dst+=50){
      const start=84+i*50;
      let dx=x,dy=0,dz=z;
      if(pins){
        // The print file groups four pins on an 11 mm pitch.
        const c=v.corner_width/2;
        dx+=data.getFloat32(start+12,true)>5.5?v.module_width-c-11:c;
        dy=data.getFloat32(start+16,true)>5.5?d-c-11:c;
        dz-=v.pin_length/2;
      } else if(!module){
        dx+=wall+v.tray_side_clearance;
        dz+=wall+v.socket_depth+.3;
      }
      for(let j=0;j<48;j+=12){
        const a=data.getFloat32(start+j,true),b=data.getFloat32(start+j+4,true),c=data.getFloat32(start+j+8,true);
        out.setFloat32(dst+j,a+(j?dx:0),true);
        out.setFloat32(dst+j+4,(module?-c:b)+(j?(module?d:dy):0),true);
        out.setFloat32(dst+j+8,(module?b:c)+(j?dz:0),true);
      }
    }
  }
  return out.buffer;
}
