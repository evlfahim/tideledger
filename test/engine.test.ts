import { describe, it, expect } from 'vitest';
import { createGame, step, legalMoves, getSnapshot, rngNext, DEFAULT_CONFIG } from '../src/core/engine.js';

describe('engine', () => {
  it('createGame initializes a running state', () => {
    const s = createGame({ seed: 42 });
    expect(s.status).toBe('running');
    expect(s.tick).toBe(0);
    expect(s.seed).toBe(42);
    expect(s.tide.level).toBe(DEFAULT_CONFIG.startTide);
  });

  it('rngNext is deterministic', () => {
    const a = rngNext(123);
    const b = rngNext(123);
    expect(a.value).toBe(b.value);
    expect(a.state).toBe(b.state);
    expect(a.value).toBeGreaterThanOrEqual(0);
    expect(a.value).toBeLessThan(1);
  });

  it('step advances tick, time, distance, tide deterministically', () => {
    const s1 = createGame({ seed: 7 });
    const s2 = createGame({ seed: 7 });
    const n1 = step(s1, {});
    const n2 = step(s2, {});
    expect(n1).toEqual(n2);
    expect(n1.tick).toBe(1);
    expect(n1.time).toBeCloseTo(0.1);
    expect(n1.distance).toBeGreaterThan(0);
    expect(n1.tide.level).toBeGreaterThan(s1.tide.level);
  });

  it('legalMoves returns borrow always and affordable moves', () => {
    const s = createGame({ seed: 1 });
    const moves = legalMoves(s);
    expect(moves).toContain('borrow');
    // balance 0, sprint costs 5 -> not affordable
    expect(moves).not.toContain('sprint');
  });

  it('borrow move grants balance and debt', () => {
    let s = createGame({ seed: 1 });
    s = step(s, { move: 'borrow' });
    expect(s.ledger.balance).toBeGreaterThan(0);
    expect(s.ledger.debt).toBeGreaterThan(0);
  });

  it('brace move relieves tide', () => {
    let s = createGame({ seed: 1 });
    s = step(s, { move: 'borrow' });
    const before = s.tide.level;
    s = step(s, { move: 'brace' });
    // brace relieves 0.15 but tide rose 0.01 -> net decrease
    expect(s.tide.level).toBeLessThan(before + 0.01);
  });

  it('run ends when tide limit reached', () => {
    let s = createGame({ seed: 1, tideLimit: 0.25 });
    while (s.status === 'running' && s.tick < 100) s = step(s, {});
    expect(s.status).toBe('ended');
    expect(s.endReason).toBe('tide limit reached');
  });

  it('run ends when debt limit reached', () => {
    let s = createGame({ seed: 1, debtLimit: 10 });
    while (s.status === 'running' && s.tick < 100) s = step(s, { move: 'borrow' });
    expect(s.status).toBe('ended');
    expect(s.endReason).toBe('debt limit reached');
  });

  it('getSnapshot mirrors state', () => {
    const s = step(createGame({ seed: 3 }), {});
    const snap = getSnapshot(s);
    expect(snap.tick).toBe(s.tick);
    expect(snap.balance).toBe(s.ledger.balance);
    expect(snap.tide).toBe(s.tide.level);
    expect(snap.status).toBe('running');
  });

  it('events are capped', () => {
    let s = createGame({ seed: 1, tideLimit: 10 });
    for (let i = 0; i < 50; i++) s = step(s, {});
    expect(s.events.length).toBeLessThanOrEqual(20);
  });
});

describe('snapshot completeness', () => {
  it('snapshot carries seed and legalMoves', () => {
    const s = createGame({ seed: 42 });
    const snap = getSnapshot(s);
    expect(snap.seed).toBe(42);
    expect(snap.legalMoves).toContain('borrow');
    expect(snap.legalMoves.length).toBeGreaterThan(0);
  });
});

describe('streak reset on idle ticks', () => {
  it('resets streak when a tick has no move', () => {
    let s = createGame({ seed: 1 });
    s = step(s, { move: 'borrow' });
    expect(s.ledger.streak).toBe(1);
    s = step(s, {});
    expect(s.ledger.streak).toBe(0);
  });

  it('keeps streak when a move is applied each tick', () => {
    let s = createGame({ seed: 1 });
    s = step(s, { move: 'borrow' });
    s = step(s, { move: 'borrow' });
    expect(s.ledger.streak).toBe(2);
  });
});

describe('rise events', () => {
  it('emits a rise event when tide climbs past a 0.1 milestone', () => {
    let s = createGame({ seed: 1 });
    // startLevel 0.2; after 10 ticks tide = 0.3 -> crosses 0.3 milestone
    for (let i = 0; i < 10; i++) s = step(s, {});
    expect(s.events.some((e) => e.kind === 'rise')).toBe(true);
  });
});
