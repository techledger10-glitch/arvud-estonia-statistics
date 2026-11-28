import { pageHead, sectionHead, closeSection, tiles, chartCard, indicatorOrNull, retrievalNote } from '../kit.js';
import { valueWithUnit, percent, signedChange } from '../format.js';
import { latest, extent, points, sum } from '../series.js';

export function population() {
  const pop = indicatorOrNull('SP.POP.TOTL');
  const migration = indicatorOrNull('SM.POP.NETM');
  const lastPop = latest(pop);
  const lastMigration = latest(migration);
  const totalMigration = sum(migration);
  const ageExtent = extent(indicatorOrNull('SP.POP.65UP.TO.ZS'));
  return {
    title: 'Population',
    html: `
      ${pageHead('Population', 'Population', `How many people live in Estonia, how the age structure has shifted, and what births, deaths and migration do to the total. Figures belong to ${lastPop.year} unless a series says otherwise; net migration adds to ${Math.round(totalMigration).toLocaleString('en-GB')} people over the whole file and was ${valueWithUnit(migration, lastMigration.value)} in ${lastMigration.year}.`)}
      ${sectionHead('Headline', 'Population at a glance', '')}
        ${tiles(['SP.POP.TOTL', 'SP.POP.GROW', 'SP.DYN.LE00.IN', 'SP.DYN.TFRT.IN', 'EN.POP.DNST', 'SP.URB.TOTL.IN.ZS'])}
      ${closeSection()}
      ${sectionHead('Numbers', 'Population, births and deaths', '')}
        <div class="chart-grid">${chartCard(pop)}${chartCard(indicatorOrNull('SP.DYN.CBRT.IN'))}${chartCard(indicatorOrNull('SP.DYN.CDRT.IN'))}${chartCard(migration, { bars: true })}</div>
      ${closeSection()}
      ${sectionHead('Structure', 'Age structure and life', `People aged 65 and over reached ${percent(ageExtent.max.value)} in ${ageExtent.max.year}, the highest reading on file, against ${percent(ageExtent.min.value)} in ${ageExtent.min.year}.`)}
        <div class="chart-grid">${chartCard(indicatorOrNull('SP.POP.0014.TO.ZS'))}${chartCard(indicatorOrNull('SP.POP.1564.TO.ZS'))}${chartCard(indicatorOrNull('SP.POP.65UP.TO.ZS'))}${chartCard(indicatorOrNull('SP.DYN.LE00.IN'))}${chartCard(indicatorOrNull('SP.DYN.LE00.MA.IN'))}${chartCard(indicatorOrNull('SP.DYN.LE00.FE.IN'))}${chartCard(indicatorOrNull('SP.DYN.IMRT.IN'))}${chartCard(indicatorOrNull('SP.DYN.TFRT.IN'))}</div>
      ${closeSection()}
      ${retrievalNote()}
    `,
  };
}
