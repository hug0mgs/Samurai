import type { CatalogCollection } from '../contracts/catalog';
import entries from './catalog.json';

export const catalog: readonly CatalogCollection[] = entries;
const videos = catalog.flatMap(collection => collection.videos);

export function findVideo(id: string) {
  return videos.find(video => video.id === id) ?? videos.find(video => video.legacyId === id);
}
