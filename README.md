# XENLYF 2.0

A standalone, local-first personal operating system for structured learning, execution, reflection, and long-term direction.

## Start using it

XENLYF has no build step, package installation, paid backend, account, or API dependency.

For local use, serve the folder over localhost (the service worker requires a secure context):

```bash
python -m http.server 8000
```

Then open <http://localhost:8000> in a modern browser. Keep the browser profile and site data intact: your workspace is stored in that browser's local database.

Opening `index.html` directly with `file://` is not the recommended path. Use localhost or deploy over HTTPS so browser storage and the offline service worker behave consistently.

## What is included

- **Today:** next recommended action, priorities, deadlines, reviews, study activity, and distinct coverage / recall / practice indicators.
- **Learning:** Subject → Chapter → Lecture, editable lecture totals, notes, completion, and linked history.
- **Active recall:** remembered / forgotten concepts, recall quality, attempts, and a review suggestion.
- **Question practice:** homework and extra questions, attempted / solved / remaining, time, important questions, and retry flags.
- **Reviews:** due, overdue, upcoming, and completed queue, plus a monthly calendar and exam markers.
- **Study time:** start, pause, resume, stop-and-save, manual sessions, optional subject / chapter / lecture links, and subject / activity summaries.
- **Exams:** create one examination with multiple linked subjects, enter exam-specific syllabus coverage for each subject, view each subject’s overall course lecture coverage separately for context, and record subject-specific practice-test results under that single exam.
- **Planner:** seven-day view, priorities, weekly outcomes, completion, and recurring tasks.
- **Ritual & vision:** morning and evening reflection, habits, daily principle, data drops, and vision milestones.
- **Command Centre:** Rich, Muscular, and Intelligent pillars with goals, numeric milestones, actions, and autonomy / competence / relatedness prompts.
- **Problem solving:** objective data drops, trigger and pattern investigation, controllability, long-term impact, practical solution checks, and an editable “when I mess up” script.
- **Guide & help:** an in-app operating guide explaining what each area does, how to use its controls, the daily / weekly workflows, and important automation and data limitations. It is always available from the top-bar help button and sidebar.
- **Settings:** system / light / dark / Dracula / Catppuccin / AMOLED themes, JSON export / import, copy backup, interface reset, and factory reset.

Existing version 2.0.1 single-subject exam records are migrated automatically to the new multi-subject structure when the workspace loads. Existing practice-test results are linked to the exam’s only subject where that is unambiguous. The app starts with an empty workspace for new users. Metrics are derived from actual records; the app does not seed fake activity or claim that lecture completion equals mastery.

## Technology and architecture

- Plain HTML, CSS, and native JavaScript ES modules.
- IndexedDB is the primary store. A localStorage fallback is used when IndexedDB is unavailable.
- One workspace record contains the structured collections and settings. Saves are serialized to avoid overlapping writes.
- `assets/js/data.js` contains the data model, date / progress helpers, and simple review intervals.
- `assets/js/db.js` handles local persistence and backup-state normalization.
- `assets/js/ui.js` contains reusable UI primitives, dialogs, and notifications.
- `assets/js/views.js` renders the page views and shared navigation.
- `assets/js/app.js` coordinates interaction, validation, navigation, and workflows.
- `assets/css/app.css` contains the responsive design system and theme tokens.
- `manifest.webmanifest` and `sw.js` provide the installable PWA shell and versioned offline cache.

There are no third-party runtime libraries or remote font dependencies.

## Themes and navigation

Choose **System**, **Light**, **Dark**, **Dracula**, **Catppuccin**, or **AMOLED** in Settings. Desktop uses a full workspace navigation rail. Mobile uses a persistent bottom dock plus a synchronised More / menu drawer for the remaining areas.

## Backups and data safety

Use **Settings → Data management → Export JSON** regularly. The backup contains the workspace collections, preferences, and profile data. Keep a copy outside the browser (for example, on a computer or a private drive you control).

Use **Import JSON** to restore. The importer checks that the backup is an object, collection values are arrays, records are objects, IDs use a restricted safe character set, and IDs are not duplicated within a collection. It rejects malformed input before replacing the current workspace. This is structural validation, not a full semantic audit of every possible relationship in a hand-edited backup.

- **Reset interface** clears UI preferences while retaining study and personal records.
- **Factory reset** deletes the local workspace after confirmation.
- Clearing browser site data, changing browser profiles, or changing the deployed origin can make the current local workspace inaccessible. Export first.

## GitHub Pages deployment

1. Create a new GitHub repository and upload the **contents** of this folder to the repository root (including `index.html`, `assets/`, `manifest.webmanifest`, and `sw.js`).
2. Commit and push to the `main` branch.
3. In the repository, open **Settings → Pages**.
4. Under **Build and deployment**, select **Deploy from a branch**, choose `main` and `/(root)`, then save.
5. Open the HTTPS URL GitHub Pages provides. On first load, allow the app shell to cache; install it from the browser menu if desired.

The app uses relative asset paths and a relative PWA scope, so it can run from a repository subpath. Do not move only `index.html`; preserve the folder structure. If you publish from `/docs` instead, copy the complete contents of this folder into `/docs` and choose that folder in Pages settings.

## Privacy and limitations

- Data stays in the current browser profile and origin. There is no account, server, cloud sync, or automatic remote backup.
- Browser reminders are checked when the app opens; they are not guaranteed background or exact-time alarms.
- Review scheduling is a transparent rule: difficult = 1 day, partial = 3 days, strong = 7 days. It is not AI and does not adapt statistically.
- Vision references accept a URL; there is no local image upload or media library.
- Local-first PWA installation and offline caching depend on browser support and require localhost or HTTPS.
- The app is a personal organization tool, not a medical, financial, or professional advisory service.

See [QA-REPORT.md](./QA-REPORT.md) for verification details and remaining test limitations.
