import { makeEngine, makeSource, partNames } from './engine.js';

self.onmessage = async ({ data: { source, values } }) => {
  try {
    const parts = {};
    for (const [key, name] of Object.entries(partNames)) {
      if (key === 'tray' && !values.include_tray) continue;
      if (key === 'pins' && !values.include_pins) continue;
      self.postMessage({ progress: key });
      const render = await makeEngine();
      parts[key] = render(makeSource(source, values, name));
    }
    self.postMessage({ parts }, Object.values(parts));
  } catch (error) {
    self.postMessage({ error: error.message });
  }
};
