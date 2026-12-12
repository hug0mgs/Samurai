import { useState } from 'react';
import type { CatalogVideo } from './contracts/catalog';
import { isPlayableVideo } from './contracts/catalog';
import { ExperimentPanel } from './telemetry/ExperimentPanel';
import { VideoPlayer } from './player/VideoPlayer';

export function VideoPage({ video }: { video: CatalogVideo | undefined }) {
  const [experiment, setExperiment] = useState(false);

  return (
    <>
    <header className="site-header">
      <a className="brand" href="?">Samurai</a>
      <a className="back-link" href="?">← Voltar ao catálogo</a>
    </header>
    <main className="video-page">
      <h1>{video ? video.title : 'Vídeo não encontrado'}</h1>
      {video && isPlayableVideo(video) ? (
        <>
          <div className="view-switch" role="group" aria-label="Modo de reprodução">
            <button aria-pressed={!experiment} onClick={() => setExperiment(false)}>Assistir</button>
            <button aria-pressed={experiment} onClick={() => setExperiment(true)}>Modo experimento</button>
          </div>
          {experiment
            ? <ExperimentPanel key={video.id} video={video} />
            : <>
                <VideoPlayer key={video.id} video={video} />
                {video.description && <p className="video-description">{video.description}</p>}
              </>}
        </>
      ) : video ? (
        <>
          {video.posterUrl && <div className="video-player-shell">
            <img className="video-player" src={video.posterUrl} alt="" width={960} height={540} />
          </div>}
          <p className="video-description"><strong>Em breve.</strong> Este vídeo ainda está sendo preparado para reprodução.</p>
          {video.description && <p className="video-description">{video.description}</p>}
        </>
      ) : (
        <p>O título solicitado não está disponível no catálogo.</p>
      )}
    </main>
    </>
  );
}
