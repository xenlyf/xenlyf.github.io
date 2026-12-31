import assert from 'node:assert/strict';
import {
  defaultState, studyAnalytics, taskExecutionAnalytics, assessmentAnalytics,
  learningOutcomeAnalytics, goalProgressAnalytics, productivityRecommendations, studyLinkOptions,
} from '../assets/js/data.js';
import { renderPage } from '../assets/js/views.js';

const TODAY = '2026-12-18';
const state = defaultState();
state.subjects = [{ id: 'physics', name: 'Physics' }, { id: 'maths', name: 'Mathematics' }];
state.sessions = [
  { id: 's1', date: TODAY, durationMs: 60 * 60000, subjectId: 'physics', activity: 'lecture', taskId: 'timed-1' },
  { id: 's2', date: TODAY, durationMs: 30 * 60000, subjectId: '', activity: 'general' },
  { id: 's3', date: '2026-12-10', durationMs: 30 * 60000, subjectId: 'maths', activity: 'homework' },
  { id: 'bad-duration', date: TODAY, durationMs: -5000, subjectId: 'physics', activity: 'lecture' },
  { id: 'bad-date', date: 'not-a-date', durationMs: 5000, subjectId: 'physics', activity: 'lecture' },
  { id: 'zero-duration', date: TODAY, durationMs: 0, subjectId: 'physics', activity: 'lecture' },
];
state.tasks = [
  { id: 'timed-1', title: 'Physics block', date: TODAY, startTime: '09:00', endTime: '10:00', done: false },
  { id: 'timed-2', title: 'Unlinked block', date: TODAY, startTime: '10:00', endTime: '11:00', done: false },
  { id: 'completed-task', title: 'Completed task', date: '2026-12-10', done: true },
  { id: 'open-task', title: 'Open task', date: '2026-12-11', done: false },
  { id: 'skipped-task', title: 'Skipped task', date: '2026-12-12', done: false, recoveryStatus: 'skipped' },
];

const week = studyAnalytics(state, TODAY, 7);
assert.equal(week.startDate, '2026-12-12');
assert.equal(week.endDate, TODAY);
assert.equal(week.current.durationMs, 90 * 60000, 'counts valid saved sessions only');
assert.equal(week.current.sessionCount, 2);
assert.equal(week.current.activeDays, 1);
assert.equal(week.previous.durationMs, 30 * 60000);
assert.equal(week.changePercent, 200);
assert.equal(week.comparisonAvailable, true);
assert.deepEqual(week.subjectDistribution.map(item => [item.label, item.durationMs]), [
  ['Physics', 60 * 60000], ['Unassigned', 30 * 60000],
]);
assert.deepEqual(week.activityDistribution.map(item => item.label), ['Watching lectures', 'General study']);
assert.equal(week.invalidOrEmptySessions, 3, 'invalid dates, zero and negative durations are not silently counted');

const month = studyAnalytics(state, TODAY, 28);
assert.equal(month.current.durationMs, 120 * 60000);
assert.equal(month.plannedVsActual.timedTaskCount, 2);
assert.equal(month.plannedVsActual.matchedTaskCount, 1);
assert.equal(month.plannedVsActual.unmatchedTimedTaskCount, 1);
assert.equal(month.plannedVsActual.plannedMs, 60 * 60000);
assert.equal(month.plannedVsActual.actualMs, 60 * 60000);
assert.equal(month.plannedVsActual.actualToPlannedPercent, 100);

const taskStats = taskExecutionAnalytics(state, TODAY, 28);
assert.equal(taskStats.scheduled, 4, 'archived and skipped records are excluded');
assert.equal(taskStats.completed, 1);
assert.equal(taskExecutionAnalytics({ tasks: [{ id: 'string-false', date: TODAY, done: 'false' }] }, TODAY, 28).completed, 0, 'only explicit boolean completion counts as complete');
assert.equal(taskStats.completionPercent, 25);
assert.equal(taskStats.weekly.length, 4);

state.testResults = [
  { id: 'test-1', examId: 'exam-1', subjectId: 'physics', name: 'Mock 1', date: '2026-11-20', score: 12, maxMarks: 20, percentage: 60 },
  { id: 'test-2', examId: 'exam-1', subjectId: 'physics', name: 'Mock 2', date: '2026-12-10', score: 16, maxMarks: 20, percentage: 80 },
  { id: 'bad-test', examId: 'exam-1', subjectId: 'physics', name: 'Bad', date: TODAY, score: 30, maxMarks: 20 },
];
const assessments = assessmentAnalytics(state, TODAY, 90);
assert.equal(assessments.testCount, 2, 'invalid score results are excluded');
assert.equal(assessments.bySubject[0].averagePercent, 70);
assert.equal(assessments.bySubject[0].changePercent, 20);
assert.equal(assessments.bySubject[0].count, 2);

state.chapters = [{ id: 'mechanics', subjectId: 'physics', name: 'Mechanics', totalLectures: 2, lectureCountMode: 'known' }];
state.lectures = [{ id: 'lecture-1', chapterId: 'mechanics', status: 'completed' }, { id: 'lecture-2', chapterId: 'mechanics', status: 'pending' }];
state.practices = [
  { id: 'practice-1', date: '2026-12-10', subjectId: 'physics', chapterId: 'mechanics', attempted: 10, solved: 7, mistakeCategory: 'calculation', retryDate: '2026-12-18', setName: 'Mechanics set' },
  { id: 'practice-2', date: '2026-12-11', subjectId: 'physics', chapterId: 'mechanics', attempted: 2, solved: 1, mistakeCategory: 'calculation' },
];
state.recalls = [
  { id: 'recall-1', lectureId: 'lecture-1', date: '2026-12-10', quality: 'again' },
  { id: 'recall-2', lectureId: 'lecture-1', date: '2026-12-11', quality: 'hard' },
  { id: 'recall-3', lectureId: 'lecture-1', date: '2026-12-12', quality: 'good' },
];
const outcomes = learningOutcomeAnalytics(state, TODAY, 28);
assert.equal(outcomes.practice.attempted, 12);
assert.equal(outcomes.practice.solved, 8);
assert.equal(outcomes.practice.accuracyPercent, 67);
assert.equal(outcomes.practice.mistakeCounts.calculation, 2);
assert.deepEqual(outcomes.recall.counts, { Again: 1, Hard: 1, Good: 1, Easy: 0 });
assert.equal(outcomes.coverage.percent, 50);

state.goals = [
  { id: 'goal-number', title: 'Solve 100 problems', currentValue: 40, targetValue: 100, unit: 'problems' },
  { id: 'goal-milestone', title: 'Build portfolio', milestones: [{ text: 'Outline', done: true }, { text: 'Build', done: false }] },
  { id: 'goal-unmeasured', title: 'Stay curious' },
  { id: 'goal-no-current', title: 'Read books', currentValue: '', targetValue: 10 },
  { id: 'goal-whitespace', title: 'Blank progress', currentValue: '   ', targetValue: 10 },
  { id: 'goal-string-false', title: 'Strict milestone', milestones: [{ text: 'Not complete', done: 'false' }] },
];
const goals = goalProgressAnalytics(state);
assert.deepEqual(goals.map(goal => goal.percent), [40, 50, null, null, null, 0], 'unlike goals, blank values and non-boolean completion flags are not treated as measured progress');

// Recommendation rules are grounded in actual overdue, weak-topic and schedule data.
state.tasks.push(
  { id: 'overdue-task', title: 'Past deadline', date: '2026-12-17', done: false, priority: 'high' },
  { id: 'upcoming-task', title: 'Near deadline', date: '2026-12-20', done: false, priority: 'medium' },
  { id: 'overlap-a', title: 'Overlapping A', date: TODAY, startTime: '13:00', endTime: '14:00', done: false },
  { id: 'overlap-b', title: 'Overlapping B', date: TODAY, startTime: '13:30', endTime: '14:30', done: false },
);
state.reviews = [{ id: 'overdue-review', lectureId: 'lecture-1', dueDate: '2026-12-17', completedAt: null }];
const recs = productivityRecommendations(state, TODAY);
assert.ok(recs.some(item => item.id === 'overdue-tasks' && item.priority === 'high'));
assert.ok(recs.some(item => item.id === 'overdue-reviews' && item.page === 'reviews'));
assert.ok(recs.some(item => item.id === 'planner-overlaps' && item.page === 'planner'));
assert.ok(recs.some(item => item.id === 'upcoming-deadlines' && item.page === 'planner'), 'near-term task deadlines produce a transparent workload warning');
assert.ok(recs.some(item => item.id === 'weak-mechanics' && item.action === 'new-practice-chapter:mechanics'));
assert.ok(recs.length <= 5);

// A recorded retry child suppresses the old retry reminder.
state.practices.push({ id: 'practice-retry-child', retryOf: 'practice-1', date: TODAY, attempted: 1, solved: 1 });
const retryRecs = productivityRecommendations({ ...state, tasks: [], reviews: [], practices: [state.practices[0], state.practices[1], state.practices[2]] }, TODAY);
assert.equal(retryRecs.some(item => item.id === 'practice-retry-practice-1'), false);

const dueTodayState = defaultState();
dueTodayState.reviews = [{ id: 'due-today', lectureId: 'lecture-x', dueDate: TODAY, completedAt: null }];
assert.ok(productivityRecommendations(dueTodayState, TODAY).some(item => item.id === 'reviews-today'));
const goalDeadlineState = defaultState();
goalDeadlineState.goals = [{ id: 'deadline-goal', title: 'Finish portfolio', currentValue: 2, targetValue: 4, targetDate: TODAY }];
assert.ok(productivityRecommendations(goalDeadlineState, TODAY).some(item => item.id === 'goal-deadline-deadline-goal'));

const html = renderPage(state, 'study');
for (const phrase of [
  'Analytics & productivity intelligence', 'Subject distribution', 'Activity distribution',
  'Question practice', 'Active recall', 'Planned vs actual study time',
  'Task completion trend', 'Long-term goal progress', 'Practice-test trends', 'Next useful actions',
]) assert.ok(html.includes(phrase), `Study analytics view includes ${phrase}`);
assert.match(html, /Only positive, finite saved sessions with valid dates are included/);
assert.match(html, /not a measure of exam readiness/i);


// Study Time link selectors must cascade: chapters by subject, lectures by
// subject and, once chosen, by chapter. Invalid parent IDs must not leak options.
const linkedStudyState = defaultState();
linkedStudyState.subjects = [
  { id: 'link-physics', name: 'Physics' },
  { id: 'link-chemistry', name: 'Chemistry' },
];
linkedStudyState.chapters = [
  { id: 'link-mechanics', subjectId: 'link-physics', name: 'Mechanics' },
  { id: 'link-optics', subjectId: 'link-physics', name: 'Optics' },
  { id: 'link-stoichiometry', subjectId: 'link-chemistry', name: 'Stoichiometry' },
];
linkedStudyState.lectures = [
  { id: 'link-mechanics-1', chapterId: 'link-mechanics', title: 'Class 1' },
  { id: 'link-mechanics-2', chapterId: 'link-mechanics', title: 'Class 2' },
  { id: 'link-optics-1', chapterId: 'link-optics', title: 'Class 1' },
  { id: 'link-chemistry-1', chapterId: 'link-stoichiometry', title: 'Class 1' },
];
const physicsChoices = studyLinkOptions(linkedStudyState, 'link-physics', '');
assert.deepEqual(physicsChoices.chapters.map(item => item.id), ['link-mechanics', 'link-optics']);
assert.deepEqual(physicsChoices.lectures.map(item => item.id), ['link-mechanics-1', 'link-mechanics-2', 'link-optics-1']);
const mechanicsChoices = studyLinkOptions(linkedStudyState, 'link-physics', 'link-mechanics');
assert.deepEqual(mechanicsChoices.chapters.map(item => item.id), ['link-mechanics', 'link-optics']);
assert.deepEqual(mechanicsChoices.lectures.map(item => item.id), ['link-mechanics-1', 'link-mechanics-2']);
const inferredParentChoices = studyLinkOptions(linkedStudyState, '', 'link-stoichiometry');
assert.equal(inferredParentChoices.subjectId, 'link-chemistry', 'a selected chapter resolves its owning subject');
assert.deepEqual(inferredParentChoices.lectures.map(item => item.id), ['link-chemistry-1']);
const staleParentChoices = studyLinkOptions(linkedStudyState, 'link-chemistry', 'link-mechanics');
assert.equal(staleParentChoices.chapterId, '', 'a chapter from a different subject is discarded');
assert.deepEqual(staleParentChoices.lectures.map(item => item.id), ['link-chemistry-1']);

linkedStudyState.timer = {
  ...linkedStudyState.timer,
  subjectId: 'link-physics',
  chapterId: 'link-mechanics',
  lectureId: 'link-mechanics-1',
};
const mechanicsTimerMarkup = renderPage(linkedStudyState, 'study');
const optionValues = (markup, selectId) => {
  const match = markup.match(new RegExp(`<select id="${selectId}"[^>]*>([\\s\\S]*?)<\\/select>`));
  assert.ok(match, `Study Time should render ${selectId}`);
  return [...match[1].matchAll(/<option value="([^"]*)"/g)].map(item => item[1]).filter(Boolean);
};
assert.deepEqual(optionValues(mechanicsTimerMarkup, 'timer-chapter'), ['link-mechanics', 'link-optics']);
assert.deepEqual(optionValues(mechanicsTimerMarkup, 'timer-lecture'), ['link-mechanics-1', 'link-mechanics-2']);
linkedStudyState.timer.chapterId = '';
const physicsTimerMarkup = renderPage(linkedStudyState, 'study');
assert.deepEqual(optionValues(physicsTimerMarkup, 'timer-chapter'), ['link-mechanics', 'link-optics'], 'subject-only selection shows chapters from that subject, not other subjects');
assert.deepEqual(optionValues(physicsTimerMarkup, 'timer-lecture'), ['link-mechanics-1', 'link-mechanics-2', 'link-optics-1'], 'subject-only selection shows lectures from that subject, not other subjects');

console.log('XENLYF Phase 5 analytics and productivity-intelligence tests passed.');
