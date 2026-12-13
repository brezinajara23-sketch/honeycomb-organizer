import { defaults } from './parameters.js';

export const MAX_GRID_SIZE = 4;
export const commonKeys = ['module_depth', 'corner_width', 'socket_depth', 'pin_diameter',
                           'pin_hole_diameter', 'pin_length'];
export const cellLabel = (row, column) => String.fromCharCode(65 + column) + (row + 1);
const key = (row, column) => `${row},${column}`;

export function newGrid() {
  return { rows: 2, columns: 2, widths: [], heights: [], common: {}, cells: {} };
}

export function cellSettings(grid, row, column) {
  return {
    ...defaults, ...grid.cells[key(row, column)], ...grid.common,
    module_width: grid.widths[column] ?? defaults.module_width,
    module_height: grid.heights[row] ?? defaults.module_height,
  };
}

export function updateCell(grid, row, column, settings) {
  const { module_width, module_height, ...local } = settings;
  // Empty fields remain editable without corrupting other cells' dimensions.
  if (Number.isFinite(module_width)) grid.widths[column] = module_width;
  if (Number.isFinite(module_height)) grid.heights[row] = module_height;
  for (const name of commonKeys) {
    if (Number.isFinite(local[name])) grid.common[name] = local[name];
    delete local[name];
  }
  grid.cells[key(row, column)] = Object.fromEntries(
    Object.entries(local).filter(([, value]) => value !== null && !Number.isNaN(value)));
}

export function gridLayout(grid) {
  const widths = Array.from({ length: grid.columns }, (_, col) => grid.widths[col] ?? defaults.module_width);
  const heights = Array.from({ length: grid.rows }, (_, row) => grid.heights[row] ?? defaults.module_height);
  const cells = [];
  let z = heights.reduce((total, item) => total + item, 0);
  for (let row = 0; row < grid.rows; row++) {
    z -= heights[row];
    let x = 0;
    for (let column = 0; column < grid.columns; column++) {
      cells.push({ row, column, x, z, label: cellLabel(row, column),
                   values: cellSettings(grid, row, column) });
      x += widths[column];
    }
  }
  return { cells, width: widths.reduce((a,b) => a+b, 0), height: heights.reduce((a,b) => a+b, 0),
           depth: grid.common.module_depth ?? defaults.module_depth };
}

// Propagate just the edited property, preserving per-cell overrides.
export function editProperty(grid, name, value) {
  if (!Object.hasOwn(defaults,name) || Number.isNaN(value)) return;
  for (const {row,column,values} of gridLayout(grid).cells)
    updateCell(grid,row,column,{...values,[name]:value});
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
