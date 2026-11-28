import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useTheme } from '../../context/ThemeContext.jsx';
import { formatShortKey } from '../../lib/dates.js';

export const GOOD_COLOR = '#148a66';
export const BAD_COLOR = '#be3f4a';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const monthLabel = (ym) => `${MONTHS[Number(ym.slice(5, 7)) - 1]} ${ym.slice(2, 4)}`;

/** Good vs bad points per day (or per month for long ranges). */
export default function TrendChart({ report }) {
  const { theme } = useTheme();
  const dark = theme === 'dark';
  const axis = dark ? 'rgba(248,244,232,0.6)' : 'rgba(11,27,43,0.6)';
  const grid = dark ? 'rgba(248,244,232,0.08)' : 'rgba(11,27,43,0.08)';
  const data = report.trend.map((r) => ({
    ...r,
    label: report.groupedByMonth ? monthLabel(r.key) : formatShortKey(r.key),
  }));

  return (
    <section className="plain-card" aria-labelledby="trend-title">
      <h2 id="trend-title" className="heading mb-1 text-lg">
        Good vs bad over time
      </h2>
      <p className="muted mb-4 text-xs">{report.groupedByMonth ? 'Points per month' : 'Points per day'}</p>
      <div className="h-64" role="img" aria-label={`Bar chart: ${report.totals.good} good points and ${report.totals.bad} bad points in this range`}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 4, right: 4, bottom: 0, left: -18 }} barGap={2}>
            <CartesianGrid vertical={false} stroke={grid} />
            <XAxis dataKey="label" tick={{ fill: axis, fontSize: 11 }} tickLine={false} axisLine={{ stroke: grid }} minTickGap={12} />
            <YAxis allowDecimals={false} tick={{ fill: axis, fontSize: 11 }} tickLine={false} axisLine={false} />
            <Tooltip
              cursor={{ fill: dark ? 'rgba(212,175,55,0.08)' : 'rgba(15,107,79,0.06)' }}
              contentStyle={{
                background: dark ? '#112538' : '#fdfbf5',
                border: '1px solid rgba(212,175,55,0.4)',
                borderRadius: 12,
                color: dark ? '#f8f4e8' : '#0b1b2b',
                fontSize: 12,
              }}
            />
            <Legend wrapperStyle={{ fontSize: 12, color: axis }} />
            <Bar dataKey="good" name="Good" fill={GOOD_COLOR} radius={[4, 4, 0, 0]} maxBarSize={28} />
            <Bar dataKey="bad" name="Bad" fill={BAD_COLOR} radius={[4, 4, 0, 0]} maxBarSize={28} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </section>
  );
}
