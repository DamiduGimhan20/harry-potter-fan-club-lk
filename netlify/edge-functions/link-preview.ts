// Link previews for theory and blog pages.
// WhatsApp, Facebook, X, Telegram and search bots read the <meta> tags in the HTML
// without running JavaScript, so every page would otherwise preview as the home page.
// For those bots, this fills in the page's own title, description and image.
// Normal visitors get the page untouched, with no extra delay.

import { MIRRORED_IMAGES } from '../../src/data/mirroredImages.ts';

const MIRRORED = new Set(MIRRORED_IMAGES);
const PROJECT_ID = 'hp-fan-club-lk';
// Public web API key (the same one the site ships in src/firebase.ts). Reads are allowed by Firestore rules.
const API_KEY = 'AIzaSyAIr6yeCMrMMLswHRex_piykGzBTPN2LCg';
const BOTS = /bot|crawler|spider|facebookexternalhit|facebookcatalog|whatsapp|telegram|slack|discord|linkedin|pinterest|skype|embedly|vkshare|quora/i;

type FirestoreFields = Record<string, { stringValue?: string } | undefined>;

function escapeAttr(value: string) {
  return value.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

// First `max` characters on one line, without cutting an emoji in half.
function summary(text: string, max: number) {
  const chars = Array.from(text.replace(/\s+/g, ' ').trim());
  return chars.length > max ? chars.slice(0, max - 1).join('') + '…' : chars.join('');
}

function setMeta(html: string, attr: 'name' | 'property', key: string, value: string) {
  const tag = `<meta ${attr}="${key}" content="${escapeAttr(value)}" />`;
  const existing = new RegExp(`<meta\\s+${attr}="${key}"\\s+content="[^"]*"\\s*/?>`);
  return existing.test(html)
    ? html.replace(existing, () => tag)
    : html.replace('</head>', () => `  ${tag}\n</head>`);
}

// 1200x630 JPEG is what WhatsApp and Facebook display best.
// The site's own images (and ImgBB images mirrored into it) go through Netlify Image CDN;
// other uploads through wsrv.nl, because ImgBB blocks Netlify's image CDN.
function previewImage(origin: string, original: string) {
  const imageUrl = MIRRORED.has(original) ? `/images/uploads${new URL(original).pathname}` : original;
  if (/^https?:\/\//.test(imageUrl)) {
    return `https://wsrv.nl/?url=${encodeURIComponent(imageUrl)}&w=1200&h=630&fit=cover&output=jpg&q=80`;
  }
  if (imageUrl.startsWith('/') && !imageUrl.startsWith('//')) {
    return `${origin}/.netlify/images?url=${encodeURIComponent(imageUrl)}&w=1200&h=630&fit=cover&fm=jpg&q=80`;
  }
  return `${origin}/og-image.jpg`;
}

export default async function linkPreview(request: Request, context: { next: () => Promise<Response> }) {
  const response = await context.next();
  if (!BOTS.test(request.headers.get('user-agent') || '')) return response;
  if (!(response.headers.get('content-type') || '').includes('text/html')) return response;

  const url = new URL(request.url);
  const match = url.pathname.match(/^\/(theories|blog)\/([^/]+)\/?$/);
  if (!match) return response;

  let fields: FirestoreFields;
  try {
    const collection = match[1] === 'theories' ? 'theories' : 'blogs';
    const id = encodeURIComponent(decodeURIComponent(match[2]));
    const res = await fetch(
      `https://firestore.googleapis.com/v1/projects/${PROJECT_ID}/databases/(default)/documents/${collection}/${id}?key=${API_KEY}`,
      { signal: AbortSignal.timeout(2000) }
    );
    if (!res.ok) return response;
    fields = (await res.json()).fields || {};
  } catch {
    return response;
  }

  const text = (key: string) => fields[key]?.stringValue || '';
  const title = text('title');
  if (!title) return response;

  const fullTitle = `${title} | HP Fan Club LK`;
  const description = summary(text('content'), 200);
  const image = previewImage(url.origin, text('imageUrl'));
  const pageUrl = `${url.origin}${url.pathname}`;

  let html = await response.text();
  html = html.replace(/<title>[^<]*<\/title>/, () => `<title>${escapeAttr(fullTitle)}</title>`);
  html = setMeta(html, 'name', 'description', description);
  html = setMeta(html, 'property', 'og:type', 'article');
  html = setMeta(html, 'property', 'og:title', fullTitle);
  html = setMeta(html, 'property', 'og:description', description);
  html = setMeta(html, 'property', 'og:image', image);
  html = setMeta(html, 'property', 'og:url', pageUrl);
  html = setMeta(html, 'name', 'twitter:title', fullTitle);
  html = setMeta(html, 'name', 'twitter:description', description);
  html = setMeta(html, 'name', 'twitter:image', image);

  const headers = new Headers(response.headers);
  headers.delete('content-length');
  headers.delete('etag');
  return new Response(html, { status: response.status, headers });
}

export const config = { path: ['/theories/*', '/blog/*'] };
