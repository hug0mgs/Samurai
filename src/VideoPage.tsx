import { useState } from 'react';
import type { CatalogVideo } from './contracts/catalog';

export function VideoPage({ video }: { video: CatalogVideo | undefined }) {
  const [playbackFailed, setPlaybackFailed] = useState(false);

  return (
    <main>
      <a className="back-link" href="?">Voltar ao catálogo</a>
      <h1>{video ? video.title : 'Vídeo não encontrado'}</h1>
      {video ? (
        <>
          <video
            className="video-player"
            aria-label={video.title}
            controls
            playsInline
            preload="none"
            poster={video.posterUrl ?? undefined}
            src={video.manifestUrl}
            onError={() => setPlaybackFailed(true)}
          />
          {playbackFailed && <p role="status">Não foi possível reproduzir o vídeo neste navegador.</p>}
        </>
      ) : (
        <p>O título solicitado não está disponível no catálogo.</p>
      )}
    </main>
  );
}
