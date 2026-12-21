# Phase 14 — Help and Guide numbering correction (3.4.9)

## Audit finding

The *How to study effectively* section contained a clear numbering collision. Its main learning sequence was already numbered 1–8, but three later, separate reference sections reused 3, 4 and 5. This made the guide appear to skip or duplicate steps.

## Correction

- Preserved the eight-step learning sequence and its existing order.
- Changed the separate question-solving loop heading to an unnumbered section title; its six internal actions remain numbered 1–6.
- Changed the examination-preparation and 60-minute example headings to unnumbered section titles; their contents and order are unchanged.
- Kept other independent sequences (quick start, review explanation, area cards and connected workflows) numbered locally from their own starting point.
- Added build assertions to prevent the conflicting headings from returning.

No help content was removed, no navigation / anchor IDs changed, and no database or user-data changes were made.
