import {dividerEditor} from './divider-ui.js';
import {defaultBuildVolume, validBuildVolume, fitsBuildVolume, printPartDimensions} from './printer-fit.js';
import {colorDefaults} from './colors.js';
import {gridSTL,assembledParts} from './grid-stl.js';
import {bindLanguage,english,t} from './language.js';
import { draft } from './draft.js';
const ranges = new Map();
import { sections, fields, defaults, holeShapes, panelGroups, panelKeys,
         maximumTrayHeight, hasRails, hasPins, hasGuides, pinFields, pinSides, validate } from './parameters.js';
import { connections, changeTopology, joinedPinCount, editProperty, resizeLayout, cellSettings, commonKeys, updateCell, newGrid, gridLayout, cellLabel, MAX_GRID_SIZE } from './grid.js';
import { icon, fieldIcon } from './icons.js';
import { makeSource } from './source.js';
import { makeViewer } from './viewer.js';
import { makeCanvasViewer } from './canvas-viewer.js';

const byId = id => document.getElementById(id);
const form = byId('parameters');
const editableDefaults={...defaults,...colorDefaults};
let exportFormat='stl', zipMode=false;
try {
  zipMode=localStorage.getItem('organizer-export-zip')==='true';
  if(localStorage.getItem('organizer-export-format')==='3mf') exportFormat='3mf';
} catch {}
const status = byId('status');
const fit = byId('fit');
let buildVolume=defaultBuildVolume;
try {
  const savedVolume=JSON.parse(localStorage.getItem('organizer-printer-volume'));
  if(validBuildVolume(savedVolume)) buildVolume=savedVolume;
} catch {}
const renderButton = byId('render');
const exports = [...document.querySelectorAll('[data-export]')];
const views = [...document.querySelectorAll('[data-view]')];
const rowControl = byId('grid-rows');
const colControl = byId('grid-columns');
const filenames = { module: '01-modul.stl', tray: '02-vanicka.stl',
                    pins: '03-ctyri-cepy.stl', scad: 'organizer.scad' };
const partLabels = { module: 'modul', tray: 'vaničku', pins: 'čepy' };
const numberFormat = () => new Intl.NumberFormat(english?'en-US':'cs-CZ',{maximumFractionDigits:2});
let pretty = numberFormat();
const readSettings = () => ({
  ...Object.fromEntries(fields.map(([key]) => [key, form.elements[key].valueAsNumber])),
  ...Object.fromEntries(Object.keys(colorDefaults).map(key=>[key,form.elements[key].value])),
  hole_shape: form.elements.hole_shape.value,
  connection: form.elements.connection.value,
  open_back: form.elements.open_back.checked,
  tray_grid: form.elements.tray_grid.value,
  tray_hole_shape: form.elements.tray_hole_shape.value,
  include_tray: form.elements.include_tray.checked,
  ...Object.fromEntries(pinSides.map(key=>[key,form.elements[key].checked])),
  include_guides: form.elements.include_guides.checked,
  ...Object.fromEntries(panelKeys.map(key => [key, form.elements[key].checked])),
});

let grid = newGrid();
try {
  const saved = JSON.parse(localStorage.getItem('vostinovy-grid-v1'));
  if (saved && Number.isInteger(saved.rows) && Number.isInteger(saved.columns) &&
      saved.rows >= 1 && saved.rows <= MAX_GRID_SIZE && saved.columns >= 1 &&
      saved.columns <= MAX_GRID_SIZE) grid = { ...grid, ...saved };
} catch { /* The configurator also works with storage disabled. */ }

let selected = { row: 0, column: 0 };
let focusedCell = false;
let view = grid.rows*grid.columns>1 ? 'grid' : 'assembly';
let all = true;
try {
  const savedScope = localStorage.getItem('organizer-scope');
  if (savedScope) all = savedScope === 'all';
} catch {}
let computing = false;
let source, viewer, worker, pending, shown;
let busy = false;
let progressPrefix = '';
const cache = new Map();

function buildSettings(values) {
  return Object.fromEntries(Object.entries(defaults).map(([key, fallback]) => [
    key, Number.isNaN(values[key]) ? fallback : values[key],
  ]));
}
const signature = values => JSON.stringify(buildSettings(values));
function remember(values, parts) {
  cache.set(signature(values), parts);
  if (cache.size > 40) cache.delete(cache.keys().next().value);
}
const isSelected = cell => cell.row === selected.row && cell.column === selected.column;
const isGrid = () => grid.rows > 1 || grid.columns > 1;

function panelOptions(id) {
  const [part, title, panels] = panelGroups.find(([name]) => name === id);
  const control = document.createElement('fieldset');
  control.className = 'wall-options advanced-only';
  control.dataset.trayOnly = String(part === 'tray');
  control.innerHTML = `<legend>${icon('side')} ${title}</legend><div class="checks">${panels.map(([key, label]) =>
    `<label><input type="checkbox" name="${part}_${key}_solid">${label}</label>`).join('')}</div>`;
  return control;
}

byId('layout-title').insertAdjacentHTML('afterbegin', icon('grid') + ' ');
const basicFields = new Set(['module_width','module_depth','module_height',
  'hex_across_flats','hex_web','tray_height','grip_radius']);
function setMode(advanced) {
  form.classList.toggle('simple', !advanced);
  byId('simple').setAttribute('aria-pressed', !advanced);
  byId('advanced').setAttribute('aria-pressed', advanced);
  byId('mode-note').textContent = advanced
    ? t('Navíc můžeš upravit jednotlivé stěny, vůle, vedení a čepy.')
    : t('Rozměry, vzor a vanička. Pokročilé hodnoty zůstávají v platnosti.');
  try { localStorage.setItem('organizer-mode',advanced?'advanced':'simple'); } catch {}
}
let advancedMode = false;
try { advancedMode = localStorage.getItem('organizer-mode') === 'advanced'; } catch {}
setMode(advancedMode);
byId('simple').onclick = () => { setMode(false); syncResetButtons(); };
byId('advanced').onclick = () => { setMode(true); syncResetButtons(); };
const groupIcons = ['ruler', 'holes', 'tray', 'pins'];
let drawDividers;
for (const [index, [title, open, rows]] of sections.entries()) {
  const group = document.createElement('details');
  group.open = open || index === 2;

  const heading = document.createElement('summary');
  heading.innerHTML = icon(groupIcons[index]) + title;
  const list = document.createElement('div');
  list.className = 'fields';
  if (index === 2) {
    const toggle = document.createElement('label');
    toggle.className = 'include-tray';
    toggle.innerHTML = `<input type="checkbox" name="include_tray">${icon('tray')} Přidat vaničku`;
    list.append(toggle);
  }
  if (index === 3) {
    list.insertAdjacentHTML('beforeend',`<label class="shape-picker">
      <span class="field-label">${icon('pins')} Spojení modulů</span>
      <select name="connection">
        <option value="none">Bez spojů</option><option value="pins">Stohovací čepy</option>
        <option value="slide">Posuvná rybina</option><option value="butterfly">Motýlková spojka</option>
      </select></label><div class="field-hint" id="track-info"></div>`);
    const sides=document.createElement('details');
    sides.className='pin-sides';
    const labels=['Nahoře','Dole','Vpravo','Vlevo'];
    sides.innerHTML=`
      <summary>${icon('pins')} <span>Strany spoje</span> <span id="pin-side-count"></span></summary>
      <div class="pin-side-options">
        ${pinSides.map((name,i)=>`<label><input type="checkbox" name="${name}">${labels[i]}</label>`).join('')}
        <div class="pin-side-actions">
          <button type="button" id="pins-all">Všechny strany</button>
          <button type="button" id="pins-none">Žádná strana</button>
        </div>
      </div>`;
    list.append(sides);
    const guides=document.createElement('label');
    guides.className='include-tray';
    guides.innerHTML=`<input type="checkbox" name="include_guides">${icon('layer')} Vodítka vaničky`;
    list.append(guides);
  }
  if (index === 1 || index === 2) {
    const isTray = index === 2;
    const picker = document.createElement('label');
    picker.className = 'shape-picker';
    if (isTray) { picker.dataset.trayOnly = 'true'; picker.classList.add('advanced-only'); }
    picker.innerHTML = `<span class="field-label">${icon('holes')}<span>Tvar otvorů</span></span><select name="${isTray ? 'tray_hole_shape' : 'hole_shape'}"></select>`;
    const select = picker.querySelector('select');
    if (isTray) select.add(new Option('Stejný jako přihrádka', 'same'));
    for (const [key, [label]] of Object.entries(holeShapes)) select.add(new Option(label, key));
    list.append(picker);
  }
  for (const [key, label, value, min, max, step] of rows) {
    const field = document.createElement('label');
    const labelId = key === 'hex_across_flats' ? ' id="hole-size-label"' : '';
    field.innerHTML = `<span class="field-label">${icon(fieldIcon(key))}<span${labelId}>${label}</span></span><span class="input"><input type="number" inputmode="decimal" name="${key}" value="${value}" min="${min}" max="${max}" step="${step}" required><span>mm</span></span>`;
    if (index === 2) field.dataset.trayOnly = 'true';
    if (key === 'tray_height') field.querySelector('input').setAttribute('aria-describedby', 'tray-height-limit');
    const wrap = document.createElement('div');
    wrap.className = basicFields.has(key) ? 'measure' : 'measure advanced-only';
    if (index === 2) wrap.dataset.trayOnly = 'true';
    if (pinFields.has(key)) wrap.dataset.feature='pins';
    if (key==='rail_width') wrap.dataset.feature='guides';
    const offset = key === 'tray_hole_size' ? 4.9 : key === 'tray_hole_web' ? .7 : 0;
    const range = Object.assign(document.createElement('input'), {type:'range', min, max:max-offset, step});
    range.dataset.key = key;
    range.setAttribute('aria-label', label + ' v mm');
    range.addEventListener('input', () => {
      const n = range.valueAsNumber;
      form.elements[key].value = n ? +(n+offset).toFixed(2) : 0;
    });
    ranges.set(key,{range,offset,max});
    wrap.append(field,range);
    list.append(wrap);
  }
  if (index === 1) {
    const back=document.createElement('label');
    back.className='include-tray';
    back.innerHTML='<input type="checkbox" name="open_back"> Bez zad modulu';
    list.append(back,panelOptions('module'));
  }
  if (index === 2) {
    const hint = document.createElement('div');
    hint.id = 'tray-height-limit';
    hint.className = 'field-hint';
    hint.dataset.trayOnly = 'true';
    list.append(hint, panelOptions('tray'));
    drawDividers=dividerEditor(list,readSettings);
  }
  group.append(heading, list);
  form.append(group);
}

for (const control of [rowControl, colControl])
  for (let n = 1; n <= MAX_GRID_SIZE; n++) control.add(new Option(String(n), String(n)));
rowControl.value = grid.rows;
colControl.value = grid.columns;
byId('reset').textContent = t('Obnovit vybranou buňku');

function loadCell() {
  const values = cellSettings(grid, selected.row, selected.column);
  for (const [key, value] of Object.entries(values)) {
    const field = form.elements[key];
    if(!field) continue;
    if (typeof value === 'boolean') field.checked = value;
    else field.value = value;
  }
}

function persistCell(name) {
  if (name) {
    const values=readSettings();
    if (all) editProperty(grid,name,values[name],selected);
    else updateCell(grid, selected.row, selected.column, values);
  }
  try { localStorage.setItem('vostinovy-grid-v1', JSON.stringify(grid)); } catch {}
}

try {
  viewer = makeViewer(byId('viewport'), pickCell, openCell);
} catch {
  const host = byId('viewport');
  try {
    viewer = makeCanvasViewer(host,pickCell,openCell);
  } catch {
    host.textContent = t('3D náhled tu není dostupný. Model můžeš stáhnout.');
    byId('home-camera').disabled = true;
  }
}

function refreshGrid(layout) {
  const container = byId('grid-cells');
  const topology = `${grid.rows}x${grid.columns}|`+layout.cells.map(c=>[c.label,c.rows,c.columns].join(',')).join('|');
  if (container.dataset.layout !== topology) {
    container.dataset.layout = topology;
    container.style.gridTemplateColumns = `repeat(${grid.columns}, minmax(0, 1fr))`;
    container.replaceChildren(...layout.cells.map(cell => {
      const button = document.createElement('button');
      button.type = 'button';
      button.style.gridArea = `${cell.row+1} / ${cell.column+1} / span ${cell.rows} / span ${cell.columns}`;
      button.innerHTML = `<span>${cell.label}</span>${icon('tray')}`;
      button.addEventListener('click', () => { setScope(false); selectCell(cell.row, cell.column); });
      button.addEventListener('dblclick', () => openCell(cell));
      return button;
    }));
  }
  layout.cells.forEach((cell, index) => {
    const button = container.children[index];
    button.setAttribute('aria-pressed', isSelected(cell));
    button.setAttribute('aria-label', `${cell.label} ${cell.values.include_tray ? t('s vaničkou') : t('otevřená')}`);
    button.toggleAttribute('data-invalid', !!validate(cell.values));
    button.disabled = busy;
    button.querySelector('svg').style.visibility = cell.values.include_tray ? 'visible' : 'hidden';
  });
  const custom = Object.keys(grid.spans??{}).length>0;
  const layoutLocked = custom || grid.topologyEdited;
  byId('layout-title').parentElement.hidden=!!layoutLocked;
  rowControl.disabled = colControl.disabled = busy || !!layoutLocked;
  const needsPicker=!viewer || layout.cells.some(cell=>validate(cell.values));
  container.classList.toggle('needs-picker',needsPicker);
  container.hidden=layout.cells.length<=1;
  byId('topology-note').textContent = isGrid() && all
    ? t(needsPicker?'Výběr buněk je dostupný pod lištou.':'Vyber buňku kliknutím v náhledu.') : '';
  for(const button of document.querySelectorAll('[data-topology]'))
    button.disabled=busy || (all && layout.cells.length>1) || !changeTopology(grid,selected,button.dataset.topology);
  const dimensions = [layout.width, layout.depth, layout.height].map(n => pretty.format(n));
  byId('grid-dimensions').textContent = `${dimensions.join(' × ')} mm${isGrid() ? (english?' overall':' celkem') : ''}`;
  byId('grid-note').hidden = !isGrid() || all;
  byId('all').setAttribute('aria-pressed',all);
  byId('one').setAttribute('aria-pressed',!all);
  byId('all').disabled = byId('one').disabled = busy;
  byId('scope-note').textContent = all
    ? t('Změní se jen upravená hodnota. Kliknutím na buňku ji upravíš samostatně.')
    : t('Vyber buňku v mřížce. Ostatní sestavy si ponechají vlastní nastavení.');
  byId('reset').querySelector('.control-label').textContent = all && isGrid() ? t('Obnovit všechny sestavy') : t('Obnovit vybranou buňku');
  const base = layout.cells.find(isSelected).values;
  for (const key of Object.keys(editableDefaults)) {
    const field = form.elements[key];
    const mixed = all && layout.cells.some(c=>c.values[key]!==base[key]);
    field.closest('label,.dividers').classList.toggle('mixed',mixed);
    if (field.type==='checkbox') field.indeterminate=mixed;
  }
  byId('cell-title').textContent = all ? (isGrid() ? (english?'All assemblies · values from ':'Všechny sestavy · hodnoty z ')+cellLabel(selected.row,selected.column) : t('Všechny sestavy')) : `${english?"Cell":"Buňka"} ${cellLabel(selected.row, selected.column)}`;
}

function syncViewButtons(values) {
  if(view==='grid' || !isGrid()) focusedCell=false;
  const back=byId('back-grid');
  back.hidden=!focusedCell;
  back.disabled=busy;
  views.find(item=>item.dataset.view==='module').querySelector('.control-label').textContent=english?'Case':'Modul';
  for (const item of views) {
    item.hidden = (item.dataset.view === 'grid' && !isGrid()) ||
                  (item.dataset.view === 'tray' && !values.include_tray);
    item.disabled = busy;
    item.setAttribute('aria-pressed', item.dataset.view === view);
  }
  byId('tray-position-label').hidden = !(values.include_tray && (view === 'assembly' || view === 'grid'));
}

function update(message) {
  drawDividers();
  const values = readSettings();
  const issue = validate(values);
  const layout = gridLayout(grid);
  const gridIssue = layout.cells.find(cell => isSelected(cell) ? !!issue : !!validate(cell.values));
  const cached = view === 'grid' ? layout.cells.every(cell => cache.has(signature(cell.values)))
                              : cache.has(signature(values));
  const dirty = !cached || shown?.key !== displayKey(layout, values);
  for (const [key] of fields) form.elements[key].setAttribute('aria-invalid', issue?.[0] === key);
  const featureOff = node => {
    const feature=node.closest('[data-feature]')?.dataset.feature;
    return (feature==='pins' && !hasPins(values)) || (feature==='guides' && !hasGuides(values));
  };
  for (const field of form.elements) {
    const trayOnly = field.closest('[data-tray-only="true"]');
    field.disabled = busy || (!!trayOnly && !values.include_tray) || featureOff(field);
  }
  for (const node of form.querySelectorAll('[data-tray-only="true"]')) node.hidden = !values.include_tray;
  form.elements.module_back_solid.closest('label').hidden=values.open_back;
  byId('hole-size-label').textContent = t(holeShapes[values.hole_shape]?.[1] || 'Velikost otvoru');
  for(const node of form.querySelectorAll('[data-feature]')) node.hidden=featureOff(node);
  form.querySelector('.pin-sides').hidden=values.connection==='none';
  const hints=[];
  if(values.connection==='slide') hints.push(english?
    'Top and right rails protrude 1.2 mm. Slide decks sideways and sides vertically. Mixed axes may lock during assembly.':
    'Nahoře a vpravo vyčnívají rybiny 1,2 mm. Patra nasouvej z boku, bočnice shora. Oba směry se při montáži mohou blokovat.');
  if(values.connection==='butterfly') hints.push(english?
    'Insert two 20 mm keys per joint from open ends before closing the grid. Export keys separately or use grid ZIP.':
    'Před uzavřením mřížky zasuň z volných konců dvě 20mm spojky na každý spoj. Stáhneš je samostatně nebo v ZIPu mřížky.');
  if(hasRails(values)) hints.push(english?
    'Prototype · Standard only. Supports may be needed on the back-down print. Test fit first.':
    'Prototyp · pouze standardní tisk. Při tisku na zádech mohou být potřeba podpory. Nejdřív ověř vůli spoje.');
  if(values.connection!=='none' && !hasRails(values) && !hasPins(values)) hints.push(english?'Select at least one side.':'Vyber aspoň jednu stranu.');
  byId('track-info').textContent=hints.join(' ');
  byId('track-info').hidden=!hints.length;
  const currentSides=pinSides.filter(key=>values[key]).length;
  byId('pin-side-count').textContent = currentSides+' / '+pinSides.length;
  for(const [id,on] of [['pins-all',true],['pins-none',false]])
    byId(id).disabled=busy || !(all?layout.cells:[{values}]).some(
      cell=>pinSides.some(key=>cell.values[key]!==on));
  const limit = maximumTrayHeight(values);
  for (const [key,{range,offset,max}] of ranges) {
    if (key === 'tray_height') range.max = Number.isFinite(limit) ? Math.min(max,Math.max(16,Math.floor(limit*10+.00001)/10)) : max;
    const value = values[key];
    if (Number.isFinite(value)) {
      range.value = value ? +(value-offset).toFixed(2) : 0;
      range.setAttribute('aria-valuetext', offset && !value ? t('Převzít z přihrádky') : pretty.format(value)+' mm');
    }
  }
  byId('tray-height-limit').textContent = Number.isFinite(limit)
    ? english ? `Max. tray height is ${pretty.format(limit)} mm.` : `Max. výška vaničky: ${pretty.format(limit)} mm.` : '';
  renderButton.disabled = busy || !source || !dirty || (view === 'grid' ? !!gridIssue : !!issue);
  for (const button of exports) {
    const kind = button.dataset.export;
    button.hidden = (['tray','cell-assembly'].includes(kind) && !values.include_tray) ||
      (kind==='pins' && !hasPins(values) && !(hasRails(values) && values.connection==='butterfly'));
    if(kind==='pins'){
      const key=values.connection==='butterfly';
      button.querySelector('span').textContent=key?(english?'Butterfly connector':'Motýlková spojka'):t('Čepy vybrané buňky');
      button.querySelector('small').textContent=key?(english?'One 20 mm key. Print two per joint.':'Jedna 20mm spojka. Vytiskni dvě na spoj.'):t('Sada čtyř čepů pro spojení modulů nad sebou.');
    }
    button.disabled = busy || !source || ((kind === 'grid' || kind.startsWith('panel-grid') || kind === 'assembled') ? !!gridIssue : !!issue);
  }
  byId('flat-preview').disabled=!viewer || busy || !source || !!issue || (view==='grid' && !!gridIssue);
  syncResetButtons(layout,values);
  const target = issue ? layout.cells.find(isSelected) : gridIssue;
  const problem = issue || (target && validate(target.values));
  const warning = problem && (isGrid() ? target.label+' · ' : '') + problem[1];
  const jump = byId('jump');
  jump.hidden = !warning;
  jump.disabled = busy;
  jump.textContent = warning ? warning + (english?' → Go to setting':' → Přejít k nastavení') : '';
  jump.onclick = problem ? () => {
    if (!isSelected(target)) {
      setScope(false);
      selectCell(target.row,target.column);
    }
    const field = problem[0]==='tray_grid'?form.querySelector('.dividers select'):form.elements[problem[0]];
    if(problem[0]==='tray_grid' && byId('divider-options').hidden)
      form.querySelector('.dividers > button').click();
    if (form.classList.contains('simple') && field.closest('.advanced-only')) { setMode(true); syncResetButtons(); }
    field.closest('details').open = true;
    field.focus({preventScroll:true});
    field.scrollIntoView({block:'center',behavior:'instant'});
  } : null;
  const loading = !warning && (computing || !source || busy);
  byId('live').classList.toggle('loading',loading);
  byId('live').textContent = warning ? '' : (loading ? (!source ? 'Načítám…' : busy ? 'Připravuji soubory…' : 'Dopočítávám…') : dirty ? 'Rychlý náhled' : '');
  status.textContent = message || warning ||
    (!source ? t('Načítám model…') : dirty ? (held.size ? t('Po uvolnění dopočítám přesný model.') : t('Počítám přesný model…')) : t('Náhled odpovídá aktuálním rozměrům.'));
  status.classList.toggle('warning', !!warning);
  warnPrintFit(layout);
  refreshGrid(layout);
  syncViewButtons(values);
}

function displayKey(layout, values) {
  return view === 'grid' ? layout.cells.map(cell => [cell.x,cell.z,signature(cell.values)].join(':')).join('|') : signature(values);
}

function show(shouldFrame = false) {
  if(byId('flat-dialog').open)return;
  const values = readSettings();
  const layout = gridLayout(grid);
  if (validate(values) || (view === 'grid' && layout.cells.some(c=>validate(c.values)))) return;
  const drafts = new Map();
  function partsFor(v) {
    const key = signature(v);
    if (cache.has(key)) return cache.get(key);
    if (!drafts.has(key)) drafts.set(key, {
      module: view !== 'tray' && draft(v),
      tray: v.include_tray && view !== 'module' && draft(v,true)
    });
    return drafts.get(key);
  }
  const entries = view === 'grid'
    ? layout.cells.map(cell => ({ ...cell, active: all || isSelected(cell), selected: !all && isSelected(cell), parts: partsFor(cell.values) }))
    : [{ values, parts: partsFor(values) }];
  const { module_width, module_depth, module_height, panel_thickness,
          tray_side_clearance, tray_back_clearance, tray_height } = values;
  const dims = view === 'grid' ? [layout.width, layout.depth, layout.height] : view === 'tray'
    ? [module_width - 2 * (panel_thickness + tray_side_clearance),
       module_depth - panel_thickness - tray_back_clearance, tray_height]
    : [module_width, module_depth, module_height];
  byId('dimensions').textContent = `${dims.map(n => pretty.format(n)).join(' × ')} mm`;
  viewer?.show(entries, view, shouldFrame, byId('tray-position').valueAsNumber / 100);
  shown = { key: displayKey(layout, values) };
}

function download(filename, data, mime) {
  const url = URL.createObjectURL(new Blob([data], { type: mime }));
  const anchor = Object.assign(document.createElement('a'), { href: url, download: filename });
  document.body.append(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}

function requestParts(values, panel, template=source) {
  if (!worker) {
    worker = new Worker(new URL('./worker.js', import.meta.url), { type: 'module' });
    worker.onmessage = ({ data }) => {
      if (data.progress) busy && update(english ? `${progressPrefix}Rendering ${data.progress}…` : `${progressPrefix}Počítám ${partLabels[data.progress]}…`);
      else if (data.error) pending.reject(new Error(english ? 'Model generation failed. Check dimensions and try again.' : data.error));
      else pending.resolve(data.parts);
    };
    worker.onerror = () => {
      worker.terminate();
      worker = undefined;
      pending.reject(new Error(t('Výpočetní modul se nepodařilo načíst.')));
    };
  }
  return new Promise((resolve, reject) => {
    pending = { resolve, reject };
    worker.postMessage({ source:template, panel, values: buildSettings(values) });
  });
}

async function ensureParts(values) {
  const key = signature(values);
  if (cache.has(key)) return cache.get(key);
  if (key === signature(defaults)) {
    try {
      const [module, tray, pins] = await Promise.all(
        [filenames.module, filenames.tray, filenames.pins].map(fetchFile));
      const parts = { module, tray, pins };
      remember(values, parts);
      return parts;
    } catch { /* Regenerate if the prebuilt files are unavailable. */ }
  }
  const parts = await requestParts(values);
  remember(values, parts);
  return parts;
}

let timer, frame, revision = 0, background = Promise.resolve();
const held = new Set();
form.addEventListener('pointerdown', event => {
  if (!event.target.matches('input[type=range]') || event.button !== 0) return;
  computing = false;
  held.add(event.pointerId);
  update();
  ++revision;
  clearTimeout(timer);
});
function release(event) {
  if (held.delete(event.pointerId) && !held.size && !busy) refresh(false, 0);
}
for (const name of ['pointerup','pointercancel','lostpointercapture'])
  window.addEventListener(name, release, true);
window.addEventListener('blur', () => {
  if (!held.size) return;
  held.clear();
  if (!busy) refresh(false, 0);
});
function refresh(reframe = false, delay = 350) {
  computing = false;
  const ticket = ++revision;
  clearTimeout(timer);
  cancelAnimationFrame(frame);
  update();
  frame = requestAnimationFrame(() => show(reframe || !shown));
  if (held.size || renderButton.disabled) return;
  timer = setTimeout(() => {
    computing = true;
    update();
    background = background.then(async () => {
      if (ticket !== revision) return;
      const cells = view === 'grid' ? gridLayout(grid).cells : [{ values: readSettings() }];
      for (const cell of cells) {
        await ensureParts(cell.values);
        if (ticket !== revision) return;
      }
      computing = false;
      show();
      update();
    }).catch(error => {
      if (ticket === revision) {
        computing = false;
        update(error.message);
        renderButton.hidden = false;
      }
    });
  }, delay);
  renderButton.hidden = true;
}

async function run(action, fullGrid = false) {
  if (busy || !source || validate(readSettings())) return;
  if (fullGrid) {
    const invalid = gridLayout(grid).cells.find(cell => validate(cell.values));
    if (invalid) {
      update(`${invalid.label}: ${validate(invalid.values)[1]}`);
      return;
    }
  }
  computing = false;
  busy = true;
  ++revision;
  clearTimeout(timer);
  update(t('Připravuji výpočet…'));
  let error;
  try {
    await background;
    await action();
  } catch (caught) {
    error = caught.message || t('Přepočet se nezdařil.');
  } finally {
    busy = false;
    progressPrefix = '';
    if (!error) refresh(); else update(error);
    if (error) status.classList.add('warning');
  }
}

function pickCell(cell) {
  if(busy || view!=='grid' || !gridLayout(grid).cells.some(c=>c.row===cell.row && c.column===cell.column)) return;
  setScope(false);
  selectCell(cell.row,cell.column,false);
}

function openCell(cell) {
  if(busy || !isGrid()) return;
  setScope(false);
  focusedCell=true;
  view='assembly';
  selectCell(cell.row,cell.column);
}

byId('back-grid').addEventListener('click',()=>{
  focusedCell=false;
  view='grid';
  refresh(true);
  views.find(item=>item.dataset.view==='grid').focus();
});

function selectCell(row, column, reframe = true) {
  if (busy) return;
  selected = { row, column };
  loadCell();
  if (view === 'tray' && !readSettings().include_tray) view = 'assembly';

  refresh(reframe);
}

for(const button of document.querySelectorAll('[data-topology]'))
  button.addEventListener('click',()=>{
    if(busy || (all && gridLayout(grid).cells.length>1)) return;
    const next=changeTopology(grid,selected,button.dataset.topology);
    if(!next) return;
    grid=next;
    setScope(false);
    rowControl.value=grid.rows;
    colControl.value=grid.columns;
    view='grid';
    persistCell();
    selectCell(selected.row,selected.column);
  });

function resizeGrid() {
  resizeLayout(grid,Number(rowControl.value),Number(colControl.value),
    all ? cellSettings(grid,selected.row,selected.column) : null);
  view = isGrid() ? 'grid' : 'assembly';
  persistCell();
  selectCell(Math.min(selected.row, grid.rows - 1), Math.min(selected.column, grid.columns - 1));
}

async function exportPart(kind, stl, values, label, format) {
  if(format==='stl') return new Uint8Array(stl);
  const {export3MF}=await import('./export-3mf.js');
  return export3MF([{kind,stl,values,label}]);
}

async function exportGrid(format) {
  const { strToU8, zipSync } = await import('./vendor/fflate.js');
  const layout = gridLayout(grid);
  const files = {};
  const memo = [t('Mřížka voštinového organizéru'), t('Řada 1 je nahoře. Sloupec A je vlevo. Každý STL tiskni samostatně.').replace('STL',format.toUpperCase()), ''];
  let pins, butterfly, pinValues;
  for (const cell of layout.cells) {
    progressPrefix = `${cell.label}: `;
    const parts = await ensureParts(cell.values);
    files[`${cell.label}-${english?'module':'modul'}.${format}`] = await exportPart('module',parts.module,cell.values,cell.label,format);
    if (parts.tray) files[`${cell.label}-${english?'tray':'vanicka'}.${format}`] = await exportPart('tray',parts.tray,cell.values,cell.label,format);
    if(cell.values.connection==='butterfly' && parts.pins) butterfly=cell;
    if(hasPins(cell.values) && !pins){ pins=parts.pins; pinValues=cell.values; }
    const { module_width: w, module_depth: d, module_height: h } = cell.values;
    memo.push(`${cell.label}: ${w} × ${d} × ${h} mm, ${parts.tray ? t('s vaničkou') : t('otevřená buňka')}`);
  }
  if(butterfly){
    const count=connections(layout.cells).keys.length;
    const v=butterfly.values;
    files['butterfly.'+format]=await exportPart('pins',(await ensureParts(v)).pins,v,undefined,format);
    memo.push('',english?'Butterfly keys for internal joints: '+count:'Motýlkové spojky pro vnitřní spoje: '+count);
  }
  const pinCount=layout.cells.reduce((sum,cell)=>sum+joinedPinCount(cell,layout.cells),0);
  if (pinCount && pins) {
    files[`${english?'four-pins':'ctyri-cepy'}.${format}`] = await exportPart('pins',pins,pinValues,undefined,format);
    memo.push('', english ? `Print the four-pin set ${Math.ceil(pinCount/4)}×.` : `Sadu čtyř čepů vytiskni ${Math.ceil(pinCount/4)}×.`);
  }
  files[english?'layout.txt':'rozlozeni.txt'] = strToU8(memo.join('\n') + '\n');
  download(english?'Honeycomb-organizer-grid.zip':'Vostinovy-organizer-mrizka.zip', zipSync(files, { level: 1 }), 'application/zip');
}

function setScope(value) {
  all = value;
  try { localStorage.setItem('organizer-scope',all?'all':'one'); } catch {}
}
for (const id of ['all','one']) byId(id).addEventListener('click',()=>{
  setScope(id==='all');
  if (isGrid()) view='grid';
  refresh(true);
});
loadCell();
let colorFrame;
form.addEventListener('input', event => {
  const name=event.target.name || event.target.dataset.key;
  if(Object.hasOwn(colorDefaults,name) && view!=='grid' && isGrid()) setScope(false);
  persistCell(name);
  if(Object.hasOwn(colorDefaults,name)){
    if(!colorFrame) colorFrame=requestAnimationFrame(()=>{
      colorFrame=undefined;
      show();
      update();
    });
    return;
  }
  if (view === 'tray' && !readSettings().include_tray) view = 'assembly';
  refresh();
});
for(const [id,on] of [['pins-all',true],['pins-none',false]])
  byId(id).addEventListener('click',()=>{
    for(const key of pinSides) form.elements[key].checked=on;
    if(all) for(const key of pinSides) editProperty(grid,key,on,selected);
    else updateCell(grid,selected.row,selected.column,readSettings());
    persistCell();
    refresh();
  });
form.addEventListener('submit', event => {
  event.preventDefault();
  if (!renderButton.disabled) refresh();
});
rowControl.addEventListener('change', resizeGrid);
colControl.addEventListener('change', resizeGrid);
const printerDialog=byId('printer-dialog');
const printerForm=byId('printer-form');
byId('printer').onclick=()=>{
  ['x','y','z'].forEach((axis,index)=>printerForm.elements[axis].value=buildVolume[index]);
  printerDialog.showModal();
};
byId('cancel-printer').onclick=()=>printerDialog.close();
printerForm.addEventListener('submit',event=>{
  event.preventDefault();
  const values=['x','y','z'].map(axis=>printerForm.elements[axis].valueAsNumber);
  if(!validBuildVolume(values)) return;
  buildVolume=values;
  try { localStorage.setItem('organizer-printer-volume',JSON.stringify(buildVolume)); } catch {}
  printerDialog.close();
  warnPrintFit(gridLayout(grid));
});

function warnPrintFit(layout) {
  const cases=[], trays=[];
  let pins=false;
  for(const cell of layout.cells) {
    if(validate(cell.values)) continue;
    const sizes=printPartDimensions(cell.values);
    if(!fitsBuildVolume(sizes.case,buildVolume)) cases.push(cell.label);
    if(sizes.tray && !fitsBuildVolume(sizes.tray,buildVolume)) trays.push(cell.label);
    if(joinedPinCount(cell,layout.cells)>0 && !fitsBuildVolume(sizes.pins,buildVolume)) pins=true;
  }
  const parts=[
    cases.length && (english?'cases ':'moduly ')+cases.join(', '),
    trays.length && (english?'trays ':'vaničky ')+trays.join(', '),
    pins && (english?'pin set':'sada čepů'),
  ].filter(Boolean);
  const {conflicts,short,partial}=connections(layout.cells);
  const notices=[];
  if(conflicts.length) notices.push((english?'Unmatched sides or types, possible collision: ':'Nesedí strany nebo typ spoje, hrozí kolize: ')+conflicts.join(', '));
  if(short.length) notices.push((english?'Under 20 mm, no key: ':'Pod 20 mm, bez spojky: ')+short.join(', '));
  if(partial.length) notices.push((english?'Pin positions differ: ':'Nesedí všechny čepy: ')+partial.join(', '));
  fit.classList.toggle('warning',parts.length>0 || notices.length>0);
  fit.textContent=parts.length
    ? (english?'Exceeds your printer’s build volume: ':'Přesahuje tiskový prostor: ')+parts.join(' · ')
    : '';
  fit.textContent=[fit.textContent,...notices].filter(Boolean).join(' · ');
  byId('printer').classList.toggle('warning',parts.length>0);
}

const confirmReset = byId('reset-confirm');
byId('reset-all').onclick = () => confirmReset.showModal();
byId('cancel-reset').onclick = () => confirmReset.close();
byId('confirm-reset').onclick = () => {
  confirmReset.close();
  grid = newGrid();
  selected = {row:0,column:0};
  rowControl.value = grid.rows;
  colControl.value = grid.columns;
  view = 'grid';
  setScope(true);
  setMode(false);
  byId('tray-position').value = byId('tray-position').defaultValue;
  form.querySelectorAll(':scope > details').forEach((group,i)=>group.open=sections[i][1] || i===2);
  form.querySelector('.pin-sides').open=false;
  loadCell();
  persistCell();
  refresh(true);
  window.scrollTo(0,0);
};
function resetValues(values) {
  const keys=all
    ? (Object.keys(grid.spans??{}).length ? ['module_width','module_height'] : [])
    : (isGrid() ? ['module_width','module_height',...commonKeys] : []);
  return {...editableDefaults,...Object.fromEntries(keys.map(key=>[key,values[key]]))};
}

function differs(values, target) {
  return Object.keys(target).some(key=>target[key]!==values[key]);
}

function syncResetButtons(layout=gridLayout(grid), values=readSettings()) {
  const selectedValues=layout.cells.find(isSelected).values;
  const changed=differs(values,resetValues(selectedValues));
  byId('reset').disabled=busy || !(changed || (all && layout.cells.some(c=>differs(c.values,resetValues(c.values)))));
  const defaultsGrid=newGrid();
  const tray=byId('tray-position');
  const storedChanges=Object.values(grid.cells).some(cell=>Object.keys(cell).some(
    key=>Object.hasOwn(editableDefaults,key) && cell[key]!==editableDefaults[key]));
  byId('reset-all').disabled=busy || !(changed || storedChanges ||
    grid.rows!==defaultsGrid.rows || grid.columns!==defaultsGrid.columns ||
    grid.topologyEdited || Object.keys(grid.spans??{}).length || layout.cells.some(c=>differs(c.values,editableDefaults)) ||
    grid.widths.some(width=>width!=null && width!==defaults.module_width) ||
    grid.heights.some(height=>height!=null && height!==defaults.module_height) ||
    selected.row!==0 || selected.column!==0 || !all || view!=='grid' ||
    !form.classList.contains('simple') || tray.value!==tray.defaultValue);
}

byId('reset').addEventListener('click', () => {
  for(const {row,column,values} of gridLayout(grid).cells) {
    if(all || isSelected({row,column})) updateCell(grid,row,column,resetValues(values));
  }
  loadCell();
  persistCell();
  refresh(true);
});
byId('home-camera').addEventListener('click', () => viewer?.home());
let sliderFrame;
byId('tray-position').addEventListener('input', () => {
  if (!sliderFrame) sliderFrame = requestAnimationFrame(() => { sliderFrame = undefined; show(); syncResetButtons(); });
});
renderButton.addEventListener('click', () => refresh());
for (const button of views) button.addEventListener('click', () => {
  view = button.dataset.view;
  refresh(true);
});
const exportButton=byId('export');
const exportOptions=byId('export-options');
const exportDescription=byId('export-description');
let hoveredExport=null;
let describedExport=null;

function describeExport(button) {
  const menu=exportOptions.getBoundingClientRect();
  const canSlide=menu.left>=200 && matchMedia('(hover: hover)').matches;
  exportOptions.classList.toggle('has-side-description',canSlide);
  if(!button || !canSlide){
    describedExport=null;
    exportDescription.hidden=true;
    return;
  }
  exportDescription.textContent=button.querySelector('small').textContent;
  exportDescription.style.width=Math.min(272,menu.left-20)+'px';
  exportDescription.style.right=window.innerWidth-menu.left+10+'px';
  exportDescription.hidden=false;
  const item=button.getBoundingClientRect();
  exportDescription.style.top=Math.max(8,Math.min(
    item.top,window.innerHeight-exportDescription.offsetHeight-8))+'px';
  if(button!==describedExport && !matchMedia('(prefers-reduced-motion: reduce)').matches)
    exportDescription.animate([{opacity:0,translate:'10px 0'},{opacity:1,translate:'0 0'}],{
      duration:150,easing:'ease-out'
    });
  describedExport=button;
}

function refreshExportDescription(){
  const focused=document.activeElement;
  describeExport(hoveredExport || (exports.includes(focused)?focused:null));
}

function placeExport(){
  const rect=exportButton.getBoundingClientRect();
  const below=window.innerHeight-rect.bottom, above=rect.top;
  const aboveButton=below<340 && above>below;
  exportOptions.style.setProperty('--export-right',Math.max(8,window.innerWidth-rect.right)+'px');
  exportOptions.style.setProperty('--export-top',aboveButton?'auto':rect.bottom+6+'px');
  exportOptions.style.setProperty('--export-bottom',aboveButton?window.innerHeight-rect.top+6+'px':'auto');
  exportOptions.style.maxHeight=Math.max(80,(aboveButton?above:below)-14)+'px';
}
exportButton.addEventListener('click',placeExport);
exportOptions.addEventListener('toggle',()=>{
  if(exportOptions.matches(':popover-open')){
    placeExport();
    refreshExportDescription();
  } else {
    hoveredExport=null;
    describeExport(null);
  }
});
for(const event of ['scroll','resize'])
  window.addEventListener(event,()=>{
    if(!exportOptions.matches(':popover-open')) return;
    placeExport();
    refreshExportDescription();
  },true);
exportOptions.addEventListener('pointerleave',()=>{
  hoveredExport=null;
  refreshExportDescription();
});
exportOptions.addEventListener('focusin',()=>refreshExportDescription());
exportOptions.addEventListener('focusout',()=>queueMicrotask(()=>{
  if(exportOptions.matches(':popover-open')) refreshExportDescription();
}));

const formatButtons=[...exportOptions.querySelectorAll('[data-format],[data-inner]')];
function syncExportFormat() {
  const active=zipMode?'zip':exportFormat;
  for(const button of formatButtons){
    const {format,inner}=button.dataset;
    button.setAttribute('aria-pressed',inner?inner===exportFormat:format===active);
  }
  byId('zip-format').hidden=!zipMode;
  for(const group of exportOptions.querySelectorAll('[data-output]'))
    group.hidden=group.dataset.output!==(zipMode?'zip':'file');
  for(const badge of exportOptions.querySelectorAll('[data-output="file"] strong'))
    badge.textContent=exportFormat.toUpperCase();
}
exportOptions.addEventListener('pointerover',event=>{
  if(!event.target.closest('[data-export]')){
    hoveredExport=null;
    describeExport(null);
  }
});
for(const button of formatButtons) {
  button.onclick=()=>{
    const {format,inner}=button.dataset;
    zipMode=!!inner || format==='zip';
    if(inner || !zipMode) exportFormat=inner || format;
    try {
      localStorage.setItem('organizer-export-format',exportFormat);
      localStorage.setItem('organizer-export-zip',String(zipMode));
    } catch {}
    syncExportFormat();
    exportOptions.scrollTop=0;
    hoveredExport=null;
    describeExport(null);
  };
}
syncExportFormat();

byId('flat-preview').onclick=()=>{
  const full=view==='grid';
  run(()=>downloadModel(full?'panel-grid-single':'panels-single','preview'),full);
};

async function previewFlat(groups,plan,layout){
  const {previewParts}=await import('./flat-preview.js');
  const dialog=byId('flat-dialog');
  const host=byId('viewport');
  const loose=byId('flat-loose'),built=byId('flat-built');
  function display(assembled){
    loose.setAttribute('aria-pressed',String(!assembled));
    built.setAttribute('aria-pressed',String(assembled));
    viewer.show(previewParts(groups,plan,layout,assembled),'tray',true,0);
  }
  loose.onclick=()=>display(false);
  built.onclick=()=>display(true);
  byId('flat-close').onclick=()=>dialog.close();
  dialog.onclose=()=>{
    loose.onclick=built.onclick=null;
    dialog.onclose=null;
    byId('live').before(host);
    show(true);
  };
  dialog.append(host);
  dialog.showModal();
  try {display(false)} catch(error){dialog.close();throw error}
}

async function downloadModel(key, format) {
  const values=readSettings();
  const label=cellLabel(selected.row,selected.column);
  if(key.startsWith('panels')||key.startsWith('panel-grid')){
    const single=key.endsWith('-single');
    const {panelPlan,instructions,spreadPanels}=await import('./panels.js');
    const all=key.startsWith('panel-grid');
    const layout=all?gridLayout(grid):{width:values.module_width,height:values.module_height,
      depth:values.module_depth,cells:[{x:0,z:0,label,values}]};
    const plan=panelPlan(layout,values,english);
    const large=plan.oversize(buildVolume);
    if(format!=='preview' && large.length && !confirm((english?'Larger than your printer. Export anyway?':'Přesahuje tiskový prostor. Přesto exportovat?')+
      '\n'+large.map(([name,,dims])=>name+' · '+dims.map(v=>+v.toFixed(2)).join(' × ')+' mm').join('\n'))) return;
    const {zipSync,strToU8}=await import('./vendor/fflate.js');
    const template=source+'\n'+plan.config+'\n'+await fetchFile('panels.scad')+'\n';
    const files={'README.txt':strToU8(instructions(plan,english))};
    const groups=[];
    const meshes=new Map();
    for(const [name,call,dims,qty=1,v=plan.values] of plan.parts){
      update((english?'Rendering ':'Počítám ')+name+'…');
      const id=call||signature(v);
      if(!meshes.has(id)) meshes.set(id,await requestParts(v,call?'panels':'box',call?template+call:source));
      if(single){
        groups.push({name,qty,dims,mesh:meshes.get(id),kind:call?'module':'tray',values:v});
        continue;
      }
      files[name+(qty>1?'-x'+qty:'')+'.'+format]=await exportPart(call?'module':'tray',meshes.get(id),v,name,format);
    }
    if(format==='preview')return previewFlat(groups,plan,layout);
    if(single){
      const objects=spreadPanels(groups);
      const data=format==='3mf'?(await import('./export-3mf.js')).export3MF(objects)
        :(await import('./grid-stl.js')).combineSTL(objects);
      return download((all?'grid':label)+'-panels.'+format,data,format==='3mf'?'model/3mf':'model/stl');
    }
    return download((all?'grid':label)+'-panels.zip',zipSync(files,{level:1}),'application/zip');
  }
  if(key==='grid') return exportGrid(format);
  if(key==='scad')
    return download(filenames.scad,makeSource(source,buildSettings(values)),'text/plain');

  const mime=format==='3mf'?'model/3mf':'model/stl';
  if(key==='assembled' || key==='cell-assembly'){
    const entries=key==='assembled'?gridLayout(grid).cells:[{values,label,x:0,z:0}];
    for(const entry of entries){
      progressPrefix=entry.label+' · ';
      entry.parts=await ensureParts(entry.values);
    }
    const name=key==='assembled'?(english?'assembled-grid':'sestavena-mrizka'):label+'-'+(english?'assembly':'sestava');
    let data;
    if(format==='3mf'){
      const {export3MF}=await import('./export-3mf.js');
      data=export3MF(assembledParts(entries));
    } else data=gridSTL(entries);
    return download(name+'.'+format,data,mime);
  }
  const parts=await ensureParts(values);
  const name=key==='pins' && values.connection==='butterfly'?'butterfly':english?key:filenames[key].replace(/\.stl$/,'');
  download(name+'.'+format,await exportPart(key,parts[key],values,label,format),mime);
}

for (const button of exports) {
  const description=button.querySelector('small');
  description.id='export-description-'+button.dataset.export;
  button.setAttribute('aria-describedby',description.id);
  button.addEventListener('pointerenter',()=>{
    hoveredExport=button;
    describeExport(button);
  });
  button.addEventListener('click', () => {
    exportOptions.hidePopover();
    exportButton.focus();
    const key=button.dataset.export;
    const format=exportFormat;
    run(()=>downloadModel(key,format),key==='grid' || key.startsWith('panel-grid') || key==='assembled');
  });
}

async function fetchFile(name) {
  const response = await fetch(new URL(`./${name}`, import.meta.url));
  if (!response.ok) throw new Error(english ? `Could not load ${name}.` : `Nepodařilo se načíst ${name}.`);
  return name.endsWith('.scad') ? response.text() : response.arrayBuffer();
}

const toolbarTooltip=byId('toolbar-tooltip');
function hideToolbarTooltip() { toolbarTooltip.hidden=true; }
function showToolbarTooltip(button) {
  toolbarTooltip.textContent=button.querySelector('.control-label').textContent;
  toolbarTooltip.hidden=false;
  const rect=button.getBoundingClientRect();
  const width=toolbarTooltip.offsetWidth, height=toolbarTooltip.offsetHeight;
  const left=Math.max(8,Math.min(window.innerWidth-width-8,rect.left+(rect.width-width)/2));
  const top=rect.bottom+8+height<=window.innerHeight?rect.bottom+8:Math.max(8,rect.top-height-8);
  toolbarTooltip.style.left=left+'px';
  toolbarTooltip.style.top=top+'px';
}
for(const button of document.querySelectorAll('button[data-icon]')){
  const label=document.createElement('span');
  label.className='control-label visually-hidden';
  label.textContent=button.textContent.trim();
  button.removeAttribute('aria-label');
  button.replaceChildren(label);
  button.insertAdjacentHTML('afterbegin',icon(button.dataset.icon));
  button.addEventListener('pointerenter',event=>{
    if(event.pointerType!=='touch') showToolbarTooltip(button);
  });
  button.addEventListener('pointerleave',hideToolbarTooltip);
  button.addEventListener('focus',()=>showToolbarTooltip(button));
  button.addEventListener('blur',hideToolbarTooltip);
  button.addEventListener('click',hideToolbarTooltip);
}
window.addEventListener('scroll',hideToolbarTooltip,true);
window.addEventListener('resize',hideToolbarTooltip);
window.addEventListener('keydown',event=>{if(event.key==='Escape') hideToolbarTooltip();});

bindLanguage(()=>{
  pretty=numberFormat();
  setMode(!form.classList.contains('simple'));
  update();
  show();
});
setMode(!form.classList.contains('simple'));
refresh(true);
try {
  source = await fetchFile(filenames.scad);
  refresh(true, 0);
} catch (error) {
  update(error.message);
  status.classList.add('warning');
}
