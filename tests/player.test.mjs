import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createPlaybackSession, detectPlaybackEngine } from '../src/player/session.ts';

class Video extends EventTarget {
  src = '';
  error = null;
  calls = [];
  native = false;
  playResult = Promise.resolve();
  canPlayType() { return this.native ? 'probably' : ''; }
  play() { this.calls.push('play'); return this.playResult; }
  pause() { this.calls.push('pause'); }
  load() { this.calls.push('load'); }
  removeAttribute(name) { if (name === 'src') this.src = ''; }
}

// Only the public Hls API is mocked; the session/event order is production code.
function hlsFactory(supported = true) {
  return class FakeHls {
    static instances = [];
    static Events = {
      ERROR: 'error', MEDIA_ATTACHED: 'attached', MANIFEST_PARSED: 'parsed', FRAG_CHANGED: 'fragment',
    };
    static isSupported() { return supported; }
    handlers = new Map();
    calls = [];
    levels = [{ height: 720 }, { height: 480 }];
    constructor(config) { this.config = config; this.constructor.instances.push(this); }
    on(event, listener) { this.handlers.set(event, listener); }
    emit(event, data = {}) { this.handlers.get(event)?.(event, data); }
    attachMedia(video) { this.calls.push('attach'); this.video = video; }
    loadSource(url) { this.calls.push(['manifest', url]); }
    startLoad(position) { this.calls.push(['segments', position, this.startLevel, this.loadLevel]); }
    destroy() { this.calls.push('destroy'); this.handlers.clear(); }
  };
}

function setup(selection = { mode: 'fixed', quality: '480p' }, supported = true) {
  const video = new Video();
  const Hls = hlsFactory(supported);
  const errors = [];
  const levels = [];
  const session = createPlaybackSession(video, {
    manifestUrl: 'https://media.example/master.m3u8', selection,
    onError: (...args) => errors.push(args), onLevel: value => levels.push(value),
  }, Hls);
  return { video, Hls, errors, levels, session };
}

for (const [quality, index] of [['480p', 1], ['720p', 0]]) {
  test(`pins ${quality} by height before loading the first playlist/segment`, () => {
    const { video, Hls, errors, session } = setup({ mode: 'fixed', quality });
    assert.equal(Hls.instances.length, 0);
    assert.deepEqual(video.calls, []);
    session.start(); session.start();
    assert.equal(Hls.instances.length, 1);
    const hls = Hls.instances[0];
    assert.equal(hls.config.autoStartLoad, false);
    assert.equal(hls.config.testBandwidth, false);
    assert.deepEqual(hls.calls, ['attach']);
    hls.emit('attached');
    assert.deepEqual(hls.calls.at(-1), ['manifest', 'https://media.example/master.m3u8']);
    assert.ok(!hls.calls.some(call => call[0] === 'segments'));
    hls.emit('parsed'); hls.emit('parsed');
    assert.deepEqual(hls.calls.at(-1), ['segments', 0, index, index]);
    assert.equal(hls.calls.filter(call => call[0] === 'segments').length, 1);
    assert.deepEqual(video.calls, ['play']);
    assert.deepEqual(errors, []);
    session.destroy();
  });
}

test('automatic mode allows adaptive levels without declaring a fixed quality', () => {
  const { Hls, session } = setup({ mode: 'auto', quality: null });
  session.start(); const hls = Hls.instances[0]; hls.emit('parsed');
  assert.deepEqual(hls.calls.at(-1), ['segments', 0, -1, -1]);
  session.destroy();
});

test('missing requested resolution is unsupported and never starts segments', () => {
  const { Hls, errors, session } = setup();
  session.start(); const hls = Hls.instances[0]; hls.levels = [{ height: 1080 }]; hls.emit('parsed');
  assert.equal(errors[0][0], 'unsupported');
  assert.match(errors[0][1], /480p/);
  assert.ok(!hls.calls.some(call => call[0] === 'segments'));
  assert.equal(hls.calls.at(-1), 'destroy');
});

test('delivered height and fragment URL come from playback events, not the requested label', () => {
  const { Hls, levels, session } = setup();
  session.start(); const hls = Hls.instances[0];
  hls.emit('fragment', { frag: { type: 'audio', level: 1, url: 'audio.aac' } });
  hls.emit('fragment', { frag: { type: 'main', level: 1, url: '480p/segment-1.ts' } });
  assert.deepEqual(levels, [{ height: 480, segmentUrl: '480p/segment-1.ts' }]);
  session.destroy();
});

test('fatal failure releases the instance once and late events cannot affect a new session', () => {
  const first = setup(); first.session.start(); const hls = first.Hls.instances[0];
  const lateFragment = hls.handlers.get('fragment');
  const lateParsed = hls.handlers.get('parsed');
  hls.emit('error', { fatal: false, details: 'retryable' });
  assert.equal(first.errors.length, 0);
  hls.emit('error', { fatal: true, details: 'networkError' });
  first.session.destroy(); first.session.start();
  lateParsed(); lateFragment('fragment', { frag: { type: 'main', level: 0 } });
  assert.equal(first.errors.length, 1);
  assert.equal(hls.calls.filter(call => call === 'destroy').length, 1);
  assert.equal(first.levels.length, 0);
  const second = setup(); second.session.start();
  assert.notEqual(first.Hls.instances[0], second.Hls.instances[0]);
  second.session.destroy();
});

test('native HLS fallback remains available in automatic mode and clears its source on exit', () => {
  const video = new Video(); video.native = true; const Hls = hlsFactory(false);
  assert.equal(detectPlaybackEngine(video, Hls), 'native');
  const errors = [];
  const session = createPlaybackSession(video, {
    manifestUrl: 'https://media.example/master.m3u8', selection: { mode: 'auto', quality: null },
    onError: (...args) => errors.push(args),
  }, Hls);
  assert.equal(video.src, '');
  session.start(); assert.match(video.src, /master.m3u8/);
  assert.deepEqual(video.calls, ['load', 'play']);
  session.destroy();
  assert.equal(video.src, ''); assert.equal(Hls.instances.length, 0); assert.equal(errors.length, 0);
});

test('native-only devices cannot falsely report fixed quality', () => {
  const video = new Video(); video.native = true;
  const errors = [];
  const session = createPlaybackSession(video, {
    manifestUrl: 'https://media.example/master.m3u8', selection: { mode: 'fixed', quality: '720p' },
    onError: (...args) => errors.push(args),
  }, hlsFactory(false));
  session.start();
  assert.equal(errors[0][0], 'unsupported'); assert.equal(video.src, '');
});

test('unsupported browser terminates explicitly without requesting the manifest', () => {
  const { video, errors, session } = setup(undefined, false);
  session.start(); assert.equal(errors[0][0], 'unsupported'); assert.equal(video.src, '');
});

test('late rejected play promises are ignored after destruction', async () => {
  const { video, Hls, errors, session } = setup();
  let rejectPlay;
  video.playResult = new Promise((_resolve, reject) => { rejectPlay = reject; });
  session.start(); Hls.instances[0].emit('parsed'); session.destroy();
  rejectPlay(new Error('Session replaced')); await Promise.resolve();
  assert.equal(errors.length, 0);
});

test('play rejection becomes an explicit error and releases media', async () => {
  const { video, Hls, errors, session } = setup();
  video.playResult = Promise.reject(Object.assign(new Error('Denied'), { name: 'NotAllowedError' }));
  session.start(); Hls.instances[0].emit('parsed'); await Promise.resolve();
  assert.equal(errors.length, 1); assert.equal(errors[0][0], 'error');
  assert.equal(Hls.instances[0].calls.at(-1), 'destroy');
});
