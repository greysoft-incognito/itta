/* Minimal, dependency-free CSV export. Quotes every field and escapes inner
   quotes per RFC 4180, so commas / newlines / quotes in names or brands can't
   break the columns. */

function cell(value) {
  const s = value == null ? '' : String(value);
  return `"${s.replace(/"/g, '""')}"`;
}

/**
 * @param {string[]} headers column headers
 * @param {Array<Array<any>>} rows row values (aligned to headers)
 * @returns {string} CSV text with a UTF-8 BOM (so Excel keeps accents/₦)
 */
export function toCSV(headers, rows) {
  const lines = [headers.map(cell).join(',')];
  for (const row of rows) lines.push(row.map(cell).join(','));
  return '﻿' + lines.join('\r\n');
}

/** Trigger a browser download of `text` as `filename`. */
export function downloadCSV(filename, text) {
  const blob = new Blob([text], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
