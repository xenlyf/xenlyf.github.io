import { normaliseState } from './data.js';

/** Read, parse and fully normalize an uploaded JSON backup before any live data is touched. */
export async function readAndNormalizeBackup(file, onProgress = () => {}) {
  if (!file || typeof file.text !== 'function') throw new Error('Choose a readable JSON backup file.');
  if (!Number.isFinite(Number(file.size)) || Number(file.size) <= 0) throw new Error('The selected backup is empty or its size could not be read.');

  onProgress({ stage: 'reading', bytes: Number(file.size) });
  let raw;
  try { raw = await file.text(); }
  catch (error) { throw new Error(`The backup file could not be read: ${error.message || error}`); }

  onProgress({ stage: 'parsing', bytes: Number(file.size) });
  let parsed;
  try { parsed = JSON.parse(raw); }
  catch (error) { throw new Error(`The selected file is not valid JSON: ${error.message || error}`); }

  onProgress({ stage: 'validating', bytes: Number(file.size) });
  let state;
  try { state = normaliseState(parsed); }
  catch (error) { throw new Error(`The backup contains invalid or inconsistent workspace data: ${error.message || error}`); }

  const collections = Object.entries(state).filter(([, value]) => Array.isArray(value));
  const recordCount = collections.reduce((total, [, value]) => total + value.length, 0);
  const collectionSummary = collections.filter(([, value]) => value.length)
    .map(([key, value]) => `${value.length.toLocaleString()} ${key}`)
    .join(', ');
  onProgress({ stage: 'ready', bytes: Number(file.size), recordCount });
  return { state, recordCount, collectionSummary };
}

/** Save the candidate workspace first; only call apply after durable save resolves. */
export async function commitBackupAfterSave(nextState, save, apply) {
  if (typeof save !== 'function' || typeof apply !== 'function') throw new TypeError('Backup commit requires save and apply functions.');
  const result = await save(nextState);
  apply(nextState, result);
  return result;
}
