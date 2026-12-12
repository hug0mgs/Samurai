import type { CatalogVideo } from '../contracts/catalog';
import { isPlayableVideo } from '../contracts/catalog';

export function CatalogItem({ video }: { video: CatalogVideo }) {
  const playable = isPlayableVideo(video);
  return (
    <li className="catalog-item">
      <a href={`?video=${encodeURIComponent(video.id)}`} aria-label={playable ? `Assistir a ${video.title}` : `${video.title} — em breve`}>
        {video.posterUrl && <img src={video.posterUrl} alt="" width={960} height={540} decoding="async" />}
        <div className="catalog-card-copy">
          <h4>{video.title}</h4>
          {video.description && <p>{video.description}</p>}
          {!playable && <span className="eyebrow">Em breve</span>}
        </div>
      </a>
    </li>
  );
}
