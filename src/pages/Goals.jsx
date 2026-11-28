import { useMemo } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import { useDeedsRange } from '../hooks/useDeeds.js';
import { useNow } from '../hooks/useEnvironment.js';
import { useGoals } from '../hooks/useGoals.js';
import { dashboardWindow, useMood } from '../hooks/useMood.js';
import { PERIODS, toDateKey } from '../lib/dates.js';
import { MOOD_STATES } from '../lib/mood.js';
import GoalEditor from '../components/goals/GoalEditor.jsx';
import StreakBadge from '../components/goals/StreakBadge.jsx';

const STATE_RANGES = ['≤ −0.6', '−0.6 to −0.25', '−0.25 to 0', '0 to 0.25', '0.25 to 0.6', '0.6 to 1', '1 (goal met)'];

export default function Goals() {
  const { settings } = useAuth();
  const today = toDateKey(useNow(), settings.timezone);
  const { goals, loading } = useGoals();
  const win = useMemo(() => dashboardWindow(goals, today, settings.weekStart), [goals, today, settings.weekStart]);
  const { deeds } = useDeedsRange(win.start, win.end);
  const { progress, streak, streakCapped } = useMood({
    deeds,
    goals,
    today,
    weekStart: settings.weekStart,
    faceDrivenBy: settings.faceDrivenBy,
  });

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="heading text-3xl">Goals</h1>
          <p className="muted mt-1 max-w-2xl text-sm">
            Set how many good points you aim for, and how many bad points you’ll allow, for each period. A goal is met when you reach
            the target <em>and</em> stay within the limit.
          </p>
        </div>
        <StreakBadge streak={streak} capped={streakCapped} dailyActive={Boolean(goals.daily?.active)} />
      </header>

      {loading ? (
        <p className="muted py-10 text-center">Loading goals…</p>
      ) : (
        <div className="grid gap-6 md:grid-cols-2">
          {PERIODS.map((p) => (
            <GoalEditor key={p} period={p} goal={goals[p]} progress={goals[p]?.active ? progress[p] : null} />
          ))}
        </div>
      )}

      <section className="plain-card" aria-labelledby="how-title">
        <h2 id="how-title" className="heading mb-2 text-xl">
          How the mood face works
        </h2>
        <p className="muted mb-4 text-sm">
          The face reads the period you pick on the dashboard. Good points lift it, bad points weigh it down — like a scale (mizan).
        </p>
        <pre className="mb-4 overflow-x-auto rounded-xl bg-navy-900/5 p-4 text-xs leading-relaxed dark:bg-navy-950/60">
{`goodProgress = min(goodPoints / target, 1.5)
badPressure  = badPoints / max(limit, 1)
score        = clamp(goodProgress − badPressure, −1, 1)`}
        </pre>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[420px] text-left text-sm">
            <thead>
              <tr className="muted border-b border-gold-500/20 text-xs uppercase">
                <th className="py-2 pr-3">Face</th>
                <th className="py-2 pr-3">State</th>
                <th className="py-2 pr-3">Score</th>
                <th className="py-2">Meaning</th>
              </tr>
            </thead>
            <tbody>
              {MOOD_STATES.map((s, i) => (
                <tr key={s.id} className="border-b border-gold-500/10">
                  <td className="py-2 pr-3 text-xl" aria-hidden="true">
                    {s.emoji}
                  </td>
                  <td className="py-2 pr-3 font-semibold">{s.label}</td>
                  <td className="py-2 pr-3 whitespace-nowrap">{STATE_RANGES[i]}</td>
                  <td className="muted py-2 text-xs">{s.message}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
