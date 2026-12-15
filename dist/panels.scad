// Print coordinates, exterior face down. All dimensions in mm.
fit = 0.18;
rear = depth - 3 - wall;
span = rear - 2;
nkeys = max(2,ceil(span/55));
flare = min(1.6,wall*0.5);
lip = min(1.25,wall*0.53);
arm = min(15,width/2-wall-6);

module pairs(w) {
    children();
    translate([w,0,0]) mirror([1,0,0]) children();
}
module keys() {
    for(i=[0:nkeys-1]) translate([(i+0.5)*span/nkeys,0]) children();
}
// The outer mouth is wider. Extrude along the insertion axis.
module tail(g=0) {
    polygon([[-5-flare-g,-eps],[5+flare+g,-eps],[5+g,wall+0.03],[5+g,wall+1],
             [-5-g,wall+1],[-5-g,wall+0.03]]);
}
module through(centers) {
    for(c=centers, y=[span*0.23,span*0.77])
        translate([c-wall/2-fit,y-5-fit,-eps]) cube([wall+2*fit,10+2*fit,wall+2*eps]);
}
module runners(lift) {
    if(include_guides && lift>0) for(i=[0:len(xs)-2]) {
        w=xs[i+1]-xs[i];
        translate([xs[i],0,wall-eps]) pairs(w) translate([runnerStart,0,0])
            cube([min(rail_width,w/2-runnerStart-0.2),rear-0.5,lift+eps]);
    }
}
// Keep solid bands around every divider joint, even on perforated panels.
module bands(edges,run,border,solid) {
    end=max(panel_border,wall+6,solidEnd);
    if(!solid) for(i=[0:len(edges)-2]) {
        size=edges[i+1]-edges[i];
        if(size>2*border && run>2*end)
            translate([edges[i],0,-eps]) linear_extrude(wall+2*eps)
                honeycomb_holes(size,run,border,end);
    }
}
module sockets(points) {
    difference() {
        union() {
            children();
            for(p=points) translate([p[0],p[1],0])
                cylinder(r=pad,h=wall+socket_depth,$fn=32);
        }
        for(p=points) translate([p[0],p[1],-eps])
            cylinder(d=pin_hole_diameter,h=socket_depth+eps,$fn=32);
    }
}
module deck(top=false) {
    sockets(top?top_holes:bottom_holes) deck_body(top);
}
module deck_body(top) {
    edge=max(panel_border,runnerStart+2+(include_guides && !top?rail_width:0));
    difference() {
        cube([width,depth,wall]);
        bands(xs,depth,edge,top?module_top_solid:module_bottom_solid);
        pairs(width) translate([-eps,0,0]) rotate([90,0,90])
            linear_extrude(wall+fit+eps) keys() tail(fit);
        through(cols);
        for(cx=xc) translate([cx-7-fit,rear-fit,-eps]) cube([14+2*fit,wall+2*fit,wall+2*eps]);
    }
    if(!top) runners(rise);
}
module cheek(right=false) {
    sockets(right?right_holes:left_holes) cheek_body(right);
}
module cheek_body(right) {
    difference() {
        union() {
            translate([0,wall+fit,0]) cube([depth,height-2*(wall+fit),wall]);
            linear_extrude(wall) intersection() {
                translate([0,0.06]) square([depth,height-0.12]);
                union() {
                    keys() tail();
                    translate([0,height]) mirror([0,1]) keys() tail();
                }
            }
        }
        rotate([0,0,90]) mirror([0,1,0])
            bands(ys,depth,wall+fit+panel_border,right?module_right_solid:module_left_solid);
        // Recess catches the two spring hooks inside the side wall.
        rotate([0,0,90]) mirror([0,1,0]) through(rows);
        for(cy=yc) translate([rear-fit,cy,-eps]) {
            translate([0,-5-fit,0]) cube([wall+2*fit,10+2*fit,wall+2*eps]);
            translate([0,-5.95,0]) cube([wall+2*fit,11.9,lip+eps]);
        }
    }
}
module latch() {
    // Split cantilevers, 0.52 mm nominal deflection per hook.
    for(cy=yc) translate([0,cy]) for(s=[1,-1]) scale([1,s])
        polygon([[0.08,3.3],[wall+1,3.3],[wall+1,5],[lip-fit,5],
                 [lip-fit,5.7],[lip-fit-0.18,5.7],[0.08,5]]);
}
module rear_panel() {
    inset=wall+fit;
    bx=max(panel_border,arm+2);
    by=max(panel_border,3);
    difference() {
        union() {
            translate([inset,inset,0]) honeycomb_panel(width-2*inset,height-2*inset,bx,by,
                module_back_solid || width<=2*(bx+inset) || height<=2*(by+inset));
            linear_extrude(wall) {
                pairs(width) latch();
                for(cx=xc, y=[0.06,height-inset-1]) translate([cx-7,y]) square([14,inset+0.94]);
            }
        }
        pairs(width) for(cy=yc) translate([-eps,cy,-eps]) {
            translate([0,-3.3,0]) cube([wall+arm,6.6,wall+2*eps]);
            for(s=[1,-1]) scale([1,s]) translate([lip,5,0])
                cube([wall+arm-lip,1,wall+2*eps]);
        }
    }
}
// Half-laps open on opposite edges. Outer tenons seat in closed mortises.
module divider(vertical) {
    size=vertical?height:width;
    crosslines=vertical?rows:cols;
    run=rear-0.35;
    difference() {
        union() {
            translate([wall+fit,0,0]) cube([size-2*(wall+fit),run,wall]);
            pairs(size) for(y=[span*0.23,span*0.77])
                translate([0.06,y-5,0]) cube([wall+0.5,10,wall]);
            if(!vertical) runners(shelfRise);
        }
        bands(vertical?ys:xs,run,runnerStart+panel_border+(!vertical && include_guides?rail_width:0),
            vertical?(module_left_solid || module_right_solid):(module_top_solid || module_bottom_solid));
        for(c=crosslines) translate([c-wall/2-fit,vertical?run/2-fit:-eps,-eps])
            cube([wall+2*fit,run/2+fit+eps,wall+2*eps]);
    }
}
