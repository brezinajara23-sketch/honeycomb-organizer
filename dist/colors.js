export const colorDefaults = { case_color:'#78beb9', tray_color:'#ffae70' };

export function partColor(values, kind) {
  if(kind==='pins') return '#b0b8bf';
  const key=kind==='tray'?'tray_color':'case_color';
  return /^#[0-9a-f]{6}$/i.test(values[key]) ? values[key].toLowerCase() : colorDefaults[key];
}

export function colorChannels(hex) {
  return [1,3,5].map(start=>parseInt(hex.slice(start,start+2),16));
}
