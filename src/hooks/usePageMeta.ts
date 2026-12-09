import { useEffect } from 'react';

const SITE = 'HP Fan Club LK';
const DEFAULT_TITLE = document.title;
const DEFAULT_DESCRIPTION =
  document.querySelector('meta[name="description"]')?.getAttribute('content') || '';

// First `max` characters on one line, without cutting an emoji in half.
function summary(text: string, max: number) {
  const chars = Array.from(text.replace(/\s+/g, ' ').trim());
  return chars.length > max ? chars.slice(0, max - 1).join('') + '…' : chars.join('');
}

function setDescription(value: string) {
  document.querySelector('meta[name="description"]')?.setAttribute('content', value);
}

// Sets the browser tab title and meta description for the current page.
// (Link previews for theories and blogs are filled in on the server by netlify/edge-functions/og.ts.)
export function usePageMeta(title?: string, description?: string) {
  useEffect(() => {
    if (!title) return;
    document.title = `${title} | ${SITE}`;
    setDescription(description ? summary(description, 160) : DEFAULT_DESCRIPTION);
    return () => {
      document.title = DEFAULT_TITLE;
      setDescription(DEFAULT_DESCRIPTION);
    };
  }, [title, description]);
}
