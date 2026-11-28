import { useMemo, useState } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import { useNow } from '../hooks/useEnvironment.js';
import { useGoals } from '../hooks/useGoals.js';
import { useReport } from '../hooks/useReport.js';
import { addDays, compareKeys, diffDays, minKey, periodRange, toDateKey } from '../lib/dates.js';
import { exportCsv } from '../lib/exportCsv.js';
import { exportPdf } from '../lib/exportPdf.js';
import RangePicker, { describeHijriRange, describeRange, MODE_TO_PERIOD } from '../components/reports/RangePicker.jsx';
import SummaryCards from '../components/reports/SummaryCards.jsx';
import TrendChart from '../components/reports/TrendChart.jsx';
import CategoryDonut from '../components/reports/CategoryDonut.jsx';
import CalendarHeatmap from '../components/reports/CalendarHeatmap.jsx';
import TopDeeds from '../components/reports/TopDeeds.jsx';
import DeedsTable from '../components/reports/DeedsTable.jsx';
import { DownloadIcon, PrinterIcon, RefreshIcon } from '../components/ui/Icons.jsx';
import { useToast } from '../components/ui/Toast.jsx';

const MAX_CUSTOM_DAYS = 366 * 3;
const REPORT_TITLES = { day: 'Daily', week: 'Weekly', month: 'Monthly', year: 'Yearly', custom: 'Custom range' };

export default function Reports() {
  const { settings, displayName } = useAuth();
  const toast = useToast();
  const today = toDateKey(useNow(), settings.timezone);
  const { goals } = useGoals();

  const [mode, setMode] = useState('week');
  const [anchor, setAnchor] = useState(today);
  const [custom, setCustom] = useState(() => ({ start: addDays(today, -29), end: today }));
  const [exporting, setExporting] = useState(false);

  const range = useMemo(() => {
    if (mode !== 'custom') return periodRange(MODE_TO_PERIOD[mode], anchor, settings.weekStart);
    let { start, end } = custom;
    if (compareKeys(start, end) > 0) [start, end] = [end, start];
    if (diffDays(start, end) > MAX_CUSTOM_DAYS) start = addDays(end, -MAX_CUSTOM_DAYS);
    return { start, end };
  }, [mode, anchor, custom, settings.weekStart]);

  const dailyGoal = goals.daily?.active ? goals.daily : null;
  const { report, loading, error, reload } = useReport({ start: range.start, end: range.end, today, dailyGoal });

  const shift = (dir) => {
    if (dir === 0) return setAnchor(today);
    const next = dir < 0 ? addDays(range.start, -1) : addDays(range.end, 1);
    setAnchor(minKey(next, today));
  };

  const dayCount = diffDays(range.start, range.end) + 1;

  const onPdf = async () => {
    setExporting(true);
    try {
      await exportPdf(report, { userName: displayName, title: `${REPORT_TITLES[mode]} deeds report` });
    } catch (err) {
      toast.error(`PDF export failed: ${err.message}`);
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="heading text-3xl">Reports</h1>
          <p className="mt-1 text-sm font-semibold">{describeRange(range.start, range.end)}</p>
          <p className="muted text-xs">{describeHijriRange(range.start, range.end)}</p>
        </div>
        <div className="no-print flex flex-wrap gap-2">
          <button type="button" className="btn-ghost" onClick={reload} disabled={loading} aria-label="Refresh report">
            <RefreshIcon className="h-4 w-4" />
          </button>
          <button type="button" className="btn-ghost" onClick={() => window.print()} disabled={!report}>
            <PrinterIcon className="h-4 w-4" /> Print
          </button>
          <button
            type="button"
            className="btn-ghost"
            onClick={() => exportCsv(report.deeds, `mizan-${range.start}_${range.end}.csv`)}
            disabled={!report}
          >
            <DownloadIcon className="h-4 w-4" /> CSV
          </button>
          <button type="button" className="btn-primary" onClick={onPdf} disabled={!report || exporting}>
            <DownloadIcon className="h-4 w-4" /> {exporting ? 'Preparing…' : 'PDF'}
          </button>
        </div>
      </header>

      <RangePicker
        mode={mode}
        onMode={setMode}
        range={range}
        onShift={shift}
        custom={custom}
        onCustom={setCustom}
        today={today}
      />

      {error ? (
        <div role="alert" className="plain-card text-sm">
          <strong className="text-rose-700 dark:text-rose-300">Couldn’t load this report.</strong> {error.message}{' '}
          <button type="button" className="underline" onClick={reload}>
            Try again
          </button>
        </div>
      ) : null}

      {!report ? (
        loading ? (
          <p className="muted py-16 text-center">Loading report…</p>
        ) : null
      ) : (
        <div className={`space-y-6 transition-opacity ${loading ? 'opacity-60' : ''}`}>
          <SummaryCards report={report} />
          {!dailyGoal ? (
            <p className="muted text-xs">Goal completion and streaks use your daily goal — switch it on in Goals to see them.</p>
          ) : null}
          <div className="grid gap-6 lg:grid-cols-5">
            <div className="lg:col-span-3">
              <TrendChart report={report} />
            </div>
            <div className="lg:col-span-2">
              <CategoryDonut report={report} />
            </div>
          </div>
          {/* Short ranges: calendar and top deeds side by side; long ranges: full-width calendar. */}
          <div className={dayCount <= 62 ? 'grid gap-6 lg:grid-cols-[auto_1fr]' : 'space-y-6'}>
            {dayCount >= 7 ? (
              <CalendarHeatmap byDay={report.byDay} start={range.start} end={range.end} weekStart={settings.weekStart} today={today} />
            ) : null}
            <TopDeeds report={report} />
          </div>
          <DeedsTable deeds={report.deeds} />
        </div>
      )}
    </div>
  );
}
