import assert from 'node:assert/strict';
import {
  defaultState, normaliseState, reviewInterval, subjectStats, dueReviews,
  upcomingReviews, todayKey, currentTimerMs,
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

for (const route of ['today','learning','study','reviews','planner','ritual','command','problems','settings']) {
  assert.match(renderPage(defaultState(), route), /<h1>/, `route ${route} should render a page heading`);
}
assert.match(renderShell(defaultState(), 'command'), /mobile-dock/);

console.log('XENLYF smoke tests passed.');
