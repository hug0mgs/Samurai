import type { CatalogVideo } from '../contracts/catalog';
import { CatalogItem } from './CatalogItem';

export function CatalogList({ videos }: { videos: readonly CatalogVideo[] }) {
  return (
    <section aria-labelledby="catalog-heading">
      <h2 id="catalog-heading">Catálogo</h2>
      {videos.length === 0 && <p>Nenhum vídeo encontrado.</p>}
      <ul className="catalog-list">
        {videos.map((video) => (
          <CatalogItem key={video.id} video={video} />
        ))}
      </ul>
    </section>
  );
}
