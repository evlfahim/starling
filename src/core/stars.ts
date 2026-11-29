// Star spawning and collection with combo multiplier. Pure, DOM-free.

import { mulberry32 } from './seed';

export interface Star {
  id: number;
  x: number;
  y: number;
  radius: number;
  collected: boolean;
}

export interface StarBounds {
  width: number;
  height: number;
}

export interface StarState {
  stars: Star[];
  collected: number;
  combo: number;
  bestCombo: number;
  score: number;
  lastCollectAt: number; // run time of last pickup, -1 if none
}

export const STAR_RADIUS = 12;
export const COMBO_WINDOW = 3.0; // seconds to keep combo alive
export const BASE_STAR_SCORE = 100;

/** Generate seeded star layout for a run. */
export function generateStars(
  seed: number,
  count: number,
  bounds: StarBounds,
): Star[] {
  const rng = mulberry32(seed ^ 0x51a7c0de);
  const stars: Star[] = [];
  const margin = STAR_RADIUS + 8;
  for (let i = 0; i < count; i++) {
    const x = margin + rng() * Math.max(1, bounds.width - margin * 2);
    const y = margin + rng() * Math.max(1, bounds.height - margin * 2);
    stars.push({ id: i, x, y, radius: STAR_RADIUS, collected: false });
  }
  return stars;
}

export function createStarState(stars: Star[]): StarState {
  return {
    stars,
    collected: 0,
    combo: 0,
    bestCombo: 0,
    score: 0,
    lastCollectAt: -1,
  };
}

/** Combo multiplier for a given combo count (1x base, grows per pickup). */
export function comboMultiplier(combo: number): number {
  if (combo <= 1) return 1;
  return 1 + (combo - 1) * 0.5;
}

/**
 * Attempt collection of any star within radius of (x, y).
 * Returns the collected star (or null). Updates state in place.
 */
export function collectStars(
  state: StarState,
  x: number,
  y: number,
  now: number,
  collectRadius = 28,
): Star | null {
  // Expire combo if window elapsed.
  if (state.lastCollectAt >= 0 && now - state.lastCollectAt > COMBO_WINDOW) {
    state.combo = 0;
  }
  for (const s of state.stars) {
    if (s.collected) continue;
    const dx = s.x - x;
    const dy = s.y - y;
    const r = s.radius + collectRadius;
    if (dx * dx + dy * dy <= r * r) {
      s.collected = true;
      state.combo += 1;
      state.bestCombo = Math.max(state.bestCombo, state.combo);
      state.collected += 1;
      state.score += Math.round(BASE_STAR_SCORE * comboMultiplier(state.combo));
      state.lastCollectAt = now;
      return s;
    }
  }
  return null;
}

/** Reset combo (e.g., on miss/timeout). */
export function resetCombo(state: StarState, now: number): void {
  if (state.lastCollectAt >= 0 && now - state.lastCollectAt > COMBO_WINDOW) {
    state.combo = 0;
  }
}
