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
      <header className="home-header">
        <h1>Samurai</h1>
        <p>Laboratório de Streaming</p>
      </header>

      <CatalogList videos={catalog} />
    </main>
  );
}
