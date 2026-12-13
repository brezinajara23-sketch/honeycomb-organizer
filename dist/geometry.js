import { BufferGeometry, BufferAttribute } from 'three';
import { STLLoader } from './vendor/STLLoader.js';

const loader = new STLLoader();
export function parseGeometry(data) {
  if (!(data instanceof Float32Array)) return loader.parse(data);
  const geometry = new BufferGeometry();
  // Each instance is transformed independently in the scene.
  geometry.setAttribute('position', new BufferAttribute(data.slice(), 3));
  geometry.computeVertexNormals();
  return geometry;
}
