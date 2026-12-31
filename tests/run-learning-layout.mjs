import assert from 'node:assert/strict';
import { normaliseState } from '../assets/js/data.js';
import { renderPage } from '../assets/js/views.js';
import { readFile } from 'node:fs/promises';

const state = normaliseState({
  subjects: [
    { id: 'maths', name: 'Mathematics', color: 'blue' },
    { id: 'physics', name: 'Physics', color: 'green' },
  ],
  chapters: [
    { id: 'algebra', subjectId: 'maths', name: 'Algebra', lectureCountMode: 'known', totalLectures: 2 },
    { id: 'calculus', subjectId: 'maths', name: 'Calculus', lectureCountMode: 'known', totalLectures: 1 },
    { id: 'mechanics', subjectId: 'physics', name: 'Mechanics', lectureCountMode: 'known', totalLectures: 1 },
  ],
  lectures: [
    { id: 'alg-1', chapterId: 'algebra', title: 'Linear equations', status: 'planned' },
    { id: 'alg-2', chapterId: 'algebra', title: 'Quadratic equations', status: 'planned' },
    { id: 'calc-1', chapterId: 'calculus', title: 'Limits', status: 'planned' },
    { id: 'mech-1', chapterId: 'mechanics', title: 'Newton laws', status: 'planned' },
  ],
});

const collapsed = renderPage(state, 'learning');
assert.match(collapsed, /id="learning-library-search-input"/);
assert.match(collapsed, /data-learning-bulk="expand"/);
assert.match(collapsed, /data-learning-bulk="collapse"/);
assert.match(collapsed, /data-learning-subject="maths"/);
assert.match(collapsed, /data-learning-subject-panel="maths"/);
assert.match(collapsed, /data-learning-chapter="algebra"/);
assert.match(collapsed, /data-learning-lecture-name="linear equations"/);
assert.doesNotMatch(collapsed, /<details class="subject-chapters"[^>]*\bopen\b/);
assert.doesNotMatch(collapsed, /<details class="chapter"[^>]*\bopen\b/);

const expanded = renderPage(state, 'learning', {
  learningUi: {
    expandedSubjects: ['maths'],
    expandedChapters: ['algebra'],
    searchTerm: 'quadratic',
  },
});
assert.match(expanded, /<details class="subject-chapters"[^>]*data-learning-subject-panel="maths"[^>]*open/);
assert.match(expanded, /<details class="chapter"[^>]*data-learning-chapter="algebra"[^>]*open/);
assert.match(expanded, /value="quadratic"/);
assert.ok(expanded.indexOf('Your subjects') < expanded.indexOf('Learning resources'), 'Learning library should be placed before the lower-page resource and analytics sections.');

const app = await readFile(new URL('../assets/js/app.js', import.meta.url), 'utf8');
const css = await readFile(new URL('../assets/css/app.css', import.meta.url), 'utf8');
assert.match(app, /function applyLearningLibraryFilter\(\)/);
assert.match(app, /learning-library-search-input/);
assert.match(app, /data-learning-bulk/);
assert.match(app, /captureLearningDisclosureState\(\)/);
assert.match(css, /\.lecture-list\s*\{[\s\S]*max-height:min\(55vh, 440px\)/);
assert.match(css, /\.learning-library\s+\[hidden\]\s*\{\s*display:none !important/);

console.log('XENLYF compact Learning library tests passed.');
