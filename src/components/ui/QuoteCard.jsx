import quotes from '../../data/quotes.json';
import { diffDays } from '../../lib/dates.js';
import StarIcon from './StarIcon.jsx';

/**
 * One reminder per day from src/data/quotes.json (rotates by date).
 * The file ships with placeholders on purpose: add only verified Quran verses / hadith
 * with their references — the app never generates religious text itself.
 */
export default function QuoteCard({ today }) {
  if (!quotes.length) return null;
  const index = ((diffDays('2020-01-01', today) % quotes.length) + quotes.length) % quotes.length;
  const q = quotes[index];
  const placeholder = /^placeholder/i.test(q.text);
  return (
    <figure className="plain-card relative overflow-hidden text-center">
      <StarIcon className="absolute -top-6 -left-6 h-24 w-24 text-gold-500/10" />
      <StarIcon className="absolute -right-6 -bottom-6 h-24 w-24 text-gold-500/10" />
      <blockquote className={`relative mx-auto max-w-2xl font-display text-lg ${placeholder ? 'muted italic' : ''}`}>“{q.text}”</blockquote>
      <figcaption className="muted relative mt-2 text-xs">
        — {q.source}
        {placeholder ? <span className="block opacity-80">(Edit src/data/quotes.json to add your verified reminders.)</span> : null}
      </figcaption>
    </figure>
  );
}
