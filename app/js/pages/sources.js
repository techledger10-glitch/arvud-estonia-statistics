import { pageHead, sectionHead, closeSection, TOPICS, retrievalNote } from '../kit.js';
import { escapeHtml, table } from '../ui.js';
import { latest, earliest, yearsOnFile } from '../series.js';
import { INDICATORS, RETRIEVED, RANGE } from '../data.js';

export function sources() {
  const rows = INDICATORS.map((indicator) => {
    const first = earliest(indicator);
    const last = latest(indicator);
    return [
      `<a href="#/indicator/${encodeURIComponent(indicator.code)}">${escapeHtml(indicator.label)}</a><br><span class="code">${escapeHtml(indicator.code)}</span>`,
      TOPICS[indicator.topic] ?? indicator.topic,
      escapeHtml(indicator.source),
      yearsOnFile(indicator),
      last ? `${last.year}${last.year !== RANGE.to ? ' — stops early' : ''}` : '—',
      escapeHtml(indicator.definition),
    ];
  });
  const early = INDICATORS.filter((indicator) => {
    const last = latest(indicator);
    return last && last.year < RANGE.to;
  });
  const limits = early.map((indicator) => {
    const last = latest(indicator);
    return `${indicator.label} stops at ${last.year}`;
  }).join('; ');
  return {
    title: 'Sources',
    html: `
      ${pageHead('Sources', 'Where every figure comes from', `All 56 Estonia series and the peer series were fetched once from the World Bank's World Development Indicators API on ${RETRIEVED}, for ${RANGE.from} to ${RANGE.to}, rounded and stored in this site as static data. Nothing is fetched while you browse.`)}
      ${sectionHead('Method', 'The API and this file', `Each series was requested by indicator code and country, paginated where the API split the reply, rounded to its stated decimals, and stored with nulls preserved. The fetch script, scripts/fetch-wdi.mjs, prints one line per series and a final count so a lost series is visible. The retrieval date is ${RETRIEVED}. Text on the site that names the World Bank names the institution only; this site contains no external links.`)}
      ${closeSection()}
      ${sectionHead('Limits', 'Honest limits of the data', `Series do not all reach ${RANGE.to}: ${limits}. The European Union aggregate has no Gini or internet-user series in this pull, and those cells render as dashes rather than errors. Values are rounded at ingestion, and gaps in the source are left as gaps rather than interpolated.`)}
      ${closeSection()}
      ${sectionHead('Catalogue', 'Compiler and definition per series', '')}
        ${table({ caption: 'Every indicator, its compiler, years on file, latest year and definition', head: ['Indicator', 'Topic', 'Compiled by', 'Years on file', 'Latest', 'Definition (first sentence of the indicator metadata)'], rows })}
      ${closeSection()}
      ${retrievalNote()}
    `,
  };
}
