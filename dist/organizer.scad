// Rozměry v mm. "sestava" je náhled, ostatní volby jsou orientované k tisku.

/* [Výstup] */
part = "sestava"; // [sestava: Náhled sestavy, modul: Modul k tisku, box: Vanička k tisku, cepy: Čtyři stohovací čepy]

/* [Vnější rozměry modulu] */
module_width = 140;
module_depth = 155;
module_height = 90;

/* [Perforace] */
hole_shape = "hex"; // [hex: Šestiúhelníky, circle: Kruhy, diamond: Kosočtverce, square: Čtverce, triangle: Trojúhelníky, octagon: Osmiúhelníky, horizontal: Vodorovné štěrbiny, vertical: Svislé štěrbiny]
panel_thickness = 2.4;
hex_across_flats = 16;
hex_web = 2.4;
panel_border = 4;

/* [Stěny přihrádky] */
module_top_solid = false;
module_bottom_solid = false;
module_left_solid = false;
module_right_solid = false;
open_back = false;
module_back_solid = false;

/* [Výsuvná vanička] */
include_tray = true;
connection = "pins";
pin_top = true;
pin_bottom = true;
pin_right = false;
pin_left = false;
include_guides = true;
tray_hole_shape = "same"; // [same: Podle přihrádky, hex: Šestiúhelníky, circle: Kruhy, diamond: Kosočtverce, square: Čtverce, triangle: Trojúhelníky, octagon: Osmiúhelníky, horizontal: Vodorovné štěrbiny, vertical: Svislé štěrbiny]
tray_hole_size = 0; // 0 = podle přihrádky
tray_hole_web = 0; // 0 = podle přihrádky
tray_front_solid = false;
tray_back_solid = false;
tray_left_solid = false;
tray_right_solid = false;
tray_floor_solid = false;
tray_grid = [];
tray_height = 48;
tray_wall = 2.0;
tray_bottom = 2.4;
tray_bottom_side_border = 5;
tray_side_clearance = 0.55;
tray_back_clearance = 4;

/* [Stohovací čepy] */
pin_diameter = 4.8;
pin_hole_diameter = 5.3;
pin_length = 8.4;

/* [Hidden] */
eps = 0.02;
width = module_width;
depth = module_depth;
height = module_height;
wall = panel_thickness;

corner_width = 15;
socket_depth = 4.6;
include_pins = connection=="pins" && (pin_top || pin_bottom || pin_right || pin_left);
tracks = connection=="slide" || connection=="butterfly";
side_sockets = include_pins && (pin_left || pin_right);
// Offset the boss to leave room for the vertical socket without moving the side pin axis.
side_block_height = pin_hole_diameter + 2 * wall;
side_socket_inset = socket_depth + side_block_height / 2;
side_block_clearance = socket_depth + side_block_height;
corner_height = wall + socket_depth;
bottom_clearance = side_sockets ? side_block_clearance : (include_pins && pin_bottom ? corner_height : wall);
top_clearance = side_sockets ? side_block_clearance : (include_pins && pin_top ? corner_height : wall);
rail_height = bottom_clearance + (include_guides ? ((include_pins && pin_bottom) || side_sockets ? 0.3 : 1.2) : 0);
tray_top_clearance = 0.6;
max_tray_height = height - top_clearance - rail_height - tray_top_clearance;
rail_width = 9;
grip_radius = 14;
tray_width = width - 2 * (wall + tray_side_clearance);
tray_depth = depth - wall - tray_back_clearance;
tray_pattern = tray_hole_shape == "same" ? hole_shape : tray_hole_shape;
tray_pattern_size = tray_hole_size == 0 ? hex_across_flats : tray_hole_size;
tray_pattern_web = tray_hole_web == 0 ? hex_web : tray_hole_web;

assert(panel_thickness > 0 && hex_across_flats > 0 && hex_web > 0);
assert(!include_tray || (tray_wall > 0 && tray_bottom > 0 && tray_bottom < tray_height));
assert(!include_tray || (tray_side_clearance > 0 && (!include_guides || tray_side_clearance < rail_width)));
assert(!include_pins || (pin_diameter > 0 && pin_diameter < pin_hole_diameter
       && pin_length > socket_depth && pin_length < 2 * socket_depth));
assert(!side_sockets || height > 2 * side_block_clearance);
assert((!include_pins || width > 2 * corner_width) && depth > 4 * panel_border);
assert(!include_tray || tray_height <= max_tray_height + 0.00001,
       str("Vanička by zasahovala do rohů pro čepy. Maximální výška je ", max_tray_height, " mm."));
function valid_pattern(p) = p == "hex" || p == "circle" || p == "diamond" || p == "square"
    || p == "triangle" || p == "octagon" || p == "horizontal" || p == "vertical";
assert(valid_pattern(hole_shape) && valid_pattern(tray_pattern));

module honeycomb_holes(w, h, border_x, border_y,
                       pattern = hole_shape, size = hex_across_flats, web = hex_web) {
    staggered = pattern == "hex" || pattern == "circle";
    triangle = pattern == "triangle";
    // Alternate equilateral triangles with a perpendicular gap of one web.
    step_y = triangle ? size * sqrt(3) / 2 + web :
             pattern == "horizontal" ? size / 3 + web : size + web;
    step_x = triangle ? size / 2 + 2 * web / sqrt(3) :
             pattern == "vertical" ? size / 3 + web :
             staggered ? sqrt(3) / 2 * step_y : size + web;
    columns = ceil(w / (2 * step_x));
    rows = ceil(h / (2 * step_y));

    difference() {
        intersection() {
            translate([border_x, border_y])
                square([w - 2 * border_x, h - 2 * border_y]);
            union()
                for (column = [-columns : columns], row = [-rows : rows]) {
                    x = w / 2 + column * step_x;
                    y = h / 2 + (row + (staggered ? (abs(column) % 2) / 2 : 0)) * step_y;
                    translate([x, y])
                        rotate(triangle && abs(column) % 2 == 1 ? 180 : 0)
                            opening(pattern, size);
                }
        }
        union() { children(); }
    }
}

module opening(pattern, size) {
    if (pattern == "hex") circle(r = size / sqrt(3), $fn = 6);
    else if (pattern == "circle") circle(d = size, $fn = 32);
    else if (pattern == "diamond") circle(d = size, $fn = 4);
    else if (pattern == "triangle") {
        half_height = size * sqrt(3) / 4;
        polygon([[-size/2, -half_height], [size/2, -half_height], [0, half_height]]);
    } else if (pattern == "octagon")
        rotate(22.5) circle(d = size / cos(22.5), $fn = 8);
    else if (pattern == "horizontal" || pattern == "vertical")
        rotate(pattern == "vertical" ? 90 : 0)
            hull()
                for (offset = [-size/3, size/3])
                    translate([offset, 0]) circle(d = size/3, $fn = 24);
    else square(size, center = true);
}

module honeycomb_panel(w, h, border_x, border_y, solid = false) {
    linear_extrude(wall)
        difference() {
            square([w, h]);
            if (!solid) honeycomb_holes(w, h, border_x, border_y);
        }
}

// Map a flat panel's axes to height, depth and thickness.
module side_at(x, solid) {
    if (hole_shape == "vertical" || hole_shape == "horizontal" || hole_shape == "triangle")
        translate([x, 0, 0])
            multmatrix([[0, 0, 1, 0], [1, 0, 0, 0], [0, 1, 0, 0], [0, 0, 0, 1]])
                honeycomb_panel(depth, height, panel_border, panel_border, solid);
    else translate([x, 0, 0])
        multmatrix([[0, 0, 1, 0],
                    [0, 1, 0, 0],
                    [1, 0, 0, 0],
                    [0, 0, 0, 1]])
            honeycomb_panel(height, depth, panel_border, panel_border, solid);
}

module back() {
    translate([0, depth, 0])
        rotate([90, 0, 0])
            honeycomb_panel(width, height, panel_border, panel_border, module_back_solid);
}

// Local X is depth across the track, Y points out, Z follows the joint.
// Offset side tracks so perpendicular grooves never cut through each other.
module tongue() {
    polygon([[-1.45,-eps],[1.45,-eps],[2.5,1.2],[-2.5,1.2]]);
}
module track(len,male,cut) {
    if(!cut) {
        translate([-4,-wall,0]) cube([8,wall,len]);
        if(male) linear_extrude(len) tongue();
    } else if(!male) translate([0,0,-eps]) linear_extrude(len+2*eps)
        polygon([[-1.8,eps],[-3.1,-1.45],[3.1,-1.45],[1.8,eps]]);
}
module tracks_at_faces(cut=false) {
    if(tracks) {
        for(y=[7,depth-7]) {
            if(pin_top) translate([0,y,height]) rotate([90,0,90]) track(width,connection=="slide",cut);
            if(pin_bottom) translate([0,y,0]) mirror([0,0,1]) rotate([90,0,90]) track(width,false,cut);
        }
        for(y=[17,depth-17]) {
            if(pin_left) translate([0,y,0]) rotate([0,0,90]) track(height,false,cut);
            if(pin_right) translate([width,y,0]) rotate([0,0,-90]) track(height,connection=="slide",cut);
        }
    }
}
module cabinet() {
    difference() {
        union() {
            honeycomb_panel(width, depth, panel_border, panel_border, module_bottom_solid);
            translate([0, 0, height - wall])
                honeycomb_panel(width, depth, panel_border, panel_border, module_top_solid);
            side_at(0, module_left_solid);
            side_at(width - wall, module_right_solid);
            if (!open_back) back();
            tracks_at_faces();

            if (include_pins) for (x = [0, width - corner_width], y = [0, depth - corner_width]) {
                if (pin_bottom) translate([x, y, 0])
                    cube([corner_width, corner_width, corner_height]);
                if (pin_top) translate([x, y, height - corner_height])
                    cube([corner_width, corner_width, corner_height]);
            }

            if(side_sockets) for (x = concat(pin_left ? [0] : [], pin_right ? [width - corner_height] : []),
                 y = [0, depth - corner_width], z = [socket_depth, height - side_block_clearance])
                translate([x, y, z])
                    cube([corner_height, corner_width, side_block_height]);

            if (include_guides) for (x = [wall - eps, width - wall - rail_width])
                translate([x, 0, wall - eps])
                    cube([rail_width + eps, depth - wall + eps,
                          rail_height - wall + eps]);
        }

        tracks_at_faces(true);
        if (include_pins) for (x = [corner_width / 2, width - corner_width / 2],
             y = [corner_width / 2, depth - corner_width / 2]) {
            if (pin_bottom) translate([x, y, -eps])
                cylinder(h = socket_depth + eps, d = pin_hole_diameter, $fn = 32);
            if (pin_top) translate([x, y, height - socket_depth])
                cylinder(h = socket_depth + eps, d = pin_hole_diameter, $fn = 32);
        }
        if(side_sockets) for (y = [corner_width / 2, depth - corner_width / 2],
             z = [side_socket_inset, height - side_socket_inset]) {
            if (pin_left) translate([-eps, y, z]) rotate([0, 90, 0])
                cylinder(h = socket_depth + eps, d = pin_hole_diameter, $fn = 32);
            if (pin_right) translate([width + eps, y, z]) rotate([0, -90, 0])
                cylinder(h = socket_depth + eps, d = pin_hole_diameter, $fn = 32);
        }

    }
}

module tray_end_holes(at_y, with_grip = false) {
    translate([0, at_y + tray_wall + eps, 0])
        rotate([90, 0, 0])
            linear_extrude(tray_wall + 2 * eps)
                honeycomb_holes(tray_width, tray_height, panel_border, panel_border,
                                tray_pattern, tray_pattern_size, tray_pattern_web)
                    if (with_grip)
                        translate([tray_width / 2, tray_height])
                            circle(r = grip_radius + panel_border, $fn = 64);
}

module tray_side_holes(at_x) {
    translate([at_x - eps, 0, 0])
        multmatrix([[0, 0, 1, 0],
                    [1, 0, 0, 0],
                    [0, 1, 0, 0],
                    [0, 0, 0, 1]])
            linear_extrude(tray_wall + 2 * eps)
                honeycomb_holes(tray_depth, tray_height, panel_border, panel_border,
                                tray_pattern, tray_pattern_size, tray_pattern_web);
}

module tray_divider(seg) {
    vertical=seg[0]; start=seg[1]; line=seg[2]; len=seg[3];
    thick=seg[4]; high=seg[5]; pattern=seg[6];
    translate(vertical?[line,start,tray_bottom-eps]:[start,line+thick,tray_bottom-eps])
        rotate([90,0,vertical?90:0]) linear_extrude(thick)
            difference() {
                if(len(seg)>7 && len(seg[7])>0)
                    polygon(concat([[0,0],[len,0]], [for(i=[len(seg[7])-1:-1:0])
                        [seg[7][i][0],seg[7][i][1]+eps]]));
                else square([len,high+eps]);
                if(pattern!="solid" && min(len,high)>2*panel_border)
                    honeycomb_holes(len,high,panel_border,panel_border,pattern,tray_pattern_size,tray_pattern_web);
            }
}

module tray() {
    for(seg=tray_grid) tray_divider(seg);
    difference() {
        cube([tray_width, tray_depth, tray_height]);
        translate([tray_wall, tray_wall, tray_bottom])
            cube([tray_width - 2 * tray_wall, tray_depth - 2 * tray_wall,
                  tray_height - tray_bottom + eps]);
        // Support each divider along its entire first layer.
        if (!tray_floor_solid)
            translate([0, 0, -eps])
                linear_extrude(tray_bottom + 2 * eps)
                    honeycomb_holes(tray_width, tray_depth, tray_bottom_side_border, panel_border,
                                tray_pattern, tray_pattern_size, tray_pattern_web)
                        for(seg=tray_grid)
                            translate(seg[0]?[seg[2]-0.3,seg[1]]:[seg[1],seg[2]-0.3])
                                square(seg[0]?[seg[4]+0.6,seg[3]]:[seg[3],seg[4]+0.6]);
        if (!tray_front_solid) tray_end_holes(0, with_grip = true);
        if (!tray_back_solid) tray_end_holes(tray_depth - tray_wall);
        if (!tray_left_solid) tray_side_holes(0);
        if (!tray_right_solid) tray_side_holes(tray_width - tray_wall);
        translate([tray_width / 2, tray_wall + eps, tray_height])
            rotate([90, 0, 0])
                cylinder(h = tray_wall + 2 * eps, r = grip_radius, $fn = 64);
    }
}

module stacking_pin() {
    diameter = pin_diameter;
    chamfer = 0.5;
    rotate_extrude($fn = 32)
        polygon([[0, 0], [diameter / 2 - chamfer, 0],
                 [diameter / 2, chamfer], [diameter / 2, pin_length - chamfer],
                 [diameter / 2 - chamfer, pin_length], [0, pin_length]]);
}

if (part == "modul")
    translate([0, 0, depth])
        rotate([-90, 0, 0])
            cabinet();
else if (part == "box") {
    if (include_tray) tray();
}
else if (part == "cepy") {
    if(connection=="butterfly") linear_extrude(20) union() { tongue(); mirror([0,1]) tongue(); }
    if (include_pins) for (x = [0, 11], y = [0, 11])
        translate([x, y, 0]) stacking_pin();
}
else if (part != "panels") {
    color("#96b5bc") cabinet();
    if (include_tray) color("#efac66")
        translate([wall + tray_side_clearance, -55, rail_height]) tray();
}
