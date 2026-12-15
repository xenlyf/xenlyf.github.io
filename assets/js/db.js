import { defaultState, normaliseState } from './data.js';

const DB_NAME = 'xenlyf-local';
const DB_VERSION = 1;
const STORE = 'workspace';
const KEY = 'primary';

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
  });
}

async function idbRequest(mode, action) {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, mode);
    const store = tx.objectStore(STORE);
    let request;
    try { request = action(store); } catch (error) { db.close(); reject(error); return; }
    tx.oncomplete = () => { db.close(); resolve(request?.result); };
    tx.onerror = () => { const error = tx.error; db.close(); reject(error || new Error('Database transaction failed.')); };
    tx.onabort = () => { const error = tx.error; db.close(); reject(error || new Error('Database transaction was cancelled.')); };
  });
}

export async function loadState() {
  try {
    const stored = await idbRequest('readonly', store => store.get(KEY));
    if (!stored) return defaultState();
    return normaliseState(stored);
  } catch (error) {
    console.warn('IndexedDB read failed; attempting local fallback.', error);
    try {
      const fallback = localStorage.getItem('xenlyf-fallback');
      return fallback ? normaliseState(JSON.parse(fallback)) : defaultState();
    } catch {
      return defaultState();
    }
  }
}

export async function saveState(state) {
  const clean = normaliseState(state);
  try {
    await idbRequest('readwrite', store => store.put(clean, KEY));
  } catch (error) {
    try {
      localStorage.setItem('xenlyf-fallback', JSON.stringify(clean));
    } catch (fallbackError) {
      throw new Error(`Could not save data in this browser. ${fallbackError.message || error.message}`);
    }
  }
  return clean;
}

export async function clearState() {
  try {
    await idbRequest('readwrite', store => store.delete(KEY));
  } catch {
    // Continue to clear the fallback even if IndexedDB is unavailable.
  }
  localStorage.removeItem('xenlyf-fallback');
}
