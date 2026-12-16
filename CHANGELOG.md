# Changelog

## 3.3.4 — Missed task and review recovery

- Added a dedicated Recovery workspace for incomplete Planner tasks whose dates have passed and retrieval reviews that remain overdue.
- Added explicit task recovery actions: reschedule to today or a future date (with optional conflict-checked time block), split into 2–10 smaller one-off tasks while retaining the parent record, or intentionally skip with a required reason.
- Added review recovery actions: complete the retrieval now and record recall quality, or move the review to a chosen future date without marking it complete. Manual deferrals respect the next linked exam boundary; if no future date fits, XENLYF directs the user to review now.
- Linked a deferred review's Planner block to its new date; if the old time conflicts, the time block is cleared with an explanatory note.
- Kept recovery history visible for skipped and split parent tasks; closed tasks are excluded from active Today / Planner views and weekly planning counts.
- Added a Today shortcut when overdue tasks or reviews exist, plus guide and Help coverage explaining recovery priorities, preserved history, and why missed work is never auto-completed or automatically rolled forward.
- Added automated tests for overdue queue filtering, recovery rendering, route availability, action wiring and service-worker versioning. No storage-schema migration is required.

## 3.3.3 — Reliable sidebar state and section navigation

- Made sidebar toggle visibility state-driven: when the sidebar is open, only the close control inside it is shown; the top-bar toggle is hidden and removed from keyboard navigation. When the sidebar is closed, the top-bar opener is available.
- Kept the sidebar vertically scrollable while clipping horizontal overflow and suppressing horizontal scrollbar rendering.
- Made section navigation reset the document, main area and page-content scroll positions immediately and again after the next layout frame, overriding smooth-scroll restoration for that transition.
- Retained the top-bar live local clock (hours, minutes and seconds) in place of the repeated date; the date remains in Today.
- Updated app and service-worker cache versions to 3.3.3. No data migration is required.

## 3.3.2 — Navigation and top-bar refinements

- Replaced the redundant top-bar date with a live local clock that updates every second and includes seconds.
- Moved the desktop sidebar close control into the sidebar. The top-bar toggle is shown only while the desktop sidebar is collapsed; on mobile it remains available to open the drawer and is hidden while the drawer is open.
- Prevented horizontal overflow in the sidebar so it no longer shows a bottom horizontal scrollbar.
- Reset the page and content scroll positions after section navigation so every section opens at the top.
- Bumped application and service-worker cache metadata to 3.3.2; no data migration is required.

## 3.3.1 — Expanded study method guide

- Reworked **How to study effectively** so learning can start from prerequisite repair, a worked example, prescribed reading, a diagram or a lecture—not only video watching.
- Added distinct study approaches for Mathematics, Physics, Physical / Inorganic / Organic Chemistry, Biology and English.
- Added a six-step question-solving loop: independent attempt, gap diagnosis, explanation study, solution reconstruction, transfer practice and delayed retry.
- Added four flexible examination-preparation phases and corrected the sample to a realistic 60-minute focused study block, with an explicit note that a 60-minute source video can take longer to study actively.
- Refined research wording: practice testing and spaced practice are strongly supported; self-explanation, worked examples and interleaving are context-dependent; passive video watching is not presented as a technique ranked by Dunlosky et al.
- Updated the README, Guide tests, app version and service-worker cache so deployed clients receive the revised guide.

## 3.3.0 — Reliable records, connected workflows and actionable feedback

- Improved local persistence with immutable snapshots, serial saves, timestamped fallback recovery, and explicit save-failure handling instead of silently replacing unreadable data with an empty workspace.
- Connected Planner tasks to Learning and Study Time. Linked sessions retain their source task; task-to-lecture completion remains explicitly opt-in.
- Connected scheduled Reviews to Planner tasks. Review-linked tasks complete only after retrieval is rated and are excluded from task-start notifications.
- Restored and tested the Record Practice action, added mistake classification and correction notes, and added retry records that preserve original attempts.
- Added useful descriptive feedback: common mistake categories, repeated chapter-level patterns, recent solve-rate trends, retry outcomes, and due-retry suggestions.
- Updated Guide & Help with a dedicated Connected workflows & reliable records section and added it to the in-app table of contents / help menu.
- No destructive data migration; existing records remain compatible.

## 3.2.0 — Reliable records, connected workflows and actionable feedback

- Improved local persistence: saves are immutable snapshots in a serial queue; IndexedDB is primary with a timestamped localStorage fallback; if both stores fail or existing data is unreadable, XENLYF reports the problem instead of silently presenting a blank workspace. Fallback use is visibly disclosed.
- Connected Planner tasks to Study Time: task links prefill subject/chapter/lecture and retain the source task in saved timer/manual sessions. The session history shows the source task title. Changing timer learning links clears the source-task association.
- Added an explicit per-task option to mark a linked lecture complete when that task is completed. It is off by default; when enabled, completing the task updates the lecture and schedules initial reviews.
- Connected scheduled reviews to Planner: reviews can be reserved as linked tasks, cannot be completed by a generic checkbox, and become complete only after the retrieval form is submitted with a rating. Review tasks remain excluded from task-start notifications.
- Fixed and verified the Record Practice route; added follow-up retry records that preserve the original attempt, plus chapter-level mistake patterns, recent solve-rate trends, retry outcomes and a due-retry next-action suggestion.
- Corrected Today’s task controls so review-linked tasks launch the retrieval form rather than showing a generic completion checkbox.
- Added connected-workflow tests covering task-to-session provenance, review-to-task completion rules, task-linked lecture completion configuration, practice routes and feedback render output.
- No destructive storage migration. New record properties are optional and legacy records remain readable.

## 3.0.0 — Reliable practice records and connected workflows

- Fixed the missing `practiceForm()` action used by both the Learning page and lecture action menu. Added validated create/edit/delete question-practice records with subject, chapter and lecture links, set name, attempted/solved/remaining counts, mistake classification, correction, notes and optional retry date.
- Added Learning feedback summaries for commonly recorded mistake categories and practice records whose retry date is due. The interface labels these as recorded evidence, not diagnoses.
- Connected Planner tasks to optional subject, chapter and lecture records. A linked task can open Study Time with those links prefilled; starting the timer remains an explicit user action.
- Added optional chapter prerequisites within a subject, with self-reference and cycle validation. Existing learning history is untouched.
- Updated Guide & Help and README to explain these workflows and their limitations.
- No storage schema bump: new properties are optional and legacy records remain readable.

## 2.9.2 — Consistent minimal sidebar control

- Replaced the changing hamburger / X sidebar symbols with one minimal panel/sidebar glyph. The same icon appears on the desktop toggle and the in-drawer mobile close control.
- Ensured only one sidebar control is visible at a time on mobile: top bar while closed, in-drawer while open. Desktop uses the top-bar toggle only.
- Updated Guide & Help navigation instructions, version metadata and the service-worker cache. No data model or storage migration.

# Changelog

## 3.3.4 — Missed task and review recovery

- Added a dedicated Recovery workspace for incomplete Planner tasks whose dates have passed and retrieval reviews that remain overdue.
- Added explicit task recovery actions: reschedule to today or a future date (with optional conflict-checked time block), split into 2–10 smaller one-off tasks while retaining the parent record, or intentionally skip with a required reason.
- Added review recovery actions: complete the retrieval now and record recall quality, or move the review to a chosen future date without marking it complete. Manual deferrals respect the next linked exam boundary; if no future date fits, XENLYF directs the user to review now.
- Linked a deferred review's Planner block to its new date; if the old time conflicts, the time block is cleared with an explanatory note.
- Kept recovery history visible for skipped and split parent tasks; closed tasks are excluded from active Today / Planner views and weekly planning counts.
- Added a Today shortcut when overdue tasks or reviews exist, plus guide and Help coverage explaining recovery priorities, preserved history, and why missed work is never auto-completed or automatically rolled forward.
- Added automated tests for overdue queue filtering, recovery rendering, route availability, action wiring and service-worker versioning. No storage-schema migration is required.

## 2.9.1 — Study method guide

- Added **How to study effectively** to Guide & help and its table of contents: previewing, active watching, note-taking, understanding, same-day recall, spaced retrieval, question practice, avoiding the illusion of learning, a sample 60-minute lecture cycle, how each step maps to XENLYF features, and the limits of the evidence.

## 2.9.0 — Task reminders, simpler onboarding, help contents

- **Mobile sidebar:** the open drawer now shows exactly one close control (the ✕ inside the drawer). The top-bar hamburger is hidden while the drawer is open; the dark backdrop still closes it by tapping outside.
- **Task reminders:** replaced the daily "reviews due" notification. Planner tasks with a start time are reminded once, 5 minutes, 10 minutes or a custom 1–180 minutes before the block starts. Reviews, tasks without a start time and completed tasks are never reminded. Reminders are de-duplicated per task and start time, use the service worker for notifications where available, and fall back to an in-app message if permission is denied. They run while the app is open.
- **Onboarding:** shorter screens with minimal text. The Current Focus field is removed from onboarding and from the profile form. An existing stored focus value is left untouched in the data, so no data is lost.
- **Guide & Help:** new "How the review system works" section (sequence, ratings, FSRS-7 stability/difficulty/retrievability, intervals, exam boundary, daily capacity, overdue handling) and a "Task reminders" section. Added a table of contents at the top of Guide & help and a Help contents menu from the top-bar help button.
- Settings migration: `reminderLeadMinutes` (default 10) and `remindedTasks` are added safely; the old `lastReminderDate` is ignored. No schema increment.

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

## 3.3.4 — Missed task and review recovery

- Added a dedicated Recovery workspace for incomplete Planner tasks whose dates have passed and retrieval reviews that remain overdue.
- Added explicit task recovery actions: reschedule to today or a future date (with optional conflict-checked time block), split into 2–10 smaller one-off tasks while retaining the parent record, or intentionally skip with a required reason.
- Added review recovery actions: complete the retrieval now and record recall quality, or move the review to a chosen future date without marking it complete. Manual deferrals respect the next linked exam boundary; if no future date fits, XENLYF directs the user to review now.
- Linked a deferred review's Planner block to its new date; if the old time conflicts, the time block is cleared with an explanatory note.
- Kept recovery history visible for skipped and split parent tasks; closed tasks are excluded from active Today / Planner views and weekly planning counts.
- Added a Today shortcut when overdue tasks or reviews exist, plus guide and Help coverage explaining recovery priorities, preserved history, and why missed work is never auto-completed or automatically rolled forward.
- Added automated tests for overdue queue filtering, recovery rendering, route availability, action wiring and service-worker versioning. No storage-schema migration is required.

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
