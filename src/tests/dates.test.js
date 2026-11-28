import { describe, it, expect } from 'vitest';
import {
  addDays,
  dayOfWeek,
  diffDays,
  eachDayKey,
  formatHijriKey,
  isDateKey,
  periodRange,
  toDateKey,
} from '../lib/dates.js';

describe('toDateKey', () => {
  it('uses the user timezone, not UTC (Dhaka is UTC+6)', () => {
    // 19:30 UTC on 28 Nov is already 01:30 on 29 Nov in Dhaka.
    const instant = new Date('2026-11-28T19:30:00Z');
    expect(toDateKey(instant, 'Asia/Dhaka')).toBe('2026-11-29');
    expect(toDateKey(instant, 'UTC')).toBe('2026-11-28');
    expect(toDateKey(instant, 'America/New_York')).toBe('2026-11-28');
  });
});

describe('addDays / diffDays', () => {
  it('crosses month and year boundaries', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28');
    expect(addDays('2028-03-01', -1)).toBe('2028-02-29'); // leap year
    expect(diffDays('2026-01-01', '2026-12-31')).toBe(364);
  });
});

describe('periodRange', () => {
  it('daily is just the day', () => {
    expect(periodRange('daily', '2026-11-28')).toEqual({ start: '2026-11-28', end: '2026-11-28' });
  });

  it('weekly respects the week start day', () => {
    // 2026-11-28 is a Saturday
    expect(dayOfWeek('2026-11-28')).toBe(6);
    expect(periodRange('weekly', '2026-11-28', 6)).toEqual({ start: '2026-11-28', end: '2026-12-04' });
    expect(periodRange('weekly', '2026-11-28', 0)).toEqual({ start: '2026-11-22', end: '2026-11-28' });
    expect(periodRange('weekly', '2026-11-28', 1)).toEqual({ start: '2026-11-23', end: '2026-11-29' });
    // Friday with a Saturday week start belongs to the week that began the previous Saturday
    expect(periodRange('weekly', '2026-12-04', 6)).toEqual({ start: '2026-11-28', end: '2026-12-04' });
  });

  it('monthly handles month lengths and leap years', () => {
    expect(periodRange('monthly', '2026-11-15')).toEqual({ start: '2026-11-01', end: '2026-11-30' });
    expect(periodRange('monthly', '2028-02-10')).toEqual({ start: '2028-02-01', end: '2028-02-29' });
    expect(periodRange('monthly', '2026-02-10')).toEqual({ start: '2026-02-01', end: '2026-02-28' });
  });

  it('yearly covers the whole year', () => {
    expect(periodRange('yearly', '2026-06-01')).toEqual({ start: '2026-01-01', end: '2026-12-31' });
  });

  it('rejects unknown periods', () => {
    expect(() => periodRange('hourly', '2026-06-01')).toThrow();
  });
});

describe('eachDayKey', () => {
  it('is inclusive and empty for reversed ranges', () => {
    expect(eachDayKey('2026-11-28', '2026-12-02')).toEqual([
      '2026-11-28',
      '2026-11-29',
      '2026-11-30',
      '2026-12-01',
      '2026-12-02',
    ]);
    expect(eachDayKey('2026-12-02', '2026-11-28')).toEqual([]);
  });
});

describe('misc', () => {
  it('validates keys', () => {
    expect(isDateKey('2026-11-28')).toBe(true);
    expect(isDateKey('28-11-2026')).toBe(false);
    expect(isDateKey(null)).toBe(false);
  });

  it('formats Hijri dates', () => {
    const h = formatHijriKey('2026-11-28');
    expect(h).toMatch(/14\d\d/); // year 1448 AH
  });
});
