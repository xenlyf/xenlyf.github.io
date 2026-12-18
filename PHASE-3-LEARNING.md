# XENLYF 3.3.8 — Phase 3: Learning and Revision

## Scope and intent

This release implements the Learning and Revision improvements from the XENLYF master brief. It builds on the existing Subject → Chapter → Lecture model, practice records, recall records and FSRS-7 scheduler. It does not create a second learning database, replace the scheduler, invent progress values, or require an external AI service.

## Implemented

### Learning structure and prerequisites

- Added visible prerequisite-readiness information to chapter cards.
- Prerequisite indicators are informational only; they do not lock chapters or prevent a student from studying out of order.
- A prerequisite chapter using **Known total** is treated as complete only when all planned lectures are completed.
- A prerequisite chapter using **Unknown** or **Flexible / no fixed total** is treated as complete only when it has at least one recorded lecture and every recorded lecture is complete. An empty chapter is not assumed to be complete.
- The chapter card identifies which prerequisite is still incomplete and shows its completed / required lecture count where a known total exists.

### Evidence-led study priorities

The Learning page now includes **What deserves attention next**, built from real user records:

- Due and overdue reviews are called out separately.
- A chapter can be identified as a weak-topic candidate by one or more of these conservative signals:
  - at least five recorded question attempts with accuracy at or below 60%;
  - at least two records in the same mistake category;
  - at least two recent recall ratings whose mean is Again / Hard (mean rating at or below 1 on the 0–3 scale).
- The panel explains the evidence behind each candidate and offers a direct route to record more question practice for that chapter.
- The panel also identifies incomplete chapters that are ready to start, subject to the prerequisite rules above.
- Small samples are not labelled weak. When there is insufficient evidence, the interface says so.
- FSRS difficulty does not independently trigger a weak-topic flag. It is displayed separately as supporting context, not as a mastery or exam-readiness score.

These are transparent heuristics, not diagnoses, statistical predictions, or proof of learning effectiveness. Their usefulness depends on the accuracy and consistency of the student's records.

### Subject-specific study methods

The Learning workspace now surfaces distinct study prompts for Mathematics, Physics, Chemistry, Biology and English. Each method contains a sequence of suggested actions and a self-check question. Subjects that do not match these names use a general study-method fallback. The prompts are guidance, not enforced workflows.

### Learning resources

- Added a resources collection that links each resource to a subject and optionally to a chapter and lecture.
- Resource fields include title, URL, category (article, video, PDF, course or other), and optional notes.
- Only HTTP and HTTPS URLs are accepted; `javascript:` and other unsafe schemes are rejected during normalization and form validation.
- Resources can be added, edited, deleted and found through global search.
- Resource links open in a new tab with `rel="noopener noreferrer"`.
- Resources are included in JSON backup / restore. Backups made before this release normalize to an empty resource list.
- When a linked subject, chapter or lecture is deliberately deleted, its attached resource records are removed to avoid orphaned references.

### Revision transparency

- Existing FSRS-7 scheduling logic and review history remain in place.
- Lecture rows now expose recorded FSRS difficulty, stability and lapse context when a memory state exists.
- Chapter-level average difficulty is shown only when there is sufficient recorded memory-state history (repetitions ≥ 2).
- Due reviews remain prioritized independently of the difficulty display.
- No new review interval formula or unverified adaptive algorithm was introduced in this phase.

### Documentation

- Updated the in-app Guide / Help, README, changelog, app title, manifest, package version and service-worker cache identifier.
- Added a dedicated automated Phase 3 test suite.

## Data compatibility

- Application version: **3.3.8**.
- Storage schema: **6**, unchanged.
- `learningResources` is an additive top-level collection. Existing state and older JSON backups without this property normalize to an empty array.
- No destructive migration, automatic data reset, remote API, paid service or new runtime dependency was introduced.
- Existing practice, recall, lecture, prerequisite and FSRS-7 records continue to be the source of evidence.

## Automated verification

Executed `npm test` after the Phase 3 changes. **All six suites passed**:

1. `tests/run-db-tests.mjs` — persistence, stale-tab guards, fallback-only mode and negative storage paths.
2. `tests/run-smoke.mjs` — core data helpers, state normalization, scheduling, recovery and rendered views.
3. `tests/run-features-2-9.mjs` — existing feature and route / render regression checks.
4. `tests/run-connected-workflows.mjs` — Planner, Learning, review and Study Time cross-feature workflows.
5. `tests/run-phase3-learning.mjs` — resource normalization and URL safety, cross-record ownership, prerequisite completion, weak-topic thresholds, recall / practice evidence, due-review prioritization, subject methods, deletion cleanup and Learning rendering.
6. `tests/check-build.mjs` — source, app shell, documentation and service-worker version assertions.

The persistence suite intentionally logs warnings while simulating unavailable or failing IndexedDB conditions. Those negative-path traces are expected; the suite exits successfully.

Also completed:

- `node --check` for app JavaScript modules, test scripts and the service worker — passed.
- CSS parsing with `tinycss2` — passed with zero parse errors.
- App / package / manifest / service-worker version parity — checked.

## Known limitations and unverified checks

- A real Chromium run did not complete in this environment; the headless process timed out before producing a screenshot. No actual browser rendering, visual regression or real-device result is claimed.
- Phone / tablet / desktop layouts, touch interaction, iOS safe areas, screen-reader behavior and formal WCAG 2.2 AA conformance still need manual browser/device validation.
- The subject-specific method selection is based on subject-name matching. Unusual or custom names use the general fallback unless the name matches one of the recognized subjects.
- Learning resources are saved links and notes; the app does not download, parse or verify the content at those URLs.
- Weak-topic flags are deterministic heuristics and depend on recorded data. They are not a substitute for teacher judgment, a formal diagnostic or an exam-performance prediction.
- Existing FSRS-7 scheduling was not re-tuned or independently revalidated in this phase; only its recorded difficulty / stability / lapse context was surfaced in Learning.
- No external research-backed content verification was added to the subject study prompts in this code change.
- A full app-wide security assessment, performance profiling, and comprehensive browser-based backup / restore testing remain open.

## Phase 3 completion statement

The implementation work for Phase 3 is delivered in 3.3.8, with six automated suites passing. The unverified browser/device and broader quality checks above remain explicit release gates; they are not marked complete.
