import { useState } from 'react';
import { isPlayableVideo, type CatalogCollection } from '../contracts/catalog';

export function FeaturedCollections({ collections }: { collections: readonly CatalogCollection[] }) {
  const slides = collections.filter(collection => collection.id !== 'videos-variados').flatMap(collection => {
    const featuredId = collection.id === 'amazonia'
      ? 'amazonia-vista-do-alto'
      : undefined;
    const video = collection.videos.find(item => item.id === featuredId) ?? collection.videos[0];
    return video ? [{ collection, video }] : [];
  });
  const count = slides.length;
  const [{ index, previous }, setSlide] = useState({ index: 0, previous: 0 });
  const [rotating, setRotating] = useState(() => !window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const [focused, setFocused] = useState(false);

  const slide = slides[index];
  if (!slide) return null;
  const { collection, video } = slide;
  const previousPoster = slides[previous]?.video.posterUrl;

  function goTo(next: number) {
    setSlide({ index: (next + count) % count, previous: index });
  }

  return (
    <section className="featured-collections" aria-label="Coleções em destaque" aria-roledescription="carrossel"
      onFocus={event => setFocused(event.target.matches(':focus-visible'))}
      onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false); }}>
      <div className="forest-hero">
        <div className="hero-art" aria-hidden="true">
          {previous !== index && previousPoster && (
            <img className="hero-image" src={previousPoster} alt="" width={960} height={540} />
          )}
          {video.posterUrl && <img key={video.id} className={previous === index ? 'hero-image' : 'hero-image hero-image-reveal'} src={video.posterUrl} alt="" width={960} height={540} />}
        </div>
        <div className="hero-copy" aria-live={rotating && !focused ? 'off' : 'polite'}>
          <p className="eyebrow">Coleção {collection.title}</p>
          <h1 className="featured-title">{video.title}</h1>
          {video.description && <p className="hero-description">{video.description}</p>}
          {collection.id !== 'amazonia' && isPlayableVideo(video) ? (
            <a className="watch-link" href={`?video=${encodeURIComponent(video.id)}`}>
              <span aria-hidden="true">▶</span> Assistir
            </a>
          ) : (
            <a className="watch-link" href={`#collection-${collection.id}`}>Ver coleção</a>
          )}
        </div>
        {count > 1 && <div className="featured-footer">
          <div className="featured-controls" role="group" aria-label="Controles do carrossel">
            <span>{index + 1} / {count}</span>
            <button type="button" aria-label="Coleção anterior" onClick={() => goTo(index - 1)}>←</button>
            <button type="button" aria-label="Próxima coleção" onClick={() => goTo(index + 1)}>→</button>
          </div>
          <button type="button" className="featured-timer"
            aria-label={rotating ? 'Pausar troca automática' : 'Retomar troca automática'}
            title={rotating ? 'Pausar troca automática' : 'Retomar troca automática'}
            onClick={() => setRotating(current => !current)}>
            <span className="featured-progress" aria-hidden="true">
              <span key={index} style={{ animationPlayState: rotating && !focused ? 'running' : 'paused' }}
                onAnimationEnd={() => goTo(index + 1)} />
            </span>
          </button>
        </div>}
      </div>
    </section>
  );
}
