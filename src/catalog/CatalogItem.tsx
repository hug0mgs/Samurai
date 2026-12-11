import type { CatalogVideo } from '../contracts/catalog';

export function CatalogItem({ video }: { video: CatalogVideo }) {
  return (
    <li className="catalog-item">
      {video.posterUrl && (
        <img src={video.posterUrl} alt={`Capa de ${video.title}`} />
      )}
      <div className="catalog-item-content">
        <h3 title={video.title}>{video.title}</h3>
        <a
          className="watch-link"
          href={`?video=${encodeURIComponent(video.id)}`}
          aria-label={`Assistir a ${video.title}`}
        >
          Assistir
        </a>
      </div>
    </li>
  );
}
