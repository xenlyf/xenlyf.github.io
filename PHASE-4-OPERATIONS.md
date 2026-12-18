# Phase 4 — Today, Planner and Recovery operations

**Release:** XENLYF 3.3.9  
**Storage schema:** 6 (unchanged)  
**Status:** Implementation delivered; real-browser validation remains open.

## Goal from the master brief

Today, Planner and Recovery must operate on the same underlying task and review records. A task's date and completion state must not diverge between screens; overdue work must stay visible until the student makes a decision; a missed review must be retrieved or consciously rescheduled; and nothing should be automatically marked complete or blindly moved to tomorrow.

## Changes delivered

### Today

- Displays actual saved study sessions from the current local date and totals their recorded `durationMs` values.
- Shows the intention and up to three priorities saved in the current day's Ritual record.
- Previews the highest-priority missed tasks and overdue reviews with direct navigation to Recovery.
- Makes an overdue review / missed-task decision the next suggested action before routine work.
- Keeps the daily task completion ratio restricted to tasks scheduled for today. Closed skipped / split parent tasks are not counted as completed work.
- Does not invent a numeric daily study target because the current Settings model has no such configurable field.

### Planner

- Shows a persistent overdue-work summary above the selected weekly calendar. It is independent of `weekOffset`, so browsing another week does not hide older missed work.
- Shows the assigned priority and missed date for the highest-priority overdue tasks and links to Recovery for the decision.
- Existing task records, recurrence, editable time blocks, conflict checks and completion workflows are retained.

### Recovery

- Orders missed tasks by assigned priority (`high`, `medium`, `low`; missing / unrecognized priority is treated as normal), then oldest missed date, then title.
- Suggests a lighter day across a maximum seven-day horizon by comparing open task count plus unplanned reviews, then explicit time-blocked minutes, then earliest date. Linked review tasks are counted as tasks and are not double-counted as unplanned reviews.
- Uses the same workload heuristic when a missed review is deferred, with the suggestion window bounded to the day before the nearest linked exam when one exists.
- Rescheduling remains a user-confirmed choice. If the previous time block conflicts on the new date, the block becomes flexible rather than overlapping another task.
- Moves every active Planner task linked to a deferred review together. If moving several blocks would create an overlap, the affected block is made flexible and the reason is retained in its notes.
- Recovery history now includes rescheduled tasks as well as skipped tasks and split parents. It displays original missed date, number of reschedules, current planned date and whether a rescheduled task was subsequently completed.
- Recovery summary metrics distinguish overdue tasks, overdue reviews, previously deferred reviews and tasks with reschedule / skip / split history.

### Cross-feature integrity

- Planning a review ignores closed / intentionally skipped review-linked tasks, so the student can add a fresh active Planner block rather than reopen archived history.
- Completing a review marks only non-archived linked Planner tasks complete. Skipped history remains preserved.
- Deferring a review updates its date and all active linked Planner dates together; a review remains incomplete until retrieval is actually recorded.
- Today previews missed work, Planner preserves backlog visibility, and Recovery is the place where the student changes status or schedule.

## Tests added / extended

`tests/run-phase4-operations.mjs` verifies:

- Priority ordering with age tie-breaks and a normal fallback for unknown priorities.
- Lighter-date selection based on actual tasks and unplanned reviews, without counting a linked review twice.
- Invalid date handling.
- Today displays its missed-work decision queue, actual saved session duration, saved Ritual intention and priority text.
- Planner continues to display older overdue work when viewing a different week.
- Recovery renders priority order, suggestion text, recovery counts and rescheduled task history.
- Source-path guards for review task archiving, completion, linked-block movement and exam-bounded workload suggestions.

The seven-suite `npm test` run includes the six existing suites plus this Phase 4 operations suite. The database suite prints warnings while intentionally testing unavailable / blocked IndexedDB behavior; those warnings are expected negative-path tests when the command exits successfully.

## Known limitations

- The workload helper knows scheduled task counts, unplanned review counts and explicit start/end time blocks. It cannot estimate effort for a flexible task without a duration, nor does it enforce a maximum daily workload.
- The suggestion is a simple transparent heuristic, not AI, a forecast or an optimal timetable. Students remain responsible for choosing and confirming a date.
- A configurable daily study-time goal is not represented in current Settings. Today displays actual saved time; it does not fabricate goal attainment.
- Review history keeps defer count, first due date and latest defer metadata in the review record; there is not yet a separate immutable event log for every deferral.
- Manual real-browser, device, screen-reader, contrast, performance and security checks are not complete. Chromium startup failed in this environment in the previous browser validation attempt.

## Data compatibility

- IndexedDB schema stays at version 6.
- No migration, automatic reset, new dependency, paid API or remote service is introduced.
- All behavior uses existing tasks, reviews, sessions and Daily Ritual records.
- No missed task or review is automatically completed or automatically rolled forward.
