import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useTheme } from '../context/ThemeContext.jsx';
import { logOut } from '../firebase/auth.js';
import { exportAllData, updateDisplayName, updateSettings } from '../firebase/db.js';
import { usePresets } from '../hooks/useDeeds.js';
import { detectTimezone, listTimezones, PERIOD_SHORT, PERIODS } from '../lib/dates.js';
import { downloadBlob } from '../lib/exportCsv.js';
import PresetManager from '../components/deeds/PresetManager.jsx';
import CategoryManager from '../components/deeds/CategoryManager.jsx';
import DeleteAccountDialog from '../components/layout/DeleteAccountDialog.jsx';
import SegmentedControl from '../components/ui/SegmentedControl.jsx';
import { DownloadIcon, LogoutIcon, ShieldIcon } from '../components/ui/Icons.jsx';
import { useToast } from '../components/ui/Toast.jsx';

function Section({ id, title, description, children }) {
  return (
    <section className="plain-card" aria-labelledby={id}>
      <h2 id={id} className="heading text-xl">
        {title}
      </h2>
      {description ? <p className="muted mt-1 mb-4 text-sm">{description}</p> : <div className="mb-4" />}
      {children}
    </section>
  );
}

export default function Settings() {
  const { user, profile, settings, displayName } = useAuth();
  const { theme, setTheme } = useTheme();
  const toast = useToast();
  const navigate = useNavigate();
  const presets = usePresets();
  const timezones = useMemo(listTimezones, []);
  const [name, setName] = useState(profile?.displayName || displayName);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    if (profile?.displayName) setName(profile.displayName);
  }, [profile?.displayName]);

  const save = (patch, label = 'Settings saved') => {
    updateSettings(user.uid, patch).catch((err) => toast.error(`Couldn’t save: ${err.message}`));
    toast.success(label);
  };

  const saveName = (e) => {
    e.preventDefault();
    if (!name.trim()) return;
    updateDisplayName(user.uid, name).catch((err) => toast.error(`Couldn’t save: ${err.message}`));
    toast.success('Name saved');
  };

  const exportJson = async () => {
    setExporting(true);
    try {
      const data = await exportAllData(user.uid);
      downloadBlob(JSON.stringify(data, null, 2), `mizan-export-${new Date().toISOString().slice(0, 10)}.json`, 'application/json');
    } catch (err) {
      toast.error(`Export failed: ${err.message}`);
    } finally {
      setExporting(false);
    }
  };

  const deviceTz = detectTimezone();

  return (
    <div className="space-y-6">
      <header>
        <h1 className="heading text-3xl">Settings</h1>
        <p className="muted mt-1 text-sm">Signed in as {user?.email}</p>
      </header>

      <Section id="s-profile" title="Profile">
        <form onSubmit={saveName} className="flex max-w-md gap-2">
          <label htmlFor="display-name" className="sr-only">
            Display name
          </label>
          <input id="display-name" className="input" maxLength={100} value={name} onChange={(e) => setName(e.target.value)} />
          <button type="submit" className="btn-primary" disabled={!name.trim() || name.trim() === profile?.displayName}>
            Save
          </button>
        </form>
      </Section>

      <Section id="s-appearance" title="Appearance & calendar">
        <div className="grid gap-5 md:grid-cols-2">
          <div>
            <span className="label">Theme</span>
            <SegmentedControl
              label="Theme"
              value={theme}
              onChange={setTheme}
              options={[
                { value: 'dark', label: 'Dark' },
                { value: 'light', label: 'Light' },
              ]}
            />
          </div>
          <div>
            <span className="label">Face follows</span>
            <SegmentedControl
              label="Default period for the mood face"
              value={settings.faceDrivenBy}
              onChange={(v) => save({ faceDrivenBy: v })}
              options={PERIODS.map((p) => ({ value: p, label: PERIOD_SHORT[p] }))}
            />
          </div>
          <div>
            <label htmlFor="week-start" className="label">
              Week starts on
            </label>
            <select
              id="week-start"
              className="input"
              value={settings.weekStart}
              onChange={(e) => save({ weekStart: Number(e.target.value) })}
            >
              <option value={6}>Saturday</option>
              <option value={0}>Sunday</option>
              <option value={1}>Monday</option>
            </select>
          </div>
          <div>
            <label htmlFor="timezone" className="label">
              Timezone
            </label>
            <select id="timezone" className="input" value={settings.timezone} onChange={(e) => save({ timezone: e.target.value })}>
              {(timezones.includes(settings.timezone) ? timezones : [settings.timezone, ...timezones]).map((tz) => (
                <option key={tz} value={tz}>
                  {tz.replace(/_/g, ' ')}
                </option>
              ))}
            </select>
            {deviceTz !== settings.timezone ? (
              <button type="button" className="mt-1 text-xs font-semibold text-jade-600 underline dark:text-gold-300" onClick={() => save({ timezone: deviceTz })}>
                Use this device’s timezone ({deviceTz})
              </button>
            ) : (
              <p className="muted mt-1 text-xs">Days start at midnight in this timezone.</p>
            )}
          </div>
        </div>
      </Section>

      <Section id="s-presets" title="Quick-add presets" description="The one-tap deeds on your dashboard.">
        <PresetManager presets={presets} />
      </Section>

      <Section id="s-categories" title="Categories">
        <CategoryManager />
      </Section>

      <Section id="s-privacy" title="Privacy & your data">
        <div className="mb-5 flex gap-3 rounded-2xl bg-jade-600/10 p-4 text-sm">
          <ShieldIcon className="h-6 w-6 shrink-0 text-jade-600 dark:text-jade-300" />
          <p>
            Your deeds are <strong>private</strong>. Only your account can read them — enforced by Firestore security rules, not just
            the app. There are no public profiles and nothing is shared, in keeping with covering one’s faults.
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <button type="button" className="btn-ghost" onClick={exportJson} disabled={exporting}>
            <DownloadIcon className="h-4 w-4" /> {exporting ? 'Exporting…' : 'Export all my data (JSON)'}
          </button>
          <button
            type="button"
            className="btn-ghost"
            onClick={async () => {
              await logOut();
              navigate('/', { replace: true });
            }}
          >
            <LogoutIcon className="h-4 w-4" /> Sign out
          </button>
        </div>
        <div className="mt-6 rounded-2xl border border-rose-500/40 p-4">
          <h3 className="font-semibold text-rose-700 dark:text-rose-300">Danger zone</h3>
          <p className="muted mb-3 text-sm">Delete your account and every piece of data in it.</p>
          <button type="button" className="btn-danger" onClick={() => setDeleteOpen(true)}>
            Delete my account and all data
          </button>
        </div>
      </Section>

      <DeleteAccountDialog open={deleteOpen} onClose={() => setDeleteOpen(false)} />
    </div>
  );
}
