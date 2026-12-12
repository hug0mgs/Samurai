import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { catalog, findVideo } from './catalog/catalog';
import { CatalogList } from './catalog/CatalogList';
import { FeaturedCollections } from './catalog/FeaturedCollections';
import { ThemeToggle } from './components/ThemeToggle';
import type { Theme } from './components/ThemeToggle';

const VideoPage = lazy(() => import('./VideoPage').then(module => ({ default: module.VideoPage })));

export function App() {
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState('');
  const searchButton = useRef<HTMLButtonElement>(null);
  const [theme, setTheme] = useState<Theme>(() => document.documentElement.dataset.theme === 'light' ? 'light' : 'dark');
  const videoId = new URLSearchParams(window.location.search).get('video');

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try { localStorage.setItem('samurai-theme', theme); } catch { /* The theme still works without browser storage. */ }
  }, [theme]);

  function toggleTheme() {
    setTheme(current => current === 'light' ? 'dark' : 'light');
  }

  if (videoId !== null) {
    return <Suspense fallback={<main className="video-page"><p role="status">Carregando vídeo…</p></main>}>
      <VideoPage video={findVideo(videoId)} theme={theme} onToggleTheme={toggleTheme} />
    </Suspense>;
  }

  const normalize = (value: string) => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('pt-BR');
  const search = normalize(query.trim());
  const collections = catalog.map(collection => ({
    ...collection,
    videos: collection.videos.filter(video => normalize(video.title).includes(search)),
  })).filter(collection => !search || collection.videos.length > 0);

  function closeSearch() {
    setSearchOpen(false);
    setQuery('');
    searchButton.current?.focus();
  }

  return (
    <>
      <header className="site-header">
        <a className="brand" href="?">Samurai</a>
        <nav className="site-nav" aria-label="Navegação principal">
          <a href="?" aria-current="page">Início</a>
          <a href="#catalog-heading">Coleções</a>
        </nav>
        <div className="header-actions">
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
          <ThemeToggle theme={theme} onToggle={toggleTheme} />
        </div>
      </header>

      <main className="home">
        {!search && <FeaturedCollections collections={catalog} />}
        <section className="catalog-section" aria-labelledby="catalog-heading">
          <h2 id="catalog-heading" className="eyebrow">{search ? 'Resultados da busca' : 'Coleções'}</h2>
          {collections.length === 0 && <p role="status">Nenhum vídeo encontrado.</p>}
          {collections.map(collection => (
            <CatalogList key={collection.id} collection={collection} />
          ))}
        </section>
      </main>
    </>
  );
}
