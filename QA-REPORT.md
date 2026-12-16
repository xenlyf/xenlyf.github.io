# XENLYF 2.8.2 — QA report

**Build:** 2.8.2  
**Architecture:** Static HTML/CSS/JavaScript PWA with IndexedDB-first local storage.  
**Storage schema:** 6 (no schema increment in this release).

## Changes in this release

- Added three chapter lecture-count modes: **Known total**, **Unknown for now**, and **Flexible / no fixed total**. Existing positive numeric totals migrate as Known total; older zero or missing totals migrate as Unknown for now.
- Chapter creation/editing and first-run onboarding expose the same three modes. The planned-total input is shown and validated only for Known total.
- Unknown and Flexible chapters continue to store lectures, completion status, recall and question-practice history without creating a misleading coverage denominator. When a user later changes the mode to Known total, existing lecture records remain linked to the chapter.
- Subject coverage, the Today Progress snapshot and exam course-coverage summaries use only completed lecture records from Known total chapters. Exam-specific syllabus mapping remains an independent measure.
- Removed duplicate daily mini-statistics from Today. Today stays focused on actions, due reviews and upcoming exams; the Progress snapshot is the single location for progress metrics.
- Updated Guide & Help, README and in-app Learning explanations for the three modes and the single-statistics-area design.
- Updated the HTML title, manifest name, visible app version, package version and service-worker cache to 2.8.2.

## Navigation icon fix

- Learning uses a graduation-cap icon. Guide & Help uses a distinct clipboard/manual icon in both the sidebar and top bar.
- Added tests that compare the generated SVG artwork and assert the correct icon bindings in the rendered navigation.
- Bumped the service-worker cache to v2.8.2 so existing deployed clients fetch the changed JavaScript.

## Automated verification

`npm test` runs two checks:

1. `tests/run-smoke.mjs` validates application data normalisation, legacy migration, Known / Unknown / Flexible mode labels, preservation of lecture records, known-total-only coverage calculations, and the Today snapshot rendering.
2. `tests/check-build.mjs` checks app shell assets, manifest and service-worker version metadata, guide/help wording, onboarding count-mode controls, and the CSS hooks used by the dashboard and learning interface.

**Result:** both automated test commands passed in the build environment. JavaScript is parsed and imported by the Node smoke suite. The ZIP archive is tested with `unzip -t` after packaging.

## Not verified in this environment

- Live browser click-through of the chapter-count select and conditional total field.
- Real IndexedDB persistence through a browser restart on desktop and mobile.
- Production HTTPS service-worker installation and offline reload after deployment.
- Screen-reader and full WCAG audit.

Automated tests verify the state and rendered markup, but they do not replace these deployed-browser checks.

## Data compatibility and safe use

No storage-schema change is required. Older chapters with a positive `totalLectures` value remain **Known total**. Older chapters with a missing or zero total become **Unknown for now**, not Flexible, because the app cannot infer that the user intended an open-ended learning model. A user can change any chapter to Flexible explicitly. No lecture, recall, review, practice, exam mapping or note records are removed by switching lecture-count mode.

Export a JSON backup before replacing deployed files. Preserve the existing `xenlyf.github.io` origin and do not clear browser site data during the update.

## 2.8.2 viewport and fullscreen-resize fix

- Added dynamic viewport measurement and re-synchronisation after `fullscreenchange`, `resize`, `orientationchange`, `pageshow`, and `visualViewport.resize`.
- Desktop and mobile header breakpoints now prevent the search field, date and action buttons from exceeding the available width.
- The sidebar now scrolls within the available viewport height when the browser exits fullscreen into a shorter window.
- App shell and main content use min-width constraints and dynamic viewport sizing; horizontal data tables retain their own scroll containers.
- Automated checks assert the viewport listeners, CSS fallback and responsive header rules.
- Chromium layout smoke test: rendered the production navigation shell with the production stylesheet at 11 viewport sizes (1600×900 down to 320×640). No document/body horizontal overflow was found; the top-bar search/help/settings controls stayed inside the viewport and the sidebar height stayed within the available height.
- Chromium headless Fullscreen API enter/exit was exercised with the production `setMenuOpen` and `syncViewportLayout` event-handler block; no page errors occurred. The headless browser retains the same dimensions through fullscreen enter/exit, so follow-up viewport changes to 900×620 and 390×740 were used to verify the post-exit desktop and mobile layouts.
- A real operating-system F11 transition with the user’s browser chrome and display scaling remains unverified; verify once on the deployed device.
