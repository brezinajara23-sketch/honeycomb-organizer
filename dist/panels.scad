// Print coordinates, exterior face down. All dimensions in mm.
fit = 0.18;
rear = depth - wall;
span = rear - 2;
nkeys = max(2,ceil(span/55));
keyEnd = 9;
tenons = [8,span-8];
flare = min(1.6,wall*0.5);
lip = min(1.25,wall*0.53);
arm = min(15,width/2-wall-6);

module pairs(w) {
    children();
    translate([w,0,0]) mirror([1,0,0]) children();
}
module keys() {
    for(i=[0:nkeys-1]) translate([keyEnd+i*(span-2*keyEnd)/(nkeys-1),0]) children();
}
// The outer mouth is wider. Extrude along the insertion axis.
module tail(g=0) {
    polygon([[-5-flare-g,-eps],[5+flare+g,-eps],[5+g,wall+0.03],[5+g,wall+1],
             [-5-g,wall+1],[-5-g,wall+0.03]]);
}
module through(centers) {
    for(c=centers, y=tenons)
        translate([c-wall/2-fit,y-5-fit,-eps]) cube([wall+2*fit,10+2*fit,wall+2*eps]);
}
module runners(lift) {
    if(include_guides && lift>0) for(i=[0:len(xs)-2]) {
        w=xs[i+1]-xs[i];
        translate([xs[i],0,wall-eps]) pairs(w) translate([runnerStart,0,0])
            cube([min(rail_width,w/2-runnerStart-0.2),rear-0.5,lift+eps]);
    }
}
// Subtract only the local joint footprints from the hole pattern.
rim=max(panel_border,wall+fit+1.4);
module bands(edges,run,border,solid) {
    if(!solid) translate([0,0,-eps]) linear_extrude(wall+2*eps)
        difference() {
            union() for(i=[0:len(edges)-2]) {
                size=edges[i+1]-edges[i];
                if(size>2*border && run>2*panel_border)
                    translate([edges[i],0]) honeycomb_holes(size,run,border,panel_border);
            }
            union() { children(); }
        }
}
// Connect each socket to the nearest end, even over a large opening.
module anchors(points) {
    for(p=points) translate([p[0]-pad-0.4,p[1]<depth/2?0:p[1]-pad-0.4])
        square([2*pad+0.8,min(p[1],depth-p[1])+pad+0.4]);
}
module catches(centers,half) {
    for(c=centers) translate([c-half-2,rear-2]) square([2*half+4,depth-rear+2]);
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
// Narrow face lies on the print bed. The matching edge notch captures
// the wider inside face when the deck is lowered over the back.
module back_key(g=0) {
    neck=7-flare;
    polygon([[-neck-g,-g],[neck+g,-g],[7+g,wall+g],[-7-g,wall+g]]);
}
module deck(top=false) {
    sockets(top?top_holes:bottom_holes) deck_body(top);
}
module deck_body(top) {
    edge=include_guides && !top ? max(rim,runnerStart+rail_width+0.3) : rim;
    difference() {
        cube([width,depth,wall]);
        bands(xs,depth,edge,top?module_top_solid:module_bottom_solid) {
            anchors(top?top_holes:bottom_holes);
            catches(xc,7);
        }
        pairs(width) translate([-eps,0,0]) rotate([90,0,90])
            linear_extrude(wall+fit+eps) keys() tail(fit);
        through(cols);
        for(cx=xc) translate([cx,depth,-eps]) mirror([0,1,0])
            linear_extrude(wall+2*eps) back_key(fit+0.1);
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
            bands(ys,depth,rim,right?module_right_solid:module_left_solid) {
                anchors([for(p=right?right_holes:left_holes) [p[1],p[0]]]);
                catches(yc,6);
            }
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

    difference() {
        union() {
            translate([inset,inset,0]) cube([width-2*inset,height-2*inset,wall]);
            linear_extrude(wall) pairs(width) latch();
            for(cx=xc, y=[inset+0.6,height-0.06])
                translate([cx,y,0]) rotate([90,0,0])
                    linear_extrude(inset+0.54) back_key();
        }
        // Match the preview's pattern origin in each cell. Only the spring
        // arms and their roots need a solid land on the back panel.
        if(!module_back_solid) translate([0,0,-eps]) linear_extrude(wall+2*eps)
            difference() {
                union() for(i=[0:len(xs)-2],j=[0:len(ys)-2]) {
                    w=xs[i+1]-xs[i];
                    h=ys[j+1]-ys[j];
                    if(min(w,h)>2*rim) translate([xs[i],ys[j]])
                        honeycomb_holes(w,h,rim,rim);
                }
                pairs(width) for(cy=yc) translate([0,cy-7.6])
                    square([wall+arm+2,15.2]);
            }
        pairs(width) for(cy=yc) translate([-eps,cy,-eps]) {
            translate([0,-3.3,0]) cube([wall+arm,6.6,wall+2*eps]);
            for(s=[1,-1]) scale([1,s]) translate([lip,5-eps,0])
                cube([wall+arm-lip,1+eps,wall+2*eps]);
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
            pairs(size) for(y=tenons)
                translate([0.06,y-5,0]) cube([wall+0.5,10,wall]);
            if(!vertical) runners(shelfRise);
        }
        bands(vertical?ys:xs,run,!vertical && include_guides?max(rim,runnerStart+rail_width+0.3):rim,
            vertical?(module_left_solid || module_right_solid):(module_top_solid || module_bottom_solid));
        for(c=crosslines) translate([c-wall/2-fit,vertical?run/2-fit:-eps,-eps])
            cube([wall+2*fit,run/2+fit+eps,wall+2*eps]);
    }
}
