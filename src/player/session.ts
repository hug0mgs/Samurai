import Hls from 'hls.js';
import type { PlaybackSelection } from '../contracts/measurement';

export type PlaybackEngine = 'hls' | 'native' | 'unsupported';
export interface DeliveredLevel {
  height: number;
  segmentUrl: string;
}

interface PlaybackOptions {
  manifestUrl: string;
  selection: PlaybackSelection;
  onError: (status: 'error' | 'unsupported', message: string) => void;
  onLevel?: (level: DeliveredLevel) => void;
  onEnded?: () => void;
}

export function detectPlaybackEngine(video: Pick<HTMLVideoElement, 'canPlayType'>, HlsClass = Hls): PlaybackEngine {
  if (HlsClass.isSupported()) return 'hls';
  return video.canPlayType('application/vnd.apple.mpegurl') ? 'native' : 'unsupported';
}

// Construction never requests media. start() must follow the user's click and
// telemetry registration. A session owns exactly one media element/Hls instance.
export function createPlaybackSession(video: HTMLVideoElement, options: PlaybackOptions, HlsClass = Hls) {
  let hls: Hls | null = null;
  let started = false;
  let destroyed = false;
  let parsed = false;
  const engine = detectPlaybackEngine(video, HlsClass);

  function destroy() {
    if (destroyed) return;
    destroyed = true;
    video.removeEventListener('error', onMediaError);
    video.removeEventListener('ended', onEnded);
    hls?.destroy();
    hls = null;
    video.pause();
    video.removeAttribute('src');
    video.load();
  }

  function fail(status: 'error' | 'unsupported', message: string) {
    if (destroyed) return;
    // Let telemetry finish before pause/load emit teardown events.
    try { options.onError(status, message); } finally { destroy(); }
  }

  function onMediaError() {
    fail('error', `Não foi possível reproduzir o vídeo (código ${video.error?.code ?? 'desconhecido'}). Tente novamente.`);
  }

  function onEnded() {
    if (!destroyed) options.onEnded?.();
  }

  function play() {
    if (destroyed) return;
    void video.play().catch(error => {
      if (destroyed) return;
      fail('error', error?.name === 'NotAllowedError'
        ? 'O navegador bloqueou o início da reprodução. Toque em Assistir ou inicie uma nova tentativa.'
        : 'Não foi possível iniciar a reprodução. Tente novamente.');
    });
  }

  function start() {
    if (started || destroyed) return;
    started = true;
    if (engine === 'unsupported') {
      fail('unsupported', 'Este navegador não oferece suporte à reprodução HLS.');
      return;
    }
    if (engine === 'native' && options.selection.mode === 'fixed') {
      fail('unsupported', 'A reprodução nativa deste navegador permite apenas qualidade automática.');
      return;
    }
    video.addEventListener('error', onMediaError);
    video.addEventListener('ended', onEnded);
    try {
      if (engine === 'native') {
        video.src = options.manifestUrl;
        video.load();
        play();
        return;
      }
      const instance = new HlsClass({ autoStartLoad: false, testBandwidth: false });
      hls = instance;
      instance.on(HlsClass.Events.ERROR, (_event, data) => {
        if (data.fatal) fail('error', `Falha no streaming (${data.details}). Inicie uma nova tentativa.`);
      });
      instance.on(HlsClass.Events.MEDIA_ATTACHED, () => {
        if (!destroyed) instance.loadSource(options.manifestUrl);
      });
      instance.on(HlsClass.Events.MANIFEST_PARSED, () => {
        if (destroyed || parsed) return;
        parsed = true;
        const selection = options.selection;
        const level = selection.mode === 'fixed'
          ? instance.levels.findIndex(candidate => candidate.height === Number.parseInt(selection.quality, 10))
          : -1;
        if (selection.mode === 'fixed' && level === -1) {
          fail('unsupported', `A qualidade ${selection.quality} não está disponível neste vídeo.`);
          return;
        }
        // Pin both the initial and subsequent levels before any playlist/segment.
        instance.startLevel = level;
        instance.loadLevel = level;
        instance.startLoad(0);
        play();
      });
      instance.on(HlsClass.Events.FRAG_CHANGED, (_event, data) => {
        if (destroyed || data.frag.type !== 'main') return;
        const level = instance.levels[data.frag.level];
        if (level) options.onLevel?.({ height: level.height, segmentUrl: data.frag.url });
      });
      instance.attachMedia(video);
    } catch {
      fail('error', 'Falha ao preparar o player. Tente novamente.');
    }
  }

  return { engine, start, destroy };
}

export type PlaybackSession = ReturnType<typeof createPlaybackSession>;
