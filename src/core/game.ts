// Game state machine and score/best persistence. Pure, DOM-free.

import { createBird, stepPhysics, type BirdState, type PhysicsParams } from './physics';
import { generateWindZones, windForceAt, type WindZone } from './wind';
import { generateStars, createStarState, collectStars, type StarState } from './stars';
import { dailySeed } from './seed';

export type GamePhase = 'menu' | 'playing' | 'gameover';

export interface GameBounds {
  width: number;
  height: number;
}

export interface GameState {
  phase: GamePhase;
  paused: boolean;
  seed: number;
  seedCode: string;
  bounds: GameBounds;
  bird: BirdState;
  zones: WindZone[];
  stars: StarState;
  time: number;
  score: number;
  bestScore: number;
  bestCombo: number;
  collected: number;
  flap: boolean;
  difficulty: number;
  newBest: boolean;
  physics?: PhysicsParams;
  storage?: StorageLike | null;
}

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

export interface GameOptions {
  bounds: GameBounds;
  seed?: number;
  date?: Date | string;
  storage?: StorageLike | null;
  starCount?: number;
  zoneCount?: number;
  physics?: PhysicsParams;
}

export const DEFAULT_BOUNDS: GameBounds = { width: 960, height: 540 };
export const STAR_COUNT = 14;
export const ZONE_COUNT = 5;

function storageKey(seed: number): string {
  return `starling:best:${seed}`;
}

function loadBest(storage: StorageLike | null | undefined, seed: number): number {
  if (!storage) return 0;
  try {
    const raw = storage.getItem(storageKey(seed));
    const n = raw ? parseInt(raw, 10) : 0;
    return Number.isFinite(n) && n > 0 ? n : 0;
  } catch {
    return 0;
  }
}

function saveBest(storage: StorageLike | null | undefined, seed: number, score: number): void {
  if (!storage) return;
  try {
    storage.setItem(storageKey(seed), String(score));
  } catch {
    // ignore storage failures
  }
}

export function createGame(opts: GameOptions): GameState {
  const bounds = opts.bounds ?? DEFAULT_BOUNDS;
  const seed = opts.seed ?? dailySeed(opts.date ?? new Date());
  const zones = generateWindZones(seed, opts.zoneCount ?? ZONE_COUNT, bounds);
  const stars = generateStars(seed, opts.starCount ?? STAR_COUNT, bounds);
  const bird = createBird(bounds.width * 0.25, bounds.height * 0.5);
  return {
    phase: 'menu',
    paused: false,
    seed,
    seedCode: seed.toString(16).padStart(8, '0'),
    bounds,
    bird,
    zones,
    stars: createStarState(stars),
    time: 0,
    score: 0,
    bestScore: loadBest(opts.storage, seed),
    bestCombo: 0,
    collected: 0,
    flap: false,
    difficulty: 1,
    newBest: false,
    physics: opts.physics,
    storage: opts.storage ?? null,
  };
}

function resetRun(state: GameState): void {
  const { bounds, seed } = state;
  state.bird = createBird(bounds.width * 0.25, bounds.height * 0.5);
  state.zones = generateWindZones(seed, state.zones.length, bounds);
  state.stars = createStarState(generateStars(seed, state.stars.stars.length, bounds));
  state.time = 0;
  state.score = 0;
  state.collected = 0;
  state.bestCombo = 0;
  state.difficulty = 1;
  state.newBest = false;
  state.flap = false;
  state.paused = false;
}

export function startGame(state: GameState): GameState {
  if (state.phase === 'playing') return state;
  resetRun(state);
  state.phase = 'playing';
  return state;
}

export function togglePause(state: GameState): GameState {
  if (state.phase !== 'playing') return state;
  state.paused = !state.paused;
  return state;
}

export function setFlap(state: GameState, flap: boolean): GameState {
  state.flap = flap;
  return state;
}

export function stepGame(state: GameState, dt: number): GameState {
  if (state.phase !== 'playing' || state.paused) return state;
  const dtClamped = Math.min(Math.max(dt, 0), 0.1);
  state.time += dtClamped;
  // Difficulty ramp: +5% per 10s, capped at 2.5x.
  state.difficulty = Math.min(2.5, 1 + (state.time / 10) * 0.05);

  const wind = windForceAt(state.zones, state.bird.x, state.bird.y);
  state.bird = stepPhysics(
    state.bird,
    {
      flap: state.flap,
      windX: wind.x * state.difficulty,
      windY: wind.y * state.difficulty,
    },
    dtClamped,
    state.physics,
  );

  const collected = collectStars(state.stars, state.bird.x, state.bird.y, state.time);
  if (collected) {
    state.score = state.stars.score;
    state.collected = state.stars.collected;
    state.bestCombo = state.stars.bestCombo;
  }

  // Ground = game over.
  if (state.bird.y > state.bounds.height - 8) {
    state.bird.y = state.bounds.height - 8;
    endRun(state);
  }
  // Ceiling clamp.
  if (state.bird.y < 8) {
    state.bird.y = 8;
    if (state.bird.vy < 0) state.bird.vy = 0;
  }
  // Horizontal wrap (toroidal) keeps the run going.
  if (state.bird.x < -20) state.bird.x = state.bounds.width + 20;
  if (state.bird.x > state.bounds.width + 20) state.bird.x = -20;
  return state;
}

function endRun(state: GameState): void {
  state.phase = 'gameover';
  if (state.score > state.bestScore) {
    state.bestScore = state.score;
    state.newBest = state.score > 0;
    saveBest(state.storage, state.seed, state.score);
  }
}

export function restartGame(state: GameState): GameState {
  resetRun(state);
  state.phase = 'playing';
  return state;
}

export function toJSON(state: GameState): Record<string, unknown> {
  return {
    phase: state.phase,
    seed: state.seed,
    seedCode: state.seedCode,
    time: state.time,
    score: state.score,
    bestScore: state.bestScore,
    bestCombo: state.bestCombo,
    combo: state.stars.combo,
    paused: state.paused,
    collected: state.collected,
    difficulty: state.difficulty,
    runTime: state.time,
    newBest: state.newBest,
  };
}
