import { describe, it, expect } from 'vitest';
import {
  generateStars, createStarState, collectStars, comboMultiplier,
  COMBO_WINDOW, BASE_STAR_SCORE,
} from '../src/core/stars';

const bounds = { width: 800, height: 600 };

describe('stars', () => {
  it('generates deterministically from seed', () => {
    const a = generateStars(1234, 10, bounds);
    const b = generateStars(1234, 10, bounds);
    expect(a).toEqual(b);
  });

  it('varies with seed', () => {
    const a = generateStars(1, 10, bounds);
    const b = generateStars(2, 10, bounds);
    expect(a.map(s => [s.x, s.y])).not.toEqual(b.map(s => [s.x, s.y]));
  });

  it('keeps stars within bounds', () => {
    for (const s of generateStars(42, 20, bounds)) {
      expect(s.x).toBeGreaterThanOrEqual(0);
      expect(s.x).toBeLessThanOrEqual(bounds.width);
      expect(s.y).toBeGreaterThanOrEqual(0);
      expect(s.y).toBeLessThanOrEqual(bounds.height);
    }
  });

  it('collects a star on overlap and increments combo/score', () => {
    const stars = [{ id: 0, x: 100, y: 100, radius: 12, collected: false }];
    const st = createStarState(stars);
    const got = collectStars(st, 100, 100, 1.0);
    expect(got).not.toBeNull();
    expect(st.collected).toBe(1);
    expect(st.combo).toBe(1);
    expect(st.score).toBe(BASE_STAR_SCORE);
  });

  it('multiplies score with combo', () => {
    const stars = [
      { id: 0, x: 100, y: 100, radius: 12, collected: false },
      { id: 1, x: 200, y: 200, radius: 12, collected: false },
    ];
    const st = createStarState(stars);
    collectStars(st, 100, 100, 1.0);
    collectStars(st, 200, 200, 1.5);
    expect(st.combo).toBe(2);
    expect(st.score).toBe(BASE_STAR_SCORE + Math.round(BASE_STAR_SCORE * 1.5));
  });

  it('resets combo after window expires', () => {
    const stars = [
      { id: 0, x: 100, y: 100, radius: 12, collected: false },
      { id: 1, x: 200, y: 200, radius: 12, collected: false },
    ];
    const st = createStarState(stars);
    collectStars(st, 100, 100, 1.0);
    collectStars(st, 200, 200, 1.0 + COMBO_WINDOW + 0.5);
    expect(st.combo).toBe(1);
    expect(st.score).toBe(BASE_STAR_SCORE * 2);
  });

  it('does not collect when far away', () => {
    const stars = [{ id: 0, x: 100, y: 100, radius: 12, collected: false }];
    const st = createStarState(stars);
    expect(collectStars(st, 500, 500, 1.0)).toBeNull();
    expect(st.collected).toBe(0);
  });

  it('comboMultiplier grows with combo', () => {
    expect(comboMultiplier(1)).toBe(1);
    expect(comboMultiplier(2)).toBe(1.5);
    expect(comboMultiplier(3)).toBe(2);
  });
});
