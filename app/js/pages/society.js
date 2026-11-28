import { pageHead, sectionHead, closeSection, tiles, chartCard, indicatorOrNull, retrievalNote } from '../kit.js';
import { valueWithUnit, percent, exact } from '../format.js';
import { latest } from '../series.js';

export function society() {
  const gini = indicatorOrNull('SI.POV.GINI');
  const poverty = indicatorOrNull('SI.POV.DDAY');
  const tourism = indicatorOrNull('ST.INT.ARVL');
  const physicians = indicatorOrNull('SH.MED.PHYS.ZS');
  const education = indicatorOrNull('SE.XPD.TOTL.GD.ZS');
  const lastTourism = latest(tourism);
  const lastPhysicians = latest(physicians);
  const lastEducation = latest(education);
  return {
    title: 'Living',
    html: `
      ${pageHead('Living', 'Inequality, care, schooling and the network', `Income inequality (Gini) was ${exact(latest(gini).value, 1)} in ${latest(gini).year} and poverty at $2.15 a day ${percent(latest(poverty).value, 2)} in ${latest(poverty).year}. Some series stop early: tourism at ${lastTourism.year}, physicians at ${lastPhysicians.year}, education spending at ${lastEducation.year}.`)}
      ${sectionHead('Headline', 'Living standards at a glance', '')}
        ${tiles(['SI.POV.GINI', 'SI.POV.DDAY', 'SH.XPD.CHEX.GD.ZS', 'SH.MED.PHYS.ZS', 'IT.NET.USER.ZS', 'ST.INT.ARVL'])}
      ${closeSection()}
      ${sectionHead('Distribution', 'Inequality and poverty', '')}
        <div class="chart-grid">${chartCard(gini)}${chartCard(poverty)}</div>
      ${closeSection()}
      ${sectionHead('Public services', 'Health, education and households', '')}
        <div class="chart-grid">${chartCard(indicatorOrNull('SH.XPD.CHEX.GD.ZS'))}${chartCard(physicians)}${chartCard(indicatorOrNull('SH.MED.BEDS.ZS'))}${chartCard(education)}${chartCard(indicatorOrNull('SE.SEC.ENRR'))}${chartCard(indicatorOrNull('SE.TER.ENRR'))}${chartCard(indicatorOrNull('NE.CON.PRVT.PC.KD'))}${chartCard(indicatorOrNull('SH.DYN.MORT'))}</div>
      ${closeSection()}
      ${sectionHead('Connection and travel', 'Internet, phones and tourism', '')}
        <div class="chart-grid">${chartCard(indicatorOrNull('IT.NET.USER.ZS'))}${chartCard(indicatorOrNull('IT.NET.BBND.P2'))}${chartCard(indicatorOrNull('IT.CEL.SETS.P2'))}${chartCard(tourism)}</div>
      ${closeSection()}
      ${retrievalNote()}
    `,
  };
}
