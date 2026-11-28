import { describe, it, expect } from 'vitest';
import { computeMood, expressionFromScore, moodStateFromScore } from '../lib/mood.js';

describe('computeMood', () => {
  it('starts Neutral with no deeds', () => {
    const m = computeMood({ goodPoints: 0, badPoints: 0, targetGood: 10, badLimit: 3 });
    expect(m.score).toBe(0);
    expect(m.state.id).toBe('neutral');
  });

  it('follows the formula', () => {
    const m = computeMood({ goodPoints: 5, badPoints: 1, targetGood: 10, badLimit: 4 });
    expect(m.goodProgress).toBeCloseTo(0.5);
    expect(m.badPressure).toBeCloseTo(0.25);
    expect(m.score).toBeCloseTo(0.25);
    expect(m.state.id).toBe('content');
  });

  it('caps good progress at 1.5 and clamps the score to [-1, 1]', () => {
    const high = computeMood({ goodPoints: 100, badPoints: 0, targetGood: 10, badLimit: 3 });
    expect(high.goodProgress).toBe(1.5);
    expect(high.score).toBe(1);
    expect(high.state.id).toBe('radiant');

    const low = computeMood({ goodPoints: 0, badPoints: 50, targetGood: 10, badLimit: 3 });
    expect(low.score).toBe(-1);
    expect(low.state.id).toBe('verySad');
  });

  it('treats a bad limit of 0 as 1 (no division by zero)', () => {
    const m = computeMood({ goodPoints: 0, badPoints: 1, targetGood: 10, badLimit: 0 });
    expect(m.badPressure).toBe(1);
    expect(m.score).toBe(-1);
  });

  it('handles a missing or zero target', () => {
    const m = computeMood({ goodPoints: 2, badPoints: 0, targetGood: 0, badLimit: 3 });
    expect(Number.isFinite(m.score)).toBe(true);
    expect(m.score).toBe(1);
  });

  it('is not radiant when bad deeds pull the score down', () => {
    const m = computeMood({ goodPoints: 10, badPoints: 3, targetGood: 10, badLimit: 3 });
    expect(m.score).toBe(0);
    expect(m.state.id).toBe('neutral');
  });
});

describe('moodStateFromScore thresholds', () => {
  const cases = [
    [-1, 'verySad'],
    [-0.6, 'verySad'],
    [-0.59, 'sad'],
    [-0.25, 'sad'],
    [-0.24, 'worried'],
    [-0.01, 'worried'],
    [0, 'neutral'],
    [0.24, 'neutral'],
    [0.25, 'content'],
    [0.59, 'content'],
    [0.6, 'happy'],
    [0.99, 'happy'],
    [1, 'radiant'],
  ];
  it.each(cases)('score %s → %s', (score, id) => {
    expect(moodStateFromScore(score).id).toBe(id);
  });
});

describe('expressionFromScore', () => {
  it('smiles when happy, frowns when sad', () => {
    expect(expressionFromScore(1).mouthCurve).toBe(1);
    expect(expressionFromScore(-1).mouthCurve).toBe(-1);
  });

  it('only glows near Radiant and only cries near Very sad', () => {
    expect(expressionFromScore(0.5).glow).toBe(0);
    expect(expressionFromScore(1).glow).toBe(1);
    expect(expressionFromScore(0).tear).toBe(0);
    expect(expressionFromScore(-1).tear).toBeGreaterThan(0.9);
  });

  it('tint goes from 0 (cool) to 1 (warm)', () => {
    expect(expressionFromScore(-1).tint).toBe(0);
    expect(expressionFromScore(1).tint).toBe(1);
  });
});
