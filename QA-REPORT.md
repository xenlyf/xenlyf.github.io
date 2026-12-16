# XENLYF 3.3.1 — QA report

## Automated checks

- Data persistence tests: passed (IndexedDB save/load, localStorage fallback, timestamp precedence, unreadable fallback, and both-writers-fail handling).
- Existing smoke tests: passed.
- Existing feature tests: passed.
- Connected-workflow tests: passed (Record Practice routes and validation, Planner-to-Learning association, Study Time task provenance, linked review task completion, review-notification exclusion, retry linkage and retry feedback).
- JavaScript syntax checks: passed for application modules.
- Build checks: passed, including Guide & Help table-of-contents targets and 3.3.1 version/cache metadata.
- Study-guide checks: passed for all five subject methods, the question-solving loop, four examination-preparation phases, the 60-minute block and the qualified research note.
- ZIP integrity: checked after packaging.

## Implemented workflow safeguards

- Planner task → Study Time retains subject, chapter, lecture, task ID and task-title provenance.
- Linked lecture completion is opt-in per task; initial recall reviews are created only when appropriate.
- Review-linked Planner tasks cannot be ticked complete without submitting retrieval quality.
- Review-linked tasks are excluded from task-start reminders.
- Retry attempts are new records linked to the original attempt; original records are not overwritten.
- Feedback summaries use recorded data and are labelled descriptive, not diagnostic.
- Saves are serialised immutable snapshots. IndexedDB fallback is disclosed; save failures are not silently reported as success.

## Not verified in this environment

- Live desktop/mobile browser interaction and real-device testing. Local Chromium navigation was blocked by the environment's browsing policy, so no end-to-end visual browser pass is claimed.
- Persistence across a real browser restart on every supported browser.
- GitHub Pages deployment, service-worker update and real offline reload.
- Screen-reader and full WCAG audit.

Automated tests do not replace deployed-browser verification. Export a JSON backup before replacing deployed files.

Unknown and Flexible chapters continue to store lectures without a misleading coverage denominator. Legacy records remain readable.
