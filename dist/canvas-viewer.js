import {trayBaseHeight} from './parameters.js';
import {colorChannels, partColor} from './colors.js';
import { bindCellPointer } from './cell-pointer.js';
const light = [0.35, -0.5, 0.79];

function decode(buffer, convert, color, cell) {
  const view = buffer instanceof Float32Array ? null : new DataView(buffer);
  const count = view ? view.getUint32(80, true) : buffer.length / 9;
  const triangles = [];
  for (let face = 0; face < count; face++) {
    const start = 96 + face * 50;
    const points = !view ? [0,3,6].map(i => convert(...buffer.subarray(face*9+i, face*9+i+3))) : [0, 12, 24].map(offset =>
      convert(...[0, 4, 8].map(axis => view.getFloat32(start + offset + axis, true))));
    const [a, b, c] = points;
    const u = b.map((val, i) => val - a[i]);
    const v = c.map((val, i) => val - a[i]);
    const cross = [u[1]*v[2] - u[2]*v[1], u[2]*v[0] - u[0]*v[2], u[0]*v[1] - u[1]*v[0]];
    const length = Math.hypot(...cross);
    if (!length) continue;
    const normal = cross.map(n => n / length);
    const shade = .64 + .36 * Math.max(0, dot(normal, light));
    const [red, green, blue] = color.map(n => Math.round(n * shade));
    triangles.push({ points, normal, cell, color: (255 << 24) | (blue << 16) | (green << 8) | red });
  }
  return triangles;
}

const dot = (a, b) => a[0]*b[0] + a[1]*b[1] + a[2]*b[2];

export function makeCanvasViewer(host, selectCell, openCell) {
  const canvas = document.createElement('canvas');
  host.append(canvas);
  const context = canvas.getContext('2d');
  if (!context) { canvas.remove(); throw new Error('Canvas není dostupný.'); }
  let triangles = [];
  let center = [0, 0, 0], diameter = 1, yaw = .63, pitch = .52, zoom = 1;
  let queued = false;
  let hitIds=null, selectable=[], hovered=null;
  bindCellPointer(canvas,event=>{
    if(!selectable.length || !hitIds) return null;
    const rect=canvas.getBoundingClientRect();
    const x=Math.floor((event.clientX-rect.left)*canvas.width/rect.width);
    const y=Math.floor((event.clientY-rect.top)*canvas.height/rect.height);
    if(x<0 || y<0 || x>=canvas.width || y>=canvas.height) return null;
    return selectable[hitIds[y*canvas.width+x]-1]??null;
  },cell=>{
    if(hovered===cell) return;
    hovered=cell;
    canvas.style.cursor=cell?'pointer':'';
    schedule();
  },selectCell,openCell);

  function draw() {
    queued = false;
    const cssWidth = host.clientWidth;
    const cssHeight = host.clientHeight;
    if (!cssWidth || !cssHeight) return;
    const ratio = Math.min(window.devicePixelRatio || 1, 1.5, 960 / Math.max(cssWidth, cssHeight));
    const width = Math.max(1, Math.round(cssWidth * ratio));
    const height = Math.max(1, Math.round(cssHeight * ratio));
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }
    canvas.style.width = `${cssWidth}px`;
    canvas.style.height = `${cssHeight}px`;
    const image = context.createImageData(width, height);
    const pixels = new Uint32Array(image.data.buffer);
    const depths = new Float32Array(width * height).fill(-Infinity);
    const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
    const forward = [sy * cp, -cy * cp, sp], right = [cy, sy, 0], up = [-sy * sp, cy * sp, cp];
    const scale = Math.min(width, height) * 1.07 * zoom / diameter;
    hitIds=selectable.length?new Uint8Array(width*height):null;
    for (const { points, normal, color, cell } of triangles) {
      const entry=selectable[cell-1];
      const amount=entry && (entry===hovered ? .29 : entry.selected ? .16 : 0);
      const lighten=channel=>Math.round(channel+(255-channel)*amount);
      const pixel=amount ? (255<<24)|(lighten((color>>>16)&255)<<16)|
        (lighten((color>>>8)&255)<<8)|lighten(color&255) : color;
      if (dot(normal, forward) <= .0001) continue;
      const uv = points.map(point => {
        const d = point.map((val, i) => val - center[i]);
        return [width / 2 + scale * dot(d, right), height / 2 - scale * dot(d, up), dot(d, forward)];
      });
      const [[ax, ay, az], [bx, by, bz], [cx, cy, cz]] = uv;
      const area = (by-cy)*(ax-cx) + (cx-bx)*(ay-cy);
      if (Math.abs(area) < 1e-8) continue;
      const left = Math.max(0, Math.floor(Math.min(ax,bx,cx)));
      const rightEdge = Math.min(width-1, Math.ceil(Math.max(ax,bx,cx)));
      const top = Math.max(0, Math.floor(Math.min(ay,by,cy)));
      const bottom = Math.min(height-1, Math.ceil(Math.max(ay,by,cy)));
      const xStepA = (by-cy)/area, xStepB = (cy-ay)/area;
      for (let y = top; y <= bottom; y++) {
        const dy = y+.5-cy, dx = left+.5-cx;
        let a = ((by-cy)*dx + (cx-bx)*dy)/area;
        let b = ((cy-ay)*dx + (ax-cx)*dy)/area;
        for (let x = left; x <= rightEdge; x++, a += xStepA, b += xStepB) {
          const c = 1-a-b;
          if (a < -1e-7 || b < -1e-7 || c < -1e-7) continue;
          const depth = a*az+b*bz+c*cz;
          const index = y*width+x;
          if (depth <= depths[index]) continue;
          depths[index] = depth;
          pixels[index] = pixel;
          if(hitIds) hitIds[index]=cell;
        }
      }
    }
    context.putImageData(image, 0, 0);
  }

  function schedule() {
    if (!queued) { queued = true; requestAnimationFrame(draw); }
  }
  new ResizeObserver(schedule).observe(host);

  function home() {
    yaw = .63; pitch = .52; zoom = 1; schedule();
  }

  function show(entries, view, shouldFrame, extension) {
    const groups = [];
    hitIds=null;
    hovered=null;
    canvas.style.cursor='';
    selectable=view==='grid'?entries:[];
    for (const [index,{parts,values:v,x=0,z=0,active=true}] of entries.entries()) {
      const cell=view==='grid'?index+1:0;
      if (view !== 'tray')
        groups.push(decode(parts.module, (a, b, c) => [a+x, v.module_depth-c, b+z], colorChannels(partColor(v,'module')),cell));
      if (view !== 'module' && parts.tray) {
        const t = v.panel_thickness;
        const convert = view !== 'tray'
          ? (a, b, c) => [a+x+t+v.tray_side_clearance, b-(active ? v.module_depth*extension : 0), c+z+trayBaseHeight(v)]
          : (a, b, c) => [a, b, c];
        groups.push(decode(parts.tray, convert, colorChannels(partColor(v,'tray')),cell));
      }
    }
    triangles = groups.flat();
    const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
    for (const { points } of triangles) {
      for (const point of points)
        for (let i = 0; i < 3; i++) {
          min[i] = Math.min(min[i], point[i]);
          max[i] = Math.max(max[i], point[i]);
        }
    }
    center = min.map((v, i) => (v + max[i]) / 2);
    diameter = Math.hypot(...max.map((v, i) => v - min[i]));
    if (shouldFrame) home(); else schedule();
  }

  const pointers = new Map();
  const gap = () => {
    const [a, b] = [...pointers.values()];
    return Math.hypot(a[0]-b[0], a[1]-b[1]);
  };
  const clampPitch = value => Math.max(-1.45, Math.min(1.45, value));
  const magnify = factor => { zoom = Math.max(.45, Math.min(3.2, zoom * factor)); };
  canvas.addEventListener('pointerdown', e => {
    canvas.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId, [e.clientX, e.clientY]);
  });
  canvas.addEventListener('pointermove', e => {
    const last = pointers.get(e.pointerId);
    if (!last) return;
    const oldGap = pointers.size === 2 ? gap() : 0;
    pointers.set(e.pointerId, [e.clientX, e.clientY]);
    if (oldGap) magnify(gap() / oldGap);
    else if (pointers.size === 1) {
      yaw -= (e.clientX - last[0]) * .009;
      pitch = clampPitch(pitch + (e.clientY - last[1]) * .009);
    }
    schedule();
  });
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture'])
    canvas.addEventListener(type, e => pointers.delete(e.pointerId));
  canvas.addEventListener('wheel', e => { e.preventDefault(); magnify(Math.exp(-e.deltaY * .001)); schedule(); }, { passive: false });
  host.addEventListener('keydown', e => {
    if (e.key === 'ArrowLeft') yaw -= .12;
    else if (e.key === 'ArrowRight') yaw += .12;
    else if (e.key === 'ArrowUp') pitch = clampPitch(pitch + .12);
    else if (e.key === 'ArrowDown') pitch = clampPitch(pitch - .12);
    else if (e.key === '+' || e.key === '=') magnify(1.12);
    else if (e.key === '-') magnify(1 / 1.12);
    else return;
    e.preventDefault();
    schedule();
  });
  return { show, home };
}
