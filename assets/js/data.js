export const APP_VERSION = '3.4.15';
export const STORAGE_SCHEMA = 6;

let formatPreferences = { dateFormat: 'system', timeFormat: 'system', weekStartsOn: 'monday' };

/** Apply user display preferences to shared date/time and calendar helpers. */
export function setFormatPreferences(settings = {}) {
  formatPreferences = {
    dateFormat: ['system', 'dmy', 'mdy', 'iso'].includes(settings.dateFormat) ? settings.dateFormat : 'system',
    timeFormat: ['system', '12h', '24h'].includes(settings.timeFormat) ? settings.timeFormat : 'system',
    weekStartsOn: settings.weekStartsOn === 'sunday' ? 'sunday' : 'monday',
  };
}

function preferredDateLocale() {
  if (formatPreferences.dateFormat === 'dmy') return 'en-GB';
  if (formatPreferences.dateFormat === 'mdy') return 'en-US';
  return undefined;
}

export function formatTime(value) {
  const match = /^(\d{1,2}):(\d{2})$/.exec(String(value || ''));
  if (!match) return String(value || '');
  const hour = Number(match[1]);
  const minute = Number(match[2]);
  if (hour > 23 || minute > 59) return String(value);
  const date = new Date(2000, 0, 1, hour, minute);
  const options = { hour: 'numeric', minute: '2-digit' };
  if (formatPreferences.timeFormat === '12h') options.hour12 = true;
  if (formatPreferences.timeFormat === '24h') options.hour12 = false;
  return new Intl.DateTimeFormat(undefined, options).format(date);
}

export function formatLiveTime(value = new Date()) {
  const options = { hour: '2-digit', minute: '2-digit', second: '2-digit' };
  if (formatPreferences.timeFormat === '12h') options.hour12 = true;
  if (formatPreferences.timeFormat === '24h') options.hour12 = false;
  return new Intl.DateTimeFormat(undefined, options).format(value);
}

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
  const estimate = Number(chapter.estimatedLectures);
  return Number.isInteger(estimate) && estimate > 0
    ? `Approximately ${estimate} lectures · estimate only`
    : 'Lecture total not known yet';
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

/**
 * Ensure a chapter has the requested number of numbered lecture records.
 * Existing entries are never renamed or removed; sequence numbers already
 * present in titles are skipped when creating any missing placeholders.
 */
export function ensureLecturePlaceholders(state, chapterRecord, targetCount = 0) {
  if (!chapterRecord?.id || !Array.isArray(state?.lectures)) return 0;
  const target = Math.max(0, Math.min(500, Math.floor(Number(targetCount) || 0)));
  const existing = state.lectures.filter(item => item.chapterId === chapterRecord.id);
  if (existing.length >= target) return 0;
  const usedNumbers = new Set(existing.map(item => {
    const explicit = Number(item.sequenceNumber);
    if (Number.isInteger(explicit) && explicit > 0) return explicit;
    const match = /^(?:lecture|class)\s*(?:no\.?\s*)?0*(\d+)\b/i.exec(String(item.title || '').trim());
    return match ? Number(match[1]) : null;
  }).filter(Number.isInteger));
  let generated = 0;
  let sequence = 1;
  while (state.lectures.filter(item => item.chapterId === chapterRecord.id).length < target) {
    while (usedNumbers.has(sequence)) sequence++;
    state.lectures.push({
      id: createId('lec'), chapterId: chapterRecord.id,
      title: `Lecture ${String(sequence).padStart(2, '0')}`,
      sequenceNumber: sequence, generatedPlaceholder: true,
      notes: '', status: 'planned', completedAt: null,
      preparationStatus: 'not-started', createdAt: new Date().toISOString(),
    });
    usedNumbers.add(sequence); generated++; sequence++;
  }
  return generated;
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
  const year = String(d.getFullYear());
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  if (formatPreferences.dateFormat === 'iso') return `${year}-${month}-${day}`;
  // Explicit numeric preferences are consistent across every date surface;
  // option-specific month/year formatting remains available in System mode.
  if (formatPreferences.dateFormat === 'dmy') return `${day}/${month}/${year}`;
  if (formatPreferences.dateFormat === 'mdy') return `${month}/${day}/${year}`;
  return new Intl.DateTimeFormat(undefined, options).format(d);
}

export function formatLongDate(value = new Date()) {
  if (formatPreferences.dateFormat === 'iso') {
    const weekday = new Intl.DateTimeFormat(undefined, { weekday: 'long' }).format(value);
    return `${weekday} · ${value.getFullYear()}-${String(value.getMonth() + 1).padStart(2, '0')}-${String(value.getDate()).padStart(2, '0')}`;
  }
  if (formatPreferences.dateFormat === 'dmy' || formatPreferences.dateFormat === 'mdy') {
    return new Intl.DateTimeFormat(preferredDateLocale(), { weekday: 'long', day: '2-digit', month: '2-digit', year: 'numeric' }).format(value);
  }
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

export function startOfWeek(value = new Date(), firstDay = formatPreferences.weekStartsOn) {
  const d = new Date(value.getFullYear(), value.getMonth(), value.getDate());
  const weekStartDay = firstDay === 'sunday' ? 0 : 1;
  const offset = (d.getDay() - weekStartDay + 7) % 7;
  d.setDate(d.getDate() - offset);
  return d;
}

export function addDays(value, count) {
  const d = value instanceof Date ? new Date(value) : parseDate(value);
  if (!d) return new Date();
  d.setDate(d.getDate() + count);
  return d;
}

export function weekDates(value = new Date(), firstDay = formatPreferences.weekStartsOn) {
  const start = startOfWeek(value, firstDay);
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
  if (!lecture?.id || lecture.status !== 'completed' || lecture.preparationStatus !== 'ready') return [];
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

/**
 * Order missed tasks by the priority the student assigned, then by age.
 * This is a transparent queue order, not an automatic decision to reschedule.
 */
export function prioritizeRecoveryTasks(tasks = []) {
  const rank = { high: 0, medium: 1, low: 2 };
  return [...tasks].sort((a, b) =>
    (rank[a.priority] ?? 1) - (rank[b.priority] ?? 1) ||
    dateKey(a.date).localeCompare(dateKey(b.date)) ||
    String(a.title || '').localeCompare(String(b.title || ''))
  );
}

/**
 * Suggest the least-loaded date in a short recovery window. The comparison is
 * explicit: fewest open commitments first, then fewer time-blocked minutes,
 * then the earliest date. Open review records are counted only when they do not
 * already have an active Planner task, avoiding double-counting linked reviews.
 * The suggestion is advisory; the user still chooses and confirms the date.
 */
export function suggestRecoveryDate(state, excludeTaskId = '', fromDate = todayKey(), horizonDays = 7) {
  const start = parseDate(fromDate);
  if (!start) return null;
  const span = Math.max(1, Math.min(14, Math.floor(Number(horizonDays) || 7)));
  const linkedActiveReviewIds = new Set((state.tasks || [])
    .filter(task => !task.done && !isTaskClosed(task) && task.reviewId)
    .map(task => task.reviewId));
  const candidates = [];
  for (let offset = 0; offset < span; offset++) {
    const date = todayKey(addDays(start, offset));
    const tasks = (state.tasks || []).filter(task =>
      task.id !== excludeTaskId && !task.done && !isTaskClosed(task) && dateKey(task.date) === date
    );
    const unplannedReviews = (state.reviews || []).filter(review =>
      !review.completedAt && dateKey(review.dueDate) === date && !linkedActiveReviewIds.has(review.id)
    );
    const blockedMinutes = tasks.reduce((total, task) => total + taskDurationMinutes(task), 0);
    candidates.push({
      date,
      taskCount: tasks.length,
      unplannedReviewCount: unplannedReviews.length,
      commitments: tasks.length + unplannedReviews.length,
      blockedMinutes,
    });
  }
  return candidates.sort((a, b) =>
    a.commitments - b.commitments ||
    a.blockedMinutes - b.blockedMinutes ||
    a.date.localeCompare(b.date)
  )[0] || null;
}

export function taskTimeConflict(candidate, tasks = [], ignoreId = '') {
  if (!candidate?.startTime || !candidate?.endTime || !candidate?.date) return null;
  return tasks.find(other => other.id !== ignoreId && !isTaskClosed(other) && other.date === candidate.date && other.startTime && other.endTime && candidate.startTime < other.endTime && candidate.endTime > other.startTime) || null;
}

/**
 * Move every active Planner task linked to a deferred review together. If a
 * moved time block collides with another open task, make it flexible and keep
 * the reason in its notes instead of creating an overlap.
 */
export function rescheduleLinkedReviewTasks(tasks = [], reviewId = '', date = '') {
  if (!reviewId || !parseDate(date)) return { movedCount: 0, flexibleCount: 0 };
  const linked = tasks.filter(task => task.reviewId === reviewId && !task.done && !isTaskClosed(task));
  let flexibleCount = 0;
  for (const task of linked) {
    const clash = taskTimeConflict({ date, startTime: task.startTime, endTime: task.endTime }, tasks, task.id);
    task.date = date;
    if (clash) {
      task.startTime = '';
      task.endTime = '';
      task.notes = [task.notes, `Time block cleared when the linked review was moved because it overlapped “${clash.title}”.`].filter(Boolean).join('\n');
      flexibleCount++;
    }
  }
  return { movedCount: linked.length, flexibleCount };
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

/**
 * Preserve operational history when a learning record is intentionally deleted.
 * Tasks, saved study sessions and a running timer remain useful records, but
 * must not retain links to subjects, chapters, lectures or reviews that no
 * longer exist. Deleting a lecture also disables its opt-in completion link.
 */
export function detachDeletedLearningLinks(state, {
  subjectId = '', chapterIds = [], lectureIds = [], reviewIds = [],
} = {}) {
  const chapters = new Set(chapterIds);
  const lectures = new Set(lectureIds);
  const reviews = new Set(reviewIds);
  const hasSubject = Boolean(subjectId);

  for (const task of state.tasks || []) {
    if (hasSubject && task.subjectId === subjectId) task.subjectId = '';
    if (chapters.has(task.chapterId)) task.chapterId = '';
    if (lectures.has(task.lectureId)) {
      task.lectureId = '';
      task.completeLinkedLecture = false;
    }
    if (reviews.has(task.reviewId)) task.reviewId = '';
  }

  for (const session of state.sessions || []) {
    if (hasSubject && session.subjectId === subjectId) session.subjectId = '';
    if (chapters.has(session.chapterId)) session.chapterId = '';
    if (lectures.has(session.lectureId)) session.lectureId = '';
  }

  if (hasSubject && state.timer?.subjectId === subjectId) state.timer.subjectId = '';
  if (chapters.has(state.timer?.chapterId)) state.timer.chapterId = '';
  if (lectures.has(state.timer?.lectureId)) state.timer.lectureId = '';

  state.learningResources = (state.learningResources || []).filter(resource =>
    !(hasSubject && resource.subjectId === subjectId) &&
    !chapters.has(resource.chapterId) &&
    !lectures.has(resource.lectureId)
  );
  return state;
}

/** Search saved workspace records without touching or mutating state. */
export function searchWorkspaceRecords(state = {}, query = '', limit = 30) {
  const q = String(query || '').trim().toLocaleLowerCase();
  if (!q) return [];
  const results = [];
  // `detail` may be a formatter. Keep it lazy so date/number localization is
  // performed only for the limited results shown, not every record scanned.
  // Raw dates, categories and linked names are supplied in `haystack` so those
  // useful metadata fields remain searchable without eager formatting.
  const add = (type, name, detail, action, haystack = '') => {
    const label = String(name || '').trim();
    if (!label) return;
    const staticDetail = typeof detail === 'function' ? '' : String(detail || '');
    const searchable = `${type} ${label} ${staticDetail} ${haystack || ''}`.toLocaleLowerCase();
    if (!searchable.includes(q)) return;
    results.push({ type, name: label, detail, action, rank: label.toLocaleLowerCase().startsWith(q) ? 0 : 1 });
  };
  const subjects = Array.isArray(state.subjects) ? state.subjects : [];
  const chapters = Array.isArray(state.chapters) ? state.chapters : [];
  const lectures = Array.isArray(state.lectures) ? state.lectures : [];
  const subjectById = new Map(subjects.map(item => [item.id, item]));
  const chapterById = new Map(chapters.map(item => [item.id, item]));
  const lectureById = new Map(lectures.map(item => [item.id, item]));
  subjects.forEach(item => add('Subject', item.name, 'Learning', `search-subject:${item.id}`, item.description));
  (state.academicStages || []).forEach(item => add('Academic stage', item.name, 'Learning structure', `search-stage:${item.id}`));
  chapters.forEach(item => {
    const subjectName = subjectById.get(item.subjectId)?.name || 'Learning';
    add('Chapter', item.name, subjectName, `search-learning:${item.id}`, `${subjectName} ${item.notes || ''}`);
  });
  lectures.forEach(item => {
    const ch = chapterById.get(item.chapterId);
    const location = [subjectById.get(ch?.subjectId)?.name, ch?.name].filter(Boolean).join(' · ') || 'Learning';
    add('Lecture', item.title, location, `search-lecture:${item.id}`, `${location} ${item.notes || ''}`);
  });
  (state.learningResources || []).forEach(item => add('Resource', item.title, item.type || 'Learning resource', `search-learning-resource:${item.id}`, `${item.type || ''} ${item.notes || ''} ${item.url || ''}`));
  (state.tasks || []).forEach(item => add('Task', item.title, () => `${item.date ? formatDate(item.date) : ''} · ${item.category || 'Planner'}`, `search-task:${item.id}`, `${item.date || ''} ${item.category || ''} ${item.notes || ''}`));
  (state.exams || []).forEach(item => add('Exam', item.name, () => item.date ? `Exam · ${formatDate(item.date)}` : 'Exam', `search-exam:${item.id}`, `${item.date || ''} ${item.notes || ''}`));
  (state.goals || []).forEach(item => add('Goal', item.title, 'Command centre', `search-goal:${item.id}`, item.description));
  (state.weeklyGoals || []).forEach(item => add('Weekly outcome', item.title, () => `Planner · week ${item.weekStart ? formatDate(item.weekStart) : ''}`, `search-weekly-goal:${item.id}`, `${item.weekStart || ''} ${item.description || ''}`));
  (state.habits || []).forEach(item => add('Routine', item.name, 'Ritual & vision', `search-habit:${item.id}`, item.cadence));
  (state.vision || []).forEach(item => add('Vision', item.title, 'Ritual & vision', `search-vision:${item.id}`, item.description));
  (state.reviews || []).forEach(item => {
    const lecture = lectureById.get(item.lectureId);
    const label = lecture?.title || item.reason || 'Review record';
    add('Review', label, () => `Reviews · ${item.completedAt ? `completed ${formatDate(item.completedAt)}` : `due ${item.dueDate ? formatDate(item.dueDate) : 'date not set'}`}`, `search-review:${item.id}`, `${item.dueDate || ''} ${item.completedAt || ''} ${item.reason || ''} ${item.notes || ''} ${item.quality || ''}`);
  });
  (state.recalls || []).forEach(item => {
    const lecture = lectureById.get(item.lectureId);
    add('Recall', lecture?.title || 'Recall record', () => `Learning · ${item.date ? formatDate(item.date) : ''} · ${item.quality || 'quality not set'}`, `search-recall:${item.id}`, `${item.date || ''} ${item.quality || ''} ${item.remembered || ''} ${item.forgotten || ''} ${item.nextNote || ''}`);
  });
  (state.practices || []).forEach(item => {
    const chapter = chapterById.get(item.chapterId);
    const lecture = lectureById.get(item.lectureId);
    const subject = subjectById.get(item.subjectId || chapter?.subjectId);
    const context = `Learning · ${subject?.name || 'Subject not assigned'}${chapter?.name ? ` · ${chapter.name}` : ''}`;
    add('Practice', item.setName || 'Question practice', () => `${context} · ${item.date ? formatDate(item.date) : ''}`, `search-practice:${item.id}`, `${context} ${item.date || ''} ${item.source || ''} ${item.mistakeCategory || ''} ${item.mistakeNotes || ''} ${item.correction || ''} ${lecture?.title || ''} ${item.notes || ''}`);
  });
  (state.sessions || []).forEach(item => {
    const subject = subjectById.get(item.subjectId);
    const chapter = chapterById.get(item.chapterId);
    const lecture = lectureById.get(item.lectureId);
    const label = item.taskTitle || `${item.activity || 'General'} study session`;
    const context = `${subject?.name || 'Unassigned'} ${chapter?.name || ''} ${lecture?.title || ''} ${item.activity || ''}`;
    const duration = Math.max(0, Math.round(Number(item.durationMs || 0) / 60000));
    add('Study session', label, () => `Study time · ${item.date ? formatDate(item.date) : ''} · ${subject?.name || 'Unassigned'} · ${duration} min`, `search-session:${item.id}`, `${item.date || ''} ${context} ${duration} ${item.notes || ''}`);
  });
  (state.testResults || []).forEach(item => {
    const exam = (state.exams || []).find(record => record.id === item.examId);
    const subject = subjectById.get(item.subjectId);
    const examName = exam?.name || 'Exam';
    const subjectName = subject?.name || 'Subject not assigned';
    add('Practice test', item.name || exam?.name || 'Practice test result', () => `Learning · ${examName} · ${subjectName} · ${item.date ? formatDate(item.date) : ''} · ${Number.isFinite(Number(item.percentage)) ? `${item.percentage}%` : 'score not set'}`, `search-test-result:${item.id}`, `${examName} ${subjectName} ${item.date || ''} ${item.percentage ?? ''} ${item.notes || ''} ${item.improvements || ''}`);
  });
  (state.reflections || []).forEach(item => add('Daily reflection', item.date || 'Daily reflection', () => `Ritual · ${item.date ? formatDate(item.date) : ''}`, `search-reflection:${item.id}`, `${item.date || ''} ${item.purpose || ''} ${item.intention || ''} ${item.priority1 || ''} ${item.priority2 || ''} ${item.priority3 || ''} ${item.evening || ''} ${item.lesson || ''} ${item.improvement || ''}`));
  (state.observations || []).forEach(item => add('Data drop', item.what || 'Observation', () => `Problem solving · ${item.date ? formatDate(item.date) : ''}`, `search-observation:${item.id}`, `${item.date || ''} ${item.category || ''} ${item.context || ''} ${item.trigger || ''} ${item.response || ''} ${item.effect || ''}`));
  (state.problems || []).forEach(item => add('Investigation', item.title || item.problem || 'Problem investigation', 'Problem solving', `search-problem:${item.id}`, `${item.nature || ''} ${item.impact || ''} ${item.control || ''} ${item.wrongBehavior || ''} ${item.trigger || ''} ${item.dailyPattern || ''} ${item.root || ''} ${item.similarities || ''} ${item.avoidTrigger || ''} ${item.whenStarts || ''} ${item.longTermCost || ''} ${item.alternative || ''} ${item.benefit || ''} ${item.whatControl || ''} ${item.strategy || ''} ${item.nextStep || ''} ${item.solutionLongTerm || ''} ${item.solutionTomorrow || ''} ${item.solutionSatisfaction || ''}`));
  const resultLimit = Math.max(1, Math.min(100, Number(limit) || 30));
  return results
    .sort((a, b) => a.rank - b.rank || a.type.localeCompare(b.type) || a.name.localeCompare(b.name))
    .slice(0, resultLimit)
    .map(({ rank, ...item }) => ({ ...item, detail: typeof item.detail === 'function' ? item.detail() : String(item.detail || '') }));
}

export function defaultState() {
  return {
    schema: STORAGE_SCHEMA,
    version: APP_VERSION,
    profile: { name: '', focus: '', startOfWeek: 'monday' },
    settings: { theme: 'system', reminders: false, reviewNotifications: false, plannerDigestNotifications: false, plannerDigestDate: '', reviewNoticeDate: '', reminderLeadMinutes: 10, remindedTasks: [], notificationInbox: [], compact: false, showWeekends: true, reviewDailyCapacity: 22, dateFormat: 'system', timeFormat: 'system', weekStartsOn: 'monday', dailyStudyGoalMinutes: 0, weeklyStudyGoalMinutes: 0 },
    academicStages: [], subjects: [], chapters: [], lectures: [], learningResources: [], recalls: [], practices: [], reviews: [],
    exams: [], testResults: [], chapterExamMappings: [], sessions: [], tasks: [], weeklyGoals: [], goals: [], reflections: [],
    vision: [], habits: [], habitLogs: [], observations: [], problems: [],
    principleLogs: [], timer: { running: false, startedAt: null, elapsedBeforeStart: 0, breakStartedAt: null, breaks: [], breakDurationMs: 0, subjectId: '', chapterId: '', lectureId: '', taskId: '', taskTitle: '', activity: 'general' },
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
  const subjectIds = new Set(base.subjects.map(subject => subject.id));
  const suppliedChapterById = new Map(base.chapters.map(chapter => [chapter.id, chapter]));
  base.chapters = base.chapters.map(chapter => {
    if (typeof chapter.subjectId !== 'string' || !subjectIds.has(chapter.subjectId)) {
      throw new Error('Every chapter must belong to an existing subject. Restore the subject before importing this chapter.');
    }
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
    const rawEstimate = Number(chapter.estimatedLectures);
    const estimatedLectures = lectureCountMode === 'unknown' && Number.isInteger(rawEstimate) && rawEstimate > 0 && rawEstimate <= 500 ? rawEstimate : null;
    if (chapter.estimatedLectures !== undefined && chapter.estimatedLectures !== null && chapter.estimatedLectures !== '' && (!Number.isInteger(rawEstimate) || rawEstimate < 1 || rawEstimate > 500)) {
      throw new Error('An estimated lecture count must be a whole number from 1 to 500.');
    }
    const rawLastKnown = Number(chapter.lastKnownTotal);
    const lastKnownTotal = Number.isInteger(rawLastKnown) && rawLastKnown > 0
      ? rawLastKnown
      : Number.isInteger(rawTotal) && rawTotal > 0 ? rawTotal : null;
    const prerequisiteIds = Array.isArray(chapter.prerequisiteIds) ? [...new Set(chapter.prerequisiteIds)] : [];
    if (chapter.prerequisiteIds !== undefined && !Array.isArray(chapter.prerequisiteIds)) {
      throw new Error('Invalid prerequisite list on chapter.');
    }
    if (prerequisiteIds.some(id => typeof id !== 'string' || id === chapter.id || suppliedChapterById.get(id)?.subjectId !== chapter.subjectId)) {
      throw new Error('Chapter prerequisites must reference different existing chapters in the same subject.');
    }
    if (lectureCountMode === 'known') {
      if (!Number.isInteger(rawTotal) || rawTotal < 1) throw new Error('A known lecture total must be a positive whole number.');
      return { ...chapter, academicStage, lectureCountMode, totalLectures: rawTotal, estimatedLectures: null, lastKnownTotal: rawTotal, prerequisiteIds };
    }
    return { ...chapter, academicStage, lectureCountMode, totalLectures: null, estimatedLectures, lastKnownTotal, prerequisiteIds };
  });
  const chapterIds = new Set(base.chapters.map(chapter => chapter.id));
  const chapterById = new Map(base.chapters.map(chapter => [chapter.id, chapter]));
  const prerequisiteVisiting = new Set();
  const prerequisiteVisited = new Set();
  const visitPrerequisites = chapterId => {
    if (prerequisiteVisiting.has(chapterId)) throw new Error('Chapter prerequisites cannot contain circular dependencies.');
    if (prerequisiteVisited.has(chapterId)) return;
    prerequisiteVisiting.add(chapterId);
    for (const prerequisiteId of chapterById.get(chapterId)?.prerequisiteIds || []) visitPrerequisites(prerequisiteId);
    prerequisiteVisiting.delete(chapterId);
    prerequisiteVisited.add(chapterId);
  };
  for (const chapter of base.chapters) visitPrerequisites(chapter.id);
  base.lectures = base.lectures.map(lecture => {
    if (typeof lecture.chapterId !== 'string' || !chapterIds.has(lecture.chapterId)) {
      throw new Error('Every lecture must belong to an existing chapter. Restore the chapter before importing this lecture.');
    }
    if (typeof lecture.title !== 'string' || !lecture.title.trim()) throw new Error('Every lecture must have a title.');
    const status = ['planned', 'completed'].includes(lecture.status) ? lecture.status : (lecture.completedAt ? 'completed' : 'planned');
    // A completed lecture from an older release has no recorded checkpoint.
    // Require the same preparation step before it can enter or complete reviews.
    const preparationStatus = lecture.preparationStatus === 'pending'
      ? 'pending'
      : (lecture.preparationStatus === 'ready' || lecture.prepCompletedAt)
        ? 'ready'
        : status === 'completed' ? 'pending' : 'not-started';
    const activeRecallQuestions = Array.isArray(lecture.activeRecallQuestions)
      ? lecture.activeRecallQuestions.map(question => String(question || '').trim().slice(0, 500)).filter(Boolean).slice(0, 100)
      : [];
    return {
      ...lecture, status, preparationStatus, activeRecallQuestions,
      consolidatedNotes: typeof lecture.consolidatedNotes === 'string' ? lecture.consolidatedNotes.slice(0, 20000) : '',
      notesReviewedAt: typeof lecture.notesReviewedAt === 'string' ? lecture.notesReviewedAt : '',
      prepCompletedAt: typeof lecture.prepCompletedAt === 'string' ? lecture.prepCompletedAt : '',
      sequenceNumber: Number.isInteger(Number(lecture.sequenceNumber)) && Number(lecture.sequenceNumber) > 0 ? Number(lecture.sequenceNumber) : null,
      generatedPlaceholder: lecture.generatedPlaceholder === true,
    };
  });
  const validResourceTypes = ['article', 'video', 'pdf', 'course', 'other'];
  const lectureByIdForResources = new Map(base.lectures.map(lecture => [lecture.id, lecture]));
  base.learningResources = base.learningResources.map(resource => {
    const subjectId = resource.subjectId;
    const chapterId = resource.chapterId || '';
    const lectureId = resource.lectureId || '';
    if (typeof subjectId !== 'string' || !subjectIds.has(subjectId)) {
      throw new Error('Every learning resource must belong to an existing subject.');
    }
    if (chapterId && (!chapterById.has(chapterId) || chapterById.get(chapterId).subjectId !== subjectId)) {
      throw new Error('Learning resource chapter must belong to its selected subject.');
    }
    if (lectureId) {
      const linkedLecture = lectureByIdForResources.get(lectureId);
      if (!linkedLecture || (chapterId && linkedLecture.chapterId !== chapterId) || chapterById.get(linkedLecture.chapterId)?.subjectId !== subjectId) {
        throw new Error('Learning resource lecture must belong to its selected subject and chapter.');
      }
    }
    const title = String(resource.title || '').trim().slice(0, 160);
    if (!title) throw new Error('Every learning resource must have a title.');
    let url;
    try {
      const parsed = new URL(String(resource.url || ''));
      if (!['http:', 'https:'].includes(parsed.protocol)) throw new Error('unsupported protocol');
      url = parsed.href;
    } catch {
      throw new Error('Learning resources must use a valid HTTP or HTTPS URL.');
    }
    return {
      ...resource,
      subjectId,
      chapterId,
      lectureId,
      title,
      url,
      type: validResourceTypes.includes(resource.type) ? resource.type : 'other',
      notes: String(resource.notes || '').slice(0, 2000),
      createdAt: resource.createdAt || new Date().toISOString(),
    };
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
    const examSubjectIds = [...new Set(rawIds)];
    if (!examSubjectIds.length || examSubjectIds.some(id => !subjectIds.has(id))) {
      throw new Error('Every examination must include at least one existing subject. Restore the subject before importing this exam.');
    }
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
    return { ...exam, subjectIds: examSubjectIds, subjectId: examSubjectIds[0] || '', subjectCoverage };
  });
  const examsById = new Map(base.exams.map(exam => [exam.id, exam]));
  base.testResults = base.testResults.map(test => {
    let subjectId = test.subjectId || '';
    if (subjectId && (typeof subjectId !== 'string' || !/^[A-Za-z0-9_-]{1,100}$/.test(subjectId))) {
      throw new Error('Invalid subject ID on practice-test record.');
    }
    const linkedExam = examsById.get(test.examId);
    if (!linkedExam) throw new Error('Every practice-test result must reference an existing examination.');
    const linkedSubjects = examSubjectIds(linkedExam);
    if (!subjectId && linkedSubjects.length === 1) subjectId = linkedSubjects[0];
    if (subjectId && (!subjectIds.has(subjectId) || !linkedSubjects.includes(subjectId))) {
      throw new Error('Practice-test results must reference a subject included in their examination.');
    }
    return { ...test, subjectId };
  });
  // Cross-exam syllabus mapping: one canonical chapter can be linked to many
  // exams, with independent exam-specific coverage and notes for each link.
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
  base.ui.onboardingDismissed = base.ui.onboardingDismissed === true;
  base.ui.onboardingStarted = base.ui.onboardingStarted === true;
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
  base.settings.remindedTasks = Array.isArray(base.settings.remindedTasks) ? base.settings.remindedTasks.filter(k => typeof k === 'string').slice(-1000) : [];
  base.settings.dateFormat = ['system', 'dmy', 'mdy', 'iso'].includes(base.settings.dateFormat) ? base.settings.dateFormat : 'system';
  base.settings.timeFormat = ['system', '12h', '24h'].includes(base.settings.timeFormat) ? base.settings.timeFormat : 'system';
  base.settings.weekStartsOn = base.settings.weekStartsOn === 'sunday' ? 'sunday' : 'monday';
  const boundedMinutes = (value, max) => {
    if (value === '' || value === null || value === undefined) return 0;
    const number = Number(value);
    return Number.isFinite(number) ? Math.max(0, Math.min(max, Math.round(number))) : 0;
  };
  base.settings.dailyStudyGoalMinutes = boundedMinutes(base.settings.dailyStudyGoalMinutes, 1440);
  base.settings.weeklyStudyGoalMinutes = boundedMinutes(base.settings.weeklyStudyGoalMinutes, 10080);
  base.settings.reminders = base.settings.reminders === true;
  base.settings.reviewNotifications = base.settings.reviewNotifications === true;
  base.settings.plannerDigestNotifications = base.settings.plannerDigestNotifications === true;
  base.settings.reviewNoticeDate = /^\d{4}-\d{2}-\d{2}$/.test(String(base.settings.reviewNoticeDate || '')) ? base.settings.reviewNoticeDate : '';
  base.settings.plannerDigestDate = /^\d{4}-\d{2}-\d{2}$/.test(String(base.settings.plannerDigestDate || '')) ? base.settings.plannerDigestDate : '';
  const notificationPages = new Set(['today','learning','study','reviews','planner','recovery','ritual','command','problems','settings','guide']);
  const notificationTypes = new Set(['task','reviews','planner-digest','system']);
  base.settings.notificationInbox = Array.isArray(base.settings.notificationInbox)
    ? base.settings.notificationInbox.filter(item => item && typeof item === 'object' && !Array.isArray(item)
      && typeof item.id === 'string' && /^[A-Za-z0-9_-]{1,100}$/.test(item.id)
      && typeof item.createdAt === 'string' && Number.isFinite(Date.parse(item.createdAt)))
      .slice(-60).map(item => ({
        id: item.id,
        type: notificationTypes.has(item.type) ? item.type : 'system',
        title: String(item.title || 'XENLYF notification').slice(0, 160),
        body: String(item.body || '').slice(0, 600),
        page: notificationPages.has(item.page) ? item.page : 'today',
        createdAt: item.createdAt,
        readAt: typeof item.readAt === 'string' && Number.isFinite(Date.parse(item.readAt)) ? item.readAt : '',
      }))
    : [];
  const validReviewIds = new Set(base.reviews.map(review => review.id));
  const subjectById = new Map(base.subjects.map(item => [item.id, item]));
  const lectureById = new Map(base.lectures.map(item => [item.id, item]));
  base.tasks = base.tasks.map(task => {
    const legacy = task.recurring && task.recurring !== 'none' ? task.recurring : 'none';
    const rawRule = task.recurrence || { frequency: legacy, interval: 1, weekdays: [], until: '', maxOccurrences: 0, occurrenceNumber: 1 };
    const frequency = ['none','daily','weekly','weekdays','custom','monthly'].includes(rawRule.frequency) ? rawRule.frequency : 'none';
    let subjectId = subjectById.has(task.subjectId) ? task.subjectId : '';
    let chapterId = chapterById.has(task.chapterId) ? task.chapterId : '';
    let lectureId = lectureById.has(task.lectureId) ? task.lectureId : '';
    const linkedChapter = chapterById.get(chapterId);
    if (linkedChapter) subjectId = linkedChapter.subjectId;
    const linkedLecture = lectureById.get(lectureId);
    if (linkedLecture) {
      if (chapterId && chapterId !== linkedLecture.chapterId) lectureId = '';
      else {
        chapterId = linkedLecture.chapterId;
        subjectId = chapterById.get(chapterId)?.subjectId || subjectId;
      }
    }
    return { ...task, subjectId, chapterId, lectureId,
      completeLinkedLecture: Boolean(task.completeLinkedLecture === true && lectureId),
      reviewId: validReviewIds.has(task.reviewId) ? task.reviewId : '',
      startTime: typeof task.startTime === 'string' ? task.startTime : '',
      endTime: typeof task.endTime === 'string' ? task.endTime : '',
      recurrence: { frequency, interval: Math.max(1, Math.min(52, Number(rawRule.interval) || 1)), weekdays: Array.isArray(rawRule.weekdays) ? rawRule.weekdays.map(Number).filter(day => Number.isInteger(day) && day >= 0 && day <= 6) : [], until: typeof rawRule.until === 'string' ? rawRule.until : '', maxOccurrences: Math.max(0, Number(rawRule.maxOccurrences) || 0), occurrenceNumber: Math.max(1, Number(rawRule.occurrenceNumber) || 1), anchorDay: Math.max(1, Math.min(31, Number(rawRule.anchorDay) || parseDate(task.date)?.getDate() || 1)) }, recurring: frequency };
  });
  const normalizeBreakRecords = records => (Array.isArray(records) ? records : []).slice(-1000).map(item => {
    const startedAt = Number(item?.startedAt);
    const endedAt = Number(item?.endedAt);
    const rawDuration = Number(item?.durationMs);
    const durationMs = Number.isFinite(rawDuration) && rawDuration > 0 ? Math.round(rawDuration) : 0;
    if (!Number.isFinite(startedAt) || startedAt <= 0 || !Number.isFinite(endedAt) || endedAt < startedAt || !durationMs) return null;
    return { startedAt, endedAt, durationMs };
  }).filter(Boolean);
  base.sessions = base.sessions.map(session => {
    let subjectId = subjectById.has(session.subjectId) ? session.subjectId : '';
    let chapterId = chapterById.has(session.chapterId) ? session.chapterId : '';
    let lectureId = lectureById.has(session.lectureId) ? session.lectureId : '';
    if (chapterId) subjectId = chapterById.get(chapterId).subjectId;
    if (lectureId) {
      const linkedLecture = lectureById.get(lectureId);
      if (chapterId && chapterId !== linkedLecture.chapterId) lectureId = '';
      else { chapterId = linkedLecture.chapterId; subjectId = chapterById.get(chapterId)?.subjectId || subjectId; }
    }
    const breaks = normalizeBreakRecords(session.breaks);
    const recordedBreakMs = breaks.reduce((total, item) => total + item.durationMs, 0);
    const suppliedBreakMs = Number(session.breakDurationMs);
    const breakDurationMs = Math.max(recordedBreakMs, Number.isFinite(suppliedBreakMs) ? suppliedBreakMs : 0, 0);
    return { ...session, subjectId, chapterId, lectureId, breaks, breakDurationMs };
  });
  const lectureDates = new Map(base.lectures.map(item => [item.id, item.completedAt || dateKey(item.createdAt) || todayKey()]));
  base.reviews = base.reviews.map(review => ({ ...review, phase: review.phase || 'legacy', learningDate: review.learningDate || lectureDates.get(review.lectureId) || dateKey(review.createdAt) || dateKey(review.dueDate), targetDate: review.targetDate || review.dueDate, intervalDays: Math.max(0, Number(review.intervalDays) || 0) }));
  if (!['system','light','dark','dracula','catppuccin','amoled'].includes(base.settings.theme)) base.settings.theme = 'system';
  base.settings.compact = base.settings.compact === true;
  base.settings.showWeekends = base.settings.showWeekends !== false;
  for (const key of ['name', 'focus', 'purpose', 'messUpScript']) {
    base.profile[key] = typeof base.profile[key] === 'string' ? base.profile[key].slice(0, key === 'messUpScript' ? 5000 : 500) : '';
  }
  base.timer.taskId = typeof base.timer.taskId === 'string' ? base.timer.taskId : '';
  base.timer.taskTitle = typeof base.timer.taskTitle === 'string' ? base.timer.taskTitle.slice(0, 300) : '';
  base.timer.subjectId = subjectById.has(base.timer.subjectId) ? base.timer.subjectId : '';
  base.timer.chapterId = chapterById.has(base.timer.chapterId) ? base.timer.chapterId : '';
  base.timer.lectureId = lectureById.has(base.timer.lectureId) ? base.timer.lectureId : '';
  if (base.timer.chapterId) base.timer.subjectId = chapterById.get(base.timer.chapterId).subjectId;
  if (base.timer.lectureId) {
    const linkedLecture = lectureById.get(base.timer.lectureId);
    if (base.timer.chapterId && base.timer.chapterId !== linkedLecture.chapterId) base.timer.lectureId = '';
    else { base.timer.chapterId = linkedLecture.chapterId; base.timer.subjectId = chapterById.get(linkedLecture.chapterId)?.subjectId || base.timer.subjectId; }
  }
  const validActivities = ['lecture', 'recall', 'homework', 'extra', 'revision', 'general'];
  if (!validActivities.includes(base.timer.activity)) base.timer.activity = 'general';
  base.timer.elapsedBeforeStart = Math.max(0, Number(base.timer.elapsedBeforeStart) || 0);
  base.timer.elapsedAtDayStart = Math.max(0, Number(base.timer.elapsedAtDayStart) || 0);
  if (typeof base.timer.startedAt !== 'number' || !Number.isFinite(base.timer.startedAt)) base.timer.startedAt = null;
  base.timer.startedDate = typeof base.timer.startedDate === 'string' ? base.timer.startedDate : '';
  base.timer.breaks = normalizeBreakRecords(base.timer.breaks);
  const recordedTimerBreakMs = base.timer.breaks.reduce((total, item) => total + item.durationMs, 0);
  const suppliedTimerBreakMs = Number(base.timer.breakDurationMs);
  base.timer.breakDurationMs = Math.max(recordedTimerBreakMs, Number.isFinite(suppliedTimerBreakMs) ? suppliedTimerBreakMs : 0, 0);
  const rawBreakStartedAt = Number(base.timer.breakStartedAt);
  base.timer.breakStartedAt = Number.isFinite(rawBreakStartedAt) && rawBreakStartedAt > 0 ? rawBreakStartedAt : null;
  if (typeof base.timer.running !== 'boolean') base.timer.running = false;
  if (base.timer.running) base.timer.breakStartedAt = null;
  if (base.timer.running && (base.timer.startedAt === null || !Number.isFinite(base.timer.elapsedBeforeStart))) {
    base.timer.running = false; base.timer.startedAt = null; base.timer.elapsedBeforeStart = 0;
  }
  base.schema = STORAGE_SCHEMA;
  base.version = APP_VERSION;
  return base;
}

/**
 * Subject-specific study guidance is a starting method, not a fixed curriculum.
 * Unrecognised subjects deliberately receive a general method instead of being
 * forced into a science/humanities template.
 */
export function subjectStudyMethod(subjectName = '') {
  const name = String(subjectName).toLocaleLowerCase();
  if (/mathematics|maths|math\b/.test(name)) return {
    title: 'Mathematics · understand, reproduce, solve',
    steps: ['Check the prerequisite definitions and algebra.', 'Study one worked example and explain why each step is valid.', 'Cover the solution, reproduce it, then solve varied questions independently.'],
    check: 'Can you choose and justify a method on an unfamiliar question?',
  };
  if (/physics/.test(name)) return {
    title: 'Physics · model, derive, apply',
    steps: ['Draw the situation and label quantities, directions and units.', 'State the governing principle and assumptions before substituting values.', 'Solve, check dimensions and limiting cases, then explain the physical result.'],
    check: 'Can you explain why the model applies, not only reproduce the formula?',
  };
  if (/chemistry/.test(name)) return {
    title: 'Chemistry · use the right mode for the branch',
    steps: ['Physical: connect concepts and equations, then practise calculations.', 'Inorganic: compare trends and structures, then retrieve facts precisely.', 'Organic: trace electron movement, reagents and conditions; explain the mechanism.'],
    check: 'Can you explain the reason behind a trend, calculation or reaction pathway?',
  };
  if (/biology/.test(name)) return {
    title: 'Biology · retrieve, explain, visualise',
    steps: ['Understand a process before memorising terminology.', 'Recreate diagrams, labels and sequences from memory.', 'Compare similar structures and explain why distractor answers are wrong.'],
    check: 'Can you reconstruct and explain the process without looking at the notes?',
  };
  if (/english|literature|language/.test(name)) return {
    title: 'English · interpret, support, produce',
    steps: ['Identify the claim, evidence, tone and implication in a text.', 'Learn vocabulary in context and practise grammar in complete sentences.', 'Write regularly, support interpretations with textual evidence, then revise errors.'],
    check: 'Can you support your interpretation with evidence and communicate it clearly?',
  };
  return {
    title: 'General · understand, retrieve, apply',
    steps: ['Preview the learning objective and identify what you already know.', 'Study a short section, then explain it without looking at the source.', 'Apply the idea in a task or question and record what remains unclear.'],
    check: 'Can you explain the idea and use it in a new example?',
  };
}

/**
 * A chapter is considered complete for prerequisite purposes only when all
 * recorded lectures are complete. For Known totals, the planned total must also
 * be met. Unknown/Flexible chapters require at least one lecture record; the
 * app never treats an empty chapter as proven complete.
 */
export function chapterPrerequisiteStatus(state, chapterId) {
  const chapter = (state.chapters || []).find(item => item.id === chapterId);
  if (!chapter) return { ready: false, prerequisites: [], blockedBy: [], complete: false };
  const prerequisites = (chapter.prerequisiteIds || []).map(id => (state.chapters || []).find(item => item.id === id)).filter(Boolean);
  const completion = prerequisite => {
    const lectures = (state.lectures || []).filter(item => item.chapterId === prerequisite.id);
    const completed = lectures.filter(item => item.status === 'completed').length;
    const mode = chapterLectureCountMode(prerequisite);
    const complete = mode === 'known'
      ? completed >= Number(prerequisite.totalLectures || 0)
      : lectures.length > 0 && completed === lectures.length;
    return { id: prerequisite.id, name: prerequisite.name, complete, completed, recorded: lectures.length, mode, total: mode === 'known' ? Number(prerequisite.totalLectures || 0) : null };
  };
  const details = prerequisites.map(completion);
  const blockedBy = details.filter(item => !item.complete);
  const ownLectures = (state.lectures || []).filter(item => item.chapterId === chapterId);
  const ownCompleted = ownLectures.filter(item => item.status === 'completed').length;
  const ownComplete = chapterLectureCountMode(chapter) === 'known'
    ? ownCompleted >= Number(chapter.totalLectures || 0)
    : ownLectures.length > 0 && ownCompleted === ownLectures.length;
  return { ready: blockedBy.length === 0, prerequisites: details, blockedBy, complete: ownComplete, completed: ownCompleted, recorded: ownLectures.length };
}

const RECALL_SCORE = { again: 0, difficult: 0, forgotten: 0, hard: 1, partial: 1, good: 2, strong: 2, recalled: 2, easy: 3 };
const MISTAKE_LABEL = { concept: 'conceptual', calculation: 'calculation', formula: 'formula/fact', method: 'method', misread: 'misread', careless: 'careless', time: 'time-pressure', other: 'other' };

/**
 * Build transparent, rule-based evidence for each chapter. Thresholds are
 * intentionally conservative: low accuracy needs >=5 attempts, repeated error
 * categories need >=2 records, and recall weakness needs >=2 recent ratings.
 */
export function chapterLearningEvidence(state, chapterId, date = todayKey()) {
  const lectureIds = new Set((state.lectures || []).filter(item => item.chapterId === chapterId).map(item => item.id));
  const practices = (state.practices || []).filter(item => item.chapterId === chapterId || lectureIds.has(item.lectureId));
  const attempted = practices.reduce((total, item) => total + Math.max(0, Number(item.attempted) || 0), 0);
  const solved = practices.reduce((total, item) => total + Math.max(0, Number(item.solved) || 0), 0);
  const accuracy = attempted ? Math.round(solved / attempted * 100) : null;
  const mistakes = new Map();
  practices.filter(item => item.mistakeCategory).forEach(item => mistakes.set(item.mistakeCategory, (mistakes.get(item.mistakeCategory) || 0) + 1));
  const repeatedMistakes = [...mistakes.entries()].filter(([, count]) => count >= 2).sort((a, b) => b[1] - a[1]);
  const recalls = (state.recalls || []).filter(item => lectureIds.has(item.lectureId)).slice().sort((a, b) => String(b.date || '').localeCompare(String(a.date || ''))).slice(0, 5);
  const scoredRecalls = recalls.map(item => RECALL_SCORE[normalizeReviewQuality(item.quality)] ?? 1);
  const averageRecall = scoredRecalls.length ? scoredRecalls.reduce((total, score) => total + score, 0) / scoredRecalls.length : null;
  const weakRecall = scoredRecalls.length >= 2 && averageRecall <= 1;
  const overdueCount = (state.reviews || []).filter(item => lectureIds.has(item.lectureId) && !item.completedAt && dateKey(item.dueDate) < date).length;
  const dueTodayCount = (state.reviews || []).filter(item => lectureIds.has(item.lectureId) && !item.completedAt && dateKey(item.dueDate) === date).length;
  const lectureMemories = (state.lectures || []).filter(item => lectureIds.has(item.id) && item.memoryState && Number(item.memoryState.repetitions) >= 2);
  const averageDifficulty = lectureMemories.length
    ? lectureMemories.reduce((total, item) => total + Math.max(1, Math.min(10, Number(item.memoryState.difficulty) || 5)), 0) / lectureMemories.length
    : null;
  const evidence = [];
  if (attempted >= 5 && accuracy <= 60) evidence.push(`Recorded question accuracy is ${accuracy}% across ${attempted} attempts.`);
  repeatedMistakes.forEach(([category, count]) => evidence.push(`${MISTAKE_LABEL[category] || category} errors appear in ${count} practice records.`));
  if (weakRecall) evidence.push(`Recent recall ratings average ${averageRecall.toFixed(1)}/3 across ${scoredRecalls.length} sessions (Again = 0, Easy = 3).`);
  return {
    chapterId, attempted, solved, accuracy, practiceRecords: practices.length,
    mistakeCounts: Object.fromEntries(mistakes), repeatedMistakes,
    recallCount: recalls.length, averageRecall, weakRecall,
    overdueCount, dueTodayCount, averageDifficulty, evidence,
    weak: evidence.length > 0,
  };
}

/** Return a small, deterministic set of priorities using recorded evidence only. */
export function learningPriorities(state, date = todayKey()) {
  const due = dueReviews(state, date);
  const overdue = due.filter(item => dateKey(item.dueDate) < date);
  const chapters = (state.chapters || []).map(chapter => ({
    chapter,
    readiness: chapterPrerequisiteStatus(state, chapter.id),
    evidence: chapterLearningEvidence(state, chapter.id, date),
  }));
  const weak = chapters.filter(item => item.evidence.weak).sort((a, b) => b.evidence.evidence.length - a.evidence.evidence.length || (b.evidence.overdueCount - a.evidence.overdueCount));
  // Recommend adding a first lecture only when the chapter truly has no lecture records.
  // Chapters with existing records get a continuation recommendation instead.
  const readyToStart = chapters.filter(item => item.readiness.ready && !item.readiness.complete && item.readiness.recorded === 0 && !item.evidence.weak);
  const continueExisting = chapters.filter(item => item.readiness.ready && !item.readiness.complete && item.readiness.recorded > 0 && !item.evidence.weak);
  return { overdueReviews: overdue.length, dueReviews: due.length, weak, readyToStart, continueExisting, chapterEvidence: chapters };
}

export function totalChapterLectures(chapterId, state) {
  const chapter = state.chapters.find(c => c.id === chapterId);
  return chapterLectureCountMode(chapter) === 'known' ? Math.max(0, Number(chapter?.totalLectures ?? 0)) : 0;
}

/**
 * Return subject/chapter-scoped choices for Study Time link selectors.
 * A selected chapter also implies its parent subject; a selected chapter limits
 * lectures to that chapter, while a subject without a selected chapter limits
 * lectures to that subject only. Invalid/stale parent IDs are safely ignored.
 */
export function studyLinkOptions(state, subjectId = '', chapterId = '') {
  const subjects = state?.subjects || [];
  const chapters = state?.chapters || [];
  const lectures = state?.lectures || [];
  const requestedSubject = subjects.some(item => item.id === subjectId) ? subjectId : '';
  const selectedChapter = chapters.find(item => item.id === chapterId);
  const resolvedSubjectId = requestedSubject || selectedChapter?.subjectId || '';
  const resolvedChapter = selectedChapter && (!resolvedSubjectId || selectedChapter.subjectId === resolvedSubjectId)
    ? selectedChapter
    : null;
  const resolvedChapterId = resolvedChapter?.id || '';
  const chapterChoices = chapters.filter(item => !resolvedSubjectId || item.subjectId === resolvedSubjectId);
  const lectureChoices = lectures.filter(item => {
    const parent = chapters.find(ch => ch.id === item.chapterId);
    return Boolean(parent)
      && (!resolvedSubjectId || parent.subjectId === resolvedSubjectId)
      && (!resolvedChapterId || item.chapterId === resolvedChapterId);
  });
  return {
    subjectId: resolvedSubjectId,
    chapterId: resolvedChapterId,
    chapters: chapterChoices,
    lectures: lectureChoices,
  };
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

/** Milliseconds elapsed in the currently open timer break, without counting it as study time. */
export function currentTimerBreakMs(timer, now = Date.now()) {
  const startedAt = Number(timer?.breakStartedAt);
  if (!Number.isFinite(startedAt) || startedAt <= 0) return 0;
  return Math.max(0, Number(now) - startedAt);
}

/** Close the current break and retain its start/end/duration in the timer record. */
export function closeTimerBreak(timer, now = Date.now()) {
  const source = timer || {};
  const breaks = Array.isArray(source.breaks) ? [...source.breaks] : [];
  const currentBreakMs = currentTimerBreakMs(source, now);
  const startedAt = Number(source.breakStartedAt);
  if (currentBreakMs > 0 && Number.isFinite(startedAt) && startedAt > 0) {
    breaks.push({ startedAt, endedAt: Number(now), durationMs: currentBreakMs });
  }
  const previousTotal = Math.max(0, Number(source.breakDurationMs) || 0);
  return {
    ...source,
    breaks,
    breakDurationMs: previousTotal + currentBreakMs,
    breakStartedAt: null,
  };
}

export function dayStudyMs(state, date = todayKey()) {
  return sum((state.sessions || []).filter(s => dateKey(s.date) === date), 'durationMs');
}

const analyticsDuration = session => {
  const value = Number(session?.durationMs);
  return Number.isFinite(value) && value > 0 ? value : 0;
};
const analyticsValidDateKey = value => {
  const key = dateKey(value);
  const parsed = parseDate(key);
  return parsed && todayKey(parsed) === key ? key : '';
};
const analyticsDateInRange = (value, start, end) => {
  const key = analyticsValidDateKey(value);
  return Boolean(key && key >= start && key <= end);
};

/**
 * Transparent study-time analytics for a fixed date window and its immediately
 * preceding comparison window. Only positive, finite saved session durations
 * are counted. Unassigned sessions remain visible rather than being discarded.
 */
export function studyAnalytics(state, date = todayKey(), days = 7) {
  const safeDays = clamp(Math.round(Number(days) || 7), 1, 90);
  const endDate = analyticsValidDateKey(date) || todayKey();
  const end = parseDate(endDate) || parseDate(todayKey());
  const startDate = todayKey(addDays(end, -(safeDays - 1)));
  const previousEnd = todayKey(addDays(parseDate(startDate), -1));
  const previousStart = todayKey(addDays(parseDate(previousEnd), -(safeDays - 1)));
  const allSessions = Array.isArray(state?.sessions) ? state.sessions : [];
  const validSessions = allSessions.filter(session => analyticsDuration(session) > 0 && analyticsValidDateKey(session.date));
  const inRange = (start, finish) => validSessions.filter(session => analyticsDateInRange(session.date, start, finish));
  const currentSessions = inRange(startDate, endDate);
  const previousSessions = inRange(previousStart, previousEnd);
  const totalMs = rows => rows.reduce((total, session) => total + analyticsDuration(session), 0);
  const activeDays = rows => new Set(rows.map(session => dateKey(session.date))).size;
  const currentMs = totalMs(currentSessions);
  const previousMs = totalMs(previousSessions);
  const currentActiveDays = activeDays(currentSessions);
  const previousActiveDays = activeDays(previousSessions);
  const groupSessions = (rows, keyFn) => {
    const map = new Map();
    rows.forEach(session => {
      const key = keyFn(session);
      const entry = map.get(key) || { key, durationMs: 0, sessions: 0 };
      entry.durationMs += analyticsDuration(session);
      entry.sessions += 1;
      map.set(key, entry);
    });
    return [...map.values()].sort((a, b) => b.durationMs - a.durationMs || String(a.key).localeCompare(String(b.key)));
  };
  const subjectsById = new Map((state?.subjects || []).map(subject => [subject.id, subject.name]));
  const subjectDistribution = groupSessions(currentSessions, session => session.subjectId || '__unassigned').map(item => ({
    ...item,
    label: item.key === '__unassigned' ? 'Unassigned' : subjectsById.get(item.key) || 'Deleted subject',
  }));
  const activityLabels = { lecture: 'Watching lectures', recall: 'Active recall', homework: 'Homework questions', extra: 'Extra/reference questions', revision: 'Revision', general: 'General study' };
  const activityDistribution = groupSessions(currentSessions, session => session.activity || 'general').map(item => ({ ...item, label: activityLabels[item.key] || 'General study' }));
  const daily = Array.from({ length: safeDays }, (_, index) => {
    const day = todayKey(addDays(parseDate(startDate), index));
    const rows = currentSessions.filter(session => dateKey(session.date) === day);
    return { date: day, durationMs: totalMs(rows), sessionCount: rows.length };
  });
  const timedTasks = (state?.tasks || []).filter(task => analyticsDateInRange(task.date, startDate, endDate) && taskDurationMinutes(task) > 0 && !isTaskClosed(task));
  const sessionsByTask = new Map();
  currentSessions.filter(session => session.taskId).forEach(session => {
    const rows = sessionsByTask.get(session.taskId) || [];
    rows.push(session);
    sessionsByTask.set(session.taskId, rows);
  });
  const linkedTimedTasks = timedTasks.filter(task => sessionsByTask.has(task.id));
  const plannedLinkedMs = linkedTimedTasks.reduce((total, task) => total + taskDurationMinutes(task) * 60000, 0);
  const actualLinkedMs = linkedTimedTasks.reduce((total, task) => total + sessionsByTask.get(task.id).reduce((subtotal, session) => subtotal + analyticsDuration(session), 0), 0);
  const unmatchedTimedTasks = timedTasks.filter(task => !sessionsByTask.has(task.id)).length;
  const invalidOrEmptySessions = allSessions.filter(session => !analyticsDuration(session) || !analyticsValidDateKey(session.date)).length;
  return {
    days: safeDays, startDate, endDate, previousStartDate: previousStart, previousEndDate: previousEnd,
    current: { durationMs: currentMs, sessionCount: currentSessions.length, activeDays: currentActiveDays, averagePerActiveDayMs: currentActiveDays ? currentMs / currentActiveDays : 0 },
    previous: { durationMs: previousMs, sessionCount: previousSessions.length, activeDays: previousActiveDays, averagePerActiveDayMs: previousActiveDays ? previousMs / previousActiveDays : 0 },
    changeMs: currentMs - previousMs,
    changePercent: previousMs > 0 ? Math.round((currentMs - previousMs) / previousMs * 100) : null,
    comparisonAvailable: previousMs > 0,
    daily, subjectDistribution, activityDistribution,
    plannedVsActual: {
      timedTaskCount: timedTasks.length, matchedTaskCount: linkedTimedTasks.length,
      unmatchedTimedTaskCount: unmatchedTimedTasks, plannedMs: plannedLinkedMs, actualMs: actualLinkedMs,
      varianceMs: actualLinkedMs - plannedLinkedMs,
      actualToPlannedPercent: plannedLinkedMs > 0 ? Math.round(actualLinkedMs / plannedLinkedMs * 100) : null,
    },
    invalidOrEmptySessions,
  };
}

/** Weekly task execution rates over a rolling window, without counting archived/skipped work. */
export function taskExecutionAnalytics(state, date = todayKey(), days = 28) {
  const safeDays = clamp(Math.round(Number(days) || 28), 7, 84);
  const endDate = analyticsValidDateKey(date) || todayKey();
  const end = parseDate(endDate) || parseDate(todayKey());
  const startDate = todayKey(addDays(end, -(safeDays - 1)));
  const tasks = (state?.tasks || []).filter(task => analyticsDateInRange(task.date, startDate, endDate) && !isTaskClosed(task));
  const weeks = [];
  for (let offset = 0; offset < safeDays; offset += 7) {
    const from = todayKey(addDays(parseDate(startDate), offset));
    const to = todayKey(addDays(parseDate(startDate), Math.min(safeDays - 1, offset + 6)));
    const rows = tasks.filter(task => dateKey(task.date) >= from && dateKey(task.date) <= to);
    const completed = rows.filter(task => task.done === true).length;
    weeks.push({ startDate: from, endDate: to, scheduled: rows.length, completed, completionPercent: rows.length ? Math.round(completed / rows.length * 100) : null });
  }
  const completed = tasks.filter(task => task.done === true).length;
  return {
    startDate, endDate, days: safeDays, scheduled: tasks.length, completed,
    completionPercent: tasks.length ? Math.round(completed / tasks.length * 100) : null,
    overdueOpen: overdueTasks(state || {}, endDate).length,
    weekly: weeks,
  };
}

/** Summarise recorded practice-test results; scores are comparable only as percentages. */
export function assessmentAnalytics(state, date = todayKey(), days = 90) {
  const safeDays = clamp(Math.round(Number(days) || 90), 1, 365);
  const endDate = analyticsValidDateKey(date) || todayKey();
  const startDate = todayKey(addDays(parseDate(endDate) || parseDate(todayKey()), -(safeDays - 1)));
  const names = new Map((state?.subjects || []).map(subject => [subject.id, subject.name]));
  const valid = (state?.testResults || []).map(result => {
    const max = Number(result.maxMarks), score = Number(result.score);
    const stored = Number(result.percentage);
    const hasStored = result.percentage !== '' && result.percentage !== null && result.percentage !== undefined;
    const percentage = hasStored && Number.isFinite(stored) && stored >= 0 && stored <= 100
      ? stored
      : Number.isFinite(score) && Number.isFinite(max) && max > 0 && score >= 0 && score <= max ? score / max * 100 : null;
    return { ...result, computedPercentage: percentage };
  }).filter(result => result.computedPercentage !== null && analyticsDateInRange(result.date, startDate, endDate));
  const grouped = new Map();
  valid.forEach(result => {
    const key = result.subjectId || '__unassigned';
    const rows = grouped.get(key) || [];
    rows.push(result);
    grouped.set(key, rows);
  });
  const bySubject = [...grouped.entries()].map(([key, rows]) => {
    rows.sort((a, b) => String(a.date).localeCompare(String(b.date)) || String(a.createdAt || '').localeCompare(String(b.createdAt || '')));
    const average = rows.reduce((total, row) => total + row.computedPercentage, 0) / rows.length;
    const first = rows[0].computedPercentage, latest = rows[rows.length - 1].computedPercentage;
    return { subjectId: key === '__unassigned' ? '' : key, label: key === '__unassigned' ? 'Unassigned' : names.get(key) || 'Deleted subject', count: rows.length, averagePercent: Math.round(average * 10) / 10, firstPercent: first, latestPercent: latest, changePercent: rows.length >= 2 ? Math.round((latest - first) * 10) / 10 : null, latestDate: rows[rows.length - 1].date, results: rows };
  }).sort((a, b) => b.latestDate.localeCompare(a.latestDate));
  return { startDate, endDate, days: safeDays, testCount: valid.length, bySubject };
}

/** Learning outcomes kept separate: question results, recall ratings and known-total coverage. */
export function learningOutcomeAnalytics(state, date = todayKey(), days = 28) {
  const safeDays = clamp(Math.round(Number(days) || 28), 1, 365);
  const endDate = analyticsValidDateKey(date) || todayKey();
  const startDate = todayKey(addDays(parseDate(endDate) || parseDate(todayKey()), -(safeDays - 1)));
  const inRange = item => analyticsDateInRange(item.date, startDate, endDate);
  const practices = (state?.practices || []).filter(inRange);
  const attempted = practices.reduce((total, item) => total + Math.max(0, Number(item.attempted) || 0), 0);
  const solved = practices.reduce((total, item) => total + Math.max(0, Number(item.solved) || 0), 0);
  const qualityMap = { again: 'Again', difficult: 'Again', forgotten: 'Again', hard: 'Hard', partial: 'Hard', good: 'Good', strong: 'Good', recalled: 'Good', easy: 'Easy' };
  const recallCounts = { Again: 0, Hard: 0, Good: 0, Easy: 0 };
  (state?.recalls || []).filter(inRange).forEach(item => { const label = qualityMap[item.quality] || 'Hard'; recallCounts[label] += 1; });
  const mistakeCounts = {};
  practices.filter(item => item.mistakeCategory).forEach(item => { mistakeCounts[item.mistakeCategory] = (mistakeCounts[item.mistakeCategory] || 0) + 1; });
  const knownChapters = (state?.chapters || []).filter(chapter => chapterLectureCountMode(chapter) === 'known');
  const knownChapterIds = new Set(knownChapters.map(chapter => chapter.id));
  const plannedLectures = knownChapters.reduce((total, chapter) => total + Math.max(0, Number(chapter.totalLectures) || 0), 0);
  const completedLectures = (state?.lectures || []).filter(lecture => knownChapterIds.has(lecture.chapterId) && lecture.status === 'completed').length;
  return {
    startDate, endDate, days: safeDays,
    practice: { records: practices.length, attempted, solved, notSolved: Math.max(0, attempted - solved), accuracyPercent: attempted ? Math.round(solved / attempted * 100) : null, mistakeCounts },
    recall: { sessions: Object.values(recallCounts).reduce((total, count) => total + count, 0), counts: recallCounts },
    coverage: { plannedLectures, completedLectures, percent: plannedLectures > 0 ? Math.min(100, Math.round(completedLectures / plannedLectures * 100)) : null, excludedCompleted: (state?.lectures || []).filter(lecture => lecture.status === 'completed' && !knownChapterIds.has(lecture.chapterId)).length },
  };
}

/** Progress for user-defined goals without averaging unlike units into one score. */
export function goalProgressAnalytics(state) {
  return (state?.goals || []).map(goal => {
    const target = Number(goal.targetValue), current = Number(goal.currentValue);
    const hasTargetValue = goal.targetValue != null && String(goal.targetValue).trim() !== '';
    const hasCurrentValue = goal.currentValue != null && String(goal.currentValue).trim() !== '';
    const hasNumericTarget = hasTargetValue && hasCurrentValue && Number.isFinite(target) && target > 0 && Number.isFinite(current);
    const milestones = Array.isArray(goal.milestones) ? goal.milestones : [];
    const completedMilestones = milestones.filter(item => item.done === true).length;
    const percent = hasNumericTarget ? Math.min(100, Math.max(0, Math.round(current / target * 100))) : milestones.length ? Math.round(completedMilestones / milestones.length * 100) : null;
    return { id: goal.id, title: goal.title || 'Untitled goal', unit: goal.unit || '', current: hasNumericTarget ? current : null, target: hasNumericTarget ? target : null, milestones: milestones.length, completedMilestones, percent, targetDate: goal.targetDate || '' };
  });
}

/** Small, explainable next-step suggestions from overdue records and learning evidence. */
export function productivityRecommendations(state, date = todayKey()) {
  const recommendations = [];
  const overdueTaskRows = overdueTasks(state || {}, date);
  const overdueReviewRows = overdueReviews(state || {}, date);
  if (overdueTaskRows.length) recommendations.push({ id: 'overdue-tasks', priority: 'high', title: `${overdueTaskRows.length} overdue task${overdueTaskRows.length === 1 ? '' : 's'} need a decision`, detail: 'Choose which work still matters, then reschedule, split or intentionally skip it. Nothing is moved automatically.', page: 'recovery', cta: 'Review missed tasks' });
  if (overdueReviewRows.length) recommendations.push({ id: 'overdue-reviews', priority: 'high', page: 'reviews', title: `${overdueReviewRows.length} overdue review${overdueReviewRows.length === 1 ? '' : 's'}`, detail: 'Retrieval is due. Review the material and record the recall quality before adding more new material.', cta: 'Open overdue reviews' });
  else {
    const dueToday = dueReviews(state || {}, date).filter(review => dateKey(review.dueDate) === date);
    if (dueToday.length) recommendations.push({ id: 'reviews-today', priority: 'medium', page: 'reviews', title: `${dueToday.length} review${dueToday.length === 1 ? '' : 's'} due today`, detail: 'Complete retrieval and record recall quality before adding more new material.', cta: 'Open today’s reviews' });
  }
  const windowEnd = todayKey(addDays(parseDate(date) || parseDate(todayKey()), 6));
  const upcomingTimed = (state?.tasks || []).filter(task => !task.done && !isTaskClosed(task) && task.startTime && task.endTime && analyticsDateInRange(task.date, date, windowEnd)).sort((a, b) => dateKey(a.date).localeCompare(dateKey(b.date)) || String(a.startTime).localeCompare(String(b.startTime)));
  let overlapCount = 0;
  for (let index = 0; index < upcomingTimed.length; index++) {
    for (let next = index + 1; next < upcomingTimed.length; next++) {
      const first = upcomingTimed[index], second = upcomingTimed[next];
      if (first.date !== second.date) break;
      if (first.startTime < second.endTime && first.endTime > second.startTime) overlapCount++;
    }
  }
  if (overlapCount) recommendations.push({ id: 'planner-overlaps', priority: 'high', page: 'planner', title: `${overlapCount} overlapping time-block pair${overlapCount === 1 ? '' : 's'} this week`, detail: 'Two active tasks reserve overlapping time. Adjust one block before relying on this schedule.', cta: 'Fix Planner blocks' });
  const deadlineStart = todayKey(addDays(parseDate(date) || parseDate(todayKey()), 1));
  const deadlineEnd = todayKey(addDays(parseDate(date) || parseDate(todayKey()), 3));
  const upcomingDeadlines = (state?.tasks || []).filter(task => !task.done && !isTaskClosed(task) && !task.reviewId && analyticsDateInRange(task.date, deadlineStart, deadlineEnd))
    .sort((a, b) => ({ high: 0, medium: 1, low: 2 }[a.priority] ?? 3) - ({ high: 0, medium: 1, low: 2 }[b.priority] ?? 3) || dateKey(a.date).localeCompare(dateKey(b.date)));
  if (upcomingDeadlines.length) {
    const nearest = upcomingDeadlines.reduce((earliest, task) => !earliest || dateKey(task.date) < dateKey(earliest.date) ? task : earliest, null);
    recommendations.push({ id: 'upcoming-deadlines', priority: 'medium', page: 'planner', title: `${upcomingDeadlines.length} task deadline${upcomingDeadlines.length === 1 ? '' : 's'} in the next three days`, detail: `The nearest is “${nearest.title || 'Untitled task'}” on ${formatDate(nearest.date)}. Check the workload and adjust the plan if needed; dates are not changed automatically.`, cta: 'Review upcoming tasks' });
  }
  const learning = learningPriorities(state || {}, date);
  learning.weak.slice(0, 2).forEach(({ chapter, evidence }) => {
    const subject = (state?.subjects || []).find(item => item.id === chapter.subjectId);
    recommendations.push({ id: `weak-${chapter.id}`, priority: 'medium', action: `new-practice-chapter:${chapter.id}`, title: `Practise ${chapter.name}`, detail: `${subject?.name ? `${subject.name} · ` : ''}${evidence.evidence.join(' ')} Use a focused question set or retrieve the key ideas.`, cta: 'Practise topic' });
  });
  const retryCandidates = (state?.practices || []).filter(item => analyticsValidDateKey(item.retryDate) && dateKey(item.retryDate) <= date && !(state?.practices || []).some(child => child.retryOf === item.id));
  const retry = retryCandidates.sort((a, b) => dateKey(a.retryDate).localeCompare(dateKey(b.retryDate)))[0];
  if (retry && !recommendations.some(item => item.id.startsWith('weak-'))) recommendations.push({ id: `practice-retry-${retry.id}`, priority: 'medium', action: `retry-practice:${retry.id}`, title: `Retry ${retry.setName || 'a question set'}`, detail: 'A correction retry date has arrived. Reattempt the questions and record a new practice result.', cta: 'Record a retry' });
  const today = parseDate(date) || parseDate(todayKey());
  const upcomingExams = (state?.exams || []).filter(exam => {
    const examDate = parseDate(exam.date);
    return examDate && examDate >= today && daysBetween(date, dateKey(exam.date)) <= 14;
  }).sort((a, b) => String(a.date).localeCompare(String(b.date)));
  const examWithoutTest = upcomingExams.find(exam => !(state?.testResults || []).some(result => result.examId === exam.id));
  if (examWithoutTest) recommendations.push({ id: `exam-practice-${examWithoutTest.id}`, priority: 'medium', title: `Prepare evidence for ${examWithoutTest.name}`, detail: `This exam is on ${formatDate(examWithoutTest.date)}. If you have attempted a practice test, record the result to make subject-level trends visible.`, page: 'learning', cta: 'Open exam planning' });
  const dueGoal = goalProgressAnalytics(state || {}).find(goal => goal.targetDate && goal.percent !== null && goal.percent < 100 && analyticsValidDateKey(goal.targetDate) && dateKey(goal.targetDate) <= windowEnd);
  if (dueGoal) recommendations.push({ id: `goal-deadline-${dueGoal.id}`, priority: 'medium', title: `Review the target date for ${dueGoal.title}`, detail: `The recorded target date is ${formatDate(dueGoal.targetDate)} and the saved progress is ${dueGoal.percent}%. Decide whether to adjust the plan or the date; XENLYF will not change it automatically.`, page: 'command', cta: 'Review goal' });
  if (!recommendations.length) {
    const recent = studyAnalytics(state || {}, date, 7);
    recommendations.push(recent.current.sessionCount
      ? { id: 'review-evidence', priority: 'low', title: 'Review your recent evidence', detail: 'No urgent backlog or weak-topic flag is available. Compare your recorded time, practice attempts and recall sessions before choosing what to change.', page: 'study', cta: 'Open analytics' }
      : { id: 'start-recording', priority: 'low', title: 'Start with one real study record', detail: 'Save a focused session and link it to a subject or activity. Recommendations become useful as actual records accumulate.', page: 'study', cta: 'Start a study session' });
  }
  return recommendations.slice(0, 5);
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
