# XENLYF — Phase 1 source audit register (3.3.6)

## Audit boundary

Reviewed the 27-file source package and its existing test coverage. This is a source-level audit and a targeted data-integrity remediation. It is not a completed end-user browser QA cycle, full penetration test, WCAG certification, or exhaustive pixel-by-pixel UX review.

## Architecture inventory

| Area | Files / evidence inspected | Audit observations |
|---|---|---|
| App shell / policy | `index.html`, `manifest.webmanifest` | Static PWA entry point and same-origin CSP. Version metadata updated to 3.3.6. |
| Application coordination | `assets/js/app.js` | Navigation, action handlers, import / export, deletion flows and cross-feature operations. Fixed learning-record deletion cleanup and backup import size / retry behavior. |
| Domain model | `assets/js/data.js` | Default state, normalization, FSRS-7, review queues, dates, Planner scheduling, recovery and relationship helpers. Added stricter critical relationship normalization and deletion detachment. |
| Persistence | `assets/js/db.js` | IndexedDB primary store, localStorage fallback, serialized saves, revision checks and reset marker behavior. Fixed active-tab revision advancement after successful write. |
| UI primitives | `assets/js/ui.js` | Shared dialogs, controls, focus behavior and notifications. Existing 3.3.5 modal focus management retained. |
| Page rendering | `assets/js/views.js` | Dashboard and workspace views, Guide / Help, Settings, navigation and user-facing copy. Updated import validation guidance and visible release version. |
| Styling | `assets/css/app.css` | Theme tokens, responsive layout and component styles. Full visual redesign and device-level overflow checks are deferred. |
| Offline / install | `sw.js` | Versioned cache-first shell; cache identifier bumped to 3.3.6. Deployment behavior not browser-verified. |
| Automated checks | `tests/*.mjs`, `package.json` | Five-suite command and source-level assertions. No separate bundler / compilation pipeline. |
| User / developer docs | `README.md`, `CHANGELOG.md`, `QA-REPORT.md` | Updated backup limitations, data-safety behavior, release notes and test caveats. |

## Findings addressed in Phase 1

| Severity | Finding | Resolution | Regression evidence |
|---|---|---|---|
| Critical | Second save from the same tab could be rejected using a stale revision token. | Advance the observed timestamp / source after a successful IndexedDB save. | Added two-consecutive-saves-without-reload assertion to DB tests. |
| High | Deleted Learning entities could leave orphaned Planner / session / timer links. | Detach invalid references while preserving task and session history. | Smoke tests cover chapter / lecture / review deletion detachment and history preservation. |
| High | Imported records could retain malformed critical relationships or prerequisite cycles. | Normalize / validate chapter, lecture, prerequisite, exam, practice, task and session references. | Smoke tests cover invalid subject / chapter / lecture references, cycle and string-boolean cases. |
| Medium | Oversized JSON imports could consume excessive memory and failures could leave a stale file selection. | Originally rejected files over 20 MB; this interim cap was removed in 3.4.3 with worker validation and save-before-apply restore. | Source assertion and manual source review; browser upload testing remains outstanding. |

## Residual audit checklist

| Item | Status | Follow-up |
|---|---|---|
| All high-impact source-level persistence defects discovered in this pass | Addressed in known paths | Real IndexedDB and browser concurrency testing still required. |
| Every individual button / form / modal interaction | Not exhaustively verified | Complete interaction inventory and browser walkthrough. |
| Every field in every imported collection | Partially validated | Define a formal versioned schema and complete field-by-field constraints. |
| Backup / restore on large, real-world datasets | Not browser-tested | Test representative exports, malformed files, 20 MB boundary and storage pressure. Resolved in 3.4.3: imports no longer have a fixed 20 MB cap; device memory and storage quota remain practical constraints. |
| Responsive visual QA | Not device-tested | Verify desktop, tablet and phone layouts, overflow and touch targets. |
| Screen-reader / WCAG 2.2 AA validation | Not completed | Manual NVDA / VoiceOver and contrast / keyboard audit. |
| Security / XSS / CSP review | Initial source inspection only | Perform threat-model-driven security review and adversarial input tests. |
| Performance / memory profiling | Not measured | Lighthouse, Core Web Vitals and profiling on representative devices. |
| Service-worker update / offline deployment | Not browser-tested | Test install, update, offline launch and stale-cache recovery on deployment. |

## Phase 1 exit criteria

- [x] Map the main project modules and persistence architecture.
- [x] Run the existing five-suite regression baseline and post-change suite.
- [x] Fix the discovered active-tab save revision defect.
- [x] Fix orphaned Learning references on subject / chapter / lecture deletion.
- [x] Strengthen normalization for critical imported workspace relationships.
- [x] Bound JSON import size and explain replacement behavior.
- [x] Update app / cache version and documentation.
- [ ] Complete real-browser / real-device regression and accessibility checks.
- [ ] Complete field-by-field schema and security review.

Phase 1's source audit and targeted data-integrity implementation are delivered. The unchecked items are explicit validation gates before production sign-off; they should not be represented as passed.
