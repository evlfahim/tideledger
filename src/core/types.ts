/**
 * TideLedger core types. Pure data — no DOM/canvas imports.
 */

export type MoveId = 'sprint' | 'dive' | 'bank' | 'borrow' | 'brace';

export interface Move {
  id: MoveId;
  /** Credits charged (negative = cost, positive = earned). */
  cost: number;
  /** Seconds of tide-pressure relief granted (brace/dive). */
  tideRelief?: number;
  /** Distance bonus in meters granted by the move. */
  distanceBonus?: number;
}

export interface Ledger {
  /** Current spendable balance. */
  balance: number;
  /** Debt owed (positive when in debt). */
  debt: number;
  /** Total credits earned this run. */
  earned: number;
  /** Total credits spent this run. */
  spent: number;
  /** Consecutive successful moves without a failed/idle tick. */
  streak: number;
  /** Best streak this run. */
  bestStreak: number;
  /** Interest accrued this run. */
  interest: number;
}

export interface TideEvent {
  /** Tick index when the event occurred. */
  tick: number;
  kind: 'rise' | 'brace' | 'dive' | 'threshold' | 'bank' | 'borrow';
  message: string;
  /** Tide level after the event. */
  tide: number;
}

export interface TideState {
  /** Current tide pressure, 0..1+ (1 = critical). */
  level: number;
  /** Tide level at run start. */
  startLevel: number;
  /** Ticks since last brace/dive relief. */
  ticksSinceRelief: number;
}

export type RunStatus = 'running' | 'ended';

export interface RunState {
  /** Ticks elapsed since run start. */
  tick: number;
  /** Distance traveled in meters. */
  distance: number;
  /** Elapsed seconds. */
  time: number;
  ledger: Ledger;
  tide: TideState;
  status: RunStatus;
  /** Why the run ended, if it has. */
  endReason?: string;
  /** Seed used for deterministic RNG. */
  seed: number;
  /** RNG state (mutable counter, kept in state for determinism). */
  rngState: number;
  /** Recent tide events (capped). */
  events: TideEvent[];
}

export interface GameConfig {
  seed: number;
  /** Tide level at start. */
  startTide: number;
  /** Tide rise per tick. */
  tideRisePerTick: number;
  /** Ticks per second. */
  ticksPerSecond: number;
  /** Debt limit that ends the run. */
  debtLimit: number;
  /** Tide level that ends the run. */
  tideLimit: number;
  /** Base distance per tick in meters. */
  baseDistancePerTick: number;
}

export interface Snapshot {
  tick: number;
  /** Seed used for this run. */
  seed: number;
  /** Moves currently legal (affordable / always-legal borrow). */
  legalMoves: MoveId[];
  time: number;
  distance: number;
  balance: number;
  debt: number;
  streak: number;
  bestStreak: number;
  tide: number;
  status: RunStatus;
  endReason?: string;
  events: TideEvent[];
}
