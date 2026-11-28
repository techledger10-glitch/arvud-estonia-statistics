import { pageHead, sectionHead, closeSection, TOPICS, indicatorOrNull, retrievalNote } from '../kit.js';
import { escapeHtml, table, downloadCsv, csvFileName } from '../ui.js';
import { valueWithUnit, changeFor } from '../format.js';
import { latest, change, yearsOnFile } from '../series.js';
import { INDICATORS } from '../data.js';

const SORTS = [
  { value: 'topic', label: 'Topic, then label' },
  { value: 'label', label: 'Label A to Z' },
  { value: 'latest', label: 'Latest value, high to low' },
  { value: 'change', label: 'Five-year change, high to low' },
];

export function indicatorsPage() {
  const topicOptions = Object.entries(TOPICS).map(([value, label]) => `<option value="${value}">${escapeHtml(label)}</option>`).join('');
  const sortOptions = SORTS.map((item) => `<option value="${item.value}">${escapeHtml(item.label)}</option>`).join('');
  return {
    title: 'All indicators',
    bind: 'catalogue',
    html: `
      ${pageHead('Catalogue', 'All indicators', `${INDICATORS.length} series on file, each linked to its detail page and downloadable as CSV. Search by label, unit or code; filter by topic; sort the rows.`)}
      ${sectionHead('Browse', 'The whole catalogue', '')}
        <div class="catalogue-tools">
          <label class="visually-hidden" for="catalogue-search">Search indicators</label>
          <input id="catalogue-search" class="input" type="search" placeholder="Search label, unit or code" autocomplete="off">
          <label class="visually-hidden" for="catalogue-topic">Topic</label>
          <select id="catalogue-topic" class="select"><option value="">All topics</option>${topicOptions}</select>
          <label class="visually-hidden" for="catalogue-sort">Sort</label>
          <select id="catalogue-sort" class="select">${sortOptions}</select>
          <button type="button" class="button" id="catalogue-csv">Download catalogue as CSV</button>
        </div>
        <p class="count-line" id="catalogue-count" aria-live="polite"></p>
        <div id="catalogue-table"></div>
      ${closeSection()}
      ${retrievalNote()}
    `,
  };
}

export function bindCatalogue(root) {
  const search = root.querySelector('#catalogue-search');
  const topic = root.querySelector('#catalogue-topic');
  const sort = root.querySelector('#catalogue-sort');
  const count = root.querySelector('#catalogue-count');
  const target = root.querySelector('#catalogue-table');
  const render = () => {
    const query = search.value.trim().toLowerCase();
    const wanted = topic.value;
    let rows = INDICATORS.filter((indicator) => {
      if (wanted && indicator.topic !== wanted) return false;
      if (!query) return true;
      return `${indicator.label} ${indicator.unit} ${indicator.code} ${indicator.source}`.toLowerCase().includes(query);
    });
    const five = new Map(rows.map((indicator) => [indicator.code, changeFor(indicator, change(indicator, 5))]));
    if (sort.value === 'label') rows = rows.slice().sort((a, b) => a.label.localeCompare(b.label));
    if (sort.value === 'topic') rows = rows.slice().sort((a, b) => a.topic.localeCompare(b.topic) || a.label.localeCompare(b.label));
    if (sort.value === 'latest') rows = rows.slice().sort((a, b) => (latest(b)?.value ?? -Infinity) - (latest(a)?.value ?? -Infinity));
    if (sort.value === 'change') rows = rows.slice().sort((a, b) => ((five.get(b.code)?.ratio ?? -Infinity) - (five.get(a.code)?.ratio ?? -Infinity)));
    count.textContent = `${rows.length} of ${INDICATORS.length} indicators shown`;
    target.innerHTML = table({
      caption: 'Catalogue of all indicators',
      head: ['Indicator', 'Topic', 'Latest', 'Year', 'Change in 5 years', 'Unit', 'Code'],
      rows: rows.map((indicator) => {
        const last = latest(indicator);
        const c = five.get(indicator.code);
        return [
          `<a href="#/indicator/${encodeURIComponent(indicator.code)}">${escapeHtml(indicator.label)}</a>`,
          TOPICS[indicator.topic] ?? indicator.topic,
          last ? valueWithUnit(indicator, last.value) : '—',
          last ? String(last.year) : '—',
          c ? `<span class="nowrap">${escapeHtml(c.text)}</span>` : '—',
          escapeHtml(indicator.unit),
          `<span class="code">${escapeHtml(indicator.code)}</span>`,
        ];
      }),
    });
  };
  search.addEventListener('input', render);
  topic.addEventListener('change', render);
  sort.addEventListener('change', render);
  root.querySelector('#catalogue-csv').addEventListener('click', () => {
    const head = ['code', 'label', 'topic', 'unit', 'decimals', 'direction', 'latest_year', 'latest_value', 'years_on_file', 'source', 'definition'];
    const rows = INDICATORS.map((indicator) => {
      const last = latest(indicator);
      return [indicator.code, indicator.label, indicator.topic, indicator.unit, indicator.decimals, indicator.direction, last?.year ?? '', last?.value ?? '', yearsOnFile(indicator), indicator.source, indicator.definition];
    });
    downloadCsv(csvFileName('arvud', 'indicators'), head, rows);
  });
  render();
}
