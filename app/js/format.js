const number = new Intl.NumberFormat('en-GB', { maximumFractionDigits: 20 });
const decimal = (digits) => new Intl.NumberFormat('en-GB', {
  minimumFractionDigits: digits,
  maximumFractionDigits: digits,
});

export function compact(value, digits = 1) {
  if (value == null || !Number.isFinite(value)) return '—';
  const absolute = Math.abs(value);
  if (absolute >= 1e9) return `${trim(value / 1e9, digits)}bn`;
  if (absolute >= 1e6) return `${trim(value / 1e6, digits)}m`;
  if (absolute >= 1e4) return `${trim(value / 1e3, absolute >= 1e6 ? 0 : digits)}k`;
  return trim(value, digits);
}

export function exact(value, digits = 0) {
  return value == null || !Number.isFinite(value) ? '—' : decimal(digits).format(value);
}

export function percent(value, digits = 1) {
  return value == null || !Number.isFinite(value) ? '—' : `${decimal(digits).format(value)}%`;
}

export function signedChange(value, digits = 1, suffix = '') {
  if (value == null || !Number.isFinite(value)) return '—';
  const sign = value > 0 ? '+' : value < 0 ? '−' : '';
  return `${sign}${decimal(digits).format(Math.abs(value))}${suffix}`;
}

export function trim(value, digits = 1) {
  if (value == null || !Number.isFinite(value)) return '—';
  return number.format(Number(value.toFixed(digits)));
}

export function unitLabel(unit, compactForm = false) {
  const labels = {
    'current US$': compactForm ? 'US$' : 'current US dollars',
    'constant 2015 US$': compactForm ? '2015 US$' : 'constant 2015 US dollars',
    'international $': compactForm ? 'int. $' : 'international dollars',
    people: 'people',
    'people a year': 'people a year',
    '% of GDP': '% of GDP',
    '% a year': '% a year',
    years: 'years',
  };
  return labels[unit] ?? unit;
}

export function valueWithUnit(indicator, value, compactForm = false) {
  if (value == null) return '—';
  if (indicator.unit.startsWith('%')) return percent(value, indicator.decimals);
  if (indicator.unit === 'current US$' || indicator.unit === 'constant 2015 US$' || indicator.unit === 'international $') {
    return `${indicator.unit === 'international $' ? 'Int. $' : 'US$'}${compact(value, compactForm ? 1 : 0)}`;
  }
  return `${compactForm ? compact(value) : exact(value, indicator.decimals)}${indicator.unit === 'people' || indicator.unit === 'people a year' ? '' : ` ${indicator.unit}`}`;
}

export function changeFor(indicator, change) {
  if (!change) return null;
  const isPoints = indicator.unit.startsWith('%') || indicator.unit === 'years' || indicator.unit.includes('per 1,000') || indicator.unit.startsWith('index');
  return {
    ...change,
    text: isPoints
      ? `${signedChange(change.value, 1)} pt`
      : `${signedChange(change.ratio * 100, 1)}%`,
    isPoints,
  };
}

export function axisValue(value) {
  const absolute = Math.abs(value);
  if (absolute >= 1e9) return `${trim(value / 1e9, 1)}bn`;
  if (absolute >= 1e6) return `${trim(value / 1e6, 1)}m`;
  if (absolute >= 1e3) return `${trim(value / 1e3, 1)}k`;
  return trim(value, absolute < 10 && !Number.isInteger(value) ? 1 : 0);
}

export function plural(value, singular, pluralForm = `${singular}s`) {
  return `${number.format(value)} ${Math.abs(value) === 1 ? singular : pluralForm}`;
}

export { number };
