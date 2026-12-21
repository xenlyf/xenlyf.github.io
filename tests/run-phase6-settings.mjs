import assert from 'node:assert/strict';
import {
  defaultState, normaliseState, setFormatPreferences, formatDate, formatLongDate,
  formatTime, formatLiveTime, startOfWeek, weekDates, searchWorkspaceRecords, todayKey,
} from '../assets/js/data.js';
import { renderPage, renderShell } from '../assets/js/views.js';
import { readFile } from 'node:fs/promises';

const base = defaultState();
assert.equal(base.settings.dateFormat, 'system');
assert.equal(base.settings.timeFormat, 'system');
assert.equal(base.settings.weekStartsOn, 'monday');
assert.equal(base.settings.dailyStudyGoalMinutes, 0);
assert.equal(base.settings.weeklyStudyGoalMinutes, 0);
assert.equal(base.settings.reviewNotifications, false);

// Older backups inherit the new preference defaults; malformed optional preferences
// are normalized instead of leaking unexpected values into formatters or calculations.
const normalized = normaliseState({ settings: {
  dateFormat: 'martian', timeFormat: 'minutes-only', weekStartsOn: 'friday',
  dailyStudyGoalMinutes: '   ', weeklyStudyGoalMinutes: 999999,
  reviewNotifications: 'true', reviewNoticeDate: 'tomorrow',
} });
assert.equal(normalized.settings.dateFormat, 'system');
assert.equal(normalized.settings.timeFormat, 'system');
assert.equal(normalized.settings.weekStartsOn, 'monday');
assert.equal(normalized.settings.dailyStudyGoalMinutes, 0, 'blank target remains disabled rather than NaN');
assert.equal(normalized.settings.weeklyStudyGoalMinutes, 10080, 'weekly target is bounded to seven days');
assert.equal(normalized.settings.reviewNotifications, false, 'string booleans are not trusted');
assert.equal(normalized.settings.reviewNoticeDate, '');

const day = '2026-12-18';
setFormatPreferences({ dateFormat: 'dmy', timeFormat: '12h', weekStartsOn: 'monday' });
assert.equal(formatDate(day, { day: '2-digit', month: '2-digit', year: 'numeric' }), '18/12/2026');
assert.equal(formatDate(day), '18/12/2026', 'DMY preference is applied to compact date labels as well');
assert.match(formatTime('15:05'), /3:05\s?PM/i);
assert.match(formatTime('00:07'), /12:07\s?AM/i);
assert.match(formatLiveTime(new Date(2026, 11, 18, 15, 5, 9)), /PM/i);
assert.equal(todayKey(startOfWeek(new Date(2026, 11, 18))), '2026-12-14');
assert.equal(todayKey(weekDates(new Date(2026, 11, 18))[0]), '2026-12-14');

setFormatPreferences({ dateFormat: 'mdy', timeFormat: '24h', weekStartsOn: 'sunday' });
assert.equal(formatDate(day, { day: '2-digit', month: '2-digit', year: 'numeric' }), '12/18/2026');
assert.equal(formatDate(day), '12/18/2026', 'MDY preference is applied to compact date labels as well');
assert.equal(formatTime('15:05'), '15:05');
assert.equal(todayKey(startOfWeek(new Date(2026, 11, 18))), '2026-12-13');
assert.equal(todayKey(weekDates(new Date(2026, 11, 18))[0]), '2026-12-13');
const sundayCalendar = renderPage({ ...defaultState(), settings: { ...defaultState().settings, weekStartsOn: 'sunday' } }, 'reviews');
assert.ok(sundayCalendar.indexOf('>Sun</div>') < sundayCalendar.indexOf('>Mon</div>'), 'review calendar headings follow Sunday-first preference');

setFormatPreferences({ dateFormat: 'iso', timeFormat: '24h', weekStartsOn: 'monday' });
assert.equal(formatDate(day, { day: 'numeric', month: 'short', year: 'numeric' }), day);
assert.match(formatLongDate(new Date(2026, 11, 18)), /2026-12-18/);

const searchable = defaultState();
searchable.academicStages = [{ id: 'stage-1', name: 'Foundation' }];
searchable.subjects = [{ id: 'subject-1', name: 'Physics', description: 'Mechanics and waves' }];
searchable.chapters = [{ id: 'chapter-1', subjectId: 'subject-1', name: 'Kinematics', notes: 'Relative motion examples' }];
searchable.lectures = [{ id: 'lecture-1', chapterId: 'chapter-1', title: 'Velocity graphs', notes: 'Slope and area' }];
searchable.learningResources = [{ id: 'resource-1', title: 'OpenStax mechanics', type: 'article', notes: 'Read the projectile motion section', url: 'https://example.com' }];
searchable.tasks = [{ id: 'task-1', title: 'Solve motion set', date: day, notes: 'Practice graph questions' }];
searchable.exams = [{ id: 'exam-1', name: 'Physics mock', date: day, notes: 'Semester assessment' }];
searchable.goals = [{ id: 'goal-1', title: 'Finish mechanics', description: 'Complete mechanics chapter' }];
searchable.weeklyGoals = [{ id: 'weekly-1', title: 'Revise graphs', weekStart: day }];
searchable.habits = [{ id: 'habit-1', name: 'Morning review', cadence: 'Daily' }];
searchable.vision = [{ id: 'vision-1', title: 'Engineering degree', description: 'Long-term academic direction' }];
searchable.reviews = [{ id: 'review-1', lectureId: 'lecture-1', dueDate: day, reason: 'Spaced retrieval' }];
searchable.recalls = [{ id: 'recall-1', lectureId: 'lecture-1', date: day, quality: 'hard', remembered: 'Velocity direction', forgotten: 'Sign convention', nextNote: 'Revisit signs' }];
searchable.practices = [{ id: 'practice-1', setName: 'Kinematics drill', subjectId: 'subject-1', chapterId: 'chapter-1', lectureId: 'lecture-1', date: day, mistakeCategory: 'calculation', mistakeNotes: 'Forgot unit conversion', correction: 'Check units' }];
searchable.sessions = [{ id: 'session-1', taskTitle: 'Evening physics block', subjectId: 'subject-1', date: day, durationMs: 3600000, notes: 'Projectile motion' }];
searchable.testResults = [{ id: 'test-1', examId: 'exam-1', subjectId: 'subject-1', name: 'Mechanics paper', date: day, percentage: 72, improvements: 'Vector resolution' }];
searchable.reflections = [{ id: 'reflection-1', date: day, intention: 'Solve vectors', lesson: 'Draw diagram first' }];
searchable.observations = [{ id: 'observation-1', what: 'Lost focus', date: day, context: 'Phone distraction' }];
searchable.problems = [{ id: 'problem-1', title: 'Repeated procrastination', wrongBehavior: 'Delay physics questions', trigger: 'After lunch', nextStep: 'Start with five questions' }];
assert.equal(searchWorkspaceRecords(searchable, 'physics').some(result => result.action === 'search-subject:subject-1'), true);
assert.equal(searchWorkspaceRecords(searchable, 'relative motion').some(result => result.action === 'search-learning:chapter-1'), true, 'chapter notes are searchable');
assert.equal(searchWorkspaceRecords(searchable, 'projectile').some(result => result.action === 'search-learning-resource:resource-1'), true, 'resource notes are searchable');
assert.equal(searchWorkspaceRecords(searchable, 'semester assessment').some(result => result.action === 'search-exam:exam-1'), true, 'exam metadata is searchable');
assert.equal(searchWorkspaceRecords(searchable, 'academic direction').some(result => result.action === 'search-vision:vision-1'), true);
for (const [query, action] of [
  ['review', 'search-review:review-1'], ['sign convention', 'search-recall:recall-1'], ['practice', 'search-practice:practice-1'],
  ['forgot unit conversion', 'search-practice:practice-1'], ['projectile motion', 'search-session:session-1'],
  ['vector resolution', 'search-test-result:test-1'], ['draw diagram', 'search-reflection:reflection-1'],
  ['phone distraction', 'search-observation:observation-1'], ['after lunch', 'search-problem:problem-1'],
]) assert.ok(searchWorkspaceRecords(searchable, query).some(result => result.action === action), `Global search indexes ${action}`);
assert.equal(searchWorkspaceRecords(searchable, '').length, 0);
assert.ok(searchWorkspaceRecords(searchable, 'motion', 1).length <= 1, 'result limits are respected');

// Settings view exposes all real controls and clearly states notification limitations.
const settingsMarkup = renderPage(searchable, 'settings');
for (const phrase of [
  'Dates, time & calendar', 'Date format', 'Time format', 'Week starts on',
  'Study targets', 'Daily study target', 'Weekly study target',
  'Notification preferences', 'Daily due-review summary', 'Data portability',
  'Reset preferences', 'no fixed 20 MB cap',
]) assert.ok(settingsMarkup.includes(phrase), `Settings exposes ${phrase}`);
assert.match(settingsMarkup, /while XENLYF is open/);

// The Today and Study pages show configured targets against saved session time only.
const todayState = defaultState();
todayState.settings.dailyStudyGoalMinutes = 60;
todayState.settings.weeklyStudyGoalMinutes = 300;
todayState.sessions = [{ id: 'today-session', date: todayKey(), durationMs: 30 * 60000, activity: 'general' }];
const todayMarkup = renderPage(todayState, 'today');
assert.match(todayMarkup, /Study targets/);
assert.match(todayMarkup, /30m \/ 1h/);
const studyMarkup = renderPage(todayState, 'study');
assert.match(studyMarkup, /Saved study time/);
assert.match(studyMarkup, /30m \/ 1h/);

// 24-hour time preference is reflected in Planner display labels.
const plannerState = defaultState();
plannerState.tasks = [{ id: 'timed-task', title: 'Study block', date: todayKey(), startTime: '15:05', endTime: '16:05', done: false }];
const plannerMarkup = renderPage(plannerState, 'planner');
assert.match(plannerMarkup, /15:05/);
assert.match(plannerMarkup, /16:05/);
const appSource = await readFile(new URL('../assets/js/app.js', import.meta.url), 'utf8');
assert.match(appSource, /const displayedWeekStart = startOfWeek\(anchor\)/, 'copy-week uses the configured week boundary');

// Guide documents keyboard navigation and the new personalization controls.
const guideMarkup = renderPage(defaultState(), 'guide');
for (const phrase of ['Ctrl/Cmd+K', 'Keyboard navigation', 'DD/MM/YYYY', 'Daily due-review summary']) {
  assert.ok(guideMarkup.includes(phrase), `Guide documents ${phrase}`);
}
assert.match(guideMarkup, /<h3>Analytics and recommendations<\/h3>/, 'Guide uses a descriptive heading rather than an internal phase number');
assert.doesNotMatch(guideMarkup, /Phase\s+\d+/i, 'in-app Guide must not expose internal development phase labels');
const studyMarkupForLabels = renderPage(defaultState(), 'study');
assert.match(studyMarkupForLabels, /Evidence-led analytics · Real records, not estimates/, 'Study Time uses a user-facing analytics label');
assert.doesNotMatch(studyMarkupForLabels, /Phase\s+\d+/i, 'Study Time must not expose internal development phase labels');

const shellMarkup = renderShell(defaultState(), 'today');
assert.match(shellMarkup, /id="shortcut-status"[^>]+role="status"[^>]+aria-live="polite"/, 'navigation shortcuts are announced to assistive technology');
assert.match(shellMarkup, /aria-keyshortcuts="Control\+K Meta\+K \/"/, 'global search shortcut is exposed semantically');
assert.match(settingsMarkup, /aria-label="Enable Planner task reminders"/);
assert.match(settingsMarkup, /aria-label="Enable daily due-review summary"/);
assert.match(appSource, /setAttribute\('aria-current', 'page'\)/, 'navigation exposes the active page');
assert.match(appSource, /focus\(\{ preventScroll: true \}\)/, 'navigation moves keyboard focus to page content');
console.log('XENLYF Phase 6 settings, personalization, search and accessibility tests passed.');
