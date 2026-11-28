function List({ title, rows, tone }) {
  const color = tone === 'good' ? 'text-jade-600 dark:text-jade-300' : 'text-rose-700 dark:text-rose-300';
  const bar = tone === 'good' ? 'bg-jade-500/20' : 'bg-rose-500/20';
  const max = Math.max(1, ...rows.map((r) => r.count));
  return (
    <div>
      <h3 className={`mb-2 text-sm font-bold ${color}`}>{title}</h3>
      {rows.length === 0 ? (
        <p className="muted text-sm">None in this range.</p>
      ) : (
        <ol className="space-y-1.5">
          {rows.map((r, i) => (
            <li key={r.title} className="relative overflow-hidden rounded-lg px-3 py-2 text-sm">
              <span className={`absolute inset-y-0 left-0 ${bar}`} style={{ width: `${(r.count / max) * 100}%` }} aria-hidden="true" />
              <span className="relative flex items-center gap-2">
                <span className="muted w-4 text-xs">{i + 1}</span>
                <span className="flex-1 truncate font-medium">{r.title}</span>
                <span className="text-xs">
                  ×{r.count} · <span className={color}>{tone === 'good' ? '+' : '−'}{r.points}</span>
                </span>
              </span>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}

/** Most frequent good and bad deeds in the range. */
export default function TopDeeds({ report }) {
  return (
    <section className="plain-card" aria-labelledby="top-title">
      <h2 id="top-title" className="heading mb-4 text-lg">
        Top deeds
      </h2>
      <div className="grid gap-6 sm:grid-cols-2">
        <List title="Most frequent good" rows={report.topGood} tone="good" />
        <List title="Most frequent bad" rows={report.topBad} tone="bad" />
      </div>
    </section>
  );
}
