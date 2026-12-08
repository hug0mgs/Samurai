export type PlaybackSelection =
  | { readonly mode: 'fixed'; readonly quality: '480p' | '720p' }
  | { readonly mode: 'auto'; readonly quality: null };

export type AttemptStatus =
  | 'completed'
  | 'error'
  | 'canceled'
  | 'unsupported'
  | 'timeout';

export type PlaybackAttempt = PlaybackSelection & {
  readonly run_id: string;
  readonly timestamp_utc: string;
  readonly video_id: string;
  readonly network_profile: string;
  readonly startup_ms: number | null;
  readonly stalls_count: number | null;
  readonly stalls_ms: number | null;
  readonly observation_ms: number | null;
  readonly status: AttemptStatus;
};
