# XENLYF 3.4.3 — Backup / restore QA report

## Executed checks

| Check | Result | Evidence |
|---|---|---|
| Full regression chain | Passed | `npm test` completed all 11 stages |
| Large JSON round-trip | Passed | 25.47 MB JSON, 36,000 task records serialized, parsed and normalized |
| Chunk size bound | Passed | Serializer emits chunks no larger than configured 256 Ki UTF-16 code units |
| JSON serialization compatibility | Passed | Parsed chunk output matches `JSON.stringify` semantics on representative nested/unicode/undefined values |
| Unicode chunk boundary | Passed | Emoji/surrogate-pair boundary case round-trips unchanged |
| Circular / BigInt handling | Passed | Serializer rejects unsupported values with explicit errors |
| Invalid import rejection | Passed | Empty, malformed JSON and invalid collection files rejected |
| Restore save-before-apply | Passed | Simulated quota/storage exception does not invoke in-memory apply callback |
| Successful restore apply order | Passed | Apply callback executes only after save callback resolves |
| App / package / manifest version | Passed | All report 3.4.3 |
| Service worker cache | Passed | Cache `xenlyf-shell-v3.4.3`; worker and backup modules included in app shell |
| JavaScript syntax | Passed | All `assets/js/*.js` and `tests/*.mjs` parse with Node |
| JSON metadata | Passed | `package.json` and `manifest.webmanifest` parse |
| CSS parse | Passed | 767 rules parsed, zero parser errors |
| Archive integrity | Passed | `unzip -t` reports no errors |

## Expected test output

The database suite intentionally logs IndexedDB unavailable/blocked errors while testing localStorage fallback and failure handling. Those messages are expected test fixtures; the suite exits successfully.

## Not executed in this environment

- Real browser test of `showSaveFilePicker` streaming, worker startup and browser downloads.
- Real mobile device import/export with low available memory.
- Storage quota pressure against actual browser IndexedDB implementations.
- Screen-reader / assistive-technology testing of the status region.

The large-file test exercises the serializer and the same parsing/normalization core used by the background worker in Node using a 25.47 MB Blob. It is not a substitute for testing the File System Access API or module Worker in a real browser.

## Safety boundaries

There is no fixed app-level file-size limit. A restore can still fail if the browser cannot allocate memory for the decoded JSON, normalized records or worker result, or if IndexedDB/localStorage quota is insufficient. A failed save does not replace the current in-memory workspace. Browsers without `showSaveFilePicker` use a Blob download fallback and may need memory proportional to the backup size.
