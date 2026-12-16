# Changelog

## 2.8.2 — Distinct Guide & Help navigation icon

- Replaced the Guide & Help question-mark icon with a dedicated clipboard/manual icon in the sidebar and top bar. Learning keeps the graduation-cap icon.
- Added automated checks that both icon names resolve to distinct SVG artwork and appear in the rendered navigation.
- Bumped the service-worker cache and application version to ensure deployed clients fetch the corrected icon.


## 2.8.0 — Flexible chapter lecture counts and a single Today statistics area

- Added **Known total**, **Unknown for now**, and **Flexible / no fixed total** modes to chapter creation and editing, plus the first-chapter onboarding step.
- The planned lecture-count input is shown only for Known total and must be a positive whole number. Existing lecture records remain attached when a chapter's count mode changes.
- Unknown and Flexible chapters show recorded and completed lecture counts without a false percentage. Subject coverage, Today learning coverage, and exam course-coverage summaries use only Known total chapters.
- Removed the duplicated daily mini-statistics from Today. The daily view focuses on tasks, reviews and deadlines; the Progress snapshot is the single statistics area.
- Added clearer Today copy, mode-specific chapter labels, and improved CSS for the evidence note and lecture-count tags.
- Expanded tests for all three modes, legacy zero-total migration, coverage calculations, onboarding controls and the no-duplicate-statistics dashboard.
- Updated Guide & Help, README, QA report, visible app version, manifest, package metadata and service-worker cache.


## 2.7.1 — Academic stage reordering fix

- Replaced the generic delegated reorder action with dedicated click handlers bound directly to each stage management modal.
- Added a pure reorder helper with bounds checks and consecutive order values.
- Added distinct directional affordances: the up icon is rotated, controls have titles and accessible labels, and unavailable moves are disabled.
- Added automated tests for upward/downward movement, edge boundaries, missing IDs, stable ordering and non-mutation.

## 2.7.0 — Simpler Command Centre, navigation icons and refined themes

- Simplified Command Centre to three compact pillars: Wealth, Strength and Intelligence.
- Removed the large motivation-check panel and reduced the amount of introductory copy.
- Made goal details expandable so descriptions, target dates, numeric progress and milestone checkboxes remain available without cluttering the default view.
- Kept pillar actions linked to Planner and retained goal creation, editing and milestone completion.
- Replaced sidebar controls with a standard hamburger menu icon.
- Distinguished Learning (graduation cap) from Guide & Help (question mark in a circle).
- Refined all six themes with clearer surface hierarchy, distinct accents and status colours, and accessible button foregrounds.
- Expanded automated contrast tests to cover active navigation, status labels and destructive buttons.
- Updated documentation, package metadata, manifest, visible app version and service-worker cache to 2.7.0.

## 2.6.0 — Unified reflection workspace and clearer statistics

- Removed observation capture and recent data drops from Ritual & Vision. That page now focuses on daily direction, routines, principles, reflection and long-term vision.
- Made Problem Solving the single home for observations and investigations. Updated Guide & Help to explain where each record belongs.
- Replaced the bottom dashboard stat trio with an evidence-led six-card snapshot: lecture coverage, recall rating distribution, question practice, study consistency, weekly execution and exam syllabus mapping.
- Added explicit date windows and explanatory notes to reduce misleading interpretation. Recall grades are shown as a distribution instead of an average; learning coverage is not labelled mastery; exam mapping is not presented as readiness.
- Enhanced Study Time analytics with active days, session count, average duration per active day and week-over-week study-time change when prior data exists.
- Updated docs, package metadata, manifest, visible app version and service-worker cache to 2.6.0.

## 2.5.0 — Step-by-step onboarding

- Replaced the single-page first-run setup with a six-screen guided sequence: welcome, profile, subjects, user-defined academic stages, first chapter, and finish.
- Added a visible six-step progress indicator, Back and Continue controls, optional-step skipping, and a whole-setup skip action.
- Each completed step is saved immediately. Closing the wizard preserves the last completed step; an unfinished first-run wizard resumes on a later app launch.
- Kept setup intentionally incremental: users can create subjects and stages without entering an entire syllabus, and may add only one optional starting chapter.
- Added a PCMB + English starter list as an editable suggestion, not a locked template. Existing subjects/stages are retained and duplicates are ignored.
- Added Start guided setup / Run guided setup again entry points in Guide & Help and Settings.
- Updated onboarding progress fields in the local UI state, including validation and migration-safe defaults.
- Updated the in-app Guide & Help, README, QA report, page title, manifest, package version, visible application version and service-worker cache to 2.5.0.

## 2.4.0 — User-defined stages and general reflection tools

- Replaced the fixed academic-stage menu with user-defined stages. Users can create, rename, reorder, and delete their own stages; new workspaces start without preset stages.
- Added validation for blank / duplicate stage names, and safe deletion that leaves chapter and lecture history intact while setting affected chapters to **Stage not set**.
- Added migration that preserves academic-stage labels in older backups as editable stage records.
- Kept stage assignment separate from exam mapping and updated the Cross-Exam Matrix, chapter form, empty-state guidance, and in-app Guide & Help.
- Generalised Data Drops so they accept short factual observations from any area of life, with optional context and interpretation fields and broader examples.
- Added behaviour-focused Problem Solving worked examples covering repeatedly stopping after starting work, feeling unhappy / dissatisfied, and delaying an important action. Updated labels to distinguish evidence from assumptions.
- Updated README, QA report, app title, manifest, package version, visible app version, and service-worker cache.

## 2.3.0 — Academic stages, sidebar controls, and weekly plan reuse

- Added first-class chapter academic stages: Foundation, Class 9–10, Class 11, and Class 12.
- Added stage-aware filtering to the Cross-Exam Syllabus Matrix and nested collapsible groups by subject and stage in Chapter View.
- Updated desktop and mobile sidebar controls to use a Notion-style sidebar icon. The header and in-drawer controls both toggle the sidebar; the mobile backdrop and Escape key close it.
- Added “Repeat week next week” to Planner. It makes a one-time copy of one-off tasks as incomplete tasks, skips existing recurrence series and duplicates, preserves non-conflicting time blocks, and does not copy weekly outcomes.
- Replaced Problem Solving examples with student preparation scenarios, including Maths prerequisite gaps, solution-checking habits, and independent question practice.
- Updated the PWA shell cache and displayed version to 2.3.0.

# Changelog

## 2.2.0 — Cross-exam syllabus matrix

- Added a Cross-exam Syllabus Matrix to Learning. Canonical chapters can be linked to multiple examinations without creating duplicate learning records.
- Added independent 0–100% exam-specific preparation progress and per-link notes for each chapter/exam connection.
- Added mapping, editing, and unlinking workflows with validation that each exam tracks the chapter’s learning subject.
- Added backup validation and storage-schema migration for chapter-to-exam mapping records. Existing workspaces and older backups default to an empty mapping collection.
- Updated the in-app Guide to explain the matrix, the difference between general lecture completion and exam-specific preparation, and how learning areas can represent combined exam papers.
- Updated PWA cache and app version to 2.2.0.

## 2.1.0 — Daily operations, adaptive reviews, and usability

- Added in-context worked examples for daily rituals, behavioural observations, long-term goals in each life pillar, recent data drops, and complete problem investigations.
- Removed named references to the source course / framework from the Command Centre and product documentation. The Command Centre keeps practical motivation prompts without promoting the source name.
- Added task time blocks with start / end times, duration display, chronological ordering, overlap validation, and a next-free-slot suggestion using a selectable block length.
- Expanded recurrence settings: daily, weekly, weekdays, selected weekdays, monthly, every-N intervals, selected weekdays, stop date, and maximum occurrence count. The next occurrence is generated when the current task is completed; conflicts clear the generated time block and explain the change.
- Replaced fixed review intervals with FSRS-7 calculations using published default parameters and a 90% target retrievability. New lecture completion schedules same-day and next-day retrieval checks, then one adaptive future review at a time.
- Added review queue balancing: recent learning receives first access to a date, older adaptive work is deferred when the configurable daily capacity is reached, and adaptive reviews remain before the nearest linked exam.
- Fixed mobile drawer closing with a persistent accessible close button, backdrop dismissal, top-menu toggle, and Escape key support.
- The app now opens Today after refresh or restart while retaining stored records.
- Improved theme text contrast and added automated contrast checks for all six themes.
- Updated the in-app Guide, README, and QA report to reflect the actual behaviours and limitations.
- No storage schema change is required for existing workspaces.


## 2.8.2 — Fullscreen exit and responsive viewport fix

- Added dynamic viewport-height synchronisation for browser fullscreen changes, window resize, orientation changes, page restoration, and VisualViewport resize events.
- Sidebar height and scrolling now adapt when the browser window becomes shorter after leaving fullscreen.
- Reworked the desktop header at narrower window sizes: redundant breadcrumb/date text is hidden, the search field can shrink, and action buttons remain visible rather than being clipped.
- Added mobile header sizing rules so the search field and actions fit without horizontal cropping.
- Constrained the app shell and main content to the available width while keeping wide data tables horizontally scrollable inside their own containers.
- No storage-schema change; user data remains compatible.
