import {dividerLayout} from './dividers.js';
import {t,english} from './language.js';
export const sections = [
  ['Rozměry přihrádky', true, [
    ['module_width', 'Šířka', 140, 50, 320, 0.1],
    ['module_depth', 'Hloubka', 155, 50, 320, 0.1],
    ['module_height', 'Výška', 90, 36, 280, 0.1],
  ]],
  ['Perforace', true, [
    ['panel_thickness', 'Tloušťka panelu', 2.4, 1, 6, 0.1],
    ['hex_across_flats', 'Velikost otvoru', 16, 5, 40, 0.1],
    ['hex_web', 'Žebro mezi otvory', 2.4, 0.8, 8, 0.1],
    ['panel_border', 'Lem panelu', 4, 2, 20, 0.1],
  ]],
  ['Vanička', false, [
    ['tray_height', 'Výška vaničky', 48, 16, 250, 0.1],
    ['tray_wall', 'Stěna vaničky', 2, 1, 6, 0.1],
    ['tray_bottom', 'Tloušťka dna', 2.4, 1, 8, 0.1],
    ['tray_bottom_side_border', 'Boční okraj dna', 5, 2, 25, 0.1],
    ['tray_side_clearance', 'Vůle na jednu stranu', 0.55, 0.1, 3, 0.05],
    ['tray_back_clearance', 'Vůle za vaničkou', 4, 1, 20, 0.1],
    ['grip_radius', 'Poloměr úchopu', 14, 4, 32, 0.1],
    ['tray_hole_size', 'Velikost otvoru (0 = převzít)', 0, 0, 40, 0.1],
    ['tray_hole_web', 'Šířka žebra (0 = převzít)', 0, 0, 8, 0.1],
  ]],
  ['Vedení a stohování', false, [
    ['rail_width', 'Šířka vodicího pruhu', 9, 3, 24, 0.1],
    ['corner_width', 'Šířka zesíleného rohu', 15, 8, 30, 0.1],
    ['socket_depth', 'Hloubka otvoru', 4.6, 2, 10, 0.1],
    ['pin_diameter', 'Průměr čepu', 4.8, 2, 10, 0.1],
    ['pin_hole_diameter', 'Průměr otvoru', 5.3, 2.2, 12, 0.1],
    ['pin_length', 'Délka čepu', 8.4, 3, 18, 0.1],
  ]],
];

export const fields = sections.flatMap(([, , items]) => items);
export const holeShapes = {
  hex: ['Šestiúhelníky', 'Mezi protilehlými plochami'],
  circle: ['Kruhy', 'Průměr'],
  diamond: ['Kosočtverce', 'Od špičky ke špičce'],
  square: ['Čtverce', 'Délka strany'],
  triangle: ['Trojúhelníky', 'Délka strany'],
  octagon: ['Osmiúhelníky', 'Mezi protilehlými plochami'],
  horizontal: ['Vodorovné štěrbiny', 'Délka štěrbiny'],
  vertical: ['Svislé štěrbiny', 'Délka štěrbiny'],
};
export const panelGroups = [
  ['module', 'Plné stěny přihrádky', [
    ['top', 'Strop'], ['bottom', 'Dno'], ['left', 'Levý bok'], ['right', 'Pravý bok'], ['back', 'Záda'],
  ]],
  ['tray', 'Plné stěny vaničky', [
    ['floor', 'Dno'], ['front', 'Čelo'], ['left', 'Levý bok'], ['right', 'Pravý bok'], ['back', 'Záda'],
  ]],
];
export const panelKeys = panelGroups.flatMap(([part, , panels]) => panels.map(([id]) => `${part}_${id}_solid`));
export const pinSides = ['pin_top','pin_bottom','pin_right','pin_left'];
export const defaults = {
  ...Object.fromEntries(fields.map(([key, , value]) => [key, value])),
  hole_shape: 'hex',
  tray_hole_shape: 'same',
  tray_grid: '',
  open_back: false,
  include_tray: true,
  connection: 'pins',
  pin_top: true,
  pin_bottom: true,
  pin_right: false,
  pin_left: false,
  include_guides: true,
  ...Object.fromEntries(panelKeys.map(key => [key, false])),
};

export const topClearance = 0.6;

export const pinFields = new Set(['corner_width','socket_depth','pin_diameter','pin_hole_diameter','pin_length']);
export const pinMode = v => (v.connection ?? 'pins')==='pins';
export const hasRails = v => ['slide','butterfly'].includes(v.connection) && pinSides.some(k=>v[k]);
export const hasPins = v => pinMode(v) && pinSides.some(side=>v[side] ?? defaults[side]);
export const hasTopSockets = v => pinMode(v) && (v.pin_top ?? defaults.pin_top);
export const hasBottomSockets = v => pinMode(v) && (v.pin_bottom ?? defaults.pin_bottom);
export const hasSideSockets = v => pinMode(v) && !!(v.pin_left || v.pin_right);
export const hasGuides = v => v.include_guides !== false;
export const sideBlockHeight = v => v.pin_hole_diameter + 2 * v.panel_thickness;
export const sideSocketInset = v => v.socket_depth + sideBlockHeight(v) / 2;
const sideBlockClearance = v => v.socket_depth + sideBlockHeight(v);
export const sideBlockPositions = v => [v.socket_depth, v.module_height - sideBlockClearance(v)];

function endClearance(v, verticalSockets) {
  if(hasSideSockets(v)) return sideBlockClearance(v);
  return v.panel_thickness + (verticalSockets ? v.socket_depth : 0);
}

export function trayBaseHeight(v) {
  const base=endClearance(v,hasBottomSockets(v));
  if(!hasGuides(v)) return base;
  return hasBottomSockets(v) || hasSideSockets(v) ? base+.3 : base+1.2;
}

export function maximumTrayHeight(v) {
  return v.module_height - endClearance(v,hasTopSockets(v)) - trayBaseHeight(v) - topClearance;
}

export function validate(v) {
  if(hasRails(v) && v.panel_thickness<2.4)
    return ['panel_thickness',english?'Use at least 2.4 mm walls for grooves.':'Pro drážky nastav tloušťku panelu alespoň 2,4 mm.'];
  for (const [key, label, , min, max] of fields) {
    if ((!hasPins(v) && pinFields.has(key)) || (!hasGuides(v) && key==='rail_width')) continue;
    if (!v.include_tray && (key.startsWith('tray_') || key === 'grip_radius')) continue;
    if (!Number.isFinite(v[key]) || v[key] < min || v[key] > max)
      return [key, english ? `${t(label)} must be between ${min} and ${max} mm.` : `${label}: zadej hodnotu od ${min} do ${max} mm.`];
  }

  const width = v.module_width - 2 * (v.panel_thickness + v.tray_side_clearance);
  const depth = v.module_depth - v.panel_thickness - v.tray_back_clearance;
  if(v.include_tray && v.tray_grid){
    const {xs,ys}=dividerLayout(v);
    if([...xs,...ys].some(track=>track.size<3))
      return ['tray_grid',english?'Allow at least 3 mm per compartment.':'Každé pole potřebuje alespoň 3 mm.'];
  }
  const openingHeight = maximumTrayHeight(v);
  const shortestPanel = v.include_tray
    ? Math.min(width, depth, v.tray_height) : Math.min(v.module_width, v.module_depth, v.module_height);
  const clearance = Math.min(v.tray_height, width / 2);

  if (!Object.hasOwn(holeShapes, v.hole_shape))
    return ['hole_shape', t('Vyber tvar otvorů.')];
  if (v.include_tray && v.tray_hole_shape !== 'same' && !Object.hasOwn(holeShapes, v.tray_hole_shape))
    return ['tray_hole_shape', t('Vyber tvar otvorů ve vaničce.')];
  if (v.include_tray && v.tray_hole_size > 0 && v.tray_hole_size < 5)
    return ['tray_hole_size', t('Velikost otvoru vaničky musí být 0 nebo alespoň 5 mm.')];
  if (v.include_tray && v.tray_hole_web > 0 && v.tray_hole_web < 0.8)
    return ['tray_hole_web', t('Šířka žebra vaničky musí být 0 nebo alespoň 0,8 mm.')];
  if (v.include_tray && v.tray_height > openingHeight + 0.00001)
    return ['tray_height', english ? `The tray is too tall. Maximum height is ${openingHeight.toFixed(1)} mm.` : `Vanička je příliš vysoká. Maximální výška je ${openingHeight.toFixed(1).replace('.', ',')} mm.`];
  if (2 * v.panel_border >= shortestPanel || 4 * v.panel_border >= v.module_depth)
    return ['panel_border', t('Zmenši lem, aby se voština vešla do panelů.')];
  if ((v.include_tray && v.tray_wall > v.panel_border) || v.panel_thickness > v.panel_border)
    return ['panel_border', t('Lem musí být alespoň stejně široký jako nejtlustší stěna.')];
  if (v.include_tray && (v.tray_bottom > v.panel_border || v.tray_wall > v.tray_bottom_side_border))
    return ['tray_bottom', t('Dno a stěny potřebují dostatečný lem, aby držely pohromadě.')];
  if (v.include_tray && (v.tray_bottom >= v.tray_height || v.tray_bottom_side_border >= width / 2))
    return ['tray_bottom_side_border', t('Zmenši tloušťku nebo boční okraj dna.')];
  if (v.include_tray && v.grip_radius + v.panel_border >= clearance)
    return ['grip_radius', t('Úchop se nevejde do čela. Zmenši jeho poloměr.')];
  if (hasGuides(v) && v.include_tray && v.rail_width <= v.tray_side_clearance)
    return ['rail_width', t('Vodicí pruh musí přesahovat boční vůli vaničky.')];
  if (hasSideSockets(v) && v.module_height <= 2 * sideBlockClearance(v))
    return ['module_height', t('Zvyš modul, aby se do něj vešly boční otvory pro čepy.')];
  if (hasPins(v) && (v.corner_width * 2 >= Math.min(v.module_width, v.module_depth)
      || v.corner_width < v.pin_hole_diameter + 2 * v.panel_thickness))
    return ['corner_width', t('Uprav šířku rohu, aby kolem otvoru zůstal materiál.')];
  if (hasPins(v) && v.pin_hole_diameter <= v.pin_diameter)
    return ['pin_hole_diameter', t('Otvor musí mít větší průměr než čep.')];
  if (hasPins(v) && (v.pin_length <= v.socket_depth || v.pin_length >= 2 * v.socket_depth))
    return ['pin_length', t('Délka čepu musí být mezi hloubkou otvoru a jejím dvojnásobkem.')];
  return null;
}
