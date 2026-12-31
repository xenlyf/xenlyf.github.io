import assert from 'node:assert/strict';
import { readFile, access } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const exists = async relative => access(path.join(root, relative));
const read = relative => readFile(path.join(root, relative), 'utf8');
const html = await read('index.html');
const manifest = JSON.parse(await readFile(path.join(root, 'manifest.webmanifest'), 'utf8'));
const packageJson = JSON.parse(await readFile(path.join(root, 'package.json'), 'utf8'));
const sw = await read('sw.js');
const themeBootstrap = await read('assets/js/theme-bootstrap.js');
const views = await read('assets/js/views.js');
const app = await read('assets/js/app.js');
const data = await read('assets/js/data.js');
const css = await read('assets/css/app.css');
const db = await read('assets/js/db.js');
const ui = await read('assets/js/ui.js');
const qa = await read('QA-REPORT.md');
const changelog = await read('CHANGELOG.md');
const readme = await read('README.md');
const { APP_VERSION, defaultState, todayKey, normaliseState, setFormatPreferences } = await import('../assets/js/data.js');
const { renderPage, renderShell } = await import('../assets/js/views.js');
const { icon } = await import('../assets/js/ui.js');
const { jsonStringChunks } = await import('../assets/js/backup.js');
const { readAndNormalizeBackup, commitBackupAfterSave } = await import('../assets/js/backup-core.js');

assert.ok(html.includes(`<script type="module" src="./assets/js/app.js?v=${APP_VERSION}"></script>`), "module script URL must match the current app version");
assert.match(html, /Content-Security-Policy/);
assert.match(themeBootstrap, /localStorage\.getItem\('xenlyf-theme'/);
assert.match(sw, /assets\/js\/theme-bootstrap\.js/);
assert.match(html, /<title>XENLYF — Personal Learning &amp; Productivity Workspace<\/title>|<title>XENLYF — Personal Learning & Productivity Workspace<\/title>/);
assert.doesNotMatch(html, new RegExp(`(?:og:title|twitter:title)[^>]*${APP_VERSION.replaceAll('.', '\\.')}(?!\\d)`));
assert.equal(manifest.name, 'XENLYF — Personal Learning & Productivity Workspace');
assert.equal(manifest.name.includes(APP_VERSION), false);
assert.equal(packageJson.version, APP_VERSION, 'package and application versions must match');
assert.ok(html.includes('XENLYF — Personal Learning & Productivity Workspace'), 'page and social preview title must be versionless');
assert.equal(manifest.display, 'standalone');
assert.ok(sw.includes(`xenlyf-shell-v${APP_VERSION}`), 'service-worker cache must match the application version');
assert.match(data, /export function studyAnalytics/);
assert.match(data, /export function taskExecutionAnalytics/);
assert.match(data, /export function assessmentAnalytics/);
assert.match(data, /export function learningOutcomeAnalytics/);
assert.match(data, /export function goalProgressAnalytics/);
assert.match(data, /export function productivityRecommendations/);
assert.match(data, /export function studyLinkOptions/);
assert.match(views, /studyLinkOptions\(s, timer\.subjectId/);
assert.match(data, /export function currentTimerBreakMs/);
assert.match(data, /export function closeTimerBreak/);
assert.match(app, /state\.timer\.breakStartedAt=Date\.now\(\)/);
assert.match(views, /id=\"timer-break-display\"/);
assert.ok(views.includes('Breaks / away time'));
assert.match(app, /function updateStudySessionLinkFields/);
assert.match(app, /data-study-link=\"subject\"/);
assert.match(app, /data-study-link=\"chapter\"/);
assert.match(app, /data-study-link=\"lecture\"/);
assert.match(views, /Analytics & productivity intelligence/);
assert.match(views, /Planned vs actual study time/);
assert.match(css, /\.p5-analytics-panel/);
assert.match(readme, /3\.4\.0 — Evidence-led analytics/);
assert.match(readme, /3\.4\.5 — Notification centre and smarter reminders/);
assert.match(qa, /Phase 5 — Analytics and productivity intelligence/);
assert.match(changelog, /3\.4\.0 — Evidence-led analytics/);
assert.match(changelog, /3\.4\.5 — Notification centre and smarter reminders/);
assert.doesNotMatch(app, /MAX_BACKUP_BYTES|20 \* 1024 \* 1024/);
assert.match(app, /jsonStringChunks\(state\)/);
assert.match(app, /commitBackupAfterSave\(restored/);
assert.match(app, /backup-worker\.js/);
assert.match(sw, /assets\/js\/backup-worker\.js/);
assert.match(views, /id=\"backup-status\"/);
assert.match(data, /export function searchWorkspaceRecords/);
assert.match(data, /search-session:/);
assert.match(data, /search-practice:/);
assert.match(data, /search-review:/);
assert.match(app, /function checkReviewNotification\(\)/);
assert.match(app, /function notificationCenter\(\)/);
assert.match(app, /function checkPlannerDigestNotification\(\)/);
assert.match(app, /function requestNotificationPermission\(\)/);
assert.match(sw, /addEventListener\('notificationclick'/);
assert.match(views, /data-action=\"open-notifications\"/);
assert.match(app, /state\.settings\.reviewNoticeDate === today/);
assert.match(views, /data-setting="dailyStudyGoalMinutes"/);
assert.match(views, /data-setting="weeklyStudyGoalMinutes"/);
assert.match(views, /id="shortcut-status"/);
assert.match(views, /aria-keyshortcuts="Control\+K Meta\+K \/"/);
assert.match(app, /const displayedWeekStart = startOfWeek\(anchor\)/);
assert.match(views, /sundayStart=s\.settings\?\.weekStartsOn==='sunday'/);
assert.match(app, /new Worker\(new URL\('.\/backup-worker\.js'/);
assert.match(app, /const result = await validateBackupInWorker\(file\)/);
assert.match(await read('assets/js/backup-worker.js'), /readAndNormalizeBackup/);
assert.match(await read('assets/js/backup-core.js'), /commitBackupAfterSave/);
assert.match(db, /function writeStateIfUnchanged\(record\)/);
assert.match(db, /XENLYF_CONFLICT/);
assert.match(db, /indexedDBAvailable\(\) \|\| lastObservedSource === 'indexedDB'/);
assert.match(db, /writeStateIfUnchanged/);
assert.match(ui, /function handleModalKeydown\(event\)/);
assert.match(ui, /last\.focus\(\{ preventScroll: true \}\)/);
assert.match(ui, /setModalBackgroundInert\(true\)/);
assert.match(ui, /returnFocus\.focus\(\{ preventScroll: true \}\)/);
assert.match(ui, /modalReturnFocus/);
assert.match(css, /body\.modal-open \{ overflow:hidden; \}/);
assert.match(views, /id=\"live-clock\" class=\"top-clock\"/);
assert.doesNotMatch(views, /class=\"top-date\"/);
assert.match(app, /function startLiveClock\(\)/);
assert.match(app, /setInterval\(updateLiveClock, 1000\)/);
assert.match(app, /function resetSectionScroll\(\)/);
assert.match(app, /resetSectionScroll\(\);/);
assert.match(app, /requestAnimationFrame\(\(\) => \{/);
assert.match(app, /topbarToggle\.hidden = visible/);
assert.match(app, /closeButton\.hidden = !visible/);
assert.match(css, /overflow-y:auto; overflow-x:clip;/);
assert.match(css, /--radius: 15px/);
assert.match(css, /--font: Inter, ui-sans-serif, system-ui/);
assert.match(css, /@media \(max-width: 600px\)/);
assert.match(css, /@media \(max-width: 380px\)/);
assert.match(css, /\.mobile-dock[\s\S]*border-radius: 16px/);
assert.match(css, /\[data-theme=\"system\"\][\s\S]*--bg: #101713/);
// Theme palette selectors must outrank the later :root design-token reset.
for (const theme of ['dark', 'dracula', 'catppuccin', 'amoled', 'system']) {
  assert.match(css, new RegExp(`html\\[data-theme=\"${theme}\"\\]\\s*\\{`), `${theme} palette selector must have higher specificity than :root`);
}
assert.match(css, /html\[data-theme=\"dark\"\][\s\S]*--bg: #101713/);
assert.match(css, /html\[data-theme=\"dracula\"\][\s\S]*--bg: #242633/);
assert.match(css, /html\[data-theme=\"catppuccin\"\][\s\S]*--bg: #1e1e2e/);
assert.match(css, /html\[data-theme=\"amoled\"\][\s\S]*--bg: #000000/);
assert.match(app, /const THEME_BROWSER_COLORS = \{/);
assert.match(app, /themeColor\.content = THEME_BROWSER_COLORS\[effectiveTheme\]/);
assert.match(app, /systemThemeQuery\.addEventListener\('change', refreshSystemTheme\)/);
assert.match(css, /\.topbar \.sidebar-toggle\[hidden\].*display:none !important/);
assert.match(css, /body\.sidebar-visible \.topbar \.sidebar-toggle \{ display:none !important; \}/);
assert.match(css, /\.sidebar::-webkit-scrollbar:horizontal \{ height:0; \}/);

// In-app Guide entry points and updated explanations.
assert.match(views, /data-action="open-help-menu"[^>]*aria-label="Help contents"/);
assert.match(views, /Guide & help/);
assert.match(views, /function renderGuide\(s\)/);
assert.match(views, /id=\"learning-library-search-input\"/);
assert.match(views, /data-learning-subject-panel/);
assert.match(views, /data-learning-chapter/);
assert.match(app, /function applyLearningLibraryFilter\(\)/);
assert.match(app, /captureLearningDisclosureState\(\);\s*page = to/);
assert.match(css, /\.lecture-list\s*\{[\s\S]*max-height:min\(55vh, 440px\)/);
// Guide numbering: the eight-step learning sequence is its own sequence;
// subsequent reference sections must not reuse its step numbers.
for (const heading of [
  '<h3>1 · Choose the right starting point</h3>',
  '<h3>2 · Learn actively from the source</h3>',
  '<h3>8 · Avoid the illusion of learning</h3>',
  '<h3>Question-solving loop</h3>',
  '<h3>Examination-preparation stages</h3>',
  '<h3>Example: one 60-minute focused study block</h3>',
]) assert.ok(views.includes(heading), `Guide numbering / heading missing: ${heading}`);
for (const obsolete of [
  '<h3>3 · The question-solving loop</h3>',
  '<h3>4 · Progress through examination preparation</h3>',
  '<h3>5 · Example: one 60-minute focused study block</h3>',
]) assert.ok(!views.includes(obsolete), `Guide contains a conflicting section number: ${obsolete}`);
for (const phrase of [
  'First-time setup', 'How each area works', 'Planner outcomes do not auto-link to tasks',
  'Local data means you own the backups', 'FSRS-7 scheduling', 'Find next free slot',
  'same minimal sidebar icon opens or closes the drawer and collapses or restores the desktop sidebar',
  'Define your own academic stages', 'there are no fixed presets', 'Data drops and problem investigations',
  'A data drop records what you noticed', 'worked examples',
  'Connected workflows & reliable records', 'Planner task → Study Time', 'Complete linked lecture when this task is completed',
  'Record Practice and retries', 'How saving is protected',
]) assert.ok(views.includes(phrase), `Guide missing: ${phrase}`);
assert.match(views, /id=\"guide-connected-workflows\"/);
assert.match(views, /guide-connected-workflows/);
assert.match(app, /guide:'Guide & help'/);
assert.match(app, /action==='open-guide'/);
assert.match(app, /function bindLectureCountMode/);
assert.match(app, /Known total/);
assert.match(app, /Unknown for now/);
assert.match(app, /Flexible \/ no fixed total/);
assert.match(app, /bindLectureCountMode\('onboardChapterCountMode'/);
assert.match(app, /bindLectureCountMode\('lectureCountMode'/);
assert.match(views, /Only Known total contributes to coverage percentages/);
assert.match(views, /Unknown and Flexible still track recorded/);
assert.match(views, /All progress statistics live once in the snapshot below/);
assert.match(views, /Course coverage not measured \(no known lecture totals\)/);
assert.match(css, /\.dashboard-evidence-note/);
assert.match(css, /\.count-mode-tag/);
assert.match(readme, /## Chapter lecture-count modes/);
assert.match(qa, /Unknown and Flexible chapters continue to store lectures/);
assert.match(changelog, /2\.8\.0 — Flexible chapter lecture counts/);
// Step-by-step onboarding: one screen per decision, with saved progress and resume actions.
for (const phrase of [
  'const ONBOARDING_STEPS', 'function onboardingProgress(step)', 'function renderOnboardingStep(step',
  'Step ${step + 1} of ${ONBOARDING_STEPS.length}', 'title: \'Welcome\'', 'title: \'About you\'', 'title: \'Subjects\'',
  'title: \'Stages\'', 'title: \'First chapter\'', 'You’re ready.',
  'onboarding-back', 'onboarding-skip-step', 'onboarding-skip', 'start-onboarding',
  'state.ui.onboardingStep = current + 1', 'state.ui.onboardingDismissed = true',
  'Progress is saved.', 'latest completed step is saved', 'reopening the app resumes the wizard',
]) assert.ok(app.includes(phrase), `Onboarding missing: ${phrase}`);
assert.match(data, /onboardingStarted: false, onboardingStep: 0/);
assert.match(data, /base\.ui\.onboardingStep = Math\.max\(0, Math\.min\(5/);
const modalUi = await read('assets/js/ui.js');
assert.match(modalUi, /cancelLabel = 'Cancel'/);
assert.match(views, /Start guided setup/);
assert.match(views, /Run guided setup again/);
assert.match(css, /\.onboarding-progress/);
assert.match(css, /\.onboarding-step-body/);


// Multi-subject examination functionality remains present.
assert.match(app, /name=\\"subjectIds\\"/);
assert.match(app, /fd\.getAll\('subjectIds'\)/);
assert.match(app, /testResultForm/);
assert.match(data, /export function examSubjectIds/);
assert.match(data, /export function detachSubjectFromExams/);
assert.match(data, /legacy single-subject exams/);
assert.match(views, /Subjects & coverage/);
assert.match(views, /Exam syllabus/);
assert.match(data, /chapterExamMappings/);
assert.match(data, /Duplicate chapter-to-exam syllabus mapping/);
assert.match(app, /chapterExamMappingForm/);
assert.match(app, /unlink-chapter-exam/);
assert.match(views, /Cross-exam syllabus matrix/);
assert.match(views, /map-chapter-exam:/);
assert.match(views, /exam-specific preparation progress/);
assert.match(views, /Academic stage/);
assert.match(views, /matrix-stage-group/);
assert.match(views, /there are no fixed stage presets/);
assert.match(views, /Chapter View groups results first by subject and then by academic stage/);
assert.match(app, /function manageAcademicStages\(\)/);
assert.match(app, /function academicStageForm\(existing=null\)/);
assert.match(app, /Add academic stage/);
assert.match(app, /Rename academic stage/);
assert.match(app, /Delete academic stage/);
assert.match(data, /academicStage/);
const blankLearningMarkup = renderPage(defaultState(), 'learning');
assert.match(blankLearningMarkup, /Manage stages/);
assert.match(blankLearningMarkup, /there are no fixed stage presets/);
assert.doesNotMatch(blankLearningMarkup, /<option value="foundation"/);
const customStageView = normaliseState({
  academicStages: [{ id: 'stage-prep', name: 'My Preparation Phase', order: 0 }],
  subjects: [{ id: 'math-stage-view', name: 'Mathematics' }],
  chapters: [{ id: 'arith-stage-view', subjectId: 'math-stage-view', name: 'Arithmetic', academicStage: 'stage-prep', totalLectures: 4 }],
});
assert.match(renderPage(customStageView, 'learning'), /My Preparation Phase/);
const stagedMatrix = normaliseState({
  subjects: [{ id: 'math', name: 'Mathematics' }],
  chapters: [
    { id: 'arith', subjectId: 'math', name: 'Arithmetic', academicStage: 'foundation' },
    { id: 'quad', subjectId: 'math', name: 'Quadratic equations', academicStage: 'secondary' },
  ],
  exams: [{ id: 'jee', name: 'JEE Main', subjectIds: ['math'], date: '2027-04-01' }],
});
stagedMatrix.ui.matrixFilters = { ...stagedMatrix.ui.matrixFilters, mode: 'exam', examId: 'jee', stage: 'foundation' };
const stageFilteredMarkup = renderPage(stagedMatrix, 'learning').split('<section class=\"panel syllabus-matrix-panel\">')[1] || '';
assert.match(stageFilteredMarkup, /Arithmetic/);
assert.doesNotMatch(stageFilteredMarkup, /Quadratic equations/);
stagedMatrix.ui.matrixFilters = { ...stagedMatrix.ui.matrixFilters, mode: 'chapter', stage: 'all' };
const groupedMarkup = (renderPage(stagedMatrix, 'learning').split('<section class=\"panel syllabus-matrix-panel\">')[1] || '');
assert.match(groupedMarkup, /matrix-subject-group/);
assert.match(groupedMarkup, /matrix-stage-group/);
assert.match(groupedMarkup, /Quadratic equations/);


// Examples exist in the actual Ritual, Command Centre, and Problem Solving pages.
const ritualMarkup = renderPage(defaultState(), 'ritual');
assert.match(ritualMarkup, /See a filled-in example/);
assert.match(ritualMarkup, /Behaviour observations and problem investigations live in Problem Solving/);
assert.doesNotMatch(ritualMarkup, /Data drops & observations|data-action=\"new-observation\"/);
const commandMarkup = renderPage(defaultState(), 'command');
assert.match(commandMarkup, /Your three long-term directions/);
assert.match(commandMarkup, /Simple examples of measurable goals/);
assert.match(commandMarkup, /Finish and publish one portfolio project/);
assert.match(commandMarkup, /Complete a defined training programme/);
assert.match(commandMarkup, /Complete a set of chapters/);
assert.doesNotMatch(commandMarkup, /Motivation check|Autonomy|Competence|Relatedness/);
const problemMarkup = renderPage(defaultState(), 'problems');
assert.match(problemMarkup, /General data-drop examples/);
assert.match(problemMarkup, /Recent data drops/);
assert.match(problemMarkup, /data-action=\"new-observation\"/);
assert.match(problemMarkup, /Worked example: I keep quitting work after starting/);
assert.match(problemMarkup, /Worked example: I feel unhappy \/ dissatisfied/);
assert.match(app, /Examples of general data drops/);
assert.match(app, /Worked example 1: I keep quitting work after starting/);
assert.match(views, /single home for recent data drops/);
assert.match(views, /does not contain data drops or problem investigations/);
assert.match(app, /Worked example 2: I feel unhappy \/ dissatisfied/);
assert.match(app, /function manageAcademicStages\(\)/);
assert.match(app, /academicStage/);
assert.match(app, /Example: measurable long-term goal/);

// Task time-block UI: manual times, automatic next-slot suggestion, and recurrence options.
assert.match(app, /suggestNextTimeSlot/);
assert.ok(app.includes('data-action="suggest-task-time"'));
assert.match(app, /field\('Suggested block length','suggestDuration'/);
assert.match(app, /Advanced recurrence options/);
assert.match(app, /Maximum occurrences/);
assert.match(app, /repeatUntil/);
assert.match(app, /repeatWeekdays/);
assert.match(data, /export function taskTimeConflict/);
assert.match(data, /export function suggestNextTimeSlot/);
assert.match(data, /export function nextTaskDate/);
assert.match(data, /export function recurrenceLabel/);
const plannerState = defaultState();
plannerState.tasks.push({
  id: 'timed-task', title: 'Deep work', date: todayKey(),
  startTime: '09:00', endTime: '10:00', priority: 'high', done: false,
  recurrence: { frequency: 'none' },
});
setFormatPreferences({ timeFormat: '24h' });
const plannerMarkup = renderPage(plannerState, 'planner');
assert.match(plannerMarkup, /09:00/);
assert.match(plannerMarkup, /10:00 · 60m/);
assert.match(plannerMarkup, /How to use Planner/);
assert.match(plannerMarkup, /Repeat week next week/);
assert.match(plannerMarkup, /What happens when I repeat the week/);

// Mobile drawer has independent close controls and startup always resets to Today.
const shell = renderShell(defaultState(), 'today');
assert.match(shell, /class="sidebar-scrim" data-action="close-menu"/);
assert.match(shell, /class="icon-button sidebar-close" data-action="toggle-menu"/);
assert.match(shell, /class="topbar-action sidebar-toggle" data-action="toggle-menu" aria-expanded="true"/);
assert.match(shell, /<rect x=\"3\" y=\"3\" width=\"18\" height=\"18\" rx=\"2\"\/><path d=\"M9 3v18\"/);
assert.match(shell, /Help contents/);
assert.match(shell, /Skip to main content/);
assert.match(shell, /aria-current=\"page\"/);
assert.match(shell, /id=\"page-content\" tabindex=\"-1\" aria-label=\"Page content\"/);
assert.match(css, /\.skip-link:focus \{ transform:translateY\(0\); \}/);
assert.match(views, /icon\('clipboardList',17\)/);
assert.match(data, /id: 'learning', label: 'Learning', icon: 'graduationCap'/);
assert.match(views, /icon\('clipboardList',16\)/);
assert.notEqual(icon('graduationCap'), icon('clipboardList'), 'Learning and Guide & Help must render different SVG artwork');
assert.match(shell, /m2 10 10-5 10 5-10 5-10-5Z/);
assert.match(shell, /<rect x=\"5\" y=\"4\" width=\"14\" height=\"17\" rx=\"2\"/);
assert.match(shell, /class=\"icon-button sidebar-close\"[^>]*>\s*<svg class=\"icon\" width=\"18\" height=\"18\"/);
assert.match(shell, /class=\"topbar-action sidebar-toggle\"[^>]*>\s*<svg class=\"icon\" width=\"18\" height=\"18\"/);
assert.equal((shell.match(/<rect x=\"3\" y=\"3\" width=\"18\" height=\"18\" rx=\"2\"\/><path d=\"M9 3v18\"\/?>/g) || []).length, 2, 'same sidebar glyph appears on both controls');
assert.doesNotMatch(shell, /icon\('close'/);
assert.match(shell, /data-action="toggle-menu" aria-expanded="false" aria-controls="sidebar"/);
assert.match(app, /if\(event\.key==='Escape'&&menuOpen\)\{setMenuOpen\(false\);return;\}/);
assert.match(app, /page = NOTIFICATION_PAGES\.has\(requestedPage\) \? requestedPage : 'today';[\s\S]*?state\.ui\.activePage=page;rebalanceAdaptiveReviews\(state\)/);
assert.match(app, /scrim\?\.setAttribute\('aria-hidden', String\(!menuOpen\)\)/);
assert.match(app, /function toggleSidebar\(\)/);
assert.match(app, /desktopSidebarOpen/);
assert.match(app, /if\s*\(mobileSidebarLayout\(\)\)\s*setMenuOpen\(false\)/);
assert.match(css, /body\.sidebar-collapsed \.sidebar/);
assert.match(css, /\.sidebar-close \{ display:grid; flex:none; \}/);
assert.match(css, /\.sidebar-close \{ display:grid; position:relative; z-index:3; \}/);
assert.doesNotMatch(css, /close-icon-(desktop|mobile)/);
assert.match(views, /Repeat week next week/);
assert.match(app, /function copyDisplayedWeekToNext\(\)/);
assert.match(data, /copiedFromWeek/);
assert.match(app, /copyOneOffTasksToNextWeek/);
assert.match(app, /Weekly outcomes are not copied/);

assert.match(app, /state\.settings=\{\.\.\.defaultState\(\)\.settings\}/, 'preference reset restores the complete current settings defaults');
assert.match(css, /\.sidebar-scrim\.visible \{ opacity:1; visibility:visible; pointer-events:auto;/);
assert.match(css, /\.topbar \.sidebar-toggle \{ display:grid; position:relative; z-index:42; touch-action:manipulation; \}/);

// Adaptive retrieval: same-day + next-day, then FSRS-7 quality-based updates and capacity queue.
for (const source of [app, data, views]) assert.match(source, /FSRS-7/);
assert.match(data, /export function createInitialReviewSequence/);
assert.match(data, /export function scheduleAfterReview/);
assert.match(data, /export function rebalanceAdaptiveReviews/);
assert.match(data, /stabilityLong/);
assert.match(data, /desiredRetention: 0\.9/);
assert.match(data, /nearestExamDateForLecture/);
assert.match(views, /Daily planning capacity/);

// Contrast checks for body, secondary, and subtle text tokens in each built-in palette.
function cssRule(selector) {
  const index = css.indexOf(selector);
  assert.notEqual(index, -1, `Missing theme selector: ${selector}`);
  const open = css.indexOf('{', index);
  const close = css.indexOf('}', open);
  return css.slice(open + 1, close);
}
function token(rule, name) {
  const value = rule.match(new RegExp(`--${name}:\\s*(#[0-9a-fA-F]{3,8})`))?.[1];
  assert.ok(value, `Missing --${name} in theme rule`);
  return value;
}
function luminance(hex) {
  let value = hex.slice(1);
  if (value.length === 3) value = [...value].map(ch => ch + ch).join('');
  const channels = [0, 2, 4].map(i => parseInt(value.slice(i, i + 2), 16) / 255).map(v => v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
  return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
}
function contrast(a, b) {
  const values = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (values[0] + 0.05) / (values[1] + 0.05);
}
const paletteRules = [
  [':root', 'Light'],
  ['[data-theme="dark"]', 'Dark'],
  ['[data-theme="dracula"]', 'Dracula'],
  ['[data-theme="catppuccin"]', 'Catppuccin'],
  ['[data-theme="amoled"]', 'AMOLED'],
  ['[data-theme="system"]', 'System dark'],
];
for (const [selector, label] of paletteRules) {
  const rule = cssRule(selector);
  const surface = token(rule, 'surface');
  const ink = token(rule, 'ink');
  const muted = token(rule, 'muted');
  const subtle = token(rule, 'subtle');
  assert.ok(contrast(ink, surface) >= 7, `${label}: primary text contrast should be strong`);
  assert.ok(contrast(muted, surface) >= 4.5, `${label}: secondary text must meet 4.5:1`);
  assert.ok(contrast(subtle, surface) >= 4.5, `${label}: subtle text must meet 4.5:1`);
  assert.ok(contrast(token(rule, 'accent-button-text'), token(rule, 'accent')) >= 4.5, `${label}: primary button text must meet 4.5:1`);
  assert.ok(contrast(token(rule, 'accent-ink'), token(rule, 'accent-2')) >= 4.5, `${label}: active accent text must meet 4.5:1`);
  assert.ok(contrast(token(rule, 'red-button-text'), token(rule, 'red')) >= 4.5, `${label}: destructive button text must meet 4.5:1`);
  for (const [foreground, background] of [['gold','gold-bg'],['red','red-bg'],['blue','blue-bg'],['purple','purple-bg']]) {
    assert.ok(contrast(token(rule, foreground), token(rule, background)) >= 4.5, `${label}: ${foreground} status text must meet 4.5:1`);
  }
  assert.ok(token(rule, 'toast-bg'));
  assert.ok(token(rule, 'toast-error-bg'));
}

// Branding: source framework name is not displayed or promoted in the product/docs.
for (const [label, text] of [['views', views], ['app', app], ['README', readme], ['QA report', qa], ['changelog', changelog]]) {
  assert.doesNotMatch(text, /Attack Mode/i, `${label} should not mention the removed framework name`);
}

for (const route of ['today', 'learning', 'study', 'reviews', 'planner', 'recovery', 'ritual', 'command', 'problems', 'settings', 'guide']) {
  assert.match(renderPage(defaultState(), route), /<h1>/, `route ${route} should render a page heading`);
}
assert.match(renderShell(defaultState(), 'today'), /Help contents/);
assert.match(renderShell(defaultState(), 'today'), />Recovery<\/span>/);
assert.match(renderPage(defaultState(), 'recovery'), /Missed Planner tasks/);
assert.match(renderPage(defaultState(), 'recovery'), /Overdue reviews/);
assert.match(renderPage(defaultState(), 'recovery'), /No missed tasks/);
assert.match(views, /data-action=\"recovery-reschedule-task:/);
assert.match(app, /function recoverySplitTask\(/);
assert.match(app, /function recoverySkipTask\(/);
assert.match(app, /function recoveryDeferReview\(/);
assert.match(app, /if \(lines.length > 10\) throw new Error/);
assert.match(app, /task.date < todayKey\(\)/);
const commandView = renderPage(defaultState(), 'command');
assert.match(commandView, /Your three long-term directions/);
for (const label of ['Wealth','Strength','Intelligence','Long-term goals','actions this week','Open Planner']) assert.ok(commandView.includes(label), `Command Centre missing ${label}`);
assert.doesNotMatch(commandView, /Motivation check|Autonomy|Competence|Relatedness|Become incredibly rich|Become muscular|Become intelligent/);
assert.match(renderPage(defaultState(), 'settings'), /data-page="guide"/);

for (const file of [
  'assets/css/app.css', 'assets/js/theme-bootstrap.js', 'assets/js/app.js', 'assets/js/data.js', 'assets/js/db.js', 'assets/js/ui.js', 'assets/js/views.js',
  'assets/icons/favicon.svg', 'assets/icons/icon-192.png', 'assets/icons/icon-512.png',
  'manifest.webmanifest', 'sw.js', 'README.md', 'QA-REPORT.md', 'CHANGELOG.md', '.nojekyll',
]) await exists(file);

for (const icon of manifest.icons) {
  const bytes = await readFile(path.join(root, icon.src));
  assert.equal(bytes.subarray(0, 8).toString('hex'), '89504e470d0a1a0a', `${icon.src} must be a PNG`);
}
for (const asset of [
  './', './index.html', './manifest.webmanifest', './assets/css/app.css',
  './assets/js/app.js', './assets/js/db.js', './assets/js/data.js', './assets/js/ui.js', './assets/js/views.js',
  './assets/icons/favicon.svg', './assets/icons/icon-192.png', './assets/icons/icon-512.png',
]) assert.ok(sw.includes(`'${asset}`), `Service worker app-shell is missing ${asset}`);


const appSource = await readFile(new URL('../assets/js/app.js', import.meta.url), 'utf8');
const cssSource = await readFile(new URL('../assets/css/app.css', import.meta.url), 'utf8');
assert.match(appSource, /data-stage-reorder="up"/);
assert.match(appSource, /data-stage-reorder="down"/);
assert.match(appSource, /querySelectorAll\('\[data-stage-reorder\]'\)/);
assert.match(cssSource, /academic-stage-move-up \.icon \{ transform:rotate\(180deg\); \}/);


// Fullscreen-exit and window-resize resilience: dynamic viewport measurement,
// responsive header sizing, and an independently scrollable sidebar.
assert.match(app, /function syncViewportLayout\(\)/);
assert.match(app, /fullscreenchange/);
assert.match(app, /visualViewport\?\.addEventListener\('resize'/);
assert.match(app, /orientationchange/);
assert.match(css, /--xenlyf-viewport-height/);
assert.match(css, /min-height:100dvh/);
assert.match(css, /overflow-y:auto; overflow-x:clip; overscroll-behavior-y:contain; scrollbar-gutter:stable/);
assert.match(css, /\.topbar-right \{ flex:1 1 auto; justify-content:flex-end; \}/);
assert.match(css, /@media \(max-width:1100px\)/);
assert.match(css, /\.crumb \{ display:none; \}/);
assert.match(css, /max-width:240px; min-width:130px; flex:0 1 240px/);
assert.match(css, /@supports not \(overflow: clip\)/);
// Light mode must redeclare its full palette after the later :root token refresh.
const lightThemeBlock = css.match(/html\[data-theme=\"light\"\]\s*\{([^}]*)\}/g) || [];
assert.ok(lightThemeBlock.some(block => /--bg:\s*#f4f7f4/.test(block) && /--surface:\s*#ffffff/.test(block) && /--ink:\s*#1b2921/.test(block)), 'Light theme must explicitly restore background, surface and text tokens after design-token overrides');
assert.match(css, /html\[data-theme=\"light\"\][\s\S]*--shadow-soft:/);

console.log('XENLYF build checks passed.');

// Today uses one evidence snapshot; daily content stays action-oriented.
const todayMarkup = renderPage(defaultState(), 'today');
assert.match(todayMarkup, /All progress statistics live once in the snapshot below/);
assert.doesNotMatch(todayMarkup, /Saved sessions today|Lectures completed|Recall sessions|Questions attempted/);

// Prompt service-worker discovery and ensure an already-open app adopts the new shell.
assert.match(app, /navigator\.serviceWorker\.register\(`\.\/sw\.js\?v=\$\{encodeURIComponent\(APP_VERSION\)\}`, \{ updateViaCache: 'none' \}\)/);
assert.match(app, /registration\.update\(\)/);
assert.match(app, /addEventListener\('controllerchange'/);
assert.match(app, /location\.reload\(\)/);
assert.match(app, /addEventListener\('visibilitychange'/);
assert.match(app, /startServiceWorkerUpdates\(\);\s*init\(\)\.catch/);
assert.match(sw, /cache: 'reload'/);
assert.match(sw, /cache: 'no-cache'/);
assert.match(sw, /request\.destination/);
assert.match(sw, /XENLYF_VERSION/);
assert.match(sw, /SKIP_WAITING/);
assert.ok(html.includes(`app.js?v=${APP_VERSION}`), 'HTML module script must use current version');
assert.ok(html.includes(`app.css?v=${APP_VERSION}`), 'HTML stylesheet must use current version');
assert.ok(html.includes(`theme-bootstrap.js?v=${APP_VERSION}`), 'Theme bootstrap must use current version');
for (const asset of ['./manifest.webmanifest', './assets/js/theme-bootstrap.js', './assets/css/app.css', './assets/js/app.js']) {
  assert.ok(sw.includes(`'${asset}?v=${APP_VERSION}'`), `Service worker must precache the versioned asset ${asset}`);
}
assert.match(css, /color-scheme: only light !important/);
assert.match(app, /localStorage\.setItem\('xenlyf-theme'/);
assert.match(app, /colorScheme\.content = effectiveTheme === 'light' \? 'light' : 'dark'/);
