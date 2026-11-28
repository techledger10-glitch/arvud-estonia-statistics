import { pageHead, sectionHead, closeSection, chartCard, detailStats, readingsTable, related, indicatorOrNull, sourceLine, downloadButton, emptyState, retrievalNote } from '../kit.js';
import { escapeHtml } from '../ui.js';
import { valueWithUnit } from '../format.js';
import { latest, yearsOnFile } from '../series.js';

export function indicatorDetail(code) {
  const indicator = indicatorOrNull(code);
  if (!indicator) {
    return {
      title: 'Not found',
      code,
      html: emptyState('Unknown indicator', `No series named “${escapeHtml(code)}” is on file. Browse the catalogue for the ${''}56 indicators.`),
    };
  }
  const last = latest(indicator);
  const negativeCapable = ['SM.POP.NETM', 'BX.KLT.DINV.WD.GD.ZS', 'NY.GDP.MKTP.KD.ZG', 'FP.CPI.TOTL.ZG', 'SP.POP.GROW'].includes(code);
  return {
    title: indicator.label,
    bind: 'detail',
    code,
    html: `
      ${pageHead(indicator.code, indicator.label, `${escapeHtml(indicator.definition)} Latest reading: ${last ? `${valueWithUnit(indicator, last.value)} in ${last.year}` : 'none on file'}. Years on file: ${yearsOnFile(indicator)}.`)}
      ${sectionHead('Reading', 'Latest value and changes', '')}
        ${detailStats(indicator)}
        <p class="detail-actions">${downloadButton(code)}</p>
      ${closeSection()}
      ${sectionHead('Chart', 'The series over time', '')}
        ${chartCard(indicator, { bars: negativeCapable })}
      ${closeSection()}
      ${sectionHead('Recent readings', 'The last fifteen years on file', '')}
        ${readingsTable(indicator, 15)}
      ${closeSection()}
      ${sectionHead('Definition and source', 'What this series measures', '')}
        <div class="prose">
          <p>${escapeHtml(indicator.definition)}</p>
          ${sourceLine(indicator)}
          <p class="meta-line">Unit: ${escapeHtml(indicator.unit)} · Topic: ${escapeHtml(indicator.topic)} · Years on file: ${yearsOnFile(indicator)} · Retrieved ${escapeHtml(RETRIEVED_TEXT)}</p>
        </div>
      ${closeSection()}
      ${related(indicator)}
      ${retrievalNote()}
    `,
  };
}

import { RETRIEVED as RETRIEVED_TEXT } from '../data.js';

export function bindDetail(root, code) {
  const indicator = indicatorOrNull(code);
  if (!indicator) return;
  const card = root.querySelector('[data-chart-card]');
  if (card) card.dataset.kind = ['SM.POP.NETM', 'BX.KLT.DINV.WD.GD.ZS', 'NY.GDP.MKTP.KD.ZG', 'FP.CPI.TOTL.ZG', 'SP.POP.GROW'].includes(code) ? 'bars' : 'line';
}
