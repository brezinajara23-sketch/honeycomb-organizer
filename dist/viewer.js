import * as THREE from 'three';
import { OrbitControls } from './vendor/OrbitControls.js';
import { bindCellPointer } from './cell-pointer.js';
import { parseGeometry } from './geometry.js';

export function makeViewer(host, selectCell, openCell) {
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  host.append(renderer.domElement);
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x12282e);
  const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 8000);
  camera.up.set(0, 0, 1);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.minDistance = 35;
  controls.maxDistance = 7000;
  controls.listenToKeyEvents(host);

  scene.add(new THREE.HemisphereLight(0xe4f6ff, 0xa18468, 2.45));
  const key = new THREE.DirectionalLight(0xfffbf0, 2.35);
  key.position.set(1, -3, 5);
  scene.add(key);
  const rim = new THREE.DirectionalLight(0x8dcde8, 1.05);
  rim.position.set(-4, 3, 2);
  scene.add(rim);

  const model = new THREE.Group();
  scene.add(model);
  const shellMaterial = new THREE.MeshStandardMaterial({ color: 0x78beb9, roughness: .8 });
  const trayMaterial = new THREE.MeshStandardMaterial({ color: 0xffae70, roughness: .8 });
  const bounds = new THREE.Box3();
  const center = new THREE.Vector3();
  const size = new THREE.Vector3();

  const selectedMaterial = new THREE.MeshStandardMaterial({color:0xf8d77e,roughness:.8});
  const hoverMaterial = new THREE.MeshStandardMaterial({color:0xc9f9e9,roughness:.8});
  const mouse = new THREE.Vector2(), raycaster = new THREE.Raycaster(), point = new THREE.Vector3();
  let selectable=[], hovered=null;
  function paint() {
    for(const mesh of model.children) {
      const {cell,base}=mesh.userData;
      mesh.material=cell && cell===hovered ? hoverMaterial : cell?.selected ? selectedMaterial : base;
    }
  }
  bindCellPointer(renderer.domElement,event=>{
    const rect=renderer.domElement.getBoundingClientRect();
    mouse.set(2*(event.clientX-rect.left)/rect.width-1,1-2*(event.clientY-rect.top)/rect.height);
    raycaster.setFromCamera(mouse,camera);
    let closest=null, distance=Infinity;
    for(const {box,cell} of selectable) {
      if(!raycaster.ray.intersectBox(box,point)) continue;
      const d=point.distanceToSquared(camera.position);
      if(d<distance) { closest=cell; distance=d; }
    }
    return closest;
  },cell=>{
    if(cell===hovered) return;
    hovered=cell;
    renderer.domElement.style.cursor=cell?'pointer':'';
    paint();
  },selectCell,openCell);

  function home() {
    bounds.setFromObject(model);
    if (bounds.isEmpty()) return;
    bounds.getCenter(center);
    bounds.getSize(size);
    controls.target.copy(center);
    const aspect = Math.min(camera.aspect, 1);
    camera.position.copy(center).addScaledVector(
      new THREE.Vector3(1, -1.65, 1.1).normalize(), size.length() * 1.48 / aspect);
    controls.update();
  }

  function show(entries, view, shouldFrame, extension) {
    for (const mesh of [...model.children]) {
      model.remove(mesh);
      mesh.geometry.dispose();
    }
    selectable=[];
    hovered=null;
    renderer.domElement.style.cursor='';
    for (const entry of entries) {
      const {parts,values,x=0,z=0,active=true}=entry;
      const cell=view==='grid'?entry:null;
      const { module_depth: depth, panel_thickness: wall, socket_depth: socket,
              tray_side_clearance: clearance } = values;
      if (view !== 'tray') {
        const geometry = parseGeometry(parts.module);
        // Restore the casing's upright orientation from its back-down print orientation.
        geometry.rotateX(Math.PI / 2);
        geometry.translate(0, depth, 0);
        const shell = new THREE.Mesh(geometry, shellMaterial);
        shell.position.set(x, 0, z);
        shell.userData={cell,base:shellMaterial};
        model.add(shell);
        if(cell) selectable.push({cell,box:new THREE.Box3(
          new THREE.Vector3(x,0,z),new THREE.Vector3(x+values.module_width,depth,z+values.module_height))});
      }
      if (view !== 'module' && parts.tray) {
        const tray = new THREE.Mesh(parseGeometry(parts.tray), trayMaterial);
        if (view !== 'tray') tray.position.set(x + wall + clearance, active ? -depth * extension : 0, z + wall + socket + .3);
        tray.userData={cell,base:trayMaterial};
        model.add(tray);
        if(cell && active && extension>0){
          tray.updateMatrixWorld(true);
          selectable.push({cell,box:new THREE.Box3().setFromObject(tray)});
        }
      }
    }
    paint();
    if (shouldFrame) home();
  }

  const resize = new ResizeObserver(() => {
    camera.aspect = host.clientWidth / Math.max(1, host.clientHeight);
    camera.updateProjectionMatrix();
    renderer.setSize(host.clientWidth, host.clientHeight);
    if (!model.children.length) return;
    home();
  });
  resize.observe(host);
  renderer.setAnimationLoop(() => {
    controls.update();
    renderer.render(scene, camera);
  });
  return { show, home };
}
