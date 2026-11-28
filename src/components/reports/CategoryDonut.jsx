import { useState } from 'react';
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import SegmentedControl from '../ui/SegmentedControl.jsx';

// Harmonious categorical palette (gold, jade, teal, indigo, copper, sky, rose, olive, plum).
const PALETTE = ['#d4af37', '#148a66', '#2f8f9d', '#5b6fc7', '#c4733a', '#5fa8d3', '#be3f4a', '#7a9e3a', '#9b5fa8'];

/** Where the good (or bad) points came from, by category. */
export default function CategoryDonut({ report }) {
  const [type, setType] = useState('good');
  const rows = type === 'good' ? report.goodByCategory : report.badByCategory;
  const total = rows.reduce((s, r) => s + r.points, 0);

  return (
    <section className="plain-card" aria-labelledby="donut-title">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h2 id="donut-title" className="heading text-lg">
          By category
        </h2>
        <SegmentedControl
          size="sm"
          label="Category breakdown type"
          value={type}
          onChange={setType}
          options={[
            { value: 'good', label: 'Good', activeClassName: 'bg-jade-600 text-ivory-50' },
            { value: 'bad', label: 'Bad', activeClassName: 'bg-rose-700 text-ivory-50' },
          ]}
        />
      </div>
      {total === 0 ? (
        <p className="muted py-16 text-center text-sm">No {type} deeds in this range.</p>
      ) : (
        <div className="flex flex-col items-center gap-4 sm:flex-row">
          <div className="relative h-48 w-48 shrink-0" role="img" aria-label={`Donut chart of ${type} points by category`}>
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={rows} dataKey="points" nameKey="category" innerRadius="62%" outerRadius="95%" paddingAngle={2} stroke="none">
                  {rows.map((r, i) => (
                    <Cell key={r.category} fill={PALETTE[i % PALETTE.length]} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{ background: '#112538', border: '1px solid rgba(212,175,55,0.4)', borderRadius: 12, fontSize: 12 }}
                  itemStyle={{ color: '#f8f4e8' }}
                />
              </PieChart>
            </ResponsiveContainer>
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
              <span className="font-display text-2xl font-bold">{total}</span>
              <span className="muted text-[10px] uppercase">points</span>
            </div>
          </div>
          <ul className="w-full space-y-1.5 text-sm">
            {rows.map((r, i) => (
              <li key={r.category} className="flex items-center gap-2">
                <span className="h-3 w-3 shrink-0 rounded-sm" style={{ background: PALETTE[i % PALETTE.length] }} aria-hidden="true" />
                <span className="flex-1 truncate">{r.category}</span>
                <span className="font-semibold">{r.points}</span>
                <span className="muted w-10 text-right text-xs">{Math.round((r.points / total) * 100)}%</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
