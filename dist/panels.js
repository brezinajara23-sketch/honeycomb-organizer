import {fitsBuildVolume} from './printer-fit.js';

export function panelPlan(layout, base, en=false) {
  const {width:w,height:h,depth:d,cells}=layout;
  const starts=axis=>[...new Set(cells.map(c=>c[axis]))].sort((a,b)=>a-b);
  const x=starts('x'), y=starts('z');
  if(x.length*y.length!==cells.length || cells.some(c=>
    Math.abs(c.x+c.values.module_width-(x[x.indexOf(c.x)+1]??w))>1e-5 ||
    Math.abs(c.z+c.values.module_height-(y[y.indexOf(c.z)+1]??h))>1e-5))
    throw Error(en?'Shared panels require continuous rows and columns. Export individual cells for staggered layouts.':'Společné panely vyžadují průběžné řady a sloupce. U nepravidelné mřížky exportuj jednotlivé buňky.');
  const t=base.panel_thickness;
  if(t<2.4 || cells.some(c=>c.values.panel_thickness!==t))
    throw Error(en?'Use the same panel thickness of at least 2.4 mm throughout.':'Pro západky nastav všude stejnou tloušťku panelu alespoň 2,4 mm.');
  const mid=(a,end)=>a.map((v,i)=>(v+(a[i+1]??end))/2);
  const vars={xs:[...x,w],ys:[...y,h],cols:x.slice(1),rows:y.slice(1),xc:mid(x,w),yc:mid(y,h)};
  const config=Object.entries(vars).map(([k,v])=>k+'='+JSON.stringify(v)+';').join('\n');
  const rise=base.include_guides?1.2:0;
  const parts=[
    ['bottom','deck();',[w,d,t+rise]],['top','deck(true);',[w,d,t]],
    ['left','cheek();',[d,h,t]],['right','cheek(true);',[d,h,t]],
    ['back','rear_panel();',[w,h,t]],
  ];
  if(x.length>1) parts.push(['upright','divider(true);',[h,d-3-t-0.35,t],x.length-1]);
  if(y.length>1) parts.push(['shelf','divider(false);',[w,d-3-t-0.35,t+rise],y.length-1]);
  const values={...base,module_width:w,module_height:h,module_depth:d,include_tray:false,
    pin_top:false,pin_bottom:false,pin_left:false,pin_right:false};
  for(const c of cells) {
    const v=c.values;
    if(!v.include_tray) continue;
    const gap=Math.max(4,v.tray_back_clearance);
    if(v.tray_height>v.module_height-2*t-rise-0.6+1e-6 ||
       (rise && base.rail_width<=v.tray_side_clearance))
      throw Error(c.label+(en?' · Reduce tray height or check guides.':' · Sniž výšku vaničky nebo zkontroluj vodítka.'));
    parts.push([c.label+'-tray',null,[v.module_width-2*(t+v.tray_side_clearance),d-t-gap,v.tray_height],1,{...v,tray_back_clearance:gap}]);
  }
  return {values,config,parts,oversize:volume=>parts.filter(p=>!fitsBuildVolume(p[2],volume))};
}

export function instructions(plan,en) {
  return (en ? [
    'Flat frame prototype · mm · print as oriented, no supports. Test fit before printing duplicates.',
    'Slide the slotted shelves and uprights together from opposite ends. Shelf runners face up, shelf slots face front.',
    'Insert the back tabs into the bottom and lid, seating any upright tenons at the same time. Wide dovetail openings face out.',
    'Slide both sides inward over the dovetails and shelf tenons. Gently depress the back hooks until they click into the outer recesses. Stop if binding.',
    'Panel mode omits stacking pins. Shared panels use the selected cell settings. Solid strips reinforce the divider joints. Trays have at least 4 mm rear allowance including the 3 mm inset.',
  ] : [
    'Prototyp rámu · mm · tiskni v uložené orientaci bez podpěr. Před tiskem kopií vyzkoušej spoje.',
    'Zasuň police a svislé příčky proti sobě do polovičních zářezů. Vodítka polic nahoru a zářezy polic dopředu.',
    'Zasaď záda do dna a víka, současně usaď výstupky svislých příček. Širší ústí rybin směřují ven.',
    'Nasuň bočnice zleva a zprava na rybiny i výstupky polic. Jemně stlač háčky zad, až zapadnou do vnějších vybrání. Pokud se spoj příčí, netlač silou.',
    'Bez stohovacích čepů. Společné panely používají nastavení vybrané buňky. Kolem spojů příček jsou plné pásy. Rezerva za vaničkou je alespoň 4 mm včetně odsazení zad o 3 mm.',
  ]).concat('',plan.parts.map(([name,,dims,n=1])=>n+' × '+name+'  '+dims.map(v=>+v.toFixed(2)).join(' × ')+' mm')).join('\n');
}

// Print-oriented meshes already start at the origin. Leave 6 mm between
// bounding boxes so slicers can split even identical copies into objects.
export function* spreadPanels(groups) {
  const count=groups.reduce((n,g)=>n+g.qty,0);
  const columns=Math.ceil(Math.sqrt(count));
  let x=0,y=0,rowHeight=0,index=0;
  for(const {qty,dims:[w,h],name,mesh,kind,values} of groups){
    for(let i=1;i<=qty;i++){
      if(index && index%columns===0){
        y+=rowHeight+6;
        x=rowHeight=0;
      }
      const stl=mesh.slice(0);
      const data=new DataView(stl);
      for(let f=84;f<data.byteLength;f+=50){
        for(let v=f+12;v<f+48;v+=12){
          data.setFloat32(v,data.getFloat32(v,true)+x,true);
          data.setFloat32(v+4,data.getFloat32(v+4,true)+y,true);
        }
      }
      yield {kind,values,stl,label:qty>1?name+' '+i:name};
      x+=w+6;
      rowHeight=Math.max(rowHeight,h);
      index++;
    }
  }
}
