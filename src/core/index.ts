/**
 * TideLedger core public API. Pure — no DOM/canvas imports.
 * Plugin hosts should import from here.
 */
export type {
  MoveId,
  Move,
  Ledger,
  TideEvent,
  TideState,
  RunStatus,
  RunState,
  GameConfig,
  Snapshot,
} from './types.js';

export {
  createLedger,
  moveCost,
  streakBonus,
  canAfford,
  accrueInterest,
  applyMove,
  resetStreak,
  isInDebtLimit,
  DEFAULT_ECONOMY,
  type EconomyConfig,
  type MoveResult,
} from './economy.js';

export {
  createTide,
  riseTide,
  applyRelief,
  crossedThresholds,
  isCritical,
  isLimit,
  thresholdEvent,
  reliefEvent,
  riseEvent,
  DEFAULT_TIDE,
  type TideConfig,
} from './tide.js';

export {
  createGame,
  step,
  legalMoves,
  getSnapshot,
  rngNext,
  DEFAULT_CONFIG,
  type EngineConfig,
  type StepInput,
} from './engine.js';
