import { addDays, compareKeys, formatGregorianKey, formatHijriKey } from '../../lib/dates.js';
import SegmentedControl from '../ui/SegmentedControl.jsx';
import { ChevronLeftIcon, ChevronRightIcon } from '../ui/Icons.jsx';

export const RANGE_MODES = [
  { value: 'day', label: 'Day' },
  { value: 'week', label: 'Week' },
  { value: 'month', label: 'Month' },
  { value: 'year', label: 'Year' },
  { value: 'custom', label: 'Custom' },
];

export const MODE_TO_PERIOD = { day: 'daily', week: 'weekly', month: 'monthly', year: 'yearly' };

export function describeRange(start, end) {
  if (start === end) return formatGregorianKey(start);
  const sameYear = start.slice(0, 4) === end.slice(0, 4);
  return `${formatGregorianKey(start, { weekday: undefined, year: sameYear ? undefined : 'numeric' })} – ${formatGregorianKey(end, {
    weekday: undefined,
  })}`;
}

export function describeHijriRange(start, end) {
  return start === end ? formatHijriKey(start) : `${formatHijriKey(start)} – ${formatHijriKey(end)}`;
}

/** Day / Week / Month / Year / Custom with previous/next navigation. */
export default function RangePicker({ mode, onMode, range, onShift, custom, onCustom, today }) {
  const canGoNext = compareKeys(range.end, today) < 0;
  return (
    <div className="plain-card no-print flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <SegmentedControl label="Report range" value={mode} onChange={onMode} options={RANGE_MODES} />
        {mode !== 'custom' ? (
          <div className="flex items-center gap-1">
            <button type="button" className="icon-btn" onClick={() => onShift(-1)} aria-label="Previous period">
              <ChevronLeftIcon />
            </button>
            <button
              type="button"
              className="btn-ghost px-3 py-1.5 text-xs"
              onClick={() => onShift(0)}
              disabled={compareKeys(range.start, today) <= 0 && compareKeys(range.end, today) >= 0}
            >
              Current
            </button>
            <button type="button" className="icon-btn" onClick={() => onShift(1)} disabled={!canGoNext} aria-label="Next period">
              <ChevronRightIcon />
            </button>
          </div>
        ) : null}
      </div>

      {mode === 'custom' ? (
        <div className="flex flex-wrap items-end gap-3">
          <div>
            <label htmlFor="range-from" className="label">
              From
            </label>
            <input
              id="range-from"
              type="date"
              className="input"
              max={custom.end || today}
              value={custom.start}
              onChange={(e) => e.target.value && onCustom({ ...custom, start: e.target.value })}
            />
          </div>
          <div>
            <label htmlFor="range-to" className="label">
              To
            </label>
            <input
              id="range-to"
              type="date"
              className="input"
              min={custom.start}
              max={today}
              value={custom.end}
              onChange={(e) => e.target.value && onCustom({ ...custom, end: e.target.value })}
            />
          </div>
          <div className="flex flex-wrap gap-2 pb-0.5">
            {[7, 30, 90].map((n) => (
              <button
                key={n}
                type="button"
                className="chip border-gold-500/40 text-xs hover:bg-gold-500/10"
                onClick={() => onCustom({ start: addDays(today, -(n - 1)), end: today })}
              >
                Last {n} days
              </button>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}
