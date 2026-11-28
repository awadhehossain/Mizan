import { useState } from 'react';
import { motion } from 'framer-motion';
import { useAuth } from '../../context/AuthContext.jsx';
import { addDeed, deleteDeed } from '../../firebase/db.js';
import { signedPoints } from '../../lib/deedMeta.js';
import SegmentedControl from '../ui/SegmentedControl.jsx';
import { PlusIcon } from '../ui/Icons.jsx';
import { useToast } from '../ui/Toast.jsx';

/**
 * Two-tap logging: (1) pick Good / Bad, (2) tap a preset — done.
 * "Custom deed" opens the full form for anything else.
 */
export default function QuickAdd({ presets, today, onCustom }) {
  const { user } = useAuth();
  const toast = useToast();
  const [type, setType] = useState('good');
  const list = presets.filter((p) => p.type === type);
  const good = type === 'good';

  const log = (preset) => {
    const { id, promise } = addDeed(user.uid, { ...preset, note: '', dateKey: today });
    // The write is applied locally at once (offline-friendly); this only fires if the server rejects it.
    promise.catch((err) => toast.error(`Couldn’t save “${preset.title}”: ${err.message}`));
    toast.show(`${good ? 'Good' : 'Bad'} deed logged: “${preset.title}” (${signedPoints(preset)})`, {
      action: { label: 'Undo', onClick: () => deleteDeed(user.uid, id) },
    });
  };

  return (
    <section className="plain-card" aria-labelledby="quick-add-title">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h2 id="quick-add-title" className="heading text-lg">
          Quick add
        </h2>
        <SegmentedControl
          label="Deed type"
          value={type}
          onChange={setType}
          options={[
            { value: 'good', label: 'Good deed', activeClassName: 'bg-jade-600 text-ivory-50 shadow-sm' },
            { value: 'bad', label: 'Bad deed', activeClassName: 'bg-rose-700 text-ivory-50 shadow-sm' },
          ]}
        />
      </div>

      <div className="flex flex-wrap gap-2">
        {list.map((p) => (
          <motion.button
            key={p.id}
            type="button"
            whileTap={{ scale: 0.94 }}
            onClick={() => log(p)}
            className={`chip ${
              good
                ? 'border-jade-500/40 bg-jade-500/10 text-jade-700 hover:bg-jade-500/20 dark:text-jade-300'
                : 'border-rose-500/40 bg-rose-500/10 text-rose-800 hover:bg-rose-500/20 dark:text-rose-200'
            }`}
            aria-label={`Log ${good ? 'good' : 'bad'} deed: ${p.title}, ${p.points} points`}
          >
            <span>{p.title}</span>
            <span className="rounded-full bg-black/5 px-1.5 text-xs font-bold dark:bg-white/10">{signedPoints(p)}</span>
          </motion.button>
        ))}
        <button
          type="button"
          onClick={() => onCustom(type)}
          className="chip border-dashed border-gold-500/60 text-navy-800 hover:bg-gold-500/10 dark:text-gold-300"
        >
          <PlusIcon className="h-4 w-4" /> Custom deed
        </button>
      </div>
      {list.length === 0 ? (
        <p className="muted mt-3 text-sm">No {type} presets yet — add your own in Settings, or use “Custom deed”.</p>
      ) : null}
    </section>
  );
}
