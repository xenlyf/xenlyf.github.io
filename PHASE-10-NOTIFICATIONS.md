# Phase 10 — Notification centre and smarter reminders

**Release:** XENLYF 3.4.5  
**Database schema:** remains version 6; notification preferences and history are normalized inside the existing `settings` object.

## Implemented

- Added a top-bar notification bell with an accessible unread count.
- Added an in-app notification centre with up to 60 recent entries, unread styling, mark-one-read, mark-all-read, open-destination and clear-history actions.
- Notification history is local and included automatically in existing JSON backup/restore because it is stored in settings.
- Added an optional once-per-day Planner briefing for active overdue and due-today tasks. It summarizes counts rather than emitting one alert per task.
- Retained the optional once-per-day due-review summary.
- Improved timed task reminders with task-specific tags so multiple task reminders do not replace one another.
- Persisted each timed-task de-duplication key before sending the notification to avoid repeated dispatch on rapid checks or wake events.
- Added a single-flight notification check to prevent overlapping 20-second checks.
- Checks run at application startup, periodically while open, on tab visibility, window focus and network reconnection.
- Added an explicit Send test action. Browser permission is requested only through this direct user action; enabling a reminder preference does not unexpectedly trigger a permission prompt.
- In-app notices remain available when browser notifications are denied or unsupported.
- Added service-worker notification-click routing to the relevant XENLYF workspace, focusing an existing app window where possible or opening a routed window otherwise.
- Added safe normalization for imported notification history, known notification types, allowed destination pages, timestamps and bounded text fields.

## Notification types

1. **Timed Planner task:** one notice for an unfinished timed task inside its configured lead window (5, 10 or custom 1–180 minutes).
2. **Daily Planner briefing:** once per local date, when active tasks are overdue or due today.
3. **Daily due-review summary:** once per local date when one or more reviews are due or overdue.
4. **Test notification:** an explicit user-triggered browser permission and display check; it is not added to the history.

## Delivery boundaries

- This remains a local-first application with no remote push server.
- Reminder checks run while XENLYF is open or resumed. Browser timers may be throttled while backgrounded, and closed browsers or sleeping devices may miss reminders.
- System notifications require a supported browser, secure context (HTTPS or localhost), browser permission and operating-system permission/settings.
- Browser or operating-system notification surfaces may suppress a notification even when the API call succeeds.
- The in-app notification centre is the persistent record of notices created by XENLYF; it cannot wake a closed application by itself.
- The daily Planner briefing and review summary are checked when the app starts/resumes, not at a user-specified clock time.

## Data safety

- No database version increment or destructive migration.
- Notification history is bounded to 60 entries.
- `remindedTasks` remains bounded to 1,000 recent deduplication keys.
- Imported destinations are restricted to known internal application pages; arbitrary URLs are not accepted as navigation destinations.
- Clearing notification history does not delete tasks, reviews or deduplication keys.
- Resetting interface preferences resets notification preferences and inbox history, consistent with the existing interface-reset behavior.

## Verification

- New Phase 9 test suite covers defaults, invalid imported notification records, navigation-destination normalization, 60-item history bound, unread badge rendering, settings controls, per-task notification tags, deduplication persistence, service-worker click routing and opt-in permission flow source checks.
- Existing task reminder, review and full regression suites remain enabled.
- The full `npm test` command passed, including all existing suites, the new notification suite and build assertions.
- Actual browser permission prompts, device notification trays, service-worker click UX and mobile-specific notification behavior remain unverified because live browser testing is unavailable in this environment.
