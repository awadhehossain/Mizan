/** CSV export (opens fine in Excel and Google Sheets). */

function escapeCell(value) {
  const s = value == null ? '' : String(value);
  // Quote every cell; double any quotes inside. Prefix formulas so spreadsheets don't execute them.
  const safe = /^[=+\-@]/.test(s) ? `'${s}` : s;
  return `"${safe.replace(/"/g, '""')}"`;
}

export function deedsToCsv(deeds) {
  const header = ['Date', 'Type', 'Title', 'Category', 'Points', 'Note'];
  const rows = deeds.map((d) => [d.dateKey, d.type, d.title, d.category, d.points, d.note || '']);
  return [header, ...rows].map((r) => r.map(escapeCell).join(',')).join('\r\n');
}

export function downloadBlob(content, filename, mime) {
  const blob = content instanceof Blob ? content : new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function exportCsv(deeds, filename = 'mizan-report.csv') {
  // BOM so Excel opens UTF-8 (Bangla/Arabic titles) correctly.
  downloadBlob('﻿' + deedsToCsv(deeds), filename, 'text/csv;charset=utf-8');
}
