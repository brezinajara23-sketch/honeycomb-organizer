import { makeEngine, makeSource, partNames } from './engine.js';

import {hasPins,hasRails} from './parameters.js';

self.onmessage = async ({ data: { source, values, panel } }) => {
  try {
    if (panel) {
      const render = await makeEngine();
      const mesh = render(makeSource(source, values, panel));
      self.postMessage({ parts: mesh }, [mesh]);
      return;
    }
    const parts = {};
    for (const [key, name] of Object.entries(partNames)) {
      if (key === 'tray' && !values.include_tray) continue;
      if (key === 'pins' && !hasPins(values) && !(values.connection==='butterfly' && hasRails(values))) continue;
      self.postMessage({ progress: key });
      const render = await makeEngine();
      parts[key] = render(makeSource(source, values, name));
    }
    self.postMessage({ parts }, Object.values(parts));
  } catch (error) {
    self.postMessage({ error: error.message });
  }
};
