# XENLYF 3.3.4 — QA report

## Automated checks

- `npm test`: passed all five suites — data persistence, smoke, features, connected workflows and build checks.
- JavaScript syntax checks (`app.js`, `views.js`, `data.js`, `sw.js`, and the updated test scripts): passed.
- Build assertions: passed for the live clock, sidebar toggle state and keyboard visibility, horizontal overflow clipping, section scroll reset, and Recovery route / content.
- Recovery tests: passed for sorting / filtering overdue tasks and reviews, excluding completed or intentionally closed items, and checking the in-app Guide and Today shortcut.
- ZIP integrity: verified after packaging.

## Implemented interface changes

- The top bar shows a live local clock with hours, minutes and seconds instead of repeating the date shown in Today.
- When the sidebar is open, its close control is the only visible sidebar toggle. The top-bar toggle is hidden and removed from keyboard navigation. When the sidebar is closed, the top-bar control is available.
- Sidebar state is resynchronised when the viewport changes between desktop and mobile layouts.
- The sidebar retains vertical scrolling but clips horizontal overflow and hides any horizontal scrollbar track.
- Navigating to a section resets the document, main area and page-content scroll positions to the top, including a post-layout reset to prevent the old position from returning.
- Unknown and Flexible chapters continue to store lectures without using a misleading coverage denominator.

## Implemented missed-item recovery

- Added a Recovery workspace with separate queues for overdue Planner tasks and overdue retrieval reviews, plus recent skipped / split task history.
- Missed tasks can be rescheduled to today or later (optional time blocks are checked for overlap), broken into 2–10 smaller tasks while retaining the original parent record, or intentionally skipped with a required reason.
- Overdue reviews can be completed through the existing retrieval-rating form or moved to a future date without being marked complete. Manual deferrals respect the next linked exam boundary; when no future date fits, the user is directed to review now. Linked Planner blocks move with deferred reviews; conflicting times are cleared with an explanatory note.
- Closed skipped / split parent tasks are excluded from active planning, Today task actions and weekly planning counts. Nothing is silently completed or deleted.
- Added an overdue-items shortcut to Today, plus a dedicated Help / Guide playbook and Recovery area explanation. Existing task / review metadata storage supports the feature; no schema migration is required.

## Not verified in this environment

- Live browser/device visual testing and real interaction across supported browsers.
- Deployed service-worker update and offline reload.
- Screen-reader and full WCAG audit.

Automated tests do not replace deployed-browser verification. Export a JSON backup before replacing deployed files. No data schema migration is included or required.
