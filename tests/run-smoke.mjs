import assert from 'node:assert/strict';
import {
  defaultState, normaliseState, reviewInterval, subjectStats, dueReviews,
  upcomingReviews, todayKey, currentTimerMs, examSubjectIds, detachSubjectFromExams,
} from '../assets/js/data.js';
import { renderPage, renderShell } from '../assets/js/views.js';

const state = defaultState();
assert.equal(state.schema, 1);
assert.equal(reviewInterval('difficult'), 1);
assert.equal(reviewInterval('partial'), 3);
assert.equal(reviewInterval('strong'), 7);

state.subjects.push({ id: 's1', name: 'Physics' });
state.chapters.push({ id: 'c1', subjectId: 's1', name: 'Mechanics', totalLectures: 3 });
state.lectures.push({ id: 'l1', chapterId: 'c1', title: 'Kinematics', status: 'completed' });
state.lectures.push({ id: 'l2', chapterId: 'c1', title: 'Dynamics', status: 'planned' });
state.recalls.push({ id: 'r1', lectureId: 'l1', date: todayKey(), quality: 'strong' });
state.practices.push({ id: 'p1', subjectId: 's1', attempted: 4, solved: 3 });
const stats = subjectStats('s1', state);
assert.equal(stats.total, 3);
assert.equal(stats.completed, 1);
assert.equal(stats.coverage, 33);
assert.equal(stats.recallCount, 1);
assert.equal(stats.practiceCount, 4);
assert.equal(stats.solvedCount, 3);

state.reviews.push({ id: 'rev1', lectureId: 'l1', dueDate: todayKey(), completedAt: null });
state.reviews.push({ id: 'rev2', lectureId: 'l1', dueDate: '2999-01-01', completedAt: null });
state.reviews.push({ id: 'rev3', lectureId: 'l1', dueDate: todayKey(), completedAt: todayKey() });
assert.equal(dueReviews(state).length, 1);
assert.equal(upcomingReviews(state).length, 1);

const roundTrip = normaliseState(JSON.parse(JSON.stringify(state)));
assert.equal(roundTrip.subjects.length, 1);
assert.equal(roundTrip.lectures.length, 2);
assert.equal(currentTimerMs({ timer: { running: false, elapsedBeforeStart: 1234 } }), 1234);
assert.throws(() => normaliseState({ subjects: 'not an array' }), /Invalid “subjects” collection/);
assert.throws(() => normaliseState({ subjects: [{ id: 'dup' }, { id: 'dup' }] }), /Duplicate record ID/);
assert.throws(() => normaliseState({ chapters: ['not a record'] }), /Invalid record/);
assert.throws(() => normaliseState({ subjects: [{ id: 'bad\" onclick=\"alert(1)' }] }), /Invalid or missing record ID/);
assert.throws(() => normaliseState({ subjects: [{ name: 'Missing ID' }] }), /Invalid or missing record ID/);

const migratedExamState = normaliseState({
  subjects: [{ id: 'phys', name: 'Physics' }, { id: 'chem', name: 'Chemistry' }],
  exams: [{ id: 'exam-old', name: 'Semester exam', subjectId: 'phys', date: '2027-01-20' }],
  testResults: [{ id: 'test-old', examId: 'exam-old', name: 'Mock', score: 8, maxMarks: 10 }],
});
assert.deepEqual(migratedExamState.exams[0].subjectIds, ['phys'], 'legacy single-subject exam should migrate to a subjectIds array');
assert.equal(migratedExamState.testResults[0].subjectId, 'phys', 'legacy test result should inherit the only linked subject');
const multiExam = { id: 'exam-multi', subjectIds: ['phys', 'chem'] };
assert.deepEqual(examSubjectIds(multiExam), ['phys', 'chem']);
const detached = detachSubjectFromExams('phys', [{ id: 'exam-keep', subjectIds: ['phys', 'chem'] }, { id: 'exam-delete', subjectIds: ['phys'] }], [{ id: 'keep-chem', examId: 'exam-keep', subjectId: 'chem' }, { id: 'drop-phys', examId: 'exam-keep', subjectId: 'phys' }, { id: 'drop-exam', examId: 'exam-delete', subjectId: 'phys' }]);
assert.equal(detached.exams.length, 1, 'multi-subject exam should survive while another subject remains');
assert.deepEqual(detached.exams[0].subjectIds, ['chem']);
assert.deepEqual(detached.testResults.map(test => test.id), ['keep-chem'], 'only retained-subject tests should remain');
const examWithProgress = normaliseState({ subjects: [{ id: 'phys', name: 'Physics' }], exams: [{ id: 'exam-progress', name: 'Final', subjectIds: ['phys'], subjectCoverage: { phys: 65 } }] });
assert.equal(examWithProgress.exams[0].subjectCoverage.phys, 65, 'exam-specific subject coverage should round-trip');
assert.throws(() => normaliseState({ exams: [{ id: 'exam-bad', subjectIds: ['phys'], subjectCoverage: { phys: 120 } }] }), /Invalid exam syllabus coverage/);
const examViewState = defaultState();
examViewState.subjects.push({ id: 'phys', name: 'Physics' }, { id: 'chem', name: 'Chemistry' });
examViewState.chapters.push({ id: 'pc', subjectId: 'phys', name: 'Mechanics', totalLectures: 4 }, { id: 'cc', subjectId: 'chem', name: 'Atomic structure', totalLectures: 2 });
examViewState.lectures.push({ id: 'pl', chapterId: 'pc', title: 'Motion', status: 'completed' });
examViewState.exams.push({ id: 'exam-multi', name: 'Semester 1', subjectIds: ['phys', 'chem'], subjectId: 'phys', subjectCoverage: { phys: 65, chem: 40 }, date: '2027-01-20' });
examViewState.testResults.push({ id: 'pt', examId: 'exam-multi', subjectId: 'phys', name: 'Physics mock', date: '2026-12-15', score: 18, maxMarks: 20, percentage: 90 });
const learningMarkup = renderPage(examViewState, 'learning');
assert.match(learningMarkup, /Physics[\s\S]*Chemistry/, 'multi-subject exam should display each linked subject');
assert.match(learningMarkup, /Physics mock|Best 90%/, 'practice-test result should be attributed to its subject');
assert.match(learningMarkup, /Exam syllabus: 65%[\s\S]*Exam syllabus: 40%/, 'exam-specific coverage should be visible per subject');

for (const route of ['today','learning','study','reviews','planner','ritual','command','problems','settings']) {
  assert.match(renderPage(defaultState(), route), /<h1>/, `route ${route} should render a page heading`);
}
assert.match(renderShell(defaultState(), 'command'), /mobile-dock/);

console.log('XENLYF smoke tests passed.');
