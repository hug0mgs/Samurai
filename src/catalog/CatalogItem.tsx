import type { CatalogVideo } from '../contracts/catalog';

export function CatalogItem({ video }: { video: CatalogVideo }) {
  return (
    <li className="catalog-item">
      <a href={`?video=${encodeURIComponent(video.id)}`} aria-label={`Assistir a ${video.title}`}>
        {video.posterUrl && <img src={video.posterUrl} alt="" width={960} height={540} decoding="async" />}
        <h3>{video.title}</h3>
      </a>
    </li>
  );
}
