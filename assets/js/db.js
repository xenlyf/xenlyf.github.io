import { defaultState, normaliseState } from './data.js';

const DB_NAME = 'xenlyf-local';
const DB_VERSION = 1;
const STORE = 'workspace';
const KEY = 'primary';
const FALLBACK_KEY = 'xenlyf-fallback';
let lastSaveTimestamp = 0;
let lastObservedTimestamp = 0;
let lastObservedSource = 'empty';

function indexedDBAvailable() {
  return typeof window !== 'undefined' && Boolean(window.indexedDB);
}

function openDatabase() {
  return new Promise((resolve, reject) => {
    if (!indexedDBAvailable()) return reject(new Error('IndexedDB is unavailable in this browser.'));
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    let settled = false;
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE);
    };
    request.onsuccess = () => {
      // A blocked open can still succeed later. Close that late connection rather
      // than leaking it and blocking a future schema upgrade in another tab.
      if (settled) { request.result.close(); return; }
      settled = true;
      resolve(request.result);
    };
    request.onerror = () => {
      if (settled) return;
      settled = true;
      reject(request.error || new Error('Could not open local database.'));
    };
    request.onblocked = () => {
      if (settled) return;
      settled = true;
      reject(new Error('The local database is blocked by another open XENLYF tab. Close the other tab and try again.'));
    };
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

/**
 * Commit only if the stored record has not changed since this tab loaded it.
 * IndexedDB readwrite transactions are serialised across tabs, so the read and
 * conditional write form one atomic check rather than a racy preflight read.
 */
function concurrentWriteError(action = 'save') {
  const message = action === 'reset'
    ? 'XENLYF reset was blocked because another tab saved a newer workspace. Close this stale tab, reload the latest workspace, then retry the reset if it is still intended.'
    : 'A newer XENLYF workspace was saved in another tab. This save was blocked to protect that data. Export a backup from this tab for reference, close it, and reload the latest workspace. Do not import the stale backup over newer data without reconciling it first.';
  const error = new Error(message);
  error.code = 'XENLYF_CONFLICT';
  return error;
}

/**
 * Commit only if the stored record has not changed since this tab loaded it.
 * IndexedDB readwrite transactions are serialised across tabs, so the read and
 * conditional write form one atomic check rather than a racy preflight read.
 */
function writeStateIfUnchanged(record) {
  const expectedTimestamp = lastObservedTimestamp;
  return openDatabase().then(db => new Promise((resolve, reject) => {
    let transaction;
    let conflictError = null;
    try {
      transaction = db.transaction(STORE, 'readwrite');
      const store = transaction.objectStore(STORE);
      const read = store.get(KEY);
      read.onsuccess = () => {
        if (savedAt(read.result) > expectedTimestamp) {
          conflictError = concurrentWriteError();
          transaction.abort();
          return;
        }
        try { store.put(record, KEY); }
        catch (error) { conflictError = error; transaction.abort(); }
      };
      transaction.oncomplete = () => {
        db.close();
        // The caller advances the in-memory revision only after both the primary
        // and fallback reset markers have been written successfully.
        resolve();
      };
      transaction.onerror = () => {
        // IndexedDB will abort the transaction; onabort reports the final error.
      };
      transaction.onabort = () => {
        db.close();
        reject(conflictError || transaction.error || new Error('Database transaction was cancelled.'));
      };
    } catch (error) {
      db.close();
      reject(error);
    }
  }));
}

function writeClearMarkerIfUnchanged(record) {
  const expectedTimestamp = lastObservedTimestamp;
  return openDatabase().then(db => new Promise((resolve, reject) => {
    let transaction;
    let conflictError = null;
    try {
      transaction = db.transaction(STORE, 'readwrite');
      const store = transaction.objectStore(STORE);
      const read = store.get(KEY);
      read.onsuccess = () => {
        if (savedAt(read.result) > expectedTimestamp) {
          conflictError = concurrentWriteError('reset');
          transaction.abort();
          return;
        }
        try { store.put(record, KEY); }
        catch (error) { conflictError = error; transaction.abort(); }
      };
      transaction.oncomplete = () => {
        db.close();
        // The caller advances the in-memory revision only after both the primary
        // and fallback reset markers have been written successfully.
        resolve();
      };
      transaction.onerror = () => {
        // IndexedDB will abort the transaction; onabort reports the final error.
      };
      transaction.onabort = () => {
        db.close();
        reject(conflictError || transaction.error || new Error('Reset transaction was cancelled.'));
      };
    } catch (error) {
      db.close();
      reject(error);
    }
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

function isClearTombstone(record) {
  return record?._persistence?.cleared === true;
}

export async function loadState() {
  let indexedRecord = null;
  let indexedError = null;
  try { indexedRecord = await idbRequest('readonly', store => store.get(KEY)); }
  catch (error) { indexedError = error; console.warn('IndexedDB read failed; verifying whether fallback recovery is safe.', error); }

  const fallback = readFallback();
  // If the IndexedDB API exists but its read failed, we cannot know whether a
  // primary record exists or is newer. A fallback copy is not proof that the
  // primary store is empty, so fail closed instead of potentially restoring a
  // stale workspace over data that is temporarily inaccessible.
  if (indexedError && indexedDBAvailable()) {
    const detail = fallback.error ? ` Fallback: ${fallback.error.message}` : '';
    throw new Error(`XENLYF could not verify its primary workspace database. Your data has not been reset, and the fallback copy was not trusted because the primary store could not be checked. ${indexedError.message}.${detail}`);
  }
  let selected = null;
  if (indexedRecord && fallback.state) {
    // A previous IndexedDB write may have failed while the fallback succeeded.
    // Compare save timestamps so an older IndexedDB record cannot hide newer work.
    selected = savedAt(fallback.state) > savedAt(indexedRecord) ? fallback.state : indexedRecord;
  } else selected = indexedRecord || fallback.state;

  if (selected) {
    lastSaveTimestamp = Math.max(lastSaveTimestamp, savedAt(selected));
    if (isClearTombstone(selected)) {
      lastObservedTimestamp = Math.max(lastObservedTimestamp, savedAt(selected));
      lastObservedSource = selected === indexedRecord ? 'indexedDB' : 'localStorage';
      return defaultState();
    }
    try {
      const restored = normaliseState(selected);
      lastObservedTimestamp = Math.max(lastObservedTimestamp, savedAt(selected));
      lastObservedSource = selected === indexedRecord ? 'indexedDB' : 'localStorage';
      return restored;
    } catch (error) {
      if (selected === indexedRecord && fallback.state) {
        try {
          const restoredFallback = normaliseState(fallback.state);
          lastObservedTimestamp = Math.max(lastObservedTimestamp, savedAt(fallback.state));
          lastObservedSource = 'localStorage';
          return restoredFallback;
        } catch (fallbackError) {
          throw new Error(`Neither saved copy could be restored. IndexedDB: ${error.message} Fallback: ${fallbackError.message}`);
        }
      }
      throw new Error(`Saved workspace data could not be restored: ${error.message}`);
    }
  }

  if (fallback.error && indexedError) {
    throw new Error(`XENLYF could not read its local fallback copy. Your browser data has not been reset. IndexedDB: ${indexedError.message} Fallback: ${fallback.error.message}`);
  }
  if (indexedError && !fallback.state && indexedDBAvailable()) {
    throw new Error(`XENLYF could not open its saved database, and no fallback copy is available. Your data has not been reset. ${indexedError.message}`);
  }
  if (fallback.error) throw fallback.error;

  // No saved record exists in either available store. This is a genuinely new workspace.
  lastObservedTimestamp = 0;
  lastObservedSource = 'empty';
  return defaultState();
}

export async function saveState(state) {
  const clean = normaliseState(state);
  lastSaveTimestamp = Math.max(Date.now(), lastSaveTimestamp + 1, lastObservedTimestamp + 1);
  const persistedAt = new Date(lastSaveTimestamp).toISOString();
  const record = { ...clean, _persistence: { savedAt: persistedAt } };
  try {
    await writeStateIfUnchanged(record);
    // This tab owns the revision it just committed. Advance the write token
    // immediately so the next save from this same tab is not mistaken for a
    // competing-tab update. The revision advances only after IDB commits.
    lastObservedTimestamp = savedAt(record);
    lastObservedSource = 'indexedDB';
    try { localStorage.removeItem(FALLBACK_KEY); } catch { /* IndexedDB has the current durable copy. */ }
    return { storage: 'indexedDB', savedAt: persistedAt };
  } catch (indexedError) {
    // Never route a detected stale-tab conflict through localStorage: doing so
    // could make the stale snapshot appear newer and hide the protected record.
    if (indexedError?.code === 'XENLYF_CONFLICT') throw indexedError;
    // If IndexedDB exists but its transaction failed, the primary record may
    // still contain a newer write. We cannot atomically compare that record, so
    // we refuse the save instead of writing a potentially stale fallback copy.
    if (indexedDBAvailable() || lastObservedSource === 'indexedDB') {
      throw new Error(`IndexedDB could not safely save or verify the workspace, so XENLYF did not write a fallback copy that might hide newer data. Keep this tab open, export your visible changes, then reload after the database is available. ${indexedError.message || indexedError}`);
    }
    const fallback = readFallback();
    if (fallback.error) {
      throw new Error(`IndexedDB could not save the workspace and browser fallback storage could not be checked safely. IndexedDB: ${indexedError.message || indexedError}. Fallback: ${fallback.error.message}`);
    }
    if (savedAt(fallback.state) > lastObservedTimestamp) throw concurrentWriteError();
    try {
      localStorage.setItem(FALLBACK_KEY, JSON.stringify(record));
      lastObservedTimestamp = savedAt(record);
      lastObservedSource = 'localStorage';
      console.warn('XENLYF saved through localStorage fallback because IndexedDB failed.', indexedError);
      return { storage: 'localStorage', savedAt: persistedAt, warning: indexedError.message || 'IndexedDB unavailable' };
    } catch (fallbackError) {
      throw new Error(`XENLYF could not save your changes. IndexedDB: ${indexedError.message || indexedError}. Local fallback: ${fallbackError.message || fallbackError}. Keep this page open and export or copy your data if it is still visible.`);
    }
  }
}

export async function clearState() {
  // Keep a small reset marker rather than deleting the revision entirely. A
  // stale tab can then see that a newer reset happened and cannot resurrect
  // the old workspace by writing against a missing record.
  const clearedAt = Math.max(Date.now(), lastSaveTimestamp + 1, lastObservedTimestamp + 1);
  const persistedAt = new Date(clearedAt).toISOString();
  const tombstone = { _persistence: { savedAt: persistedAt, cleared: true } };
  let indexedStored = false;
  let indexedError = null;

  if (indexedDBAvailable()) {
    try {
      await writeClearMarkerIfUnchanged(tombstone);
      indexedStored = true;
    } catch (error) {
      indexedError = error;
      if (error?.code === 'XENLYF_CONFLICT') throw error;
      throw new Error(`XENLYF could not record the reset marker in the primary database, so the local fallback was left untouched. Your workspace was not confirmed as reset. ${error.message || error}`);
    }
  } else {
    if (lastObservedSource === 'indexedDB') {
      throw new Error('XENLYF cannot safely reset this workspace because the IndexedDB copy previously loaded by this tab is no longer accessible. No fallback data was changed.');
    }
    const fallback = readFallback();
    if (fallback.error) throw new Error(`XENLYF cannot safely reset the fallback workspace because it could not be checked. ${fallback.error.message}`);
    if (savedAt(fallback.state) > lastObservedTimestamp) throw concurrentWriteError('reset');
  }

  try {
    localStorage.setItem(FALLBACK_KEY, JSON.stringify(tombstone));
  } catch (error) {
    const primaryNote = indexedStored
      ? 'The primary reset marker was saved, but the fallback reset marker could not be written; an older fallback copy may still exist.'
      : 'The reset marker could not be written to browser storage, so the workspace was not confirmed as reset.';
    throw new Error(`${primaryNote} ${indexedError?.message || error.message || error}`);
  }

  lastSaveTimestamp = Math.max(lastSaveTimestamp, clearedAt);
  lastObservedTimestamp = clearedAt;
  lastObservedSource = indexedStored ? 'indexedDB' : 'localStorage';
}
