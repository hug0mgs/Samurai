import assert from 'node:assert/strict';
import { test } from 'node:test';
import { measureAttempt } from '../src/telemetry/attempt.ts';
import { attemptsToCsv } from '../src/telemetry/csv.ts';

class Video extends EventTarget {
  paused = false;
  seeking = false;
  error = null;
  callback = null;
  canceled = [];
  requestVideoFrameCallback(callback) { this.callback = callback; return 1; }
  cancelVideoFrameCallback(id) { this.canceled.push(id); }
  emit(event) { this.dispatchEvent(new Event(event)); }
}

function setup(t, overrides = {}, video = new Video()) {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  let time = 100;
  const updates = [];
  const results = [];
  const session = measureAttempt(video, {
    videoId: 'video-01', networkProfile: 'Rede limitada',
    selection: { mode: 'auto', quality: null }, startedAt: 100,
    observationMs: 30_000, now: () => time,
    onUpdate: value => updates.push(value), onFinish: value => results.push(value),
    ...overrides,
  });
  t.after(() => session.finish('canceled', 'Limpeza'));
  return { session, video, updates, results, at: value => { time = value; } };
}

test('arms before load, excludes initial buffering and measures first frame with monotonic time', t => {
  const { session, video, results, updates, at } = setup(t);
  assert.equal(session.arm(), true);
  video.emit('waiting');
  assert.equal(updates.at(-1).stalls_count, null);
  at(350); video.callback();
  at(1350); video.emit('ended');
  assert.equal(results[0].startup_ms, 250);
  assert.equal(results[0].stalls_count, 0);
  assert.equal(results[0].stalls_ms, 0);
  assert.equal(results[0].observation_ms, 1000);
  assert.equal(results[0].status, 'completed');
});

test('two stalls, repeated waiting and manual pause do not duplicate or inflate intervals', t => {
  const { session, video, results, at } = setup(t);
  session.arm(); at(200); video.callback();
  at(300); video.emit('waiting');
  at(400); video.emit('waiting');
  at(600); video.emit('playing');
  at(700); video.emit('waiting');
  at(900); video.emit('playing');
  video.paused = true; video.emit('pause');
  at(2000); video.emit('waiting');
  video.paused = false; video.emit('play'); video.emit('waiting');
  at(3000); video.emit('playing'); video.emit('ended');
  assert.equal(results[0].stalls_count, 2);
  assert.equal(results[0].stalls_ms, 500);
});

test('seeking discards seek-related waiting, remains excluded until playing', t => {
  const { session, video, results, at } = setup(t);
  session.arm(); video.callback();
  at(200); video.emit('waiting');
  video.seeking = true; video.emit('seeking'); video.emit('waiting');
  at(1000); video.seeking = false; video.emit('seeked'); video.emit('waiting');
  at(2000); video.emit('playing');
  at(2100); video.emit('waiting');
  at(2400); video.emit('playing'); video.emit('ended');
  assert.equal(results[0].stalls_count, 1);
  assert.equal(results[0].stalls_ms, 300);
});

test('manual pause closes only elapsed buffering and ignores paused time', t => {
  const { session, video, results, at } = setup(t);
  session.arm(); video.callback();
  at(200); video.emit('waiting');
  at(400); video.paused = true; video.emit('pause');
  at(5000); video.paused = false; video.emit('playing'); video.emit('ended');
  assert.equal(results[0].stalls_ms, 200);
  assert.equal(results[0].stalls_count, 1);
});

test('error before first frame retains unavailable metrics and finishes exactly once', t => {
  const { session, video, results } = setup(t);
  session.arm(); video.error = { code: 2 }; video.emit('error');
  video.callback(); video.emit('ended'); session.finish('canceled', 'Nova tentativa');
  assert.equal(results.length, 1);
  assert.equal(results[0].status, 'error');
  for (const key of ['startup_ms', 'stalls_count', 'stalls_ms', 'observation_ms']) assert.equal(results[0][key], null);
  assert.deepEqual(video.canceled, [1]);
});

test('missing frame API is explicitly unsupported without arming capture', t => {
  const video = new Video(); video.requestVideoFrameCallback = undefined;
  const { session, results } = setup(t, {}, video);
  assert.equal(session.arm(), false);
  assert.equal(results[0].status, 'unsupported');
});

test('startup timeout and observation deadline finish with distinct status', t => {
  const { session, results } = setup(t);
  session.arm(); t.mock.timers.tick(30_000);
  assert.equal(results[0].status, 'timeout');
});

test('observation deadline includes an outstanding stall', t => {
  const { session, video, results, at } = setup(t);
  session.arm(); at(200); video.callback();
  at(29_200); video.emit('waiting');
  at(30_200); t.mock.timers.tick(30_000);
  assert.equal(results[0].status, 'completed');
  assert.equal(results[0].observation_ms, 30_000);
  assert.equal(results[0].stalls_ms, 1000);
});

test('successive attempts have isolated callbacks, rows and identifiers', t => {
  const first = setup(t);
  first.session.arm(); first.video.callback(); first.session.finish('canceled', 'Nova tentativa');
  // Reuse the fake clock infrastructure, but use a fresh media object/session.
  const secondResults = [];
  const secondVideo = new Video();
  const second = measureAttempt(secondVideo, {
    videoId: 'video-01', networkProfile: 'Normal', selection: { mode: 'fixed', quality: '720p' },
    startedAt: 0, observationMs: 1000, now: () => 0,
    onUpdate() {}, onFinish: value => secondResults.push(value),
  });
  second.arm(); first.video.emit('waiting'); first.video.emit('ended'); first.video.callback();
  secondVideo.callback(); secondVideo.emit('ended');
  assert.equal(first.results.length, 1); assert.equal(secondResults.length, 1);
  assert.notEqual(first.results[0].run_id, secondResults[0].run_id);
  assert.equal(secondResults[0].stalls_count, 0);
  assert.equal(secondResults[0].quality, '720p');
});

test('CSV preserves header, separate CRLF rows, zero, null, quoting and formula protection', t => {
  const { session, video, results } = setup(t);
  session.arm(); video.callback(); video.emit('ended');
  const csv = attemptsToCsv([results[0], { ...results[0], network_profile: 'Rede, "lenta"', startup_ms: null }]);
  assert.equal(csv.split('\r\n').length, 4);
  assert.equal(csv.split('\r\n')[0], 'run_id,timestamp_utc,video_id,mode,quality,network_profile,startup_ms,stalls_count,stalls_ms,observation_ms,status');
  assert.ok(csv.includes('auto,,Rede limitada,0,0,0,0,completed'));
  assert.ok(csv.includes('"Rede, ""lenta""",,0,0,0,completed'));
  assert.ok(attemptsToCsv([{ ...results[0], network_profile: '=1+1' }]).includes("'=1+1"));
});
