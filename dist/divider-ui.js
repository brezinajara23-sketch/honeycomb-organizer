import {gridSpec,dividerLayout,trackControl,ratioPair} from './dividers.js';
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
  let unit='percent';
  try {
    const saved=localStorage.getItem('tray-track-unit');
    if(['ratio','mm'].includes(saved))unit=saved;
  } catch {}
  let i=0,j=0,last;
  function draw(force=false){
    const v=read();
    const cacheKey=grid=>[english,grid,v.module_width,v.module_depth,v.panel_thickness,v.tray_wall,v.tray_height,v.tray_bottom,v.tray_side_clearance,v.tray_back_clearance].join('|');
    const key=cacheKey(v.tray_grid);
    if(!force && key===last)return;
    last=key;
    const s=gridSpec(v),{xs,ys}=dividerLayout(v);
    const tr=(cs,en)=>english?en:cs;
    i=Math.min(i,xs.length-1);
    j=Math.min(j,ys.length-1);
    toggle.textContent=tr('Přepážky','Dividers')+' · '+xs.length+' × '+ys.length;
    body.replaceChildren();
    function save(sliding=false){
      field.value=s.x.length*s.y.length===1?'':JSON.stringify(s);
      if(sliding)last=cacheKey(field.value);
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
      return label;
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
    const patternField=pick(tr('Všechny stěny','All dividers'),s.pattern,patterns,value=>{s.pattern=value;s.walls={};save()});
    const thicknessField=pick(tr('Tloušťka (mm)','Thickness (mm)'),s.thickness,{'1.2':'1.2','1.6':'1.6',2:2,'2.4':'2.4',3:3},n=>{s.thickness=+n;save()});
    function addSlider(title,suffix,min,max,step,initial,apply){
      const row=document.createElement('div');
      row.className='track-size';
      const label=document.createElement('span');
      label.textContent=title;
      const number=document.createElement('input');
      const slider=document.createElement('input');
      number.type='number';
      slider.type='range';
      for(const input of [number,slider]){
        input.setAttribute('aria-label',title+' '+suffix);
        Object.assign(input,{min,max,step,value:+initial.toFixed(2)});
      }
      if(suffix==='%'){
        slider.min=Math.ceil(min);
        slider.max=Math.floor(max);
        slider.step=1;
        slider.value=initial;
        number.step='any';
      }
      function change(value){
        const next=Math.max(min,Math.min(max,Number.isFinite(value)?value:+slider.value));
        slider.value=next;
        number.value=+next.toFixed(2);
        apply(+number.value);
        save(true);
      }
      slider.oninput=()=>change(slider.valueAsNumber);
      number.onchange=()=>change(number.valueAsNumber);
      number.onkeydown=event=>{
        if(event.key==='Enter'){event.preventDefault();number.blur()}
      };
      const editor=document.createElement('div');
      editor.className='track-editor';
      editor.append(number);
      if(suffix==='%'){
        function bump(delta){change(number.valueAsNumber+delta)}
        for(const delta of [1,-1]){
          const arrow=document.createElement('button');
          arrow.type='button';
          arrow.textContent=delta>0?'▲':'▼';
          arrow.setAttribute('aria-label',title+(delta>0?' +1 %':' −1 %'));
          arrow.onclick=()=>bump(delta);
          editor.append(arrow);
        }
        number.addEventListener('keydown',event=>{
          if(['ArrowUp','ArrowDown'].includes(event.key)){
            event.preventDefault();
            bump(event.key==='ArrowUp'?1:-1);
          }
        });
      }
      row.append(label,editor,suffix,slider);
      body.append(row);
      return label;
    }
    const heightTitle=tr('Výška přepážek','Divider height');
    const heightLabel=addSlider(heightTitle,'%',40,100,1,s.height,value=>{
      s.height=value;
      showHeight();
    });
    function showHeight(){
      const mm=(v.tray_height-v.tray_bottom)*s.height/100;
      heightLabel.textContent=Number.isFinite(mm)?heightTitle+' · '+mm.toFixed(1)+' mm':heightTitle;
    }
    showHeight();
    const advanced=document.createElement('div');
    advanced.className='advanced-only divider-advanced';
    body.append(advanced);
    advanced.append(patternField,thicknessField);
    const map=document.createElement('div');
    map.className='tray-map';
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
    body.append(map,hint);
    function refreshMap(){
      const layout=dividerLayout({...v,tray_grid:JSON.stringify(s)});
      hint.textContent=tr('Čelo dole · pole ','Front below · cell ')+layout.xs[i].size.toFixed(1)+' × '+layout.ys[j].size.toFixed(1)+' mm';
      const tracks=weights=>weights.map(w=>'minmax(36px,'+w+'fr)').join(' ');
      map.style.gridTemplateColumns=tracks(s.x);
      map.style.gridTemplateRows=tracks([...s.y].reverse());
    }
    refreshMap();
    const modes=document.createElement('div');
    modes.className='track-units';
    for(const [id,title] of [['percent','%'],['ratio',tr('Poměr','Ratio')],['mm','mm']]){
      const button=document.createElement('button');
      button.type='button';
      button.textContent=title;
      button.setAttribute('aria-pressed',id===unit);
      button.onclick=()=>{
        unit=id;
        try {localStorage.setItem('tray-track-unit',unit)} catch {}
        draw(true);
      };
      modes.append(button);
    }
    body.append(modes);
    for(const axis of ['x','y']){
      const k=axis==='x'?i:j;
      if(s[axis].length===1)continue;
      const tracks=axis==='x'?xs:ys;
      const available=tracks.reduce((sum,track)=>sum+track.size,0);
      if(!Number.isFinite(available)||available<=3*tracks.length)continue;
      const title=axis==='x'?tr('Šířka sloupce ','Column width ')+String.fromCharCode(65+i):tr('Hloubka řady ','Row depth ')+(j+1);
      if(unit==='ratio'){
        const row=document.createElement('div');
        row.className='ratio-row';
        const label=document.createElement('span');
        label.textContent=title+tr(' / ostatní',' / remaining');
        const pair=ratioPair(s[axis],k);
        const inputs=pair.map((value,n)=>{
          const input=document.createElement('input');
          input.type='text';
          input.inputMode='numeric';
          input.value=value;
          input.maxLength=7;
          input.setAttribute('aria-label',title+(n?tr(' – ostatní',' – remaining'):''));
          return input;
        });
        const rest=s[axis].reduce((sum,w,n)=>n===k?sum:sum+w,0);
        for(const input of inputs){
          input.oninput=()=>{
            input.value=input.value.replace(/[^0-9]/g,'');
            const [a,b]=inputs.map(el=>Number(el.value));
            if(!a||!b)return;
            s[axis][k]=rest*a/b;
            refreshMap();
            save(true);
          };
          input.onblur=()=>{
            if(!Number(input.value))draw(true);
          };
          input.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();input.blur()}};
        }
        row.append(label,inputs[0],':',inputs[1]);
        body.append(row);
        continue;
      }
      const control=trackControl(s[axis],k,available,unit);
      const min=Math.ceil(control.min*100-1e-8)/100;
      const max=Math.floor(control.max*100+1e-8)/100;
      if(max<min || min<=0)continue;
      const suffix=unit==='percent'?'%':'mm';
      addSlider(title,suffix,min,max,0.01,control.value,value=>{
        s[axis][k]=control.weight(value);
        refreshMap();
      });
    }
    function wall(title,id){
      pick(title,s.walls[id]??s.pattern,{off:tr('Bez stěny','Open'),...patterns},value=>{s.walls[id]=value;save()});
    }
    if(i)wall(tr('Levá','Left'),'x'+(i-1)+'_'+j);
    if(i+1<xs.length)wall(tr('Pravá','Right'),'x'+i+'_'+j);
    if(j)wall(tr('Přední','Front'),'y'+i+'_'+(j-1));
    if(j+1<ys.length)wall(tr('Zadní','Rear'),'y'+i+'_'+j);
    while(advanced.nextElementSibling)advanced.append(advanced.nextElementSibling);
  }
  return draw;
}
