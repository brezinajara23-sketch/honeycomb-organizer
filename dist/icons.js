const paths = {
  'arrow-left': '<path d="M20 12H5m6-6-6 6 6 6"/>',
  undo: '<path d="M9 5 4 10l5 5m-5-5h10a5 5 0 0 1 0 10h-3"/>',
  reset: '<path d="M20 8a9 9 0 1 0 1 6M20 3v5h-5"/>',
  frame: '<path d="M9 4H4v5m11-5h5v5M4 15v5h5m11-5v5h-5"/><circle cx="12" cy="12" r="3"/>',
  download: '<path d="M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5"/>',
  'split-x': '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M12 5v14"/>',
  'split-y': '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 12h18"/>',
  'arrow-right': '<path d="M4 12h15m-6-6 6 6-6 6"/>',
  'arrow-down': '<path d="M12 4v15m-6-6 6 6 6-6"/>',
  printer: '<path d="M6 9V3h12v6M6 17H3V9h18v8h-3M6 14h12v7H6zM17 11h1"/>',
  sliders: '<path d="M4 6h7m4 0h5M4 12h3m4 0h9M4 18h11m4 0h1"/><circle cx="13" cy="6" r="2"/><circle cx="9" cy="12" r="2"/><circle cx="17" cy="18" r="2"/>',
  cell: '<rect x="4" y="4" width="16" height="16" rx="3"/><rect x="9" y="9" width="6" height="6" rx="1"/>',
  grid: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 12h18M12 3v18"/>',
  width: '<path d="M4 12h16M8 8l-4 4 4 4m8-8 4 4-4 4"/>',
  height: '<path d="M12 4v16M8 8l4-4 4 4m-8 8 4 4 4-4"/>',
  depth: '<path d="M5 19 19 5M5 13v6h6M13 5h6v6"/>',
  ruler: '<path d="M3 8h18v8H3zM7 8v4m5-4v3m5-3v4"/>',
  holes: '<path d="m12 3 8 4.5v9L12 21l-8-4.5v-9Z"/><circle cx="12" cy="12" r="2"/>',
  edge: '<rect x="4" y="4" width="16" height="16" rx="2"/><path d="M8 8h8v8H8z"/>',
  tray: '<path d="M3 11h18l-2 8H5zM7 11V5h10v6m-7 4h4"/>',
  pins: '<path d="M12 3v10m-3-7 3-3 3 3M5 13h14v8H5z"/>',
  layer: '<path d="m3 9 9-5 9 5-9 5zM3 13l9 5 9-5m-18 4 9 5 9-5"/>',
  gap: '<path d="M4 4v16M20 4v16M8 12h8m-6-2-2 2 2 2m4-4 2 2-2 2"/>',
  handle: '<path d="M3 6h5v2a4 4 0 0 0 8 0V6h5v12H3Z"/>',
  side: '<path d="m4 8 8-4 8 4v9l-8 4-8-4zM4 8l8 4 8-4m-8 4v9"/>',
  check: '<path d="m5 12 4 4L19 6"/>',
};
export function icon(name, className = '') {
  return `<svg class="icon ${className}" viewBox="0 0 24 24" fill="none" stroke="currentColor"
               stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[name] ?? paths.ruler}</svg>`;
}
export function fieldIcon(key) {
  if (key === 'tray_bottom' || key === 'panel_thickness') return 'layer';
  if (key.includes('clearance')) return 'gap';
  if (key === 'grip_radius') return 'handle';
  if (key.startsWith('pin_') || key.startsWith('socket_')) return 'pins';
  if (key.includes('height')) return 'height';
  if (key.includes('width')) return 'width';
  if (key.includes('depth')) return 'depth';
  if (key.includes('border')) return 'edge';
  if (key.startsWith('hex_')) return 'holes';
  return 'ruler';
}
