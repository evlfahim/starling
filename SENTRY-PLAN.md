# Starling

> A physics-driven browser arcade game where a starling rides shifting wind currents to collect stars, with a daily seed that makes every day's run unique.

Task: Starling: browser arcade game where you guide a bird through wind currents to collect stars; better than generic arcade by adding physics and daily seeds #game #web _(idea from Jarvis)_

## Why it is better than what exists
- johncheng2/birdgame_3 (static wind, no physics-based movement, no daily seed)
- Mainuddin-Khaled/Breakout-Clone-Unity (Flappy-style tap only, no continuous wind physics)
- serenidhipity/dandelion-drifts (single-hazard zen loop, no star collection or seeded daily challenge)

## Features
- Continuous physics: gravity, lift, drag, and wind-current zones with smooth acceleration instead of discrete taps
- Wind currents rendered as visible flowing bands that push the bird horizontally and vertically
- Star collection with combo multiplier and particle burst
- Daily seed: deterministic pseudo-random wind field and star layout per calendar day, with a shareable seed code
- Score persistence (localStorage) and best-score tracking per day
- Day-cycle difficulty ramp: wind strength and current density increase over a run
- Pause, restart, and mute controls; keyboard (Space/W/Up) and pointer/touch support
- Minimal parallax sky/hills background with animated bird wing flap
- Pure core module (physics, wind, stars, seed) decoupled from canvas UI for plugin wrapping

## Stack
Plain web: TypeScript + Canvas 2D, Vite for dev/build, Vitest for tests, no paid services or backend

## Becoming a plugin
Core logic lives in src/core (pure TS: physics.ts, wind.ts, stars.ts, seed.ts, game.ts) with no DOM/canvas imports; UI in src/ui renders state. To wrap as a plugin, import the core and drive it from any host (e.g., a game engine, editor, or another web app) by calling createGame(seed), step(dt), and reading state; the host supplies rendering and input.

## Steps
- [x] 1. Scaffold project: npm init, install vite/typescript/vitest, add index.html and src/main.ts, run `npm run dev` to verify it serves
- [x] 2. Add Vitest and a smoke test for the core module, run `npm test`
- [x] 3. Implement seeded RNG (mulberry32) and daily seed derivation from date, with tests for determinism, run `npm test`
- [x] 4. Implement physics: gravity, lift, drag, velocity integration, with tests for terminal velocity and glide, run `npm test`
- [x] 5. Implement wind-current zones (seeded positions, strength, direction) with tests for push force, run `npm test`
- [x] 6. Implement star spawning and collection with combo multiplier, with tests for pickup and combo reset, run `npm test`
- [x] 7. Implement game state machine (menu/playing/gameover) and score/best persistence, with tests, run `npm test`
- [x] 8. Build canvas UI: bird sprite with wing flap, wind-current bands, stars, HUD, parallax background, run `npm run dev` and play
- [x] 9. Add input handling (keyboard + pointer/touch) and pause/restart/mute, run `npm run dev` and verify
- [x] 10. Add daily-seed share code display and copy-to-clipboard, run `npm test` and `npm run dev`
- [x] 11. Add difficulty ramp and run-length/score summary screen, run `npm test`
- [x] 12. Polish visuals and audio (procedural wing/star sounds via WebAudio), run `npm run dev`
- [x] 13. Write README with how to run (`npm install && npm run dev`), how to test (`npm test`), and how to wrap the core as a plugin (import src/core, drive createGame/step/state)
- [x] 14. Fix README plugin example to read state.stars.combo and add combo/paused to toJSON output
- [x] 15. Replace inline share text in main.ts with the exported shareText()/shareCode() from src/core/share.ts
- [x] 16. Playtest and tune physics/difficulty/star density (e.g., flap cadence, gravity, star spawn rate) so a normal run lasts longer and collects more stars
- [ ] 17. Add a core probe/test asserting toJSON includes combo and paused, and verify the share helpers are exercised by the UI
