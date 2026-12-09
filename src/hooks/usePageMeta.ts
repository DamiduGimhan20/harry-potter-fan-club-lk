import { useEffect } from 'react';

const SITE = 'HP Fan Club LK';
const DEFAULT_TITLE = document.title;
const DEFAULT_DESCRIPTION =
  document.querySelector('meta[name="description"]')?.getAttribute('content') || '';

function setDescription(value: string) {
  document.querySelector('meta[name="description"]')?.setAttribute('content', value);
}

// Sets the browser tab title and meta description for the current page.
// (Link previews for theories and blogs are filled in on the server by netlify/edge-functions/og.ts.)
export function usePageMeta(title?: string, description?: string) {
  useEffect(() => {
    if (!title) return;
    document.title = `${title} | ${SITE}`;
    setDescription(description ? description.replace(/\s+/g, ' ').trim().slice(0, 160) : DEFAULT_DESCRIPTION);
    return () => {
      document.title = DEFAULT_TITLE;
      setDescription(DEFAULT_DESCRIPTION);
    };
  }, [title, description]);
}
