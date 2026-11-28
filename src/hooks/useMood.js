import { useMemo } from 'react';
import { addDays, compareKeys, maxKey, minKey, periodRange, PERIODS } from '../lib/dates.js';
import { computeMood } from '../lib/mood.js';
import { currentStreak, dailyTotals, filterByRange, isGoalMet, totalsFor } from '../lib/reports.js';

/** How many days back we always load, so the streak counter has history to work with. */
export const STREAK_LOOKBACK_DAYS = 90;

/**
 * The single date window the dashboard listens to: the widest ACTIVE goal period,
 * extended back far enough for the streak counter. One listener instead of four.
 */
export function dashboardWindow(goals, today, weekStart) {
  let start = addDays(today, -(STREAK_LOOKBACK_DAYS - 1));
  let end = today;
  for (const period of PERIODS) {
    if (!goals[period]?.active) continue;
    const r = periodRange(period, today, weekStart);
    start = minKey(start, r.start);
    end = maxKey(end, r.end);
  }
  return { start, end };
}

/**
 * Progress for every period + the mood for the period that drives the face.
 * `deeds` must cover dashboardWindow(...).
 */
export function useMood({ deeds, goals, today, weekStart, faceDrivenBy }) {
  return useMemo(() => {
    const progress = {};
    for (const period of PERIODS) {
      const range = periodRange(period, today, weekStart);
      const goal = goals[period];
      const totals = totalsFor(filterByRange(deeds, range.start, range.end));
      progress[period] = {
        period,
        range,
        goal,
        totals,
        met: goal?.active ? isGoalMet(totals, goal) : false,
        mood: computeMood({
          goodPoints: totals.good,
          badPoints: totals.bad,
          targetGood: goal?.targetGood ?? 10,
          badLimit: goal?.badLimit ?? 3,
        }),
      };
    }

    // Fall back to the first active period if the chosen one is switched off.
    const drivenBy = goals[faceDrivenBy]?.active
      ? faceDrivenBy
      : PERIODS.find((p) => goals[p]?.active) || 'daily';

    const lookbackStart = addDays(today, -(STREAK_LOOKBACK_DAYS - 1));
    const byDay = dailyTotals(
      deeds.filter((d) => compareKeys(d.dateKey, today) <= 0),
      lookbackStart,
      today,
    );
    const streak = goals.daily?.active ? currentStreak(byDay, today, goals.daily) : 0;

    return { progress, drivenBy, mood: progress[drivenBy].mood, streak, streakCapped: streak >= STREAK_LOOKBACK_DAYS - 1 };
  }, [deeds, goals, today, weekStart, faceDrivenBy]);
}
