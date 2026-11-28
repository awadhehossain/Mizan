import { describe, it, expect } from 'vitest';
import { deedsToCsv } from '../lib/exportCsv.js';
import { pdfSafe } from '../lib/exportPdf.js';
import { signedPoints } from '../lib/deedMeta.js';
import { dashboardWindow } from '../hooks/useMood.js';

describe('deedsToCsv', () => {
  it('writes a header and one quoted row per deed', () => {
    const csv = deedsToCsv([{ dateKey: '2026-11-28', type: 'good', title: 'Read Quran', category: 'Worship', points: 2, note: '' }]);
    const lines = csv.split('\r\n');
    expect(lines[0]).toBe('"Date","Type","Title","Category","Points","Note"');
    expect(lines[1]).toBe('"2026-11-28","good","Read Quran","Worship","2",""');
  });

  it('escapes quotes and neutralises spreadsheet formulas', () => {
    const csv = deedsToCsv([{ dateKey: '2026-11-28', type: 'bad', title: '=HYPERLINK("x")', category: 'Speech', points: 3, note: 'said "no"' }]);
    const row = csv.split('\r\n')[1];
    expect(row).toContain(`"'=HYPERLINK(""x"")"`); // leading ' stops Excel running it
    expect(row).toContain('"said ""no"""');
  });

  it('keeps non-Latin text (Bangla / Arabic) intact', () => {
    const csv = deedsToCsv([{ dateKey: '2026-11-28', type: 'good', title: 'কুরআন পড়া', category: 'ইবাদত', points: 2, note: 'سبحان الله' }]);
    expect(csv).toContain('কুরআন পড়া');
    expect(csv).toContain('سبحان الله');
  });
});

describe('pdfSafe', () => {
  it('maps typographic punctuation to ASCII and replaces glyphs the PDF font lacks', () => {
    expect(pdfSafe('“Smile” — it’s charity')).toBe(`"Smile" - it's charity`);
    expect(pdfSafe('সালাত')).toBe('?????');
    expect(pdfSafe(null)).toBe('');
  });
});

describe('signedPoints', () => {
  it('prefixes + for good and a true minus for bad', () => {
    expect(signedPoints({ type: 'good', points: 3 })).toBe('+3');
    expect(signedPoints({ type: 'bad', points: 4 })).toBe('−4');
  });
});

describe('dashboardWindow', () => {
  const today = '2026-11-28'; // a Saturday
  it('always covers 90 days back for the streak', () => {
    expect(dashboardWindow({}, today, 6)).toEqual({ start: '2026-08-31', end: today });
  });
  it('widens to cover every active goal period', () => {
    const goals = { weekly: { active: true }, yearly: { active: true } };
    expect(dashboardWindow(goals, today, 6)).toEqual({ start: '2026-01-01', end: '2026-12-31' });
  });
  it('ignores inactive periods', () => {
    const goals = { yearly: { active: false }, monthly: { active: true } };
    expect(dashboardWindow(goals, today, 6)).toEqual({ start: '2026-08-31', end: '2026-11-30' });
  });
});
