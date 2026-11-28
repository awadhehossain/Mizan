import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { updateSettings } from '../firebase/db.js';
import { useDeedsRange, usePresets } from '../hooks/useDeeds.js';
import { useNow } from '../hooks/useEnvironment.js';
import { useGoals } from '../hooks/useGoals.js';
import { dashboardWindow, useMood } from '../hooks/useMood.js';
import { formatHijri, PERIOD_NAMES, PERIODS, toDateKey } from '../lib/dates.js';
import MoodPanel from '../components/face/MoodPanel.jsx';
import QuickAdd from '../components/deeds/QuickAdd.jsx';
import DeedForm from '../components/deeds/DeedForm.jsx';
import DeedList from '../components/deeds/DeedList.jsx';
import GoalProgressCard from '../components/goals/GoalProgressCard.jsx';
import Celebration from '../components/goals/Celebration.jsx';
import QuoteCard from '../components/ui/QuoteCard.jsx';
import { useToast } from '../components/ui/Toast.jsx';

export default function Dashboard() {
  const { user, settings, displayName } = useAuth();
  const toast = useToast();
  const now = useNow();
  const today = toDateKey(now, settings.timezone);
  const { goals, loading: goalsLoading } = useGoals();

  // One live listener covering every active goal period + streak history.
  const win = useMemo(() => dashboardWindow(goals, today, settings.weekStart), [goals, today, settings.weekStart]);
  const { deeds, loading, error } = useDeedsRange(win.start, win.end);
  const presets = usePresets();
  const { progress, drivenBy, mood, streak, streakCapped } = useMood({
    deeds,
    goals,
    today,
    weekStart: settings.weekStart,
    faceDrivenBy: settings.faceDrivenBy,
  });

  const [day, setDay] = useState(today);
  useEffect(() => setDay(today), [today]); // roll over at midnight
  const [form, setForm] = useState({ open: false, deed: null });
  const [celebration, setCelebration] = useState('');

  // Celebrate when a goal flips from "not met" to "met" while the user is here.
  // localStorage remembers it, so Undo/redo or a reload doesn't celebrate twice.
  const prevMet = useRef(null);
  useEffect(() => {
    if (loading || goalsLoading) return;
    const metNow = Object.fromEntries(PERIODS.map((p) => [p, progress[p].met]));
    if (prevMet.current) {
      const newlyMet = [...PERIODS].reverse().filter((p) => metNow[p] && !prevMet.current[p]);
      const fresh = newlyMet.filter((p) => {
        const key = `mizan-celebrated:${user.uid}:${p}:${progress[p].range.start}`;
        try {
          if (localStorage.getItem(key)) return false;
          localStorage.setItem(key, '1');
        } catch {
          /* storage unavailable — celebrate anyway */
        }
        return true;
      });
      if (fresh.length) setCelebration(`${PERIOD_NAMES[fresh[0]]} goal reached — Alhamdulillah!`);
    }
    prevMet.current = metNow;
  }, [progress, loading, goalsLoading, user.uid]);

  const endCelebration = useCallback(() => setCelebration(''), []);

  const changeFacePeriod = (period) =>
    updateSettings(user.uid, { faceDrivenBy: period }).catch((err) => toast.error(`Couldn’t save: ${err.message}`));

  const activePeriods = PERIODS.filter((p) => goals[p]?.active);
  const firstName = displayName.split(' ')[0];

  return (
    <div className="space-y-6">
      <section className="text-center">
        <p lang="ar" dir="rtl" className="arabic text-3xl leading-relaxed text-gold-600 md:text-4xl dark:text-gold-400">
          بِسْمِ ٱللَّٰهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ
        </p>
        <h1 className="heading mt-1 text-2xl md:text-3xl">Assalamu alaikum, {firstName}</h1>
        <p className="muted mt-1 text-sm sm:hidden">{formatHijri(now, settings.timezone)}</p>
      </section>

      {error ? (
        <div role="alert" className="plain-card border-rose-500/50 text-sm">
          <strong className="text-rose-700 dark:text-rose-300">Couldn’t load your deeds.</strong> {error.message}
          {error.code === 'permission-denied' ? (
            <span className="muted block mt-1">
              If you just set up Firebase, deploy the security rules (<code>firebase deploy --only firestore:rules</code>) — see README.
            </span>
          ) : null}
        </div>
      ) : null}

      <QuoteCard today={today} moodId={mood.state.id} />

      <div className="grid gap-6 lg:grid-cols-5">
        <div className="lg:col-span-2">
          <MoodPanel
            mood={mood}
            drivenBy={drivenBy}
            onChangePeriod={changeFacePeriod}
            progress={progress}
            goals={goals}
            streak={streak}
            streakCapped={streakCapped}
          />
        </div>
        <div className="space-y-6 lg:col-span-3">
          <QuickAdd presets={presets} today={today} onCustom={(type) => setForm({ open: true, deed: { type } })} />
          {activePeriods.length ? (
            <div className="grid gap-4 sm:grid-cols-2">
              {activePeriods.map((p) => (
                <GoalProgressCard key={p} progress={progress[p]} compact />
              ))}
            </div>
          ) : !goalsLoading ? (
            <div className="plain-card text-sm">
              No goals are switched on.{' '}
              <Link to="/app/goals" className="font-semibold text-jade-600 underline dark:text-gold-300">
                Set a goal
              </Link>{' '}
              to see your progress here.
            </div>
          ) : null}
        </div>
      </div>

      <DeedList
        deeds={deeds}
        loading={loading}
        day={day}
        onDayChange={setDay}
        minDay={win.start}
        today={today}
        onEdit={(deed) => setForm({ open: true, deed })}
      />

      <DeedForm open={form.open} deed={form.deed} today={today} presets={presets} onClose={() => setForm({ open: false, deed: form.deed })} />
      <Celebration message={celebration} onDone={endCelebration} />
    </div>
  );
}
