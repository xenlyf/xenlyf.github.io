import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { defaultState, normaliseState, todayKey } from '../assets/js/data.js';
import { renderPage } from '../assets/js/views.js';

const app = await readFile(new URL('../assets/js/app.js', import.meta.url), 'utf8');
const views = await readFile(new URL('../assets/js/views.js', import.meta.url), 'utf8');
const data = await readFile(new URL('../assets/js/data.js', import.meta.url), 'utf8');

// Record Practice routes and validates the complete record.
assert.match(app, /function practiceForm\(/);
assert.match(app, /if\(action==='new-practice'\) return practiceForm\(\)/);
assert.match(app, /if\(action.startsWith\('new-practice-lecture:'\)\) return practiceForm/);
assert.match(app, /if\(action.startsWith\('retry-practice:'\)\) return practiceForm\(\{retryFromId:/);
assert.match(app, /solved > attempted/);
assert.match(app, /retryOf:/);

// Planner task can have an explicit lecture-completion relationship.
assert.match(app, /completeLinkedLecture/);
assert.match(app, /linkedLecture\.preparationStatus = 'pending'/);
assert.match(app, /if\(prepareLectureId\) lecturePreparationForm\(prepareLectureId\)/);
assert.match(app, /createInitialReviewSequence\(state,l,todayKey\(\)\)/);
assert.match(app, /Completing it opens the same-day notes-consolidation and active-recall question checkpoint/);

// A review-linked Planner task is not allowed to complete via a bare checkbox.
assert.match(app, /Complete the linked retrieval and record its quality to finish this task/);
assert.match(app, /task\.done = true; task\.completedAt = date/);
assert.match(views, /data-action=\"complete-review:\$\{linkedReview\.id\}\"/);

// A Planner task can prefill Study Time and the saved session records its source task.
assert.match(app, /taskId: task\.id, taskTitle: task\.title/);
assert.match(app, /taskId:t\.taskId\|\|''/);
assert.match(app, /taskTitle:t\.taskTitle\|\|''/);
assert.match(app, /Planner task \(optional\)/);
assert.match(views, /<th>Planner task<\/th>/);
assert.match(views, /x\.taskTitle\|\|s\.tasks\.find/);

// A retry gets surfaced as a next action; retry comparisons are derived from linked records.
assert.match(views, /duePracticeRetry/);
assert.match(views, /retry-practice:\$\{duePracticeRetry\.id\}/);
assert.match(views, /retryOutcomes/);
assert.match(views, /\$\{before\}% before → \$\{after\}% now/);
assert.match(views, /Retry outcomes/);
assert.match(views, /Repeated chapter-level patterns/);

// Today uses the review action for a review-linked task, never a plain task checkbox.
const state = normaliseState(defaultState());
const today = todayKey();
state.subjects = [{ id: 'sub-phy', name: 'Physics' }];
state.chapters = [{ id: 'ch-motion', subjectId: 'sub-phy', name: 'Motion', lectureCountMode: 'unknown' }];
state.lectures = [{ id: 'lec-motion', chapterId: 'ch-motion', title: 'Motion lecture', status: 'completed', preparationStatus: 'ready', prepCompletedAt: today }];
state.reviews = [{ id: 'review-motion', lectureId: 'lec-motion', dueDate: today, learningDate: today, phase: 'same-day', completedAt: null }];
state.tasks = [{ id: 'task-review', title: 'Review motion', date: today, done: false, priority: 'high', reviewId: 'review-motion', subjectId: 'sub-phy', chapterId: 'ch-motion', lectureId: 'lec-motion' }];
const todayHtml = renderPage(state, 'today');
assert.match(todayHtml, /data-action="complete-review:review-motion"/);
assert.doesNotMatch(todayHtml, /data-action="toggle-task:task-review"/);

// Saving a task linked to a lecture requires explicit user opt-in to mark that lecture complete.
const legacy = normaliseState({
  tasks: [{ id: 'legacy-task', title: 'Study', date: today, done: false, completeLinkedLecture: 'false' }],
  timer: { taskId: 'source-task', taskTitle: 'Source task' },
});
assert.equal(legacy.tasks[0].completeLinkedLecture, false);
assert.equal(legacy.timer.taskId, 'source-task');
legacy.sessions = [{ id: 'saved-session', date: today, durationMs: 60000, taskId: 'source-task', taskTitle: 'Source task' }];
const sessionRoundTrip = normaliseState(legacy);
assert.equal(sessionRoundTrip.sessions[0].taskId, 'source-task');
assert.equal(sessionRoundTrip.sessions[0].taskTitle, 'Source task');

// Learning page reports tracked retry patterns and the feedback panel.
state.reviews = [];
state.tasks = [];
state.practices = [
  { id: 'practice-a', subjectId: 'sub-phy', chapterId: 'ch-motion', date: today, attempted: 10, solved: 5, mistakeCategory: 'concept', setName: 'Motion drill' },
  { id: 'practice-b', subjectId: 'sub-phy', chapterId: 'ch-motion', date: today, attempted: 10, solved: 8, mistakeCategory: 'concept', setName: 'Motion drill retry', retryOf: 'practice-a', retryDate: today },
];
const learningHtml = renderPage(state, 'learning');
const studyHtml = renderPage(sessionRoundTrip, 'study');
assert.match(studyHtml, /Planner task/);
assert.match(studyHtml, /Source task/);
const todayRetryHtml = renderPage(state, 'today');
assert.match(todayRetryHtml, /Record retry/);
assert.match(todayRetryHtml, /retry-practice:practice-b/);
assert.match(learningHtml, /Practice feedback/);
assert.match(learningHtml, /Retry outcomes/);
assert.match(learningHtml, /Motion drill retry/);
console.log('XENLYF connected workflow tests passed.');
