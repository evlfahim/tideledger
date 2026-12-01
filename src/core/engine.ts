/**
 * TideLedger engine: seeded RNG, step(state, input), legal moves, run-end.
 * Pure functions — no DOM/canvas imports.
 */
import type { RunState, MoveId, Snapshot, TideEvent, GameConfig } from './types.js';
import { createLedger, applyMove, accrueInterest, moveCost, resetStreak, DEFAULT_ECONOMY, type EconomyConfig } from './economy.js';
import { createTide, riseTide, applyRelief, crossedThresholds, thresholdEvent, reliefEvent, riseEvent, DEFAULT_TIDE, type TideConfig } from './tide.js';

export interface EngineConfig extends GameConfig {
  economy?: EconomyConfig;
  tide?: TideConfig;
}

export const DEFAULT_CONFIG: EngineConfig = {
  seed: 1,
  startTide: DEFAULT_TIDE.startLevel,
  tideRisePerTick: DEFAULT_TIDE.risePerTick,
  ticksPerSecond: 10,
  debtLimit: 100,
  tideLimit: 1.0,
  baseDistancePerTick: 1.0,
  economy: DEFAULT_ECONOMY,
  tide: DEFAULT_TIDE,
};

export interface StepInput {
  move?: MoveId;
}

const MAX_EVENTS = 20;

/** mulberry32 — small deterministic PRNG. */
export function rngNext(state: number): { value: number; state: number } {
  let a = (state + 0x6d2b79f5) >>> 0;
  let t = a;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  const value = ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  return { value, state: a };
}

export function createGame(config: Partial<EngineConfig> = {}): RunState {
  const cfg = { ...DEFAULT_CONFIG, ...config };
  const tideCfg = cfg.tide ?? DEFAULT_TIDE;
  return {
    tick: 0,
    distance: 0,
    time: 0,
    ledger: createLedger(),
    tide: createTide({ ...tideCfg, startLevel: cfg.startTide }),
    status: 'running',
    seed: cfg.seed,
    rngState: cfg.seed >>> 0,
    events: [],
  };
}

/** Moves that are legal right now (affordable, or always-legal borrow). */
export function legalMoves(state: RunState, cfg: Partial<EngineConfig> = {}): MoveId[] {
  if (state.status !== 'running') return [];
  const economy = cfg.economy ?? DEFAULT_ECONOMY;
  const ids: MoveId[] = ['sprint', 'dive', 'bank', 'borrow', 'brace'];
  return ids.filter((id) => {
    if (id === 'borrow') return true;
    const cost = moveCost(id, state.ledger.streak, economy);
    return state.ledger.balance >= cost;
  });
}

function pushEvent(events: TideEvent[], ev: TideEvent): TideEvent[] {
  const next = [...events, ev];
  return next.length > MAX_EVENTS ? next.slice(next.length - MAX_EVENTS) : next;
}

/** Advance the run one tick. Pure: returns a new RunState. */
export function step(state: RunState, input: StepInput = {}, cfg: Partial<EngineConfig> = {}): RunState {
  if (state.status !== 'running') return state;
  const full: EngineConfig = { ...DEFAULT_CONFIG, ...cfg };
  const economy = full.economy ?? DEFAULT_ECONOMY;
  const tideCfg = full.tide ?? DEFAULT_TIDE;

  let events = state.events;
  const tick = state.tick + 1;
  const time = state.time + 1 / full.ticksPerSecond;

  // RNG jitter for distance (deterministic).
  const rng = rngNext(state.rngState);
  const jitter = 1 + (rng.value - 0.5) * 0.2;
  const distance = state.distance + full.baseDistancePerTick * jitter;

  // Interest + tide rise.
  let ledger = accrueInterest(state.ledger, economy);
  const oldTideLevel = state.tide.level;
  let tide = riseTide(state.tide, tideCfg);

  // Idle tick: reset streak.
  if (!input.move) {
    ledger = resetStreak(ledger);
  }

  // Move.
  if (input.move) {
    const move = input.move;
    const result = applyMove(ledger, move, economy);
    ledger = result.ledger;
    if (result.ok) {
      const relief = applyRelief(tide, move, tideCfg);
      if (relief.relief > 0) {
        tide = relief.tide;
        events = pushEvent(events, reliefEvent(tick, move, tide.level));
      }
    }
  }

  // Threshold crossings.
  for (const t of crossedThresholds(oldTideLevel, tide.level, tideCfg)) {
    events = pushEvent(events, thresholdEvent(tick, tide.level, t));
  }

  // Rise milestone: emit a 'rise' event when the tide climbs past the next 0.1 mark.
  if (tide.level > oldTideLevel && Math.floor(tide.level * 10) > Math.floor(oldTideLevel * 10)) {
    events = pushEvent(events, riseEvent(tick, tide.level));
  }

  // Run-end conditions.
  let status: RunState['status'] = 'running';
  let endReason: string | undefined;
  if (ledger.debt >= full.debtLimit) {
    status = 'ended';
    endReason = 'debt limit reached';
  } else if (tide.level >= full.tideLimit) {
    status = 'ended';
    endReason = 'tide limit reached';
  }

  return {
    tick,
    distance,
    time,
    ledger,
    tide,
    status,
    ...(endReason !== undefined ? { endReason } : {}),
    seed: state.seed,
    rngState: rng.state,
    events,
  };
}

export function getSnapshot(state: RunState): Snapshot {
  return {
    tick: state.tick,
    seed: state.seed,
    legalMoves: legalMoves(state),
    time: state.time,
    distance: state.distance,
    balance: state.ledger.balance,
    debt: state.ledger.debt,
    streak: state.ledger.streak,
    bestStreak: state.ledger.bestStreak,
    tide: state.tide.level,
    status: state.status,
    ...(state.endReason !== undefined ? { endReason: state.endReason } : {}),
    events: state.events,
  };
}
