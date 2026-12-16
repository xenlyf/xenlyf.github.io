import assert from 'node:assert/strict';
import { defaultState } from '../assets/js/data.js';

const backing = new Map();
let failRead = false;
let failWrite = false;
let failOpen = false;
class FakeLocalStorage {
  values = new Map();
  failRead = false;
  failWrite = false;
  getItem(key) { if (this.failRead) throw new Error('local read blocked'); return this.values.has(key) ? this.values.get(key) : null; }
  setItem(key, value) { if (this.failWrite) throw new Error('local quota exceeded'); this.values.set(key, String(value)); }
  removeItem(key) { if (this.failWrite) throw new Error('local storage blocked'); this.values.delete(key); }
}
const local = new FakeLocalStorage();
const fakeDb = {
  transaction(_storeName, mode) {
    const tx = { oncomplete: null, onerror: null, onabort: null, error: null };
    const objectStore = {
      get(key) {
        const req = { result: undefined };
        queueMicrotask(() => {
          if (failRead) { tx.error = new Error('idb read blocked'); tx.onerror?.(); return; }
          req.result = backing.get(key);
          tx.oncomplete?.();
        });
        return req;
      },
      put(value, key) {
        const req = { result: key };
        queueMicrotask(() => {
          if (failWrite || mode !== 'readwrite') { tx.error = new Error('idb write blocked'); tx.onerror?.(); return; }
          backing.set(key, JSON.parse(JSON.stringify(value)));
          tx.oncomplete?.();
        });
        return req;
      },
      delete(key) {
        const req = { result: undefined };
        queueMicrotask(() => { backing.delete(key); tx.oncomplete?.(); });
        return req;
      },
    };
    return { ...tx, objectStore: () => objectStore, get oncomplete() { return tx.oncomplete; }, set oncomplete(value) { tx.oncomplete = value; }, get onerror() { return tx.onerror; }, set onerror(value) { tx.onerror = value; }, get onabort() { return tx.onabort; }, set onabort(value) { tx.onabort = value; }, get error() { return tx.error; }, set error(value) { tx.error = value; } };
  },
};
const indexedDB = {
  open() {
    const request = {};
    queueMicrotask(() => {
      if (failOpen) { request.error = new Error('idb open blocked'); request.onerror?.(); return; }
      request.result = { transaction: (...args) => fakeDb.transaction(...args), close() {} };
      request.onsuccess?.();
    });
    return request;
  },
};

globalThis.window = { indexedDB };
globalThis.indexedDB = indexedDB;
globalThis.localStorage = local;
const db = await import('../assets/js/db.js?db-tests=1');
const record = title => {
  const state = defaultState();
  state.tasks.push({ id: `task-${title.replace(/[^A-Za-z0-9_-]/g, '-')}`, title, date: '2026-12-16', done: false, priority: 'medium' });
  return state;
};

// First save and read through IndexedDB.
let saved = await db.saveState(record('IndexedDB value'));
assert.equal(saved.storage, 'indexedDB');
assert.equal((await db.loadState()).tasks[0].title, 'IndexedDB value');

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

// If IDB writes fail, local fallback is used and is recoverable on next load.
failWrite = true;
saved = await db.saveState(record('Fallback after write failure'));
assert.equal(saved.storage, 'localStorage');
assert.equal((await db.loadState()).tasks[0].title, 'Fallback after write failure');
failWrite = false;

// If IDB cannot be opened, local fallback is still available.
failOpen = true;
saved = await db.saveState(record('Fallback without IndexedDB'));
assert.equal(saved.storage, 'localStorage');
assert.equal((await db.loadState()).tasks[0].title, 'Fallback without IndexedDB');

// Damaged or inaccessible stores must not silently present an empty workspace.
failOpen = true;
local.values.set('xenlyf-fallback', '{broken json');
await assert.rejects(() => db.loadState(), /could not read either local copy|fallback copy is damaged/i);
local.failRead = true;
local.values.set('xenlyf-fallback', JSON.stringify(record('Unreadable fallback')));
await assert.rejects(() => db.loadState(), /could not read either local copy/i);

// If both writers fail, saveState rejects rather than claiming success.
local.failRead = false;
local.failWrite = true;
await assert.rejects(() => db.saveState(record('Unsaved value')), /could not save your changes/i);
console.log('XENLYF data-persistence tests passed.');
