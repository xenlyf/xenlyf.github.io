# XENLYF 2.0 — QA report

**Build:** 2.0.1  
**Verification date:** 15 December 2026

## Results

| Area | Result | Verification |
|---|---|---|
| JavaScript syntax | Pass | `node --check` on all application modules, service worker, and test scripts |
| Core data helpers | Pass | Node smoke tests for schema defaults, subject statistics, coverage, recall counts, question counts, review intervals, due / upcoming reviews, timer math, normalization, and duplicate-ID rejection |
| App page rendering | Pass | The original nine workspace routes rendered with a page heading in the browser rendering harness; the new Guide page was dynamically rendered and content-checked by the updated Node build test |
| Onboarding profile | Pass | Saved profile name, focus, and starting theme from the first-run setup step |
| Learning workflow | Pass | Created subject, chapter, lecture; completed lecture; recorded recall and scheduled review; recorded question practice |
| Review workflow | Pass | Completed due review and checked follow-up scheduling |
| Study timer | Pass | Started and stopped timer; verified saved session record with subject / chapter / lecture association; manual session entry and linked history verified |
| Planner | Pass | Created and completed a dated planner task; weekly outcome workflow exercised |
| Exams and tests | Pass | Created exam and practice-test result |
| Ritual and vision | Pass | Saved daily reflection, habit log, vision item, progress note, and behaviour observation |
| Problem solving | Pass | Created and saved a problem investigation; edited / saved personal “when I mess up” script |
| Command Centre | Pass | Created a pillar goal and recorded milestones / action activity |
| JSON backup | Pass | Export download triggered; valid backup imported and restored in the test harness |
| Invalid backup | Pass | Malformed backup rejected without replacing current data |
| Interface reset | Pass | UI reset retained workspace records |
| Themes and navigation | Pass | Theme change persisted in the test harness; desktop/mobile navigation rendered |
| Responsive layout | Pass | Desktop and 390px mobile screenshots inspected; no horizontal overflow in either viewport; mobile More drawer opened, navigated, closed, and active state stayed synchronised |
| Guide & help | Pass | New Guide page rendered through the application view renderer; top-bar, sidebar, Planner, Settings, and onboarding entry points checked; daily / weekly workflows and feature boundaries verified in generated markup |
| PWA files | Pass | Manifest JSON parsed; service-worker JavaScript syntax checked; app-shell references checked by build validation; cache version bumped to 2.0.1 |

## Test method and limits

The verification used Node-based unit / smoke tests and browser-rendered interaction tests. Browser interaction tests used a controlled in-memory IndexedDB test double, so the tests validate UI workflows, form handling, state mutations, backup / restore logic, and error handling, but **do not establish real IndexedDB persistence across a physical browser restart**. The live browser origin was restricted in the test environment, so service-worker installation and real offline reload were not verified end-to-end under HTTPS. The manifest and service-worker assets were checked statically.

No production deployment to GitHub Pages was performed. No accessibility audit using a dedicated screen reader or automated WCAG scanner was performed. Responsive checks covered desktop and a 390px mobile viewport, not every device size.

## Known limitations

1. **Local-only storage:** records belong to one browser profile and deployed origin. Export backups before clearing browser data or moving to another device / origin.
2. **Reminder model:** due-review notifications are evaluated when the app opens, not scheduled as guaranteed background alerts.
3. **Review intervals:** the due-date suggestion is a simple fixed mapping (1 / 3 / 7 days) driven by self-reported recall quality, not a personalized learning algorithm.
4. **Import validation:** the importer validates top-level structure, record object shape, and duplicate IDs within collections. It is not a complete semantic consistency checker for hand-edited JSON references.
5. **Vision assets:** image / visual references are URLs; local file uploads are not included.
6. **Browser support:** IndexedDB, notifications, installation prompts, and service workers vary by browser. The service worker requires HTTPS or localhost.

## Source alignment

The problem-investigation flow is derived from the uploaded problem-solving template: behaviour, trigger, repetition, prevention, long-term effect, replacement action, and incentive. The UI adds checks for long-term practicality and feasibility. The “when I mess up” script preserves the supplied non-punitive, evidence-first framing. The Command Centre includes the three motivational needs—autonomy, competence, and relatedness—shown in the Attack Mode reference diagram.


## In-app Guide & Help update

The application now includes a dedicated Guide & help page. It is reachable from the persistent top-bar help button, the sidebar, Settings, and the Planner header. The guide documents initial setup, each major workspace area, the daily and weekly operating loops, how to use the common controls, and product boundaries (for example, Planner outcomes are not automatically completed by their tasks, recurring tasks advance when marked complete, review intervals are simple rules rather than AI, and data remains local).

The Guide page is covered by the updated build-content and dynamic view-render checks. The top-bar and sidebar links use the app’s existing delegated page-navigation handler. This addition does not change the underlying data schema or existing stored records. The guide page was not re-tested through a live browser automation session in this update.
