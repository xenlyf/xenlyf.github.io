import assert from 'node:assert/strict';
import {
  defaultState, normaliseState, currentTimerMs, currentTimerBreakMs, closeTimerBreak,
} from '../assets/js/data.js';
import { renderPage } from '../assets/js/views.js';

const now = 100_000;
const timer = {
  ...defaultState().timer,
  running: false,
  elapsedBeforeStart: 25_000,
  breakStartedAt: 90_000,
  breaks: [{ startedAt: 70_000, endedAt: 75_000, durationMs: 5_000 }],
  breakDurationMs: 5_000,
};
assert.equal(currentTimerMs({ timer }), 25_000, 'paused time is never counted as focused study time');
assert.equal(currentTimerBreakMs(timer, now), 10_000, 'the open break duration is measured from its start');

const closed = closeTimerBreak(timer, now);
assert.equal(closed.breakStartedAt, null, 'closing a break clears its open timestamp');
assert.equal(closed.breaks.length, 2, 'closing a break appends an individual break record');
assert.deepEqual(closed.breaks[1], { startedAt: 90_000, endedAt: now, durationMs: 10_000 });
assert.equal(closed.breakDurationMs, 15_000, 'cumulative away time includes completed breaks');
assert.equal(closeTimerBreak(closed, now + 5_000).breakDurationMs, 15_000, 'a closed break cannot be counted twice');

const restored = normaliseState({
  timer: { running: false, elapsedBeforeStart: 25_000, breakStartedAt: 90_000, breaks: timer.breaks },
  sessions: [{
    id: 'break-session', date: '2026-12-31', durationMs: 25_000, activity: 'lecture',
    breaks: [{ startedAt: 70_000, endedAt: 75_000, durationMs: 5_000 }],
  }],
});
assert.equal(restored.timer.breakStartedAt, 90_000, 'an open break survives persistence and reload');
assert.equal(restored.timer.breakDurationMs, 5_000, 'timer break total is reconstructed from break records');
assert.equal(restored.sessions[0].breakDurationMs, 5_000, 'saved session break totals are normalized');
assert.equal(restored.sessions[0].breaks.length, 1, 'saved individual break records are preserved');
assert.deepEqual(defaultState().timer.breaks, [], 'new workspaces begin with no break history');

const viewState = defaultState();
viewState.timer = { ...viewState.timer, elapsedBeforeStart: 25_000, breakStartedAt: Date.now() - 2_000 };
viewState.sessions = [{
  id: 'history-break-session', date: '2026-12-31', durationMs: 25_000, activity: 'lecture',
  breakDurationMs: 5_000, breaks: [{ startedAt: 70_000, endedAt: 75_000, durationMs: 5_000 }],
}];
const markup = renderPage(viewState, 'study');
assert.match(markup, /On break · session paused/, 'the timer clearly indicates a paused session');
assert.match(markup, /id="timer-break-display"/, 'the live break duration is rendered');
assert.match(markup, /id="timer-break-summary"/, 'the cumulative away-time summary is rendered');
assert.match(markup, /data-action="timer-start"/, 'a paused timer can be resumed');
assert.match(markup, /data-action="timer-stop"/, 'a paused timer can be stopped and saved directly');
assert.match(markup, /Breaks \/ away time/, 'saved session history exposes break time separately');
assert.match(markup, /Break 1:/, 'individual breaks appear in saved session details');
console.log('XENLYF Study Time break-tracking tests passed.');
