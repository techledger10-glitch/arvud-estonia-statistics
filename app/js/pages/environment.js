import { pageHead, sectionHead, closeSection, tiles, chartCard, indicatorOrNull, retrievalNote } from '../kit.js';
import { valueWithUnit, exact } from '../format.js';
import { latest, extent, change } from '../series.js';

export function environment() {
  const emissions = indicatorOrNull('EN.GHG.CO2.PC.CE.AR5');
  const renewables = indicatorOrNull('EG.FEC.RNEW.ZS');
  const emissionRange = extent(emissions);
  const emissionFive = change(emissions, 5);
  const lastRenewables = latest(renewables);
  return {
    title: 'Environment',
    html: `
      ${pageHead('Environment', 'Emissions, energy, forests and research', `Carbon dioxide emissions were ${exact(latest(emissions).value, 2)} tonnes per person in ${latest(emissions).year}, down from a file peak of ${exact(emissionRange.max.value, 2)} in ${emissionRange.max.year}; ${emissionFive ? `over five years they changed by ${emissionFive.ratio * 100 >= 0 ? '+' : '−'}${Math.abs(emissionFive.ratio * 100).toFixed(1)}%` : ''}. Renewable energy use, which stops at ${lastRenewables.year}, was ${valueWithUnit(renewables, lastRenewables.value)} in that year.`)}
      ${sectionHead('Headline', 'Environment at a glance', '')}
        ${tiles(['EN.GHG.CO2.PC.CE.AR5', 'EG.USE.ELEC.KH.PC', 'AG.LND.FRST.ZS', 'EG.FEC.RNEW.ZS', 'GB.XPD.RSDV.GD.ZS', 'SP.POP.SCIE.RD.P6'])}
      ${closeSection()}
      ${sectionHead('Energy and emissions', 'What the economy emits and uses', '')}
        <div class="chart-grid">${chartCard(emissions)}${chartCard(indicatorOrNull('EG.USE.ELEC.KH.PC'))}${chartCard(renewables)}</div>
      ${closeSection()}
      ${sectionHead('Land and knowledge', 'Forests and research', '')}
        <div class="chart-grid">${chartCard(indicatorOrNull('AG.LND.FRST.ZS'))}${chartCard(indicatorOrNull('GB.XPD.RSDV.GD.ZS'))}${chartCard(indicatorOrNull('SP.POP.SCIE.RD.P6'))}</div>
      ${closeSection()}
      ${retrievalNote()}
    `,
  };
}
