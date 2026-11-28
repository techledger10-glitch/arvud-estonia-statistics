import { pageHead, emptyState } from '../kit.js';
import { escapeHtml } from '../ui.js';

export function notFound(path) {
  return {
    title: 'Page not found',
    html: `
      ${pageHead('404', 'Page not found', `No route matches “${escapeHtml(path)}”. The nine pages are listed in the navigation above, and every indicator has a page at #/indicator/<code>.`)}
      ${emptyState('404 — nothing at this address', 'The address does not match a page of Arvud. Start from the overview or the full indicator catalogue.')}
    `,
  };
}
