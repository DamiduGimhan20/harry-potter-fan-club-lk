// Small shared helpers for content pages.
import type { SyntheticEvent } from 'react';
import { MIRRORED_IMAGES } from '../data/mirroredImages';

// Newest first. Dates are stored as "YYYY-MM-DD" strings, so string order is date order.
export function byNewest<T extends { date?: string }>(a: T, b: T) {
  return (b.date || '').localeCompare(a.date || '');
}

// Remember likes in the browser so a reload doesn't allow liking again.
type LikeKind = 'theory' | 'blog' | 'spell';
const likeKey = (kind: LikeKind, id: string) => `hp:liked:${kind}:${id}`;

export function hasLiked(kind: LikeKind, id: string) {
  try {
    return localStorage.getItem(likeKey(kind, id)) === '1';
  } catch {
    return false;
  }
}

export function markLiked(kind: LikeKind, id: string) {
  try {
    localStorage.setItem(likeKey(kind, id), '1');
  } catch {
    // Private mode / storage full: the like still counts, it just isn't remembered.
  }
}

const mirrored = new Set(MIRRORED_IMAGES);

// ImgBB images copied into public/images/uploads by `npm run mirror-images` are served from the site.
function localCopy(url: string) {
  return mirrored.has(url) ? `/images/uploads${new URL(url).pathname}` : url;
}

// Serve images resized to the size they're shown at, as WebP.
// - The site's own images (/images/..., including mirrored uploads) go through Netlify Image CDN.
// - Other uploaded images go through wsrv.nl, because ImgBB blocks Netlify's image CDN.
// Pair with onError={imageFallback(url)} so any failure falls back to the original image.
export function optimizedImage(original: string | undefined, width: number) {
  if (!original) return original;
  const url = localCopy(original);
  if (import.meta.env.DEV) return url;
  if (url.startsWith('/') && !url.startsWith('//')) {
    return `/.netlify/images?url=${encodeURIComponent(url)}&w=${width}&fm=webp`;
  }
  if (/^https?:\/\//.test(url)) {
    return `https://wsrv.nl/?url=${encodeURIComponent(url)}&w=${width}&we&output=webp`;
  }
  return url;
}

export function imageFallback(original: string | undefined) {
  return (e: SyntheticEvent<HTMLImageElement>) => {
    const img = e.currentTarget;
    if (original && img.dataset.fallback !== '1') {
      img.dataset.fallback = '1';
      img.src = original;
    }
  };
}
