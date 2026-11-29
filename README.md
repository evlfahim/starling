# Starling

A physics-driven browser arcade game: guide a starling through shifting wind currents to collect stars. A deterministic daily seed makes every day's run unique.

## How to run

```bash
npm install
npm run dev
```

Then open the printed local URL (Vite dev server). Production build: `npm run build` (output in `dist/`), preview with `npm run preview`.

## How to test

```bash
npm test
```

Vitest runs the pure-core unit tests in `test/` (seed determinism, physics, wind, stars, game state machine, share codes).

## Controls

- **Space / W / Up** or **pointer/touch press** — flap
- **P / Esc** — pause/resume
- **M** — mute
- **R** — restart
- **C** — copy daily seed code

## How it works

- **Physics** (`src/core/physics.ts`): gravity, lift, drag, velocity integration.
- **Wind currents** (`src/core/wind.ts`): seeded zones that push the bird horizontally/vertically.
- **Stars** (`src/core/stars.ts`): seeded layout, pickup with combo multiplier and particle burst.
- **Daily seed** (`src/core/seed.ts`): mulberry32 RNG derived from the calendar date; `seedCode` / `shareCode` / `shareText` give a shareable code.
- **Game state** (`src/core/game.ts`): menu → playing → gameover, difficulty ramp (+5%/10s, cap 2.5x), best-score persistence via a `StorageLike` interface (localStorage-compatible).

## Wrapping the core as a plugin

The core in `src/core` is pure TypeScript — no DOM, canvas, or browser imports. A host app (game engine, editor, another web app) can drive it directly:

```ts
import { createGame, startGame, stepGame, setFlap, togglePause, restartGame, toJSON } from './src/core';

const state = createGame({
  bounds: { width: 960, height: 540 },
  // seed: number,           // optional; defaults to today's daily seed
  // date: new Date(),       // optional; used for daily seed
  // storage: localStorage,  // optional; best-score persistence
});

startGame(state);

// each frame:
setFlap(state, isPressed);
stepGame(state, dt);          // dt in seconds

// read state for rendering:
//   state.bird {x,y,vx,vy}, state.zones, state.stars, state.score,
//   state.bestScore, state.stars.combo, state.phase, state.paused, state.difficulty, ...

const snapshot = toJSON(state); // serializable summary
```

The host supplies rendering (canvas, WebGL, DOM) and input; the core owns physics, wind, stars, seed, scoring, and persistence. `togglePause(state)` pauses/resumes; `restartGame(state)` resets the run in place.

## Project layout

```
src/core/    pure game logic (seed, physics, wind, stars, game, share)
src/ui/      canvas renderer + procedural WebAudio
src/main.ts  app wiring (input, rAF loop, audio)
test/        Vitest unit tests
```
