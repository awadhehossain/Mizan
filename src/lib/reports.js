/**
 * Pure aggregation helpers used by the dashboard, the reports page and the exports.
 * A "deed" here is a plain object: { type, title, category, points, dateKey, ... }.
 */
import { addDays, compareKeys, eachDayKey, diffDays } from './dates.js';

export function sumPoints(deeds, type) {
  let total = 0;
  for (const d of deeds) if (d.type === type) total += Number(d.points) || 0;
  return total;
}

export function totalsFor(deeds) {
  const good = sumPoints(deeds, 'good');
  const bad = sumPoints(deeds, 'bad');
  const goodCount = deeds.filter((d) => d.type === 'good').length;
  const badCount = deeds.filter((d) => d.type === 'bad').length;
  return { good, bad, net: good - bad, goodCount, badCount };
}

export function filterByRange(deeds, start, end) {
  return deeds.filter((d) => compareKeys(d.dateKey, start) >= 0 && compareKeys(d.dateKey, end) <= 0);
}

/** Map dateKey → { good, bad, net } for every day in [start, end] (empty days included). */
export function dailyTotals(deeds, start, end) {
  const map = new Map();
  for (const key of eachDayKey(start, end)) map.set(key, { good: 0, bad: 0, net: 0 });
  for (const d of deeds) {
    const row = map.get(d.dateKey);
    if (!row) continue;
    const pts = Number(d.points) || 0;
    if (d.type === 'good') row.good += pts;
    else if (d.type === 'bad') row.bad += pts;
    row.net = row.good - row.bad;
  }
  return map;
}

/** A goal is met when good ≥ target AND bad ≤ limit. */
export function isGoalMet(totals, goal) {
  if (!goal) return false;
  return totals.good >= goal.targetGood && totals.bad <= goal.badLimit;
}

/**
 * Current streak: consecutive days, ending today, that met the daily goal.
 * Today counts if already met; if today isn't met yet, the streak runs up to yesterday
 * (so a streak isn't "broken" just because the day isn't over).
 * `byDay` must cover the days you want to count back through.
 */
export function currentStreak(byDay, today, dailyGoal) {
  if (!dailyGoal) return 0;
  let streak = 0;
  let key = today;
  const todayRow = byDay.get(today);
  if (!todayRow || !isGoalMet(todayRow, dailyGoal)) key = addDays(today, -1);
  while (byDay.has(key) && isGoalMet(byDay.get(key), dailyGoal)) {
    streak += 1;
    key = addDays(key, -1);
  }
  return streak;
}

/** Longest run of consecutive goal-met days inside the map. */
export function bestStreak(byDay, dailyGoal) {
  if (!dailyGoal) return 0;
  let best = 0;
  let run = 0;
  const keys = [...byDay.keys()].sort(compareKeys);
  let prev = null;
  for (const key of keys) {
    const met = isGoalMet(byDay.get(key), dailyGoal);
    if (!met) run = 0;
    else if (run > 0 && prev && diffDays(prev, key) === 1) run += 1; // continues yesterday's run
    else run = 1; // a new run starts
    best = Math.max(best, run);
    prev = key;
  }
  return best;
}

/** % of days in range that met the daily goal (days after `today` are ignored). */
export function goalCompletionRate(byDay, dailyGoal, today) {
  if (!dailyGoal) return null;
  let days = 0;
  let met = 0;
  for (const [key, row] of byDay) {
    if (today && compareKeys(key, today) > 0) continue;
    days += 1;
    if (isGoalMet(row, dailyGoal)) met += 1;
  }
  return days === 0 ? null : Math.round((met / days) * 100);
}

/** Points per category for one type, sorted high → low. */
export function categoryBreakdown(deeds, type) {
  const map = new Map();
  for (const d of deeds) {
    if (d.type !== type) continue;
    map.set(d.category, (map.get(d.category) || 0) + (Number(d.points) || 0));
  }
  return [...map.entries()]
    .map(([category, points]) => ({ category, points }))
    .sort((a, b) => b.points - a.points);
}

/** Most frequent deed titles for one type. */
export function topDeeds(deeds, type, limit = 5) {
  const map = new Map();
  for (const d of deeds) {
    if (d.type !== type) continue;
    const key = d.title.trim().toLowerCase();
    const row = map.get(key) || { title: d.title.trim(), count: 0, points: 0 };
    row.count += 1;
    row.points += Number(d.points) || 0;
    map.set(key, row);
  }
  return [...map.values()]
    .sort((a, b) => b.count - a.count || b.points - a.points || a.title.localeCompare(b.title))
    .slice(0, limit);
}

/**
 * Series for the trend chart. Long ranges are grouped by month so the chart stays readable.
 * Returns [{ key, label, good, bad, net }].
 */
export function trendSeries(byDay, { groupByMonth = false } = {}) {
  const rows = [...byDay.entries()].sort((a, b) => compareKeys(a[0], b[0]));
  if (!groupByMonth) {
    return rows.map(([key, r]) => ({ key, good: r.good, bad: r.bad, net: r.net }));
  }
  const months = new Map();
  for (const [key, r] of rows) {
    const m = key.slice(0, 7);
    const row = months.get(m) || { key: m, good: 0, bad: 0, net: 0 };
    row.good += r.good;
    row.bad += r.bad;
    row.net = row.good - row.bad;
    months.set(m, row);
  }
  return [...months.values()];
}

/** Everything the Reports page and the PDF need, in one call. */
export function buildReport(deeds, { start, end, today, dailyGoal }) {
  const inRange = filterByRange(deeds, start, end);
  const byDay = dailyTotals(inRange, start, end);
  const totals = totalsFor(inRange);
  const dayCount = byDay.size;
  return {
    start,
    end,
    deeds: [...inRange].sort((a, b) => compareKeys(b.dateKey, a.dateKey)),
    totals,
    byDay,
    completion: goalCompletionRate(byDay, dailyGoal, today),
    bestStreak: bestStreak(byDay, dailyGoal),
    goodByCategory: categoryBreakdown(inRange, 'good'),
    badByCategory: categoryBreakdown(inRange, 'bad'),
    topGood: topDeeds(inRange, 'good'),
    topBad: topDeeds(inRange, 'bad'),
    trend: trendSeries(byDay, { groupByMonth: dayCount > 62 }),
    groupedByMonth: dayCount > 62,
  };
}
