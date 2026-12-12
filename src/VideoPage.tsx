import { useState } from 'react';
import type { CatalogVideo } from './contracts/catalog';
import { isPlayableVideo } from './contracts/catalog';
import { ExperimentPanel } from './telemetry/ExperimentPanel';
import { VideoPlayer } from './player/VideoPlayer';
import { ThemeToggle } from './components/ThemeToggle';
import type { Theme } from './components/ThemeToggle';

export function VideoPage({ video, theme, onToggleTheme }: {
  video: CatalogVideo | undefined;
  theme: Theme;
  onToggleTheme: () => void;
}) {
  const [experiment, setExperiment] = useState(false);

  return (
    <>
    <header className="site-header video-header">
      <a className="brand" href="?">Samurai</a>
      <ThemeToggle theme={theme} onToggle={onToggleTheme} />
    </header>
    <main className="video-page">
      <nav aria-label="Retorno ao catálogo">
        <a className="back-link" href="?"><span aria-hidden="true">←</span> Voltar</a>
      </nav>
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
