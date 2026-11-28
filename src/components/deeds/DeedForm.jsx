import { useEffect, useId, useRef, useState } from 'react';
import { useAuth } from '../../context/AuthContext.jsx';
import { addDeed, deleteDeed, restoreDeed, updateDeed } from '../../firebase/db.js';
import { compareKeys, isDateKey } from '../../lib/dates.js';
import { POINT_LABELS } from '../../lib/deedMeta.js';
import Modal from '../ui/Modal.jsx';
import SegmentedControl from '../ui/SegmentedControl.jsx';
import { TrashIcon } from '../ui/Icons.jsx';
import { useToast } from '../ui/Toast.jsx';

const EMPTY = { type: 'good', title: '', category: '', points: 2, note: '', dateKey: '' };

/**
 * Add / edit a deed. Pass `deed` with an `id` to edit; pass { type } (or nothing) to add.
 * Writes are optimistic: the dialog closes at once and Firestore syncs in the background.
 */
export default function DeedForm({ open, onClose, deed, today, presets = [] }) {
  const { user, categories } = useAuth();
  const toast = useToast();
  const [form, setForm] = useState(EMPTY);
  const [error, setError] = useState('');
  const ids = { title: useId(), category: useId(), note: useId(), date: useId(), list: useId() };
  const editing = Boolean(deed?.id);

  // Fill the form only when the dialog OPENS — not on every live update while the user types.
  const wasOpen = useRef(false);
  useEffect(() => {
    if (open && !wasOpen.current) {
      setError('');
      setForm({
        ...EMPTY,
        category: categories[0] || 'Other',
        dateKey: today,
        ...(deed || {}),
        note: deed?.note || '',
      });
    }
    wasOpen.current = open;
  }, [open, deed, today, categories]);

  const set = (patch) => setForm((f) => ({ ...f, ...patch }));
  const sameType = presets.filter((p) => p.type === form.type);

  // Picking a preset title fills in its category and points.
  const onTitle = (title) => {
    const match = sameType.find((p) => p.title.toLowerCase() === title.trim().toLowerCase());
    set(match ? { title, category: match.category, points: match.points } : { title });
  };

  const categoryOptions = categories.includes(form.category) || !form.category ? categories : [...categories, form.category];

  const submit = (e) => {
    e.preventDefault();
    if (!form.title.trim()) return setError('Please give the deed a short title.');
    if (!isDateKey(form.dateKey)) return setError('Please pick a valid date.');
    if (compareKeys(form.dateKey, today) > 0) return setError('You can’t log a deed in the future.');

    const data = { ...form, points: Number(form.points) };
    const fail = (err) => toast.error(`Couldn’t save: ${err.message}`);
    if (editing) {
      updateDeed(user.uid, deed.id, data).catch(fail);
      toast.success('Deed updated');
    } else {
      const { promise } = addDeed(user.uid, data);
      promise.catch(fail);
      toast.success(`${data.type === 'good' ? 'Good' : 'Bad'} deed logged`);
    }
    onClose();
  };

  const remove = () => {
    const snapshot = { ...deed };
    deleteDeed(user.uid, deed.id).catch((err) => toast.error(`Couldn’t delete: ${err.message}`));
    toast.show(`Deleted “${deed.title}”`, { action: { label: 'Undo', onClick: () => restoreDeed(user.uid, snapshot) } });
    onClose();
  };

  return (
    <Modal open={open} onClose={onClose} title={editing ? 'Edit deed' : 'Log a deed'}>
      <form onSubmit={submit} className="space-y-4" noValidate>
        <div>
          <span className="label">Type</span>
          <SegmentedControl
            label="Deed type"
            value={form.type}
            onChange={(type) => set({ type })}
            options={[
              { value: 'good', label: 'Good deed', activeClassName: 'bg-jade-600 text-ivory-50 shadow-sm' },
              { value: 'bad', label: 'Bad deed', activeClassName: 'bg-rose-700 text-ivory-50 shadow-sm' },
            ]}
          />
        </div>

        <div>
          <label htmlFor={ids.title} className="label">
            What did you do?
          </label>
          <input
            id={ids.title}
            data-autofocus
            className="input"
            list={ids.list}
            maxLength={100}
            value={form.title}
            onChange={(e) => onTitle(e.target.value)}
            placeholder={form.type === 'good' ? 'e.g. Visited a sick friend' : 'e.g. Spoke harshly'}
            required
          />
          <datalist id={ids.list}>
            {sameType.map((p) => (
              <option key={p.id} value={p.title} />
            ))}
          </datalist>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor={ids.category} className="label">
              Category
            </label>
            <select
              id={ids.category}
              className="input"
              value={form.category}
              onChange={(e) => set({ category: e.target.value })}
            >
              {categoryOptions.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor={ids.date} className="label">
              Date
            </label>
            <input
              id={ids.date}
              type="date"
              className="input"
              max={today}
              value={form.dateKey}
              onChange={(e) => set({ dateKey: e.target.value })}
            />
          </div>
        </div>

        <fieldset>
          <legend className="label">Weight</legend>
          <div className="grid grid-cols-5 gap-2">
            {[1, 2, 3, 4, 5].map((n) => {
              const active = Number(form.points) === n;
              return (
                <button
                  key={n}
                  type="button"
                  onClick={() => set({ points: n })}
                  aria-pressed={active}
                  className={`flex flex-col items-center rounded-xl border px-1 py-2 text-xs transition ${
                    active
                      ? form.type === 'good'
                        ? 'border-jade-500 bg-jade-600 text-ivory-50'
                        : 'border-rose-500 bg-rose-700 text-ivory-50'
                      : 'border-navy-900/15 hover:border-gold-500 dark:border-ivory-100/15'
                  }`}
                >
                  <span className="text-base font-bold">{n}</span>
                  <span className="opacity-80">{POINT_LABELS[n]}</span>
                </button>
              );
            })}
          </div>
        </fieldset>

        <div>
          <label htmlFor={ids.note} className="label">
            Note <span className="font-normal normal-case opacity-70">(optional, private)</span>
          </label>
          <textarea
            id={ids.note}
            className="input min-h-20"
            maxLength={500}
            value={form.note}
            onChange={(e) => set({ note: e.target.value })}
            placeholder="A short reflection…"
          />
        </div>

        {error ? (
          <p role="alert" className="text-sm font-medium text-rose-700 dark:text-rose-300">
            {error}
          </p>
        ) : null}

        <div className="flex flex-wrap items-center gap-3 pt-2">
          {editing ? (
            <button type="button" className="btn-danger" onClick={remove}>
              <TrashIcon className="h-4 w-4" /> Delete
            </button>
          ) : null}
          <div className="ml-auto flex gap-3">
            <button type="button" className="btn-ghost" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className={form.type === 'good' ? 'btn-good' : 'btn-bad'}>
              {editing ? 'Save changes' : 'Log deed'}
            </button>
          </div>
        </div>
      </form>
    </Modal>
  );
}
