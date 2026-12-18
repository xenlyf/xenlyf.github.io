import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { defaultState, normaliseState, dueTaskReminders, reminderLeadMinutes, taskReminderKey, todayKey } from '../assets/js/data.js';
import { renderPage, guideTocMarkup } from '../assets/js/views.js';

// ---- Task reminders -------------------------------------------------------
const at = (h, m) => { const d = new Date(); d.setHours(h, m, 0, 0); return d; };
const mk = (over = {}) => {
  const s = normaliseState(defaultState());
  s.settings.reminders = true;
  s.settings.reminderLeadMinutes = 10;
  s.tasks = [{ id: 't1', title: 'Solve 20 maths questions', date: todayKey(), startTime: '10:00', endTime: '11:00', done: false, priority: 'medium' }];
  Object.assign(s.settings, over);
  return s;
};
assert.equal(dueTaskReminders(mk(), at(9, 49)).length, 0, 'before the lead window');
assert.equal(dueTaskReminders(mk(), at(9, 50)).length, 1, 'at 10 minutes before');
assert.equal(dueTaskReminders(mk(), at(9, 59))[0].minutesLeft, 1);
assert.equal(dueTaskReminders(mk(), at(10, 0)).length, 0, 'not after the start time');
assert.equal(dueTaskReminders(mk({ reminderLeadMinutes: 5 }), at(9, 54)).length, 0, '5 minute lead: too early');
assert.equal(dueTaskReminders(mk({ reminderLeadMinutes: 5 }), at(9, 55)).length, 1, '5 minute lead');
assert.equal(dueTaskReminders(mk({ reminderLeadMinutes: 25 }), at(9, 35)).length, 1, 'custom 25 minute lead');
assert.equal(reminderLeadMinutes({ reminderLeadMinutes: 0 }), 10, 'invalid lead falls back');
assert.equal(reminderLeadMinutes({ reminderLeadMinutes: 999 }), 10);
assert.equal(dueTaskReminders(mk({ reminders: false }), at(9, 55)).length, 0, 'disabled');
const done = mk(); done.tasks[0].done = true;
assert.equal(dueTaskReminders(done, at(9, 55)).length, 0, 'completed tasks are not reminded');
const noTime = mk(); noTime.tasks[0].startTime = ''; noTime.tasks[0].endTime = '';
assert.equal(dueTaskReminders(noTime, at(9, 55)).length, 0, 'tasks without a start time are not reminded');
const tomorrow = mk(); tomorrow.tasks[0].date = '2099-01-01';
assert.equal(dueTaskReminders(tomorrow, at(9, 55)).length, 0, 'other days');
const dup = mk(); dup.settings.remindedTasks = [taskReminderKey(dup.tasks[0])];
assert.equal(dueTaskReminders(dup, at(9, 55)).length, 0, 'no duplicate reminder');
const moved = mk(); moved.settings.remindedTasks = [`t1|${todayKey()}|09:00`];
assert.equal(dueTaskReminders(moved, at(9, 55)).length, 1, 'a rescheduled time is reminded again');

// Reviews are never reminded, even when due today.
const withReview = mk();
withReview.reviews = [{ id: 'r1', lectureId: 'l1', phase: 'adaptive', dueDate: todayKey(), startTime: '09:58', completedAt: null }];
assert.equal(dueTaskReminders(withReview, at(9, 55)).filter(r => r.task.id === 'r1').length, 0, 'reviews are excluded');
assert.equal(dueTaskReminders(withReview, at(9, 55)).length, 1);

// Legacy settings migrate safely.
const legacy = normaliseState({ settings: { theme: 'dark', reminders: true, lastReminderDate: '2026-01-01' } });
assert.equal(legacy.settings.reminders, true);
assert.equal(legacy.settings.reminderLeadMinutes, 10);
assert.deepEqual(legacy.settings.remindedTasks, []);

// ---- Source-level checks --------------------------------------------------
const app = await readFile(new URL('../assets/js/app.js', import.meta.url), 'utf8');
const views = await readFile(new URL('../assets/js/views.js', import.meta.url), 'utf8');
const css = await readFile(new URL('../assets/css/app.css', import.meta.url), 'utf8');
assert.ok(!app.includes('maybeNotifyDueReviews'), 'legacy review notification handler remains absent');
assert.match(app, /function checkReviewNotification\(\)/, 'current daily review summary is implemented separately from task alarms');
assert.match(views, /Daily due-review summary/);
assert.ok(!app.includes('onboardFocus'), 'onboarding has no Current Focus field');
assert.ok(!/Current focus/i.test(app), 'no Current focus label in app.js');
assert.match(css, /body\.menu-open \.sidebar-toggle\s*\{[^}]*visibility:hidden/, 'topbar toggle hidden while mobile drawer is open');
assert.match(css, /\.sidebar-close \{ display:grid; flex:none; \}/);
assert.doesNotMatch(css, /close-icon-(desktop|mobile)/);

// ---- Guide ----------------------------------------------------------------
const guide = renderPage(normaliseState(defaultState()), 'guide');
for (const phrase of ['Table of contents', 'How the review system works', 'FSRS-7', 'same-day check', 'next-day check', 'Again', 'Hard', 'Good', 'Easy', 'target retention', 'Task reminders', 'daily due-review summary', 'at most once per date', 'How to study effectively', 'same-session retrieval', 'self-explanation', 'illusion of learning', 'Mathematics', 'Physics', 'Physical Chemistry', 'Inorganic Chemistry', 'Organic Chemistry', 'Biology', 'English', 'question-solving loop', 'Attempt independently', 'Diagnose the gap', 'Reconstruct it', 'Transfer the method', 'Retry after a delay', 'Foundation', 'Consolidation', 'Examination readiness', '60-minute focused study block', 'Orient · 5 minutes', '25 minutes', '15 minutes', 'Correct · 5 minutes', 'passive video watching', 'Dunlosky']) {
  assert.ok(guide.includes(phrase) || guide.toLowerCase().includes(phrase.toLowerCase()), `Guide missing ${phrase}`);
}
const toc = guideTocMarkup();
const targets = [...toc.matchAll(/guide-jump:([a-z0-9-]+)/g)].map(m => m[1]);
assert.ok(targets.length >= 15);
for (const id of targets) assert.ok(guide.includes(`id="${id}"`), `TOC target missing in guide: ${id}`);

// ---- Connected records and practice workflow -----------------------------
assert.match(app, /function practiceForm\(/, 'question practice form is defined');
assert.match(app, /if\(action==='new-practice'\) return practiceForm\(\)/, 'Learning practice action routes to the form');
assert.match(app, /new-practice-lecture:/, 'lecture action menu routes to the form');
assert.match(app, /solved > attempted/, 'practice validation prevents solved count exceeding attempted');
assert.match(app, /mistakeCategory/, 'practice records capture mistake categories');
assert.match(app, /retryDate/, 'practice records support retry dates');
assert.match(app, /start-task-study:/, 'linked planner task can prepare a study session');
assert.match(app, /prerequisiteIds/, 'chapters store prerequisite links');
assert.match(app, /circular dependency/, 'chapter prerequisite cycles are rejected');
const learningState = normaliseState(defaultState());
learningState.subjects = [{ id: 'sub-math', name: 'Mathematics', color: 'blue' }];
learningState.chapters = [
  { id: 'ch-arithmetic', subjectId: 'sub-math', name: 'Arithmetic', lectureCountMode: 'unknown' },
  { id: 'ch-algebra', subjectId: 'sub-math', name: 'Algebra', lectureCountMode: 'unknown', prerequisiteIds: ['ch-arithmetic'] },
];
learningState.lectures = [{ id: 'lec-1', chapterId: 'ch-algebra', title: 'Linear equations', status: 'planned' }];
learningState.tasks = [{ id: 'task-1', title: 'Practise algebra', date: todayKey(), subjectId: 'sub-math', chapterId: 'ch-algebra', lectureId: 'lec-1', startTime: '09:00', endTime: '10:00', done: false, priority: 'medium' }];
learningState.practices = [{ id: 'prac-1', subjectId: 'sub-math', chapterId: 'ch-algebra', lectureId: 'lec-1', date: todayKey(), attempted: 10, solved: 7, remaining: 3, mistakeCategory: 'concept', mistakeNotes: 'Could not identify the variable relation', retryDate: todayKey() }];
const learningHtml = renderPage(learningState, 'learning');
const plannerHtml = renderPage(learningState, 'planner');
assert.ok(plannerHtml.includes('start-task-study:task-1'), 'Planner linked task exposes study-session action');
for (const phrase of ['Practice feedback', 'Conceptual', 'Retry queue', 'Recent practice records', 'Could not identify the variable relation', 'Prerequisites: Arithmetic']) assert.ok(learningHtml.includes(phrase), `Learning view missing ${phrase}`);

console.log('XENLYF feature tests passed.');
