import { useEffect, useRef, useState } from 'react';
import type { PlayableCatalogVideo } from '../contracts/catalog';
import { createPlaybackSession } from './session';
import type { PlaybackSession } from './session';

export function VideoPlayer({ video }: { video: PlayableCatalogVideo }) {
  const element = useRef<HTMLVideoElement>(null);
  const session = useRef<PlaybackSession | null>(null);
  const [active, setActive] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => () => session.current?.destroy(), []);

  function start() {
    session.current?.destroy();
    setMessage('');
    setActive(true);
    const playback = createPlaybackSession(element.current!, {
      manifestUrl: video.manifestUrl,
      selection: { mode: 'auto', quality: null },
      onError: (_status, reason) => {
        setMessage(reason);
        setActive(false);
      },
      onEnded: () => {
        playback.destroy();
        setActive(false);
      },
    });
    session.current = playback;
    playback.start();
  }

  return <>
    <div className="video-player-shell">
      <video
        ref={element}
        className="video-player"
        aria-label={video.title}
        controls={active}
        playsInline
        preload="none"
        poster={video.posterUrl ?? undefined}
      />
      {!active && <button
        className="video-start"
        onClick={start}
        aria-label={message ? 'Tentar novamente' : 'Assistir'}
        title={message ? 'Tentar novamente' : 'Assistir'}
      >
        <svg width="32" height="32" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <path d="M8 4v16l12-8z" />
        </svg>
      </button>}
    </div>
    {message && <div className="playback-error" role="alert">
      <strong>Não foi possível reproduzir o vídeo</strong>
      <p>{message}</p>
    </div>}
  </>;
}
