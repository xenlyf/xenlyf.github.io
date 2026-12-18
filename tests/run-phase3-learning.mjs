import assert from 'node:assert/strict';
import {
  defaultState, normaliseState, chapterPrerequisiteStatus, chapterLearningEvidence,
  learningPriorities, subjectStudyMethod, detachDeletedLearningLinks, todayKey, addDays,
} from '../assets/js/data.js';
import { renderPage } from '../assets/js/views.js';

const yesterday = todayKey(addDays(new Date(), -1));
const today = todayKey();
const fixture = normaliseState({
  subjects: [{ id: 'math', name: 'Mathematics', color: 'blue' }],
  chapters: [
    { id: 'foundation', subjectId: 'math', name: 'Algebra foundations', lectureCountMode: 'known', totalLectures: 2, prerequisiteIds: [] },
    { id: 'limits', subjectId: 'math', name: 'Limits', lectureCountMode: 'unknown', prerequisiteIds: ['foundation'] },
  ],
  lectures: [
    { id: 'f1', chapterId: 'foundation', title: 'Algebra 1', status: 'completed', memoryState: { version: 'FSRS-7', stabilityLong: 4, stabilityShort: 3, difficulty: 8, repetitions: 3, lapses: 1, lastReviewDate: yesterday } },
    { id: 'f2', chapterId: 'foundation', title: 'Algebra 2', status: 'planned' },
    { id: 'l1', chapterId: 'limits', title: 'Limit introduction', status: 'planned' },
  ],
  recalls: [
    { id: 'r1', lectureId: 'f1', date: yesterday, quality: 'again' },
    { id: 'r2', lectureId: 'f1', date: today, quality: 'hard' },
  ],
  practices: [
    { id: 'p1', subjectId: 'math', chapterId: 'foundation', attempted: 3, solved: 1, mistakeCategory: 'concept', date: yesterday },
    { id: 'p2', subjectId: 'math', chapterId: 'foundation', attempted: 2, solved: 1, mistakeCategory: 'concept', date: today },
  ],
  reviews: [{ id: 'rv1', lectureId: 'f1', phase: 'adaptive', dueDate: yesterday, completedAt: null }],
  learningResources: [{ id: 'res1', subjectId: 'math', chapterId: 'foundation', lectureId: 'f1', title: 'Worked examples', url: 'https://example.com/lesson', type: 'article', notes: 'Use after attempting independently.' }],
});

// Existing backups gain an empty resource collection without a schema bump.
assert.deepEqual(normaliseState(defaultState()).learningResources, []);
assert.equal(fixture.learningResources[0].url, 'https://example.com/lesson');
assert.throws(() => normaliseState({
  subjects: [{ id: 's1', name: 'Maths' }],
  learningResources: [{ id: 'r1', subjectId: 's1', title: 'Unsafe', url: 'javascript:alert(1)' }],
}), /HTTP or HTTPS/);
assert.throws(() => normaliseState({
  subjects: [{ id: 's1', name: 'Maths' }, { id: 's2', name: 'Physics' }],
  chapters: [{ id: 'c1', subjectId: 's2', name: 'Mechanics' }],
  learningResources: [{ id: 'r1', subjectId: 's1', chapterId: 'c1', title: 'Cross-linked', url: 'https://example.com' }],
}), /selected subject/);

// Prerequisites are informative and evidence-based. Known totals must be met;
// an empty unknown/flexible chapter is never inferred to be complete.
let readiness = chapterPrerequisiteStatus(fixture, 'limits');
assert.equal(readiness.ready, false);
assert.deepEqual(readiness.blockedBy.map(item => item.name), ['Algebra foundations']);
fixture.lectures.find(item => item.id === 'f2').status = 'completed';
readiness = chapterPrerequisiteStatus(fixture, 'limits');
assert.equal(readiness.ready, true);
assert.equal(readiness.prerequisites[0].completed, 2);
assert.equal(chapterPrerequisiteStatus(fixture, 'foundation').complete, true);

// The weak-topic signal uses conservative thresholds and explains its evidence.
const evidence = chapterLearningEvidence(fixture, 'foundation');
assert.equal(evidence.attempted, 5);
assert.equal(evidence.solved, 2);
assert.equal(evidence.accuracy, 40);
assert.equal(evidence.weak, true);
assert.equal(evidence.repeatedMistakes[0][0], 'concept');
assert.equal(evidence.weakRecall, true);
assert.equal(evidence.averageDifficulty, 8);
assert.ok(evidence.evidence.some(item => item.includes('5 attempts')));
assert.ok(evidence.evidence.some(item => item.includes('conceptual errors')));

// Below-threshold practice alone is not labelled a weak topic.
const smallSample = normaliseState({
  subjects: [{ id: 's', name: 'Physics' }],
  chapters: [{ id: 'c', subjectId: 's', name: 'Motion', lectureCountMode: 'unknown' }],
  lectures: [{ id: 'l', chapterId: 'c', title: 'Motion' }],
  practices: [{ id: 'p', subjectId: 's', chapterId: 'c', attempted: 2, solved: 0, mistakeCategory: 'calculation' }],
});
assert.equal(chapterLearningEvidence(smallSample, 'c').weak, false);

const priorities = learningPriorities(fixture);
assert.equal(priorities.overdueReviews, 1);
assert.equal(priorities.weak[0].chapter.id, 'foundation');

// Subject-specific methods are deliberately distinct, with a safe general fallback.
for (const name of ['Mathematics', 'Physics', 'Chemistry', 'Biology', 'English']) {
  const method = subjectStudyMethod(name);
  assert.ok(method.title.toLowerCase().includes(name.toLowerCase().split(' ')[0]));
  assert.ok(method.steps.length >= 3);
}
assert.match(subjectStudyMethod('History').title, /General/);

// Deleting learning records also removes resource links, without retaining orphans.
const detached = structuredClone(fixture);
detachDeletedLearningLinks(detached, { chapterIds: ['foundation'], lectureIds: ['f1'] });
assert.deepEqual(detached.learningResources, []);

// Learning view exposes the new workflows and only shows safe external URLs.
const html = renderPage(fixture, 'learning');
for (const phrase of ['What deserves attention next', 'Algebra foundations', 'Practise this topic', 'Learning resources', 'Worked examples', 'subject-study-method', 'Prerequisites clear', 'FSRS difficulty']) {
  assert.ok(html.includes(phrase), `Learning view missing ${phrase}`);
}
assert.match(html, /href="https:\/\/example\.com\/lesson"[^>]*target="_blank" rel="noopener noreferrer"/);

console.log('XENLYF Phase 3 learning and revision tests passed.');
