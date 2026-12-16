# XENLYF 3.3.3 — QA report

## Automated checks

- `npm test`: passed all five suites — data persistence, smoke, features, connected workflows and build checks.
- JavaScript syntax checks (`app.js`, `views.js`, `data.js`, `sw.js`, and the updated test scripts): passed.
- Build assertions: passed for the live clock, sidebar toggle state and keyboard visibility, horizontal overflow clipping, and section scroll reset.
- ZIP integrity: verified after packaging.

## Implemented interface changes

- The top bar shows a live local clock with hours, minutes and seconds instead of repeating the date shown in Today.
- When the sidebar is open, its close control is the only visible sidebar toggle. The top-bar toggle is hidden and removed from keyboard navigation. When the sidebar is closed, the top-bar control is available.
- Sidebar state is resynchronised when the viewport changes between desktop and mobile layouts.
- The sidebar retains vertical scrolling but clips horizontal overflow and hides any horizontal scrollbar track.
- Navigating to a section resets the document, main area and page-content scroll positions to the top, including a post-layout reset to prevent the old position from returning.
- Unknown and Flexible chapters continue to store lectures without using a misleading coverage denominator.

## Not verified in this environment

- Live browser/device visual testing and real interaction across supported browsers.
- Deployed service-worker update and offline reload.
- Screen-reader and full WCAG audit.

Automated tests do not replace deployed-browser verification. Export a JSON backup before replacing deployed files. No data schema migration is included or required.
