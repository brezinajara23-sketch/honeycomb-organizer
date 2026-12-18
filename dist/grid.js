import {colorDefaults, partColor} from './colors.js';
import { defaults, pinMode, hasBottomSockets, hasTopSockets, sideSocketInset, maximumTrayHeight, validate } from './parameters.js';

export const MAX_GRID_SIZE = 4;
export const commonKeys = ['module_depth', 'corner_width', 'socket_depth', 'pin_diameter',
                           'pin_hole_diameter', 'pin_length'];
export const cellLabel = (row, column) => String.fromCharCode(65 + column) + (row + 1);
const key = (row, column) => `${row},${column}`;

export function newGrid() {
  return { rows: 2, columns: 2, widths: [], heights: [], common: {}, cells: {} };
}

const spanAt = (grid,row,column) => grid.spans?.[key(row,column)] ?? [1,1];
const tracks = (grid, axis) => Array.from(
  {length: axis === 'width' ? grid.columns : grid.rows},
  (_,i) => (axis === 'width' ? grid.widths : grid.heights)[i] ??
    (axis === 'width' ? defaults.module_width : defaults.module_height));
const sum = values => values.reduce((a,b)=>a+b,0);

export function cellSettings(grid, row, column) {
  const [rows,columns] = spanAt(grid,row,column);
  const {include_pins,pin_side,...stored}=grid.cells[key(row,column)]??{};
  // Designs from before the four-side selector stored a single enable flag and side.
  const legacyPins=include_pins!==undefined || pin_side!==undefined ? {
    pin_top:include_pins!==false && pin_side!=='bottom',
    pin_bottom:include_pins!==false && pin_side!=='top',
  }:{};
  return {
    ...defaults,...legacyPins,...stored,...grid.common,
    case_color: partColor(grid.cells[key(row,column)]??{},'module'),
    tray_color: partColor(grid.cells[key(row,column)]??{},'tray'),
    module_width: sum(tracks(grid,"width").slice(column,column+columns)),
    module_height: sum(tracks(grid,"height").slice(row,row+rows)),
  };
}

export function updateCell(grid, row, column, settings) {
  const { module_width, module_height, ...local } = settings;
  // Empty fields remain editable without corrupting other cells' dimensions.
  const [rows,columns] = spanAt(grid,row,column);
  for(const [axis,start,count,size] of [
    ['width',column,columns,module_width],['height',row,rows,module_height]]) {
    if (!Number.isFinite(size) || size<=0) continue;
    const target = axis === 'width' ? grid.widths : grid.heights;
    const values = tracks(grid,axis).slice(start,start+count);
    const total = sum(values);
    values.forEach((value,i)=>target[start+i]=size*value/total);
  }
  for (const name of commonKeys) {
    if (Number.isFinite(local[name])) grid.common[name] = local[name];
    delete local[name];
  }
  grid.cells[key(row, column)] = Object.fromEntries(
    Object.entries(local).filter(([, value]) => value !== null && !Number.isNaN(value)));
}

export function gridLayout(grid) {
  const widths=tracks(grid,'width'), heights=tracks(grid,'height');
  const cells=[], covered=new Set();
  for(let row=0; row<grid.rows; row++) for(let column=0;column<grid.columns;column++) {
    if(covered.has(key(row,column))) continue;
    const [rows,columns]=spanAt(grid,row,column);
    for(let r=row;r<row+rows;r++) for(let c=column;c<column+columns;c++) covered.add(key(r,c));
    cells.push({row,column,rows,columns,x:sum(widths.slice(0,column)),
      z:sum(heights.slice(row+rows)),label:cellLabel(row,column),values:cellSettings(grid,row,column)});
  }
  return {cells,width:sum(widths),height:sum(heights),depth:grid.common.module_depth ?? defaults.module_depth};
}

export function changeTopology(grid, selected, action) {
  const horizontal = action.endsWith('right');
  const position = horizontal ? 'column' : 'row';
  const span = horizontal ? 'columns' : 'rows';
  const other = horizontal ? 'row' : 'column';
  const otherSpan = horizontal ? 'rows' : 'columns';
  const axis = horizontal ? 'width' : 'height';
  const dimension = 'module_'+axis;
  const cells=gridLayout(grid).cells;
  const index=cells.findIndex(c=>c.row===selected.row && c.column===selected.column);
  if(index<0) return null;
  const current=cells[index];
  const sizes=tracks(grid,axis);
  const start=current[position];
  if(action.startsWith('merge')) {
    const neighbor=cells.find(c=>c[position]===start+current[span] &&
      c[other]===current[other] && c[otherSpan]===current[otherSpan]);
    if(!neighbor) return null;
    const values={...current.values,[dimension]:current.values[dimension]+neighbor.values[dimension]};
    if(validate(values)) return null;
    current[span]+=neighbor[span];
    cells.splice(cells.indexOf(neighbor),1);
  } else {
    let edge=start+Math.floor(current[span]/2);
    if(current[span]===1) {
      if(sizes.length>=MAX_GRID_SIZE) return null;
      edge=start+1;
      const half=sizes[start]/2;
      sizes.splice(start,1,half,half);
      for(const cell of cells) {
        if(cell[position]>=edge) cell[position]++;
        else if(cell[position]+cell[span]>=edge) cell[span]++;
      }
    }
    const first=edge-start, second=current[span]-first;
    const a={...current,[span]:first}, b={...current,[position]:edge,[span]:second};
    for(const child of [a,b]) {
      const values={...current.values,[dimension]:sum(sizes.slice(child[position],child[position]+child[span]))};
      if(values.include_tray && !horizontal)
        values.tray_height=Math.min(values.tray_height,Math.floor(maximumTrayHeight(values)*10+1e-8)/10);
      if(validate(values)) return null;
      child.values=values;
    }
    cells.splice(index,1,a,b);
  }
  // Joining across an unused boundary frees its row or column for later splits.
  for(let edge=sizes.length-1;edge>0;edge--) {
    if(cells.some(cell=>cell[position]===edge)) continue;
    sizes.splice(edge-1,2,sizes[edge-1]+sizes[edge]);
    for(const cell of cells) {
      if(cell[position]>edge) cell[position]--;
      else if(cell[position]+cell[span]>edge) cell[span]--;
    }
  }
  const next={...grid,topologyEdited:true,[span]:sizes.length,[axis+'s']:sizes,spans:{},cells:{}};
  for(const cell of cells) {
    const id=key(cell.row,cell.column);
    if(cell.rows>1 || cell.columns>1) next.spans[id]=[cell.rows,cell.columns];
    const {module_width,module_height,...settings}=cell.values;
    next.cells[id]=settings;
  }
  return next;
}

export function joinedCorners(cell,cells) {
  if(!hasBottomSockets(cell.values)) return [false,false];
  const inset=cell.values.corner_width/2;
  const positions=[cell.x+inset,cell.x+cell.values.module_width-inset];
  const below=cells.filter(c=>hasTopSockets(c.values) && Math.abs(c.z+c.values.module_height-cell.z)<1e-6);
  return positions.map(x=>below.some(c=>{
    const margin=c.values.corner_width/2;
    return [c.x+margin,c.x+c.values.module_width-margin].some(p=>Math.abs(p-x)<1e-6);
  }));
}

export function sideJoinedCorners(cell,cells) {
  const {x,z,values:v}=cell;
  const matches=(a,b)=>Math.abs(a-b)<1e-6;
  const left=pinMode(v)&&v.pin_left?cells.filter(c=>pinMode(c.values)&&c.values.pin_right &&
    matches(c.x+c.values.module_width,x)):[];
  const corner=v.corner_width/2, inset=sideSocketInset(v);
  const levels=[z+inset,z+v.module_height-inset];
  return levels.flatMap(level=>[corner,v.module_depth-corner].map(y=>left.some(c=>{
    const margin=c.values.corner_width/2, offset=sideSocketInset(c.values);
    return [c.z+offset,c.z+c.values.module_height-offset].some(other=>matches(other,level)) &&
      [margin,c.values.module_depth-margin].some(other=>matches(other,y));
  })));
}

export function joinedPinCount(cell,cells) {
  return 2*joinedCorners(cell,cells).filter(Boolean).length + sideJoinedCorners(cell,cells).filter(Boolean).length;
}

// Propagate just the edited property, preserving per-cell overrides.
export function editProperty(grid, name, value, selected) {
  if ((!Object.hasOwn(defaults,name) && !Object.hasOwn(colorDefaults,name)) || Number.isNaN(value)) return;
  if(name==='module_width' || name==='module_height') {
    const axis=name==='module_width'?'width':'height';
    const cells=gridLayout(grid).cells;
    const base=cells.find(c=>c.row===selected?.row && c.column===selected?.column);
    grid[axis+'s']=tracks(grid,axis).map(size=>Object.keys(grid.spans??{}).length && base
      ? size*value/base.values[name] : value);
    return;
  }
  for (const {row,column,values} of gridLayout(grid).cells)
    updateCell(grid,row,column,{...values,module_width:undefined,module_height:undefined,[name]:value});
}

export function resizeLayout(grid, rows, columns, template) {
  grid.rows=rows;
  grid.columns=columns;
  if (!template) return;
  for (const {row,column} of gridLayout(grid).cells) {
    if (grid.cells[key(row,column)]) continue;
    updateCell(grid,row,column,{...template,
      module_width:grid.widths[column] ?? template.module_width,
      module_height:grid.heights[row] ?? template.module_height});
  }
}

// Inspect actual shared edges, including partial overlaps after a split.
export function connections(cells) {
  const keys=[], conflicts=[], short=[], partial=[];
  for(const a of cells) for(const b of cells) for(const side of [false,true]){
    const v=a.values,w=b.values;
    if(Math.abs(side?a.x+v.module_width-b.x:a.z+v.module_height-b.z)>1e-5) continue;
    const start=Math.max(side?a.z:a.x,side?b.z:b.x);
    const end=Math.min(side?a.z+v.module_height:a.x+v.module_width,
                       side?b.z+w.module_height:b.x+w.module_width);
    if(end-start<1e-5) continue;
    const from=v[side?'pin_right':'pin_top']?v.connection:'none';
    const to=w[side?'pin_left':'pin_bottom']?w.connection:'none';
    const pair=a.label+'–'+b.label;
    if(from!==to) conflicts.push(pair);
    else if(from==='pins'){
      const offset=side?sideSocketInset:v=>v.corner_width/2;
      const ends=c=>side?[c.z+offset(c.values),c.z+c.values.module_height-offset(c.values)]
                        :[c.x+offset(c.values),c.x+c.values.module_width-offset(c.values)];
      if(!ends(a).every(x=>ends(b).some(y=>Math.abs(x-y)<1e-5))) partial.push(pair);
    } else if(from==='butterfly'){
      if(end-start<20) short.push(pair);
      else for(const y of side?[17,v.module_depth-17]:[7,v.module_depth-7])
        keys.push({a,b,side,y,start:(start+end)/2-10});
    }
  }
  return {keys,conflicts,short,partial};
}
