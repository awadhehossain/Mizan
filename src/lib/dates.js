/**
 * Date helpers built around "date keys" — plain 'YYYY-MM-DD' strings in the
 * user's own timezone.
 *
 * Why strings? A deed logged at 1:00 AM in Dhaka (UTC+6) is still 7:00 PM of the
 * PREVIOUS day in UTC. If we stored only timestamps and grouped by UTC day,
 * that deed would land on the wrong day. Converting once, at write time, to a
 * local date key avoids that whole class of off-by-one bugs.
 *
 * All arithmetic below is done in UTC on the key itself (never in local time),
 * so daylight-saving changes can't shift a day either.
 */

export const PERIODS = ['daily', 'weekly', 'monthly', 'yearly'];

export const PERIOD_LABELS = {
  daily: 'Today',
  weekly: 'This week',
  monthly: 'This month',
  yearly: 'This year',
};

export const PERIOD_SHORT = { daily: 'Day', weekly: 'Week', monthly: 'Month', yearly: 'Year' };

export const PERIOD_NAMES = { daily: 'Daily', weekly: 'Weekly', monthly: 'Monthly', yearly: 'Yearly' };

const KEY_RE = /^(\d{4})-(\d{2})-(\d{2})$/;

export function isDateKey(value) {
  return typeof value === 'string' && KEY_RE.test(value);
}

/** The browser's timezone, e.g. "Asia/Dhaka". */
export function detectTimezone() {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
  } catch {
    return 'UTC';
  }
}

/** Convert an instant (Date) to a date key in the given IANA timezone. */
export function toDateKey(date = new Date(), timeZone = detectTimezone()) {
  // 'en-CA' formats dates as YYYY-MM-DD.
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date);
  const get = (type) => parts.find((p) => p.type === type)?.value;
  return `${get('year')}-${get('month')}-${get('day')}`;
}

export function todayKey(timeZone) {
  return toDateKey(new Date(), timeZone);
}

/** Parse a key into a Date at 12:00 UTC (noon keeps it safely inside the day). */
export function keyToUTCDate(key) {
  const m = KEY_RE.exec(key);
  if (!m) throw new Error(`Invalid date key: ${key}`);
  return new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]), 12));
}

/** A local-time Date for display/formatting only (date-fns, charts). */
export function keyToLocalDate(key) {
  const d = keyToUTCDate(key);
  return new Date(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
}

function utcDateToKey(d) {
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, '0');
  const day = String(d.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function addDays(key, n) {
  const d = keyToUTCDate(key);
  d.setUTCDate(d.getUTCDate() + n);
  return utcDateToKey(d);
}

/** 0 = Sunday … 6 = Saturday */
export function dayOfWeek(key) {
  return keyToUTCDate(key).getUTCDay();
}

export function daysInMonth(year, monthIndex0) {
  return new Date(Date.UTC(year, monthIndex0 + 1, 0)).getUTCDate();
}

/** Whole days from a to b (b − a). */
export function diffDays(a, b) {
  return Math.round((keyToUTCDate(b) - keyToUTCDate(a)) / 86400000);
}

export function compareKeys(a, b) {
  return a < b ? -1 : a > b ? 1 : 0; // ISO strings sort correctly as text
}

export function minKey(a, b) {
  return compareKeys(a, b) <= 0 ? a : b;
}

export function maxKey(a, b) {
  return compareKeys(a, b) >= 0 ? a : b;
}

/**
 * The start/end keys (inclusive) of the period that contains `key`.
 * weekStart: 0 = Sunday, 1 = Monday, 6 = Saturday.
 */
export function periodRange(period, key, weekStart = 6) {
  const d = keyToUTCDate(key);
  const y = d.getUTCFullYear();
  const mo = d.getUTCMonth();
  switch (period) {
    case 'daily':
      return { start: key, end: key };
    case 'weekly': {
      const offset = (dayOfWeek(key) - weekStart + 7) % 7;
      const start = addDays(key, -offset);
      return { start, end: addDays(start, 6) };
    }
    case 'monthly': {
      const mm = String(mo + 1).padStart(2, '0');
      const last = String(daysInMonth(y, mo)).padStart(2, '0');
      return { start: `${y}-${mm}-01`, end: `${y}-${mm}-${last}` };
    }
    case 'yearly':
      return { start: `${y}-01-01`, end: `${y}-12-31` };
    default:
      throw new Error(`Unknown period: ${period}`);
  }
}

/** Every key from start to end, inclusive. */
export function eachDayKey(start, end) {
  const out = [];
  if (compareKeys(start, end) > 0) return out;
  let k = start;
  // Hard stop at ~11 years to guard against bad input creating huge arrays.
  for (let i = 0; i < 4000 && compareKeys(k, end) <= 0; i++) {
    out.push(k);
    k = addDays(k, 1);
  }
  return out;
}

export function isKeyInRange(key, start, end) {
  return compareKeys(key, start) >= 0 && compareKeys(key, end) <= 0;
}

/** "17 Jumada II 1448 AH" — Umm al-Qura Hijri calendar. */
export function formatHijri(date = new Date(), timeZone) {
  try {
    return new Intl.DateTimeFormat('en-GB-u-ca-islamic-umalqura', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
      timeZone,
    }).format(date);
  } catch {
    return '';
  }
}

/** Hijri date for a date key (uses noon UTC, so the day never shifts). */
export function formatHijriKey(key) {
  return formatHijri(keyToUTCDate(key), 'UTC');
}

/** "Saturday, 28 November 2026" for a key. */
export function formatGregorianKey(key, options) {
  return new Intl.DateTimeFormat('en-GB', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
    ...options,
  }).format(keyToUTCDate(key));
}

export function formatShortKey(key) {
  return new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' }).format(
    keyToUTCDate(key),
  );
}

/** List of IANA timezones (falls back to a short list on older browsers). */
export function listTimezones() {
  try {
    if (typeof Intl.supportedValuesOf === 'function') return Intl.supportedValuesOf('timeZone');
  } catch {
    /* ignore */
  }
  return ['UTC', 'Asia/Dhaka', 'Asia/Kolkata', 'Asia/Karachi', 'Asia/Riyadh', 'Asia/Dubai', 'Europe/London', 'America/New_York'];
}
