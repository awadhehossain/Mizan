import { useMemo } from 'react';
import { addDays, compareKeys, diffDays, formatShortKey, isKeyInRange, periodRange } from '../../lib/dates.js';

const GAP = 3;
const LEFT = 30;
const TOP = 18;
// Short ranges get bigger squares so a single month doesn't look lost in the card.
const cellSizeFor = (weeks) => (weeks <= 6 ? 26 : weeks <= 16 ? 18 : 13);
const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/**
 * GitHub-style calendar: one column per week, one square per day.
 * Green = net good day (darker = more), red = net bad day, gold = balanced but active.
 */
export default function CalendarHeatmap({ byDay, start, end, weekStart, today }) {
  const { cells, weeks, months, maxPos, maxNeg, CELL, STEP } = useMemo(() => {
    const first = periodRange('weekly', start, weekStart).start;
    const weekCount = Math.floor(diffDays(first, end) / 7) + 1;
    const cell = cellSizeFor(weekCount);
    const step = cell + GAP;
    let maxP = 0;
    let maxN = 0;
    for (const r of byDay.values()) {
      if (r.net > maxP) maxP = r.net;
      if (r.net < maxN) maxN = r.net;
    }
    const list = [];
    const monthMarks = [];
    let lastMonth = null;
    for (let w = 0; w < weekCount; w++) {
      const colStart = addDays(first, w * 7);
      for (let d = 0; d < 7; d++) {
        const key = addDays(colStart, d);
        if (!isKeyInRange(key, start, end)) continue;
        list.push({ key, x: LEFT + w * step, y: TOP + d * step, row: byDay.get(key) });
        const m = key.slice(5, 7);
        if (m !== lastMonth) {
          monthMarks.push({ x: LEFT + w * step, label: MONTHS[Number(m) - 1] });
          lastMonth = m;
        }
      }
    }
    return { cells: list, weeks: weekCount, months: monthMarks, maxPos: maxP, maxNeg: maxN, CELL: cell, STEP: step };
  }, [byDay, start, end, weekStart]);

  const width = LEFT + weeks * STEP;
  const height = TOP + 7 * STEP;

  const fill = (row, key) => {
    if (today && compareKeys(key, today) > 0) return { fill: 'transparent', stroke: 'currentColor', opacity: 0.12 };
    if (!row || (row.good === 0 && row.bad === 0)) return { fill: 'currentColor', opacity: 0.08 };
    if (row.net > 0) return { fill: '#148a66', opacity: 0.3 + 0.7 * (row.net / Math.max(maxPos, 1)) };
    if (row.net < 0) return { fill: '#be3f4a', opacity: 0.3 + 0.7 * (row.net / Math.min(maxNeg, -1)) };
    return { fill: '#d4af37', opacity: 0.55 };
  };

  return (
    <section className="plain-card" aria-labelledby="heatmap-title">
      <h2 id="heatmap-title" className="heading mb-1 text-lg">
        Calendar
      </h2>
      <p className="muted mb-4 text-xs">Each square is a day. Hover (or long-press) for details.</p>
      <div className="overflow-x-auto pb-2">
        <svg width={width} height={height} className="text-navy-900 dark:text-ivory-100" role="img" aria-label="Calendar heatmap of daily net score">
          {months.map((m, i) => (
            <text key={`${m.label}-${i}`} x={m.x} y={11} fontSize="10" fill="currentColor" opacity="0.6">
              {m.label}
            </text>
          ))}
          {[1, 3, 5].map((d) => (
            <text key={d} x={0} y={TOP + d * STEP + CELL - 3} fontSize="9" fill="currentColor" opacity="0.55">
              {DAY_NAMES[(weekStart + d) % 7]}
            </text>
          ))}
          {cells.map(({ key, x, y, row }) => {
            const f = fill(row, key);
            return (
              <rect
                key={key}
                x={x}
                y={y}
                width={CELL}
                height={CELL}
                rx={CELL > 16 ? 5 : 3}
                fill={f.fill}
                fillOpacity={f.opacity}
                stroke={f.stroke}
                strokeOpacity={f.stroke ? f.opacity : undefined}
              >
                <title>{`${formatShortKey(key)} ${key.slice(0, 4)}: +${row?.good ?? 0} good / −${row?.bad ?? 0} bad`}</title>
              </rect>
            );
          })}
        </svg>
      </div>
      <div className="muted mt-2 flex flex-wrap items-center gap-4 text-xs">
        <span className="flex items-center gap-1.5">
          <span className="h-3 w-3 rounded-sm bg-jade-500" /> net good
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-3 w-3 rounded-sm bg-rose-600" /> net bad
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-3 w-3 rounded-sm bg-gold-500/60" /> balanced
        </span>
        <span>Darker = stronger</span>
      </div>
    </section>
  );
}
