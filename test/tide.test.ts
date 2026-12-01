import { describe, it, expect } from 'vitest';
import {
  createTide,
  riseTide,
  applyRelief,
  crossedThresholds,
  isCritical,
  isLimit,
  thresholdEvent,
  reliefEvent,
  DEFAULT_TIDE,
} from '../src/core/tide.js';

describe('tide', () => {
  it('creates tide at start level', () => {
    const t = createTide();
    expect(t.level).toBe(DEFAULT_TIDE.startLevel);
    expect(t.startLevel).toBe(DEFAULT_TIDE.startLevel);
    expect(t.ticksSinceRelief).toBe(0);
  });

  it('rises each tick and increments ticksSinceRelief', () => {
    const t = riseTide(createTide());
    expect(t.level).toBeCloseTo(DEFAULT_TIDE.startLevel + DEFAULT_TIDE.risePerTick);
    expect(t.ticksSinceRelief).toBe(1);
  });

  it('brace grants relief and resets ticksSinceRelief', () => {
    const t = { ...createTide(), level: 0.5, ticksSinceRelief: 3 };
    const { tide, relief } = applyRelief(t, 'brace');
    expect(relief).toBe(DEFAULT_TIDE.braceRelief);
    expect(tide.level).toBeCloseTo(0.5 - DEFAULT_TIDE.braceRelief);
    expect(tide.ticksSinceRelief).toBe(0);
  });

  it('dive grants smaller relief', () => {
    const t = { ...createTide(), level: 0.5 };
    const { tide, relief } = applyRelief(t, 'dive');
    expect(relief).toBe(DEFAULT_TIDE.diveRelief);
    expect(tide.level).toBeCloseTo(0.5 - DEFAULT_TIDE.diveRelief);
  });

  it('non-relief moves grant no relief', () => {
    const t = createTide();
    const { tide, relief } = applyRelief(t, 'sprint');
    expect(relief).toBe(0);
    expect(tide).toBe(t);
  });

  it('relief never drops level below 0', () => {
    const t = { ...createTide(), level: 0.05 };
    const { tide } = applyRelief(t, 'brace');
    expect(tide.level).toBe(0);
  });

  it('detects crossed thresholds', () => {
    expect(crossedThresholds(0.4, 0.6)).toEqual([0.5]);
    expect(crossedThresholds(0.4, 0.8)).toEqual([0.5, 0.75]);
    expect(crossedThresholds(0.5, 0.5)).toEqual([]);
  });

  it('critical and limit checks', () => {
    expect(isCritical(0.75)).toBe(true);
    expect(isCritical(0.74)).toBe(false);
    expect(isLimit(1.0, 1.0)).toBe(true);
    expect(isLimit(0.99, 1.0)).toBe(false);
  });

  it('builds threshold and relief events', () => {
    const te = thresholdEvent(10, 0.55, 0.5);
    expect(te.kind).toBe('threshold');
    expect(te.tick).toBe(10);
    expect(te.tide).toBe(0.55);
    const re = reliefEvent(10, 'brace', 0.4);
    expect(re.kind).toBe('brace');
    const di = reliefEvent(10, 'dive', 0.4);
    expect(di.kind).toBe('dive');
  });
});
