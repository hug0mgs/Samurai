export interface CatalogCollection {
  readonly id: string;
  readonly title: string;
  readonly videos: readonly CatalogVideo[];
}

export interface CatalogVideo {
  readonly id: string;
  readonly legacyId?: string;
  readonly title: string;
  readonly description?: string;
  readonly posterUrl: string | null;
  readonly manifestUrl: string | null;
}

export type PlayableCatalogVideo = CatalogVideo & { readonly manifestUrl: string };

export function isPlayableVideo(video: CatalogVideo): video is PlayableCatalogVideo {
  return Boolean(video.manifestUrl?.trim());
}
