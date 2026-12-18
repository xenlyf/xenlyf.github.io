import assert from 'node:assert/strict';
import { defaultState } from '../assets/js/data.js';

const backing = new Map();
let failRead = false;
let failWrite = false;
let failOpen = false;
let blockNextOpen = false;
let lateCloseCount = 0;
class FakeLocalStorage {
  values = new Map();
  failRead = false;
  failWrite = false;
  getItem(key) { if (this.failRead) throw new Error('local read blocked'); return this.values.has(key) ? this.values.get(key) : null; }
  setItem(key, value) { if (this.failWrite) throw new Error('local quota exceeded'); this.values.set(key, String(value)); }
  removeItem(key) { if (this.failWrite) throw new Error('local storage blocked'); this.values.delete(key); }
}
const local = new FakeLocalStorage();

function createTransaction(mode) {
  const tx = {
    oncomplete: null, onerror: null, onabort: null, error: null,
    aborted: false, pending: 0, completionQueued: false,
    abort() {
      if (this.aborted) return;
      this.aborted = true;
      queueMicrotask(() => this.onabort?.());
    },
  };
  const schedule = operation => {
    tx.pending++;
    queueMicrotask(() => {
      if (!tx.aborted) {
        try { operation(); }
        catch (error) { tx.error = error; tx.abort(); }
      }
      tx.pending--;
      if (!tx.pending && !tx.aborted && !tx.completionQueued) {
        tx.completionQueued = true;
        queueMicrotask(() => { if (!tx.aborted) tx.oncomplete?.(); });
      }
    });
  };
  const store = {
    get(key) {
      const request = { result: undefined, onsuccess: null, onerror: null };
      schedule(() => {
        if (failRead) {
          tx.error = new Error('idb read blocked');
          request.onerror?.();
          tx.abort();
          return;
        }
        request.result = backing.get(key);
        request.onsuccess?.({ target: request });
      });
      return request;
    },
    put(value, key) {
      const request = { result: key, onsuccess: null, onerror: null };
      schedule(() => {
        if (failWrite || mode !== 'readwrite') {
          tx.error = new Error('idb write blocked');
          request.onerror?.();
          tx.abort();
          return;
        }
        backing.set(key, JSON.parse(JSON.stringify(value)));
        request.onsuccess?.({ target: request });
      });
      return request;
    },
    delete(key) {
      const request = { result: undefined, onsuccess: null, onerror: null };
      schedule(() => {
        if (failDelete) { tx.error = new Error('idb delete blocked'); request.onerror?.(); tx.abort(); return; }
        backing.delete(key); request.onsuccess?.({ target: request });
      });
      return request;
    },
  };
  return { ...tx, objectStore: () => store,
    get oncomplete() { return tx.oncomplete; }, set oncomplete(value) { tx.oncomplete = value; },
    get onerror() { return tx.onerror; }, set onerror(value) { tx.onerror = value; },
    get onabort() { return tx.onabort; }, set onabort(value) { tx.onabort = value; },
    get error() { return tx.error; }, set error(value) { tx.error = value; },
    abort: () => tx.abort(),
  };
}
const fakeDb = { transaction: (_storeName, mode) => createTransaction(mode) };
const indexedDB = {
  open() {
    const request = {};
    if (blockNextOpen) {
      blockNextOpen = false;
      queueMicrotask(() => {
        request.onblocked?.();
        queueMicrotask(() => {
          request.result = {
            objectStoreNames: { contains: () => true },
            transaction: (...args) => fakeDb.transaction(...args),
            close() { lateCloseCount++; },
          };
          request.onsuccess?.();
        });
      });
      return request;
    }
    queueMicrotask(() => {
      if (failOpen) { request.error = new Error('idb open blocked'); request.onerror?.(); return; }
      request.result = {
        objectStoreNames: { contains: () => true },
        transaction: (...args) => fakeDb.transaction(...args),
        close() {},
      };
      request.onsuccess?.();
    });
    return request;
  },
};

globalThis.window = { indexedDB };
globalThis.indexedDB = indexedDB;
globalThis.localStorage = local;
const db = await import('../assets/js/db.js?db-tests=2');
const record = title => {
  const state = defaultState();
  state.tasks.push({ id: `task-${title.replace(/[^A-Za-z0-9_-]/g, '-')}`, title, date: '2026-12-16', done: false, priority: 'medium' });
  return state;
};

// First save and read through IndexedDB. Consecutive saves in the same tab
// must advance that tab's own revision token without requiring a reload.
let saved = await db.saveState(record('IndexedDB value'));
assert.equal(saved.storage, 'indexedDB');
saved = await db.saveState(record('Second same-tab save'));
assert.equal(saved.storage, 'indexedDB');
assert.equal((await db.loadState()).tasks[0].title, 'Second same-tab save');

// Missing IDB record must not hide an available fallback copy.
backing.clear();
local.values.set('xenlyf-fallback', JSON.stringify({ ...record('Fallback-only value'), _persistence: { savedAt: '2026-12-16T10:00:00.000Z' } }));
assert.equal((await db.loadState()).tasks[0].title, 'Fallback-only value');

// Newer fallback must win over a stale but readable IndexedDB record.
backing.set('primary', { ...record('Stale IndexedDB value'), _persistence: { savedAt: '2026-12-16T09:00:00.000Z' } });
assert.equal((await db.loadState()).tasks[0].title, 'Fallback-only value');

// Once IndexedDB saves successfully, the stale fallback mirror is removed.
failWrite = false;
saved = await db.saveState(record('Newest value'));
assert.equal(saved.storage, 'indexedDB');
assert.equal(local.getItem('xenlyf-fallback'), null);
assert.equal((await db.loadState()).tasks[0].title, 'Newest value');

// A second tab cannot overwrite a record changed after this tab loaded it.
const staleTab = await db.loadState();
staleTab.profile.name = 'Stale tab edit';
const otherTabRecord = { ...backing.get('primary'), profile: { ...backing.get('primary').profile, name: 'Newer tab edit' }, _persistence: { savedAt: new Date(Date.now() + 60000).toISOString() } };
backing.set('primary', otherTabRecord);
await assert.rejects(() => db.saveState(staleTab), error => error.code === 'XENLYF_CONFLICT' && /newer XENLYF workspace/i.test(error.message));
assert.equal(backing.get('primary').profile.name, 'Newer tab edit');

// Reloading the current record refreshes the write token and allows later saves.
const refreshed = await db.loadState();
refreshed.profile.name = 'Fresh tab edit';
saved = await db.saveState(refreshed);
assert.equal(saved.storage, 'indexedDB');
assert.equal((await db.loadState()).profile.name, 'Fresh tab edit');

// A stale tab may not perform a factory reset over newer work from another tab.
const staleResetDb = await import('../assets/js/db.js?db-tests-stale-reset=4');
const staleResetSnapshot = await staleResetDb.loadState();
const newerBeforeReset = await db.loadState();
newerBeforeReset.profile.name = 'Newer before reset';
await db.saveState(newerBeforeReset);
await assert.rejects(() => staleResetDb.clearState(), error => error.code === 'XENLYF_CONFLICT' && /reset was blocked/i.test(error.message));
assert.equal(backing.get('primary').profile.name, 'Newer before reset');

// If IndexedDB disappears after this tab loaded its primary record, do not
// downgrade that known-primary workspace into a localStorage-only save.
const loadedPrimary = await db.loadState();
delete window.indexedDB;
await assert.rejects(() => db.saveState(loadedPrimary), /did not write a fallback copy/i);
assert.equal(local.getItem('xenlyf-fallback'), null);
window.indexedDB = indexedDB;

// If IndexedDB exposes a write error, do not write a localStorage copy that
// might hide a newer primary record saved by another tab.
failWrite = true;
await assert.rejects(() => db.saveState(record('Unsafe fallback after write failure')), /did not write a fallback copy/i);
assert.equal(backing.get('primary').profile.name, 'Newer before reset');
failWrite = false;

// When the browser genuinely lacks IndexedDB, timestamped localStorage fallback
// remains available for a new local-only workspace.
backing.clear();
local.removeItem('xenlyf-fallback');
delete window.indexedDB;
const noIndexedDBState = await db.loadState();
assert.deepEqual(noIndexedDBState.tasks, []);
saved = await db.saveState(record('Fallback without IndexedDB'));
assert.equal(saved.storage, 'localStorage');
assert.equal((await db.loadState()).tasks[0].title, 'Fallback without IndexedDB');
const staleFallback = await db.loadState();
local.setItem('xenlyf-fallback', JSON.stringify({ ...record('Newer fallback tab'), _persistence: { savedAt: new Date(Date.now() + 600000).toISOString() } }));
await assert.rejects(() => db.saveState(staleFallback), error => error.code === 'XENLYF_CONFLICT');
assert.equal(JSON.parse(local.getItem('xenlyf-fallback')).tasks[0].title, 'Newer fallback tab');
await db.loadState();
const staleFallbackResetDb = await import('../assets/js/db.js?db-tests-fallback-reset=5');
const staleFallbackResetSnapshot = await staleFallbackResetDb.loadState();
await db.clearState();
assert.equal(JSON.parse(local.getItem('xenlyf-fallback'))._persistence.cleared, true);
await assert.rejects(() => staleFallbackResetDb.saveState(staleFallbackResetSnapshot), error => error.code === 'XENLYF_CONFLICT');

// Restoring the API with an unreadable primary database must not trust fallback.
window.indexedDB = indexedDB;
failRead = true;
await assert.rejects(() => db.loadState(), /could not verify its primary workspace database/i);
failRead = false;

// A late success after a blocked IndexedDB open must close the connection.
blockNextOpen = true;
await assert.rejects(() => db.loadState(), /blocked by another open XENLYF tab/i);
await new Promise(resolve => setTimeout(resolve, 0));
assert.equal(lateCloseCount, 1);

// Damaged or inaccessible fallback data must not silently present an empty workspace.
delete window.indexedDB;
local.values.set('xenlyf-fallback', '{broken json');
await assert.rejects(() => db.loadState(), /fallback copy is damaged/i);
local.failRead = true;
local.values.set('xenlyf-fallback', JSON.stringify(record('Unreadable fallback')));
await assert.rejects(() => db.loadState(), /could not read its local fallback copy/i);

// If fallback storage cannot be read safely, a local-only save must not claim success.
local.failRead = false;
local.failWrite = true;
await assert.rejects(() => db.saveState(record('Unsaved value')), /fallback storage could not be checked safely|could not save your changes/i);
local.failWrite = false;

// Reset markers preserve a newer revision so an old tab cannot resurrect a
// workspace after another tab has cleared it.
window.indexedDB = indexedDB;
backing.set('primary', { ...record('Workspace before reset'), _persistence: { savedAt: new Date().toISOString() } });
local.setItem('xenlyf-fallback', JSON.stringify({ ...record('Older fallback before reset'), _persistence: { savedAt: new Date(Date.now() - 1000).toISOString() } }));
await db.loadState();
const staleDb = await import('../assets/js/db.js?db-tests-stale=3');
const staleBeforeReset = await staleDb.loadState();
failWrite = true;
await assert.rejects(() => db.clearState(), /could not record the reset marker in the primary database/i);
assert.equal(local.getItem('xenlyf-fallback') !== null, true, 'primary marker failure must leave fallback unchanged');
assert.notEqual(backing.get('primary')?._persistence?.cleared, true, 'aborted reset does not replace primary record');
failWrite = false;
await db.clearState();
assert.equal(backing.get('primary')?._persistence?.cleared, true, 'primary stores a versioned reset marker');
assert.equal(JSON.parse(local.getItem('xenlyf-fallback'))._persistence.cleared, true, 'fallback stores the reset marker');
await assert.rejects(() => staleDb.saveState(staleBeforeReset), error => error.code === 'XENLYF_CONFLICT');
assert.equal((await db.loadState()).tasks.length, 0, 'a reset marker loads as a clean workspace');

// If the primary marker is saved but the fallback marker cannot be written,
// report the partial reset rather than claiming both storage paths were cleared.
backing.set('primary', { ...record('Second workspace before reset'), _persistence: { savedAt: new Date().toISOString() } });
await db.loadState();
local.setItem('xenlyf-fallback', JSON.stringify({ ...record('Old fallback that cannot be replaced'), _persistence: { savedAt: new Date(Date.now() - 1000).toISOString() } }));
local.failWrite = true;
await assert.rejects(() => db.clearState(), /primary reset marker was saved, but the fallback reset marker could not be written/i);
assert.equal(backing.get('primary')?._persistence?.cleared, true);
assert.equal(JSON.parse(local.getItem('xenlyf-fallback')).tasks[0].title, 'Old fallback that cannot be replaced');
// The partially completed reset must not advance this tab's revision token: a
// subsequent save from its still-open pre-reset state is stale and must fail.
await assert.rejects(() => db.saveState(record('Stale save after partial reset')), error => error.code === 'XENLYF_CONFLICT');
local.failWrite = false;
const reloadedAfterPartialReset = await db.loadState();
assert.equal(reloadedAfterPartialReset.tasks.length, 0, 'the primary tombstone wins over the older fallback copy');
await db.saveState(reloadedAfterPartialReset);
assert.equal(local.getItem('xenlyf-fallback'), null, 'the first successful save after reload removes the stale fallback copy');
assert.equal((await db.loadState()).tasks.length, 0);

console.log('XENLYF data-persistence tests passed.');
