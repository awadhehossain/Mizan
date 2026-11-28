import { describe, it, expect } from 'vitest';
import {
  bestStreak,
  buildReport,
  categoryBreakdown,
  currentStreak,
  dailyTotals,
  goalCompletionRate,
  isGoalMet,
  topDeeds,
  totalsFor,
} from '../lib/reports.js';
import { deedsToCsv } from '../lib/exportCsv.js';
import { pdfSafe } from '../lib/exportPdf.js';

const g = (dateKey, points, title = 'Prayed on time', category = 'Worship') => ({
  type: 'good',
  dateKey,
  points,
  title,
  category,
  note: '',
});
const b = (dateKey, points, title = 'Wasted time', category = 'Time') => ({
  type: 'bad',
  dateKey,
  points,
  title,
  category,
  note: '',
});

const dailyGoal = { period: 'daily', targetGood: 5, badLimit: 2, active: true };

describe('totals', () => {
  it('sums points and counts by type', () => {
    const t = totalsFor([g('2026-11-01', 3), g('2026-11-01', 2), b('2026-11-01', 1)]);
    expect(t).toEqual({ good: 5, bad: 1, net: 4, goodCount: 2, badCount: 1 });
  });

  it('isGoalMet needs both conditions', () => {
    expect(isGoalMet({ good: 5, bad: 2 }, dailyGoal)).toBe(true);
    expect(isGoalMet({ good: 5, bad: 3 }, dailyGoal)).toBe(false);
    expect(isGoalMet({ good: 4, bad: 0 }, dailyGoal)).toBe(false);
    expect(isGoalMet({ good: 9, bad: 0 }, null)).toBe(false);
  });
});

describe('dailyTotals', () => {
  it('includes empty days and ignores out-of-range deeds', () => {
    const map = dailyTotals([g('2026-11-02', 3), b('2026-11-02', 1), g('2026-12-01', 5)], '2026-11-01', '2026-11-03');
    expect([...map.keys()]).toEqual(['2026-11-01', '2026-11-02', '2026-11-03']);
    expect(map.get('2026-11-02')).toEqual({ good: 3, bad: 1, net: 2 });
    expect(map.get('2026-11-01')).toEqual({ good: 0, bad: 0, net: 0 });
  });
});

describe('streaks', () => {
  const deeds = [
    g('2026-11-01', 5),
    g('2026-11-02', 5),
    g('2026-11-03', 5),
    g('2026-11-05', 6),
    g('2026-11-06', 5),
    g('2026-11-06', 1),
  ];
  const byDay = dailyTotals(deeds, '2026-11-01', '2026-11-07');

  it('counts back from today, not breaking on an unfinished today', () => {
    // 7th has nothing yet → streak runs through 6th and 5th = 2
    expect(currentStreak(byDay, '2026-11-07', dailyGoal)).toBe(2);
    expect(currentStreak(byDay, '2026-11-06', dailyGoal)).toBe(2);
    expect(currentStreak(byDay, '2026-11-03', dailyGoal)).toBe(3);
  });

  it('finds the best streak', () => {
    expect(bestStreak(byDay, dailyGoal)).toBe(3);
  });

  it('completion rate ignores future days', () => {
    // up to the 6th: met on 1,2,3,5,6 = 5 of 6 days
    expect(goalCompletionRate(byDay, dailyGoal, '2026-11-06')).toBe(83);
    expect(goalCompletionRate(byDay, null, '2026-11-06')).toBe(null);
  });
});

describe('breakdowns', () => {
  const deeds = [
    g('2026-11-01', 3, 'Read Quran'),
    g('2026-11-02', 3, 'read quran '),
    g('2026-11-02', 2, 'Helped parents', 'Family'),
    b('2026-11-02', 4, 'Backbiting', 'Speech'),
  ];

  it('groups titles case-insensitively', () => {
    expect(topDeeds(deeds, 'good')[0]).toEqual({ title: 'Read Quran', count: 2, points: 6 });
  });

  it('sums points per category', () => {
    expect(categoryBreakdown(deeds, 'good')).toEqual([
      { category: 'Worship', points: 6 },
      { category: 'Family', points: 2 },
    ]);
  });

  it('builds a full report and groups long ranges by month', () => {
    const r = buildReport(deeds, { start: '2026-01-01', end: '2026-12-31', today: '2026-11-28', dailyGoal });
    expect(r.totals.good).toBe(8);
    expect(r.groupedByMonth).toBe(true);
    expect(r.trend).toHaveLength(12);
    expect(r.trend.find((m) => m.key === '2026-11')).toEqual({ key: '2026-11', good: 8, bad: 4, net: 4 });
  });
});

describe('exports', () => {
  it('escapes CSV cells and neutralises formulas', () => {
    const csv = deedsToCsv([{ ...g('2026-11-01', 2, 'Said "salam"'), note: '=HYPERLINK("x")' }]);
    const line = csv.split('\r\n')[1];
    expect(line).toContain('"Said ""salam"""');
    expect(line).toContain(`"'=HYPERLINK(""x"")"`);
  });

  it('makes text safe for PDF fonts', () => {
    expect(pdfSafe('Rabiʻ I – 1448')).toBe("Rabi' I - 1448");
    expect(pdfSafe('নামাজ')).toBe('?????');
  });
});
