import { useState } from 'react';
import type { CatalogVideo } from './contracts/catalog';
import { ExperimentPanel } from './telemetry/ExperimentPanel';
import { VideoPlayer } from './player/VideoPlayer';

export function VideoPage({ video }: { video: CatalogVideo | undefined }) {
  const [experiment, setExperiment] = useState(false);

  return (
    <>
    <header className="site-header">
      <a className="brand" href="?">Laboratório de Streaming</a>
      <a className="back-link" href="?">← Voltar ao catálogo</a>
    </header>
    <main className="video-page">
      <h1>{video ? video.title : 'Vídeo não encontrado'}</h1>
      {video ? (
        <>
          <div className="view-switch" role="group" aria-label="Modo de reprodução">
            <button aria-pressed={!experiment} onClick={() => setExperiment(false)}>Assistir</button>
            <button aria-pressed={experiment} onClick={() => setExperiment(true)}>Modo experimento</button>
          </div>
          {experiment
            ? <ExperimentPanel key={video.id} video={video} />
            : <VideoPlayer key={video.id} video={video} />}
        </>
      ) : (
        <p>O título solicitado não está disponível no catálogo.</p>
      )}
    </main>
    </>
  );
}
