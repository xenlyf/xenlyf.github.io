import assert from 'node:assert/strict';
import {
  APP_VERSION, STORAGE_SCHEMA, ACADEMIC_STAGES, academicStageLabel, sortAcademicStages, chapterLectureCountMode, chapterLectureCountLabel, defaultState, normaliseState, subjectStats, dueReviews,
  upcomingReviews, todayKey, currentTimerMs, examSubjectIds, detachSubjectFromExams, detachDeletedLearningLinks,
  createInitialReviewSequence, scheduleAfterReview, rebalanceAdaptiveReviews,
  updateFSRSMemory, fsrsNextInterval, nextTaskDate, taskTimeConflict,
  taskDurationMinutes, suggestNextTimeSlot, recurrenceLabel, copyOneOffTasksToNextWeek, reorderAcademicStages, isTaskClosed, overdueTasks, overdueReviews, setFormatPreferences,
} from '../assets/js/data.js';
import { renderPage, renderShell } from '../assets/js/views.js';

const state = defaultState();
assert.match(APP_VERSION, /^3\.\d+\.\d+$/, 'application version uses semantic release numbering');
const recoveryData = {
  tasks: [
    { id: 'missed-old', title: 'Old task', date: '2026-12-10', done: false },
    { id: 'missed-new', title: 'Newer task', date: '2026-12-15', done: false },
    { id: 'done-task', title: 'Completed task', date: '2026-12-10', done: true },
    { id: 'skipped-task', title: 'Skipped task', date: '2026-12-10', done: false, recoveryStatus: 'skipped' },
    { id: 'split-task', title: 'Split parent', date: '2026-12-10', done: false, recoveryStatus: 'split' },
    { id: 'linked-review-task', title: 'Review task', date: '2026-12-10', done: false, reviewId: 'review-1' },
  ],
  reviews: [
    { id: 'review-old', dueDate: '2026-12-09', completedAt: null },
    { id: 'review-new', dueDate: '2026-12-15', completedAt: null },
    { id: 'review-done', dueDate: '2026-12-01', completedAt: '2026-12-01' },
  ],
};
assert.equal(isTaskClosed(recoveryData.tasks[3]), true);
assert.deepEqual(overdueTasks(recoveryData, '2026-12-16').map(task => task.id), ['missed-old', 'missed-new']);
assert.deepEqual(overdueReviews(recoveryData, '2026-12-16').map(review => review.id), ['review-old', 'review-new']);

// Deleting learning records must preserve operational history while detaching
// references that would otherwise leave orphaned review tasks and study sessions.
const cleanupState = defaultState();
cleanupState.tasks.push(
  { id: 'task-review', title: 'Review: Limits', subjectId: 'subject-a', chapterId: 'chapter-a', lectureId: 'lecture-a', reviewId: 'review-a', completeLinkedLecture: true },
  { id: 'task-chapter', title: 'Revise algebra', subjectId: 'subject-a', chapterId: 'chapter-a', lectureId: '', reviewId: '' },
);
cleanupState.sessions.push({ id: 'session-a', durationMs: 1800000, subjectId: 'subject-a', chapterId: 'chapter-a', lectureId: 'lecture-a', taskTitle: 'Review: Limits' });
cleanupState.timer = { ...cleanupState.timer, subjectId: 'subject-a', chapterId: 'chapter-a', lectureId: 'lecture-a' };
detachDeletedLearningLinks(cleanupState, { chapterIds: ['chapter-a'], lectureIds: ['lecture-a'], reviewIds: ['review-a'] });
assert.equal(cleanupState.tasks[0].reviewId, '', 'a deleted review must not leave a non-completable review task');
assert.equal(cleanupState.tasks[0].lectureId, '', 'deleted lecture links are detached from tasks');
assert.equal(cleanupState.tasks[0].completeLinkedLecture, false, 'deleted lecture links cannot auto-complete a missing lecture');
assert.equal(cleanupState.tasks[1].subjectId, 'subject-a', 'chapter deletion should retain a valid subject relationship');
assert.equal(cleanupState.tasks[1].chapterId, '', 'deleted chapter links are detached from tasks');
assert.equal(cleanupState.sessions[0].durationMs, 1800000, 'study time history is preserved');
assert.equal(cleanupState.sessions[0].chapterId, '', 'deleted chapter links are detached from session history');
assert.equal(cleanupState.sessions[0].subjectId, 'subject-a', 'valid subject links are retained after chapter deletion');
assert.equal(cleanupState.timer.lectureId, '', 'running timer learning links are cleared safely');
detachDeletedLearningLinks(cleanupState, { subjectId: 'subject-a', chapterIds: ['chapter-a'], lectureIds: ['lecture-a'] });
assert.equal(cleanupState.tasks[1].subjectId, '', 'subject deletion detaches the remaining task relationship');
assert.equal(cleanupState.sessions[0].subjectId, '', 'subject deletion detaches session metadata without deleting the session');
const recoveryViewState = defaultState();
recoveryViewState.tasks.push({ id: 'recover-task', title: 'Complete mechanics worksheet', date: '2000-01-01', done: false, priority: 'high' });
recoveryViewState.tasks.push({ id: 'skip-history', title: 'Old optional task', date: '2000-01-01', done: false, recoveryStatus: 'skipped', skipReason: 'No longer relevant', lastRecoveredAt: '2026-12-15T10:00:00.000Z' });
recoveryViewState.reviews.push({ id: 'recover-review', lectureId: 'missing-lecture', phase: 'adaptive', dueDate: '2000-01-02', targetDate: '2000-01-02', completedAt: null });
const recoveryMarkup = renderPage(recoveryViewState, 'recovery');
assert.match(recoveryMarkup, /Complete mechanics worksheet/);
assert.match(recoveryMarkup, /Review now/);
assert.match(recoveryMarkup, /Skip intentionally/);
assert.match(recoveryMarkup, /No longer relevant/);
assert.match(renderPage(recoveryViewState, 'today'), /Open Recovery/);

const onboardingDefaults = defaultState();
assert.equal(onboardingDefaults.ui.onboardingStep, 0);
assert.equal(onboardingDefaults.ui.onboardingStarted, false);
assert.equal(onboardingDefaults.ui.onboardingDismissed, false);
const onboardingResume = normaliseState({ ui: { onboardingStarted: true, onboardingStep: 4, onboardingDismissed: false } });
assert.equal(onboardingResume.ui.onboardingStarted, true);
assert.equal(onboardingResume.ui.onboardingStep, 4);
assert.equal(onboardingResume.ui.onboardingDismissed, false);
const onboardingClamped = normaliseState({ ui: { onboardingStep: 99 } });
assert.equal(onboardingClamped.ui.onboardingStep, 5);
assert.equal(STORAGE_SCHEMA, 6);
const preservedRecoveryMetadata = normaliseState({
  tasks: [{ id: 'meta-task', title: 'Keep recovery metadata', date: '2000-01-01', done: false, recoveryStatus: 'skipped', skipReason: 'Not needed', originalMissedDate: '1999-12-31', recoveryRescheduleCount: 2 }],
  reviews: [{ id: 'meta-review', lectureId: 'meta-lecture', dueDate: '2000-01-01', completedAt: null, deferCount: 3, originalDueDate: '1999-12-01', deferReason: 'Busy' }],
});
assert.equal(preservedRecoveryMetadata.tasks[0].recoveryStatus, 'skipped');
assert.equal(preservedRecoveryMetadata.tasks[0].skipReason, 'Not needed');
assert.equal(preservedRecoveryMetadata.tasks[0].recoveryRescheduleCount, 2);
assert.equal(preservedRecoveryMetadata.reviews[0].deferCount, 3);
assert.equal(preservedRecoveryMetadata.reviews[0].deferReason, 'Busy');
assert.equal(state.schema, 6);
assert.deepEqual(state.chapterExamMappings, []);
assert.equal(state.settings.reviewDailyCapacity, 22);
assert.deepEqual(state.academicStages, [], 'new workspaces must not impose predefined academic stages');
assert.deepEqual(ACADEMIC_STAGES.map(stage => stage.value), ['foundation','secondary','class11','class12'], 'fixed labels remain only as legacy migration references');
assert.equal(academicStageLabel('foundation'), 'Foundation', 'legacy labels remain readable during migration');

// Chapter lecture-count modes preserve records while keeping percentages honest.
const lectureModes = normaliseState({
  subjects: [{ id: 'mode-physics', name: 'Physics' }],
  chapters: [
    { id: 'mode-known', subjectId: 'mode-physics', name: 'Known chapter', lectureCountMode: 'known', totalLectures: 8 },
    { id: 'mode-unknown', subjectId: 'mode-physics', name: 'Unknown chapter', lectureCountMode: 'unknown', totalLectures: 0 },
    { id: 'mode-flex', subjectId: 'mode-physics', name: 'Flexible chapter', lectureCountMode: 'flexible', totalLectures: null },
  ],
  lectures: [
    { id: 'mode-l1', chapterId: 'mode-known', title: 'Known 1', status: 'completed' },
    { id: 'mode-l2', chapterId: 'mode-known', title: 'Known 2', status: 'completed' },
    { id: 'mode-l3', chapterId: 'mode-unknown', title: 'Unknown 1', status: 'completed' },
    { id: 'mode-l4', chapterId: 'mode-flex', title: 'Flexible 1', status: 'completed' },
    { id: 'mode-l5', chapterId: 'mode-flex', title: 'Flexible 2', status: 'planned' },
  ],
});
assert.equal(chapterLectureCountMode(lectureModes.chapters[0]), 'known');
assert.equal(chapterLectureCountMode(lectureModes.chapters[1]), 'unknown');
assert.equal(chapterLectureCountMode(lectureModes.chapters[2]), 'flexible');
assert.equal(lectureModes.chapters[1].totalLectures, null, 'unknown mode has no artificial denominator');
assert.equal(lectureModes.chapters[2].totalLectures, null, 'flexible mode has no artificial denominator');
assert.equal(chapterLectureCountLabel(lectureModes.chapters[0]), '8 planned lectures');
assert.equal(chapterLectureCountLabel(lectureModes.chapters[1]), 'Lecture total not known yet');
assert.equal(chapterLectureCountLabel(lectureModes.chapters[2]), 'Flexible learning · no fixed lecture total');
const modeStats = subjectStats('mode-physics', lectureModes);
assert.equal(modeStats.total, 8, 'only known totals contribute to the coverage denominator');
assert.equal(modeStats.completedKnown, 2, 'only completed lectures in known-total chapters contribute to coverage');
assert.equal(modeStats.completedUnknown, 1);
assert.equal(modeStats.completedFlexible, 1);
assert.equal(modeStats.completed, 4, 'all modes still retain a complete activity count');
assert.equal(modeStats.coverage, 25);
assert.equal(modeStats.unknownChapterCount, 1);
assert.equal(modeStats.flexibleChapterCount, 1);
const modeLearningMarkup = renderPage(lectureModes, 'learning');
assert.match(modeLearningMarkup, /Known total/);
assert.match(modeLearningMarkup, /Total unknown/);
assert.match(modeLearningMarkup, /Flexible/);
assert.match(modeLearningMarkup, /2 \/ 8 planned lectures/);
assert.match(modeLearningMarkup, /total not known yet/);
assert.match(modeLearningMarkup, /no fixed total/);
const modeExamView = normaliseState({
  subjects: [{ id: 'exam-mode-physics', name: 'Physics' }],
  chapters: [{ id: 'exam-mode-unknown', subjectId: 'exam-mode-physics', name: 'Open course', lectureCountMode: 'unknown', totalLectures: null }],
  lectures: [{ id: 'exam-mode-lecture', chapterId: 'exam-mode-unknown', title: 'Recorded lecture', status: 'completed' }],
  exams: [{ id: 'exam-mode-exam', name: 'Mock exam', subjectIds: ['exam-mode-physics'], date: '2099-01-01' }],
});
assert.match(renderPage(modeExamView, 'learning'), /Course coverage not measured \(no known lecture totals\)/, 'exam summary must not divide all completions by only known totals');
const convertedModeState = JSON.parse(JSON.stringify(lectureModes));
const convertedUnknownChapter = convertedModeState.chapters.find(chapter => chapter.id === 'mode-unknown');
convertedUnknownChapter.lectureCountMode = 'known';
convertedUnknownChapter.totalLectures = 4;
convertedUnknownChapter.lastKnownTotal = 4;
const convertedMode = normaliseState(convertedModeState);
assert.equal(convertedMode.lectures.length, 5, 'changing a count mode must preserve all lecture records');
assert.equal(subjectStats('mode-physics', convertedMode).completedKnown, 3);
assert.equal(subjectStats('mode-physics', convertedMode).total, 12);
const legacyZeroTotal = normaliseState({ subjects: [{ id: 'legacy-sub', name: 'Maths' }], chapters: [{ id: 'legacy-unknown', subjectId: 'legacy-sub', name: 'Legacy unknown', totalLectures: 0 }] });
assert.equal(chapterLectureCountMode(legacyZeroTotal.chapters[0]), 'unknown', 'older zero-total chapters migrate to Unknown for now');
const customStageState = normaliseState({
  academicStages: [{ id: 'stage-foundations', name: 'My Foundations', order: 1 }, { id: 'stage-advanced', name: 'Advanced Concepts', order: 0 }],
  subjects: [{ id: 'math-custom', name: 'Mathematics' }],
  chapters: [{ id: 'arith-custom', subjectId: 'math-custom', name: 'Arithmetic', academicStage: 'stage-foundations' }],
});
assert.equal(academicStageLabel('stage-foundations', customStageState.academicStages), 'My Foundations');
assert.deepEqual(sortAcademicStages(customStageState.academicStages).map(stage => stage.id), ['stage-advanced', 'stage-foundations']);
const movedStagesDown = reorderAcademicStages(customStageState.academicStages, 'stage-advanced', 'down');
assert.equal(movedStagesDown.moved, true, 'moving a stage down should report a change');
assert.deepEqual(movedStagesDown.stages.map(stage => stage.id), ['stage-foundations', 'stage-advanced']);
assert.deepEqual(movedStagesDown.stages.map(stage => stage.order), [0, 1], 'reordered stages should receive consecutive order values');
const movedStagesUp = reorderAcademicStages(movedStagesDown.stages, 'stage-advanced', 'up');
assert.deepEqual(movedStagesUp.stages.map(stage => stage.id), ['stage-advanced', 'stage-foundations']);
assert.equal(reorderAcademicStages(movedStagesUp.stages, 'stage-advanced', 'up').moved, false, 'first stage cannot move above the start');
assert.equal(reorderAcademicStages(movedStagesUp.stages, 'stage-foundations', 'down').moved, false, 'last stage cannot move below the end');
assert.equal(reorderAcademicStages(movedStagesUp.stages, 'missing-stage', 'down').moved, false, 'missing stage does not mutate the list');
assert.deepEqual(customStageState.academicStages.map(stage => stage.id), ['stage-foundations', 'stage-advanced'], 'reordering must not mutate the caller collection');
assert.throws(() => normaliseState({ academicStages: [{ id: 'stage-a', name: 'Basics' }, { id: 'stage-b', name: 'basics' }] }), /Academic stage names must be unique/);
assert.throws(() => normaliseState({ academicStages: [], subjects: [{ id: 'math', name: 'Mathematics' }], chapters: [{ id: 'chapter-a', subjectId: 'math', name: 'Arithmetic', academicStage: 'stage-missing' }] }), /Invalid academic stage/);
const legacyStageState = normaliseState({ subjects: [{ id: 's-old', name: 'Mathematics' }], chapters: [{ id: 'ch-old', subjectId: 's-old', name: 'Arithmetic' }] });
assert.equal(legacyStageState.academicStages.length, 0, 'older unassigned chapters should not create guessed stages');
assert.equal(legacyStageState.chapters[0].academicStage, 'unassigned', 'older chapters should migrate without guessing their stage');
const legacyNamedStageState = normaliseState({ subjects: [{ id: 's-old', name: 'Mathematics' }], chapters: [{ id: 'ch-old', subjectId: 's-old', name: 'Arithmetic', academicStage: 'foundation' }] });
assert.equal(legacyNamedStageState.academicStages[0].name, 'Foundation', 'legacy preset labels migrate into editable stage records');
const migratedUnknownStage = normaliseState({ subjects: [{ id: 's', name: 'Physics' }], chapters: [{ id: 'c', subjectId: 's', name: 'Mechanics', academicStage: 'invented' }] });
assert.equal(migratedUnknownStage.academicStages[0].name, 'invented', 'unknown stages in older backups are preserved as editable labels');

// Academic metrics remain separate.
state.subjects.push({ id: 's1', name: 'Physics' });
state.chapters.push({ id: 'c1', subjectId: 's1', name: 'Mechanics', totalLectures: 3 });
state.lectures.push({ id: 'l1', chapterId: 'c1', title: 'Kinematics', status: 'completed' });
state.lectures.push({ id: 'l2', chapterId: 'c1', title: 'Dynamics', status: 'planned' });
state.recalls.push({ id: 'r1', lectureId: 'l1', date: todayKey(), quality: 'good' });
state.practices.push({ id: 'p1', subjectId: 's1', attempted: 4, solved: 3 });
const stats = subjectStats('s1', state);
assert.equal(stats.total, 3);
assert.equal(stats.completed, 1);
assert.equal(stats.coverage, 33);
assert.equal(stats.recallCount, 1);
assert.equal(stats.practiceCount, 4);
assert.equal(stats.solvedCount, 3);

// Queue helpers and safe backup normalization.
state.reviews.push({ id: 'rev1', lectureId: 'l1', dueDate: todayKey(), completedAt: null, learningDate: todayKey() });
state.reviews.push({ id: 'rev2', lectureId: 'l1', dueDate: '2999-01-01', completedAt: null, learningDate: todayKey() });
state.reviews.push({ id: 'rev3', lectureId: 'l1', dueDate: todayKey(), completedAt: todayKey(), learningDate: todayKey() });
assert.equal(dueReviews(state).length, 1);
assert.equal(upcomingReviews(state).length, 1);
const roundTrip = normaliseState(JSON.parse(JSON.stringify(state)));
assert.equal(roundTrip.subjects.length, 1);
assert.equal(roundTrip.lectures.length, 2);
assert.equal(currentTimerMs({ timer: { running: false, elapsedBeforeStart: 1234 } }), 1234);
assert.throws(() => normaliseState({ subjects: 'not an array' }), /Invalid “subjects” collection/);
assert.throws(() => normaliseState({ subjects: [{ id: 'dup' }, { id: 'dup' }] }), /Duplicate record ID/);
assert.throws(() => normaliseState({ chapters: ['not a record'] }), /Invalid record/);
assert.throws(() => normaliseState({ subjects: [{ id: 'bad" onclick="alert(1)' }] }), /Invalid or missing record ID/);
assert.throws(() => normaliseState({ subjects: [{ name: 'Missing ID' }] }), /Invalid or missing record ID/);

// Multi-subject exam data migration and subject deletion.
const migratedExamState = normaliseState({
  subjects: [{ id: 'phys', name: 'Physics' }, { id: 'chem', name: 'Chemistry' }],
  exams: [{ id: 'exam-old', name: 'Semester exam', subjectId: 'phys', date: '2027-01-20' }],
  testResults: [{ id: 'test-old', examId: 'exam-old', name: 'Mock', score: 8, maxMarks: 10 }],
});
assert.deepEqual(migratedExamState.exams[0].subjectIds, ['phys']);
assert.equal(migratedExamState.testResults[0].subjectId, 'phys');
assert.deepEqual(examSubjectIds({ id: 'exam-multi', subjectIds: ['phys', 'chem'] }), ['phys', 'chem']);
const detached = detachSubjectFromExams('phys', [
  { id: 'exam-keep', subjectIds: ['phys', 'chem'] },
  { id: 'exam-delete', subjectIds: ['phys'] },
], [
  { id: 'keep-chem', examId: 'exam-keep', subjectId: 'chem' },
  { id: 'drop-phys', examId: 'exam-keep', subjectId: 'phys' },
  { id: 'drop-exam', examId: 'exam-delete', subjectId: 'phys' },
]);
assert.equal(detached.exams.length, 1);
assert.deepEqual(detached.exams[0].subjectIds, ['chem']);
assert.deepEqual(detached.testResults.map(test => test.id), ['keep-chem']);
const examWithProgress = normaliseState({ subjects: [{ id: 'phys', name: 'Physics' }], exams: [{ id: 'exam-progress', name: 'Final', subjectIds: ['phys'], subjectCoverage: { phys: 65 } }] });
assert.equal(examWithProgress.exams[0].subjectCoverage.phys, 65);
assert.throws(() => normaliseState({ subjects: [{ id: 'phys', name: 'Physics' }], exams: [{ id: 'exam-bad', subjectIds: ['phys'], subjectCoverage: { phys: 120 } }] }), /Invalid exam syllabus coverage/);

assert.throws(() => normaliseState({ chapters: [{ id: 'orphan-chapter', subjectId: 'missing-subject', name: 'Orphan' }] }), /existing subject/);
assert.throws(() => normaliseState({ subjects: [{ id: 's', name: 'Physics' }], chapters: [{ id: 'c', subjectId: 's', name: 'Mechanics' }], lectures: [{ id: 'l', chapterId: 'missing-chapter', title: 'Orphan lecture' }] }), /existing chapter/);
assert.throws(() => normaliseState({
  subjects: [{ id: 's', name: 'Physics' }],
  chapters: [
    { id: 'a', subjectId: 's', name: 'A', prerequisiteIds: ['b'] },
    { id: 'b', subjectId: 's', name: 'B', prerequisiteIds: ['a'] },
  ],
}), /circular dependencies/);
const importedBadTypes = normaliseState({ settings: { reminders: 'false', compact: 'false', showWeekends: 'false' }, ui: { onboardingDismissed: 'false' } });
assert.equal(importedBadTypes.settings.reminders, false, 'string values must not silently enable notifications');
assert.equal(importedBadTypes.settings.compact, false, 'string values must not silently enable compact layout');
assert.equal(importedBadTypes.settings.showWeekends, true, 'invalid boolean values fall back to the safe default');
assert.equal(importedBadTypes.ui.onboardingDismissed, false, 'string false must not be interpreted as a true onboarding flag');
const orphanLinks = normaliseState({
  tasks: [{ id: 'orphan-task', title: 'Preserve this task', date: '2026-12-18', subjectId: 'missing-subject', chapterId: 'missing-chapter', lectureId: 'missing-lecture', completeLinkedLecture: true, reviewId: 'missing-review' }],
  sessions: [{ id: 'orphan-session', date: '2026-12-18', durationMs: 60000, subjectId: 'missing-subject', chapterId: 'missing-chapter', lectureId: 'missing-lecture', taskTitle: 'Historical task' }],
});
assert.equal(orphanLinks.tasks[0].title, 'Preserve this task', 'orphaned Planner items remain intact');
assert.equal(orphanLinks.tasks[0].lectureId, '', 'invalid learning links are detached from tasks');
assert.equal(orphanLinks.tasks[0].completeLinkedLecture, false, 'orphaned links cannot trigger a missing lecture completion');
assert.equal(orphanLinks.tasks[0].reviewId, '', 'invalid review links are detached');
assert.equal(orphanLinks.sessions[0].durationMs, 60000, 'historical study time is preserved');
assert.equal(orphanLinks.sessions[0].subjectId, '', 'invalid session links are detached without deleting the session');

// Cross-exam syllabus matrix: each canonical chapter can map to several compatible exams.
const crossExamState = normaliseState({
  subjects: [
    { id: 'phys', name: 'Physics' },
    { id: 'math', name: 'Mathematics' },
    { id: 'bio', name: 'Biology' },
  ],
  chapters: [
    { id: 'motion', subjectId: 'phys', name: 'Motion', totalLectures: 8 },
    { id: 'quadratics', subjectId: 'math', name: 'Quadratic equations', totalLectures: 5 },
  ],
  exams: [
    { id: 'jee', name: 'JEE Main', subjectIds: ['phys', 'math'], date: '2027-04-01' },
    { id: 'neet', name: 'NEET UG', subjectIds: ['phys', 'bio'], date: '2027-05-01' },
  ],
  chapterExamMappings: [
    { id: 'map-motion-jee', chapterId: 'motion', examId: 'jee', coverage: 65, notes: 'Complete PYQs' },
    { id: 'map-motion-neet', chapterId: 'motion', examId: 'neet', coverage: 30, notes: 'Revise graphs' },
  ],
});
assert.equal(crossExamState.chapterExamMappings.length, 2);
assert.equal(crossExamState.chapterExamMappings.find(x => x.examId === 'jee').coverage, 65);
assert.equal(crossExamState.chapterExamMappings.find(x => x.examId === 'neet').coverage, 30);
crossExamState.ui.matrixFilters = { ...crossExamState.ui.matrixFilters, mode: 'compare', compareExamIds: ['jee', 'neet'] };
assert.throws(() => normaliseState({
  subjects: [{ id: 'phys', name: 'Physics' }, { id: 'math', name: 'Mathematics' }],
  chapters: [{ id: 'motion', subjectId: 'phys', name: 'Motion' }],
  exams: [{ id: 'jee', name: 'JEE Main', subjectIds: ['math'] }],
  chapterExamMappings: [{ id: 'bad-map', chapterId: 'motion', examId: 'jee', coverage: 50 }],
}), /must connect an existing chapter to an exam that includes its subject/);
assert.throws(() => normaliseState({
  subjects: [{ id: 'phys', name: 'Physics' }],
  chapters: [{ id: 'motion', subjectId: 'phys', name: 'Motion' }],
  exams: [{ id: 'jee', name: 'JEE Main', subjectIds: ['phys'] }],
  chapterExamMappings: [
    { id: 'map-one', chapterId: 'motion', examId: 'jee', coverage: 50 },
    { id: 'map-two', chapterId: 'motion', examId: 'jee', coverage: 75 },
  ],
}), /Duplicate chapter-to-exam syllabus mapping/);
assert.throws(() => normaliseState({
  subjects: [{ id: 'phys', name: 'Physics' }],
  chapters: [{ id: 'motion', subjectId: 'phys', name: 'Motion' }],
  exams: [{ id: 'jee', name: 'JEE Main', subjectIds: ['phys'] }],
  chapterExamMappings: [{ id: 'bad-percent', chapterId: 'motion', examId: 'jee', coverage: 101 }],
}), /Chapter exam-specific coverage/);

// FSRS-7: same-day + next-day fixed learning steps, then one adaptive review.
const reviewState = defaultState();
reviewState.subjects.push({ id: 'phys', name: 'Physics' });
reviewState.chapters.push({ id: 'mech', subjectId: 'phys', name: 'Mechanics', totalLectures: 2 });
const learnedLecture = { id: 'motion', chapterId: 'mech', title: 'Motion', status: 'completed', completedAt: '2026-12-15', preparationStatus: 'ready', prepCompletedAt: '2026-12-15' };
reviewState.lectures.push(learnedLecture);
reviewState.exams.push({ id: 'exam-phys', name: 'Physics exam', subjectIds: ['phys'], date: '2027-01-10' });
const initial = createInitialReviewSequence(reviewState, learnedLecture, '2026-12-15');
assert.equal(initial.length, 2);
assert.equal(initial[0].phase, 'same-day');
assert.equal(initial[0].dueDate, '2026-12-15');
assert.equal(initial[1].phase, 'next-day');
assert.equal(initial[1].dueDate, '2026-12-16');
initial[0].completedAt = '2026-12-15';
assert.equal(scheduleAfterReview(reviewState, initial[0], 'good', '2026-12-15'), null, 'same-day rating initializes the memory estimate without creating an extra queue item');
initial[1].completedAt = '2026-12-16';
const adaptive = scheduleAfterReview(reviewState, initial[1], 'good', '2026-12-16');
assert.equal(adaptive.phase, 'adaptive');
assert.equal(adaptive.algorithm, 'FSRS-7');
assert.equal(adaptive.desiredRetention, 0.9);
assert.ok(adaptive.dueDate > '2026-12-16');
assert.ok(adaptive.dueDate <= '2027-01-09', 'adaptive review must be before the exam');
assert.equal(reviewState.reviews.filter(r => r.lectureId === 'motion' && !r.completedAt).length, 1, 'only one future adaptive review should be queued per lecture');

// FSRS-7 grades should produce increasingly long suggested intervals under equal elapsed time.
const intervals = ['again', 'hard', 'good', 'easy'].map(quality => {
  let memory = updateFSRSMemory(null, quality, '2026-12-15');
  memory = updateFSRSMemory(memory, quality, '2026-12-16', 1);
  assert.equal(memory.version, 'FSRS-7');
  return fsrsNextInterval(memory, 0.9);
});
assert.ok(intervals[0] < intervals[1] && intervals[1] < intervals[2] && intervals[2] < intervals[3], `expected quality to increase spacing: ${intervals.join(', ')}`);
assert.ok(intervals.every(n => Number.isInteger(n) && n >= 1));

// Exam tomorrow: same-day check only; never schedule on the exam date.
const shortWindowState = defaultState();
shortWindowState.subjects.push({ id: 'chem', name: 'Chemistry' });
shortWindowState.chapters.push({ id: 'ch', subjectId: 'chem', name: 'Atomic structure' });
const shortWindowLecture = { id: 'l-chem', chapterId: 'ch', title: 'Atoms', status: 'completed', preparationStatus: 'ready', prepCompletedAt: '2026-12-15' };
shortWindowState.lectures.push(shortWindowLecture);
shortWindowState.exams.push({ id: 'tomorrow-exam', subjectIds: ['chem'], date: '2026-12-16' });
const shortSequence = createInitialReviewSequence(shortWindowState, shortWindowLecture, '2026-12-15');
assert.equal(shortSequence.length, 1);
assert.equal(shortSequence[0].phase, 'same-day');

// Queue capacity prioritises recently learned adaptive items while preserving deadlines.
const queueState = defaultState();
queueState.settings.reviewDailyCapacity = 5;
queueState.subjects.push({ id: 'math', name: 'Mathematics' });
queueState.chapters.push({ id: 'algebra', subjectId: 'math', name: 'Algebra' });
for (let i = 0; i < 6; i++) {
  const id = `lecture-${i}`;
  queueState.lectures.push({ id, chapterId: 'algebra', title: id });
  queueState.reviews.push({ id: `review-${i}`, lectureId: id, phase: 'adaptive', learningDate: `2026-12-${String(10 + i).padStart(2, '0')}`, targetDate: '2026-12-20', dueDate: '2026-12-20', completedAt: null });
}
rebalanceAdaptiveReviews(queueState, '2026-12-15');
const orderedQueue = queueState.reviews.slice().sort((a, b) => a.learningDate.localeCompare(b.learningDate));
assert.equal(orderedQueue[0].dueDate, '2026-12-21', 'oldest item should move later when the target date is full');
assert.ok(orderedQueue.slice(1).every(r => r.dueDate === '2026-12-20'), 'newer items should retain the earlier date');

// Time-block validation, duration, suggestions, and recurrence controls.
// Use a date relative to the test run. Fixed historical dates make this test
// fail after the calendar passes them, even though the planner is behaving correctly.
const slotDate = todayKey(new Date(Date.now() + 7 * 24 * 60 * 60 * 1000));
const tasks = [
  { id: 'a', date: slotDate, startTime: '09:00', endTime: '10:00' },
  { id: 'b', date: slotDate, startTime: '11:00', endTime: '12:30' },
];
assert.equal(taskDurationMinutes(tasks[0]), 60);
assert.equal(taskTimeConflict({ id: 'c', date: slotDate, startTime: '09:30', endTime: '10:30' }, tasks)?.id, 'a');
assert.equal(taskTimeConflict({ id: 'c', date: slotDate, startTime: '10:00', endTime: '11:00' }, tasks), null, 'back-to-back blocks are allowed');
assert.deepEqual(suggestNextTimeSlot(slotDate, tasks, 60), { startTime: '07:00', endTime: '08:00', durationMinutes: 60 });
assert.deepEqual(suggestNextTimeSlot(slotDate, tasks, 60, { openAt: 9, closeAt: 13 }), { startTime: '10:00', endTime: '11:00', durationMinutes: 60 });
assert.equal(suggestNextTimeSlot(slotDate, [{ date: slotDate, startTime: '07:00', endTime: '22:00' }], 60), null);
assert.equal(nextTaskDate({ date: '2026-12-15', recurrence: { frequency: 'daily', interval: 2, occurrenceNumber: 1 } }, '2026-12-15'), '2026-12-17');
assert.equal(nextTaskDate({ date: '2026-12-15', recurrence: { frequency: 'weekly', interval: 2, occurrenceNumber: 1 } }, '2026-12-15'), '2026-12-29');
assert.equal(nextTaskDate({ date: '2026-12-15', recurrence: { frequency: 'custom', interval: 1, weekdays: [1, 3], occurrenceNumber: 1 } }, '2026-12-15'), '2026-12-16');
assert.equal(nextTaskDate({ date: '2026-12-15', recurrence: { frequency: 'monthly', interval: 1, occurrenceNumber: 1 } }, '2026-12-15'), '2027-01-15');
const jan31Task = { date: '2027-01-31', recurrence: { frequency: 'monthly', interval: 1, occurrenceNumber: 1, anchorDay: 31 } };
assert.equal(nextTaskDate(jan31Task, '2027-01-31'), '2027-02-28', 'monthly recurrence should clamp at February end');
assert.equal(nextTaskDate({ ...jan31Task, date: '2027-02-28', recurrence: { ...jan31Task.recurrence, occurrenceNumber: 2 } }, '2027-02-28'), '2027-03-31', 'monthly recurrence should restore its original anchor day');
assert.equal(nextTaskDate({ date: '2026-12-15', recurrence: { frequency: 'daily', interval: 1, occurrenceNumber: 2, maxOccurrences: 2 } }, '2026-12-15'), '');
assert.equal(nextTaskDate({ date: '2026-12-15', recurrence: { frequency: 'daily', interval: 1, occurrenceNumber: 1, until: '2026-12-15' } }, '2026-12-15'), '');
assert.match(recurrenceLabel({ frequency: 'custom', interval: 2, weekdays: [1, 3, 5], until: '2027-01-01', maxOccurrences: 20 }), /Selected days · Mon, Wed, Fri · until 2027-01-01 · 20 occurrences max/);
const copyWeekInput = [
  { id: 'source-1', title: 'Maths practice', date: '2026-12-14', startTime: '09:00', endTime: '10:00', done: true, recurring: 'none', pillar: 'intelligent', category: 'Study' },
  { id: 'source-2', title: 'Daily vocabulary', date: '2026-12-15', recurring: 'daily', recurrence: { frequency: 'daily' } },
  { id: 'source-3', title: 'Physics problems', date: '2026-12-16', startTime: '11:00', endTime: '12:00', done: false, recurring: 'none' },
  { id: 'dest-conflict', title: 'Existing appointment', date: '2026-12-21', startTime: '09:30', endTime: '10:30' },
  { id: 'dest-duplicate', title: 'Physics problems', date: '2026-12-23', startTime: '11:00', endTime: '12:00', recurring: 'none' },
];
const copyPlan = copyOneOffTasksToNextWeek(copyWeekInput, '2026-12-14', '2026-12-20');
assert.equal(copyPlan.sourceCount, 3);
assert.equal(copyPlan.recurringSkipped, 1);
assert.equal(copyPlan.duplicates, 1);
assert.equal(copyPlan.copies.length, 1);
assert.equal(copyPlan.flexible, 1);
assert.equal(copyPlan.copies[0].date, '2026-12-21');
assert.equal(copyPlan.copies[0].done, false, 'copied tasks are fresh incomplete tasks');
assert.equal(copyPlan.copies[0].startTime, '', 'conflicting copied time blocks become flexible');
assert.equal(copyPlan.copies[0].copiedFromWeek, '2026-12-14');


// Cross-exam matrix renders one canonical chapter row with independent exam links.
const matrixMarkup = renderPage(crossExamState, 'learning');
assert.match(matrixMarkup, /Cross-exam syllabus matrix/);
assert.match(matrixMarkup, /65%/);
assert.match(matrixMarkup, /30%/);
assert.match(matrixMarkup, /map-chapter-exam:motion:jee/);
assert.match(matrixMarkup, /map-chapter-exam:motion:neet/);
assert.match(matrixMarkup, /map-chapter-exam:quadratics:jee/);
assert.match(matrixMarkup, /This exam does not include this subject/);
assert.match(matrixMarkup, /Verify mapping against each examination-year syllabus/);

// Render coverage for every page, examples, time blocks, and mobile navigation.
for (const route of ['today', 'learning', 'study', 'reviews', 'planner', 'ritual', 'command', 'problems', 'settings', 'guide']) {
  assert.match(renderPage(defaultState(), route), /<h1>/, `route ${route} should render a page heading`);
}
const exampleRitual = renderPage(defaultState(), 'ritual');
assert.match(exampleRitual, /See a filled-in example/);
assert.match(exampleRitual, /Behaviour observations and problem investigations live in Problem Solving/);
assert.doesNotMatch(exampleRitual, /Data drops & observations/);
assert.doesNotMatch(exampleRitual, /data-action="new-observation"/);
assert.match(exampleRitual, /Open Problem Solving/);
const exampleProblemsPage = renderPage(defaultState(), 'problems');
assert.match(exampleProblemsPage, /Recent data drops/);
assert.match(exampleProblemsPage, /data-action="new-observation"/);
assert.match(exampleProblemsPage, /Problem investigations/);

// Progress snapshot is built from explicit, separate evidence and the observation workflow has one home.
const analyticsState = defaultState();
const today = todayKey();
analyticsState.subjects.push({id:'stat-physics',name:'Physics'});
analyticsState.chapters.push({id:'stat-chapter',subjectId:'stat-physics',name:'Motion',totalLectures:4});
analyticsState.lectures.push({id:'stat-lecture-1',chapterId:'stat-chapter',title:'Lecture 1',status:'completed',completedAt:today});
analyticsState.recalls.push({id:'stat-recall-1',lectureId:'stat-lecture-1',date:today,quality:'good'});
analyticsState.recalls.push({id:'stat-recall-2',lectureId:'stat-lecture-1',date:today,quality:'hard'});
analyticsState.practices.push({id:'stat-practice-1',subjectId:'stat-physics',date:today,attempted:10,solved:7});
analyticsState.sessions.push({id:'stat-session-1',date:today,durationMs:3600000,activity:'lecture',subjectId:'stat-physics'});
analyticsState.tasks.push({id:'stat-task-1',date:today,title:'Study motion',done:true});
analyticsState.exams.push({id:'stat-exam',name:'Mock exam',subjectIds:['stat-physics'],date:'2999-01-01'});
analyticsState.chapterExamMappings.push({id:'stat-map',chapterId:'stat-chapter',examId:'stat-exam',coverage:25});
const dashboardWithStats = renderPage(analyticsState, 'today');
assert.match(dashboardWithStats, /Progress snapshot/);
assert.match(dashboardWithStats, /Learning coverage/);
assert.match(dashboardWithStats, /Active retrieval/);
assert.match(dashboardWithStats, /Again/);
assert.match(dashboardWithStats, /Question practice/);
assert.match(dashboardWithStats, /70% recorded solve rate/);
assert.match(dashboardWithStats, /Study consistency/);
assert.match(dashboardWithStats, /Weekly execution/);
assert.match(dashboardWithStats, /Exam syllabus mapping/);
assert.match(dashboardWithStats, /Mapped across 1 examination/);
assert.match(dashboardWithStats, /Today is for actions, reviews and deadlines/);
assert.match(dashboardWithStats, /All progress statistics live once in the snapshot below/);
assert.equal((dashboardWithStats.match(/Learning coverage/g) || []).length, 1, 'learning coverage should appear once on Today');
assert.equal((dashboardWithStats.match(/Active retrieval/g) || []).length, 1, 'active retrieval should appear once on Today');
assert.equal((dashboardWithStats.match(/Question practice/g) || []).length, 1, 'question practice should appear once on Today');
assert.doesNotMatch(dashboardWithStats, /Saved sessions today|Lectures completed|Recall sessions|Questions attempted/);
const studyAnalytics = renderPage(analyticsState, 'study');
assert.match(studyAnalytics, /days studied/);
assert.match(studyAnalytics, /saved sessions/);
assert.match(studyAnalytics, /Previous-week comparison/);
const exampleCommand = renderPage(defaultState(), 'command');
assert.match(exampleCommand, /Your three long-term directions/);
assert.match(exampleCommand, /Wealth/);
assert.match(exampleCommand, /Strength/);
assert.match(exampleCommand, /Intelligence/);
assert.match(exampleCommand, /Simple examples of measurable goals/);
assert.doesNotMatch(exampleCommand, /Autonomy|Competence|Relatedness|Motivation check/);
assert.doesNotMatch(exampleCommand, /Choose a destination\. Build a repeatable route/);
const commandState = defaultState();
commandState.goals.push({ id: 'goal-sample', pillar: 'intelligent', title: 'Complete foundational maths', description: 'Work through arithmetic and algebra.', currentValue: 3, targetValue: 10, unit: 'chapters', targetDate: '2027-06-01', milestones: [{ text: 'Fractions', done: true }, { text: 'Ratios', done: false }] });
commandState.tasks.push({ id: 'pillar-task', title: 'Practise ratios', date: todayKey(), pillar: 'intelligent', done: true });
const commandWithGoal = renderPage(commandState, 'command');
assert.match(commandWithGoal, /Complete foundational maths/);
assert.match(commandWithGoal, /3 \/ 10 chapters/);
assert.match(commandWithGoal, /Milestones · 1\/2/);
assert.match(commandWithGoal, /data-action="toggle-milestone:goal-sample:0"/);
assert.match(commandWithGoal, /data-action="edit-goal:goal-sample"/);
assert.match(commandWithGoal, /data-action="new-pillar-task:intelligent"/);
const exampleProblems = renderPage(defaultState(), 'problems');
assert.match(exampleProblems, /General data-drop examples/);
assert.match(renderPage(defaultState(), 'guide'), /single home for recent data drops/);
assert.match(renderPage(defaultState(), 'guide'), /does not contain data drops or problem investigations/);
assert.match(renderPage(defaultState(), 'guide'), /How to read your progress statistics/);
assert.match(renderPage(defaultState(), 'guide'), /ratings are shown separately rather than averaged/);
assert.match(exampleProblems, /Worked example: I keep quitting work after starting/);
assert.match(exampleProblems, /Worked example: I feel unhappy \/ dissatisfied/);
assert.match(exampleProblems, /I noticed \[what happened\] in \[the situation\]/);
assert.match(exampleProblems, /does not need a cause, lesson or solution/);
const plannerState = defaultState();
plannerState.tasks.push({ id: 'timed-task', title: 'Deep work', date: todayKey(), startTime: '09:00', endTime: '10:00', priority: 'high', done: false, recurrence: { frequency: 'none' } });
setFormatPreferences({ timeFormat: '24h' });
const plannerMarkup = renderPage(plannerState, 'planner');
assert.match(plannerMarkup, /09:00/);
assert.match(plannerMarkup, /10:00 · 60m/);
assert.match(renderShell(defaultState(), 'today'), /mobile-dock/);
assert.match(renderShell(defaultState(), 'today'), /sidebar-scrim/);
assert.match(renderShell(defaultState(), 'today'), /aria-label="Close navigation"/);
const shellMarkup = renderShell(defaultState(), 'today');
assert.match(shellMarkup, /id="live-clock" class="top-clock"/);
assert.doesNotMatch(shellMarkup, /class="top-date"/);
assert.match(shellMarkup, /class="icon-button sidebar-close"/);
assert.match(shellMarkup, /data-action="toggle-menu"[^>]*aria-controls="sidebar"/);

console.log('XENLYF smoke tests passed.');
