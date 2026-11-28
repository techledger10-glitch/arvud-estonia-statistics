export function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, (character) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  }[character]));
}

export function el(html) {
  const template = document.createElement('template');
  template.innerHTML = html.trim();
  return template.content.firstElementChild;
}

export function table({ caption, head, rows, className = '', footer = null }) {
  const headHtml = head.map((cell) => `<th scope="col">${cell}</th>`).join('');
  const body = rows.map((row) => `<tr>${row.map((cell, index) => `<td${index === 0 ? ' class="cell-label"' : ''}>${cell}</td>`).join('')}</tr>`).join('');
  const foot = footer ? `<tfoot><tr>${footer.map((cell, index) => `<td${index === 0 ? ' class="cell-label"' : ''}>${cell}</td>`).join('')}</tr></tfoot>` : '';
  return `<div class="table-wrap" role="region" aria-label="${escapeHtml(caption)}" tabindex="0">
    <table class="${className}"><caption class="visually-hidden">${escapeHtml(caption)}</caption><thead><tr>${headHtml}</tr></thead><tbody>${body}</tbody>${foot}</table>
  </div>`;
}

export function csvFileName(...parts) {
  return `${parts.filter(Boolean).join('-').toLowerCase().replace(/[^a-z0-9._-]+/g, '-')}.csv`;
}

export function downloadCsv(filename, head, rows) {
  const escapeCell = (value) => {
    const text = value == null ? '' : String(value);
    return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
  };
  const text = [head, ...rows].map((row) => row.map(escapeCell).join(',')).join('\n');
  const blob = new Blob([`﻿${text}`], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function chip(text, tone = '') {
  return `<span class="chip ${tone}">${escapeHtml(text)}</span>`;
}

export function arrow(direction) {
  if (direction === 'up') return '<span class="arrow" aria-hidden="true">↑</span>';
  if (direction === 'down') return '<span class="arrow" aria-hidden="true">↓</span>';
  return '<span class="arrow arrow-flat" aria-hidden="true">→</span>';
}

export function directionTone(indicator, change) {
  if (!change) return '';
  if (indicator.direction === 'none') return '';
  const improved = (change.value > 0 && indicator.direction === 'up') || (change.value < 0 && indicator.direction === 'down');
  return improved ? 'good' : 'bad';
}

export function sourceLine(indicator) {
  return `<p class="source-line">Source: ${escapeHtml(indicator.source)}, via the World Bank · indicator <a href="#/indicator/${encodeURIComponent(indicator.code)}">${escapeHtml(indicator.code)}</a></p>`;
}

export function downloadButton(code, label = 'Download this series as CSV') {
  return `<button type="button" class="button" data-csv="${escapeHtml(code)}">${escapeHtml(label)}</button>`;
}
