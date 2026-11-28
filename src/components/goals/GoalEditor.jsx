import { useEffect, useId, useState } from 'react';
import { useAuth } from '../../context/AuthContext.jsx';
import { saveGoal } from '../../firebase/db.js';
import { PERIOD_LABELS, PERIOD_NAMES, formatShortKey } from '../../lib/dates.js';
import { useToast } from '../ui/Toast.jsx';

const HINTS = {
  daily: 'Resets every day at midnight (your timezone).',
  weekly: 'Runs from your chosen week start day.',
  monthly: 'Calendar month.',
  yearly: 'Calendar year (1 Jan – 31 Dec).',
};

/** Edit one period's goal: on/off, target good points, bad-points limit. */
export default function GoalEditor({ period, goal, progress }) {
  const { user } = useAuth();
  const toast = useToast();
  const ids = { active: useId(), target: useId(), limit: useId() };
  const [form, setForm] = useState({ targetGood: 10, badLimit: 3, active: false });

  useEffect(() => {
    if (goal) setForm({ targetGood: goal.targetGood, badLimit: goal.badLimit, active: goal.active });
  }, [goal]);

  const dirty = goal
    ? Number(form.targetGood) !== goal.targetGood || Number(form.badLimit) !== goal.badLimit || form.active !== goal.active
    : true;
  const targetOk = Number.isInteger(Number(form.targetGood)) && Number(form.targetGood) >= 1 && Number(form.targetGood) <= 100000;
  const limitOk = Number.isInteger(Number(form.badLimit)) && Number(form.badLimit) >= 0 && Number(form.badLimit) <= 100000;

  const save = async (e) => {
    e.preventDefault();
    if (!targetOk || !limitOk) return;
    // Don't wait for the server: the local cache applies the write at once (works offline too).
    saveGoal(user.uid, period, form, goal).catch((err) => toast.error(`Couldn’t save goal: ${err.message}`));
    toast.success(`${PERIOD_NAMES[period]} goal saved`);
  };

  const range = progress?.range;

  return (
    <form onSubmit={save} className={`arch-card transition ${form.active ? '' : 'opacity-80'}`}>
      <div className="mb-4 flex items-start justify-between gap-3">
        <div>
          <h2 className="heading text-xl">{PERIOD_NAMES[period]} goal</h2>
          <p className="muted text-xs">{HINTS[period]}</p>
          {range ? (
            <p className="muted mt-1 text-xs">
              Current: {range.start === range.end ? formatShortKey(range.start) : `${formatShortKey(range.start)} – ${formatShortKey(range.end)}`}
            </p>
          ) : null}
        </div>
        <label htmlFor={ids.active} className="flex cursor-pointer items-center gap-2 text-sm font-semibold">
          <span>{form.active ? 'On' : 'Off'}</span>
          <span className="relative inline-flex">
            <input
              id={ids.active}
              type="checkbox"
              role="switch"
              className="peer sr-only"
              checked={form.active}
              onChange={(e) => setForm((f) => ({ ...f, active: e.target.checked }))}
            />
            <span className="h-6 w-11 rounded-full bg-navy-900/20 transition peer-checked:bg-jade-600 peer-focus-visible:outline-2 peer-focus-visible:outline-gold-500 dark:bg-ivory-100/20" />
            <span className="absolute top-0.5 left-0.5 h-5 w-5 rounded-full bg-white shadow transition peer-checked:translate-x-5" />
          </span>
        </label>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label htmlFor={ids.target} className="label">
            Good points target
          </label>
          <input
            id={ids.target}
            type="number"
            inputMode="numeric"
            min={1}
            max={100000}
            className="input"
            value={form.targetGood}
            onChange={(e) => setForm((f) => ({ ...f, targetGood: e.target.value }))}
            aria-invalid={!targetOk}
          />
        </div>
        <div>
          <label htmlFor={ids.limit} className="label">
            Bad points limit
          </label>
          <input
            id={ids.limit}
            type="number"
            inputMode="numeric"
            min={0}
            max={100000}
            className="input"
            value={form.badLimit}
            onChange={(e) => setForm((f) => ({ ...f, badLimit: e.target.value }))}
            aria-invalid={!limitOk}
          />
        </div>
      </div>
      {!targetOk || !limitOk ? (
        <p role="alert" className="mt-2 text-xs text-rose-700 dark:text-rose-300">
          Use whole numbers: target 1 or more, limit 0 or more.
        </p>
      ) : null}

      {progress ? (
        <p className="muted mt-4 text-sm">
          {PERIOD_LABELS[period]} so far: <strong className="text-jade-600 dark:text-jade-300">{progress.totals.good} good</strong> ·{' '}
          <strong className="text-rose-700 dark:text-rose-300">{progress.totals.bad} bad</strong>
        </p>
      ) : null}

      <div className="mt-4 flex justify-end">
        <button type="submit" className="btn-primary" disabled={!dirty || !targetOk || !limitOk}>
          Save
        </button>
      </div>
    </form>
  );
}
