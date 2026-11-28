import { escapeHtml } from './ui.js';
import { overview } from './pages/overview.js';
import { population } from './pages/population.js';
import { economy } from './pages/economy.js';
import { labour } from './pages/labour.js';
import { society } from './pages/society.js';
import { environment } from './pages/environment.js';
import { compare } from './pages/compare.js';
import { indicatorsPage } from './pages/indicators.js';
import { sources } from './pages/sources.js';
import { indicatorDetail } from './pages/detail.js';
import { notFound } from './pages/notfound.js';
import { bindPage, injectChrome } from './main.js';

export const NAV = [
  { path: '#/', label: 'Overview' },
  { path: '#/population', label: 'Population' },
  { path: '#/economy', label: 'Economy' },
  { path: '#/labour', label: 'Work' },
  { path: '#/society', label: 'Living' },
  { path: '#/environment', label: 'Environment' },
  { path: '#/compare', label: 'Compare' },
  { path: '#/indicators', label: 'All indicators' },
  { path: '#/sources', label: 'Sources' },
];

const routes = [
  { pattern: /^\/?$/, render: overview },
  { pattern: /^\/population\/?$/, render: population },
  { pattern: /^\/economy\/?$/, render: economy },
  { pattern: /^\/labour\/?$/, render: labour },
  { pattern: /^\/society\/?$/, render: society },
  { pattern: /^\/environment\/?$/, render: environment },
  { pattern: /^\/compare\/?$/, render: compare },
  { pattern: /^\/indicators\/?$/, render: () => indicatorsPage() },
  { pattern: /^\/sources\/?$/, render: sources },
  { pattern: /^\/indicator\/([^/]+)\/?$/, render: indicatorDetail },
];

export function currentPath() {
  const hash = location.hash.replace(/^#/, '') || '/';
  return hash.startsWith('/') ? hash : `/${hash}`;
}

export function navigate() {
  const path = currentPath();
  const route = routes.find((entry) => entry.pattern.test(path));
  const app = document.querySelector('#app');
  const footer = document.querySelector('.site-footer');
  let page;
  try {
    if (path.startsWith('/indicator/')) {
      page = indicatorDetail(decodeURIComponent(path.slice('/indicator/'.length).replace(/\/$/, '')));
    } else if (!route) {
      page = notFound(path);
    } else {
      page = route.render();
    }
  } catch (error) {
    page = { title: 'Render error', html: `<section class="empty-state"><h1>Render error</h1><p>${escapeHtml(error.message)}</p></section>` };
    console.error(error);
  }
  document.title = `${page.title} · Arvud — Estonia in figures`;
  app.innerHTML = page.html;
  app.dataset.page = path.split('/')[1] || 'overview';
  document.querySelectorAll('.site-nav a').forEach((link) => {
    const target = link.getAttribute('href')?.slice(1) ?? '';
    link.classList.toggle('active', target === path || (target === '/' && path === '/'));
  });
  window.scrollTo({ top: 0, behavior: 'instant' });
  bindPage(app, page);
  if (footer) footer.classList.remove('hidden');
}

export function navHtml() {
  return `<nav class="site-nav" aria-label="Main"><ul>${NAV.map((item) => `<li><a href="${item.path}">${escapeHtml(item.label)}</a></li>`).join('')}</ul></nav>`;
}

export function mount() {
  injectChrome();
  window.addEventListener('hashchange', navigate);
  navigate();
}
