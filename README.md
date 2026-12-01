# TideLedger

A browser economy runner where rising tide pressure and ledger balances — not just speed — decide which moves are legal.

## Screenshots

_No screenshots yet — add images to `docs/screenshots/` and reference them here, e.g.:_

```md
![TideLedger gameplay](docs/screenshots/gameplay.png)
```

## Why it's different

| Approach | What it gets right | What it misses |
| --- | --- | --- |
| Generic runner | Momentum, tension, reflexes | Score is distance, not money |
| Pure idle game | Passive growth, low effort | No real-time risk/reward decisions |
| Balance-only sim | Deep economy modeling | No runner tension or momentum |
| Plugin-hostile demos | Polished visuals | Core rules trapped inside canvas code |

TideLedger makes money the mechanic: sprint, dive, bank, borrow and brace all cost or earn credits, with interest, debt and streak bonuses — while the tide rises and punishes idle play.

## Features

- Tide meter rises over time and punishes idle play
- Ledger balances gate moves: sprint, dive, bank, borrow, brace
- Moves cost/earn credits with interest, debt, and streak bonuses
- Run ends when debt or tide exceeds limits; best run persists locally
- Deterministic core engine with seeded RNG for replayable runs
- Keyboard/touch controls plus a minimal HUD
- Plugin-ready core API: pure functions, no DOM/canvas imports

## Install and run

```bash
npm install
npm run dev        # start the dev server
npm run build      # production build (dist/)
npm test           # run the test suite (vitest)
npm run typecheck  # strict TypeScript check
```

Open the printed local URL, or after `npm run build` serve `dist/` with any static server.

## Controls

- `1`–`5` or on-screen buttons: sprint, dive, bank, borrow, brace
- Touch/click works on mobile
- The run ends when debt or tide exceeds limits; best run (distance, time, best streak, seed) is saved in localStorage

## Tests

`npm test` runs the Vitest suite covering the economy, tide, engine, accessibility and smoke paths. `npm run typecheck` enforces strict TypeScript.

## Project layout

```
src/core/    Pure engine: types, economy, tide, engine, public API (no DOM/canvas)
src/ui/      Canvas renderer + DOM HUD (consumes the core snapshot only)
test/        Vitest suites for economy, tide, engine, a11y, smoke
```

## Plugin wrapping

The core is pure and dependency-free. Import it from `src/core/index.ts` (or the built package entry) and render its snapshot in your host UI:

```ts
import { createGame, step, applyMove, getSnapshot } from 'tideledger/core';

let state = createGame({ seed: 42 });
state = step(state, { move: 'sprint' });
const snap = getSnapshot(state); // plain data: status, distance, tide, ledger, legalMoves, events

// applyMove works on a Ledger directly (not a RunState):
const result = applyMove(state.ledger, 'sprint'); // { ledger, cost, earned, ok }
```

- `createGame(config?)` — deterministic run from a seed
- `step(state, input)` — advance one tick; `input.move` applies a move
- `applyMove(ledger, moveId, cfg?)` — apply a move to a ledger directly; returns `{ ledger, cost, earned, ok }`
- `getSnapshot(state)` — plain-data snapshot for rendering (status, distance, time, tide, ledger, legalMoves, events, seed)
- `legalMoves(state)` — moves currently affordable/legal

Because the core never touches the DOM, it can be wrapped as a browser extension, a Sentry-style panel, or a game-host plugin: the host owns the canvas/DOM and the loop; the core owns all rules.

## Determinism

All randomness flows through a seeded mulberry32 RNG (`rngNext`), so a given seed replays identically. Best-run persistence is localStorage-only (`tideledger.best.v1`) and stores distance, time, best streak and seed. The engine emits `rise` TideEvents when the tide climbs past each 0.1 milestone.
