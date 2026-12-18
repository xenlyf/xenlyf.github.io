import { readAndNormalizeBackup } from './backup-core.js';

self.addEventListener('message', async event => {
  const { file } = event.data || {};
  try {
    const result = await readAndNormalizeBackup(file, progress => {
      self.postMessage({ type: 'progress', stage: progress.stage, bytes: progress.bytes });
    });
    self.postMessage({ type: 'success', result });
  } catch (error) {
    self.postMessage({ type: 'error', message: error?.message || 'The backup could not be validated.' });
  }
});
