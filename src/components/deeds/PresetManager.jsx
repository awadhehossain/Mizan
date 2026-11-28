import { useState } from 'react';
import { useAuth } from '../../context/AuthContext.jsx';
import { addPreset, deletePreset, updatePreset } from '../../firebase/db.js';
import { POINT_LABELS, signedPoints } from '../../lib/deedMeta.js';
import { CheckIcon, CloseIcon, EditIcon, PlusIcon, TrashIcon } from '../ui/Icons.jsx';
import { useToast } from '../ui/Toast.jsx';

const blank = (type = 'good', category = 'Other') => ({ type, title: '', category, points: 2 });

function PresetFields({ value, onChange, categories, idPrefix }) {
  const cats = categories.includes(value.category) ? categories : [...categories, value.category];
  return (
    <div className="grid flex-1 gap-2 sm:grid-cols-[7rem_1fr_9rem_7rem]">
      <label className="sr-only" htmlFor={`${idPrefix}-type`}>
        Type
      </label>
      <select id={`${idPrefix}-type`} className="input py-2" value={value.type} onChange={(e) => onChange({ ...value, type: e.target.value })}>
        <option value="good">Good</option>
        <option value="bad">Bad</option>
      </select>
      <label className="sr-only" htmlFor={`${idPrefix}-title`}>
        Title
      </label>
      <input
        id={`${idPrefix}-title`}
        className="input py-2"
        maxLength={100}
        placeholder="Deed title"
        value={value.title}
        onChange={(e) => onChange({ ...value, title: e.target.value })}
      />
      <label className="sr-only" htmlFor={`${idPrefix}-cat`}>
        Category
      </label>
      <select id={`${idPrefix}-cat`} className="input py-2" value={value.category} onChange={(e) => onChange({ ...value, category: e.target.value })}>
        {cats.map((c) => (
          <option key={c} value={c}>
            {c}
          </option>
        ))}
      </select>
      <label className="sr-only" htmlFor={`${idPrefix}-pts`}>
        Points
      </label>
      <select
        id={`${idPrefix}-pts`}
        className="input py-2"
        value={value.points}
        onChange={(e) => onChange({ ...value, points: Number(e.target.value) })}
      >
        {[1, 2, 3, 4, 5].map((n) => (
          <option key={n} value={n}>
            {n} · {POINT_LABELS[n]}
          </option>
        ))}
      </select>
    </div>
  );
}

/** Add, edit and delete the quick-add presets shown on the dashboard. */
export default function PresetManager({ presets }) {
  const { user, categories } = useAuth();
  const toast = useToast();
  const [draft, setDraft] = useState(() => blank('good', categories[0]));
  const [editing, setEditing] = useState(null); // { id, ...fields }

  const fail = (err) => toast.error(`Couldn’t save preset: ${err.message}`);

  const add = (e) => {
    e.preventDefault();
    if (!draft.title.trim()) return;
    addPreset(user.uid, draft).catch(fail);
    toast.success(`Preset “${draft.title.trim()}” added`);
    setDraft(blank(draft.type, draft.category));
  };

  const saveEdit = () => {
    if (!editing.title.trim()) return;
    const { id, ...fields } = editing;
    updatePreset(user.uid, id, fields).catch(fail);
    setEditing(null);
  };

  const groups = [
    { type: 'good', title: 'Good deeds', items: presets.filter((p) => p.type === 'good') },
    { type: 'bad', title: 'Bad deeds', items: presets.filter((p) => p.type === 'bad') },
  ];

  return (
    <div className="space-y-5">
      {groups.map((g) => (
        <div key={g.type}>
          <h3 className={`mb-2 text-sm font-bold ${g.type === 'good' ? 'text-jade-600 dark:text-jade-300' : 'text-rose-700 dark:text-rose-300'}`}>
            {g.title} ({g.items.length})
          </h3>
          {g.items.length === 0 ? <p className="muted text-sm">None yet.</p> : null}
          <ul className="divide-y divide-gold-500/10">
            {g.items.map((p) =>
              editing?.id === p.id ? (
                <li key={p.id} className="flex flex-col gap-2 py-2 sm:flex-row sm:items-center">
                  <PresetFields value={editing} onChange={setEditing} categories={categories} idPrefix={`edit-${p.id}`} />
                  <div className="flex gap-1">
                    <button type="button" className="icon-btn" onClick={saveEdit} aria-label="Save preset">
                      <CheckIcon />
                    </button>
                    <button type="button" className="icon-btn" onClick={() => setEditing(null)} aria-label="Cancel editing">
                      <CloseIcon />
                    </button>
                  </div>
                </li>
              ) : (
                <li key={p.id} className="flex items-center gap-3 py-2">
                  <span className="flex-1 text-sm font-medium">{p.title}</span>
                  <span className="muted hidden text-xs sm:inline">{p.category}</span>
                  <span className="w-8 text-right text-sm font-bold">{signedPoints(p)}</span>
                  <button type="button" className="icon-btn" onClick={() => setEditing({ ...p })} aria-label={`Edit preset ${p.title}`}>
                    <EditIcon className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    className="icon-btn"
                    onClick={() => deletePreset(user.uid, p.id).catch(fail)}
                    aria-label={`Delete preset ${p.title}`}
                  >
                    <TrashIcon className="h-4 w-4" />
                  </button>
                </li>
              ),
            )}
          </ul>
        </div>
      ))}

      <form onSubmit={add} className="flex flex-col gap-2 rounded-2xl border border-dashed border-gold-500/40 p-3 sm:flex-row sm:items-center">
        <PresetFields value={draft} onChange={setDraft} categories={categories} idPrefix="new-preset" />
        <button type="submit" className="btn-primary" disabled={!draft.title.trim()}>
          <PlusIcon className="h-4 w-4" /> Add
        </button>
      </form>
    </div>
  );
}
