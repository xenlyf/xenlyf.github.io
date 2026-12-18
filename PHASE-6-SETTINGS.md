# Phase 6 — Settings, Personalization, Search, Navigation and Accessibility

**Release:** XENLYF 3.4.1  
**Database schema:** version 6 (unchanged)  
**Scope:** Master brief sections 9, 10 and 14, with the relevant data-management and Guide requirements from section 11 and 15.

## Implemented

### Settings and personalization
- Date display: System, DD/MM/YYYY, MM/DD/YYYY, or YYYY-MM-DD. Explicit formats are applied consistently to compact and long dates.
- Time display: system, 12-hour, or 24-hour. Planner time labels, Today time labels, task reminders and the live clock use the preference.
- Week boundary: Monday or Sunday. Shared weekly helpers, weekly targets / analytics, the Reviews calendar and Planner repeat-week copy use the selected start day.
- Optional daily and weekly study-time targets. Values are stored in minutes, bounded to a day / seven days, and use saved study session duration only. Zero disables a target.
- Optional daily due-review summary. It is sent at most once per day when due reviews exist, and only when the app is open / resumed and browser notification permission is granted. The existing timed Planner reminder is separate.
- Existing theme choices, compact layout, profile, backup / restore, interface preference reset and factory reset controls remain available. Reset-preferences copy was updated to include the new options.

### Global search
Search indexes subject / chapter / lecture structure, academic stages, Learning resources, reviews, recalls, practice attempts, saved study sessions, practice-test results, Planner tasks, exams, long-term and weekly goals, reflections, routines, vision entries, data drops and investigations. Relevant notes, descriptions, correction details and record metadata are also searchable. Result selection opens the appropriate parent workspace or contextual record detail. Search supports Ctrl/Cmd+K and `/`; Enter presents results.

### Navigation and accessibility
- `g` plus a destination key navigates to Today, Learning, Study, Reviews, Planner, Recovery, Ritual, Command Centre, Guide or Settings. The shortcut is suppressed while editing a field or while a dialog is open.
- A polite screen-reader status region announces the available shortcut sequence. Global search exposes its keyboard shortcuts semantically.
- Active navigation items expose `aria-current=page`; after navigation, focus moves to the main content and the old section scroll position is reset.
- Settings checkboxes have descriptive accessible names. Search result buttons have composite accessible names. Existing skip link, visible focus styles, modal focus trap, background inertness, Escape handling and focus restoration are preserved.
- The Guide now explains the supported preferences, search coverage and navigation shortcuts.

## Data and behavior boundaries

- Storage schema remains version 6. Older backups inherit the default settings values during normalization; no migration is required.
- Study targets never include unsaved live timer duration and do not represent learning effectiveness.
- The review digest is not a background task, push notification, guaranteed alarm or service-worker job. It requires browser permission and checks when the app is open / resumed.
- Browser system time format can differ from the explicitly selected format only when System is chosen.
- Global search is a local index, not cloud or web search; the UI displays at most 50 matching results.

## Tests

Added `tests/run-phase6-settings.mjs` for settings normalization, numeric goal bounds, locale formats, week boundaries, Reviews calendar / Planner copy alignment, global search indexing, search actions, saved study-time target calculation, Guide text and selected accessibility code paths. The complete nine-suite `npm test` run is recorded in `QA-REPORT.md`. Syntax, JSON and CSS parsing checks are also recorded there.

## Not claimed as completed

No real-browser or physical-device test, manual screen-reader session, formal WCAG 2.2 AA audit, security assessment or performance profile is claimed. Earlier Chromium attempts could not complete startup / navigation in this environment. The source tests verify implementation contracts but cannot substitute for those validations.
