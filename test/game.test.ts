import { describe, it, expect } from 'vitest';
import {
  createGame, startGame, stepGame, restartGame, setFlap, toJSON,
  type StorageLike,
} from '../src/core/game';

function memStorage(): StorageLike & { data: Map<string, string> } {
  const data = new Map<string, string>();
  return {
    data,
    getItem: (k) => (data.has(k) ? data.get(k)! : null),
    setItem: (k, v) => { data.set(k, v); },
  };
}

const bounds = { width: 960, height: 540 };

describe('game state machine', () => {
  it('starts in menu phase', () => {
    const g = createGame({ bounds, seed: 12345 });
    expect(g.phase).toBe('menu');
    expect(g.seed).toBe(12345);
  });

  it('startGame transitions menu -> playing and resets run', () => {
    const g = createGame({ bounds, seed: 12345 });
    startGame(g);
    expect(g.phase).toBe('playing');
    expect(g.time).toBe(0);
    expect(g.score).toBe(0);
  });

  it('stepGame advances time and physics while playing', () => {
    const g = createGame({ bounds, seed: 12345 });
    startGame(g);
    const y0 = g.bird.y;
    stepGame(g, 0.016);
    expect(g.time).toBeCloseTo(0.016, 5);
    expect(g.bird.y).not.toBe(y0);
  });

  it('stepGame is a no-op in menu phase', () => {
    const g = createGame({ bounds, seed: 12345 });
    stepGame(g, 0.016);
    expect(g.time).toBe(0);
  });

  it('ends run when bird hits ground', () => {
    const g = createGame({ bounds, seed: 12345 });
    startGame(g);
    for (let i = 0; i < 600; i++) stepGame(g, 0.016);
    expect(g.phase).toBe('gameover');
  });

  it('restartGame resets to playing', () => {
    const g = createGame({ bounds, seed: 12345 });
    startGame(g);
    for (let i = 0; i < 600; i++) stepGame(g, 0.016);
    restartGame(g);
    expect(g.phase).toBe('playing');
    expect(g.time).toBe(0);
    expect(g.score).toBe(0);
  });

  it('persists best score to storage on game over', () => {
    const storage = memStorage();
    const g = createGame({ bounds, seed: 12345, storage });
    startGame(g);
    g.stars.score = 500;
    g.stars.stars.forEach((st) => { st.collected = true; });
    g.score = 500;
    g.bird.y = bounds.height - 8;
    stepGame(g, 0.016);
    expect(g.phase).toBe('gameover');
    expect(storage.data.get('starling:best:12345')).toBe('500');
  });

  it('loads best score from storage on create', () => {
    const storage = memStorage();
    storage.data.set('starling:best:12345', '777');
    const g = createGame({ bounds, seed: 12345, storage });
    expect(g.bestScore).toBe(777);
  });

  it('difficulty ramps with time', () => {
    const g = createGame({ bounds, seed: 12345 });
    startGame(g);
    setFlap(g, true);
    for (let i = 0; i < 700; i++) stepGame(g, 0.016);
    expect(g.difficulty).toBeGreaterThan(1);
  });

  it('setFlap toggles flap flag', () => {
    const g = createGame({ bounds, seed: 12345 });
    setFlap(g, true);
    expect(g.flap).toBe(true);
  });

  it('toJSON returns serializable summary', () => {
    const g = createGame({ bounds, seed: 12345 });
    startGame(g);
    const j = toJSON(g);
    expect(j.phase).toBe('playing');
    expect(j.seed).toBe(12345);
    expect(typeof j.score).toBe('number');
  });
});

describe('pause', () => {
  it('togglePause flips paused and stepGame no-ops while paused', async () => {
    const { togglePause } = await import('../src/core/game');
    const g = createGame({ bounds, seed: 12345 });
    startGame(g);
    togglePause(g);
    expect(g.paused).toBe(true);
    const t = g.time;
    stepGame(g, 0.016);
    expect(g.time).toBe(t);
    togglePause(g);
    expect(g.paused).toBe(false);
  });

  it('togglePause is a no-op in menu phase', async () => {
    const { togglePause } = await import('../src/core/game');
    const g = createGame({ bounds, seed: 12345 });
    togglePause(g);
    expect(g.paused).toBe(false);
  });

  it('restartGame clears paused', () => {
    const g = createGame({ bounds, seed: 12345 });
    startGame(g);
    g.paused = true;
    restartGame(g);
    expect(g.paused).toBe(false);
  });
});

describe('difficulty ramp & summary', () => {
  it('ramps continuously and caps at 2.5x', async () => {
    const g = createGame({ bounds, seed: 12345 });
    startGame(g);
    setFlap(g, true);
    for (let i = 0; i < 2000; i++) stepGame(g, 0.1);
    expect(g.difficulty).toBeLessThanOrEqual(2.5);
  });

  it('sets newBest on gameover when score beats best', async () => {
    const storage = memStorage();
    const g = createGame({ bounds, seed: 12345, storage });
    startGame(g);
    g.score = 100;
    g.bird.y = bounds.height - 8;
    stepGame(g, 0.016);
    expect(g.phase).toBe('gameover');
    expect(g.newBest).toBe(true);
    expect(g.bestScore).toBe(100);
  });

  it('newBest is false when score does not beat best', async () => {
    const storage = memStorage();
    storage.data.set('starling:best:12345', '500');
    const g = createGame({ bounds, seed: 12345, storage });
    startGame(g);
    g.score = 100;
    g.bird.y = bounds.height - 8;
    stepGame(g, 0.016);
    expect(g.newBest).toBe(false);
  });

  it('toJSON includes runTime and newBest', async () => {
    const g = createGame({ bounds, seed: 12345 });
    startGame(g);
    stepGame(g, 0.016);
    const j = toJSON(g);
    expect(typeof j.runTime).toBe('number');
    expect(typeof j.newBest).toBe('boolean');
  });
});

describe('toJSON snapshot', () => {
  it('includes combo and paused', () => {
    const g = createGame({ bounds, seed: 12345 });
    startGame(g);
    g.stars.combo = 3;
    g.paused = true;
    const j = toJSON(g);
    expect(j.combo).toBe(3);
    expect(j.paused).toBe(true);
  });
});
