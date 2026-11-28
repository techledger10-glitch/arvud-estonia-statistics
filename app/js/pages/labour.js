import { pageHead, sectionHead, closeSection, tiles, chartCard, indicatorOrNull, retrievalNote } from '../kit.js';
import { valueWithUnit, percent, signedChange } from '../format.js';
import { latest, extent } from '../series.js';

export function labour() {
  const unemployment = indicatorOrNull('SL.UEM.TOTL.ZS');
  const youth = indicatorOrNull('SL.UEM.1524.ZS');
  const uRange = extent(unemployment);
  const yRange = extent(youth);
  return {
    title: 'Work',
    html: `
      ${pageHead('Work', 'Labour force and employment', `Unemployment was ${percent(latest(unemployment).value)} of the labour force in ${latest(unemployment).year}, after peaking at ${percent(uRange.max.value)} in ${uRange.max.year}; among people aged 15 to 24 it was ${percent(latest(youth).value)} in ${latest(youth).year}, against a peak of ${percent(yRange.max.value)} in ${yRange.max.year}.`)}
      ${sectionHead('Headline', 'Work at a glance', '')}
        ${tiles(['SL.UEM.TOTL.ZS', 'SL.UEM.1524.ZS', 'SL.TLF.CACT.ZS', 'SL.EMP.TOTL.SP.ZS', 'SL.TLF.TOTL.IN', 'SL.EMP.WORK.ZS'])}
      ${closeSection()}
      ${sectionHead('Jobs', 'Unemployment, participation and the labour force', '')}
        <div class="chart-grid">${chartCard(unemployment)}${chartCard(youth)}${chartCard(indicatorOrNull('SL.TLF.CACT.ZS'))}${chartCard(indicatorOrNull('SL.EMP.TOTL.SP.ZS'))}${chartCard(indicatorOrNull('SL.TLF.TOTL.IN'))}${chartCard(indicatorOrNull('SL.EMP.WORK.ZS'))}</div>
      ${closeSection()}
      ${sectionHead('Sectors', 'Where people work', '')}
        <div class="chart-grid">${chartCard(indicatorOrNull('SL.AGR.EMPL.ZS'))}${chartCard(indicatorOrNull('SL.IND.EMPL.ZS'))}${chartCard(indicatorOrNull('SL.SRV.EMPL.ZS'))}</div>
      ${closeSection()}
      ${retrievalNote()}
    `,
  };
}
