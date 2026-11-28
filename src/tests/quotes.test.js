import { describe, it, expect } from 'vitest';
import quotes from '../data/quotes.json';
import { pickQuote } from '../components/ui/QuoteCard.jsx';

describe('quotes.json', () => {
  it('has real verses, not placeholders', () => {
    expect(quotes.length).toBeGreaterThanOrEqual(10);
    for (const q of quotes) expect(q.text).not.toMatch(/placeholder/i);
  });

  it('gives every verse its Arabic text, an exact reference and the translator', () => {
    for (const q of quotes) {
      expect(q.text.trim().length).toBeGreaterThan(10);
      expect(q.arabic).toMatch(/[؀-ۿ]/); // Arabic script
      expect(q.source).toMatch(/^Surah .+ \d{1,3}:\d{1,3}(–\d{1,3})?( \(opening\))?$/);
      expect(q.translation).toBeTruthy();
      expect(['reminder', 'hope']).toContain(q.theme);
    }
  });

  it('has no duplicate references', () => {
    const refs = quotes.map((q) => q.source);
    expect(new Set(refs).size).toBe(refs.length);
  });

  it('includes enough hope verses for low moods', () => {
    expect(quotes.filter((q) => q.theme === 'hope').length).toBeGreaterThanOrEqual(3);
  });
});

describe('pickQuote', () => {
  const list = [
    { text: 'a', source: 'A', theme: 'reminder' },
    { text: 'b', source: 'B', theme: 'hope' },
    { text: 'c', source: 'C', theme: 'reminder' },
    { text: 'd', source: 'D', theme: 'hope' },
  ];

  it('is stable for a day and changes the next day', () => {
    const today = pickQuote(list, '2026-11-28', 'neutral');
    expect(pickQuote(list, '2026-11-28', 'neutral')).toBe(today);
    expect(pickQuote(list, '2026-11-29', 'neutral')).not.toBe(today);
  });

  it('shows only hope verses when the face is sad', () => {
    for (const mood of ['verySad', 'sad', 'worried']) {
      for (let off = 0; off < 4; off++) expect(pickQuote(list, '2026-11-28', mood, off).theme).toBe('hope');
    }
  });

  it('steps through the pool with the offset and wraps around', () => {
    const seen = new Set([0, 1, 2, 3].map((off) => pickQuote(list, '2026-11-28', 'happy', off).source));
    expect(seen.size).toBe(4);
    expect(pickQuote(list, '2026-11-28', 'happy', 4)).toBe(pickQuote(list, '2026-11-28', 'happy', 0));
  });

  it('returns null for an empty list', () => {
    expect(pickQuote([], '2026-11-28', 'neutral')).toBeNull();
  });
});
