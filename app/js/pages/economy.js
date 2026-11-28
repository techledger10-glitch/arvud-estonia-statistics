import { pageHead, sectionHead, closeSection, tiles, chartCard, indicatorOrNull, retrievalNote } from '../kit.js';
import { valueWithUnit, signedChange, percent, compact } from '../format.js';
import { latest, extent, change } from '../series.js';

export function economy() {
  const gdp = indicatorOrNull('NY.GDP.MKTP.CD');
  const growth = indicatorOrNull('NY.GDP.MKTP.KD.ZG');
  const inflation = indicatorOrNull('FP.CPI.TOTL.ZG');
  const gdpRange = extent(gdp);
  const growthRange = extent(growth);
  const inflationRange = extent(inflation);
  const recessions = [2009, 2020].map((year) => {
    const reading = points_find(growth, year);
    return `${year}: ${reading == null ? 'no reading' : signedChange(reading, 1) + '%'}`;
  }).join('; ');
  return {
    title: 'Economy',
    html: `
      ${pageHead('Economy', 'Output, prices and structure', `Gross domestic product was ${valueWithUnit(gdp, latest(gdp).value)} in ${latest(gdp).year}, after ${recessions}. Growth over the file ranged from ${signedChange(growthRange.min.value, 1)}% in ${growthRange.min.year} to ${signedChange(growthRange.max.value, 1)}% in ${growthRange.max.year}; inflation moved between ${signedChange(inflationRange.min.value, 1)}% and ${signedChange(inflationRange.max.value, 1)}%.`)}
      ${sectionHead('Headline', 'The economy at a glance', '')}
        ${tiles(['NY.GDP.MKTP.CD', 'NY.GDP.PCAP.CD', 'NY.GDP.MKTP.KD.ZG', 'FP.CPI.TOTL.ZG', 'NE.TRD.GNFS.ZS', 'BX.KLT.DINV.WD.GD.ZS'])}
      ${closeSection()}
      ${sectionHead('Output', 'Output and income', '')}
        <div class="chart-grid">${chartCard(gdp)}${chartCard(indicatorOrNull('NY.GDP.PCAP.CD'))}${chartCard(growth, { bars: true })}${chartCard(indicatorOrNull('NY.GNP.PCAP.CD'))}${chartCard(indicatorOrNull('NY.GDP.PCAP.PP.CD'))}${chartCard(indicatorOrNull('NE.CON.PRVT.PC.KD'))}</div>
      ${closeSection()}
      ${sectionHead('Structure and flows', 'Sectors, trade, investment and government', '')}
        <div class="chart-grid">${chartCard(indicatorOrNull('NV.AGR.TOTL.ZS'))}${chartCard(indicatorOrNull('NV.IND.TOTL.ZS'))}${chartCard(indicatorOrNull('NV.SRV.TOTL.ZS'))}${chartCard(indicatorOrNull('NE.TRD.GNFS.ZS'))}${chartCard(indicatorOrNull('BX.KLT.DINV.WD.GD.ZS'), { bars: true })}${chartCard(indicatorOrNull('NE.CON.GOVT.ZS'))}${chartCard(inflation, { bars: true })}</div>
      ${closeSection()}
      ${retrievalNote()}
    `,
  };
}

function points_find(indicator, year) {
  return indicator.series.values[year - indicator.series.from] ?? null;
}
