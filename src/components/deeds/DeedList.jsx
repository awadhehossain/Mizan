import { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useAuth } from '../../context/AuthContext.jsx';
import { deleteDeed, restoreDeed } from '../../firebase/db.js';
import { addDays, compareKeys, formatGregorianKey, formatHijriKey } from '../../lib/dates.js';
import { signedPoints, timeOf } from '../../lib/deedMeta.js';
import { totalsFor } from '../../lib/reports.js';
import SegmentedControl from '../ui/SegmentedControl.jsx';
import { ChevronLeftIcon, ChevronRightIcon, EditIcon, TrashIcon } from '../ui/Icons.jsx';
import { useToast } from '../ui/Toast.jsx';

/**
 * The deeds of one day with type/category filters. Defaults to today; the arrows let
 * the user go back (within the loaded window) to fix yesterday's entries.
 */
export default function DeedList({ deeds, loading, day, onDayChange, minDay, today, onEdit }) {
  const { user, settings } = useAuth();
  const toast = useToast();
  const [type, setType] = useState('all');
  const [category, setCategory] = useState('all');

  const ofDay = useMemo(
    () =>
      deeds
        .filter((d) => d.dateKey === day)
        .sort((a, b) => (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0)),
    [deeds, day],
  );
  const categoriesOfDay = useMemo(() => [...new Set(ofDay.map((d) => d.category))].sort(), [ofDay]);
  const shown = ofDay.filter((d) => (type === 'all' || d.type === type) && (category === 'all' || d.category === category));
  const totals = totalsFor(ofDay);
  const isToday = day === today;

  const remove = (deed) => {
    deleteDeed(user.uid, deed.id).catch((err) => toast.error(`Couldn’t delete: ${err.message}`));
    toast.show(`Deleted “${deed.title}”`, { action: { label: 'Undo', onClick: () => restoreDeed(user.uid, deed) } });
  };

  return (
    <section className="plain-card" aria-labelledby="deed-list-title">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1">
          <button
            type="button"
            className="icon-btn"
            onClick={() => onDayChange(addDays(day, -1))}
            disabled={compareKeys(day, minDay) <= 0}
            aria-label="Previous day"
          >
            <ChevronLeftIcon />
          </button>
          <div className="px-1 text-center">
            <h2 id="deed-list-title" className="heading text-lg leading-tight">
              {isToday ? 'Today’s deeds' : formatGregorianKey(day, { year: undefined })}
            </h2>
            <p className="muted text-xs">{formatHijriKey(day)}</p>
          </div>
          <button
            type="button"
            className="icon-btn"
            onClick={() => onDayChange(addDays(day, 1))}
            disabled={compareKeys(day, today) >= 0}
            aria-label="Next day"
          >
            <ChevronRightIcon />
          </button>
        </div>
        <p className="text-sm font-semibold">
          <span className="text-jade-600 dark:text-jade-300">+{totals.good} good</span>
          <span className="muted mx-2">·</span>
          <span className="text-rose-700 dark:text-rose-300">−{totals.bad} bad</span>
        </p>
      </div>

      <div className="mb-4 flex flex-wrap items-center gap-3">
        <SegmentedControl
          size="sm"
          label="Filter by type"
          value={type}
          onChange={setType}
          options={[
            { value: 'all', label: `All (${ofDay.length})` },
            { value: 'good', label: `Good (${totals.goodCount})` },
            { value: 'bad', label: `Bad (${totals.badCount})` },
          ]}
        />
        <label className="sr-only" htmlFor="deed-cat-filter">
          Filter by category
        </label>
        <select
          id="deed-cat-filter"
          className="input w-auto py-1.5 text-xs"
          value={category}
          onChange={(e) => setCategory(e.target.value)}
        >
          <option value="all">All categories</option>
          {categoriesOfDay.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
      </div>

      {loading && !deeds.length ? (
        <p className="muted py-6 text-center text-sm">Loading…</p>
      ) : shown.length === 0 ? (
        <p className="muted py-8 text-center text-sm">
          {ofDay.length ? 'Nothing matches these filters.' : isToday ? 'No deeds yet today — start with something good.' : 'No deeds logged on this day.'}
        </p>
      ) : (
        <ul className="divide-y divide-gold-500/10">
          <AnimatePresence initial={false}>
            {shown.map((d) => (
              <motion.li
                key={d.id}
                layout
                initial={{ opacity: 0, x: -8 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 8 }}
                transition={{ duration: 0.2 }}
                className="flex items-start gap-3 py-3"
              >
                <span
                  aria-hidden="true"
                  className={`mt-1 h-9 w-1.5 shrink-0 rounded-full ${d.type === 'good' ? 'bg-jade-500' : 'bg-rose-600'}`}
                />
                <div className="min-w-0 flex-1">
                  <p className="font-semibold">
                    <span className="sr-only">{d.type === 'good' ? 'Good deed: ' : 'Bad deed: '}</span>
                    {d.title}
                  </p>
                  <p className="muted text-xs">
                    {d.category}
                    {timeOf(d.createdAt, settings.timezone) ? ` · ${timeOf(d.createdAt, settings.timezone)}` : ''}
                  </p>
                  {d.note ? <p className="mt-1 text-sm break-words opacity-85">{d.note}</p> : null}
                </div>
                <span
                  className={`shrink-0 rounded-full px-2 py-0.5 text-sm font-bold ${
                    d.type === 'good'
                      ? 'bg-jade-500/15 text-jade-700 dark:text-jade-300'
                      : 'bg-rose-500/15 text-rose-700 dark:text-rose-300'
                  }`}
                >
                  {signedPoints(d)}
                </span>
                <div className="flex shrink-0">
                  <button type="button" className="icon-btn" onClick={() => onEdit(d)} aria-label={`Edit ${d.title}`}>
                    <EditIcon className="h-4 w-4" />
                  </button>
                  <button type="button" className="icon-btn" onClick={() => remove(d)} aria-label={`Delete ${d.title}`}>
                    <TrashIcon className="h-4 w-4" />
                  </button>
                </div>
              </motion.li>
            ))}
          </AnimatePresence>
        </ul>
      )}
    </section>
  );
}
