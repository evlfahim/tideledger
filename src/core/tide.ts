/**
 * TideLedger tide: rising tide pressure, thresholds, brace/dive relief.
 * Pure functions — no DOM/canvas imports.
 */
import type { TideState, TideEvent, MoveId } from './types.js';

export interface TideConfig {
  /** Tide level at run start. */
  startLevel: number;
  /** Tide rise per tick (fraction). */
  risePerTick: number;
  /** Tide relief granted by brace. */
  braceRelief: number;
  /** Tide relief granted by dive. */
  diveRelief: number;
  /** Threshold levels that emit a 'threshold' event when crossed. */
  thresholds: number[];
}

export const DEFAULT_TIDE: TideConfig = {
  startLevel: 0.2,
  risePerTick: 0.01,
  braceRelief: 0.15,
  diveRelief: 0.1,
  thresholds: [0.5, 0.75, 1.0],
};

export function createTide(cfg: TideConfig = DEFAULT_TIDE): TideState {
  return { level: cfg.startLevel, startLevel: cfg.startLevel, ticksSinceRelief: 0 };
}

/** Advance the tide by one tick (rises, increments ticksSinceRelief). */
export function riseTide(tide: TideState, cfg: TideConfig = DEFAULT_TIDE): TideState {
  return {
    ...tide,
    level: tide.level + cfg.risePerTick,
    ticksSinceRelief: tide.ticksSinceRelief + 1,
  };
}

/** Apply relief from a brace/dive move. Returns new tide + whether relief applied. */
export function applyRelief(
  tide: TideState,
  id: MoveId,
  cfg: TideConfig = DEFAULT_TIDE,
): { tide: TideState; relief: number } {
  let relief = 0;
  if (id === 'brace') relief = cfg.braceRelief;
  else if (id === 'dive') relief = cfg.diveRelief;
  if (relief <= 0) return { tide, relief: 0 };
  return {
    tide: {
      ...tide,
      level: Math.max(0, tide.level - relief),
      ticksSinceRelief: 0,
    },
    relief,
  };
}

/** Thresholds crossed between oldLevel and newLevel (exclusive of old, inclusive of new). */
export function crossedThresholds(oldLevel: number, newLevel: number, cfg: TideConfig = DEFAULT_TIDE): number[] {
  return cfg.thresholds.filter((t) => oldLevel < t && newLevel >= t);
}

export function isCritical(level: number, cfg: TideConfig = DEFAULT_TIDE): boolean {
  return level >= 0.75;
}

export function isLimit(level: number, limit: number): boolean {
  return level >= limit;
}

/** Build a tide event for a threshold crossing. */
export function thresholdEvent(tick: number, level: number, threshold: number): TideEvent {
  return { tick, kind: 'threshold', message: `Tide crossed ${Math.round(threshold * 100)}%`, tide: level };
}

/** Build a relief event for a brace/dive. */
export function reliefEvent(tick: number, id: MoveId, level: number): TideEvent {
  return { tick, kind: id === 'brace' ? 'brace' : 'dive', message: `${id} relieved tide`, tide: level };
}

/** Build a 'rise' event when the tide climbs past a 0.1 milestone. */
export function riseEvent(tick: number, level: number): TideEvent {
  return { tick, kind: 'rise', message: `Tide rose to ${Math.round(level * 100)}%`, tide: level };
}
