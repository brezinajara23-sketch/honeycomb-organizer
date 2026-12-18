import { strToU8, zipSync } from './vendor/fflate.js';
import { partColor } from './colors.js';

const contentTypes = '<?xml version="1.0" encoding="UTF-8"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="model" ContentType="application/vnd.ms-package.3dmanufacturing-3dmodel+xml"/></Types>';
const relationships = '<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Target="/3D/3dmodel.model" Id="rel0" Type="http://schemas.microsoft.com/3dmanufacturing/2013/01/3dmodel"/></Relationships>';
const partNames = { module:'Case', tray:'Tray', pins:'Pins' };
const escapeXML = text => String(text).replace(/[&<>"']/g,char=>({
  '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&apos;',
})[char]);

function meshXML(stl) {
  const view=new DataView(stl);
  const count=view.getUint32(80,true);
  if(!count || stl.byteLength!==84+count*50) throw new Error('Invalid binary STL');
  const indices=new Map();
  const vertices=[], triangles=[];
  for(let face=0; face<count; face++){
    const start=96+50*face;
    const ids=[];
    for(let vertex=0; vertex<3; vertex++){
      const offset=start+12*vertex;
      const x=view.getFloat32(offset,true), y=view.getFloat32(offset+4,true), z=view.getFloat32(offset+8,true);
      const key=x+','+y+','+z;
      if(!indices.has(key)){
        indices.set(key,vertices.length);
        vertices.push(`<vertex x="${x}" y="${y}" z="${z}"/>`);
      }
      ids.push(indices.get(key));
    }
    triangles.push(`<triangle v1="${ids[0]}" v2="${ids[1]}" v3="${ids[2]}"/>`);
  }
  return `<mesh><vertices>${vertices.join('')}</vertices><triangles>${triangles.join('')}</triangles></mesh>`;
}

export function export3MF(parts) {
  const colors=new Map();
  const objects=[], items=[];
  for(const {kind,label,values,stl} of parts) {
    const color=partColor(values,kind);
    if(!colors.has(color)) colors.set(color,colors.size);
    const id=objects.length+2;
    const name=escapeXML([label,kind==='pins' && values.connection==='butterfly'?'Butterfly':partNames[kind]].filter(Boolean).join(' – '));
    objects.push(`<object id="${id}" type="model" name="${name}" pid="1" pindex="${colors.get(color)}">${meshXML(stl)}</object>`);
    items.push(`<item objectid="${id}"/>`);
  }
  const materials=[...colors.keys()].map(color=>`<base name="${color}" displaycolor="${color.toUpperCase()}"/>`).join('');
  const model=`<?xml version="1.0" encoding="UTF-8"?><model unit="millimeter" xml:lang="en" xmlns="http://schemas.microsoft.com/3dmanufacturing/core/2015/02"><resources><basematerials id="1">${materials}</basematerials>${objects.join('')}</resources><build>${items.join('')}</build></model>`;
  return zipSync({
    '[Content_Types].xml':strToU8(contentTypes),
    '_rels/.rels':strToU8(relationships),
    '3D/3dmodel.model':strToU8(model),
  },{level:3});
}
