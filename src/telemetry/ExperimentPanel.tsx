import { useEffect, useRef, useState } from 'react';
import type { PlayableCatalogVideo } from '../contracts/catalog';
import type { PlaybackAttempt, PlaybackSelection } from '../contracts/measurement';
import { createPlaybackSession, detectPlaybackEngine } from '../player/session';
import type { DeliveredLevel, PlaybackEngine, PlaybackSession } from '../player/session';
import { measureAttempt } from './attempt';
import type { AttemptSnapshot } from './attempt';
import { downloadAttempts } from './csv';

const statuses = {
  recording: 'Em medição', completed: 'Concluída', error: 'Erro', canceled: 'Cancelada',
  unsupported: 'Incompatível', timeout: 'Tempo limite',
};

const seconds = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 2 });

function displayTime(milliseconds: number | null | undefined) {
  return milliseconds == null ? '—' : `${seconds.format(milliseconds / 1000)} s`;
}

export function ExperimentPanel({ video }: { video: PlayableCatalogVideo }) {
  const host = useRef<HTMLDivElement>(null);
  const session = useRef<ReturnType<typeof measureAttempt> | null>(null);
  const player = useRef<PlaybackSession | null>(null);
  const mounted = useRef(true);
  const [networkProfile, setNetworkProfile] = useState('Sem limitação artificial');
  const [windowSeconds, setWindowSeconds] = useState(30);
  const [quality, setQuality] = useState<'auto' | '480p' | '720p'>('auto');
  const [engine, setEngine] = useState<PlaybackEngine | null>(null);
  const [delivered, setDelivered] = useState<DeliveredLevel | null>(null);
  const [attempts, setAttempts] = useState<PlaybackAttempt[]>([]);
  const [current, setCurrent] = useState<AttemptSnapshot | null>(null);
  const [message, setMessage] = useState('Configure a rede no navegador antes de iniciar.');

  function releaseMedia() {
    player.current?.destroy();
    player.current = null;
  }

  useEffect(() => {
    mounted.current = true;
    setEngine(detectPlaybackEngine(document.createElement('video')));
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
    setDelivered(null);
    setMessage('Aguardando primeiro quadro…');
    const selection: PlaybackSelection = quality === 'auto'
      ? { mode: 'auto', quality: null }
      : { mode: 'fixed', quality };
    let playback: PlaybackSession | null = null;
    const measurement = measureAttempt(element, {
      videoId: video.id, networkProfile: networkProfile.trim(),
      selection, startedAt,
      observationMs: windowSeconds * 1000,
      onUpdate: attempt => {
        setCurrent(attempt);
        if (attempt.startup_ms !== null) setMessage('Observando a reprodução…');
      },
      onFinish: (attempt, reason) => {
        if (mounted.current) {
          setCurrent(attempt);
          setAttempts(previous => [...previous, attempt]);
          setMessage(reason);
        }
        // Detach measurement listeners before pausing; late events cannot add rows.
        element.controls = false;
        playback?.destroy();
      },
    });
    session.current = measurement;
    if (!measurement.arm()) return;
    playback = createPlaybackSession(element, {
      manifestUrl: video.manifestUrl, selection,
      onError: (status, reason) => measurement.finish(status, reason),
      onLevel: setDelivered,
    });
    player.current = playback;
    playback.start();
  }

  const recording = current?.status === 'recording';
  const failed = current?.status === 'error' || current?.status === 'unsupported' || current?.status === 'timeout';
  const rows = recording ? [...attempts, current] : attempts;

  return (
    <section className="experiment" aria-labelledby="experiment-heading">
      <div className="experiment-media">
        {!current && video.posterUrl && <img src={video.posterUrl} alt="" className="video-player" />}
        <div ref={host} />
      </div>
      {failed && <div className="playback-error" role="alert">
        <strong>A tentativa não pôde ser concluída</strong>
        <p>{message}</p>
      </div>}
      <div className="experiment-intro">
        <h2 id="experiment-heading">Laboratório de Streaming</h2>
        {video.description && <p>{video.description}</p>}
      </div>
      <div className="experiment-settings">
        <label>Qualidade
          <select value={quality} disabled={engine !== 'hls' || recording} onChange={event => setQuality(event.target.value as typeof quality)}>
            <option value="auto">Automática</option>
            <option value="480p">480p</option>
            <option value="720p">720p</option>
          </select>
        </label>
        <label>Perfil registrado
          <input value={networkProfile} onChange={event => setNetworkProfile(event.target.value)} maxLength={120} />
        </label>
        <label>Janela de observação (s)
          <input type="number" min={1} max={3600} value={windowSeconds} onChange={event => setWindowSeconds(Number(event.target.value))} />
        </label>
      <div className="experiment-actions">
        <button className="experiment-start" onClick={start} disabled={recording || engine === null || !networkProfile.trim() || !Number.isInteger(windowSeconds) || windowSeconds < 1 || windowSeconds > 3600}>
          {current ? 'Nova tentativa' : 'Iniciar tentativa'}
        </button>
        <button disabled={!recording} onClick={() => session.current?.finish('canceled', 'Tentativa cancelada pelo operador.')}>Cancelar tentativa</button>
      </div>
      </div>
      {!failed && <p className="experiment-status" role="status">{message}{current && ` Status: ${statuses[current.status]}.`}</p>}
      <dl className="experiment-metrics">
        <div><dt>Tempo até o primeiro quadro</dt><dd>{displayTime(current?.startup_ms)}</dd></div>
        <div><dt>Pausas por falta de dados</dt><dd>{current?.stalls_count ?? '—'}</dd></div>
        <div><dt>Tempo em pausas</dt><dd>{displayTime(current?.stalls_ms)}</dd></div>
      </dl>
      {engine === 'native' && <p>Neste navegador, a qualidade é automática e a variante efetiva não é informada.</p>}
      {delivered && <p>Qualidade observada na reprodução: {delivered.height}p.</p>}
      <div className="experiment-history">
        <h2>Histórico de tentativas</h2>
        <button disabled={attempts.length === 0 || recording} onClick={() => downloadAttempts(attempts)}>Exportar CSV</button>
      </div>
      <div className="results-scroll" role="region" aria-label="Resultados das tentativas" tabIndex={0}>
        <table aria-label="Resultados das tentativas">
          <thead><tr><th>Tentativa</th><th>Modo / variante</th><th>Perfil de rede</th><th>Início (ms)</th><th>Pausas</th><th>Pausas (ms)</th><th>Janela (ms)</th><th>Status</th></tr></thead>
          <tbody>{rows.map((attempt, index) => <tr key={attempt.run_id}>
            <td>Tentativa {String(index + 1).padStart(2, '0')}</td>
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
