import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  defaultState,
  normaliseState,
  todayKey,
  studyAnalytics,
  searchWorkspaceRecords,
} from '../assets/js/data.js';
import { renderShell, renderPage } from '../assets/js/views.js';

const source = fs.readFileSync(new URL('../assets/js/app.js', import.meta.url), 'utf8');
const index = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const serviceWorker = fs.readFileSync(new URL('../sw.js', import.meta.url), 'utf8');
const packageJson = JSON.parse(fs.readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
const manifest = JSON.parse(fs.readFileSync(new URL('../manifest.webmanifest', import.meta.url), 'utf8'));

function attr(attributes, name) {
  const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return attributes.match(new RegExp(`(?:^|\\s)${escaped}="([^"]*)"`, 'i'))?.[1] ?? '';
}

function renderedMarkupIssues(markup) {
  const issues = [];
  const ids = new Set();
  for (const match of markup.matchAll(/\bid="([^"]+)"/g)) {
    if (ids.has(match[1])) issues.push(`duplicate id: ${match[1]}`);
    ids.add(match[1]);
  }

  for (const match of markup.matchAll(/<(button|a)\b([^>]*)>([\s\S]*?)<\/\1>/gi)) {
    const [, tag, attributes, content] = match;
    const text = content.replace(/<[^>]*>/g, ' ').replace(/&(?:nbsp|#160);/gi, ' ').trim();
    if (!attr(attributes, 'aria-label') && !attr(attributes, 'aria-labelledby') && !attr(attributes, 'title') && !text) {
      issues.push(`unnamed ${tag}: ${attributes.slice(0, 100)}`);
    }
    if (tag.toLowerCase() === 'a' && attr(attributes, 'target') === '_blank') {
      const rel = attr(attributes, 'rel').toLowerCase().split(/\s+/);
      if (!rel.includes('noopener') && !rel.includes('noreferrer')) issues.push(`unsafe target=_blank: ${attr(attributes, 'href')}`);
    }
  }

  for (const match of markup.matchAll(/<(input|select|textarea)\b([^>]*)>/gi)) {
    const [, tag, attributes] = match;
    if (/\bhidden\b/i.test(attributes) || attr(attributes, 'type') === 'hidden') continue;
    if (attr(attributes, 'aria-label') || attr(attributes, 'aria-labelledby')) continue;
    const id = attr(attributes, 'id');
    if (id && new RegExp(`<label\\b[^>]*\\bfor="${id.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}"`, 'i').test(markup)) continue;
    if (new RegExp(`<label\\b[^>]*>[\\s\\S]{0,600}<${tag}\\b[^>]*${id ? `\\bid="${id}"` : ''}`, 'i').test(markup)) continue;
    issues.push(`unlabeled ${tag}: ${attributes.slice(0, 100)}`);
  }
  return issues;
}

// Render realistic populated states, because empty-state-only checks miss controls
// that appear only after users have records.
const input = defaultState();
input.profile.name = 'QA Student';
input.profile.messUpScript = 'A personal reset script.';
input.subjects = [{ id: 'sub1', name: 'Mathematics', description: 'Algebra' }];
input.chapters = [{ id: 'ch1', subjectId: 'sub1', name: 'Algebra', lectureCountMode: 'known', totalLectures: 2, prerequisiteIds: [] }];
input.lectures = [{ id: 'lec1', chapterId: 'ch1', title: 'Linear equations', status: 'completed', completedAt: todayKey(), createdAt: new Date().toISOString() }];
input.learningResources = [{ id: 'res1', subjectId: 'sub1', chapterId: 'ch1', lectureId: 'lec1', title: 'Reference text', url: 'https://example.com/reference', type: 'article', notes: 'safe' }];
input.reviews = [{ id: 'rev1', lectureId: 'lec1', dueDate: todayKey(), reason: 'Recall', phase: 'adaptive' }];
input.tasks = [{ id: 'task1', title: 'Solve equations', date: todayKey(), priority: 'high', done: false, category: 'Study', startTime: '09:00', endTime: '10:00' }];
input.sessions = [{ id: 'ses1', date: todayKey(), durationMs: 3_600_000, subjectId: 'sub1', chapterId: 'ch1', lectureId: 'lec1', activity: 'homework', taskId: 'task1', taskTitle: 'Solve equations', notes: 'QA' }];
input.recalls = [{ id: 'rec1', lectureId: 'lec1', date: todayKey(), quality: 'good', remembered: 'Method', forgotten: 'None' }];
input.practices = [{ id: 'prac1', chapterId: 'ch1', lectureId: 'lec1', subjectId: 'sub1', date: todayKey(), attempted: 10, solved: 8, setName: 'Linear practice', mistakeCategory: 'careless' }];
input.goals = [{ id: 'goal1', title: 'Finish algebra', currentValue: 1, targetValue: 2, milestones: [{ text: 'First', done: true }] }];
input.exams = [{ id: 'exam1', name: 'Math test', date: todayKey(), subjectId: 'sub1', subjectIds: ['sub1'] }];
input.testResults = [{ id: 'test1', examId: 'exam1', subjectId: 'sub1', name: 'Mock', date: todayKey(), percentage: 80 }];
input.habits = [{ id: 'habit1', name: 'Morning run', cadence: 'Daily' }];
input.habitLogs = [{ id: 'hlog1', habitId: 'habit1', date: todayKey(), done: true }];
input.vision = [{ id: 'vision1', title: 'Finish project', type: 'Goal', description: 'Ship it.' }];
input.observations = [{ id: 'obs1', what: 'Noticed delay', date: todayKey(), context: 'Study' }];
input.problems = [{ id: 'prob1', title: 'Avoidance', trigger: 'Unclear step', nextStep: 'Define task' }];
const state = normaliseState(input);
const routes = ['today', 'learning', 'study', 'reviews', 'planner', 'recovery', 'ritual', 'command', 'problems', 'settings', 'guide'];
const rendered = [renderShell(state, 'today'), ...routes.map(route => renderPage(state, route))];
for (const markup of rendered) {
  const issues = renderedMarkupIssues(markup);
  assert.deepEqual(issues, [], `Generated markup accessibility/security smoke check failed:\n${issues.join('\n')}`);
}

// User-controlled strings must remain text, never executable markup.
const hostile = defaultState();
hostile.subjects = [{ id: 'sub1', name: '<img src=x onerror=alert(1)>' }];
const hostileLearning = renderPage(normaliseState(hostile), 'learning');
assert.ok(hostileLearning.includes('&lt;img src=x onerror=alert(1)&gt;'));
assert.ok(!hostileLearning.includes('<img src=x onerror=alert(1)>'));

// Backup validation remains explicit and no longer has an arbitrary file-size ceiling. Unsafe schemes are rejected.
const unsafeResource = defaultState();
unsafeResource.subjects = [{ id: 'sub1', name: 'Mathematics' }];
unsafeResource.learningResources = [{ id: 'res1', subjectId: 'sub1', title: 'Bad URL', url: 'javascript:alert(1)' }];
assert.throws(() => normaliseState(unsafeResource), /HTTP or HTTPS URL/);
assert.doesNotMatch(source, /MAX_BACKUP_BYTES|20\s*\*\s*1024\s*\*\s*1024/);
assert.match(source, /new Worker\(new URL\('.\/backup-worker\.js', import\.meta\.url\)/);
assert.match(source, /commitBackupAfterSave\(restored/);
assert.match(source, /jsonStringChunks\(state\)/);

// The download object URL must survive the synchronous click handler.
assert.match(source, /window\.setTimeout\(\(\)\s*=>\s*URL\.revokeObjectURL\(url\),\s*60_000\)/);
assert.doesNotMatch(source, /link\.click\(\);\s*link\.remove\(\);\s*URL\.revokeObjectURL\(url\)/);

// Baseline browser security policy, release metadata and worker cache must agree.
assert.match(index, /Content-Security-Policy/);
assert.match(index, /name="referrer" content="strict-origin-when-cross-origin"/);
assert.equal(manifest.name.includes(packageJson.version), false);
assert.equal(manifest.name, 'XENLYF — Personal Learning & Productivity Workspace');
assert.match(serviceWorker, new RegExp(`xenlyf-shell-v${packageJson.version.replaceAll('.', '\\.')}`));

// Analytics and search should remain predictable with larger local-first data.
const large = defaultState();
const baseDate = todayKey();
large.subjects = [{ id: 'sub1', name: 'Mathematics' }];
large.sessions = Array.from({ length: 5_000 }, (_, index) => ({
  id: `s${index}`, date: baseDate, durationMs: 60_000 + (index % 60_000), subjectId: 'sub1', activity: 'homework', taskId: '',
  notes: `Batch generated session ${index}`,
}));
large.tasks = Array.from({ length: 5_000 }, (_, index) => ({
  id: `t${index}`, title: `Batch task ${index}`, date: baseDate, category: 'Study', done: index % 2 === 0,
}));
const analyticsStart = performance.now();
const analytics = studyAnalytics(large, baseDate, 28);
const analyticsMs = performance.now() - analyticsStart;
assert.equal(analytics.current.sessionCount, 5_000);
const searchStart = performance.now();
const search = searchWorkspaceRecords(large, 'batch', 50);
const searchMs = performance.now() - searchStart;
assert.equal(search.length, 50);
assert.ok(searchMs < 500, `Search on 5,000 matching tasks should complete under 500ms; got ${searchMs.toFixed(1)}ms.`);
assert.ok(analyticsMs < 1_000, `28-day analytics on 5,000 sessions should complete under 1,000ms; got ${analyticsMs.toFixed(1)}ms.`);
const queryChecks = defaultState();
queryChecks.goals = [{ id: 'goal2', title: 'Reach target' }];
queryChecks.problems = [{ id: 'prob2', title: 'Investigate pattern' }];
queryChecks.tasks = [{ id: 'task2', title: 'Finish chapter', date: '2026-12-18', category: 'Study' }];
assert.equal(searchWorkspaceRecords(queryChecks, 'command centre')[0]?.type, 'Goal');
assert.equal(searchWorkspaceRecords(queryChecks, 'problem solving')[0]?.type, 'Investigation');
assert.equal(searchWorkspaceRecords(queryChecks, '2026-12-18')[0]?.type, 'Task');
console.log(`XENLYF Phase 7 quality checks passed. Rendered ${routes.length} routes + shell; 5,000-session analytics ${analyticsMs.toFixed(1)}ms; 5,000-task search ${searchMs.toFixed(1)}ms.`);
