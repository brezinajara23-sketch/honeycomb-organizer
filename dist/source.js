import {dividerLayout} from './dividers.js';
export function makeSource(source, values, part = 'sestava') {
  const assignments = { ...values, part };
  if('tray_grid' in assignments){
    assignments.tray_grid=values.include_tray && values.tray_grid ? dividerLayout(values).segments : [];
  }
  for (const [key, value] of Object.entries(assignments)) {
    const declaration = new RegExp(`^(${key}\\s*=\\s*)[^;]+;`, 'm');
    if (!declaration.test(source)) throw new Error(`Chybí parametr ${key}.`);
    source = source.replace(declaration, (_, prefix) => `${prefix}${JSON.stringify(value)};`);
  }
  return source;
}

