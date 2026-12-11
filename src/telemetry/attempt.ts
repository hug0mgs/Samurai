import type { AttemptStatus, PlaybackAttempt, PlaybackSelection } from '../contracts/measurement';

export type AttemptSnapshot = PlaybackSelection & Omit<PlaybackAttempt, 'status' | 'mode' | 'quality'> & {
  readonly status: AttemptStatus | 'recording';
};

interface Options {
  videoId: string;
  networkProfile: string;
  selection: PlaybackSelection;
  startedAt: number;
  observationMs: number;
  onUpdate: (attempt: AttemptSnapshot) => void;
  onFinish: (attempt: PlaybackAttempt, message: string) => void;
  now?: () => number;
}

// Attach before setting src/load/play. Each instance belongs to one fresh video.
export function measureAttempt(video: HTMLVideoElement, options: Options) {
  const now = options.now ?? (() => performance.now());
  const base = {
    ...options.selection,
    run_id: crypto.randomUUID(),
    timestamp_utc: new Date().toISOString(),
    video_id: options.videoId,
    network_profile: options.networkProfile,
  };
  let firstFrame: number | null = null;
  let waitingAt: number | null = null;
  let stallsCount = 0;
  let stallsMs = 0;
  let excluded = false;
  let finished = false;
  let frameId: number | undefined;
  let startupTimer: ReturnType<typeof setTimeout> | undefined;
  let observationTimer: ReturnType<typeof setTimeout> | undefined;
  let updateTimer: ReturnType<typeof setInterval> | undefined;
  const listeners: [string, EventListener][] = [];

  function snapshot(status: AttemptSnapshot['status']): AttemptSnapshot {
    const time = now();
    return {
      ...base,
      startup_ms: firstFrame === null ? null : Math.round(firstFrame - options.startedAt),
      stalls_count: firstFrame === null ? null : stallsCount + (waitingAt === null ? 0 : 1),
      stalls_ms: firstFrame === null ? null : Math.round(stallsMs + (waitingAt === null ? 0 : time - waitingAt)),
      observation_ms: firstFrame === null ? null : Math.round(time - firstFrame),
      status,
    };
  }

  function update() {
    if (!finished) options.onUpdate(snapshot('recording'));
  }

  function closeStall() {
    if (waitingAt !== null) {
      stallsMs += now() - waitingAt;
      stallsCount += 1;
      waitingAt = null;
    }
  }

  function finish(status: AttemptStatus, message: string) {
    if (finished) return;
    closeStall();
    const result = { ...snapshot(status), status };
    finished = true;
    clearTimeout(startupTimer);
    clearTimeout(observationTimer);
    clearInterval(updateTimer);
    if (frameId !== undefined) video.cancelVideoFrameCallback(frameId);
    for (const [event, listener] of listeners) video.removeEventListener(event, listener);
    options.onFinish(result, message);
  }

  function listen(event: string, listener: EventListener) {
    listeners.push([event, listener]);
    video.addEventListener(event, listener);
  }

  function arm() {
    if (typeof video.requestVideoFrameCallback !== 'function' ||
        typeof video.cancelVideoFrameCallback !== 'function') {
      finish('unsupported', 'API de primeiro quadro indisponível neste navegador.');
      return false;
    }
    listen('waiting', () => {
      if (firstFrame !== null && !excluded && !video.paused && !video.seeking && waitingAt === null) {
        waitingAt = now();
        update();
      }
    });
    listen('playing', () => {
      closeStall();
      excluded = false;
      update();
    });
    listen('pause', () => {
      closeStall();
      excluded = true;
      update();
    });
    listen('seeking', () => {
      // waiting may precede seeking in the browser: discard that pending interval.
      waitingAt = null;
      excluded = true;
      update();
    });
    listen('ended', () => finish('completed', 'Reprodução concluída.'));
    listen('error', () => finish('error', `Erro de mídia (código ${video.error?.code ?? 'desconhecido'}).`));
    frameId = video.requestVideoFrameCallback(() => {
      if (finished) return;
      firstFrame = now();
      frameId = undefined;
      clearTimeout(startupTimer);
      observationTimer = setTimeout(() => finish('completed', 'Janela de observação concluída.'), options.observationMs);
      update();
    });
    startupTimer = setTimeout(() => finish('timeout', 'Nenhum primeiro quadro recebido em 30 segundos.'), 30_000);
    updateTimer = setInterval(update, 250);
    update();
    return true;
  }

  return { arm, finish };
}
