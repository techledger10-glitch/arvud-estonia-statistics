import { mount, navHtml } from './router.js';
import { bindChartCard } from './kit.js';
import { bindCatalogue } from './pages/indicators.js';
import { bindCompare } from './pages/compare.js';
import { bindDetail } from './pages/detail.js';
import { downloadCsv, csvFileName } from './ui.js';
import { points } from './series.js';
import { indicatorOrNull } from './kit.js';

export function bindPage(root, page) {
  root.querySelectorAll('[data-chart-card]').forEach(bindChartCard);
  if (page.bind === 'catalogue') bindCatalogue(root);
  if (page.bind === 'compare') bindCompare(root);
  if (page.bind === 'detail') bindDetail(root, page.code);
  root.querySelectorAll('[data-csv]').forEach((button) => {
    button.addEventListener('click', () => {
      const indicator = indicatorOrNull(button.dataset.csv);
      if (!indicator) return;
      downloadCsv(csvFileName('arvud', indicator.code), ['year', indicator.code, indicator.label, indicator.unit], points(indicator).map(([year, value]) => [year, value == null ? '' : value, indicator.label, indicator.unit]));
    });
  });
}

export function injectChrome() {
  document.querySelector('#nav-slot').innerHTML = navHtml();
  document.querySelector('#footer-nav').innerHTML = `<p class="kicker">Pages</p><ul class="footer-nav">${Array.from(document.querySelectorAll('.site-nav a')).map((link) => `<li><a href="${link.getAttribute('href')}">${link.textContent}</a></li>`).join('')}</ul>`;
}

mount();
