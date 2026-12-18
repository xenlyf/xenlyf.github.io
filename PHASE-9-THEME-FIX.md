# Phase 9 — Theme selection repair

**Release:** XENLYF 3.4.4

## Root cause

The original theme palette rules were declared near the top of `assets/css/app.css` using selectors such as `[data-theme="dark"]`. A later Phase 2 design-system block introduced another `:root` rule that redefined the same color variables. Both selectors have the same CSS specificity (one pseudo-class / attribute selector), so the later `:root` block won the cascade. As a result, the stored theme setting and active picker state changed, but most visible theme tokens remained the default light palette.

## Fixes

- Increased the theme palette selector specificity to `html[data-theme="…"]` for Light, Dark, Dracula, Catppuccin, AMOLED and System. These selectors now outrank the later `:root` defaults.
- Preserved the existing color palettes and preference values. Dark palette soft shadows now also use dark-mode shadow values rather than inheriting the light default.
- Updated the browser / installed-app `theme-color` metadata when the selected theme changes.
- Added a `prefers-color-scheme` change listener so System mode updates browser chrome metadata when the operating-system appearance changes. The CSS continues to handle the actual System palette.
- Added build assertions to prevent a later base `:root` rule from silently overriding the selected theme again.
- Bumped app, package, manifest and service-worker cache identifiers to 3.4.4.

## Data and compatibility

- No user records are changed.
- No database schema migration.
- Existing saved theme preference values remain valid: `system`, `light`, `dark`, `dracula`, `catppuccin`, `amoled`.
- No runtime dependency or external API added.

## Verification

- Full automated regression suite executed with `npm test`.
- Theme-selector specificity and all palette background tokens are asserted in the build checks.
- JavaScript syntax, JSON metadata, CSS parse and ZIP integrity checks are performed for the release.
- Real-browser visual confirmation remains an outstanding environment limitation; do not interpret source-level and automated checks as a physical-browser pass.
