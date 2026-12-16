# XENLYF 2.8.2
## Guided onboarding

On a first visit with an empty workspace, XENLYF opens a six-screen wizard rather than presenting one long setup form:

1. **Welcome** — explains the setup and how to resume or skip it.
2. **Profile** — optional name, current focus and theme.
3. **Subjects** — add subjects one per line. The PCMB + English list is an editable suggestion; existing subjects are preserved and duplicate names are ignored.
4. **Academic stages** — optionally create your own stage names, one per line. No fixed stages are imposed.
5. **First chapter** — optionally create one chapter under a subject and assign a user-defined stage.
6. **Finish** — shows what was added and points to the next actions: exams, long-term goals, weekly planning and learning.

The wizard displays a step count and progress bar. Back and Continue move one screen at a time. Optional stages and the first chapter can be skipped; the entire setup can also be skipped. Each completed step is saved immediately. Closing the wizard keeps the last completed step, and an unfinished first-run setup resumes when the app is opened again. The wizard can be reopened from Guide & Help or Settings. Use Close setup to leave the current screen; use Skip setup and go to Today only when you want to mark onboarding as skipped.

Onboarding intentionally does not require users to enter every exam, goal, chapter or lecture before using the app. The point is to create a small, valid starting structure and continue adding detail during real work.


A local-first personal operating system for structured learning, execution, reflection, and long-term direction.

## Start using it

XENLYF has no build step, paid backend, account, API dependency, or runtime package installation.

For local use, serve the folder over localhost (the service worker requires a secure context):

```bash
python -m http.server 8000
```

Then open <http://localhost:8000> in a modern browser. Keep the browser profile and site data intact: the workspace is stored in that browser's local database. Opening `index.html` directly with `file://` is not recommended; use localhost or HTTPS.

## What's included

- **Today:** daily priorities, the next useful action, due reviews, upcoming exams and task execution. The Progress snapshot is the single place for progress statistics; Today does not repeat them in a second row of mini-stat cards.
- **Learning:** Subject → Chapter → Lecture, with three chapter lecture-count modes (Known total, Unknown for now, and Flexible / no fixed total), notes, completion, and linked history.
- **Active recall:** retrieval quality, attempts, remembered / forgotten concepts, and review scheduling.
- **Question practice:** homework and extra questions, attempted / solved / remaining counts, time, important questions, and retry flags.
- **Reviews:** same-day and next-day checks after a newly completed lecture, followed by FSRS-7 quality-based intervals, an adjustable daily adaptive queue capacity, recent-learning priority, exam-date boundaries, and a monthly calendar.
- **Study time:** start, pause, resume, stop-and-save, manual sessions, optional subject / chapter / lecture links, and subject / activity summaries.
- **Exams:** one examination with multiple learning areas, separate coverage per area, subject-specific practice-test results, and a Cross-exam Syllabus Matrix that links one canonical chapter to several exams with independent preparation coverage.
- **Planner:** seven-day view, weekly outcomes, priorities, daily tasks, optional start/end time blocks, next-free-slot suggestions, overlap prevention, and advanced recurring schedules.
- **Ritual & vision:** morning intention, priorities, evening reflection, routines, daily principles, and vision milestones. It is reserved for daily direction and long-term ambitions; it does not contain data drops or problem investigations.
- **Command Centre:** three compact areas—Wealth, Strength, and Intelligence—with expandable goal details, measurable milestones, and pillar-linked actions. Use Planner for dated work; use Command Centre for long-term direction.
- **Problem solving:** the single home for recent data drops, behavioural observations, problem investigations, preventive measures, and an editable recovery script. Record observations from any life area here, then investigate repeated or consequential patterns.
- **Guide & help:** an in-app manual explaining what each section does, what to enter, how workflows connect, and what is or is not automated.
- **Settings:** system / light / dark / Dracula / Catppuccin / AMOLED themes, adjustable review capacity, JSON export / import, copy backup, interface reset, and factory reset.


## Chapter lecture-count modes

Every chapter can use one of three approaches:

- **Known total:** Use a positive whole-number total when a course, teacher or fixed sequence gives you a reliable count. Completed lectures in these chapters contribute to learning-coverage percentages.
- **Unknown for now:** Use this when you expect a finite set of lectures but do not know the total yet. Record lectures normally; XENLYF shows how many are recorded and completed but does not invent a percentage.
- **Flexible / no fixed total:** Use this for open-ended study or learning across several teachers, books, playlists or other sources where one lecture total would be artificial. Records are tracked, but there is no percentage denominator.

You can change a chapter from Unknown for now or Flexible to Known total later. Enter the known total; existing lecture records, recall history, question practice and review history stay attached to the same chapter. XENLYF validates that a known total is a positive whole number and does not let you set it below the number of lecture records already stored for that chapter.

In subject and chapter summaries, Known total chapters show a completed / planned count. Unknown and Flexible chapters show completed and recorded lecture counts without a coverage percentage. Exam course-coverage summaries also say **Not measured** when the linked subject has no known lecture totals. Exam-specific preparation coverage in the Cross-exam Matrix remains a separate, manually updated measure.

## Cross-exam syllabus matrix

Open **Learning → Cross-exam syllabus matrix** after creating your subjects, chapters, and exam records. Each chapter appears once in the matrix. Each exam column shows one of three states: **—** means that learning area is not selected for that exam; **+ Map** means the exam tracks the subject but this chapter has not been linked; a mapped cell shows the chapter's exam-specific preparation percentage. Click **+ Map** to create the link, enter 0–100% preparation progress, and add notes about the exam-specific scope or remaining work. Click an existing cell to edit it or unlink the chapter from that exam.

The matrix does not copy chapters or lectures. A chapter can be linked to multiple exams and can have different preparation percentages for each. These percentages are deliberately separate from general lecture completion: completing a lecture does not automatically mark that chapter as prepared for JEE, NEET, IAT, or NIOS. Only map a chapter when you have checked that it appears in the relevant examination-year syllabus.

When creating an exam, the selected subjects are **learning areas to track**, not necessarily exact official paper names. For example, if an examination has an integrated Science paper but your master Learning subjects are Physics, Chemistry and Biology, select those three learning areas so their chapters can be mapped and tracked independently. The exam's subject list also controls which subject-specific practice-test records can be added.

## Review scheduling

A newly completed lecture receives two fixed retrieval checks: one on the completion date and one on the next calendar day (unless the linked subject's exam is sooner). After those early checks, XENLYF uses the FSRS-7 model with the published default parameter set and a 90% target retrievability. Ratings are:

- **Again:** could not retrieve the material.
- **Hard:** retrieved correctly, but with difficulty or uncertainty.
- **Good:** retrieved correctly with normal effort.
- **Easy:** fluent and complete retrieval.

The memory estimate uses retrieval quality, elapsed days, difficulty, and stability to select the next interval. The app schedules one future adaptive review per lecture at a time; the next interval is recalculated after the next real retrieval result. This avoids pre-creating a large speculative queue. In the daily queue, recently learned material gets first access to a date; older adaptive items can move to a later day when the adjustable daily capacity is reached. Adaptive reviews are not scheduled on or beyond the nearest linked exam date: the final allowed review day is the day before the exam. The exam deadline takes precedence over the soft daily capacity if the remaining pre-exam window is full.

This is an implementation of the FSRS-7 scheduling equations using their published default weights, not a locally trained or personally optimized model. XENLYF does not claim that one interval pattern is universally best. The scheduling model is based on the open FSRS specification: <https://github.com/open-spaced-repetition/fsrs4anki/wiki/The-Algorithm>.

## Planner time blocks and recurrence

A task can remain flexible (no time assigned) or reserve a start and end time. The Planner displays the slot and its duration, orders timed work chronologically, and flags overlaps from imported data. When adding or editing a task, same-day overlaps are rejected. The optional **Find next free slot** action suggests a block of the selected length between 07:00 and 22:00, taking existing scheduled tasks into account; this is a suggestion, not a personal availability calendar.

Repeat options include daily, weekly, weekdays, selected weekdays, and monthly. Advanced options support an every-N interval, selected weekdays, an optional end date, and a maximum occurrence count. The next occurrence is generated when the current task is marked complete. A generated repeat that conflicts with another time block is still created, but its time block is cleared and a note explains why. Repeats are not generated by a background midnight process.

## Themes and navigation

Choose **System**, **Light**, **Dark**, **Dracula**, **Catppuccin**, or **AMOLED** in Settings. The palettes use distinct surface, accent and status colours; automated contrast checks cover primary, secondary, subtle, active, status and destructive-button text. Desktop uses the workspace sidebar. Mobile uses a bottom dock and a synchronised navigation drawer. The drawer can be closed with the top menu toggle, its close button, the backdrop, Escape, or by navigating to a destination.

On every page reload or fresh app start, XENLYF opens the Today dashboard rather than restoring the last workspace page. Your study records, task data and settings remain stored; only the starting page is reset.

## Technology and architecture

- Plain HTML, CSS, and native JavaScript ES modules.
- IndexedDB is the primary store. A localStorage fallback is used when IndexedDB is unavailable.
- `assets/js/data.js` contains the data model, date / progress helpers, FSRS-7 calculations, review queue balancing, time-block and recurrence helpers.
- `assets/js/db.js` handles local persistence and backup-state normalization.
- `assets/js/ui.js` contains reusable UI primitives, dialogs, and notifications.
- `assets/js/views.js` renders page views and shared navigation.
- `assets/js/app.js` coordinates interaction, validation, navigation, and workflows.
- `assets/css/app.css` contains responsive layouts and theme tokens.
- `manifest.webmanifest` and `sw.js` provide the installable PWA shell and versioned offline cache.

There are no third-party runtime libraries or remote font dependencies.

## Backups and data safety

Use **Settings → Data portability → Download JSON backup** regularly. The backup contains workspace collections, preferences, and profile data. Keep a copy outside the browser.

Use **Import from JSON file** to restore. The importer checks the top-level object, collection types, record shape, safe IDs, and duplicate IDs before replacing the current workspace. This is structural validation, not a full semantic audit of every possible relationship in a hand-edited backup.

- **Reset interface** clears interface preferences but retains study and personal records.
- **Factory reset** deletes the local workspace after confirmation.
- Clearing browser site data, changing profiles, or changing the deployed origin can make this local workspace inaccessible. Export first.

## GitHub Pages deployment

1. Upload the **contents** of this folder to the repository root, including `index.html`, `assets/`, `manifest.webmanifest`, and `sw.js`.
2. Commit and push to the `main` branch.
3. Open repository **Settings → Pages**.
4. Select **Deploy from a branch**, choose `main` and `/(root)`, then save.
5. Open the HTTPS URL GitHub Pages provides. If using the account-level address `https://xenlyf.github.io/`, the repository must be named `xenlyf.github.io` under the GitHub account `xenlyf`.

The app uses relative asset paths and a relative PWA scope, so it can run from a repository subpath. Preserve folder structure; do not upload only `index.html`.

## Privacy and limitations

- Data stays in the current browser profile and origin. There is no account, cloud sync, or automatic remote backup.
- Browser reminders are checked when the app opens; they are not guaranteed background or exact-time alarms.
- FSRS-7 uses published default weights and a fixed 90% target; the app does not optimise those weights from personal review history.
- Daily queue capacity is a soft load-balancing target for adaptive reviews. Reviews may exceed it when an exam deadline leaves no later pre-exam day.
- The suggested time slot uses a general 07:00–22:00 window, not a personal calendar, and does not know external commitments.
- Local visual references accept URLs; local file uploads are not included.
- Service-worker installation and offline behaviour depend on browser support and require localhost or HTTPS.
- The app is an organisation and learning tool, not a medical, financial, or professional advisory service.

See [QA-REPORT.md](./QA-REPORT.md) for the current verification scope and known limits.


## User-defined academic stages and syllabus navigation

Academic stages are created and named by the user. A new workspace starts with an empty stage list; there are no required presets. Open **Learning → Cross-exam syllabus matrix → Manage stages** to add, rename, reorder, or delete stages. Use any structure that suits the preparation path: foundations, school levels, courses, terms, semesters, or custom phases. Assign each chapter to one stage or leave it as **Stage not set**. Deleting a stage does not delete chapters, lectures, or review history; affected chapters become unassigned. Stage assignment is independent of exam mapping. Older backups with the former fixed stage IDs are migrated into editable stage records so prior labels are preserved.

In the Matrix, the stage filter and collapsible subject/stage groups narrow large chapter collections. Each canonical chapter remains stored once, even when mapped to several exams.

## Data drops and problem investigations

All observation and investigation records are kept in **Problem Solving**. **Ritual & vision** is deliberately limited to daily direction, routines, reflection and ambitions, so the same data does not appear in two workspaces.

A **data drop** is a short, factual note about anything noticed in any area of life: an action, feeling, reaction, decision, interaction, interruption, physical state, practical event, or routine. One sentence is enough. Category, context, trigger, response, effect, and possible pattern are optional. Do not force a cause or turn one event into a diagnosis.

A **problem investigation** is for a repeated or consequential issue. The worked examples show how to investigate repeatedly stopping after starting work, feeling unhappy or dissatisfied, and delaying an important action. Treat possible triggers and needs as hypotheses to test. Consider previous instances, the effect over time, what is within your control, a practical repair, and a fallback plan. Not every data drop needs to become an investigation.

## Weekly plan reuse and navigation

Planner includes **Repeat week next week**. It copies one-off tasks from the displayed week into the following week as fresh incomplete tasks. It skips tasks that already have recurrence rules, skips matching tasks already present, preserves time blocks unless a conflict exists, and does not copy weekly outcomes. Use the task-level repeat rules for ongoing daily, weekly, weekday, selected-day, or monthly recurrence.

The sidebar button uses a panel icon and toggles open/closed on desktop and mobile. On mobile, the close icon, backdrop, Escape key, and navigation selection also close the drawer.


## Progress statistics

Today separates doing from measuring: tasks, due reviews and upcoming deadlines stay in the daily action view; all progress statistics appear once in the **Progress snapshot**. **Learning coverage** counts completed lectures only against chapters marked Known total; it does not claim mastery. Unknown and Flexible chapter records are still tracked but excluded from the percentage. **Active retrieval** shows recall sessions from the last seven days and the distribution of Again / Hard / Good / Easy ratings instead of averaging those ordinal ratings into one score. **Question practice** shows attempted, solved, remaining, and the recorded solve rate for the last seven days. **Study consistency** counts days with at least one saved session and shows the saved time in the same period; it is not a streak. **Weekly execution** compares tasks scheduled in the current Monday–Sunday week with completed tasks. **Exam syllabus mapping** counts distinct chapters linked to exams; it is not an exam-readiness score.

The Study Time page adds a seven-day activity chart, active days, session count, average time per active day, and a comparison with the previous seven-day period when prior data exists. Only saved sessions contribute to these statistics.


## 2.7.1 fix

Academic stage reorder controls now have dedicated click handlers, visible up/down direction, accessible titles, and tested persistence through the normal local save path.

## Window resizing and fullscreen

XENLYF recalculates its viewport height after browser fullscreen changes, window resizing, orientation changes, page restoration and visual-viewport updates. The sidebar becomes independently scrollable when the available window height is short. At narrower desktop widths the top bar hides secondary breadcrumb/date text and constrains the search field so the help and settings controls remain visible; on phones the date is hidden so the search and action buttons fit. Wide tables scroll inside their own containers instead of widening the whole page.
