import type { PlaybackAttempt } from '../contracts/measurement';

export const columns = [
  'run_id', 'timestamp_utc', 'video_id', 'mode', 'quality', 'network_profile',
  'startup_ms', 'stalls_count', 'stalls_ms', 'observation_ms', 'status',
] as const satisfies readonly (keyof PlaybackAttempt)[];

function cell(value: string | number | null) {
  if (value === null) return '';
  // Operator-supplied text must not become a spreadsheet formula.
  const text = typeof value === 'string' && /^[=+@\-\t\r\n]/.test(value) ? `'${value}` : String(value);
  return /[",\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
}

export function attemptsToCsv(attempts: readonly PlaybackAttempt[]) {
  return [columns.join(','), ...attempts.map(attempt => columns.map(key => cell(attempt[key])).join(','))].join('\r\n') + '\r\n';
}

export function downloadAttempts(attempts: readonly PlaybackAttempt[]) {
  const url = URL.createObjectURL(new Blob(['\uFEFF', attemptsToCsv(attempts)], { type: 'text/csv;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = 'samurai-tentativas.csv';
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
