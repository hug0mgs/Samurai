import { useEffect, useRef, useState } from 'react';
import type { CatalogVideo } from '../contracts/catalog';
import type { PlaybackAttempt } from '../contracts/measurement';
import { measureAttempt } from './attempt';
import type { AttemptSnapshot } from './attempt';
import { downloadAttempts } from './csv';

const statuses = {
  recording: 'Em medição', completed: 'Concluída', error: 'Erro', canceled: 'Cancelada',
  unsupported: 'Incompatível', timeout: 'Tempo limite',
};

export function ExperimentPanel({ video }: { video: CatalogVideo }) {
  const host = useRef<HTMLDivElement>(null);
  const session = useRef<ReturnType<typeof measureAttempt> | null>(null);
  const media = useRef<HTMLVideoElement | null>(null);
  const mounted = useRef(true);
  const [networkProfile, setNetworkProfile] = useState('Sem limitação artificial');
  const [windowSeconds, setWindowSeconds] = useState(30);
  const [attempts, setAttempts] = useState<PlaybackAttempt[]>([]);
  const [current, setCurrent] = useState<AttemptSnapshot | null>(null);
  const [message, setMessage] = useState('Configure a rede no navegador antes de iniciar.');

  function releaseMedia() {
    const element = media.current;
    if (!element) return;
    element.pause();
    element.removeAttribute('src');
    element.load();
    media.current = null;
  }

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      session.current?.finish('canceled', 'Página encerrada.');
      releaseMedia();
    };
  }, []);

  function start() {
    const startedAt = performance.now();
    session.current?.finish('canceled', 'Substituída por nova tentativa.');
    releaseMedia();
    const element = document.createElement('video');
    element.className = 'video-player';
    element.controls = true;
    element.playsInline = true;
    element.preload = 'none';
    element.setAttribute('aria-label', video.title);
    if (video.posterUrl) element.poster = video.posterUrl;
    host.current!.replaceChildren(element);
    media.current = element;
    setMessage('Aguardando primeiro quadro…');
    const measurement = measureAttempt(element, {
      videoId: video.id, networkProfile: networkProfile.trim(),
      selection: { mode: 'auto', quality: null }, startedAt,
      observationMs: windowSeconds * 1000,
      onUpdate: setCurrent,
      onFinish: (attempt, reason) => {
        if (mounted.current) {
          setCurrent(attempt);
          setAttempts(previous => [...previous, attempt]);
          setMessage(reason);
        }
        // Detach measurement listeners before pausing; late events cannot add rows.
        element.pause();
      },
    });
    session.current = measurement;
    if (!measurement.arm()) return;
    if (!element.canPlayType('application/vnd.apple.mpegurl')) {
      measurement.finish('unsupported', 'HLS nativo indisponível. A integração com hls.js é tratada na issue #7.');
      return;
    }
    try {
      element.src = video.manifestUrl;
      element.load();
      void element.play().catch(() => measurement.finish('error', 'Não foi possível iniciar a reprodução.'));
    } catch {
      measurement.finish('error', 'Falha ao carregar a mídia.');
    }
  }

  const recording = current?.status === 'recording';
  const rows = recording ? [...attempts, current] : attempts;

  return (
    <section className="experiment" aria-labelledby="experiment-title">
      <h2 id="experiment-title">Modo experimento</h2>
      <p>HLS nativo • modo automático. A variante efetiva não é informada por este player.</p>
      <p>A janela começa no primeiro quadro. Pausas manuais e buscas não contam como interrupções por falta de dados.</p>
      <div className="experiment-settings">
        <label>Perfil de rede
          <input value={networkProfile} onChange={event => setNetworkProfile(event.target.value)} maxLength={120} />
        </label>
        <label>Janela de observação (s)
          <input type="number" min={1} max={3600} value={windowSeconds} onChange={event => setWindowSeconds(Number(event.target.value))} />
        </label>
      </div>
      <div className="experiment-actions">
        <button onClick={start} disabled={!networkProfile.trim() || !Number.isInteger(windowSeconds) || windowSeconds < 1 || windowSeconds > 3600}>
          {current ? 'Nova tentativa' : 'Iniciar tentativa'}
        </button>
        <button disabled={!recording} onClick={() => session.current?.finish('canceled', 'Tentativa cancelada pelo operador.')}>Cancelar tentativa</button>
        <button disabled={attempts.length === 0 || recording} onClick={() => downloadAttempts(attempts)}>Exportar CSV</button>
      </div>
      <p role="status">{message}{current && ` Status: ${statuses[current.status]}.`}</p>
      <div ref={host} />
      <p>Resultados locais desta página. Cancele a tentativa ativa antes de exportar. “—” significa medida indisponível.</p>
      <div className="results-scroll" role="region" aria-label="Resultados das tentativas" tabIndex={0}>
        <table>
          <caption>Tentativas de reprodução</caption>
          <thead><tr><th>Tentativa / UTC</th><th>Modo / variante</th><th>Perfil de rede</th><th>Início (ms)</th><th>Pausas</th><th>Pausas (ms)</th><th>Janela (ms)</th><th>Status</th></tr></thead>
          <tbody>{rows.map(attempt => <tr key={attempt.run_id}>
            <td>{attempt.run_id}<br />{attempt.timestamp_utc}</td>
            <td>{attempt.mode} / {attempt.quality ?? 'Não informada'}</td>
            <td>{attempt.network_profile}</td><td>{attempt.startup_ms ?? '—'}</td>
            <td>{attempt.stalls_count ?? '—'}</td><td>{attempt.stalls_ms ?? '—'}</td>
            <td>{attempt.observation_ms ?? '—'}</td><td>{statuses[attempt.status]}</td>
          </tr>)}</tbody>
        </table>
      </div>
    </section>
  );
}
