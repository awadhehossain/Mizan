import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import { watchDeedsRange, watchPresets } from '../firebase/db.js';

/** Live deeds for [start, end]. Re-subscribes only when the range changes. */
export function useDeedsRange(start, end) {
  const { user } = useAuth();
  const [state, setState] = useState({ deeds: [], loading: true, error: null });

  useEffect(() => {
    if (!user || !start || !end) return undefined;
    setState((s) => ({ ...s, loading: true }));
    return watchDeedsRange(
      user.uid,
      start,
      end,
      (deeds) => setState({ deeds, loading: false, error: null }),
      (error) => {
        console.error('[Mizan] deeds listener error', error);
        setState({ deeds: [], loading: false, error });
      },
    );
  }, [user, start, end]);

  return state;
}

/** Live list of the user's quick-add presets. */
export function usePresets() {
  const { user } = useAuth();
  const [presets, setPresets] = useState([]);

  useEffect(() => {
    if (!user) return undefined;
    return watchPresets(user.uid, setPresets, (err) => console.error('[Mizan] presets listener error', err));
  }, [user]);

  return presets;
}
