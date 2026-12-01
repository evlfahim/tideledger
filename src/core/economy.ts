/**
 * TideLedger economy: balances, interest, debt, streaks, move costs.
 * Pure functions — no DOM/canvas imports.
 */
import type { Ledger, MoveId } from './types.js';

export interface EconomyConfig {
  /** Interest rate per tick on spendable balance (fraction, e.g. 0.01 = 1%). */
  interestRate: number;
  /** Interest rate per tick on debt (fraction). */
  debtInterestRate: number;
  /** Flat credit cost per move id. */
  moveCosts: Record<MoveId, number>;
  /** Credits granted by borrowing. */
  borrowAmount: number;
  /** Streak bonus: +1 credit per `streakBonusEvery` streak. */
  streakBonusEvery: number;
}

export const DEFAULT_ECONOMY: EconomyConfig = {
  interestRate: 0.01,
  debtInterestRate: 0.02,
  moveCosts: { sprint: 5, dive: 3, bank: 0, borrow: 0, brace: 2 },
  borrowAmount: 20,
  streakBonusEvery: 4,
};

export function createLedger(): Ledger {
  return { balance: 0, debt: 0, earned: 0, spent: 0, streak: 0, bestStreak: 0, interest: 0 };
}

/** Cost of a move, reduced by streak bonus (never below 0). */
export function moveCost(id: MoveId, streak: number, cfg: EconomyConfig = DEFAULT_ECONOMY): number {
  const base = cfg.moveCosts[id] ?? 0;
  const bonus = Math.floor(streak / cfg.streakBonusEvery);
  return Math.max(0, base - bonus);
}

/** Streak bonus credits granted on a successful move. */
export function streakBonus(streak: number, cfg: EconomyConfig = DEFAULT_ECONOMY): number {
  return Math.floor(streak / cfg.streakBonusEvery);
}

export function canAfford(ledger: Ledger, cost: number): boolean {
  return ledger.balance >= cost;
}

/** Accrue interest on balance and debt for one tick. Returns a new ledger. */
export function accrueInterest(ledger: Ledger, cfg: EconomyConfig = DEFAULT_ECONOMY): Ledger {
  const balInterest = Math.floor(ledger.balance * cfg.interestRate);
  const debtInterest = Math.ceil(ledger.debt * cfg.debtInterestRate);
  return {
    ...ledger,
    balance: ledger.balance + balInterest,
    debt: ledger.debt + debtInterest,
    earned: ledger.earned + balInterest,
    interest: ledger.interest + balInterest + debtInterest,
  };
}

export interface MoveResult {
  ledger: Ledger;
  /** Credits actually spent (after streak discount). */
  cost: number;
  /** Credits earned by the move (bank interest / streak bonus). */
  earned: number;
  /** Whether the move was legal (affordable). */
  ok: boolean;
}

/**
 * Apply a move to the ledger.
 * - sprint/dive/brace: pay cost, gain streak.
 * - bank: bank current balance interest (earns interest on balance), gain streak.
 * - borrow: take borrowAmount credits, add to debt, gain streak.
 * Failed moves (unaffordable) reset the streak and return ok=false.
 */
export function applyMove(
  ledger: Ledger,
  id: MoveId,
  cfg: EconomyConfig = DEFAULT_ECONOMY,
): MoveResult {
  const cost = moveCost(id, ledger.streak, cfg);

  if (id === 'borrow') {
    const newStreak = ledger.streak + 1;
    const bonus = streakBonus(newStreak, cfg);
    const earned = cfg.borrowAmount + bonus;
    return {
      ledger: {
        ...ledger,
        balance: ledger.balance + cfg.borrowAmount + bonus,
        debt: ledger.debt + cfg.borrowAmount,
        earned: ledger.earned + earned,
        spent: ledger.spent,
        streak: newStreak,
        bestStreak: Math.max(ledger.bestStreak, newStreak),
      },
      cost: 0,
      earned,
      ok: true,
    };
  }

  if (!canAfford(ledger, cost)) {
    return {
      ledger: { ...ledger, streak: 0 },
      cost,
      earned: 0,
      ok: false,
    };
  }

  const newStreak = ledger.streak + 1;
  const bonus = streakBonus(newStreak, cfg);
  let earned = bonus;
  let balance = ledger.balance - cost;

  if (id === 'bank') {
    // Banking converts a slice of balance into interest-like yield.
    const yieldAmount = Math.floor(balance * cfg.interestRate * 10);
    balance += yieldAmount;
    earned += yieldAmount;
  }

  return {
    ledger: {
      ...ledger,
      balance,
      earned: ledger.earned + earned,
      spent: ledger.spent + cost,
      streak: newStreak,
      bestStreak: Math.max(ledger.bestStreak, newStreak),
    },
    cost,
    earned,
    ok: true,
  };
}

/** Reset streak (idle tick). Returns a new ledger. */
export function resetStreak(ledger: Ledger): Ledger {
  return { ...ledger, streak: 0 };
}

export function isInDebtLimit(ledger: Ledger, limit: number): boolean {
  return ledger.debt >= limit;
}
