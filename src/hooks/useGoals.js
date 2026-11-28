import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import { watchGoals } from '../firebase/db.js';

/** Live goals keyed by period: { daily: {...}, weekly: {...}, ... } */
export function useGoals() {
  const { user } = useAuth();
  const [state, setState] = useState({ goals: {}, loading: true });

  useEffect(() => {
    if (!user) return undefined;
    return watchGoals(
      user.uid,
      (goals) => setState({ goals, loading: false }),
      (err) => {
        console.error('[Mizan] goals listener error', err);
        setState({ goals: {}, loading: false });
      },
    );
  }, [user]);

  return state;
}
