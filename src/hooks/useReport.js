import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import { fetchDeedsRange } from '../firebase/db.js';
import { buildReport } from '../lib/reports.js';

/** One-time fetch of a date range + aggregation for the Reports page. */
export function useReport({ start, end, today, dailyGoal }) {
  const { user } = useAuth();
  const [state, setState] = useState({ report: null, loading: true, error: null });

  const load = useCallback(async () => {
    if (!user || !start || !end) return;
    setState((s) => ({ ...s, loading: true, error: null }));
    try {
      const deeds = await fetchDeedsRange(user.uid, start, end);
      setState({ report: buildReport(deeds, { start, end, today, dailyGoal }), loading: false, error: null });
    } catch (error) {
      console.error('[Mizan] report load failed', error);
      setState({ report: null, loading: false, error });
    }
  }, [user, start, end, today, dailyGoal]);

  useEffect(() => {
    load();
  }, [load]);

  return { ...state, reload: load };
}
