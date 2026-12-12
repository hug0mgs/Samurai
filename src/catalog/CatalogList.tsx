import type { CatalogCollection } from '../contracts/catalog';
import { CatalogItem } from './CatalogItem';

export function CatalogList({ collection }: { collection: CatalogCollection }) {
  const headingId = `collection-${collection.id}`;
  return (
    <section className="catalog-collection" aria-labelledby={headingId}>
      <div className="catalog-heading">
        <h3 id={headingId} tabIndex={-1}>{collection.title}</h3>
      </div>
      <ul className="catalog-list">
        {collection.videos.map((video) => (
          <CatalogItem key={video.id} video={video} />
        ))}
      </ul>
    </section>
  );
}
