# XENLYF 3.4.4 — Consolidated release and QA report

## 3.4.4 theme verification

- Root cause: the Phase 2 design-token refresh introduced a later `:root` rule with equal specificity to the earlier `[data-theme="..."]` palette selectors. The later defaults therefore won the CSS cascade, making the selected dark/alternate palettes appear inactive.
- Fix: palette selectors now use `html[data-theme="..."]`, whose specificity is higher than `:root`; System mode is kept in sync with `prefers-color-scheme`.
- Browser chrome / installed-app theme color is updated for the selected palette and follows OS changes while System mode is active.
- Build assertions verify selector specificity, palette tokens, metadata update logic, and the system-preference listener.
- This release has passed the Node-based regression suite. A live browser rendering test has not been claimed because Chromium startup/navigation was blocked in the available environment.
- `npm test`: all 11 test commands passed (persistence, smoke, feature, connected-workflow, Phase 3–8 suites, and build assertions). Expected IndexedDB warning traces come from tests that deliberately simulate unavailable / blocked storage.
- `node --check` passed for application JavaScript, data modules and test modules; package and manifest JSON validated; CSS parser reported 767 top-level rules and zero parse errors.
- App, package, manifest and service-worker cache identifiers all report 3.4.4. Database remains schema version 6; no migration or runtime dependency was introduced.

# Previous release verification history

## 3.4.3 backup / restore verification

- Fixed import/export size mismatch: the arbitrary 20 MB import cap is removed.
- Large imports use a module worker to read the selected File, parse JSON and run full workspace normalization away from the main UI thread. The UI reports read, parse and validation stages.
- Restore commits the validated candidate to persistence before changing the in-memory app state. A validation or storage failure leaves the current workspace active.
- Export serializes JSON in bounded chunks. Browsers with `showSaveFilePicker` write chunks directly to the chosen file; other browsers use a chunked Blob fallback.
- Added regression coverage for a JSON backup larger than 20 MB, malformed input, normalization rejection, chunked serializer equivalence and save-before-apply rollback behavior.
- Remaining platform constraints: very large import parsing / normalization still requires available device memory; successful persistence is subject to browser storage quota. Blob fallback exports require browser-managed memory where the direct file API is unavailable.


## Phase 7 — Final quality, security and performance hardening

Version 3.4.2 closes several source-level quality gaps found during final review. Study timer selectors, daily reflection fields, routine / vision / investigation icon controls, and Reviews calendar navigation now expose accessible names. A rendered-markup quality suite exercises all 11 application routes with a populated local fixture and checks duplicate IDs, control names, visible input labels, and safe new-tab link attributes. It also checks user-content escaping, unsafe resource URL rejection, release metadata, CSP / referrer metadata, import validation guards, and backup-download URL lifecycle.

Backup export now retains the generated Blob URL briefly after the download click rather than revoking it synchronously, avoiding a race with browser download handling. Global search filters / ranks using raw searchable metadata and formats display details only for the limited returned results. On the Phase 7 synthetic workload, searching 5,000 task records improved from approximately 1.25 seconds before the optimization to approximately 20 milliseconds after it; analytics over 5,000 saved sessions measured approximately 54 milliseconds. These are local synthetic microbenchmarks, not browser interaction or real-user performance scores.

The HTML head now declares a strict-origin-when-cross-origin referrer policy. Existing CSP remains restrictive (`object-src 'none'`, `base-uri 'self'`, `form-action 'self'`, and same-origin scripts / workers / connections); inline styles remain permitted because the current application uses inline style attributes. Dynamic user text is escaped in rendered UI and resource URLs are restricted to supported HTTP(S) schemes. This is a source-level review, not a penetration test or a claim of security certification.

### Phase 7 verification record

- The nine Phase 6 baseline suites passed before Phase 7 changes.
- The new Phase 7 quality suite passed against shell and all 11 rendered routes, using a populated fixture.
- `npm test`: passed all ten suites (persistence, smoke, features, connected workflows, Phase 3 Learning, Phase 4 operations, Phase 5 analytics, Phase 6 settings, Phase 7 quality, and build assertions). Expected warning traces are emitted by persistence tests that deliberately simulate unavailable / blocked IndexedDB.
- The Phase 7 synthetic performance checks cover 5,000 task search records and 5,000 saved study sessions; the final integrated test run measured 22.8 ms for search and 52.9 ms for study analytics on this container.
- `node --check` passed for all JavaScript source, service-worker and test modules; package and manifest JSON parsing passed; CSS parsing covered 764 top-level rules with zero parse errors; rendered-route markup and version/cache consistency passed.
- Database schema remains version 6; no migration, new runtime dependency, remote API or paid service was introduced.

### Phase 7 limitations and validation gates

- Chromium is installed in this container but hangs even when loading a minimal headless `data:` page. Real-browser interaction / visual testing is therefore blocked by the environment; no browser pass is claimed.
- Physical desktop / tablet / phone devices, screen readers, formal WCAG 2.2 AA contrast and usability checks, penetration testing, external security-header scanning, Lighthouse / Core Web Vitals, and real-user performance measurement remain unverified.
- The rendered-markup audit checks accessible names and structural patterns in generated HTML; it is not a replacement for keyboard and assistive-technology testing.
- Hosting-level headers such as HSTS, `X-Content-Type-Options`, frame restrictions and Permissions Policy must be configured by the deployment host; they cannot be guaranteed by this static package alone.
- Synthetic performance timings are machine- and workload-dependent and must not be interpreted as production performance guarantees.

See `PHASE-7-QUALITY.md` for the detailed implementation inventory, benchmark methodology and remaining validation boundaries.

---

## Phase 6 — Settings, personalization, search, navigation and accessibility

Version 3.4.1 adds persisted date-format choices (System, DMY, MDY and ISO), 12 / 24-hour time formatting, and Monday / Sunday week-start preferences. The selected week boundary is used by weekly date helpers, weekly targets / analytics, the Reviews calendar, and the Planner repeat-week action. Explicit numeric date preferences are applied consistently to compact and long date displays; system mode follows the browser locale.

Settings now include optional daily and weekly study-time targets. Progress uses only saved study-session duration; a zero target disables the measure, and unsaved timer duration is not counted. Notification settings include the existing timed Planner reminders and an optional once-per-day due-review summary. Review notifications require browser permission, are checked while the app is open / resumed, and are not background alarms, service-worker push, or guaranteed delivery.

Global search now indexes subjects, stages, chapters, lectures, Learning resources, Reviews, Recall records, Practice attempts, saved Study sessions, practice-test results, Planner tasks, exams, long-term goals, weekly outcomes, reflections, routines, data drops and investigations. It searches relevant notes / descriptions / record metadata. Result actions open the associated workspace or context; practice search can open the selected attempt's details. Search opens from Ctrl/Cmd+K or `/`, and Enter displays results.

Keyboard navigation includes `g` followed by a documented destination key, is inactive while typing or while a modal is open, and announces the available sequence through a screen-reader status region. Navigation marks the active page, moves focus to the main content region, and resets the previous section scroll. Settings switches have descriptive accessible names. Existing dialog focus trapping and restoration remain in place.

### Phase 6 verification record

- `npm test`: passed all nine suites (persistence, smoke, feature tests, connected workflows, Phase 3 Learning, Phase 4 operations, Phase 5 analytics, Phase 6 settings / search / accessibility, and build assertions). Persistence warning traces are expected in tests that deliberately simulate blocked / unavailable IndexedDB.
- Phase 6 tests cover settings defaults and normalization, date / time formats, both week boundaries, Planner week-copy boundary, Reviews calendar heading order, search indexing / actions for record classes, actual saved-session target values, Guide copy, accessible labels / status announcements and navigation focus / active-state code paths.
- `node --check` for all JavaScript modules, `.mjs` test files and the service worker: passed.
- `package.json` and `manifest.webmanifest` JSON validation: passed.
- CSS parsing with `tinycss2`: zero parse errors.
- Application, package, manifest title and service-worker cache identifiers: all synchronized to 3.4.1.
- Database schema remains version 6; no migration, runtime dependency or external API was added.
- ZIP archive integrity: passed with `unzip -t` after packaging.

### Phase 6 limitations and validation gates

- Browser notifications require permission and only run while XENLYF is open / resumed. There is no background push service, and notifications are not guaranteed alarms.
- Daily / weekly targets measure saved time, not understanding or exam readiness. Users must configure them; zero means disabled.
- Global search returns up to 50 results in the UI. Some record types open their parent workspace rather than deep-linking to a particular row; Practice opens a record-detail dialog, while sessions route to Study Time.
- Real-browser interaction, physical-device layouts, screen-reader usability, formal WCAG 2.2 AA conformance, security assessment and performance profiling remain unverified. Chromium could not complete startup / navigation in earlier attempts in this environment; no browser visual pass is claimed for this release.

See `PHASE-6-SETTINGS.md` for the implementation inventory and preference / notification boundaries.

## Phase 5 — Analytics and productivity intelligence

Version 3.4.0 adds an evidence-led analytics layer to the existing Study workspace. It calculates rolling 7-day and 28-day study-time measures, preceding-period comparison, subject and activity distributions, timed Planner task comparisons where saved sessions are explicitly linked, four rolling task-completion buckets, question-practice and recall outcomes, known-total lecture coverage, user-defined goal progress, and 90-day practice-test trends by subject.

The recommendation panel surfaces no more than five deterministic next steps from actual overdue work, overdue / due reviews, upcoming overlapping time blocks, tasks due in the next three days, existing weak-topic evidence, correction retries, upcoming exams without a recorded test result, and measurable goals nearing their target date. These are transparent heuristics rather than predictions. No work is automatically completed, skipped, rescheduled or rewritten.

Data boundaries are explicit: unmatched timed tasks are not treated as zero actual study time; question solve rate is not exam readiness; recall qualities are not averaged into a mastery score; known-total lecture coverage is all-time and excludes Unknown / Flexible chapters; unlike goal units are not aggregated; and test trends are not normalized for assessment difficulty. Blank or nonnumeric goal progress remains unmeasured, and only explicit boolean completion records count toward task / milestone progress.

A dedicated Phase 5 test suite covers rolling date boundaries, invalid sessions, subject / activity allocation, task linkage, completion rates, practice and recall outcomes, test trends, goals and recommendation rules. The application remains local-first, schema version 6, with no new runtime dependency or external API. Real-browser / physical-device visual QA, screen-reader testing, formal WCAG assessment, performance profiling and full security testing remain open and are not claimed as passed. See `PHASE-5-ANALYTICS.md` for the metric definitions and limitations.


## Phase 2 delivery — unified UI/UX redesign

Version 3.3.7 adds an application-wide design layer without replacing the existing product modules or saved data model. It refreshes the default light palette, typography, spacing, shared border / radius / elevation rules, sidebar and active navigation, sticky top bar and search, page headers, buttons, panels, metrics, task and review rows, Learning hierarchy, forms, tables, calendars, analytics cards, settings rows, dialogs and notifications.

Responsive updates refine tablet and phone spacing, header action wrapping, forms, dialog sizing, review-row actions and the existing five-item mobile dock, now presented as a floating safe-area-aware surface. A compact-phone breakpoint was added. Existing named themes remain available; the System dark-mode override is explicitly retained after the light-token refresh. No page route, action identifier, stored record, navigation destination or workflow was intentionally removed.

The redesign is primarily CSS, using existing component classes to minimize regression risk. There are no new runtime dependencies, remote fonts, paid services, database changes or destructive migrations.

## Phase 1 scope

This release is the first implementation milestone in the requested phase-by-phase project. The audit inspected the app shell and Content Security Policy, application/data/database/UI/view JavaScript modules, stylesheet and responsive-layout rules, persistence and local backup flows, service worker and cache identifiers, manifest, navigation and cross-feature handlers, Guide / Help copy, README, changelog, and the existing automated tests.

The app is a 27-file, dependency-free, local-first PWA using native JavaScript modules. The major product areas already present include Today, Learning, Planner, Reviews / FSRS-7, Recovery, Study Time, Analytics, Settings, Guide and Help. This phase did not attempt a wholesale UI redesign or claim that every feature in the master brief has been implemented. Existing learning checks confirm that Unknown and Flexible chapters continue to store lectures while remaining excluded from a fabricated coverage denominator.

## High-impact findings and fixes

### Critical — repeated same-tab saves could be rejected

After a successful IndexedDB save, the active tab did not advance its in-memory revision token. Its next ordinary save was then compared against the earlier token and could be incorrectly rejected as a stale write. This was a production-path defect that existing tests did not catch because several test sequences reloaded between saves.

**Fix:** after a successful IndexedDB transaction, the active tab now updates its observed timestamp and storage source. A regression test performs two consecutive saves without reloading and verifies the second value is persisted.

### High — deleting Learning records could strand operational links

Deleting a subject, chapter or lecture could leave Planner tasks and saved sessions referencing deleted Learning / review records. A task linked to a deleted review could become impossible to complete through the normal review workflow. The active timer could also retain invalid Learning references.

**Fix:** added a shared detachment helper used by subject, chapter and lecture deletion. It clears invalid task, session and timer references, turns off lecture auto-completion when the linked lecture is deleted, and preserves Planner task records and saved study duration/history.

### High — imported backups needed stronger relationship normalization

The import path already parsed JSON and normalized the overall state, but several critical cross-record relationships and value types were not sufficiently guarded. Malformed subject/chapter/lecture links, invalid prerequisite graphs and truthy string values could result in inconsistent state after import.

**Fix:** normalization now checks critical chapter ownership, lecture ownership, prerequisite references / cycles, exam-to-subject mapping, practice-result-to-exam/subject mapping, and Planner task / saved session references. It canonicalizes selected profile, onboarding, settings and timer fields. Invalid references are rejected or safely detached according to the record type. At the 3.4.2 release, imports larger than 20 MB were rejected. This interim limit was removed in 3.4.3; see the current backup verification section above.

This validation layer covers important integrity contracts but is not a formal schema validator for every possible field or every domain-specific rule in a hand-edited JSON file.

## Other audit observations

- IndexedDB is the primary persistence mechanism; localStorage is retained only as a fallback for browsers without IndexedDB. When IndexedDB exists but cannot be safely accessed, the app fails closed rather than trusting a possibly stale fallback copy.
- The app has no runtime package dependencies and no separate bundler / production compile step. The repository's build check is a source / app-shell assertion suite, not a compiled production build.
- The CSP restricts scripts to the same origin, disallows objects and restricts base / form targets; inline styles remain permitted by the current policy.
- Application views are rendered from JavaScript templates. User-controlled text is generally escaped through the shared HTML escape helper, and image URL handling uses HTTP(S) checks. A full security audit has not been completed.
- The service worker uses a versioned cache-first app shell. Real deployment / update behavior still requires browser testing.
- No database schema change or migration was required; storage schema remains version 6.

## Automated verification

Executed `npm test` after the Phase 1 changes: **all five suites passed**.

1. `tests/run-db-tests.mjs` — persistence, stale-tab write rejection, fallback-only mode, unavailable / damaged storage, blocked-open cleanup and partial-reset behavior.
2. `tests/run-smoke.mjs` — core data helpers, state normalization, task / review scheduling, recovery logic and rendered views; now includes repeated same-tab save coverage indirectly through DB tests, Learning-link detachment cases and malformed relationship normalization.
3. `tests/run-features-2-9.mjs` — existing feature and route/render assertions.
4. `tests/run-connected-workflows.mjs` — connected task, Learning, review and study-session workflows.
5. `tests/check-build.mjs` — app shell, service worker, UI/source assertions, Guide coverage and source-level build checks.

The DB suite intentionally logs warning traces while simulating unavailable, blocked and failing IndexedDB cases. The suite exits successfully; these are expected negative-path tests.

Executed `node --check` against all app JavaScript modules, test scripts and `sw.js`: **passed**.

## Data compatibility and release

- Current application version: **3.3.9**.
- Storage schema: **6** (unchanged).
- No upgrade-time data reset or database migration was introduced.
- No remote service, paid API or additional runtime dependency was added.
- Import size limit: no fixed application-level file-size cap; browser memory and storage quota still apply.
- **Resolved in 3.4.3:** the fixed 20 MB import limit has been removed. Background parsing and validation plus save-before-apply restore now support larger backups; available device memory and browser storage quota remain platform constraints.
- Existing records remain local to the browser profile and origin. Export a JSON backup before replacing a deployment or importing another workspace.

## Not verified in this environment

- A real-browser run in Chromium / Firefox / Safari. A headless Chromium attempt did not produce a rendered DOM in this environment, so browser execution is not claimed as passed.
- Real simultaneous editing in multiple tabs / real IndexedDB scheduling and crash recovery.
- Visual inspection at phone, tablet and desktop sizes, touch interactions or horizontal overflow on physical devices.
- Screen-reader behavior or formal WCAG 2.2 AA conformance.
- Backup / restore against real user-generated large workspaces and storage quota exhaustion.
- Service-worker offline installation and update behavior after deployment.
- Lighthouse / Core Web Vitals, memory or database performance profiling.
- Full security / penetration testing or a complete field-by-field schema audit.

The automated suite verifies deterministic logic and source behavior; it does not replace the above real-browser and device checks. No quantified performance, accessibility-conformance or security-compliance claim is made.


## Phase 2 verification notes

- `npm test`: **all five suites passed** after the Phase 2 changes.
- The source/build assertions now verify the shared radius and font tokens, 600px / 380px responsive breakpoints, floating mobile dock styling, system-dark token restoration and service-worker cache version parity with `APP_VERSION`.
- `node --check` across application modules, tests and `sw.js`: **passed**.
- CSS parser validation with the installed PostCSS parser in the authoring environment: **passed**.
- Chromium headless screenshot attempt: **not completed**. Chromium did not finish startup within the environment timeout and emitted system D-Bus / browser-process errors. No pixel-level browser or real-device pass is claimed.

## Remaining UI/UX validation gates

- Inspect every workspace page with representative user data at desktop, tablet and phone widths.
- Test real devices, including iOS safe areas and Android touch interactions.
- Verify wide tables and dense matrix views remain usable on phones.
- Measure contrast for every theme / status-color combination and validate with screen readers.
- Walk all workflows by keyboard; dialog improvements from 3.3.5 are not a complete application-wide accessibility audit.
- Measure Lighthouse / Core Web Vitals, rendering and memory on representative devices.

The current release improves the visual system and responsive CSS but does not claim formal WCAG 2.2 AA conformance, a Lighthouse score, or complete visual QA.

## Phase 3 — Learning and Revision verification (3.3.8)

**Implementation status:** Phase 3 implementation delivered. Storage schema remains version 6.

- `npm test`: **all six suites passed**, including the new `tests/run-phase3-learning.mjs` suite.
- The new suite covers backward-compatible resource defaults, HTTP(S)-only URL normalization, invalid cross-subject relationships, prerequisite readiness, conservative weak-topic thresholds, recall evidence, FSRS context, due-review priority, distinct study methods for Mathematics / Physics / Chemistry / Biology / English, resource cleanup, and Learning page rendering.
- `node --check` across app modules, test scripts and `sw.js`: **passed**.
- CSS parser (`tinycss2`): **passed; zero parse errors**.
- App, package, manifest and service-worker cache versions: **3.3.8**.
- ZIP will be checked with `unzip -t` as part of packaging.

### Phase 3 validation still open

A headless Chromium attempt timed out before producing a screenshot. Therefore actual browser rendering, visual review, interaction testing, physical-device layout, assistive-technology behavior and formal WCAG 2.2 AA conformance are **not verified**. Resource links are stored, not downloaded or content-checked. Subject methods use name matching with a general fallback. Weak-topic indicators are deterministic heuristics, not diagnoses or exam-readiness predictions. Existing FSRS-7 scheduling was not re-tuned in this phase.

See `PHASE-3-LEARNING.md` for detailed implementation, threshold definitions, compatibility and limitations.


## Phase 4 — Today, Planner and Recovery operations (3.3.9)

**Implementation status:** Phase 4 implementation delivered. Storage schema remains version 6.

- Today now surfaces overdue tasks / reviews that require a decision, actual saved sessions and study duration for the current date, and the intention / up to three priorities saved in Daily Ritual. No configured daily numeric study target exists in the current settings model, so the dashboard does not invent one.
- Planner displays a missed-work summary independently of the selected week. Older overdue tasks therefore remain visible while navigating to another week instead of disappearing outside the seven-day calendar.
- Recovery task order uses the student's assigned priority first and oldest missed date second. An advisory date suggestion compares open Planner commitments, unplanned review commitments and time-blocked minutes over a bounded seven-day window.
- Missed-review deferral now uses the same advisory workload comparison, constrained to the last date before the nearest linked exam. Deferring moves all active linked Planner blocks to the chosen date; a conflicting time block is cleared to flexible work rather than left overlapping.
- Recovery history includes reschedules, intentional skips and split parent tasks. Rescheduled items show the original missed date, reschedule count and whether the task was later completed.
- Archived / intentionally skipped review-linked tasks are excluded from active Planner lookups and are not changed when an associated review is completed.
- Nothing is auto-completed, and no overdue item is silently moved to today or tomorrow.

### Phase 4 verification

- `npm test`: **all seven suites passed**, including `tests/run-phase4-operations.mjs`.
- Phase 4 tests cover assigned-priority ordering, workload-date selection, avoiding double-counting linked reviews, invalid-date handling, Today backlog / saved-session / Ritual rendering, overdue Planner visibility across week navigation, Recovery history rendering, archived-task exclusion and workload-aware review deferral source paths.
- `node --check` for all application JavaScript modules, test scripts and the service worker: **passed**.
- CSS parser validation with `tinycss2`: **passed with zero parse errors across 712 top-level rules**; no browser layout run is claimed.
- JSON syntax validation for `package.json` and `manifest.webmanifest`: **passed**.
- ZIP archive integrity: **passed with `unzip -t`** after packaging.

### Phase 4 limitations and validation gates

- Workload suggestions count open tasks and unplanned reviews, then compare minutes from explicit time blocks. They cannot estimate effort for flexible tasks with no duration, and they do not impose an assumed daily capacity.
- A configurable daily study-time target is not present in Settings; Today shows actual saved duration and saved Ritual priorities instead of fabricating a target or progress percentage. This belongs in the later Settings / personalization phase.
- The recommendation is a transparent heuristic, not an optimizer or prediction. It is never applied without the user's confirmation.
- Real-browser and physical-device testing, real multi-tab transactions, screen-reader validation, formal WCAG 2.2 AA contrast checks, performance profiling and security testing remain unverified in this environment. Chromium previously failed to complete startup, so no visual browser pass is claimed.

See `PHASE-4-OPERATIONS.md` for the detailed change inventory and data / behavior boundaries.

### Phase 5 verification record

- `npm test`: passed all eight suites (`run-db-tests`, smoke, feature tests, connected workflows, Phase 3 Learning, Phase 4 operations, Phase 5 analytics, and build assertions). The persistence suite prints expected warning traces while intentionally simulating unavailable / blocked IndexedDB cases; its assertions pass.
- `node --check`: passed for every JavaScript module and `.mjs` test file, plus `sw.js`.
- `manifest.webmanifest` and `package.json`: parsed successfully as JSON.
- `assets/css/app.css`: parsed successfully with `tinycss2` 1.5.1; no parse errors.
- At the Phase 5 release, app version, package version, manifest title and service-worker cache identified 3.4.0; Phase 6 updates and rechecks those identifiers as 3.4.1.
- A headless Chromium invocation against a local HTTP server did not complete before timeout and emitted environment DBus / zygote errors. This is recorded as a failed browser-test attempt; no visual or interaction QA is claimed from it.
- ZIP archive integrity is verified after packaging.
