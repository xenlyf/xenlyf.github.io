# Phase 8 — Scalable backup and restore

**Release:** XENLYF 3.4.3  
**Database schema:** 6 (unchanged)

## Problem corrected

The previous 3.4.2 app exported the full JSON workspace without a size ceiling but rejected imports above 20 MB. A backup could therefore be created by XENLYF that XENLYF itself refused to restore.

## Implementation

### Import

- Removed the fixed 20 MB check. The importer no longer rejects a backup solely because of file size.
- Added a same-origin module worker (`assets/js/backup-worker.js`) that reads the selected File, parses JSON and runs `normaliseState` through `backup-core.js`. Parsing and relationship validation therefore do not block the main UI thread in browsers supporting module workers.
- The UI communicates reading, parsing and validation stages, shows the file size and validated record count, and confirms the destructive replacement explicitly.
- The old workspace remains active during read, parse and normalization.
- The fully normalized candidate is passed to `commitBackupAfterSave`. This writes through the existing `saveState` / IndexedDB revision guard first; only after successful persistence does the app replace its in-memory state and navigate to Today.
- Parse, validation, conflict, transaction, quota or other save failures leave the current in-memory workspace active. Import errors explain this and the file input is cleared so the same file can be selected again.
- Browsers without Worker support use the same validation function on the main thread as a compatibility fallback; very large files may temporarily make that browser less responsive.

### Export

- Added bounded chunked JSON serialization in `assets/js/backup.js`, so export does not first construct one workspace-sized JSON string.
- Where `showSaveFilePicker` is supported, the JSON chunks are UTF-8 encoded and written sequentially to the chosen file. The writable is closed only after the full export succeeds; failures attempt to abort the incomplete write.
- Other browsers use a chunked Blob download. This avoids the giant intermediate JSON string but the browser may still need memory proportional to the output Blob.
- Chunk boundaries preserve UTF-16 surrogate pairs so emoji and other supplementary Unicode characters are not corrupted when separate chunks are encoded.
- The clipboard convenience action uses chunked Blob/ClipboardItem where supported; the Download JSON action is recommended for large workspaces.

### Normalization performance

- Chapter prerequisite validation now uses a prebuilt ID map instead of rescanning the complete chapter collection for each prerequisite.
- Exam subject validation uses the existing subject-ID Set instead of repeatedly searching the subject collection.

## Regression coverage

`tests/run-phase8-backup.mjs` covers:

- Serializer equivalence with standard JSON output for supported workspace values.
- Bounded chunks, Unicode boundaries, circular reference and BigInt errors.
- Empty, malformed and structurally invalid import files.
- A valid JSON backup larger than 20 MB: 25.47 MB and 36,000 task records, serialized in chunks and parsed/normalized back successfully.
- Save-before-apply semantics: a simulated storage quota failure leaves the current workspace object untouched; success applies the new state only after save resolves.

The full 11-stage `npm test` chain passes in Node. JavaScript syntax, package/manifest versions, service-worker shell list, and ZIP integrity are verified separately.

## Remaining platform constraints

Removing the arbitrary 20 MB app limit does not create unlimited physical memory or storage:

- Import still needs enough memory for the worker's decoded JSON text, parsed records, normalization and the structured-clone result sent back to the main thread. The worker keeps that work off the UI thread, but very large imports can still fail on memory-constrained devices.
- A successful restore must fit the browser's local storage quota. IndexedDB quota is browser/device-dependent. Browsers using the localStorage fallback have substantially lower capacity and may reject large workspaces; save failure leaves the current app state active.
- Browsers without `showSaveFilePicker` use a Blob download fallback. It avoids one huge JSON string but may need memory proportional to the backup file. Use a browser with direct-to-file save support for particularly large backups.
- Browser/device import/export and assistive-technology tests are not available in this environment. These remain deployment validation tasks, not passed checks.

No new runtime dependency, backend, cloud service or database schema migration was introduced.
