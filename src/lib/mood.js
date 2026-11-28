/**
 * Mood engine — a pure function, so it's easy to unit test and reuse.
 *
 *   goodProgress = min(goodPoints / targetGood, 1.5)
 *   badPressure  = badPoints / max(badLimit, 1)
 *   moodScore    = clamp(goodProgress − badPressure, −1, 1)
 *
 * The 3D face reads `score` continuously (smooth expressions); the `state` is a
 * readable label for the UI and screen readers.
 */

// `emoji` is the 2D fallback used when WebGL isn't available.
export const MOOD_STATES = [
  {
    id: 'verySad',
    label: 'Very sad',
    emoji: '😢',
    message: 'Pause, reflect and turn back to good. A new deed can change everything.',
  },
  { id: 'sad', label: 'Sad', emoji: '😞', message: 'The bad is outweighing the good. One good deed is a fresh start.' },
  { id: 'worried', label: 'Worried', emoji: '😟', message: 'The scale is tipping. Add a good deed to balance it.' },
  { id: 'neutral', label: 'Neutral', emoji: '😐', message: 'A fresh page. Bismillah — begin with something good.' },
  { id: 'content', label: 'Content', emoji: '🙂', message: 'Good start. Keep the momentum going.' },
  { id: 'happy', label: 'Happy', emoji: '😄', message: 'Alhamdulillah — great progress. Almost there!' },
  { id: 'radiant', label: 'Radiant', emoji: '🤩', message: 'MashaAllah! Goal reached. May it be accepted.' },
];

export function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

/**
 * Thresholds (score → state):
 *   ≤ −0.6 very sad | ≤ −0.25 sad | < 0 worried | < 0.25 neutral
 *   < 0.6 content   | < 1 happy   | ≥ 1 radiant
 */
export function moodStateFromScore(score) {
  const s = Number.isFinite(score) ? score : 0;
  if (s <= -0.6) return MOOD_STATES[0];
  if (s <= -0.25) return MOOD_STATES[1];
  if (s < 0) return MOOD_STATES[2];
  if (s < 0.25) return MOOD_STATES[3];
  if (s < 0.6) return MOOD_STATES[4];
  if (s < 1) return MOOD_STATES[5];
  return MOOD_STATES[6];
}

export function computeMood({ goodPoints = 0, badPoints = 0, targetGood = 1, badLimit = 0 } = {}) {
  const target = Math.max(Number(targetGood) || 0, 1);
  const limit = Math.max(Number(badLimit) || 0, 1);
  const good = Math.max(Number(goodPoints) || 0, 0);
  const bad = Math.max(Number(badPoints) || 0, 0);

  const goodProgress = Math.min(good / target, 1.5);
  const badPressure = bad / limit;
  const score = clamp(goodProgress - badPressure, -1, 1);

  return { score, goodProgress, badPressure, state: moodStateFromScore(score) };
}

/**
 * Expression parameters for the 3D face, derived from a (smoothed) score.
 * Kept here — not in the component — so the mapping is testable.
 */
export function expressionFromScore(score) {
  const s = clamp(Number.isFinite(score) ? score : 0, -1, 1);
  const sad = Math.max(0, -s); // 0..1
  const joy = Math.max(0, s); // 0..1
  return {
    mouthCurve: s, // −1 frown … +1 big smile
    browTilt: sad * 0.45, // inner ends rise when sad/worried; level when happy
    browLift: sad * 0.06 + joy * 0.05, // brows lift a little with both worry and joy
    eyeOpen: 1 - sad * 0.3 - Math.max(0, s - 0.6) * 0.5, // droopy when sad, smiling-squint when very happy
    blush: joy * 0.65,
    tint: (s + 1) / 2, // 0 cool grey-blue … 1 warm gold
    glow: clamp((s - 0.85) / 0.15, 0, 1), // only near Radiant
    tear: clamp((-s - 0.55) / 0.3, 0, 1), // only near Very sad
  };
}
