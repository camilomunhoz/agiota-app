import { describe, expect, it } from 'vitest';
import {
  calculateBalanceSummary,
  calculateTotalSpent,
  calculateTransactionImpactBRL,
  determineIllustrationPose,
  getCurrentBillTransactions,
} from './finance';
import type { AgiotaDatabase, Transaction } from '../types/domain';

function makeTx(overrides: Partial<Transaction>): Transaction {
  return {
    id: overrides.id ?? 'tx-1',
    payer: overrides.payer ?? 'ele',
    rawAmount: overrides.rawAmount ?? 100,
    isNotDivided: overrides.isNotDivided ?? true,
    discount: overrides.discount ?? 0,
    currency: overrides.currency ?? 'BRL',
    exchangeRate: overrides.exchangeRate ?? 1,
    finalImpactBRL: overrides.finalImpactBRL ?? 50,
    description: overrides.description ?? 'Teste',
    category: overrides.category ?? 'food',
    date: overrides.date ?? '2026-12-12',
    createdAt: overrides.createdAt ?? 1000,
  };
}

describe('calculateTransactionImpactBRL', () => {
  it('divides by 2 when isNotDivided is true', () => {
    expect(
      calculateTransactionImpactBRL({
        rawAmount: 100,
        isNotDivided: true,
        discount: 0,
        currency: 'BRL',
        exchangeRate: 1,
      }),
    ).toBe(50);
  });

  it('applies Option B discount: (100 / 2) - 30 = 20', () => {
    expect(
      calculateTransactionImpactBRL({
        rawAmount: 100,
        isNotDivided: true,
        discount: 30,
        currency: 'BRL',
        exchangeRate: 1,
      }),
    ).toBe(20);
  });

  it('subtracts discount directly when isNotDivided is false', () => {
    expect(
      calculateTransactionImpactBRL({
        rawAmount: 80,
        isNotDivided: false,
        discount: 30,
        currency: 'BRL',
        exchangeRate: 1,
      }),
    ).toBe(50);
  });

  it('clamps impact to 0 when discount exceeds base amount', () => {
    expect(
      calculateTransactionImpactBRL({
        rawAmount: 40,
        isNotDivided: true,
        discount: 50,
        currency: 'BRL',
        exchangeRate: 1,
      }),
    ).toBe(0);
  });

  it('rounds odd cents safely without floating-point errors', () => {
    expect(
      calculateTransactionImpactBRL({
        rawAmount: 33.33,
        isNotDivided: true,
        discount: 0,
        currency: 'BRL',
        exchangeRate: 1,
      }),
    ).toBe(16.67);
  });

  it('converts USD and ARS using snapshot exchange rate', () => {
    expect(
      calculateTransactionImpactBRL({
        rawAmount: 100,
        isNotDivided: true,
        discount: 10,
        currency: 'USD',
        exchangeRate: 5.25,
      }),
    ).toBe(210); // (100/2 - 10) * 5.25 = 40 * 5.25 = 210

    expect(
      calculateTransactionImpactBRL({
        rawAmount: 20000,
        isNotDivided: true,
        discount: 0,
        currency: 'ARS',
        exchangeRate: 0.0055,
      }),
    ).toBe(55);
  });
});

describe('determineIllustrationPose', () => {
  it('returns Eles when settled or within +-10% difference', () => {
    expect(determineIllustrationPose(null, 0, 50, 50)).toBe('Eles');
    expect(determineIllustrationPose('ele', 50, 55, 45)).toBe('Eles'); // diff 10%
    expect(determineIllustrationPose('ela', 200, 46, 54)).toBe('Eles'); // diff 8%
  });

  it('returns EleRico / ElaRica when diff > 10% and below magnata threshold', () => {
    expect(determineIllustrationPose('ele', 45, 70, 30)).toBe('EleRico'); // diff 40%, < R$100
    expect(determineIllustrationPose('ela', 99.99, 10, 90)).toBe('ElaRica'); // diff 80%, < R$100
    expect(determineIllustrationPose('ele', 150, 60, 40)).toBe('EleRico'); // diff 20% <= 30%, >= R$100
  });

  it('returns EleMagnata / ElaMagnata when diff > 30% and amount >= R$100', () => {
    expect(determineIllustrationPose('ele', 100, 70, 30)).toBe('EleMagnata');
    expect(determineIllustrationPose('ela', 246.91, 5.4, 94.6)).toBe('ElaMagnata');
  });
});

describe('calculateBalanceSummary & settlement recalculation', () => {
  it('returns zeroed balanced summary for empty database', () => {
    const db: AgiotaDatabase = { transactions: [], settlements: [] };
    const summary = calculateBalanceSummary(db);
    expect(summary.amountOwedBRL).toBe(0);
    expect(summary.creditor).toBeNull();
    expect(summary.debtor).toBeNull();
    expect(summary.eleRatioPct).toBe(50);
    expect(summary.elaRatioPct).toBe(50);
    expect(summary.pose).toBe('Eles');
  });

  it('zeroes balance after an exact settlement and filters current bill', () => {
    const db: AgiotaDatabase = {
      transactions: [
        makeTx({ id: '1', payer: 'ela', finalImpactBRL: 60, createdAt: 100 }),
        makeTx({ id: '2', payer: 'ele', finalImpactBRL: 20, createdAt: 200 }),
      ],
      settlements: [
        { id: 's1', from: 'ele', to: 'ela', amountBRL: 40, date: '2026-12-10', createdAt: 300 },
      ],
    };

    const summary = calculateBalanceSummary(db);
    expect(summary.amountOwedBRL).toBe(0);
    expect(summary.creditor).toBeNull();
    expect(summary.pose).toBe('Eles');
    expect(getCurrentBillTransactions(db)).toHaveLength(0);
  });

  it('recalculates balance when a pre-settlement transaction is edited', () => {
    // Original tx 1 was 60, settled for 60 -> balance 0.
    // User edits tx 1 to 85 -> Ele now owes Ela 25!
    const db: AgiotaDatabase = {
      transactions: [makeTx({ id: '1', payer: 'ela', finalImpactBRL: 85, createdAt: 100 })],
      settlements: [
        { id: 's1', from: 'ele', to: 'ela', amountBRL: 60, date: '2026-12-10', createdAt: 300 },
      ],
    };

    const summary = calculateBalanceSummary(db);
    expect(summary.amountOwedBRL).toBe(25);
    expect(summary.creditor).toBe('ela');
    expect(summary.debtor).toBe('ele');
  });

  it('handles creditor inversion cleanly', () => {
    const db: AgiotaDatabase = {
      transactions: [
        makeTx({ id: '1', payer: 'ela', finalImpactBRL: 50, createdAt: 100 }),
        makeTx({ id: '2', payer: 'ele', finalImpactBRL: 200, createdAt: 200 }),
      ],
      settlements: [],
    };

    const summary = calculateBalanceSummary(db);
    expect(summary.amountOwedBRL).toBe(150);
    expect(summary.creditor).toBe('ele');
    expect(summary.debtor).toBe('ela');
    expect(summary.pose).toBe('EleMagnata');
  });

  it('calculates lifetime overall balance including settlements', () => {
    const db: AgiotaDatabase = {
      transactions: [
        makeTx({ id: '1', payer: 'ele', finalImpactBRL: 100, createdAt: 100 }),
        makeTx({ id: '2', payer: 'ela', finalImpactBRL: 300, createdAt: 200 }),
      ],
      settlements: [
        { id: 's1', from: 'ele', to: 'ela', amountBRL: 200, date: '2026-12-10', createdAt: 300 },
      ],
    };

    const totals = calculateTotalSpent(db);
    expect(totals.eleTotalBRL).toBe(300);
    expect(totals.elaTotalBRL).toBe(300);
    expect(totals.eleRatioPct).toBe(50);
    expect(totals.elaRatioPct).toBe(50);
  });
});
