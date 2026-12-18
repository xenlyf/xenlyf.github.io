# Phase 12 — Faster update delivery

## Root cause
A service worker can install and claim clients without replacing JavaScript already executing in an open document. The previous app registered the worker but did not explicitly request an immediate update check or reload a controlled tab after a new worker took control. Cache-first navigation could also serve a stale HTML entry point.

## Changes
- Explicit `registration.update()` after registration.
- `updateViaCache: none` for the worker script update check.
- Recheck when a suspended tab becomes visible.
- Reload an already-controlled document on `controllerchange`.
- Network-first navigation with cached-shell offline fallback.
- New cache identity and app version: 3.4.7.

## Data safety
No database schema changes, migrations, or storage clearing. Reloading the app does not clear IndexedDB or local storage.

## Hosting caveat
The origin/CDN must publish the new `sw.js` and app assets together and must not pin `sw.js` behind a long-lived immutable cache header. A client cannot discover files that the server/CDN has not deployed or continues to hide.
