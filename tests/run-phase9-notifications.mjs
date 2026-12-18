import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { defaultState, normaliseState, todayKey } from '../assets/js/data.js';
import { renderPage, renderShell } from '../assets/js/views.js';

const defaults = defaultState();
assert.equal(defaults.settings.plannerDigestNotifications, false, 'new daily Planner briefing is opt-in');
assert.equal(defaults.settings.plannerDigestDate, '');
assert.deepEqual(defaults.settings.notificationInbox, []);

const sampleDate = `${todayKey()}T09:30:00.000Z`;
const validNotice = { id: 'notice_1', type: 'task', title: 'Task starting soon', body: 'Physics block starts shortly.', page: 'planner', createdAt: sampleDate, readAt: '' };
const normalized = normaliseState({ settings: {
  plannerDigestNotifications: true,
  plannerDigestDate: todayKey(),
  notificationInbox: [
    validNotice,
    { ...validNotice, id: 'notice_bad_page', page: 'javascript:alert(1)' },
    { ...validNotice, id: 'notice_bad_date', createdAt: 'not-a-date' },
    { id: 'bad id', type: 'system', title: 'Bad identifier', body: '', page: 'today', createdAt: sampleDate },
  ],
} });
assert.equal(normalized.settings.plannerDigestNotifications, true);
assert.equal(normaliseState({ settings: { plannerDigestNotifications: 'true' } }).settings.plannerDigestNotifications, false, 'string flags do not enable digest notifications');
assert.equal(normalized.settings.plannerDigestDate, todayKey());
assert.equal(normalized.settings.notificationInbox.length, 2, 'invalid IDs and timestamps are rejected');
assert.equal(normalized.settings.notificationInbox[1].page, 'today', 'untrusted navigation destinations are normalized');

const tooMany = Array.from({ length: 75 }, (_, index) => ({ ...validNotice, id: `notice_${index}`, createdAt: new Date(Date.now() - index * 1000).toISOString() }));
const bounded = normaliseState({ settings: { notificationInbox: tooMany } });
assert.equal(bounded.settings.notificationInbox.length, 60, 'in-app history is bounded');
assert.equal(bounded.settings.notificationInbox[0].id, 'notice_15', 'the newest 60 notices are retained');

const shellState = defaultState();
shellState.settings.notificationInbox = [validNotice, { ...validNotice, id: 'notice_2', readAt: sampleDate }];
const shell = renderShell(shellState, 'today');
assert.match(shell, /data-action="open-notifications"/);
assert.match(shell, /Notifications, 1 unread/);
assert.match(shell, /class="notification-count"/);

const settings = renderPage(defaultState(), 'settings');
for (const phrase of ['Notification preferences', 'Daily Planner briefing', 'Daily due-review summary', 'Notification history', 'Test browser notification', 'Send test']) {
  assert.ok(settings.includes(phrase), `settings expose ${phrase}`);
}
assert.match(settings, /aria-label="Enable daily Planner briefing"/);

const app = await readFile(new URL('../assets/js/app.js', import.meta.url), 'utf8');
const sw = await readFile(new URL('../sw.js', import.meta.url), 'utf8');
const views = await readFile(new URL('../assets/js/views.js', import.meta.url), 'utf8');
const data = await readFile(new URL('../assets/js/data.js', import.meta.url), 'utf8');
assert.match(app, /function notificationCenter\(\)/);
assert.match(app, /function addInAppNotification\(/);
assert.match(app, /function checkPlannerDigestNotification\(\)/);
assert.match(app, /notificationCheckRunning/);
assert.match(app, /requestNotificationPermission\(\)/);
assert.match(app, /in-app inbox/);
assert.match(app, /xenlyf-task-\$\{task\.id\}/, 'each timed task has its own notification tag');
assert.match(app, /state\.settings\.remindedTasks = \[\.\.\.keys\]/, 'reminder dedupe is persisted before dispatch');
assert.match(app, /XENLYF_NAVIGATE/);
assert.match(app, /xenlyf-page/);
assert.match(sw, /addEventListener\('notificationclick'/);
assert.match(sw, /XENLYF_NAVIGATE/);
assert.match(sw, /clients\.openWindow/);
assert.match(views, /notification-count/);
assert.match(views, /data-action="test-notification"/);
assert.match(data, /notificationInbox/);
assert.match(data, /plannerDigestNotifications/);
console.log('XENLYF Phase 9 notification centre, reminders and permission tests passed.');
