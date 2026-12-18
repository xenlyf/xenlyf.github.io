import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import {
  defaultState, todayKey, addDays, prioritizeRecoveryTasks, suggestRecoveryDate, rescheduleLinkedReviewTasks,
} from '../assets/js/data.js';
import { renderPage } from '../assets/js/views.js';

const app = await readFile(new URL('../assets/js/app.js', import.meta.url), 'utf8');
const views = await readFile(new URL('../assets/js/views.js', import.meta.url), 'utf8');
const date = offset => todayKey(addDays(new Date(), offset));

// Recovery queue honors student-assigned priority before age, while retaining
// oldest-first ordering among tasks with the same priority.
const priorityOrder = prioritizeRecoveryTasks([
  { id: 'low-old', title: 'Old low', date: date(-9), priority: 'low' },
  { id: 'high-new', title: 'New high', date: date(-2), priority: 'high' },
  { id: 'high-old', title: 'Old high', date: date(-8), priority: 'high' },
  { id: 'medium', title: 'Medium', date: date(-3), priority: 'medium' },
  { id: 'unknown', title: 'Unrated priority', date: date(-4) },
]);
assert.deepEqual(priorityOrder.map(item => item.id), ['high-old', 'high-new', 'unknown', 'medium', 'low-old']);

// The date hint distributes work based on real commitments rather than always
// defaulting every missed task to tomorrow. A linked review is not double-counted.
const workload = defaultState();
workload.tasks = [
  { id: 'missed', title: 'Missed task', date: date(-1), done: false, priority: 'high' },
  { id: 'today-task', title: 'Today task', date: date(0), done: false, startTime: '09:00', endTime: '10:00' },
  { id: 'tomorrow-task-a', title: 'Tomorrow A', date: date(1), done: false },
  { id: 'tomorrow-task-b', title: 'Tomorrow B', date: date(1), done: false },
  { id: 'linked-review-task', title: 'Linked review task', date: date(1), done: false, reviewId: 'linked-review' },
  { id: 'completed-task', title: 'Completed task', date: date(2), done: true },
  { id: 'skipped-task', title: 'Skipped task', date: date(2), done: false, recoveryStatus: 'skipped' },
];
workload.reviews = [
  { id: 'linked-review', lectureId: 'lecture-1', dueDate: date(1), completedAt: null },
  { id: 'unplanned-review', lectureId: 'lecture-2', dueDate: date(2), completedAt: null },
];
const suggested = suggestRecoveryDate(workload, 'missed');
assert.equal(suggested.date, date(3), 'choose the first least-loaded future date, not tomorrow by default');
assert.equal(suggested.commitments, 0);
assert.equal(suggested.taskCount, 0);
assert.equal(suggested.unplannedReviewCount, 0);
assert.equal(suggestedRecoveryDateInvalid(), null);
function suggestedRecoveryDateInvalid() { return suggestRecoveryDate(workload, 'missed', 'not-a-date'); }


// Deferring a review moves each active linked Planner task. A conflicting block
// becomes flexible with an explanation; completed and intentionally skipped
// records are left untouched.
const linkedReviewTasks = [
  { id: 'linked-a', title: 'Review block A', date: date(-1), startTime: '09:00', endTime: '10:00', reviewId: 'review-x', done: false },
  { id: 'linked-b', title: 'Review block B', date: date(-1), startTime: '10:00', endTime: '11:00', reviewId: 'review-x', done: false },
  { id: 'blocker', title: 'Existing commitment', date: date(2), startTime: '09:30', endTime: '09:45', done: false },
  { id: 'skipped-linked', title: 'Skipped review block', date: date(-5), reviewId: 'review-x', done: false, recoveryStatus: 'skipped' },
  { id: 'completed-linked', title: 'Completed review block', date: date(-5), reviewId: 'review-x', done: true },
];
const movedLinked = rescheduleLinkedReviewTasks(linkedReviewTasks, 'review-x', date(2));
assert.deepEqual(movedLinked, { movedCount: 2, flexibleCount: 1 });
assert.equal(linkedReviewTasks.find(task => task.id === 'linked-a').date, date(2));
assert.equal(linkedReviewTasks.find(task => task.id === 'linked-a').startTime, '', 'conflicting task becomes flexible');
assert.match(linkedReviewTasks.find(task => task.id === 'linked-a').notes, /Existing commitment/);
assert.equal(linkedReviewTasks.find(task => task.id === 'linked-b').startTime, '10:00', 'non-conflicting block retains its time');
assert.equal(linkedReviewTasks.find(task => task.id === 'skipped-linked').date, date(-5));
assert.equal(linkedReviewTasks.find(task => task.id === 'completed-linked').date, date(-5));
assert.deepEqual(rescheduleLinkedReviewTasks(linkedReviewTasks, 'review-x', 'bad-date'), { movedCount: 0, flexibleCount: 0 });

// Planner and Today keep old backlog visible, but do not silently roll it into
// the current plan. Recovery renders priority order and advisory date hints.
const renderState = defaultState();
renderState.tasks = [
  { id: 'missed-low', title: 'Old low-priority task', date: date(-7), done: false, priority: 'low' },
  { id: 'missed-high', title: 'High-priority missed task', date: date(-2), done: false, priority: 'high' },
];
renderState.reviews = [{ id: 'overdue-review', lectureId: 'missing-lecture', dueDate: date(-3), completedAt: null, learningDate: date(-4) }];
const todayHtml = renderPage(renderState, 'today');
assert.match(todayHtml, /Missed work needs a decision/);
assert.match(todayHtml, /High-priority missed task/);
assert.match(todayHtml, /Nothing is moved into today or marked complete automatically/);
// Today must show actual saved study time and the student's saved priorities,
// not fabricate a daily target or progress figure.
renderState.sessions = [{ id: 'today-session', date: date(0), activity: 'lecture', subjectId: '', durationMs: 2700000, createdAt: new Date().toISOString(), notes: 'Saved lesson' }];
renderState.reflections = [{ date: date(0), intention: 'Finish the core exercise', priority1: 'Revise vectors', priority2: 'Complete worksheet', priority3: '' }];
const populatedTodayHtml = renderPage(renderState, 'today');
assert.match(populatedTodayHtml, /Study recorded today/);
assert.match(populatedTodayHtml, /45m/);
assert.match(populatedTodayHtml, /Finish the core exercise/);
assert.match(populatedTodayHtml, /Revise vectors/);
const plannerHtml = renderPage(renderState, 'planner', { weekOffset: 1 });
assert.match(plannerHtml, /Work outside this week’s plan/);
assert.match(plannerHtml, /High-priority missed task/);
assert.match(plannerHtml, /Triage in Recovery/);
renderState.tasks.push({ id: 'rescheduled-history', title: 'Recovered then completed', date: date(1), done: true, recoveryStatus: 'rescheduled', recoveryRescheduleCount: 2, originalMissedDate: date(-10), lastRecoveredAt: new Date().toISOString() });
const recoveryHtml = renderPage(renderState, 'recovery');
assert.ok(recoveryHtml.indexOf('High-priority missed task') < recoveryHtml.indexOf('Old low-priority task'));
assert.match(recoveryHtml, /Recovery history/);
assert.match(recoveryHtml, /Rescheduled 2 times · subsequently completed/);
assert.match(recoveryHtml, /1 rescheduled/);
assert.match(recoveryHtml, /Lighter date to consider/);
assert.match(recoveryHtml, /You choose; nothing moves automatically/);
assert.match(recoveryHtml, /1 high · 0 medium \/ normal · 1 low/);

// Archived review-linked tasks are not treated as active Planner blocks. A
// completed retrieval updates active linked blocks only and leaves skipped
// history in its original state.
assert.match(app, /task\.reviewId === reviewId && !task\.done && !isTaskClosed\(task\)/);
assert.match(app, /rescheduleLinkedReviewTasks\(state\.tasks, review\.id, date\)/);
assert.match(app, /const workloadSuggestion = suggestRecoveryDate\(state, '', tomorrowDate, reviewWindowDays\)/);
assert.match(app, /task\.reviewId === review\.id && !isTaskClosed\(task\)/);
assert.match(views, /task\.reviewId === r\.id && !task\.done && !isTaskClosed\(task\)/);
assert.match(app, /suggestRecoveryDate\(state, task\.id\)/);

console.log('XENLYF Phase 4 daily operations and recovery tests passed.');
