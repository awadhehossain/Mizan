import { useEffect, useMemo, useState } from 'react';
import quotes from '../../data/quotes.json';
import { diffDays } from '../../lib/dates.js';
import StarIcon from './StarIcon.jsx';
import { RefreshIcon } from './Icons.jsx';

// When the face is down, show a verse about hope and forgiveness instead.
const LOW_MOODS = new Set(['verySad', 'sad', 'worried']);

/**
 * Pick the reminder for a day. Pure, so it's easy to test.
 * `offset` lets the user step to the next verse; `moodId` switches to the "hope" verses.
 */
export function pickQuote(list, today, moodId, offset = 0) {
  const hope = list.filter((q) => q.theme === 'hope');
  const pool = LOW_MOODS.has(moodId) && hope.length ? hope : list;
  if (!pool.length) return null;
  const day = diffDays('2020-01-01', today);
  const i = (((day + offset) % pool.length) + pool.length) % pool.length;
  return pool[i];
}

/**
 * A Quran verse about good and bad deeds, rotating daily (src/data/quotes.json).
 * Arabic: Tanzil Uthmani text. English: Marmaduke Pickthall's translation (public domain).
 * The app never generates religious text — every verse comes from the data file with its reference.
 */
export default function QuoteCard({ today, moodId }) {
  const [offset, setOffset] = useState(0);
  useEffect(() => setOffset(0), [today]); // a new day starts from that day's verse

  const q = useMemo(() => pickQuote(quotes, today, moodId, offset), [today, moodId, offset]);
  if (!q) return null;
  const placeholder = /^placeholder/i.test(q.text);

  return (
    <figure className="plain-card relative overflow-hidden px-6 pt-11 pb-6 text-center sm:px-14 sm:pt-6">
      <StarIcon className="absolute -top-6 -left-6 h-24 w-24 text-gold-500/10" />
      <StarIcon className="absolute -right-6 -bottom-6 h-24 w-24 text-gold-500/10" />
      <button
        type="button"
        onClick={() => setOffset((o) => o + 1)}
        className="icon-btn no-print absolute top-2 right-2 z-10"
        aria-label="Show another verse"
        title="Another verse"
      >
        <RefreshIcon className="h-4 w-4" />
      </button>

      {q.arabic ? (
        <p lang="ar" dir="rtl" className="arabic relative mx-auto max-w-3xl text-2xl leading-loose whitespace-pre-line text-gold-600 md:text-[1.7rem] dark:text-gold-300">
          {q.arabic}
        </p>
      ) : null}
      <blockquote
        className={`relative mx-auto mt-3 max-w-2xl text-base leading-relaxed whitespace-pre-line md:text-lg ${placeholder ? 'muted italic' : ''}`}
      >
        “{q.text}”
      </blockquote>
      <figcaption className="muted relative mt-3 text-xs">
        <cite className="font-semibold text-jade-600 not-italic dark:text-jade-300">{q.source}</cite>
        {q.translation ? <span> · tr. {q.translation}</span> : null}
        {placeholder ? <span className="block opacity-80">(Edit src/data/quotes.json to add your verified reminders.)</span> : null}
      </figcaption>
    </figure>
  );
}
