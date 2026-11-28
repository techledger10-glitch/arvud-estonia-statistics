import { pageHead, sectionHead, closeSection, indicatorOrNull, retrievalNote, TOPICS } from '../kit.js';
import { escapeHtml, table } from '../ui.js';
import { valueWithUnit, changeFor, signedChange, percent } from '../format.js';
import { latest, change, points } from '../series.js';
import { multiLineChart } from '../charts.js';
import { PEERS, PEER_NAMES, INDICATORS } from '../data.js';

const PEER_ORDER = ['LVA', 'LTU', 'FIN', 'SWE', 'EUU'];
const PEER_CODES = ['SP.POP.TOTL', 'NY.GDP.PCAP.CD', 'FP.CPI.TOTL.ZG', 'SL.UEM.TOTL.ZS', 'SP.DYN.LE00.IN', 'SH.XPD.CHEX.GD.ZS', 'SE.XPD.TOTL.GD.ZS', 'EN.GHG.CO2.PC.CE.AR5', 'SI.POV.GINI', 'IT.NET.USER.ZS'];

export function compare() {
  const options = PEER_CODES.map((code) => {
    const indicator = indicatorOrNull(code);
    return `<option value="${escapeHtml(code)}">${escapeHtml(indicator.label)} (${escapeHtml(indicator.unit)})</option>`;
  }).join('');
  return {
    title: 'Compare',
    bind: 'compare',
    html: `
      ${pageHead('Compare', 'Estonia against its neighbours', 'Latvia, Lithuania, Finland, Sweden and the European Union, on ten shared indicators. Where a country has no reading for the latest year, the table shows a dash.')}
      ${sectionHead('Picker', 'Choose an indicator', '')}
        <div class="picker-row">
          <label class="visually-hidden" for="compare-picker">Indicator</label>
          <select id="compare-picker" class="select">${options}</select>
          <div class="chart-actions" role="group" aria-label="Compare range">
            <button type="button" class="chip-button active" data-compare-range="all">Since 1995</button>
            <button type="button" class="chip-button" data-compare-range="20">Last 20 years</button>
            <button type="button" class="chip-button" data-compare-range="10">Last 10 years</button>
          </div>
        </div>
        <div class="chart-card compare-card">
          <header class="chart-head"><div><h3 id="compare-title"></h3><p class="chart-unit" id="compare-unit"></p></div></header>
          <p class="chart-summary" id="compare-summary"></p>
          <div class="chart-box" id="compare-chart"></div>
          <p class="source-line">Source: compilers named per series, via the World Bank · <span id="compare-code"></span></p>
        </div>
      ${closeSection()}
      ${sectionHead('Latest year', 'Table and ranking', '')}
        <div id="compare-table"></div>
      ${closeSection()}
      ${sectionHead('All ten', 'Estonia and its gap to the European Union', '')}
        <div id="compare-gap-table"></div>
      ${closeSection()}
      ${retrievalNote()}
    `,
  };
}

export function bindCompare(root) {
  const picker = root.querySelector('#compare-picker');
  const chartBox = root.querySelector('#compare-chart');
  let range = 'all';
  const render = () => {
    const code = picker.value;
    const indicator = indicatorOrNull(code);
    const from = range === '10' ? 2016 : range === '20' ? 2006 : 1995;
    const items = [{ name: 'Estonia', indicator, code: 'EST' }, ...PEER_ORDER.map((country) => ({
      name: PEER_NAMES[country],
      code: country,
      indicator: { ...indicator, series: PEERS[country][code] },
    }))];
    const filtered = items.map((item) => {
      const all = points({ series: item.indicator.series }).filter(([year]) => year >= from);
      return { ...item, indicator: { ...item.indicator, series: { from: all.at(0)?.[0] ?? from, values: all.map(([, value]) => value) } } };
    }).filter((item) => points(item.indicator).length);
    chartBox.innerHTML = multiLineChart(filtered, { from, title: `${indicator.label} by country` });
    root.querySelector('#compare-title').innerHTML = `<a href="#/indicator/${encodeURIComponent(code)}">${escapeHtml(indicator.label)}</a>`;
    root.querySelector('#compare-unit').textContent = `${indicator.unit} · ${indicator.topic ? TOPICS[indicator.topic] : ''}`;
    root.querySelector('#compare-code').textContent = code;
    const lastYear = Math.max(...filtered.flatMap((item) => points(item.indicator)).map(([year]) => year));
    const rows = [];
    for (const item of items) {
      const reading = points(item.indicator).filter(([year]) => year <= lastYear).at(-1);
      rows.push({ name: item.name, code: item.code, year: reading?.[0], value: reading?.[1] });
    }
    const withValue = rows.filter((row) => row.value != null).sort((a, b) => {
      const betterUp = indicator.direction === 'up';
      const betterDown = indicator.direction === 'down';
      return betterUp ? b.value - a.value : betterDown ? a.value - b.value : a.name.localeCompare(b.name);
    });
    root.querySelector('#compare-table').innerHTML = table({
      caption: `${indicator.label}, latest year by country`,
      head: ['Rank', 'Country', `${indicator.label} (${indicator.unit})`, 'Year', 'Change in 5 years'],
      rows: withValue.map((row, index) => [
        String(index + 1),
        `${row.name}${row.code === 'EST' ? ' · focus' : ''}`,
        valueWithUnit(indicator, row.value),
        String(row.year),
        (() => {
          const series = row.code === 'EST' ? indicator : { ...indicator, series: PEERS[row.code][code] };
          const c = changeFor(series, change(series, 5));
          return c ? c.text : '—';
        })(),
      ]),
    });
  };
  picker.addEventListener('change', render);
  root.querySelectorAll('[data-compare-range]').forEach((button) => button.addEventListener('click', () => {
    range = button.dataset.compareRange;
    root.querySelectorAll('[data-compare-range]').forEach((item) => item.classList.toggle('active', item === button));
    render();
  }));
  render();
  const gapRows = PEER_CODES.map((code) => {
    const indicator = indicatorOrNull(code);
    const est = latest(indicator);
    const eu = latest({ series: PEERS.EUU[code] });
    const gap = est && eu ? est.value - eu.value : null;
    const gapPct = est && eu && eu.value !== 0 ? (est.value - eu.value) / Math.abs(eu.value) * 100 : null;
    const isPoints = indicator.unit.startsWith('%') || indicator.unit === 'years' || indicator.unit.includes('per 1,000') || indicator.unit.startsWith('index');
    return [
      `<a href="#/indicator/${encodeURIComponent(code)}">${escapeHtml(indicator.label)}</a><br><span class="code">${escapeHtml(code)}</span>`,
      est ? `${valueWithUnit(indicator, est.value)} (${est.year})` : '—',
      eu ? `${valueWithUnit(indicator, eu.value)} (${eu.year})` : '— no EU aggregate on file',
      gap == null ? '—' : isPoints ? `${signedChange(gap, indicator.decimals)} pt` : `${signedChange(gapPct, 1)}%`,
    ];
  });
  root.querySelector('#compare-gap-table').innerHTML = table({
    caption: 'Ten indicators, Estonia latest reading, EU latest reading, and Estonia gap to the EU',
    head: ['Indicator', 'Estonia', 'European Union', 'Gap to EU'],
    rows: gapRows,
  });
}
