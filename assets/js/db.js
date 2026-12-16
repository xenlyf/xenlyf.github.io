import { defaultState, normaliseState } from './data.js';

const DB_NAME = 'xenlyf-local';
const DB_VERSION = 1;
const STORE = 'workspace';
const KEY = 'primary';
const FALLBACK_KEY = 'xenlyf-fallback';
let lastSaveTimestamp = 0;

function openDatabase() {
  return new Promise((resolve, reject) => {
    if (!('indexedDB' in window)) return reject(new Error('IndexedDB is unavailable in this browser.'));
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE);
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || new Error('Could not open local database.'));
    request.onblocked = () => reject(new Error('The local database is blocked by another open XENLYF tab. Close the other tab and try again.'));
  });
}

function idbRequest(mode, action) {
  return openDatabase().then(db => new Promise((resolve, reject) => {
    let transaction;
    let request;
    try {
      transaction = db.transaction(STORE, mode);
      request = action(transaction.objectStore(STORE));
    } catch (error) {
      db.close();
      reject(error);
      return;
    }
    transaction.oncomplete = () => { const result = request?.result; db.close(); resolve(result); };
    transaction.onerror = () => { const error = transaction.error; db.close(); reject(error || new Error('Database transaction failed.')); };
    transaction.onabort = () => { const error = transaction.error; db.close(); reject(error || new Error('Database transaction was cancelled.')); };
  }));
}

function readFallback() {
  try {
    const raw = localStorage.getItem(FALLBACK_KEY);
    if (!raw) return { state: null, error: null };
    try { return { state: JSON.parse(raw), error: null }; }
    catch (error) { return { state: null, error: new Error(`The local fallback copy is damaged and could not be read: ${error.message}`) }; }
  } catch (error) {
    return { state: null, error: new Error(`Browser fallback storage could not be read: ${error.message || error}`) };
  }
}

function savedAt(record) {
  const value = record?._persistence?.savedAt;
  const time = value ? Date.parse(value) : NaN;
  return Number.isFinite(time) ? time : 0;
}

export async function loadState() {
  let indexedRecord = null;
  let indexedError = null;
  try { indexedRecord = await idbRequest('readonly', store => store.get(KEY)); }
  catch (error) { indexedError = error; console.warn('IndexedDB read failed; checking the fallback copy.', error); }

  const fallback = readFallback();
  let selected = null;
  if (indexedRecord && fallback.state) {
    // A previous IndexedDB write may have failed while the fallback succeeded.
    // Compare save timestamps so an older IndexedDB record cannot hide newer work.
    selected = savedAt(fallback.state) > savedAt(indexedRecord) ? fallback.state : indexedRecord;
  } else selected = indexedRecord || fallback.state;

  if (selected) {
    lastSaveTimestamp = Math.max(lastSaveTimestamp, savedAt(selected));
    try { return normaliseState(selected); }
    catch (error) {
      if (selected === indexedRecord && fallback.state) {
        try { return normaliseState(fallback.state); } catch (fallbackError) {
          throw new Error(`Neither saved copy could be restored. IndexedDB: ${error.message} Fallback: ${fallbackError.message}`);
        }
      }
      throw new Error(`Saved workspace data could not be restored: ${error.message}`);
    }
  }

  if (fallback.error && indexedError) {
    throw new Error(`XENLYF could not read either local copy. Your browser data has not been reset. IndexedDB: ${indexedError.message} Fallback: ${fallback.error.message}`);
  }
  if (indexedError && !fallback.state) {
    throw new Error(`XENLYF could not open its saved database, and no fallback copy is available. Your data has not been reset. ${indexedError.message}`);
  }
  if (fallback.error) throw fallback.error;

  // No saved record exists in either available store. This is a genuinely new workspace.
  return defaultState();
}

export async function saveState(state) {
  const clean = normaliseState(state);
  lastSaveTimestamp = Math.max(Date.now(), lastSaveTimestamp + 1);
  const persistedAt = new Date(lastSaveTimestamp).toISOString();
  const record = { ...clean, _persistence: { savedAt: persistedAt } };
  try {
    await idbRequest('readwrite', store => store.put(record, KEY));
    try { localStorage.removeItem(FALLBACK_KEY); } catch { /* IndexedDB has the current durable copy. */ }
    return { storage: 'indexedDB', savedAt: persistedAt };
  } catch (indexedError) {
    try {
      localStorage.setItem(FALLBACK_KEY, JSON.stringify(record));
      console.warn('XENLYF saved through localStorage fallback because IndexedDB failed.', indexedError);
      return { storage: 'localStorage', savedAt: persistedAt, warning: indexedError.message || 'IndexedDB unavailable' };
    } catch (fallbackError) {
      throw new Error(`XENLYF could not save your changes. IndexedDB: ${indexedError.message || indexedError}. Local fallback: ${fallbackError.message || fallbackError}. Keep this page open and export or copy your data if it is still visible.`);
    }
  }
}

export async function clearState() {
  let indexedCleared = false;
  let indexedError = null;
  try { await idbRequest('readwrite', store => store.delete(KEY)); indexedCleared = true; }
  catch (error) { indexedError = error; }

  let fallbackCleared = false;
  let fallbackError = null;
  try { localStorage.removeItem(FALLBACK_KEY); fallbackCleared = true; }
  catch (error) { fallbackError = error; }

  if (!indexedCleared && !fallbackCleared) {
    throw new Error(`Could not clear local data. IndexedDB: ${indexedError?.message || 'not cleared'}. Fallback: ${fallbackError?.message || 'not cleared'}.`);
  }
  if (!indexedCleared && indexedError && !/IndexedDB is unavailable/.test(indexedError.message || '') ) {
    throw new Error(`The fallback copy was cleared, but IndexedDB could not be cleared: ${indexedError.message}. Reloading may restore an older copy.`);
  }
}
