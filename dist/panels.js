import {hasRails,pinMode} from './parameters.js';
import {fitsBuildVolume} from './printer-fit.js';

export function panelPlan(layout, base, en=false) {
  const {width:w,height:h,depth:d,cells}=layout;
  if(cells.some(c=>hasRails(c.values))) throw Error(en?'Flat joints cross the tracks. Use standard modules or switch to pins or None.':'Drážky kolidují se spoji Flat. Použij běžné moduly nebo zvol čepy či bez spojů.');
  const starts=axis=>[...new Set(cells.map(c=>c[axis]))].sort((a,b)=>a-b);
  const x=starts('x'), y=starts('z');
  if(x.length*y.length!==cells.length || cells.some(c=>
    Math.abs(c.x+c.values.module_width-(x[x.indexOf(c.x)+1]??w))>1e-5 ||
    Math.abs(c.z+c.values.module_height-(y[y.indexOf(c.z)+1]??h))>1e-5))
    throw Error(en?'Shared panels require continuous rows and columns. Export individual cells for staggered layouts.':'Společné panely vyžadují průběžné řady a sloupce. U nepravidelné mřížky exportuj jednotlivé buňky.');
  const t=base.panel_thickness;
  if(t<2.4 || cells.some(c=>c.values.panel_thickness!==t))
    throw Error(en?'Use the same panel thickness of at least 2.4 mm throughout.':'Pro rybiny nastav všude stejnou tloušťku panelu alespoň 2,4 mm.');
  const corners=(length,offset)=>[offset,length-offset];
  const vars={xs:[...x,w],ys:[...y,h],cols:x.slice(1),rows:y.slice(1),
    xc:corners(w,t+9.5),yc:h-2*(t+10.2)<16?[h/2]:corners(h,t+10.2)};
  // Only external faces connect to other frames. Keep the rear pads clear
  // of the flush back and place side pads above/below the deck pads.
  const pad=base.pin_hole_diameter/2+1.5;
  const full=t+base.socket_depth;
  const inset=Math.max(base.corner_width/2,t+pad+0.5);
  const sideInset=full+pad+0.4;
  const rearInset=Math.max(base.corner_width/2,t+3+pad+0.5);
  const sockets={bottom:[],top:[],left:[],right:[]};
  for(const {x,z,values:v} of cells){
    for(const side of Object.keys(sockets)){
      const vertical=side==='bottom'||side==='top';
      const outside={bottom:z===0,top:Math.abs(z+v.module_height-h)<1e-5,
        left:x===0,right:Math.abs(x+v.module_width-w)<1e-5};
      if(!pinMode(v) || !outside[side] || !v['pin_'+side]) continue;
      const origin=vertical?x:z, size=vertical?v.module_width:v.module_height;
      const offset=vertical?inset:sideInset;
      if(size<2*(offset+pad)+0.4 || d<2*(rearInset+pad)+0.4)
        throw Error(en?'Increase the frame dimensions for pin sockets.':'Zvětši rozměry rámu pro otvory čepů.');
      for(const u of [origin+offset,origin+size-offset])
        for(const y of [rearInset,d-rearInset])
          sockets[side].push(vertical?[u,y]:[y,u]);
    }
  }
  const sides=sockets.left.length || sockets.right.length;
  const sideRise=sideInset+pad-t;
  const lift=blocked=>blocked+(base.include_guides?(blocked?0.3:1.2):0);
  const rise=lift(sides?sideRise:sockets.bottom.length?base.socket_depth:0);
  const shelfRise=lift(sides?sideRise+t/2:0);
  const runnerStart=(sides?full:t)+0.35;
  Object.assign(vars,{pad,runnerStart,rise,shelfRise});
  for(const [key,pts] of Object.entries(sockets)) vars[key+'_holes']=pts;
  const config=Object.entries(vars).map(([k,v])=>k+'='+JSON.stringify(v)+';').join('\n');
  const thick=side=>sockets[side].length?full:t;
  const parts=[
    ['bottom','deck();',[w,d,t+rise]],['top','deck(true);',[w,d,thick('top')]],
    ['left','cheek();',[d,h,thick('left')]],['right','cheek(true);',[d,h,thick('right')]],
  ];
  if(!base.open_back) parts.push(['back','rear_panel();',[w,h,t]]);
  if(x.length>1) parts.push(['upright','divider(true);',[h,d-t-0.35,t],x.length-1]);
  if(y.length>1) parts.push(['shelf','divider(false);',[w,d-t-0.35,t+shelfRise],y.length-1]);
  const values={...base,module_width:w,module_height:h,module_depth:d,include_tray:false,
    pin_top:false,pin_bottom:false,pin_left:false,pin_right:false};
  for(const c of cells) {
    const v=c.values;
    if(!v.include_tray) continue;
    const gap=Math.max(4,v.tray_back_clearance);
    const upper=sides?sideRise:(Math.abs(c.z+v.module_height-h)<1e-5 && sockets.top.length?base.socket_depth:0);
    if(v.tray_height>v.module_height-2*t-(c.z?shelfRise-t/2:rise)-upper-0.6+1e-6 ||
       (base.include_guides && base.rail_width<=v.tray_side_clearance))
      throw Error(c.label+(en?' · Reduce tray height or check guides.':' · Sniž výšku vaničky nebo zkontroluj vodítka.'));
    parts.push([c.label+'-tray',null,[v.module_width-2*(t+v.tray_side_clearance),d-t-gap,v.tray_height],1,{...v,tray_back_clearance:gap}]);
  }
  return {values,config,sockets,parts,placement:vars,oversize:volume=>parts.filter(p=>!fitsBuildVolume(p[2],volume))};
}

export function instructions(plan,en) {
  return (en ? [
    'Flat frame prototype · mm · print as oriented, no supports. Test fit before printing duplicates.',
    'Slide the slotted shelves and uprights together from opposite ends. Shelf runners face up, shelf slots face front.',
    plan.values.open_back?'Fit the lid and base to the upright tenons.':'Insert the flared back tabs (narrow face outward) into the bottom and lid, seating any upright tenons at the same time. Wide dovetail openings face out.',
    'Align the sides with the dovetails on the lid and base and any shelf tenons. Slide straight inward. Stop if binding.',
    'Sockets on the outer faces match other panel frames. Export the pins separately. Shared panels use the selected cell settings. Solid strips reinforce the divider joints. Trays have at least 4 mm rear allowance.',
  ] : [
    'Prototyp rámu · mm · tiskni v uložené orientaci bez podpěr. Před tiskem kopií vyzkoušej spoje.',
    'Zasuň police a svislé příčky proti sobě do polovičních zářezů. Vodítka polic nahoru a zářezy polic dopředu.',
    plan.values.open_back?'Usaď dno a víko na výstupky příček.':'Zasaď záda užší stranou rybin ven do dna a víka, současně usaď výstupky svislých příček. Širší ústí rybin směřují ven.',
    'Zarovnej bočnice s rybinami víka a dna i s výstupky polic. Nasuň je zleva a zprava přímo dovnitř. Pokud se spoj příčí, netlač silou.',
    'Otvory na vnějších stěnách pasují k dalším panelovým rámům. Čepy exportuj zvlášť. Společné panely používají nastavení vybrané buňky. Kolem spojů příček jsou plné pásy. Rezerva za vaničkou je alespoň 4 mm.',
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
      const title=name==='back'?'Back panel (dovetails)':name;
      yield {kind,values,stl,label:qty>1?title+' '+i:title};
      x+=w+6;
      rowHeight=Math.max(rowHeight,h);
      index++;
    }
  }
}
