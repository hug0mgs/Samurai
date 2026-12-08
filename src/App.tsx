import { catalog } from './catalog/catalog';
import { CatalogList } from './catalog/CatalogList';
import { VideoPage } from './VideoPage';

export function App() {
  const videoId = new URLSearchParams(window.location.search).get('video');

  if (videoId !== null) {
    return <VideoPage video={catalog.find((video) => video.id === videoId)} />;
  }

  return (
    <main>
      <header>
        <p>Samurai</p>
        <h1>Laboratório de Streaming</h1>
      </header>

      <CatalogList videos={catalog} />
    </main>
  );
}
