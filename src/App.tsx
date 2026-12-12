import { lazy, Suspense, useRef, useState } from 'react';
import { catalog } from './catalog/catalog';
import { CatalogList } from './catalog/CatalogList';

const VideoPage = lazy(() => import('./VideoPage').then(module => ({ default: module.VideoPage })));

export function App() {
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState('');
  const searchButton = useRef<HTMLButtonElement>(null);
  const videoId = new URLSearchParams(window.location.search).get('video');

  if (videoId !== null) {
    return <Suspense fallback={<main className="video-page"><p role="status">Carregando vídeo…</p></main>}>
      <VideoPage video={catalog.find((video) => video.id === videoId)} />
    </Suspense>;
  }

  const normalize = (value: string) => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('pt-BR');
  const search = normalize(query.trim());
  const videos = catalog.filter(video => normalize(video.title).includes(search));

  function closeSearch() {
    setSearchOpen(false);
    setQuery('');
    searchButton.current?.focus();
  }

  return (
    <>
      <header className="site-header">
        <a className="brand" href="?">Laboratório de Streaming</a>
        <form id="catalog-search" className={`catalog-search${searchOpen ? ' is-open' : ''}`} role="search" onSubmit={event => event.preventDefault()}>
          {searchOpen && <input
            id="video-search"
            type="search"
            aria-label="Pesquisar vídeos pelo nome"
            placeholder="Digite o nome do vídeo"
            value={query}
            autoFocus
            onChange={event => setQuery(event.target.value)}
            onKeyDown={event => { if (event.key === 'Escape') closeSearch(); }}
          />}
          <button
            className="search-toggle"
            ref={searchButton}
            type="button"
            aria-label={searchOpen ? 'Fechar pesquisa' : 'Pesquisar vídeos'}
            title={searchOpen ? 'Fechar pesquisa' : 'Pesquisar vídeos'}
            aria-expanded={searchOpen}
            aria-controls="catalog-search"
            onClick={() => searchOpen ? closeSearch() : setSearchOpen(true)}
          >
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <circle cx="10.5" cy="10.5" r="6.5" />
              <path d="m16 16 5 5" />
            </svg>
          </button>
        </form>
      </header>

      <main className="home">
        <section className="forest-hero" aria-labelledby="home-heading">
          <h1 id="home-heading">Por dentro da floresta</h1>
          {videos[0] && <a className="watch-link" href={`?video=${encodeURIComponent(videos[0].id)}`}>
            <span aria-hidden="true">▶</span> Assistir
          </a>}
        </section>
        <CatalogList videos={videos} />
      </main>
    </>
  );
}
