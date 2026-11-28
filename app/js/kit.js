import { escapeHtml, chip, arrow, directionTone, table, sourceLine, downloadButton } from './ui.js';
import { exact, valueWithUnit, changeFor, compact, percent } from './format.js';
import { latest, earliest, change, extent, points, yearsOnFile } from './series.js';
import { lineChart, barsChart, multiLineChart, rangeFor } from './charts.js';
import { RETRIEVED, INDICATORS } from './data.js';

export const TOPICS = {
  economy: 'Economy',
  environment: 'Environment',
  labour: 'Work',
  population: 'Population',
  society: 'Living',
};

export function sectionHead(kicker, title, lede = '') {
  return `<section class="section">
    <header class="section-head">
      <p class="kicker">${escapeHtml(kicker)}</p>
      <h2>${escapeHtml(title)}</h2>
      ${lede ? `<p class="lede">${lede}</p>` : ''}
    </header>`;
}

export function closeSection() {
  return '</section>';
}

export function pageHead(kicker, title, lede = '') {
  return `<header class="page-head">
    <p class="kicker">${escapeHtml(kicker)}</p>
    <h1>${escapeHtml(title)}</h1>
    ${lede ? `<p class="lede">${lede}</p>` : ''}
  </header>`;
}

export function tile(indicator) {
  const last = latest(indicator);
  const five = changeFor(indicator, change(indicator, 5));
  const tone = five ? directionTone(indicator, five) : '';
  return `<article class="tile">
    <a class="tile-main" href="#/indicator/${encodeURIComponent(indicator.code)}" aria-label="${escapeHtml(indicator.label)}">
      <p class="tile-label">${escapeHtml(indicator.label)}</p>
      <p class="tile-value">${last ? valueWithUnit(indicator, last.value, true) : '—'}</p>
      <p class="tile-meta">${last ? `<span class="year-chip">${last.year}</span> ${escapeHtml(indicator.unit)}` : 'No readings'}</p>
    </a>
    <p class="tile-change ${tone}">${five ? `${arrow(five.value > 0 ? 'up' : five.value < 0 ? 'down' : 'flat')} ${escapeHtml(five.text)} since ${five.from.year}` : 'No five-year comparison'}</p>
    <p class="tile-source">${escapeHtml(indicator.source)}</p>
  </article>`;
}

export function tiles(codes) {
  const items = codes.map((code) => indicatorOrNull(code)).filter(Boolean);
  return `<div class="tiles">${items.map(tile).join('')}</div>`;
}

export function indicatorOrNull(code) {
  return INDICATORS.find((item) => item.code === code) ?? null;
}

export function story(indicator, sentence) {
  return `<aside class="story"><p>${sentence}</p>${sourceLine(indicator)}</aside>`;
}

export function chartCard(indicator, options = {}) {
  const last = latest(indicator);
  const first = earliest(indicator);
  const range = extent(indicator);
  const isRate = indicator.unit.startsWith('%') || indicator.unit.includes('per 1,000') || indicator.unit === 'years' || indicator.unit.startsWith('index');
  const summary = isRate && last && range
    ? `${valueWithUnit(indicator, last.value)} in ${last.year}; over the file it moved between ${valueWithUnit(indicator, range.min.value)} (${range.min.year}) and ${valueWithUnit(indicator, range.max.value)} (${range.max.year}).`
    : first && last
      ? `${valueWithUnit(indicator, first.value)} in ${first.year} and ${valueWithUnit(indicator, last.value)} in ${last.year}.`
      : 'No readings on file.';
  const bars = options.bars ?? (indicator.code === 'SM.POP.NETM' || indicator.code === 'BX.KLT.DINV.WD.GD.ZS' || indicator.code === 'NY.GDP.MKTP.KD.ZG' || indicator.code === 'FP.CPI.TOTL.ZG' || indicator.code === 'SP.POP.GROW');
  const kind = bars ? 'bars' : 'line';
  return `<article class="chart-card" data-chart-card data-code="${escapeHtml(indicator.code)}" data-kind="${kind}">
    <header class="chart-head">
      <div>
        <h3><a href="#/indicator/${encodeURIComponent(indicator.code)}">${escapeHtml(indicator.label)}</a></h3>
        <p class="chart-unit">${escapeHtml(indicator.unit)} · ${escapeHtml(yearsOnFile(indicator))}</p>
      </div>
      <div class="chart-actions" role="group" aria-label="Chart range and view">
        <button type="button" class="chip-button active" data-range="all">Since ${first?.year ?? ''}</button>
        <button type="button" class="chip-button" data-range="20">Last 20 years</button>
        <button type="button" class="chip-button" data-range="10">Last 10 years</button>
        <button type="button" class="chip-button" data-table-toggle>Show as table</button>
      </div>
    </header>
    <p class="chart-summary">${escapeHtml(summary)}</p>
    <div class="chart-box" data-chart-box></div>
    <div class="readings hidden" data-readings></div>
    ${sourceLine(indicator)}
  </article>`;
}

export function bindChartCard(card) {
  const code = card.dataset.code;
  const indicator = indicatorOrNull(code);
  const box = card.querySelector('[data-chart-box]');
  if (!indicator || !box) return;
  const readings = card.querySelector('[data-readings]');
  const kind = card.dataset.kind;
  const render = (range) => {
    const all = rangeFor(indicator, range);
    box.innerHTML = kind === 'bars' ? barsChart(indicator, { points: all }) : lineChart(indicator, { points: all, includeZero: kind === 'bars' });
  };
  render('all');
  card.querySelectorAll('[data-range]').forEach((button) => {
    button.addEventListener('click', () => {
      card.querySelectorAll('[data-range]').forEach((item) => item.classList.toggle('active', item === button));
      render(button.dataset.range);
    });
  });
  const toggle = card.querySelector('[data-table-toggle]');
  toggle?.addEventListener('click', () => {
    if (!readings) return;
    const showingTable = !readings.classList.contains('hidden');
    readings.classList.toggle('hidden', showingTable);
    box.classList.toggle('hidden', !showingTable);
    toggle.textContent = showingTable ? 'Show as table' : 'Show as chart';
    if (!showingTable && !readings.dataset.built) {
      readings.dataset.built = '1';
      readings.innerHTML = readingsTable(indicator);
    }
  });
}

export function readingsTable(indicator, limit = 0) {
  const all = points(indicator).slice().reverse();
  const rows = (limit ? all.slice(0, limit) : all).map(([year, value]) => [
    String(year),
    valueWithUnit(indicator, value),
  ]);
  return table({ caption: `${indicator.label}, year and reading`, head: ['Year', indicator.unit], rows });
}

export function detailStats(indicator) {
  const last = latest(indicator);
  const changes = [5, 10, 20].map((years) => {
    const raw = change(indicator, years);
    return { years, ...changeFor(indicator, raw) };
  }).filter((item) => item.to);
  return `<div class="stat-grid">
    <div class="stat"><p class="stat-label">Latest reading</p><p class="stat-value">${last ? valueWithUnit(indicator, last.value) : '—'}</p><p class="stat-meta">${last ? last.year : ''} · ${escapeHtml(indicator.unit)}</p></div>
    ${changes.map((item) => `<div class="stat"><p class="stat-label">Change over ${item.years} years</p><p class="stat-value ${directionTone(indicator, item)}">${arrow(item.value > 0 ? 'up' : item.value < 0 ? 'down' : 'flat')} ${escapeHtml(item.text)}</p><p class="stat-meta">${item.from.year} to ${item.to.year}</p></div>`).join('')}
  </div>`;
}

export function related(indicator, count = 5) {
  const scored = INDICATORS.filter((item) => item.code !== indicator.code).map((item) => ({
    item,
    score: (item.topic === indicator.topic ? 3 : 0) + (item.unit === indicator.unit ? 2 : 0) + (item.source === indicator.source ? 1 : 0),
  })).sort((a, b) => b.score - a.score || a.item.label.localeCompare(b.item.label)).slice(0, count);
  return `<nav class="related" aria-label="Related indicators"><p class="kicker">Nearest other indicators</p><ul>${scored.map(({ item }) => `<li><a href="#/indicator/${encodeURIComponent(item.code)}">${escapeHtml(item.label)}</a> <span>${escapeHtml(item.code)}</span></li>`).join('')}</ul></nav>`;
}

export function retrievalNote() {
  return `<p class="retrieval">All figures retrieved from the World Bank World Development Indicators on ${escapeHtml(RETRIEVED)}.</p>`;
}

export function emptyState(title, text) {
  return `<section class="empty-state"><h2>${escapeHtml(title)}</h2><p>${escapeHtml(text)}</p></section>`;
}

export { exact, compact, percent, valueWithUnit, chip, table, sourceLine, downloadButton, latest, earliest, change, yearsOnFile, multiLineChart, lineChart, barsChart };
