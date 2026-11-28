import { FlameIcon } from '../ui/Icons.jsx';

/** Consecutive days the daily goal was met. */
export default function StreakBadge({ streak, capped = false, dailyActive = true }) {
  if (!dailyActive) {
    return <p className="muted text-xs">Turn on the daily goal to track a streak.</p>;
  }
  const lit = streak > 0;
  return (
    <div
      className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-sm font-semibold ${
        lit ? 'border-gold-500/60 bg-gold-500/15 text-gold-600 dark:text-gold-300' : 'border-navy-900/15 muted dark:border-ivory-100/15'
      }`}
      aria-label={`Streak: ${streak} day${streak === 1 ? '' : 's'} in a row meeting the daily goal`}
    >
      <FlameIcon className={`h-4 w-4 ${lit ? 'text-gold-500' : ''}`} />
      {streak}
      {capped ? '+' : ''} day{streak === 1 ? '' : 's'} streak
    </div>
  );
}
