import { describe, it, expect } from 'vitest';
import {
  createLedger,
  moveCost,
  streakBonus,
  canAfford,
  accrueInterest,
  applyMove,
  resetStreak,
  isInDebtLimit,
  DEFAULT_ECONOMY,
} from '../src/core/economy.js';

describe('economy', () => {
  it('creates an empty ledger', () => {
    const l = createLedger();
    expect(l.balance).toBe(0);
    expect(l.debt).toBe(0);
    expect(l.streak).toBe(0);
  });

  it('move cost decreases with streak bonus', () => {
    expect(moveCost('sprint', 0)).toBe(5);
    expect(moveCost('sprint', 4)).toBe(4); // 5 - floor(4/4)=1
    expect(moveCost('sprint', 8)).toBe(3);
  });

  it('streak bonus grows every 4 streak', () => {
    expect(streakBonus(0)).toBe(0);
    expect(streakBonus(3)).toBe(0);
    expect(streakBonus(4)).toBe(1);
    expect(streakBonus(8)).toBe(2);
  });

  it('canAfford checks balance', () => {
    const l = { ...createLedger(), balance: 5 };
    expect(canAfford(l, 5)).toBe(true);
    expect(canAfford(l, 6)).toBe(false);
  });

  it('accrueInterest adds balance interest and debt interest', () => {
    const l = { ...createLedger(), balance: 100, debt: 50 };
    const next = accrueInterest(l);
    expect(next.balance).toBe(101); // floor(100*0.01)=1
    expect(next.debt).toBe(51); // ceil(50*0.02)=1
    expect(next.interest).toBe(2);
  });

  it('applyMove sprint spends cost and increments streak', () => {
    const l = { ...createLedger(), balance: 20 };
    const r = applyMove(l, 'sprint');
    expect(r.ok).toBe(true);
    expect(r.cost).toBe(5);
    expect(r.ledger.balance).toBe(15);
    expect(r.ledger.streak).toBe(1);
    expect(r.ledger.spent).toBe(5);
  });

  it('applyMove fails and resets streak when unaffordable', () => {
    const l = { ...createLedger(), balance: 2, streak: 3 };
    const r = applyMove(l, 'sprint');
    expect(r.ok).toBe(false);
    expect(r.ledger.streak).toBe(0);
    expect(r.ledger.balance).toBe(2);
  });

  it('applyMove borrow adds balance and debt', () => {
    const l = createLedger();
    const r = applyMove(l, 'borrow');
    expect(r.ok).toBe(true);
    expect(r.ledger.balance).toBeGreaterThanOrEqual(DEFAULT_ECONOMY.borrowAmount);
    expect(r.ledger.debt).toBe(DEFAULT_ECONOMY.borrowAmount);
    expect(r.ledger.streak).toBe(1);
  });

  it('applyMove bank yields interest-like yield', () => {
    const l = { ...createLedger(), balance: 100 };
    const r = applyMove(l, 'bank');
    expect(r.ok).toBe(true);
    expect(r.ledger.balance).toBeGreaterThan(100);
  });

  it('resetStreak zeroes streak', () => {
    const l = { ...createLedger(), streak: 5 };
    expect(resetStreak(l).streak).toBe(0);
  });

  it('isInDebtLimit triggers at limit', () => {
    const l = { ...createLedger(), debt: 100 };
    expect(isInDebtLimit(l, 100)).toBe(true);
    expect(isInDebtLimit(l, 101)).toBe(false);
  });
});
