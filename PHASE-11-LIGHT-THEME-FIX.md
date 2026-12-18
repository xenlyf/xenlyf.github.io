# Phase 11 — Light theme correction (3.4.6)

## Root cause

The redesigned stylesheet contains a later `:root` design-token refresh. The explicit `html[data-theme="light"]` rule previously changed only `color-scheme`, not the palette variables. Because the later `:root` rule redefined the light tokens, selecting Light could leave the refreshed palette looking dark/inconsistent even though the saved preference and `data-theme` attribute were correct.

## Fix

- Re-declared the complete light palette under `html[data-theme="light"]` after the design-token refresh, giving the selected theme higher selector specificity.
- Preserved the existing Dark, Dracula, Catppuccin, AMOLED and System palettes.
- Bumped app/package/manifest/service-worker cache version to 3.4.6.
- Added a build regression assertion that requires the Light theme to explicitly define its background, surface and text palette after the design-token refresh.
- No data schema change, migration or user-data reset.

## Validation

- Full automated test command: passed (11 test stages/commands).
- CSS syntax/parser check: passed in the existing QA pipeline.
- Fresh ZIP extraction and test: pending final packaging verification.
- Live browser visual test: not performed in this environment; verify Light, Dark and System on a deployed browser after updating.
