import { createOpenSCAD } from './vendor/openscad.js';

export const partNames = { module: 'modul', tray: 'box', pins: 'cepy' };

export { makeSource } from './source.js';

export async function makeEngine() {
  const errors = [];
  const { getInstance } = await createOpenSCAD({
    print: () => {},
    printErr: message => { if (/^\s*(error|warning)\b/i.test(message)) errors.push(message); },
  });
  const cad = getInstance();
  return function render(source) {
    errors.length = 0;
    cad.FS.writeFile('/model.scad', source);
    try {
      cad.callMain(['/model.scad', '--backend', 'Manifold', '--export-format', 'binstl',
                    '--hardwarnings', '-o', '/model.stl']);
      const data = cad.FS.readFile('/model.stl');
      if (data.length < 134 || errors.length) throw new Error('Model se nepodařilo sestavit.');
      return data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength);
    } catch (error) {
      throw new Error(errors.join(' ').slice(0, 250) || error.message || 'Výpočet modelu selhal.');
    } finally {
      for (const path of ['/model.scad', '/model.stl'])
        if (cad.FS.analyzePath(path).exists) cad.FS.unlink(path);
    }
  };
}
