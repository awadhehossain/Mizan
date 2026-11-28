import { PERIOD_LABELS } from '../../lib/dates.js';
import ProgressRing from '../ui/ProgressRing.jsx';
import { CheckIcon } from '../ui/Icons.jsx';

/** Ring = good points toward the target; bar = bad points against the limit. */
export default function GoalProgressCard({ progress, compact = false }) {
  const { period, goal, totals, met } = progress;
  if (!goal) return null;
  const goodPct = totals.good / Math.max(goal.targetGood, 1);
  const badPct = goal.badLimit > 0 ? totals.bad / goal.badLimit : totals.bad > 0 ? 1 : 0;
  const overLimit = totals.bad > goal.badLimit;

  return (
    <div
      className={`plain-card relative flex items-center gap-4 ${compact ? 'p-4' : ''} ${
        met ? 'border-gold-500/70 ring-1 ring-gold-500/40' : ''
      }`}
    >
      <ProgressRing
        value={goodPct}
        size={compact ? 76 : 92}
        stroke={compact ? 8 : 9}
        className={met ? 'text-gold-500' : 'text-jade-500'}
        label={`${PERIOD_LABELS[period]}: ${Math.round(goodPct * 100)}% of good-deed goal`}
      >
        <span className="text-lg leading-none font-bold">{Math.min(999, Math.round(goodPct * 100))}%</span>
      </ProgressRing>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <h3 className="font-display text-base font-bold">{PERIOD_LABELS[period]}</h3>
          {met ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-gold-500/20 px-2 py-0.5 text-[11px] font-bold text-gold-600 dark:text-gold-300">
              <CheckIcon className="h-3 w-3" /> Goal met
            </span>
          ) : null}
        </div>
        <p className="mt-0.5 text-sm">
          <span className="font-semibold text-jade-600 dark:text-jade-300">{totals.good}</span>
          <span className="muted"> / {goal.targetGood} good pts</span>
        </p>
        <div className="mt-2">
          <div className="h-1.5 overflow-hidden rounded-full bg-navy-900/10 dark:bg-ivory-100/10" aria-hidden="true">
            <div
              className={`h-full rounded-full transition-[width] duration-700 ${overLimit ? 'bg-rose-600' : 'bg-rose-400/80'}`}
              style={{ width: `${Math.min(100, badPct * 100)}%` }}
            />
          </div>
          <p className={`mt-1 text-xs ${overLimit ? 'font-semibold text-rose-700 dark:text-rose-300' : 'muted'}`}>
            {totals.bad} / {goal.badLimit} bad pts {overLimit ? '— over the limit' : 'allowed'}
          </p>
        </div>
      </div>
    </div>
  );
}
