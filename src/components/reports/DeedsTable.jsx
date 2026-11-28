import { useState } from 'react';
import { formatShortKey } from '../../lib/dates.js';
import { signedPoints } from '../../lib/deedMeta.js';

const PREVIEW = 30;

/** Every entry in the range. Collapsed on screen, always complete when printed. */
export default function DeedsTable({ deeds }) {
  const [expanded, setExpanded] = useState(false);
  return (
    <section className="plain-card" aria-labelledby="entries-title">
      <div className="mb-3 flex items-center justify-between">
        <h2 id="entries-title" className="heading text-lg">
          All entries <span className="muted text-sm font-normal">({deeds.length})</span>
        </h2>
      </div>
      {deeds.length === 0 ? (
        <p className="muted py-6 text-center text-sm">No deeds in this range.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[560px] text-left text-sm">
            <thead>
              <tr className="muted border-b border-gold-500/20 text-xs uppercase">
                <th className="py-2 pr-3 font-semibold">Date</th>
                <th className="py-2 pr-3 font-semibold">Deed</th>
                <th className="py-2 pr-3 font-semibold">Category</th>
                <th className="py-2 pr-3 text-right font-semibold">Points</th>
                <th className="py-2 font-semibold">Note</th>
              </tr>
            </thead>
            <tbody>
              {deeds.map((d, i) => (
                <tr
                  key={d.id}
                  className={`border-b border-gold-500/10 align-top ${!expanded && i >= PREVIEW ? 'hidden print:table-row' : ''}`}
                >
                  <td className="py-2 pr-3 whitespace-nowrap">{formatShortKey(d.dateKey)}</td>
                  <td className="py-2 pr-3 font-medium">
                    <span className={`mr-2 inline-block h-2 w-2 rounded-full ${d.type === 'good' ? 'bg-jade-500' : 'bg-rose-600'}`} aria-hidden="true" />
                    <span className="sr-only">{d.type === 'good' ? 'Good: ' : 'Bad: '}</span>
                    {d.title}
                  </td>
                  <td className="py-2 pr-3">{d.category}</td>
                  <td className={`py-2 pr-3 text-right font-bold ${d.type === 'good' ? 'text-jade-600 dark:text-jade-300' : 'text-rose-700 dark:text-rose-300'}`}>
                    {signedPoints(d)}
                  </td>
                  <td className="muted py-2 text-xs break-words">{d.note}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {deeds.length > PREVIEW ? (
            <div className="no-print mt-3 text-center">
              <button type="button" className="btn-ghost text-xs" onClick={() => setExpanded((e) => !e)}>
                {expanded ? 'Show fewer' : `Show all ${deeds.length}`}
              </button>
            </div>
          ) : null}
        </div>
      )}
    </section>
  );
}
