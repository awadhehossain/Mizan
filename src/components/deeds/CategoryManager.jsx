import { useState } from 'react';
import { useAuth } from '../../context/AuthContext.jsx';
import { updateCategories } from '../../firebase/db.js';
import { CheckIcon, CloseIcon, PlusIcon } from '../ui/Icons.jsx';
import { useToast } from '../ui/Toast.jsx';

/**
 * Add, rename and remove categories. Existing deeds keep the category text they were
 * logged with, so renaming/removing never rewrites history.
 */
export default function CategoryManager() {
  const { user, categories } = useAuth();
  const toast = useToast();
  const [name, setName] = useState('');
  const [renaming, setRenaming] = useState(null); // { from, to }

  const save = (next) => updateCategories(user.uid, next).catch((err) => toast.error(`Couldn’t save categories: ${err.message}`));

  const add = (e) => {
    e.preventDefault();
    const clean = name.trim();
    if (!clean) return;
    if (categories.some((c) => c.toLowerCase() === clean.toLowerCase())) {
      toast.show(`“${clean}” already exists`);
      return;
    }
    save([...categories, clean]);
    setName('');
  };

  const rename = () => {
    const to = renaming.to.trim();
    if (to && to !== renaming.from) save(categories.map((c) => (c === renaming.from ? to : c)));
    setRenaming(null);
  };

  return (
    <div>
      <ul className="mb-4 flex flex-wrap gap-2">
        {categories.map((c) =>
          renaming?.from === c ? (
            <li key={c} className="flex items-center gap-1">
              <label className="sr-only" htmlFor="rename-cat">
                New name for {c}
              </label>
              <input
                id="rename-cat"
                autoFocus
                className="input w-36 py-1.5"
                maxLength={40}
                value={renaming.to}
                onChange={(e) => setRenaming({ ...renaming, to: e.target.value })}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') rename();
                  if (e.key === 'Escape') setRenaming(null);
                }}
              />
              <button type="button" className="icon-btn" onClick={rename} aria-label="Save name">
                <CheckIcon className="h-4 w-4" />
              </button>
            </li>
          ) : (
            <li key={c} className="chip border-gold-500/40 pr-1">
              <button type="button" className="hover:underline" onClick={() => setRenaming({ from: c, to: c })} title="Rename">
                {c}
              </button>
              <button
                type="button"
                className="rounded-full p-0.5 opacity-60 hover:bg-rose-500/15 hover:opacity-100 disabled:hidden"
                onClick={() => save(categories.filter((x) => x !== c))}
                disabled={categories.length <= 1}
                aria-label={`Remove category ${c}`}
              >
                <CloseIcon className="h-3.5 w-3.5" />
              </button>
            </li>
          ),
        )}
      </ul>
      <form onSubmit={add} className="flex gap-2">
        <label className="sr-only" htmlFor="new-cat">
          New category
        </label>
        <input
          id="new-cat"
          className="input max-w-xs"
          maxLength={40}
          placeholder="New category"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
        <button type="submit" className="btn-ghost" disabled={!name.trim() || categories.length >= 40}>
          <PlusIcon className="h-4 w-4" /> Add
        </button>
      </form>
      <p className="muted mt-2 text-xs">Click a category to rename it. Past entries keep the name they were logged with.</p>
    </div>
  );
}
