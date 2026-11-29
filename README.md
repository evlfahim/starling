# Starling

A physics-driven browser arcade game: guide a starling through shifting wind currents to collect stars — with a deterministic daily seed that makes every day's run unique.

## Why Starling

| | Starling | johncheng2/birdgame_3 | Mainuddin-Khaled/Breakout-Clone-Unity | serenidhipity/dandelion-drifts |
|---|---|---|---|---|
| Physics-based movement (gravity, lift, drag, wind) | ✅ | ❌ static wind | ❌ tap-only | ❌ |
| Visible wind-current zones | ✅ | ❌ | ❌ | ❌ |
| Star collection + combo multiplier | ✅ | ❌ | ❌ | ❌ |
| Daily seeded challenge | ✅ | ❌ | ❌ | ❌ |
| Continuous physics (not discrete taps) | ✅ | ❌ | ❌ | ❌ |

Starling combines continuous physics, visible wind currents, star collection with a combo multiplier, and a deterministic daily seed — none of which the alternatives above offer together.

## Features

- Continuous physics: gravity, lift, drag, and seeded wind-current zones with smooth acceleration
- Visible flowing wind-current bands that push the bird horizontally and vertically
- Star collection with combo multiplier and particle burst
- Daily seed: deterministic pseudo-random wind field and star layout per calendar day, with a shareable seed code
- Score persistence (localStorage) and best-score tracking per day
- Day-cycle difficulty ramp: wind strength and current density increase over a run
- Pause, restart, and mute controls; keyboard (Space/W/Up) and pointer/touch support
- Minimal parallax sky/hills background with animated bird wing flap
- Pure core module (physics, wind, stars, seed) decoupled from canvas UI for plugin wrapping

## Install and run

```bash
npm install
npm run dev
```

Then open the printed local URL (Vite dev server). Production build: `npm run build` (output in `dist/`), preview with `npm run preview`.

## Tests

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

const snapshot = toJSON(state); // serializable summary (includes combo and paused)
```

The host supplies rendering (canvas, WebGL, DOM) and input; the core owns physics, wind, stars, seed, scoring, and persistence. `togglePause(state)` pauses/resumes; `restartGame(state)` resets the run in place.

## Project layout

```
src/core/    pure game logic (seed, physics, wind, stars, game, share)
src/ui/      canvas renderer + procedural WebAudio
src/main.ts  app wiring (input, rAF loop, audio)
test/        Vitest unit tests
```
