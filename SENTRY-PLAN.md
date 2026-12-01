# TideLedger

> A browser economy runner where rising tide pressure and ledger balances—not just speed—decide which moves are legal.

Task: TideLedger: browser economy runner where tide rises and ledger balances decide moves; better than generic runners by making money the mechanic #game #web _(idea from Jarvis)_

## Why it is better than what exists
- Generic runner: score is distance, not money
- Pure idle game: no real-time risk/reward decisions
- Balance-only sim: no runner tension or momentum
- Plugin-hostile demos: core rules trapped inside canvas code

## Features
- Tide meter rises over time and punishes idle play
- Ledger balances gate moves: sprint, dive, bank, borrow, brace
- Moves cost/earn credits with interest, debt, and streak bonuses
- Run ends when debt or tide exceeds limits; best run persists locally
- Deterministic core engine with seeded RNG for replayable runs
- Keyboard/touch controls plus a minimal HUD
- Plugin-ready core API: pure functions, no DOM/canvas imports

## Stack
TypeScript + Vite + Vitest, plain HTML/Canvas UI, no paid services; localStorage for persistence

## Becoming a plugin
Keep src/core pure (types, economy, tide, rules) with no DOM/canvas imports; expose createGame/step/applyMove/getSnapshot, then wrap it as a browser extension, Sentry-style panel, or game-host plugin by importing the core and rendering its snapshot in the host UI.

## Steps
- [x] 1. npm init -y && npm i -D typescript vite vitest && mkdir -p src/core src/ui test && npx tsc --init && npm test -- --run
- [x] 2. Add package.json scripts: dev, build, test, typecheck; run npm run typecheck
- [x] 3. Implement src/core/types.ts for RunState, Move, Ledger, TideEvent; run npm run typecheck
- [x] 4. Implement src/core/economy.ts: balances, interest, debt, streaks, move costs; add test/economy.test.ts; run npm test -- --run
- [x] 5. Implement src/core/tide.ts: rising tide, thresholds, brace/dive effects; add test/tide.test.ts; run npm test -- --run
- [x] 6. Implement src/core/engine.ts: seeded RNG, step(state, input), legal moves from ledger, run-end conditions; add test/engine.test.ts; run npm test -- --run
- [x] 7. Add src/core/index.ts exporting createGame, step, applyMove, getSnapshot; run npm run typecheck
- [x] 8. Build src/ui/main.ts: canvas/DOM HUD, keyboard and touch input, localStorage best-run; run npm run dev
- [x] 9. Wire UI to core snapshot only; no economy math in UI; run npm test -- --run
- [x] 10. Add accessibility/reduced-motion and mobile viewport checks; run npm run build
- [x] 11. Add README.md with run instructions and plugin-wrapping notes; run npm run build && npm test -- --run
- [x] 12. Reset streak in engine.step on idle ticks (call resetStreak or equivalent) so streak reflects consecutive successful moves
- [x] 13. Fix README plugin example to match the real applyMove(ledger, id, cfg) signature (or change the signature to accept RunState)
- [ ] 14. Make UI input apply the move within the loop tick instead of pressing then ticking again, eliminating the double-step
- [ ] 15. Emit 'rise' TideEvents (or remove the dead kind) and persist best streak/seed alongside best distance
