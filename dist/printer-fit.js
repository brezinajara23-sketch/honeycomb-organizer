import {hasPins} from './parameters.js';
export const defaultBuildVolume = [180, 180, 180];

export function validBuildVolume(dimensions) {
  return Array.isArray(dimensions) && dimensions.length === 3 &&
    dimensions.every(value => Number.isFinite(value) && value >= 1);
}

// Parts can turn by 90 degrees on the plate and keep their print orientation.
export function fitsBuildVolume([x,y,z], [limitX,limitY,limitZ]) {
  const within = (value, limit) => value <= limit + 1e-6;
  return within(z,limitZ) && (
    (within(x,limitX) && within(y,limitY)) ||
    (within(y,limitX) && within(x,limitY))
  );
}

export function printPartDimensions(v) {
  const parts = {
    // The case is exported on its back.
    case: [v.module_width+(v.connection==='slide' && v.pin_right?1.2:0),
      v.module_height+(v.connection==='slide' && v.pin_top?1.2:0), v.module_depth],

  };
  if(hasPins(v)) parts.pins = [11 + v.pin_diameter, 11 + v.pin_diameter, v.pin_length];
  if(v.include_tray) parts.tray = [
    v.module_width - 2 * (v.panel_thickness + v.tray_side_clearance),
    v.module_depth - v.panel_thickness - v.tray_back_clearance,
    v.tray_height,
  ];
  return parts;
}
