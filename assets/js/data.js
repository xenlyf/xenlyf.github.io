export const APP_VERSION = '2.0.2';
export const STORAGE_SCHEMA = 1;

export const NAV = [
  { id: 'today', label: 'Today', icon: 'sun' },
  { id: 'learning', label: 'Learning', icon: 'book' },
  { id: 'study', label: 'Study time', icon: 'timer' },
  { id: 'reviews', label: 'Reviews', icon: 'repeat' },
  { id: 'planner', label: 'Planner', icon: 'calendar' },
  { id: 'ritual', label: 'Ritual & vision', icon: 'compass' },
  { id: 'command', label: 'Command centre', icon: 'target' },
  { id: 'problems', label: 'Problem solving', icon: 'scan-search' },
];

export const PRINCIPLES = [
  {
    title: 'Repair, don’t blame.',
    body: 'When something breaks, identify the malfunction and make the next repair. Blame does not improve the system.',
    application: 'Name one controllable change that would make the next attempt easier.',
    source: 'Your Attack Mode notes · Practical philosophy',
  },
  {
    title: 'Fix, don’t fixate.',
    body: 'Investigate what happened, act where action is possible, and stop spending attention on what cannot be changed.',
    application: 'Separate the repairable part from the part you need to accept.',
    source: 'Your Attack Mode notes · Practical philosophy',
  },
  {
    title: 'Design for repeatability.',
    body: 'Consistency is following a system that can be repeated. The useful dose is the one you can sustain and improve.',
    application: 'Reduce today’s plan until it is realistic enough to complete without relying on intensity.',
    source: 'Your Attack Mode notes · Battle training',
  },
  {
    title: 'Keep the destination; update the route.',
    body: 'Be clear about the direction you want to move in, but let real experience change the route.',
    application: 'What has this week’s evidence taught you to change about the plan?',
    source: 'Your Attack Mode notes · Taoism section',
  },
  {
    title: 'Own the action; release the result.',
    body: 'Put attention into the work and process you can influence. Outcomes matter as information, but they are not fully under your control.',
    application: 'Name the action you can complete today, then define what evidence would improve the next attempt.',
    source: 'Your Attack Mode notes · Gita section',
  },
  {
    title: 'Treat mistakes as data.',
    body: 'A missed action is evidence about the system, the environment, or the assumptions behind the plan. Investigate it.',
    application: 'Record the trigger, the pattern, and one preventive measure.',
    source: 'Your NEW ME notes',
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
    source: 'Your “When you mess up” script',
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

export function reviewInterval(quality) {
  // A simple, explainable schedule; this is not an adaptive/AI model.
  return ({ difficult: 1, partial: 3, strong: 7 })[quality] || 3;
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
    settings: { theme: 'system', reminders: false, compact: false, showWeekends: true },
    subjects: [], chapters: [], lectures: [], recalls: [], practices: [], reviews: [],
    exams: [], testResults: [], sessions: [], tasks: [], weeklyGoals: [], goals: [], reflections: [],
    vision: [], habits: [], habitLogs: [], observations: [], problems: [],
    principleLogs: [], timer: { running: false, startedAt: null, elapsedBeforeStart: 0, subjectId: '', chapterId: '', lectureId: '', activity: 'general' },
    ui: { activePage: 'today', onboardingDismissed: false },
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
  for (const key of ['profile', 'settings', 'timer', 'ui']) {
    if (input[key] !== undefined && (!input[key] || typeof input[key] !== 'object' || Array.isArray(input[key]))) {
      throw new Error(`Invalid “${key}” object in backup.`);
    }
    base[key] = { ...base[key], ...(input[key] || {}) };
  }
  if (!['system','light','dark','dracula','catppuccin','amoled'].includes(base.settings.theme)) base.settings.theme = 'system';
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
  return Math.max(0, Number(chapter?.totalLectures ?? 0));
}

export function subjectStats(subjectId, state) {
  const chapters = state.chapters.filter(c => c.subjectId === subjectId);
  const lectures = state.lectures.filter(l => chapters.some(c => c.id === l.chapterId));
  const total = chapters.reduce((n, c) => n + Number(c.totalLectures || 0), 0);
  const completed = lectures.filter(l => l.status === 'completed').length;
  const recallCount = state.recalls.filter(r => lectures.some(l => l.id === r.lectureId)).length;
  const practiceCount = state.practices.filter(p => p.subjectId === subjectId).reduce((n, p) => n + Number(p.attempted || 0), 0);
  const solvedCount = state.practices.filter(p => p.subjectId === subjectId).reduce((n, p) => n + Number(p.solved || 0), 0);
  return { chapterCount: chapters.length, total, completed, recallCount, practiceCount, solvedCount, coverage: pct(completed, total) };
}

export function lectureLabel(lecture, state) {
  const chapter = state.chapters.find(c => c.id === lecture.chapterId);
  const subject = state.subjects.find(s => s.id === chapter?.subjectId);
  return [subject?.name, chapter?.name, lecture.title].filter(Boolean).join(' · ');
}

export function dueReviews(state, date = todayKey()) {
  return state.reviews.filter(r => !r.completedAt && dateKey(r.dueDate) <= date)
    .sort((a, b) => dateKey(a.dueDate).localeCompare(dateKey(b.dueDate)));
}

export function upcomingReviews(state, date = todayKey()) {
  return state.reviews.filter(r => !r.completedAt && dateKey(r.dueDate) > date)
    .sort((a, b) => dateKey(a.dueDate).localeCompare(dateKey(b.dueDate)));
}

export function currentTimerMs(state) {
  const timer = state.timer || {};
  if (!timer.running || !timer.startedAt) return Number(timer.elapsedBeforeStart || 0);
  return Number(timer.elapsedBeforeStart || 0) + Math.max(0, Date.now() - Number(timer.startedAt));
}

export function dayStudyMs(state, date = todayKey()) {
  return sum(state.sessions.filter(s => dateKey(s.date) === date), 'durationMs');
}
