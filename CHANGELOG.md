## 3.4.14 — Study timer break tracking

- Pausing a running timer starts a live break clock. Resuming closes and records that break; leaving the app while paused does not stop the break clock.
- The timer shows the current break, completed break count and cumulative time away. Each saved timer session retains individual break start/end/duration records and total away time.
- Paused sessions can now be stopped and saved without resuming first. Discard clears both focus time and the unsaved break history.
- Focused duration remains the only duration counted in Study Time analytics and targets. Breaks are shown separately in recent session history and are never added to focused study time.
- Older sessions and workspaces normalize safely with zero breaks. No database schema change, destructive migration or user-data reset.

## 3.4.13 — Study Time subject / chapter / lecture selector filtering

- Study Time timer chapter options now show only chapters belonging to the selected subject. Lecture options now show only lectures from the selected chapter, or from the selected subject when no chapter is chosen.
- Selecting a chapter resolves its owning subject; changing a subject clears incompatible chapter and lecture links. Stale or invalid saved links are not displayed as valid choices.
- Applied the same cascading selector behavior to manually added Study Time sessions, not only the focus timer.
- Added regression coverage for subject-scoped chapters, chapter-scoped lectures, subject-only lecture filtering, inferred parent relationships and stale IDs.
- Bumped the app and service-worker cache version. No database schema change, data migration or user-data reset.

## 3.4.12 — Connected lecture preparation and study-time workflow

- Fixed Learning priorities so only chapters with zero lecture records receive “Add first lecture”; chapters with existing records now show the next incomplete lecture or an action to adjust the chapter count.
- Chapter counts now generate numbered lecture entries automatically for confirmed totals and optional rough estimates. Estimates can be edited later, remain explicitly approximate, and do not enter confirmed coverage percentages. Existing lecture records are never deleted when the estimate is reduced.
- Applied the same count/estimate behavior during first-run onboarding and idempotently backfill missing numbered entries for existing chapters on startup.
- Completing a lecture now opens a same-day preparation checkpoint: reread source notes, confirm consolidation, save concise consolidated notes, and write active-recall questions before reviews are scheduled. Prepared questions appear in review forms. Older completed lectures without a recorded checkpoint are marked as needing preparation the first time this workflow runs; their review history is preserved, but reviews cannot be scheduled or completed until preparation is recorded.
- Preparation is recorded as Active recall study time; completed reviews are automatically recorded as Revision sessions. Both are linked to the relevant subject, chapter and lecture where available.
- Made preparation/review duration validation atomic so an idle-time warning cannot partially mark a lecture prepared or a review complete.
- Removed the app version from the browser title, social preview title and installed-app manifest name. Social preview metadata remains descriptive and version-independent.
- No database schema migration, dependency, or local-data reset. Existing records are normalized and preserved.

## 3.4.11 — Stable Planner time-slot test

- Fixed a time-dependent Planner smoke test that used a hard-coded date in the past after the calendar advanced beyond it.
- The test now derives a date seven days ahead of the current test run, so it continues to validate the real 07:00–08:00 suggestion, conflict handling, and working-hour options without expiring.
- No Planner runtime behavior, database schema, or user data was changed.

## 3.4.10 — User-facing Guide and Study labels

- Replaced internal development phase labels in the Study Time analytics panel and Guide with descriptive labels that explain the content.
- Added regression checks to ensure the in-app Guide and Study Time page do not expose internal `Phase N` labels.
- No feature, data-model, or database changes.

## 3.4.5 — Notification centre and smarter reminders

- Added a persistent in-app notification centre in the top bar with unread count, mark-read, mark-all-read and clear-history actions. Up to 60 recent notices are retained locally and included in JSON backups.
- Improved timed Planner reminders: per-task tags prevent notifications replacing one another, the de-duplication key is persisted before display, and system notifications route to Planner when clicked.
- Added an optional once-per-day Planner briefing that summarizes active overdue and due-today tasks, while keeping the existing separate due-review digest.
- Added a test browser notification action; permission is requested only after an explicit user action. In-app notices remain available when system notifications are denied or unsupported.
- Notification checks now run on startup, periodic checks, tab visibility, window focus and network reconnection, with a single-flight guard against overlapping checks.
- Added service-worker notification-click handling that focuses an existing XENLYF window or opens the requested workspace page.
- No database schema increment or external service. Browser notifications still require a supported secure context and cannot be guaranteed while the browser is closed; there is no remote push server.

## 3.4.4 — Theme selection and palette cascade fix

- Fixed the root cause of non-working dark, Dracula, Catppuccin and AMOLED themes: a later `:root` design-token refresh had equal selector specificity and overrode the earlier theme palette declarations. Theme selectors now use `html[data-theme="…"]`, which correctly outranks the later `:root` defaults.
- Kept the System theme responsive to the operating-system color preference and refreshes it when that preference changes.
- Updated the browser/installed-app `theme-color` metadata to match the selected palette, including the effective System theme.
- Added build assertions that protect theme selector specificity and palette tokens from future CSS regressions.
- Bumped the application and service-worker cache version to 3.4.4. No data migration or runtime dependency was introduced.

## 3.4.3 — Scalable backup and restore

- Removed the fixed 20 MB JSON import ceiling. Large backups are read, parsed and normalized in a background module worker when supported.
- Restore now persists the fully validated candidate workspace before changing the in-memory app state. Failed validation, storage quota, database conflict or transaction failure leaves the current workspace active.
- Export JSON is serialized in bounded chunks. Browsers with the File System Access API stream directly to the selected file; other browsers use a chunked Blob fallback without a single giant intermediate JSON string.
- Added progress/status messaging, record counts in the replacement confirmation and regression tests for backups larger than 20 MB.
- Optimized prerequisite validation to use an ID map rather than repeatedly scanning the full chapter list.
- Database schema remains version 6; no external runtime dependency or data migration was introduced.

## 3.4.2 — Final quality, security and performance hardening

- Closed generated-page accessibility gaps on Study, Reviews, Ritual and Problem Solving screens (labels for visible fields and meaningful names for icon-only actions).
- Fixed backup Blob URL lifecycle: the download link is removed immediately, but its object URL is revoked after a 60-second grace period rather than synchronously after `.click()`.
- Optimized global search to filter and rank on raw searchable fields before formatting details for the top results. Preserved searchable metadata such as task dates, categories, review dates, subjects, and investigation context.
- Added `strict-origin-when-cross-origin` referrer policy.
- Added Phase 7 quality tests for 11 populated page routes plus shell, accessibility markup, injection-safe rendering, unsafe URL rejection, backup-size/restore guards, CSP / metadata parity, and 5,000-record analytics/search scale.

# Changelog

## 3.4.1 — Settings, global search and accessibility completion
- Added persisted date formats (system, DMY, MDY, ISO), 12 / 24-hour clock preferences and Monday / Sunday week boundaries. The chosen week boundary is shared by weekly views, targets, analytics and the Planner repeat-week action.
- Added optional daily and weekly study-time targets based only on saved session duration. Targets are visible in Today / Study, bounded to realistic minute ranges, and disabled at zero; no unsaved timer time is counted.
- Added an optional once-per-day due-review notification summary while XENLYF is open, using actual due reviews and browser notification permission. Existing timed Planner reminders remain separate. These are not background alarms or guaranteed push notifications.
- Expanded global search across Learning structure and resources, reviews, recall records, practice attempts, saved study sessions, practice-test results, Planner tasks, exams, long-term / weekly goals, reflections, routines, data drops and investigations. Search checks relevant notes, descriptions and record metadata; result actions open the corresponding workspace or record context.
- Added keyboard search access (Ctrl/Cmd+K and /), documented G-then-key navigation shortcuts, active-page semantics, screen-reader status announcements for shortcut guidance, accessible names for settings toggles, and consistent focus return to page content after navigation.
- Applied selected date / time formats across task and search result labels; the Reviews calendar and Planner repeat-week action now honor the configured first day of week.
- Updated the Guide, release checks and test coverage. Storage schema remains version 6; no data migration, new dependency, external API or cloud service is introduced.

## 3.4.0 — Evidence-led analytics and productivity intelligence
- Added pure, deterministic analytics for rolling study-time windows, immediately preceding-period comparison, active study days, daily series, subject allocation and activity allocation. Invalid dates and non-positive / non-finite saved durations are excluded from totals.
- Added planned-versus-actual time comparison for timed Planner tasks that have at least one saved study session explicitly linked to the task. Unmatched timed tasks are reported separately and are not treated as zero actual time.
- Added rolling 28-day task-completion trends with archived / skipped tasks excluded, and user-defined numeric or milestone goal progress without combining unlike units into a single score.
- Added 28-day practice and recall evidence, including attempted / solved counts, mistake categories and a distribution of Again / Hard / Good / Easy recall ratings. Lecture coverage remains based only on Known-total chapters.
- Added 90-day subject-level practice-test averages and first-to-latest percentage-point change. Trends appear only within each subject and are not normalized for differences in test difficulty.
- Added up to five explainable next-step recommendations based on overdue tasks, overdue reviews, upcoming Planner time overlaps, tasks due in the next three days, conservative weak-topic evidence, outstanding dated practice retries, upcoming exams and measurable goal deadlines. Nothing is automatically rescheduled or completed.
- Blank numeric goal values remain unmeasured, and only explicit boolean completion flags count toward task and milestone progress.
- Expanded the Study workspace and Guide documentation with analytics, limitations and evidence boundaries. Added a dedicated Phase 5 test suite for period boundaries, bad records, subject/activity allocation, plan/actual matching, execution rates, practice / recall outcomes, goal progress and recommendation rules.
- Updated app, package, manifest and service-worker cache identifiers to 3.4.0. Database schema remains version 6; no migration or new runtime dependency is required.

## 3.3.9 — Connected Today, Planner and Recovery operations
- Today now previews overdue tasks and reviews that need a decision, shows actual saved study sessions and duration, and surfaces the user's recorded daily Ritual intention and priorities. No numeric study target is invented where none is configured.
- Planner keeps an overdue-work summary visible independently of the selected week, so tasks dated before the displayed seven-day window are not hidden when navigating between weeks.
- Recovery orders missed tasks by assigned priority, then age. Each task receives an optional lighter-date hint based on existing open commitments, unplanned reviews and scheduled minutes.
- Rescheduling a missed task defaults to a lighter date in a seven-day window. The date and any retained time block remain editable; confirmation is always required and no task is moved automatically.
- Deferring an overdue review also offers a workload-aware date within the linked exam boundary. Every active Planner block linked to that review moves with it; conflicting time blocks become flexible rather than double-booking.
- Recovery history now includes rescheduled work, with original missed date, number of reschedules and subsequent completion state, alongside split and intentionally skipped tasks.
- Fixed review-to-Planner relinking so intentionally skipped / archived review tasks are not mistaken for active Planner blocks. Completing a review updates only non-archived linked tasks; skipped history remains preserved.
- Added a Phase 4 operations test suite covering priority order, workload-aware date suggestions, no implicit rollover, Today saved-session and Ritual data, Planner backlog visibility, reschedule history and archived review-task handling.
- Storage schema remains version 6. No new dependency, remote API, automatic task completion, or automatic backlog rollover was introduced.


## 3.3.8 — Evidence-led Learning and Revision

- Added a Learning Resources library. Users can save HTTP/HTTPS links against a subject, chapter or lecture, categorize the resource (article, video, PDF, course or other), and add usage notes. Resources are part of JSON backups and are removed with deliberately deleted linked learning records.
- Added visible prerequisite readiness. Known-total prerequisites require the planned lecture total to be completed; Unknown/Flexible prerequisites require at least one lecture record and completion of all recorded lectures. These indicators do not lock or restrict chapters.
- Added deterministic subject-specific study prompts for Mathematics, Physics, Chemistry, Biology and English, with a general fallback for other subjects.
- Added a Learning priorities panel from user-entered evidence: low question accuracy requires at least five attempts and 60% or lower accuracy; repeated mistake patterns require at least two matching records; weak recall requires at least two recent ratings averaging Again/Hard. Overdue reviews remain a separate priority.
- Added lecture-level FSRS-7 difficulty, stability and lapse context, and chapter-level average FSRS difficulty. Difficulty is shown as context, not a mastery score, and does not by itself trigger a weak-topic recommendation.
- Added global search coverage for learning resource titles and expanded the Guide / README with new workflows and signal limitations.
- Added a dedicated Phase 3 test suite for prerequisite completion, thresholds, review priority, URL validation, resource relationships, cleanup and Learning view rendering. Storage schema remains version 6; backups without the new collection default to an empty resource list.
- Updated app, manifest, package, settings version and service-worker cache identifiers to 3.3.8.

## 3.3.6 — Phase 1 audit and data-integrity fixes

- Fixed a same-tab IndexedDB revision-token defect: after a successful save, the active tab now advances its observed revision, so the next consecutive save is not incorrectly rejected as a stale-tab write. Added a regression test for consecutive saves without a reload.
- Prevented orphaned Planner and Study Time relationships after deleting a subject, chapter or lecture. Related tasks, saved sessions and the active timer are detached from deleted learning / review records while the task and study-time history itself is preserved.
- Strengthened imported-workspace normalization for critical relationships: chapter ownership, lecture ownership, prerequisite references and cycles, examination subject links, practice-result exam/subject links, and task/session references. Canonicalized selected profile, onboarding, settings and timer values to avoid truthy string values or stale IDs producing invalid state.
- Added a 20 MB limit for JSON backup imports and ensures validation/normalization happens before asking the user to replace the current workspace. Import errors clear the file input so the same file can be selected again.
- Updated the in-app Settings / Guide and README with the import limit and relationship-validation behavior. Added a Phase 1 audit record and expanded regression coverage. No storage-schema migration is required.

## 3.3.5 — Safer cross-tab saves and accessible dialogs

- Added an atomic IndexedDB read/check/write transaction that rejects a save when another tab has advanced the workspace revision since this tab loaded it. The rejected tab receives explicit instructions to export unsaved edits, close the stale tab and reload.
- Hardened storage fallback behavior: localStorage fallback is used when the browser does not expose IndexedDB; when IndexedDB exists but cannot be read or safely written, XENLYF refuses to trust or write a fallback copy that could mask a newer primary record. Fallback-only browsers are explicitly documented as lacking the same atomic multi-tab guard.
- Factory reset now writes a timestamped tombstone rather than deleting the revision, blocking stale tabs from recreating cleared data. A partially written reset keeps the tab on its old revision so it cannot continue saving stale in-memory state.
- Close a late IndexedDB connection if an open request reports `blocked` before it later succeeds, avoiding a connection leak that could block future upgrades.
- Added a keyboard skip-to-main-content link and `aria-current` state to active navigation items. Dialogs now keep keyboard focus within the active modal, close with Escape, make the background inert while open, prevent background scrolling and restore focus to the invoking control when closed.
- Updated Guide, README, automated persistence/build checks, package/app version and service-worker cache identifier to 3.3.5. No database schema migration is required.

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

## 3.4.1 — Settings, global search and accessibility completion
- Added persisted date formats (system, DMY, MDY, ISO), 12 / 24-hour clock preferences and Monday / Sunday week boundaries. The chosen week boundary is shared by weekly views, targets, analytics and the Planner repeat-week action.
- Added optional daily and weekly study-time targets based only on saved session duration. Targets are visible in Today / Study, bounded to realistic minute ranges, and disabled at zero; no unsaved timer time is counted.
- Added an optional once-per-day due-review notification summary while XENLYF is open, using actual due reviews and browser notification permission. Existing timed Planner reminders remain separate. These are not background alarms or guaranteed push notifications.
- Expanded global search across Learning structure and resources, reviews, recall records, practice attempts, saved study sessions, practice-test results, Planner tasks, exams, long-term / weekly goals, reflections, routines, data drops and investigations. Search checks relevant notes, descriptions and record metadata; result actions open the corresponding workspace or record context.
- Added keyboard search access (Ctrl/Cmd+K and /), documented G-then-key navigation shortcuts, active-page semantics, screen-reader status announcements for shortcut guidance, accessible names for settings toggles, and consistent focus return to page content after navigation.
- Applied selected date / time formats across task and search result labels; the Reviews calendar and Planner repeat-week action now honor the configured first day of week.
- Updated the Guide, release checks and test coverage. Storage schema remains version 6; no data migration, new dependency, external API or cloud service is introduced.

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

## 3.4.1 — Settings, global search and accessibility completion
- Added persisted date formats (system, DMY, MDY, ISO), 12 / 24-hour clock preferences and Monday / Sunday week boundaries. The chosen week boundary is shared by weekly views, targets, analytics and the Planner repeat-week action.
- Added optional daily and weekly study-time targets based only on saved session duration. Targets are visible in Today / Study, bounded to realistic minute ranges, and disabled at zero; no unsaved timer time is counted.
- Added an optional once-per-day due-review notification summary while XENLYF is open, using actual due reviews and browser notification permission. Existing timed Planner reminders remain separate. These are not background alarms or guaranteed push notifications.
- Expanded global search across Learning structure and resources, reviews, recall records, practice attempts, saved study sessions, practice-test results, Planner tasks, exams, long-term / weekly goals, reflections, routines, data drops and investigations. Search checks relevant notes, descriptions and record metadata; result actions open the corresponding workspace or record context.
- Added keyboard search access (Ctrl/Cmd+K and /), documented G-then-key navigation shortcuts, active-page semantics, screen-reader status announcements for shortcut guidance, accessible names for settings toggles, and consistent focus return to page content after navigation.
- Applied selected date / time formats across task and search result labels; the Reviews calendar and Planner repeat-week action now honor the configured first day of week.
- Updated the Guide, release checks and test coverage. Storage schema remains version 6; no data migration, new dependency, external API or cloud service is introduced.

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

## 3.3.7 — Unified UI and responsive design system

- Established a consistent application-wide visual language for the light theme: quieter sage surfaces, stronger text hierarchy, unified border and radius tokens, more legible control sizing, and restrained surface elevation.
- Refined the persistent sidebar, active navigation state, brand lockup, sticky translucent top bar, global search, page headers, buttons, panels, dashboard metrics, Learning records, forms, tables, calendars, analytics cards, settings rows, dialogs and toasts.
- Improved small-screen ergonomics while preserving the established drawer and quick-navigation behavior. The mobile dock is now a floating, safe-area-aware navigation surface; headers, actions, forms, cards, review rows and dialogs use narrow-width layouts.
- Preserved all existing theme choices, including the operating-system theme. The system dark-mode token override is repeated after the refreshed light tokens so dark system preference is not accidentally reset to light.
- Updated the application, settings version display, manifest theme metadata and service-worker cache identifier to 3.3.7. The storage schema and persisted data format are unchanged.
- Added build assertions for design tokens, responsive breakpoints, mobile dock styling and system-theme retention. Automated tests remain source / logic tests; full device, screen-reader and performance validation are still separate release gates.

## 3.4.6 — Light theme fix
- Fixed Light mode palette tokens being overridden by the later design-system `:root` token refresh.
- Added an explicit high-specificity light palette and a regression assertion.
- Bumped service-worker cache and application metadata to 3.4.6.


## 3.4.7 — Faster deployment updates
- Trigger an immediate service-worker update check at startup and when a suspended app returns to the foreground.
- Disable HTTP cache reuse for service-worker script update checks.
- Reload an already-controlled tab when a new service worker takes control, so the running UI picks up the new application code.
- Prefer network-fresh navigation HTML with an offline app-shell fallback.
- No database schema changes, migrations, or user-data resets.


## 3.4.8 — Brave mobile theme and reliable updates
- Light mode now uses `color-scheme: only light`, explicit light canvas colors, and a complete final palette to resist mobile browser auto-darkening.
- Added an early theme bootstrap using a localStorage hint; IndexedDB remains the authoritative saved preference.
- Began service-worker registration and update checking before workspace initialization.
- Versioned the service-worker script URL and main HTML asset URLs for each release.
- Changed navigation, JS, CSS and manifest delivery to network-first revalidation with offline cache fallback.
- Added worker-version messages so already-open clients reload when the active worker and running application versions differ.
- No database schema changes, migrations or user-data resets.


## 3.4.9 — Help and Guide numbering correction
- Removed misleading repeated section numbers from the question-solving, examination-preparation and focused-study example headings.
- Preserved the separate eight-step learning sequence and locally numbered sub-sequences.
- Added build assertions for the corrected Guide heading structure.
- No content, navigation targets, data schema or saved user data changed.


## 3.4.15 — Compact Learning library (31 December 2026)

- Moved the subject library nearer the top of the Learning workspace, immediately after learning priorities.
- Added two-level subject and chapter disclosure panels. Subject cards stay compact; chapters and their lecture lists open only when needed.
- Added search across subjects, chapters and individual lecture titles, with matching chapters and lectures brought into view.
- Added Expand all and Collapse all controls. Expanded subject/chapter choices and the search term survive application re-renders during the current app session.
- Constrained long lecture lists to an internal scroll area on desktop and mobile so one large chapter does not push the rest of Learning far down the page.
- No database schema or learning-record changes.
