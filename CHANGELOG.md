# Changelog

## 0.1.0

Initial release.

- Deterministic core engine (seeded mulberry32 RNG) with `createGame`, `step`, `applyMove`, `getSnapshot`, `legalMoves`
- Economy: balances, interest, debt, streak bonuses, move costs
- Tide: rising tide pressure, thresholds, brace/dive relief, `rise` events
- Run-end conditions on debt/tide limits; best run (distance, time, best streak, seed) persisted in localStorage
- Keyboard/touch controls, minimal HUD, canvas renderer
- Plugin-ready pure core API (no DOM/canvas imports)
- Vitest suites for economy, tide, engine, accessibility and smoke paths
