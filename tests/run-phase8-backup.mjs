import assert from 'node:assert/strict';
import { defaultState, normaliseState } from '../assets/js/data.js';
import { jsonStringChunks } from '../assets/js/backup.js';
import { readAndNormalizeBackup, commitBackupAfterSave } from '../assets/js/backup-core.js';

const sample = {
  version: 'test',
  unicode: 'Maths · Physics · Chemistry 📚',
  values: [1, true, null, 'quoted " value', '\\ slash', undefined, Number.NaN],
  optional: undefined,
  nested: { yes: true, absent: undefined },
};
const compact = [...jsonStringChunks(sample, 1024)].join('');
assert.deepEqual(JSON.parse(compact), JSON.parse(JSON.stringify(sample)), 'chunked JSON matches JSON.stringify semantics for supported workspace values');
assert.ok([...jsonStringChunks(sample, 1024)].every(chunk => chunk.length <= 1024), 'serializer yields bounded chunks');
assert.throws(() => [...jsonStringChunks({ value: 1n })], /BigInt/);
const cyclic = {}; cyclic.self = cyclic;
assert.throws(() => [...jsonStringChunks(cyclic)], /circular reference/);
const boundaryUnicode = { text: `${'x'.repeat(1017)}😀${'y'.repeat(20)}` };
const unicodeChunks = [...jsonStringChunks(boundaryUnicode, 1024)];
assert.ok(unicodeChunks.every((chunk, index) => !(index < unicodeChunks.length - 1 && /[\uD800-\uDBFF]$/.test(chunk) && /^[\uDC00-\uDFFF]/.test(unicodeChunks[index + 1]))), 'chunk boundaries never split Unicode surrogate pairs');
assert.deepEqual(JSON.parse(unicodeChunks.join('')), boundaryUnicode, 'Unicode survives chunked serialization');

const valid = defaultState();
valid.subjects = [{ id: 'subject1', name: 'Mathematics' }];
valid.chapters = [{ id: 'chapter1', subjectId: 'subject1', name: 'Algebra', prerequisiteIds: [], lectureCountMode: 'unknown' }];
valid.tasks = [{ id: 'task1', title: 'Solve equations', date: '2026-12-18', category: 'Study', done: false }];
const validText = [...jsonStringChunks(valid)].join('');
const stages = [];
const read = await readAndNormalizeBackup(new Blob([validText], { type: 'application/json' }), event => stages.push(event.stage));
assert.equal(read.recordCount, 3);
assert.equal(read.state.tasks[0].title, 'Solve equations');
assert.deepEqual(stages, ['reading', 'parsing', 'validating', 'ready']);

await assert.rejects(readAndNormalizeBackup(new Blob(['']), () => {}), /empty/);
await assert.rejects(readAndNormalizeBackup(new Blob(['{bad json']), () => {}), /not valid JSON/);
await assert.rejects(readAndNormalizeBackup(new Blob(['{"subjects":"bad"}']), () => {}), /Invalid “subjects” collection/);

// The old 20 MB ceiling is intentionally absent: round-trip a valid backup larger than it.
const large = defaultState();
const longNote = 'A'.repeat(620);
large.tasks = Array.from({ length: 36_000 }, (_, index) => ({
  id: `task_${index}`,
  title: `Large backup task ${index}`,
  date: '2026-12-18',
  category: 'Study',
  done: index % 3 === 0,
  notes: `${index}:${longNote}`,
}));
const chunks = [...jsonStringChunks(large, 256 * 1024)];
assert.ok(chunks.every(chunk => chunk.length <= 256 * 1024), 'large export is emitted as bounded chunks');
const largeText = chunks.join('');
const largeBytes = Buffer.byteLength(largeText, 'utf8');
assert.ok(largeBytes > 20 * 1024 * 1024, `test fixture must exceed 20 MB; got ${largeBytes}`);
const largeRestore = await readAndNormalizeBackup(new Blob([largeText], { type: 'application/json' }));
assert.equal(largeRestore.state.tasks.length, 36_000);
assert.equal(largeRestore.state.tasks[35_999].notes.length, 626);
assert.equal(largeRestore.recordCount, 36_000);

// Failed durable save must not apply the candidate to the active in-memory state.
const current = { marker: 'current workspace' };
const candidate = { marker: 'imported workspace' };
let applyCalls = 0;
await assert.rejects(commitBackupAfterSave(candidate, async () => { throw new Error('QuotaExceededError'); }, next => { applyCalls++; Object.assign(current, next); }), /QuotaExceededError/);
assert.equal(current.marker, 'current workspace');
assert.equal(applyCalls, 0);

const applied = await commitBackupAfterSave(candidate, async next => ({ saved: next.marker }), next => { current.marker = next.marker; });
assert.equal(applied.saved, 'imported workspace');
assert.equal(current.marker, 'imported workspace');

console.log(`Phase 8 backup tests passed. Large JSON round-trip: ${(largeBytes / (1024 * 1024)).toFixed(2)} MB, ${largeRestore.recordCount.toLocaleString()} records.`);
