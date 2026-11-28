import { escapeHtml } from './ui.js';
import { axisValue, compact } from './format.js';
import { points, sliceFrom, latest, extent } from './series.js';

const W = 720;
const H = 240;
const PAD = { top: 18, right: 96, bottom: 34, left: 48 };
const COLORS = ['#2f7fb5', '#1b5f8c', '#c0762a', '#2f8a5f', '#6b7f96', '#8a5aa0'];

function scale(pointsData, range) {
  const innerW = W - PAD.left - PAD.right;
  const innerH = H - PAD.top - PAD.bottom;
  const years = pointsData.map(([year]) => year);
  const minYear = Math.min(...years);
  const maxYear = Math.max(...years);
  const values = pointsData.map(([, value]) => value);
  let min = Math.min(...values, range?.min ?? Infinity);
  let max = Math.max(...values, range?.max ?? -Infinity);
  if (range?.includeZero || min > 0 && min / max < 0.18) min = Math.min(min, 0);
  if (!Number.isFinite(min) || !Number.isFinite(max)) return null;
  if (min === max) {
    min -= Math.max(Math.abs(min) * 0.1, 1);
    max += Math.max(Math.abs(max) * 0.1, 1);
  }
  const pad = (max - min) * 0.08;
  const yMin = min === 0 || range?.includeZero ? min : Math.min(min, 0) === 0 ? 0 : min - pad;
  const yMax = max + pad;
  return {
    x: (year) => PAD.left + (maxYear === minYear ? 0.5 : (year - minYear) / (maxYear - minYear)) * innerW,
    y: (value) => PAD.top + innerH - ((value - yMin) / (yMax - yMin)) * innerH,
    yMin,
    yMax,
    minYear,
    maxYear,
  };
}

function ticks(min, max, count = 4) {
  if (!Number.isFinite(min) || !Number.isFinite(max)) return [];
  const span = max - min;
  const step = span / count;
  return Array.from({ length: count + 1 }, (_, index) => min + step * index);
}

function niceTicks(min, max, count = 4) {
  const span = max - min || 1;
  const rough = span / count;
  const magnitude = 10 ** Math.floor(Math.log10(rough));
  const residual = rough / magnitude;
  const step = (residual >= 5 ? 5 : residual >= 2 ? 2 : 1) * magnitude;
  const start = Math.ceil(min / step) * step;
  const values = [];
  for (let value = start; value <= max + step * 0.001; value += step) values.push(Number(value.toFixed(10)));
  return values;
}

function svgOpen(title) {
  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-labelledby="chart-title" preserveAspectRatio="xMidYMid meet"><title id="chart-title">${escapeHtml(title)}</title>`;
}

function frame(s, title, unit, endLabels = []) {
  const zero = s.y(0);
  const zeroLine = s.yMin < 0 && s.yMax > 0 ? `<line class="axis-zero" x1="${PAD.left}" x2="${W - PAD.right}" y1="${zero}" y2="${zero}" />` : '';
  const yTicks = niceTicks(s.yMin, s.yMax, 4).map((value) => `<g class="tick"><line x1="${PAD.left - 5}" x2="${PAD.left}" y1="${s.y(value)}" y2="${s.y(value)}" /><text x="${PAD.left - 9}" y="${s.y(value) + 3.5}" text-anchor="end">${escapeHtml(axisValue(value))}</text></g>`).join('');
  const firstTick = s.minYear;
  const lastTick = s.maxYear;
  const midTick = Math.round((firstTick + lastTick) / 2);
  const xTicks = [firstTick, midTick, lastTick].filter((year, index, all) => all.indexOf(year) === index).map((year) => `<g class="tick"><line x1="${s.x(year)}" x2="${s.x(year)}" y1="${H - PAD.bottom}" y2="${H - PAD.bottom + 5}" /><text x="${s.x(year)}" y="${H - PAD.bottom + 20}" text-anchor="middle">${year}</text></g>`).join('');
  const endText = endLabels.map((label, index) => `<text class="end-label series-${index}" x="${W - PAD.right + 8}" y="${label.y + 4}">${escapeHtml(label.text)}</text>`).join('');
  return `${svgOpen(title)}<g class="grid">${niceTicks(s.yMin, s.yMax, 4).map((value) => `<line class="grid-line" x1="${PAD.left}" x2="${W - PAD.right}" y1="${s.y(value)}" y2="${s.y(value)}" />`).join('')}</g>${zeroLine}${yTicks}${xTicks}${endText}`;
}

export function lineChart(indicator, options = {}) {
  const all = options.points ?? points(indicator);
  if (!all.length) return emptyChart(indicator.label);
  const s = scale(all, { includeZero: options.includeZero });
  if (!s) return emptyChart(indicator.label);
  const path = all.map(([year, value], index) => `${index ? 'L' : 'M'}${s.x(year).toFixed(2)},${s.y(value).toFixed(2)}`).join(' ');
  const area = `${path}L${s.x(s.maxYear).toFixed(2)},${s.y(Math.max(0, s.yMin)).toFixed(2)}L${s.x(s.minYear).toFixed(2)},${s.y(Math.max(0, s.yMin)).toFixed(2)}Z`;
  const last = latest(indicator);
  const dots = all.slice(-1).map(([year, value]) => `<circle class="point" cx="${s.x(year)}" cy="${s.y(value)}" r="3.5" />`).join('');
  return `${frame(s, indicator.label, indicator.unit, last ? [{ y: s.y(last.value), text: formatEnd(last.value, indicator.decimals) }] : [])}
    <path class="area" d="${area}" /><path class="line series-0" d="${path}" />${dots}</svg>`;
}

export function barsChart(indicator, options = {}) {
  const all = options.points ?? points(indicator);
  if (!all.length) return emptyChart(indicator.label);
  const negative = all.some(([, value]) => value < 0);
  const s = scale(all, { includeZero: negative });
  if (!s) return emptyChart(indicator.label);
  const slot = (W - PAD.left - PAD.right) / all.length;
  const zero = s.y(0);
  const bars = all.map(([year, value], index) => {
    const x = PAD.left + slot * index + slot * 0.12;
    const width = slot * 0.76;
    const y = value >= 0 ? s.y(value) : zero;
    const height = Math.max(1.5, Math.abs(s.y(value) - zero));
    return `<rect class="bar ${value < 0 ? 'negative' : ''}" x="${x.toFixed(2)}" y="${y.toFixed(2)}" width="${width.toFixed(2)}" height="${height.toFixed(2)}"><title>${year}: ${formatEnd(value, indicator.decimals)}</title></rect>`;
  }).join('');
  const last = latest(indicator);
  return `${frame(s, indicator.label, indicator.unit, last ? [{ y: s.y(last.value), text: formatEnd(last.value, indicator.decimals) }] : [])}
    ${bars}</svg>`;
}

export function multiLineChart(items, options = {}) {
  const prepared = items.map((item, index) => ({ ...item, color: COLORS[index % COLORS.length], all: points(item.indicator).filter(([year]) => year >= (options.from ?? 1995)) })).filter((item) => item.all.length);
  if (!prepared.length) return emptyChart(options.title ?? 'Comparison');
  const allPoints = prepared.flatMap((item) => item.all);
  const s = scale(allPoints);
  if (!s) return emptyChart(options.title ?? 'Comparison');
  const lines = prepared.map((item, index) => {
    const path = item.all.map(([year, value], pointIndex) => `${pointIndex ? 'L' : 'M'}${s.x(year).toFixed(2)},${s.y(value).toFixed(2)}`).join(' ');
    const last = item.all.at(-1);
    return `<path class="line series-${index}" stroke="${item.color}" d="${path}" /><circle class="point" stroke="${item.color}" cx="${s.x(last[0])}" cy="${s.y(last[1])}" r="3" />`;
  }).join('');
  const labels = prepared.map((item) => {
    const last = item.all.at(-1);
    return { y: s.y(last[1]), text: `${item.name} ${formatEnd(last[1], item.indicator.decimals)}`, color: item.color };
  }).sort((a, b) => a.y - b.y).map((label, index, sorted) => {
    if (index > 0) label.y = Math.max(label.y, sorted[index - 1].y + 14);
    return label;
  });
  const endText = labels.map((label) => `<text class="end-label" fill="${label.color}" x="${W - PAD.right + 8}" y="${label.y + 4}">${escapeHtml(label.text)}</text>`).join('');
  return `${frame(s, options.title ?? 'Comparison', '', [])}${lines}${endText}</svg>`;
}

export function partToWholeChart(indicator, options = {}) {
  const all = options.points ?? points(indicator);
  if (!all.length) return emptyChart(indicator.label);
  const s = scale(all, { min: 0, max: 100, includeZero: true });
  if (!s) return emptyChart(indicator.label);
  const slot = (W - PAD.left - PAD.right) / all.length;
  const bars = all.map(([year, value], index) => {
    const x = PAD.left + slot * index + slot * 0.1;
    const width = slot * 0.8;
    return `<rect class="bar stacked" x="${x.toFixed(2)}" y="${s.y(value).toFixed(2)}" width="${width.toFixed(2)}" height="${(s.y(0) - s.y(value)).toFixed(2)}"><title>${year}: ${formatEnd(value, indicator.decimals)}%</title></rect>`;
  }).join('');
  return `${frame(s, indicator.label, indicator.unit)}${bars}</svg>`;
}

export function rangeFor(indicator, range) {
  const all = points(indicator);
  const last = all.at(-1)?.[0] ?? 2025;
  if (range === '20') return sliceFrom(indicator, last - 19);
  if (range === '10') return sliceFrom(indicator, last - 9);
  return all;
}

function formatEnd(value, digits) {
  if (Math.abs(value) >= 1e5) return compact(value, 1);
  return new Intl.NumberFormat('en-GB', { maximumFractionDigits: digits }).format(value);
}

function emptyChart(label) {
  return `${svgOpen(`${label}: no data`)}<text class="empty" x="${W / 2}" y="${H / 2}">No readings on file</text></svg>`;
}

export function drawInto(container, svg) {
  container.innerHTML = svg;
  return container.firstElementChild;
}

export { W, H, extent };
