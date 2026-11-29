# Changelog

## 0.1.0

Initial release.

- Continuous physics: gravity, lift, drag, velocity integration
- Seeded wind-current zones with smooth push force
- Star collection with combo multiplier and particle burst
- Deterministic daily seed (mulberry32) with shareable seed code
- Score persistence and per-day best-score tracking (localStorage)
- Day-cycle difficulty ramp (+5%/10s, cap 2.5x)
- Menu / playing / gameover state machine with pause, restart, mute
- Keyboard (Space/W/Up) and pointer/touch input
- Canvas UI: animated bird wing flap, parallax sky/hills, HUD
- Procedural WebAudio wing/star sounds
- Pure, DOM-free core module for plugin wrapping
