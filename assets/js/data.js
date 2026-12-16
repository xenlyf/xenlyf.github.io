export const APP_VERSION = '3.3.4';
export const STORAGE_SCHEMA = 6;

export const LECTURE_COUNT_MODES = [
  { value: 'known', label: 'Known total' },
  { value: 'unknown', label: 'Unknown for now' },
  { value: 'flexible', label: 'Flexible / no fixed total' },
];

/** Read a chapter's lecture-count mode, including older records without the field. */
export function chapterLectureCountMode(chapter = {}) {
  if (['known', 'unknown', 'flexible'].includes(chapter.lectureCountMode)) return chapter.lectureCountMode;
  return Number(chapter.totalLectures) > 0 ? 'known' : 'unknown';
}

/** Human-readable lecture-count summary used in chapter lists and exam matrices. */
export function chapterLectureCountLabel(chapter = {}) {
  const mode = chapterLectureCountMode(chapter);
  if (mode === 'known') return `${Math.max(0, Number(chapter.totalLectures) || 0)} planned lectures`;
  if (mode === 'flexible') return 'Flexible learning · no fixed lecture total';
  return 'Lecture total not known yet';
}

// Legacy names are kept only to migrate older backups. New workspaces start with
// an empty, user-defined stage list.
export const ACADEMIC_STAGES = [
  { value: 'foundation', label: 'Foundation' },
  { value: 'secondary', label: 'Class 9–10' },
  { value: 'class11', label: 'Class 11' },
  { value: 'class12', label: 'Class 12' },
];

export function academicStageLabel(value, stages = []) {
  if (!value || value === 'unassigned') return 'Stage not set';
  return stages.find(stage => stage.id === value)?.name
    || ACADEMIC_STAGES.find(stage => stage.value === value)?.label
    || 'Stage not set';
}

export function sortAcademicStages(stages = []) {
  return [...stages].sort((a, b) => Number(a.order || 0) - Number(b.order || 0) || String(a.name).localeCompare(String(b.name)));
}

/** Move one user-defined academic stage up or down without mutating the input. */
export function reorderAcademicStages(stages = [], stageId, direction) {
  const ordered = sortAcademicStages(stages);
  const index = ordered.findIndex(stage => stage.id === stageId);
  if (index < 0 || !['up', 'down'].includes(direction)) {
    return { stages: ordered, moved: false };
  }
  const nextIndex = index + (direction === 'up' ? -1 : 1);
  if (nextIndex < 0 || nextIndex >= ordered.length) {
    return { stages: ordered, moved: false };
  }
  [ordered[index], ordered[nextIndex]] = [ordered[nextIndex], ordered[index]];
  return {
    stages: ordered.map((stage, order) => ({ ...stage, order })),
    moved: true,
  };
}

export const NAV = [
  { id: 'today', label: 'Today', icon: 'sun' },
  { id: 'learning', label: 'Learning', icon: 'graduationCap' },
  { id: 'study', label: 'Study time', icon: 'timer' },
  { id: 'reviews', label: 'Reviews', icon: 'repeat' },
  { id: 'planner', label: 'Planner', icon: 'calendar' },
  { id: 'recovery', label: 'Recovery', icon: 'clock' },
  { id: 'ritual', label: 'Ritual & vision', icon: 'compass' },
  { id: 'command', label: 'Command centre', icon: 'target' },
  { id: 'problems', label: 'Problem solving', icon: 'scan-search' },
];

export const PRINCIPLES = [
  {
    title: 'Repair, don’t blame.',
    body: 'When something breaks, identify the malfunction and make the next repair. Blame does not improve the system.',
    application: 'Name one controllable change that would make the next attempt easier.',
    source: 'Practical principle',
  },
  {
    title: 'Fix, don’t fixate.',
    body: 'Investigate what happened, act where action is possible, and stop spending attention on what cannot be changed.',
    application: 'Separate the repairable part from the part you need to accept.',
    source: 'Practical principle',
  },
  {
    title: 'Design for repeatability.',
    body: 'Consistency is following a system that can be repeated. The useful dose is the one you can sustain and improve.',
    application: 'Reduce today’s plan until it is realistic enough to complete without relying on intensity.',
    source: 'Practical principle',
  },
  {
    title: 'Keep the destination; update the route.',
    body: 'Be clear about the direction you want to move in, but let real experience change the route.',
    application: 'What has this week’s evidence taught you to change about the plan?',
    source: 'Practical principle',
  },
  {
    title: 'Own the action; release the result.',
    body: 'Put attention into the work and process you can influence. Outcomes matter as information, but they are not fully under your control.',
    application: 'Name the action you can complete today, then define what evidence would improve the next attempt.',
    source: 'Practical principle',
  },
  {
    title: 'Treat mistakes as data.',
    body: 'A missed action is evidence about the system, the environment, or the assumptions behind the plan. Investigate it.',
    application: 'Record the trigger, the pattern, and one preventive measure.',
    source: 'Personal operating principle',
  },
  {
    title: 'Measure understanding, not exposure.',
    body: 'Finishing a lecture records coverage. Retrieval and problem practice provide separate evidence of learning.',
    application: 'After a lecture, close the notes and retrieve the main ideas before looking again.',
    source: 'XENLYF learning principle',
  },
  {
    title: 'Accept the error; choose the next action.',
    body: 'Something went wrong. Acknowledge the result without adding self-attack, then decide what the situation requires now.',
    application: 'Complete the sentence: “The next useful action is…”',
    source: 'Personal operating principle',
  },
];

export function createId(prefix = 'x') {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

export function todayKey(date = new Date()) {
  const d = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
  return d.toISOString().slice(0, 10);
}

export function dateKey(value) {
  if (!value) return '';
  return String(value).slice(0, 10);
}

export function parseDate(value) {
  if (!value) return null;
  const [y, m, d] = String(value).slice(0, 10).split('-').map(Number);
  if (!y || !m || !d) return null;
  return new Date(y, m - 1, d);
}

export function formatDate(value, options = { day: 'numeric', month: 'short' }) {
  const d = value instanceof Date ? value : parseDate(value);
  if (!d || Number.isNaN(d.getTime())) return 'Not set';
  return new Intl.DateTimeFormat(undefined, options).format(d);
}

export function formatLongDate(value = new Date()) {
  return new Intl.DateTimeFormat(undefined, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(value);
}

export function formatDuration(ms = 0) {
  const minutes = Math.max(0, Math.floor(ms / 60000));
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return hours ? `${hours}h ${String(rest).padStart(2, '0')}m` : `${rest}m`;
}

export function formatClock(ms = 0) {
  const total = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  return [h, m, s].map(v => String(v).padStart(2, '0')).join(':');
}

export function escapeHTML(value = '') {
  return String(value).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
}

export function sum(values, key = null) {
  return values.reduce((total, item) => total + Number(key ? item?.[key] : item || 0), 0);
}

export function startOfWeek(value = new Date()) {
  const d = new Date(value.getFullYear(), value.getMonth(), value.getDate());
  const day = (d.getDay() + 6) % 7;
  d.setDate(d.getDate() - day);
  return d;
}

export function addDays(value, count) {
  const d = value instanceof Date ? new Date(value) : parseDate(value);
  if (!d) return new Date();
  d.setDate(d.getDate() + count);
  return d;
}

export function weekDates(value = new Date()) {
  const start = startOfWeek(value);
  return Array.from({ length: 7 }, (_, i) => addDays(start, i));
}

export function pct(done, total) {
  if (!total) return 0;
  return Math.min(100, Math.max(0, Math.round((done / total) * 100)));
}

export function normalizeReviewQuality(quality) {
  return ({ difficult: 'again', forgotten: 'again', partial: 'hard', strong: 'good', recalled: 'good' })[quality] || (['again','hard','good','easy'].includes(quality) ? quality : 'hard');
}

// FSRS-7 default parameters (open-spaced-repetition specification).
// The app uses the published default weights locally; it does not train personal weights.
const FSRS7_WEIGHTS = [
  0.1104, 2.2395, 3.9221, 11.7841, 6.1686, 0.6457, 3.6807, 1.9795,
  0.0, 1.3826, 0.7024, 0.5999, 0.8146, 0.6398, 1.0, 1.3207, 0.6707,
  3.8668, 0.4416, 0.0934, 1.8631, 0.6162, 1.0869, 0.1567, 0.0801,
  0.2421, 0.9464, 0.1433, 0.7145, 0.0, 0.5667, 0.3734, 0.5333, 0.3048,
];
const FSRS_GRADE = { again: 1, hard: 2, good: 3, easy: 4 };
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
const round8 = value => Math.round(value * 1e8) / 1e8;
const FSRS_STABILITY_MIN = 0.0001;
const FSRS_STABILITY_MAX = 36500;

function fsrsRetrievability(memory, elapsedDays) {
  const w = FSRS7_WEIGHTS;
  const t = Math.max(0, Number(elapsedDays) || 0);
  const sl = clamp(Number(memory?.stabilityLong) || w[2], FSRS_STABILITY_MIN, FSRS_STABILITY_MAX);
  const ss = clamp(Number(memory?.stabilityShort) || sl * 0.8, FSRS_STABILITY_MIN, FSRS_STABILITY_MAX);
  const d = clamp(Number(memory?.difficulty) || 5, 1, 10);
  const dShort = w[23] * Math.pow(ss, w[33] - 0.3);
  const fShort = Math.pow(w[25], -1 / dShort) - 1;
  const rShort = Math.pow(1 + fShort * t / ss, -dShort);
  const dLong = w[24];
  const fLong = Math.pow(w[26], -1 / dLong) - 1;
  const rLong = Math.pow(1 + fLong * t / sl * Math.exp((w[32] - 0.3) * (d - 5)), -dLong);
  const weightShort = w[27] * Math.pow(ss, -w[29]);
  const weightLong = w[28] * Math.pow(sl, w[30]) * Math.exp((w[31] - 0.5) * (d - 5));
  const totalWeight = weightShort + weightLong;
  return {
    short: clamp(rShort, 0.000001, 0.999999),
    combined: clamp((weightShort * rShort + weightLong * rLong) / totalWeight, 0.000001, 0.999999),
  };
}

function fsrsInitialDifficulty(grade, clampValue = true) {
  const w = FSRS7_WEIGHTS;
  const value = w[4] - Math.exp(w[5] * (grade - 1)) + 1;
  return clampValue ? clamp(value, 1, 10) : value;
}

export function updateFSRSMemory(previousMemory, quality, completedDate, elapsedDays = null) {
  const grade = FSRS_GRADE[normalizeReviewQuality(quality)];
  const w = FSRS7_WEIGHTS;
  if (!previousMemory || !Number.isFinite(Number(previousMemory.stabilityLong)) || !Number.isFinite(Number(previousMemory.difficulty))) {
    const stabilityLong = clamp(w[grade - 1], FSRS_STABILITY_MIN, FSRS_STABILITY_MAX);
    return {
      version: 'FSRS-7', stabilityLong: round8(stabilityLong), stabilityShort: round8(stabilityLong * 0.8),
      difficulty: round8(fsrsInitialDifficulty(grade)), lastReviewDate: completedDate,
      repetitions: 1, lapses: grade === 1 ? 1 : 0,
    };
  }
  const days = elapsedDays === null ? daysBetween(previousMemory.lastReviewDate, completedDate) : Math.max(0, Number(elapsedDays) || 0);
  const memory = {
    stabilityLong: clamp(Number(previousMemory.stabilityLong), FSRS_STABILITY_MIN, FSRS_STABILITY_MAX),
    stabilityShort: clamp(Number(previousMemory.stabilityShort) || Number(previousMemory.stabilityLong) * 0.8, FSRS_STABILITY_MIN, FSRS_STABILITY_MAX),
    difficulty: clamp(Number(previousMemory.difficulty), 1, 10),
  };
  const { short: shortRetrievability, combined: retrievability } = fsrsRetrievability(memory, days);
  const updateStability = (a, stability, recall) => {
    if (grade === 1) {
      const failed = w[a + 3] * (Math.pow(stability + 1, w[a + 4]) - 1) * Math.exp((1 - recall) * w[a + 5]);
      return clamp(failed, FSRS_STABILITY_MIN, stability);
    }
    const hardMultiplier = grade === 2 ? w[a + 6] : 1;
    const easyMultiplier = grade === 4 ? w[a + 7] : 1;
    const increase = 1 + Math.exp(w[a] - 1.5) * (11 - memory.difficulty) * Math.pow(stability, -w[a + 1]) *
      (Math.exp((1 - recall) * w[a + 2]) - 1) * hardMultiplier * easyMultiplier;
    return clamp(stability * increase, stability, FSRS_STABILITY_MAX);
  };
  const stabilityLong = updateStability(7, memory.stabilityLong, retrievability);
  let stabilityShort = updateStability(15, memory.stabilityShort, shortRetrievability);
  if (grade === 1) stabilityShort = Math.min(stabilityShort, 0.8 * stabilityLong);
  const lapseFactor = grade === 1 ? retrievability + 0.1 : 1;
  const difficultyDelta = -w[6] * (grade - 3) * ((10 - memory.difficulty) / 9) * lapseFactor;
  const difficulty = clamp(0.01 * fsrsInitialDifficulty(4, false) + 0.99 * (memory.difficulty + difficultyDelta), 1, 10);
  return {
    version: 'FSRS-7', stabilityLong: round8(stabilityLong), stabilityShort: round8(stabilityShort), difficulty: round8(difficulty),
    lastReviewDate: completedDate,
    repetitions: Math.max(0, Number(previousMemory.repetitions) || 0) + 1,
    lapses: Math.max(0, Number(previousMemory.lapses) || 0) + (grade === 1 ? 1 : 0),
    lastRetrievability: retrievability,
  };
}

export function fsrsNextInterval(memory, desiredRetention = 0.9, maxDays = 3650) {
  if (!memory || !Number.isFinite(Number(memory.stabilityLong))) return 1;
  const target = clamp(Number(desiredRetention) || 0.9, 0.7, 0.97);
  let low = 0;
  let high = Math.max(1, Number(memory.stabilityLong) || 1);
  while (high < maxDays && fsrsRetrievability(memory, high).combined > target) high = Math.min(maxDays, high * 2);
  for (let i = 0; i < 52; i++) {
    const mid = (low + high) / 2;
    if (fsrsRetrievability(memory, mid).combined > target) low = mid;
    else high = mid;
  }
  // Calendar tasks are date-based; round down so the chosen date does not exceed
  // the requested retention target. Sub-day outcomes become a next-day review.
  return clamp(Math.floor((low + high) / 2), 1, maxDays);
}

function daysBetween(from, to) {
  const a = parseDate(from), b = parseDate(to);
  if (!a || !b) return 0;
  return Math.round((b.getTime() - a.getTime()) / 86400000);
}

export function nearestExamDateForLecture(state, lectureId, fromDate = todayKey()) {
  const l = state.lectures.find(item => item.id === lectureId);
  const ch = state.chapters.find(item => item.id === l?.chapterId);
  if (!ch) return '';
  return state.exams
    .filter(exam => exam.date && dateKey(exam.date) >= fromDate && examSubjectIds(exam).includes(ch.subjectId))
    .sort((a, b) => dateKey(a.date).localeCompare(dateKey(b.date)))[0]?.date || '';
}

export function rebalanceAdaptiveReviews(state, today = todayKey()) {
  const capacity = Math.max(5, Math.min(60, Number(state.settings?.reviewDailyCapacity) || 22));
  const pending = state.reviews.filter(review => !review.completedAt && dateKey(review.dueDate));
  const daily = new Map();
  // Required learning steps and manual appointments are never moved by the adaptive queue.
  for (const review of pending.filter(item => item.phase !== 'adaptive' && item.dueDate >= today)) {
    daily.set(review.dueDate, (daily.get(review.dueDate) || 0) + 1);
  }
  // The newest learning gets first claim on each date. Older adaptive work moves later
  // only when that date is at capacity; the nearest exam is a hard scheduling boundary.
  const adaptive = pending.filter(item => item.phase === 'adaptive' && (item.targetDate || item.dueDate) >= today)
    .sort((a, b) => String(b.learningDate || '').localeCompare(String(a.learningDate || '')) || String(a.targetDate || a.dueDate).localeCompare(String(b.targetDate || b.dueDate)) || String(a.createdAt || '').localeCompare(String(b.createdAt || '')));
  for (const review of adaptive) {
    const examDate = nearestExamDateForLecture(state, review.lectureId, today);
    review.examDate = examDate || '';
    const lastAllowed = examDate ? todayKey(addDays(parseDate(examDate), -1)) : '';
    const target = review.targetDate || review.dueDate;
    // If a newly-added or moved exam is sooner than the original FSRS date, pull
    // the review into the available pre-exam window rather than leaving it after the exam.
    let candidate = lastAllowed && target > lastAllowed ? today : target;
    const horizon = lastAllowed || todayKey(addDays(parseDate(target), 7));
    candidate = candidate > horizon ? horizon : candidate;
    while ((daily.get(candidate) || 0) >= capacity && candidate < horizon) {
      candidate = todayKey(addDays(parseDate(candidate), 1));
    }
    // At a hard exam boundary the deadline takes precedence over the soft daily target.
    if (lastAllowed && candidate > lastAllowed) candidate = lastAllowed;
    review.dueDate = candidate;
    daily.set(candidate, (daily.get(candidate) || 0) + 1);
  }
  return state.reviews;
}

export function createInitialReviewSequence(state, lecture, learningDate = todayKey()) {
  if (!lecture?.id) return [];
  const existing = state.reviews.some(review => review.lectureId === lecture.id && !review.completedAt);
  if (existing) return [];
  const sequenceId = createId('rseq');
  const examDate = nearestExamDateForLecture(state, lecture.id, learningDate);
  const latestReviewDate = examDate ? todayKey(addDays(parseDate(examDate), -1)) : '';
  const nextDay = todayKey(addDays(parseDate(learningDate), 1));
  const records = [];
  // Review before the exam, not on the exam day itself.
  if (!latestReviewDate || learningDate <= latestReviewDate) {
    records.push({ id: createId('rev'), lectureId: lecture.id, phase: 'same-day', sequenceId, learningDate, targetDate: learningDate, dueDate: learningDate, examDate, reason: 'Same-day retrieval · test what you learned without notes', completedAt: null, intervalDays: 0, createdAt: new Date().toISOString() });
  }
  if (!latestReviewDate || nextDay <= latestReviewDate) {
    records.push({ id: createId('rev'), lectureId: lecture.id, phase: 'next-day', sequenceId, learningDate, targetDate: nextDay, dueDate: nextDay, examDate, reason: 'Next-day retrieval · strengthen the first review', completedAt: null, intervalDays: 1, createdAt: new Date().toISOString() });
  }
  state.reviews.push(...records);
  rebalanceAdaptiveReviews(state, learningDate);
  return records;
}

export function scheduleAfterReview(state, review, quality, completedDate = todayKey()) {
  if (!review) return null;
  const lecture = state.lectures.find(item => item.id === review.lectureId);
  if (!lecture) return null;
  const previousMemory = lecture.memoryState || null;
  const elapsed = previousMemory?.lastReviewDate ? daysBetween(previousMemory.lastReviewDate, completedDate) : 0;
  lecture.memoryState = updateFSRSMemory(previousMemory, quality, completedDate, elapsed);
  // The same-day and next-day checks are fixed learning steps. The first one
  // initializes the memory model; the second applies the first measured update.
  if (review.phase === 'same-day') return null;
  const examDate = nearestExamDateForLecture(state, review.lectureId, completedDate) || '';
  const latestReviewDate = examDate ? todayKey(addDays(parseDate(examDate), -1)) : '';
  if (latestReviewDate && completedDate >= latestReviewDate) return null;
  const intervalDays = fsrsNextInterval(lecture.memoryState, 0.9);
  const desiredDate = todayKey(addDays(parseDate(completedDate), intervalDays));
  const dueDate = latestReviewDate && desiredDate > latestReviewDate ? latestReviewDate : desiredDate;
  if (dueDate <= completedDate) return null;
  const next = {
    id: createId('rev'), lectureId: review.lectureId, phase: 'adaptive', sequenceId: review.sequenceId || createId('rseq'),
    learningDate: review.learningDate || completedDate, targetDate: dueDate, dueDate, examDate,
    intervalDays: daysBetween(completedDate, dueDate), previousQuality: normalizeReviewQuality(quality),
    algorithm: 'FSRS-7', desiredRetention: 0.9,
    reason: `FSRS-7 follow-up · ${normalizeReviewQuality(quality)[0].toUpperCase()}${normalizeReviewQuality(quality).slice(1)} retrieval`,
    completedAt: null, sourceReviewId: review.id, createdAt: new Date().toISOString(),
  };
  state.reviews.push(next);
  rebalanceAdaptiveReviews(state, completedDate);
  return next;
}

export function nextTaskDate(task, completionDate = todayKey()) {
  const rule = task?.recurrence || (task?.recurring && task.recurring !== 'none' ? { frequency: task.recurring, interval: 1, occurrenceNumber: 1 } : null);
  if (!rule || !rule.frequency || rule.frequency === 'none') return '';
  const occurrence = Math.max(1, Number(rule.occurrenceNumber) || 1);
  if (rule.maxOccurrences && occurrence >= Number(rule.maxOccurrences)) return '';
  const start = parseDate(task.date);
  if (!start) return '';
  const interval = Math.max(1, Math.min(52, Number(rule.interval) || 1));
  const selectedDays = Array.isArray(rule.weekdays) ? rule.weekdays.map(Number) : [];
  const until = rule.until || '';
  for (let offset = 1; offset <= 550; offset++) {
    let candidate;
    if (rule.frequency === 'monthly') {
      const monthIndex = start.getMonth() + offset;
      const year = start.getFullYear() + Math.floor(monthIndex / 12);
      const month = monthIndex % 12;
      const anchorDay = Math.max(1, Math.min(31, Number(rule.anchorDay) || start.getDate()));
      const day = Math.min(anchorDay, new Date(year, month + 1, 0).getDate());
      candidate = new Date(year, month, day);
      if (offset % interval !== 0) continue;
    } else {
      candidate = addDays(start, offset);
      const weekOffset = Math.floor((startOfWeek(candidate) - startOfWeek(start)) / 604800000);
      if (rule.frequency === 'daily' && offset % interval !== 0) continue;
      if (rule.frequency === 'weekly' && offset % (7 * interval) !== 0) continue;
      if (rule.frequency === 'weekdays' && (weekOffset % interval !== 0 || candidate.getDay() === 0 || candidate.getDay() === 6)) continue;
      if (rule.frequency === 'custom' && (weekOffset % interval !== 0 || !selectedDays.includes(candidate.getDay()))) continue;
    }
    const key = todayKey(candidate);
    if (key <= completionDate) continue;
    if (until && key > until) return '';
    return key;
  }
  return '';
}

export function isTaskClosed(task = {}) {
  return Boolean(task.archivedAt) || ['skipped', 'split', 'archived'].includes(task.recoveryStatus);
}

export function overdueTasks(state, date = todayKey()) {
  return (state.tasks || []).filter(task => !task.done && !isTaskClosed(task) && !task.reviewId && dateKey(task.date) < date)
    .sort((a, b) => dateKey(a.date).localeCompare(dateKey(b.date)) || String(a.title || '').localeCompare(String(b.title || '')));
}

export function overdueReviews(state, date = todayKey()) {
  return (state.reviews || []).filter(review => !review.completedAt && dateKey(review.dueDate) < date)
    .sort((a, b) => dateKey(a.dueDate).localeCompare(dateKey(b.dueDate)) || String(b.learningDate || '').localeCompare(String(a.learningDate || '')));
}

export function taskTimeConflict(candidate, tasks = [], ignoreId = '') {
  if (!candidate?.startTime || !candidate?.endTime || !candidate?.date) return null;
  return tasks.find(other => other.id !== ignoreId && !isTaskClosed(other) && other.date === candidate.date && other.startTime && other.endTime && candidate.startTime < other.endTime && candidate.endTime > other.startTime) || null;
}


export function copyOneOffTasksToNextWeek(tasks = [], sourceStart, sourceEnd) {
  const sourceTasks = tasks.filter(task => !isTaskClosed(task) && task.date >= sourceStart && task.date <= sourceEnd);
  const oneOffTasks = sourceTasks.filter(task => (task.recurrence?.frequency || task.recurring || 'none') === 'none');
  const workingTasks = [...tasks];
  const copies = [];
  let duplicates = 0;
  let flexible = 0;
  for (const original of oneOffTasks) {
    const parsed = parseDate(original.date);
    if (!parsed) continue;
    const date = todayKey(addDays(parsed, 7));
    const duplicate = workingTasks.some(other => other.date === date && other.title?.trim().toLowerCase() === String(original.title || '').trim().toLowerCase() && (other.pillar || '') === (original.pillar || '') && (other.category || '') === (original.category || '') && (other.startTime || '') === (original.startTime || ''));
    if (duplicate) { duplicates++; continue; }
    const nextTask = {
      ...original,
      id: createId('task'), date, done: false, recurring: 'none',
      recurrence: { frequency: 'none', interval: 1, weekdays: [], until: '', maxOccurrences: 0, occurrenceNumber: 1 },
      createdAt: new Date().toISOString(), copiedFromWeek: sourceStart,
    };
    const conflict = nextTask.startTime && taskTimeConflict(nextTask, workingTasks);
    if (conflict) {
      nextTask.startTime = '';
      nextTask.endTime = '';
      flexible++;
      nextTask.notes = [nextTask.notes, `Time block cleared in copied week because it overlapped “${conflict.title}”. Set a new time if needed.`].filter(Boolean).join('\n');
    }
    workingTasks.push(nextTask);
    copies.push(nextTask);
  }
  return { copies, sourceCount: sourceTasks.length, recurringSkipped: sourceTasks.length - oneOffTasks.length, duplicates, flexible };
}

export function taskDurationMinutes(task) {
  if (!task?.startTime || !task?.endTime) return 0;
  const [sh, sm] = task.startTime.split(':').map(Number);
  const [eh, em] = task.endTime.split(':').map(Number);
  return Math.max(0, (eh * 60 + em) - (sh * 60 + sm));
}

export function suggestNextTimeSlot(date, tasks = [], durationMinutes = 60, options = {}) {
  const key = dateKey(date);
  if (!parseDate(key) || key < todayKey()) return null;
  const duration = clamp(Math.round(Number(durationMinutes) || 60), 15, 240);
  const openAt = Number.isInteger(options.openAt) ? clamp(options.openAt, 0, 23) * 60 : 7 * 60;
  const closeAt = Number.isInteger(options.closeAt) ? clamp(options.closeAt, 1, 24) * 60 : 22 * 60;
  let cursor = openAt;
  if (key === todayKey()) {
    const now = new Date();
    const current = now.getHours() * 60 + now.getMinutes() + 5;
    cursor = Math.max(cursor, Math.ceil(current / 5) * 5);
  }
  const occupied = tasks.filter(task => task.date === key && task.startTime && task.endTime)
    .map(task => { const [sh, sm] = task.startTime.split(':').map(Number); const [eh, em] = task.endTime.split(':').map(Number); return { start: sh * 60 + sm, end: eh * 60 + em }; })
    .filter(slot => Number.isFinite(slot.start) && Number.isFinite(slot.end) && slot.end > slot.start)
    .sort((a, b) => a.start - b.start);
  for (const slot of occupied) {
    if (slot.end <= cursor) continue;
    if (slot.start - cursor >= duration) break;
    cursor = Math.max(cursor, slot.end);
  }
  if (cursor + duration > closeAt) return null;
  const toTime = minutes => `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;
  return { startTime: toTime(cursor), endTime: toTime(cursor + duration), durationMinutes: duration };
}

export function recurrenceLabel(rule) {
  if (!rule || !rule.frequency || rule.frequency === 'none') return '';
  const interval = Math.max(1, Number(rule.interval) || 1);
  const base = ({ daily: interval === 1 ? 'Daily' : `Every ${interval} days`, weekly: interval === 1 ? 'Weekly' : `Every ${interval} weeks`, weekdays: 'Weekdays', custom: 'Selected days', monthly: interval === 1 ? 'Monthly' : `Every ${interval} months` })[rule.frequency] || '';
  const extras = [];
  if (rule.frequency === 'custom' && Array.isArray(rule.weekdays)) extras.push(rule.weekdays.map(Number).sort().map(day => ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'][day]).join(', '));
  if (rule.until) extras.push(`until ${rule.until}`);
  if (rule.maxOccurrences) extras.push(`${rule.maxOccurrences} occurrences max`);
  return [base, ...extras].filter(Boolean).join(' · ');
}

export function examSubjectIds(exam) {
  const ids = Array.isArray(exam?.subjectIds) ? exam.subjectIds : (exam?.subjectId ? [exam.subjectId] : []);
  return [...new Set(ids.filter(id => typeof id === 'string' && id.trim()))];
}

export function detachSubjectFromExams(subjectId, exams = [], testResults = []) {
  const removedExamIds = new Set();
  const nextExams = exams.map(exam => {
    const subjectIds = examSubjectIds(exam).filter(id => id !== subjectId);
    if (!subjectIds.length) {
      removedExamIds.add(exam.id);
      return null;
    }
    return { ...exam, subjectIds, subjectId: subjectIds[0] };
  }).filter(Boolean);
  const nextTestResults = testResults.filter(test => !removedExamIds.has(test.examId) && test.subjectId !== subjectId);
  return { exams: nextExams, testResults: nextTestResults };
}

export function defaultState() {
  return {
    schema: STORAGE_SCHEMA,
    version: APP_VERSION,
    profile: { name: '', focus: '', startOfWeek: 'monday' },
    settings: { theme: 'system', reminders: false, reminderLeadMinutes: 10, remindedTasks: [], compact: false, showWeekends: true, reviewDailyCapacity: 22 },
    academicStages: [], subjects: [], chapters: [], lectures: [], recalls: [], practices: [], reviews: [],
    exams: [], testResults: [], chapterExamMappings: [], sessions: [], tasks: [], weeklyGoals: [], goals: [], reflections: [],
    vision: [], habits: [], habitLogs: [], observations: [], problems: [],
    principleLogs: [], timer: { running: false, startedAt: null, elapsedBeforeStart: 0, subjectId: '', chapterId: '', lectureId: '', taskId: '', taskTitle: '', activity: 'general' },
    ui: { activePage: 'today', onboardingDismissed: false, onboardingStarted: false, onboardingStep: 0, matrixFilters: { mode: 'exam', examId: '', subjectId: '', stage: 'all', mappingStatus: 'all', query: '', compareExamIds: [], limit: 30 } },
  };
}

export function normaliseState(input) {
  const base = defaultState();
  if (!input || typeof input !== 'object' || Array.isArray(input)) throw new Error('Backup must be a JSON object.');
  const arrayKeys = Object.keys(base).filter(k => Array.isArray(base[k]));
  for (const key of arrayKeys) {
    if (input[key] !== undefined && !Array.isArray(input[key])) throw new Error(`Invalid “${key}” collection in backup.`);
    const collection = Array.isArray(input[key]) ? input[key] : [];
    const seen = new Set();
    for (const item of collection) {
      if (!item || typeof item !== 'object' || Array.isArray(item)) throw new Error(`Invalid record in “${key}”.`);
      if (typeof item.id !== 'string' || !/^[A-Za-z0-9_-]{1,100}$/.test(item.id)) throw new Error(`Invalid or missing record ID in “${key}”.`);
      if (seen.has(item.id)) throw new Error(`Duplicate record ID in “${key}”.`);
      seen.add(item.id);
    }
    base[key] = collection;
  }
  // Academic stages are user-defined. Older releases stored a fixed stage key
  // on chapters; migrate only the legacy keys that are actually referenced into
  // editable stage records. A fresh workspace has no predefined stages.
  const suppliedStages = input.academicStages;
  const stageSource = suppliedStages === undefined
    ? [...new Set(base.chapters.map(chapter => chapter.academicStage).filter(value => value && value !== 'unassigned'))]
        .map((value, index) => {
          const legacy = ACADEMIC_STAGES.find(stage => stage.value === value);
          return { id: value, name: legacy?.label || String(value), order: index };
        })
    : base.academicStages;
  const stageIds = new Set();
  const stageNames = new Set();
  base.academicStages = stageSource.map((stage, index) => {
    if (!stage || typeof stage !== 'object' || typeof stage.id !== 'string' || !/^[A-Za-z0-9_-]{1,100}$/.test(stage.id)) {
      throw new Error('Invalid academic stage record.');
    }
    const name = String(stage.name || stage.label || '').trim().slice(0, 80);
    if (!name) throw new Error('Academic stage names cannot be blank.');
    const normalName = name.toLocaleLowerCase();
    if (stageIds.has(stage.id)) throw new Error('Duplicate academic stage ID.');
    if (stageNames.has(normalName)) throw new Error('Academic stage names must be unique.');
    stageIds.add(stage.id); stageNames.add(normalName);
    return { ...stage, id: stage.id, name, order: Number.isFinite(Number(stage.order)) ? Number(stage.order) : index };
  });
  const allowedStages = new Set([...stageIds, 'unassigned']);
  base.chapters = base.chapters.map(chapter => {
    const academicStage = chapter.academicStage || 'unassigned';
    if (!allowedStages.has(academicStage)) throw new Error('Invalid academic stage on chapter. Add or restore this stage before importing the chapter.');
    const suppliedMode = chapter.lectureCountMode;
    if (suppliedMode !== undefined && !['known', 'unknown', 'flexible'].includes(suppliedMode)) {
      throw new Error('Invalid lecture-count mode on chapter.');
    }
    // Earlier versions required a numeric total and used 0 as the practical
    // placeholder for an unknown count. Preserve positive totals as known and
    // migrate zero / missing totals to Unknown for now.
    const lectureCountMode = suppliedMode || (Number(chapter.totalLectures) > 0 ? 'known' : 'unknown');
    const rawTotal = Number(chapter.totalLectures);
    const rawLastKnown = Number(chapter.lastKnownTotal);
    const lastKnownTotal = Number.isInteger(rawLastKnown) && rawLastKnown > 0
      ? rawLastKnown
      : Number.isInteger(rawTotal) && rawTotal > 0 ? rawTotal : null;
    if (lectureCountMode === 'known') {
      if (!Number.isInteger(rawTotal) || rawTotal < 1) throw new Error('A known lecture total must be a positive whole number.');
      return { ...chapter, academicStage, lectureCountMode, totalLectures: rawTotal, lastKnownTotal: rawTotal };
    }
    return { ...chapter, academicStage, lectureCountMode, totalLectures: null, lastKnownTotal };
  });
  // Migrate legacy single-subject exams to the multi-subject model. Keep subjectId
  // as a first-subject compatibility alias so older backups remain readable.
  base.exams = base.exams.map(exam => {
    if (exam.subjectIds !== undefined && !Array.isArray(exam.subjectIds)) {
      throw new Error('Invalid subject list on exam record.');
    }
    const rawIds = Array.isArray(exam.subjectIds) ? exam.subjectIds : (exam.subjectId ? [exam.subjectId] : []);
    for (const id of rawIds) {
      if (typeof id !== 'string' || !/^[A-Za-z0-9_-]{1,100}$/.test(id)) {
        throw new Error('Invalid subject ID on exam record.');
      }
    }
    const subjectIds = [...new Set(rawIds)];
    const rawCoverage = exam.subjectCoverage ?? {};
    if (!rawCoverage || typeof rawCoverage !== 'object' || Array.isArray(rawCoverage)) {
      throw new Error('Invalid subject coverage on exam record.');
    }
    const subjectCoverage = {};
    for (const [id, value] of Object.entries(rawCoverage)) {
      if (!/^[A-Za-z0-9_-]{1,100}$/.test(id) || (value !== null && value !== '' && (!Number.isFinite(Number(value)) || Number(value) < 0 || Number(value) > 100))) {
        throw new Error('Invalid exam syllabus coverage value.');
      }
      subjectCoverage[id] = value === '' ? null : value === null ? null : Number(value);
    }
    return { ...exam, subjectIds, subjectId: subjectIds[0] || '', subjectCoverage };
  });
  const examsById = new Map(base.exams.map(exam => [exam.id, exam]));
  base.testResults = base.testResults.map(test => {
    let subjectId = test.subjectId || '';
    if (subjectId && (typeof subjectId !== 'string' || !/^[A-Za-z0-9_-]{1,100}$/.test(subjectId))) {
      throw new Error('Invalid subject ID on practice-test record.');
    }
    if (!subjectId) {
      const linkedExam = examsById.get(test.examId);
      const linkedSubjects = linkedExam ? examSubjectIds(linkedExam) : [];
      if (linkedSubjects.length === 1) subjectId = linkedSubjects[0];
    }
    return { ...test, subjectId };
  });
  // Cross-exam syllabus mapping: one canonical chapter can be linked to many
  // exams, with independent exam-specific coverage and notes for each link.
  const chapterById = new Map(base.chapters.map(chapter => [chapter.id, chapter]));
  const mappingPairs = new Set();
  base.chapterExamMappings = base.chapterExamMappings.map(mapping => {
    const chapterId = mapping.chapterId;
    const examId = mapping.examId;
    if (typeof chapterId !== 'string' || !/^[A-Za-z0-9_-]{1,100}$/.test(chapterId) ||
        typeof examId !== 'string' || !/^[A-Za-z0-9_-]{1,100}$/.test(examId)) {
      throw new Error('Invalid chapter or exam reference in syllabus mapping.');
    }
    const linkedChapter = chapterById.get(chapterId);
    const linkedExam = examsById.get(examId);
    if (!linkedChapter || !linkedExam || !examSubjectIds(linkedExam).includes(linkedChapter.subjectId)) {
      throw new Error('Syllabus mapping must connect an existing chapter to an exam that includes its subject.');
    }
    const pair = `${chapterId}::${examId}`;
    if (mappingPairs.has(pair)) throw new Error('Duplicate chapter-to-exam syllabus mapping.');
    mappingPairs.add(pair);
    const coverage = mapping.coverage === undefined || mapping.coverage === null || mapping.coverage === '' ? 0 : Number(mapping.coverage);
    if (!Number.isFinite(coverage) || coverage < 0 || coverage > 100) {
      throw new Error('Chapter exam-specific coverage must be between 0 and 100.');
    }
    return { ...mapping, chapterId, examId, coverage, notes: String(mapping.notes || ''), updatedAt: mapping.updatedAt || mapping.createdAt || '' };
  });
  for (const key of ['profile', 'settings', 'timer', 'ui']) {
    if (input[key] !== undefined && (!input[key] || typeof input[key] !== 'object' || Array.isArray(input[key]))) {
      throw new Error(`Invalid “${key}” object in backup.`);
    }
    base[key] = { ...base[key], ...(input[key] || {}) };
  }
  const rawMatrixFilters = input.ui?.matrixFilters && typeof input.ui.matrixFilters === 'object' && !Array.isArray(input.ui.matrixFilters) ? input.ui.matrixFilters : {};
  const validMatrixModes = ['exam', 'chapter', 'compare'];
  const validMappingStatuses = ['all', 'mapped', 'unmapped', 'in-progress', 'complete'];
  base.ui.onboardingDismissed = Boolean(base.ui.onboardingDismissed);
  base.ui.onboardingStarted = Boolean(base.ui.onboardingStarted);
  base.ui.onboardingStep = Math.max(0, Math.min(5, Math.floor(Number(base.ui.onboardingStep) || 0)));
  base.ui.matrixFilters = {
    ...base.ui.matrixFilters,
    ...rawMatrixFilters,
    mode: validMatrixModes.includes(rawMatrixFilters.mode) ? rawMatrixFilters.mode : 'exam',
    examId: typeof rawMatrixFilters.examId === 'string' ? rawMatrixFilters.examId : '',
    subjectId: typeof rawMatrixFilters.subjectId === 'string' ? rawMatrixFilters.subjectId : '',
    stage: ['all', 'unassigned', ...base.academicStages.map(stage => stage.id)].includes(rawMatrixFilters.stage) ? rawMatrixFilters.stage : 'all',
    mappingStatus: validMappingStatuses.includes(rawMatrixFilters.mappingStatus) ? rawMatrixFilters.mappingStatus : 'all',
    query: typeof rawMatrixFilters.query === 'string' ? rawMatrixFilters.query.slice(0, 120) : '',
    compareExamIds: Array.isArray(rawMatrixFilters.compareExamIds) ? rawMatrixFilters.compareExamIds.filter(id => typeof id === 'string').slice(0, 3) : [],
    limit: Math.max(30, Math.min(300, Number(rawMatrixFilters.limit) || 30)),
  };
  base.settings.reviewDailyCapacity = Math.max(5, Math.min(60, Number(base.settings.reviewDailyCapacity) || 22));
  base.settings.reminderLeadMinutes = reminderLeadMinutes(base.settings);
  base.settings.remindedTasks = Array.isArray(base.settings.remindedTasks) ? base.settings.remindedTasks.filter(k => typeof k === 'string').slice(-200) : [];
  const validReviewIds = new Set(base.reviews.map(review => review.id));
  base.tasks = base.tasks.map(task => {
    const legacy = task.recurring && task.recurring !== 'none' ? task.recurring : 'none';
    const rawRule = task.recurrence || { frequency: legacy, interval: 1, weekdays: [], until: '', maxOccurrences: 0, occurrenceNumber: 1 };
    const frequency = ['none','daily','weekly','weekdays','custom','monthly'].includes(rawRule.frequency) ? rawRule.frequency : 'none';
    return { ...task, completeLinkedLecture: task.completeLinkedLecture === true, reviewId: validReviewIds.has(task.reviewId) ? task.reviewId : '', startTime: task.startTime || '', endTime: task.endTime || '', recurrence: { frequency, interval: Math.max(1, Math.min(52, Number(rawRule.interval) || 1)), weekdays: Array.isArray(rawRule.weekdays) ? rawRule.weekdays.map(Number).filter(day => Number.isInteger(day) && day >= 0 && day <= 6) : [], until: rawRule.until || '', maxOccurrences: Math.max(0, Number(rawRule.maxOccurrences) || 0), occurrenceNumber: Math.max(1, Number(rawRule.occurrenceNumber) || 1), anchorDay: Math.max(1, Math.min(31, Number(rawRule.anchorDay) || parseDate(task.date)?.getDate() || 1)) }, recurring: frequency };
  });
  const lectureDates = new Map(base.lectures.map(item => [item.id, item.completedAt || dateKey(item.createdAt) || todayKey()]));
  base.reviews = base.reviews.map(review => ({ ...review, phase: review.phase || 'legacy', learningDate: review.learningDate || lectureDates.get(review.lectureId) || dateKey(review.createdAt) || dateKey(review.dueDate), targetDate: review.targetDate || review.dueDate, intervalDays: Math.max(0, Number(review.intervalDays) || 0) }));
  if (!['system','light','dark','dracula','catppuccin','amoled'].includes(base.settings.theme)) base.settings.theme = 'system';
  base.timer.taskId = typeof base.timer.taskId === 'string' ? base.timer.taskId : '';
  base.timer.taskTitle = typeof base.timer.taskTitle === 'string' ? base.timer.taskTitle : '';
  if (typeof base.timer.running !== 'boolean') base.timer.running = false;
  if (base.timer.running && (!Number.isFinite(Number(base.timer.startedAt)) || !Number.isFinite(Number(base.timer.elapsedBeforeStart || 0)))) {
    base.timer.running = false; base.timer.startedAt = null; base.timer.elapsedBeforeStart = 0;
  }
  base.schema = STORAGE_SCHEMA;
  base.version = APP_VERSION;
  return base;
}

export function totalChapterLectures(chapterId, state) {
  const chapter = state.chapters.find(c => c.id === chapterId);
  return chapterLectureCountMode(chapter) === 'known' ? Math.max(0, Number(chapter?.totalLectures ?? 0)) : 0;
}

export function subjectStats(subjectId, state) {
  const chapters = state.chapters.filter(c => c.subjectId === subjectId);
  const lectures = state.lectures.filter(l => chapters.some(c => c.id === l.chapterId));
  const knownChapters = chapters.filter(chapter => chapterLectureCountMode(chapter) === 'known');
  const unknownChapters = chapters.filter(chapter => chapterLectureCountMode(chapter) === 'unknown');
  const flexibleChapters = chapters.filter(chapter => chapterLectureCountMode(chapter) === 'flexible');
  const knownChapterIds = new Set(knownChapters.map(chapter => chapter.id));
  const knownLectures = lectures.filter(lecture => knownChapterIds.has(lecture.chapterId));
  const total = knownChapters.reduce((n, c) => n + Number(c.totalLectures || 0), 0);
  const completedKnown = knownLectures.filter(l => l.status === 'completed').length;
  const unknownChapterIds = new Set(unknownChapters.map(chapter => chapter.id));
  const flexibleChapterIds = new Set(flexibleChapters.map(chapter => chapter.id));
  const completedUnknown = lectures.filter(l => l.status === 'completed' && unknownChapterIds.has(l.chapterId)).length;
  const completedFlexible = lectures.filter(l => l.status === 'completed' && flexibleChapterIds.has(l.chapterId)).length;
  const completed = lectures.filter(l => l.status === 'completed').length;
  const recallCount = state.recalls.filter(r => lectures.some(l => l.id === r.lectureId)).length;
  const practiceCount = state.practices.filter(p => p.subjectId === subjectId).reduce((n, p) => n + Number(p.attempted || 0), 0);
  const solvedCount = state.practices.filter(p => p.subjectId === subjectId).reduce((n, p) => n + Number(p.solved || 0), 0);
  return {
    chapterCount: chapters.length,
    total,
    completed,
    completedKnown,
    completedUnknown,
    completedFlexible,
    recorded: lectures.length,
    knownChapterCount: knownChapters.length,
    unknownChapterCount: unknownChapters.length,
    flexibleChapterCount: flexibleChapters.length,
    recallCount,
    practiceCount,
    solvedCount,
    hasKnownTotals: total > 0,
    coverage: pct(completedKnown, total),
  };
}

export function lectureLabel(lecture, state) {
  const chapter = state.chapters.find(c => c.id === lecture.chapterId);
  const subject = state.subjects.find(s => s.id === chapter?.subjectId);
  return [subject?.name, chapter?.name, lecture.title].filter(Boolean).join(' · ');
}

export function dueReviews(state, date = todayKey()) {
  return state.reviews.filter(r => !r.completedAt && dateKey(r.dueDate) <= date)
    .sort((a, b) => String(b.learningDate || '').localeCompare(String(a.learningDate || '')) || dateKey(a.dueDate).localeCompare(dateKey(b.dueDate)));
}

export function upcomingReviews(state, date = todayKey()) {
  return state.reviews.filter(r => !r.completedAt && dateKey(r.dueDate) > date)
    .sort((a, b) => dateKey(a.dueDate).localeCompare(dateKey(b.dueDate)) || String(b.learningDate || '').localeCompare(String(a.learningDate || '')));
}

export function currentTimerMs(state) {
  const timer = state.timer || {};
  if (!timer.running || !timer.startedAt) return Number(timer.elapsedBeforeStart || 0);
  return Number(timer.elapsedBeforeStart || 0) + Math.max(0, Date.now() - Number(timer.startedAt));
}

export function dayStudyMs(state, date = todayKey()) {
  return sum(state.sessions.filter(s => dateKey(s.date) === date), 'durationMs');
}


// ---- Planner task reminders -------------------------------------------------
// Only Planner tasks with a start time are ever reminded. Automatically
// scheduled spaced reviews are never included.
export function reminderLeadMinutes(settings) {
  const n = Math.round(Number(settings?.reminderLeadMinutes));
  return Number.isFinite(n) && n >= 1 && n <= 180 ? n : 10;
}

export function dueTaskReminders(state, now = new Date()) {
  if (!state?.settings?.reminders) return [];
  const lead = reminderLeadMinutes(state.settings);
  const today = todayKey(now);
  const nowMin = now.getHours() * 60 + now.getMinutes();
  const done = new Set(state.settings.remindedTasks || []);
  return (state.tasks || []).filter(task => {
    if (task.done || isTaskClosed(task) || task.reviewId || task.date !== today || !/^\d{2}:\d{2}$/.test(task.startTime || '')) return false;
    const [h, m] = task.startTime.split(':').map(Number);
    const start = h * 60 + m;
    return nowMin >= start - lead && nowMin < start && !done.has(taskReminderKey(task));
  }).map(task => {
    const [h, m] = task.startTime.split(':').map(Number);
    return { task, minutesLeft: h * 60 + m - nowMin, key: taskReminderKey(task) };
  });
}

export function taskReminderKey(task) {
  return `${task.id}|${task.date}|${task.startTime}`;
}
