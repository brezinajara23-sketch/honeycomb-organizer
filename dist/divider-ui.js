import {gridSpec,dividerLayout} from './dividers.js';
import {english,t} from './language.js';
import {holeShapes} from './parameters.js';

export function dividerEditor(list,read){
  const box=document.createElement('section');
  box.className='dividers';
  box.dataset.trayOnly='true';
  box.innerHTML='<button type="button" aria-expanded="false" aria-controls="divider-options"></button><input type="hidden" name="tray_grid"><div id="divider-options" hidden></div>';
  list.append(box);
  const field=box.querySelector('input'),body=box.querySelector('div');
  const toggle=box.querySelector('button');
  toggle.onclick=()=>{
    body.hidden=!body.hidden;
    toggle.setAttribute('aria-expanded',String(!body.hidden));
  };
  body.addEventListener('input',event=>event.stopPropagation());
  let i=0,j=0,last;
  function draw(force=false){
    const v=read();
    const key=[english,v.tray_grid,v.module_width,v.module_depth,v.panel_thickness,v.tray_wall,v.tray_side_clearance,v.tray_back_clearance].join('|');
    if(!force && key===last)return;
    last=key;
    const s=gridSpec(v),{xs,ys}=dividerLayout(v);
    const tr=(cs,en)=>english?en:cs;
    i=Math.min(i,xs.length-1);
    j=Math.min(j,ys.length-1);
    toggle.textContent=tr('Přepážky','Dividers')+' · '+xs.length+' × '+ys.length;
    body.replaceChildren();
    function save(){
      field.value=s.x.length*s.y.length===1?'':JSON.stringify(s);
      field.dispatchEvent(new Event('input',{bubbles:true}));
    }
    function pick(title,value,options,action){
      const label=document.createElement('label');
      const select=document.createElement('select');
      for(const [id,text] of Object.entries(options))select.add(new Option(text,id));
      select.value=value;
      select.onchange=()=>action(select.value);
      label.append(title,select);
      body.append(label);
    }
    const numbers=n=>Object.fromEntries(Array.from({length:n},(_,k)=>[k+1,k+1]));
    for(const axis of ['x','y']){
      pick(axis==='x'?tr('Sloupce','Columns'):tr('Řady','Rows'),s[axis].length,numbers(6),n=>{
        s[axis]=Array.from({length:+n},(_,k)=>s[axis][k]??1);
        save();
      });
    }
    if(xs.length*ys.length===1)return;
    const patterns={solid:tr('Plná','Solid'),...Object.fromEntries(Object.entries(holeShapes).map(([id,[label]])=>[id,t(label)]))};
    pick(tr('Všechny stěny','All dividers'),s.pattern,patterns,value=>{s.pattern=value;s.walls={};save()});
    pick(tr('Výška (%)','Height (%)'),s.height,{40:40,60:60,80:80,100:100},n=>{s.height=+n;save()});
    pick(tr('Tloušťka (mm)','Thickness (mm)'),s.thickness,{'1.2':'1.2','1.6':'1.6',2:2,'2.4':'2.4',3:3},n=>{s.thickness=+n;save()});
    const map=document.createElement('div');
    map.className='tray-map';
    map.style.gridTemplateColumns=s.x.map(w=>'minmax(36px,'+w+'fr)').join(' ');
    map.style.gridTemplateRows=[...s.y].reverse().map(w=>'minmax(36px,'+w+'fr)').join(' ');
    for(let b=ys.length-1;b>=0;b--)for(let a=0;a<xs.length;a++){
      const button=document.createElement('button');
      button.type='button';
      button.textContent=String.fromCharCode(65+a)+(b+1);
      button.setAttribute('aria-pressed',a===i&&b===j);
      if(s.walls['x'+a+'_'+b]==='off')button.style.borderRightStyle='dashed';
      if(s.walls['y'+a+'_'+b]==='off')button.style.borderTopStyle='dashed';
      button.onclick=()=>{
        i=a;
        j=b;
        draw(true);
        body.querySelector('[aria-pressed=true]').focus({preventScroll:true});
      };
      map.append(button);
    }
    const hint=document.createElement('small');
    hint.textContent=tr('Čelo dole · pole ','Front below · cell ')+xs[i].size.toFixed(1)+' × '+ys[j].size.toFixed(1)+' mm';
    body.append(map,hint);
    for(const axis of ['x','y']){
      const k=axis==='x'?i:j;
      if(s[axis].length>1)pick(axis==='x'?tr('Poměr šířky sloupce','Column weight'):tr('Poměr hloubky řady','Row weight'),s[axis][k],numbers(5),n=>{s[axis][k]=+n;save()});
    }
    function wall(title,id){
      pick(title,s.walls[id]??s.pattern,{off:tr('Bez stěny','Open'),...patterns},value=>{s.walls[id]=value;save()});
    }
    if(i)wall(tr('Levá','Left'),'x'+(i-1)+'_'+j);
    if(i+1<xs.length)wall(tr('Pravá','Right'),'x'+i+'_'+j);
    if(j)wall(tr('Přední','Front'),'y'+i+'_'+(j-1));
    if(j+1<ys.length)wall(tr('Zadní','Rear'),'y'+i+'_'+j);
  }
  return draw;
}
