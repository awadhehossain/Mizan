import { lazy, Suspense, useMemo } from 'react';
import { PERIOD_LABELS, PERIOD_SHORT, PERIODS } from '../../lib/dates.js';
import ErrorBoundary from '../ui/ErrorBoundary.jsx';
import SegmentedControl from '../ui/SegmentedControl.jsx';
import StreakBadge from '../goals/StreakBadge.jsx';

const MoodFace = lazy(() => import('./MoodFace.jsx'));

function hasWebGL() {
  try {
    const c = document.createElement('canvas');
    return Boolean(c.getContext('webgl2') || c.getContext('webgl'));
  } catch {
    return false;
  }
}

/** 2D stand-in while Three.js loads, or when WebGL isn't available. */
function FlatFace({ state, height }) {
  return (
    <div style={{ height }} className="flex items-center justify-center" aria-hidden="true">
      <span className="text-[7.5rem] leading-none drop-shadow-lg">{state.emoji}</span>
    </div>
  );
}

/** A balance-scale meter: −1 (bad outweighs) … +1 (goal reached). */
function ScoreMeter({ score }) {
  const pct = ((Math.max(-1, Math.min(1, score)) + 1) / 2) * 100;
  return (
    <div className="w-full max-w-xs">
      <div
        role="meter"
        aria-label="Mood score"
        aria-valuemin={-100}
        aria-valuemax={100}
        aria-valuenow={Math.round(score * 100)}
        className="relative h-2.5 rounded-full bg-linear-to-r from-rose-600 via-slate-400 to-gold-500"
      >
        <span
          className="absolute top-1/2 h-5 w-5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-ivory-50 bg-navy-900 shadow transition-[left] duration-700 dark:border-navy-900 dark:bg-gold-300"
          style={{ left: `${pct}%` }}
        />
      </div>
      <div className="muted mt-1 flex justify-between text-[10px] font-semibold tracking-wide uppercase">
        <span>Bad heavier</span>
        <span>Balanced</span>
        <span>Goal</span>
      </div>
    </div>
  );
}

/** Card with the 3D face, its state label/message, and which period drives it. */
export default function MoodPanel({ mood, drivenBy, onChangePeriod, progress, goals, streak, streakCapped, height = 250 }) {
  const webgl = useMemo(hasWebGL, []);
  const { score, state } = mood;
  const p = progress[drivenBy];
  const activePeriods = PERIODS.filter((per) => goals[per]?.active);
  const target = p.goal?.targetGood ?? 10;
  const limit = p.goal?.badLimit ?? 3;

  return (
    <section className="arch-card flex flex-col items-center gap-3 text-center" aria-labelledby="mood-title">
      <h2 id="mood-title" className="sr-only">
        Your mood face
      </h2>
      {activePeriods.length > 1 ? (
        <SegmentedControl
          size="sm"
          label="Which goal period drives the face"
          value={drivenBy}
          onChange={onChangePeriod}
          options={activePeriods.map((per) => ({ value: per, label: PERIOD_SHORT[per] }))}
        />
      ) : null}

      <div className="relative w-full">
        {webgl ? (
          <ErrorBoundary fallback={<FlatFace state={state} height={height} />}>
            <Suspense fallback={<FlatFace state={state} height={height} />}>
              <MoodFace score={score} height={height} />
            </Suspense>
          </ErrorBoundary>
        ) : (
          <FlatFace state={state} height={height} />
        )}
      </div>

      <div aria-live="polite">
        <p className="font-display text-2xl font-bold text-gold-600 dark:text-gold-300">{state.label}</p>
        <p className="muted mx-auto max-w-xs text-sm">{state.message}</p>
      </div>
      <ScoreMeter score={score} />
      <p className="text-xs">
        <span className="font-semibold">{PERIOD_LABELS[drivenBy]}:</span>{' '}
        <span className="text-jade-600 dark:text-jade-300">+{p.totals.good}</span> /{' '}
        <span className="text-rose-700 dark:text-rose-300">−{p.totals.bad}</span>
        <span className="muted">
          {' '}
          · target {target}, limit {limit}
        </span>
      </p>
      <StreakBadge streak={streak} capped={streakCapped} dailyActive={Boolean(goals.daily?.active)} />
    </section>
  );
}
