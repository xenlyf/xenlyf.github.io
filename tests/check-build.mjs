import assert from 'node:assert/strict';
import { readFile, access } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const exists = async relative => access(path.join(root, relative));
const html = await readFile(path.join(root, 'index.html'), 'utf8');
const manifest = JSON.parse(await readFile(path.join(root, 'manifest.webmanifest'), 'utf8'));
const sw = await readFile(path.join(root, 'sw.js'), 'utf8');
const views = await readFile(path.join(root, 'assets/js/views.js'), 'utf8');
const app = await readFile(path.join(root, 'assets/js/app.js'), 'utf8');
const data = await readFile(path.join(root, 'assets/js/data.js'), 'utf8');
const css = await readFile(path.join(root, 'assets/css/app.css'), 'utf8');
const { defaultState } = await import('../assets/js/data.js');
const { renderPage, renderShell } = await import('../assets/js/views.js');

assert.match(html, /<script type="module" src="\.\/assets\/js\/app\.js"><\/script>/);
assert.match(html, /Content-Security-Policy/);
assert.equal(manifest.name.startsWith('XENLYF 2.0'), true);
assert.equal(manifest.display, 'standalone');

// The in-app operating guide must be reachable from the persistent shell and Settings.
assert.match(views, /data-page=\"guide\"[^>]*aria-label=\"Open guide and help\"/);
assert.match(views, /Guide & help/);
assert.match(views, /function renderGuide\(s\)/);
for (const phrase of ['First-time setup', 'How each area works', 'Planner outcomes do not auto-link to tasks', 'Local data means you own the backups']) assert.ok(views.includes(phrase), `Guide missing: ${phrase}`);
assert.match(app, /guide:'Guide & help'/);
assert.match(app, /action==='open-guide'/);
assert.match(app, /name=\\\"subjectIds\\\"/);
assert.match(app, /fd\.getAll\('subjectIds'\)/);
assert.match(app, /testResultForm/);
assert.match(data, /export function examSubjectIds/);
assert.match(data, /export function detachSubjectFromExams/);
assert.match(data, /legacy single-subject exams/);
assert.match(views, /Subjects & coverage/);
assert.match(app, /subjectCoverage/);
assert.match(app, /Syllabus covered/);
assert.match(views, /Exam syllabus/);
assert.match(views, /one subject within that exam/);
assert.match(css, /multi-check-list/);
const guideMarkup = renderPage(defaultState(), 'guide');
const shellMarkup = renderShell(defaultState(), 'today');
const plannerMarkup = renderPage(defaultState(), 'planner');
const settingsMarkup = renderPage(defaultState(), 'settings');
assert.match(guideMarkup, /Learn the system/);
assert.match(guideMarkup, /Open Planner/);
assert.match(guideMarkup, /Global search/);
assert.match(plannerMarkup, /How to use Planner/);
assert.match(settingsMarkup, /data-page="guide"/);
assert.match(guideMarkup, /Repeating tasks create the next occurrence on completion/);
assert.match(shellMarkup, /Open guide and help/);
assert.match(shellMarkup, /data-page="guide"/);

for (const file of [
  'assets/css/app.css',
  'assets/js/app.js', 'assets/js/data.js', 'assets/js/db.js', 'assets/js/ui.js', 'assets/js/views.js',
  'assets/icons/favicon.svg', 'assets/icons/icon-192.png', 'assets/icons/icon-512.png',
  'manifest.webmanifest', 'sw.js', 'README.md', 'QA-REPORT.md', '.nojekyll',
]) await exists(file);

for (const icon of manifest.icons) {
  const bytes = await readFile(path.join(root, icon.src));
  assert.equal(bytes.subarray(0, 8).toString('hex'), '89504e470d0a1a0a', `${icon.src} must be a PNG`);
}

for (const asset of [
  './', './index.html', './manifest.webmanifest', './assets/css/app.css',
  './assets/js/app.js', './assets/js/db.js', './assets/js/data.js', './assets/js/ui.js', './assets/js/views.js',
  './assets/icons/favicon.svg', './assets/icons/icon-192.png', './assets/icons/icon-512.png',
]) assert.ok(sw.includes(`'${asset}'`), `Service worker app-shell is missing ${asset}`);

console.log('XENLYF build checks passed.');
