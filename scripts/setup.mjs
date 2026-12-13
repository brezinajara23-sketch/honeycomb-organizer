import { copyFile } from 'node:fs/promises';

await copyFile(
  new URL('../node_modules/openscad-wasm/openscad.js', import.meta.url),
  new URL('../dist/vendor/openscad.js', import.meta.url),
);
