# Phase 13 — Brave mobile theme and reliable app updates (3.4.8)

## Findings

The prior update delivery change still used cache-first responses for JavaScript and CSS. A page refresh could therefore receive fresh HTML while its module graph remained stale in the service-worker cache. The earlier update registration also ran after the initial workspace load, leaving a window in which a controller change could be missed.

The Light palette was declared, but the light scheme did not explicitly opt out of browser dark-scheme transformations. This matters on mobile Chromium-derived browsers that offer automatic dark treatment.

## Changes

- Light mode now declares `color-scheme: only light`, restores the complete palette at the end of the stylesheet, and pins the page canvas to the light background. Native form controls follow the selected scheme.
- A small pre-paint bootstrap reads a non-authoritative localStorage theme hint to apply the last selected appearance before the main CSS loads. IndexedDB remains the source of truth and reconciles the hint after startup.
- App theme changes update the hint and the `color-scheme` browser metadata.
- The service worker precaches the current shell using reload-mode requests.
- Navigation HTML, JavaScript modules, CSS, and manifest requests now use network-first revalidation with cached offline fallback. This prevents a refresh from intentionally preferring stale application code.
- Service-worker registration now starts before workspace initialization and uses a release-versioned script URL, plus an explicit update check on opening, page restoration, and foreground return.
- The worker announces its version to open clients; mismatched clients reload once for that version.
- Main HTML asset URLs include a release query to avoid stale CDN/browser entries.

## Data safety

No database schema change, migration, storage clear, or user-data reset. The localStorage theme value is only an appearance bootstrap hint; the stored application setting in IndexedDB remains authoritative.

## Verification boundary

Automated source/build tests, JavaScript syntax checks, CSS parsing, JSON validation, fresh-ZIP extraction tests, and archive integrity are run for this release. These checks do not prove live Brave-on-Android rendering or hosting/CDN update timing. That requires testing the deployed origin on the affected device.

## Deployment requirement

Deploy the full 3.4.8 directory together. Configure the host/CDN to revalidate `sw.js` (not serve it as immutable for long periods). The release-versioned `sw.js?v=3.4.8` URL helps avoid stale cache entries, but a CDN configured to ignore query strings or pin an old origin response can still serve the wrong file.
