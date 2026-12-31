import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { defaultState, normaliseState, learningPriorities, chapterLectureCountLabel, createInitialReviewSequence, ensureLecturePlaceholders, todayKey } from '../assets/js/data.js';
import { renderPage } from '../assets/js/views.js';

const app = await readFile(new URL('../assets/js/app.js', import.meta.url), 'utf8');
const views = await readFile(new URL('../assets/js/views.js', import.meta.url), 'utf8');
const index = await readFile(new URL('../index.html', import.meta.url), 'utf8');
const dataSource = await readFile(new URL('../assets/js/data.js', import.meta.url), 'utf8');

const base = normaliseState({
  subjects: [{ id: 's', name: 'Physics' }],
  chapters: [
    { id: 'empty', subjectId: 's', name: 'Empty', lectureCountMode: 'unknown' },
    { id: 'existing', subjectId: 's', name: 'Existing', lectureCountMode: 'unknown', estimatedLectures: 8 },
  ],
  lectures: [
    { id: 'l1', chapterId: 'existing', title: 'Lecture 01', status: 'planned' },
    { id: 'l2', chapterId: 'existing', title: 'Lecture 02', status: 'planned' },
  ],
});
const priorities = learningPriorities(base);
assert.deepEqual(priorities.readyToStart.map(item => item.chapter.id), ['empty'], 'only genuinely empty chapters should receive Add first lecture');
assert.deepEqual(priorities.continueExisting.map(item => item.chapter.id), ['existing'], 'chapters with records should be shown as continuation work');
assert.match(chapterLectureCountLabel(base.chapters[1]), /Approximately 8 lectures/);

const generatedState={lectures:[{id:'existing-02',chapterId:'generated-chapter',title:'Class 2',status:'planned'}]};
assert.equal(ensureLecturePlaceholders(generatedState,{id:'generated-chapter'},4),3,'count estimate should fill the chapter with numbered entries');
assert.equal(generatedState.lectures.length,4);
assert.deepEqual(generatedState.lectures.map(item=>item.title).sort(),['Class 2','Lecture 01','Lecture 03','Lecture 04'].sort(),'existing class numbers must be preserved and skipped');
assert.ok(generatedState.lectures.filter(item=>item.generatedPlaceholder).every(item=>item.status==='planned'));
assert.equal(ensureLecturePlaceholders(generatedState,{id:'generated-chapter'},4),0,'startup backfill must be idempotent');
assert.equal(ensureLecturePlaceholders(generatedState,{id:'generated-chapter'},6),2,'increasing an estimate should append only missing records');
assert.equal(generatedState.lectures.length,6);
assert.equal(ensureLecturePlaceholders(generatedState,{id:'generated-chapter'},3),0,'lowering an estimate must not delete existing records');
assert.equal(generatedState.lectures.length,6);

const normalizedEstimate = normaliseState({subjects:[{id:'s',name:'Physics'}],chapters:[{id:'c',subjectId:'s',name:'Motion',lectureCountMode:'unknown',estimatedLectures:40}]});
assert.equal(normalizedEstimate.chapters[0].estimatedLectures, 40);
assert.throws(() => normaliseState({subjects:[{id:'s',name:'Physics'}],chapters:[{id:'c',subjectId:'s',name:'Motion',lectureCountMode:'unknown',estimatedLectures:0}]}), /estimated lecture count/);

const prepared = normaliseState({
  subjects:[{id:'s',name:'Physics'}],
  chapters:[{id:'c',subjectId:'s',name:'Mechanics',lectureCountMode:'unknown'}],
  lectures:[{id:'l',chapterId:'c',title:'Newton laws',status:'completed',completedAt:todayKey(),preparationStatus:'pending'}],
});
assert.equal(createInitialReviewSequence(prepared, prepared.lectures[0], todayKey()).length, 0, 'pending preparation must gate review creation');
const legacyCompleted=normaliseState({subjects:[{id:'s',name:'Physics'}],chapters:[{id:'c',subjectId:'s',name:'Legacy'}],lectures:[{id:'legacy',chapterId:'c',title:'Old completed lecture',status:'completed'}]});
assert.equal(legacyCompleted.lectures[0].preparationStatus,'pending','legacy completed lectures must enter the prep checkpoint before further reviews');
assert.equal(createInitialReviewSequence(legacyCompleted,legacyCompleted.lectures[0],todayKey()).length,0,'legacy lectures cannot bypass preparation');
prepared.lectures[0].preparationStatus='ready';
prepared.lectures[0].prepCompletedAt=todayKey();
prepared.lectures[0].activeRecallQuestions=['State Newton\'s second law','When is it applicable?'];
assert.equal(createInitialReviewSequence(prepared, prepared.lectures[0], todayKey()).length, 2, 'preparation completion enables same-day and next-day reviews');
const roundTrip=normaliseState(prepared);
assert.deepEqual(roundTrip.lectures[0].activeRecallQuestions, prepared.lectures[0].activeRecallQuestions);
assert.equal(roundTrip.lectures[0].preparationStatus, 'ready');

const pendingHtml=renderPage(normaliseState({subjects:[{id:'s',name:'Physics'}],chapters:[{id:'c',subjectId:'s',name:'Mechanics',lectureCountMode:'unknown'}],lectures:[{id:'l',chapterId:'c',title:'Newton laws',status:'completed',preparationStatus:'pending'}]}),'learning');
assert.match(pendingHtml,/Same-day notes & questions needed before reviews/);
assert.match(pendingHtml,/data-action="prepare-lecture:l"/);
const blockedReviewHtml=renderPage(normaliseState({subjects:[{id:'s',name:'Physics'}],chapters:[{id:'c',subjectId:'s',name:'Mechanics'}],lectures:[{id:'l',chapterId:'c',title:'Old completed lecture',status:'completed'}],reviews:[{id:'r',lectureId:'l',dueDate:todayKey(),phase:'same-day'}]}),'reviews');
assert.match(blockedReviewHtml,/Prepare first/);
assert.doesNotMatch(blockedReviewHtml,/data-action="complete-review:r"/);
const existingOnlyHtml=renderPage(normaliseState({subjects:[{id:'s',name:'Physics'}],chapters:[{id:'c',subjectId:'s',name:'Mechanics',lectureCountMode:'unknown'}],lectures:[{id:'l',chapterId:'c',title:'Newton laws',status:'planned'}]}),'learning');
assert.match(existingOnlyHtml,/Continue lecture/);
assert.doesNotMatch(existingOnlyHtml,/Add first lecture/);
assert.match(app,/function lecturePreparationForm\(/);
assert.match(app,/activeRecallQuestions=val\(fd,'activeRecallQuestions'\)/);
assert.match(app,/activity:'revision'/);
assert.match(app,/source:'review'/);
assert.match(app,/recordLearningSession\(\{lectureId:l\?\.id,activity:'revision'/);
assert.match(dataSource,/export function ensureLecturePlaceholders\(/);
assert.match(app,/const createdChapter=\{id:createId\('ch'\),subjectId,name,academicStage:stageId,lectureCountMode,totalLectures,estimatedLectures/);
assert.match(app,/ensureLecturePlaceholders\(state,createdChapter,targetCount\|\|0\)/);
assert.match(app,/This form was open for over four hours/);
assert.match(app,/Open the original lecture notes to reread/);
assert.match(views,/The preparation checkpoint is required before any review can be scheduled or completed/);
assert.match(dataSource,/title: `Lecture \$\{String\(sequence\)\.padStart\(2, '0'\)\}`/);
assert.match(index,/og:title" content="XENLYF — Personal Learning & Productivity Workspace/);
assert.match(index,/twitter:title" content="XENLYF — Personal Learning & Productivity Workspace/);
assert.doesNotMatch(index,/(?:og:title|twitter:title)[^>]*3\.4\.12/);
const manifest=JSON.parse(await readFile(new URL('../manifest.webmanifest', import.meta.url), 'utf8'));
assert.doesNotMatch(manifest.name,/3\.4\.12/);
console.log('XENLYF Learning preparation, estimates, and review-time tests passed.');
