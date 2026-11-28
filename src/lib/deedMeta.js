/** Shared labels for deeds (kept out of components so forms, lists and reports agree). */

export const POINT_LABELS = {
  1: 'Small',
  2: 'Light',
  3: 'Medium',
  4: 'Big',
  5: 'Major',
};

export const TYPE_LABELS = { good: 'Good', bad: 'Bad' };

/** "+3" for good, "−3" for bad (true minus sign, reads better than a hyphen). */
export function signedPoints(deed) {
  return `${deed.type === 'bad' ? '−' : '+'}${deed.points}`;
}

/** "14:05" from a Firestore Timestamp (or nothing if it isn't one). */
export function timeOf(ts, timeZone) {
  try {
    const date = typeof ts?.toDate === 'function' ? ts.toDate() : null;
    if (!date) return '';
    return new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', timeZone }).format(date);
  } catch {
    return '';
  }
}
