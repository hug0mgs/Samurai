import { useState } from 'react';
import type { CatalogVideo } from './contracts/catalog';
import { ExperimentPanel } from './telemetry/ExperimentPanel';
import { VideoPlayer } from './player/VideoPlayer';

export function VideoPage({ video }: { video: CatalogVideo | undefined }) {
  const [experiment, setExperiment] = useState(false);

  return (
    <main className="video-page">
      <a className="back-link" href="?">Voltar</a>
      {!experiment && <h1>{video ? video.title : 'Vídeo não encontrado'}</h1>}
      {video ? (
        <>
          {!experiment && <VideoPlayer key={video.id} video={video} />}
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
