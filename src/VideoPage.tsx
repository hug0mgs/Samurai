import { useState } from 'react';
import type { CatalogVideo } from './contracts/catalog';
import { ExperimentPanel } from './telemetry/ExperimentPanel';

export function VideoPage({ video }: { video: CatalogVideo | undefined }) {
  const [playbackFailed, setPlaybackFailed] = useState(false);
  const [experiment, setExperiment] = useState(false);

  return (
    <main className="video-page">
      <a className="back-link" href="?">Voltar</a>
      <h1>{video ? video.title : 'Vídeo não encontrado'}</h1>
      {video ? (
        <>
          {!experiment && <video
            className="video-player"
            aria-label={video.title}
            controls
            playsInline
            preload="none"
            poster={video.posterUrl ?? undefined}
            src={video.manifestUrl}
            onError={() => setPlaybackFailed(true)}
          />}
          {!experiment && playbackFailed && <p role="status">Não foi possível reproduzir o vídeo neste navegador.</p>}
          {experiment ? <ExperimentPanel key={video.id} video={video} /> : (
            <p><button onClick={() => setExperiment(true)}>Abrir modo experimento</button></p>
          )}
        </>
      ) : (
        <p>O título solicitado não está disponível no catálogo.</p>
      )}
    </main>
  );
}
