// Small shared helpers for content pages.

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

// Serve images resized and as WebP through Netlify Image CDN, from this site's own domain.
// Only hosts allowed in netlify.toml [images] can go through it; anything else is left as is.
const CDN_HOSTS = ['i.ibb.co', 'firebasestorage.googleapis.com'];

export function optimizedImage(url: string | undefined, width: number) {
  if (!url || import.meta.env.DEV) return url;
  let allowed = url.startsWith('/') && !url.startsWith('//');
  if (!allowed) {
    try {
      allowed = CDN_HOSTS.includes(new URL(url).hostname);
    } catch {
      return url;
    }
  }
  return allowed ? `/.netlify/images?url=${encodeURIComponent(url)}&w=${width}&fm=webp` : url;
}
