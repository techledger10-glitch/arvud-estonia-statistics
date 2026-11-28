import { INDICATORS } from './data.js';

export const CODES = Object.fromEntries(INDICATORS.map((indicator) => [indicator.code, indicator]));

export function pairs(series) {
  if (!series?.values?.length) return [];
  return series.values.map((value, yearOffset) => [series.from + yearOffset, value]);
}

export function points(indicator) {
  return pairs(indicator?.series);
}

export function earliest(indicatorOrSeries) {
  const all = pointsOf(indicatorOrSeries);
  return all.length ? { year: all[0][0], value: all[0][1] } : null;
}

export function latest(indicatorOrSeries) {
  const all = pointsOf(indicatorOrSeries);
  return all.length ? { year: all.at(-1)[0], value: all.at(-1)[1] } : null;
}

export function atOrBefore(indicatorOrSeries, year) {
  const all = pointsOf(indicatorOrSeries);
  for (let index = all.length - 1; index >= 0; index -= 1) {
    if (all[index][0] <= year) return { year: all[index][0], value: all[index][1] };
  }
  return null;
}

export function atYear(indicatorOrSeries, year) {
  const found = pointsOf(indicatorOrSeries).find(([pointYear]) => pointYear === year);
  return found ? { year: found[0], value: found[1] } : null;
}

export function change(indicatorOrSeries, years, fromLatest = true) {
  const all = pointsOf(indicatorOrSeries);
  if (all.length < 2) return null;
  const end = latest(indicatorOrSeries);
  const target = end.year - years;
  const start = fromLatest ? atYear(indicatorOrSeries, target) : atOrBefore(indicatorOrSeries, target);
  if (!start || start.year === end.year) return null;
  const difference = end.value - start.value;
  return {
    from: start,
    to: end,
    years: end.year - start.year,
    value: difference,
    ratio: start.value === 0 ? null : difference / Math.abs(start.value),
  };
}

export function sum(indicatorOrSeries) {
  return pointsOf(indicatorOrSeries).reduce((total, [, value]) => total + value, 0);
}

export function extent(indicatorOrSeries) {
  const all = pointsOf(indicatorOrSeries);
  if (!all.length) return null;
  let minimum = all[0];
  let maximum = all[0];
  for (const point of all.slice(1)) {
    if (point[1] < minimum[1]) minimum = point;
    if (point[1] > maximum[1]) maximum = point;
  }
  return {
    min: { year: minimum[0], value: minimum[1] },
    max: { year: maximum[0], value: maximum[1] },
  };
}

export function sliceFrom(indicatorOrSeries, year) {
  return pointsOf(indicatorOrSeries).filter(([pointYear]) => pointYear >= year);
}

export function yearsOnFile(indicatorOrSeries) {
  const first = earliest(indicatorOrSeries);
  const last = latest(indicatorOrSeries);
  return first && last ? `${first.year}–${last.year}` : 'No readings';
}

function pointsOf(value) {
  if (!value) return [];
  return value.code ? points(value) : pairs(value);
}
