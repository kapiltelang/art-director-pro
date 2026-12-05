import { THUMB_IMAGES } from './imageManifest';

export type ThumbKind = 'style' | 'artist' | 'material' | 'preset' | 'ad';
const SETS = Object.fromEntries(Object.entries(THUMB_IMAGES).map(([k, ids]) => [k, new Set(ids)])) as Record<string, Set<string>>;

/**
 * Path of the AI sample thumbnail for an option, or undefined when there is none.
 * The single-file build is opened straight from a phone's file manager, so it has no thumbs/ folder
 * and keeps the hand-drawn SVG thumbnails instead.
 */
export function thumbImage(kind: ThumbKind, id: string): string | undefined {
  if (__SINGLE_FILE__) return undefined;
  return SETS[kind]?.has(id) ? `${import.meta.env.BASE_URL}thumbs/${kind}/${id}.webp` : undefined;
}

/** Attach `img` to every option that has a sample image. Mutates and returns the same array. */
export function withImages<T extends { id: string; img?: string }>(kind: ThumbKind, list: T[]): T[] {
  for (const o of list) o.img = thumbImage(kind, o.id);
  return list;
}
