import type {
  AgiotaDatabase,
  BalanceSummary,
  CurrencyCode,
  HistoryItem,
  IllustrationPose,
  ParticipantId,
  Settlement,
  TotalSpentSummary,
  Transaction,
} from '../types/domain';

export function toCents(amount: number): number {
  if (!Number.isFinite(amount)) return 0;
  return Math.round(amount * 100);
}

export function fromCents(cents: number): number {
  return Math.round(cents) / 100;
}

export interface TransactionCalculationInput {
  rawAmount: number;
  isNotDivided: boolean;
  discount: number;
  currency: CurrencyCode;
  exchangeRate: number;
}

/**
 * Confirmed business rule (Option B):
 * - When `isNotDivided` is true, divide rawAmount by 2 first, then subtract full discount.
 *   Example: (100 / 2) - 30 = 20.
 * - When `isNotDivided` is false, subtract full discount directly from rawAmount.
 * - Result is clamped at >= 0, converted to BRL using exchangeRate, and rounded to cents.
 */
export function calculateTransactionImpactBRL(input: TransactionCalculationInput): number {
  const safeRaw = Number.isFinite(input.rawAmount) && input.rawAmount > 0 ? input.rawAmount : 0;
  const safeDiscount = Number.isFinite(input.discount) && input.discount > 0 ? input.discount : 0;
  const safeRate =
    input.currency === 'BRL'
      ? 1
      : Number.isFinite(input.exchangeRate) && input.exchangeRate > 0
        ? input.exchangeRate
        : 1;

  const baseInCurrency = input.isNotDivided ? safeRaw / 2 : safeRaw;
  const netInCurrency = Math.max(0, baseInCurrency - safeDiscount);
  const impactCents = Math.round(netInCurrency * safeRate * 100);

  return fromCents(impactCents);
}

/**
 * Confirmed illustration thresholds:
 * - Meio a meio (Eles): settled/zero OR proportion difference <= 10%.
 * - Magnata (EleMagnata / ElaMagnata): proportion difference > 30% AND amountOwedBRL >= 100.
 * - Rico/Rica (EleRico / ElaRica): proportion difference > 10% (all other non-magnata imbalanced cases).
 */
export function determineIllustrationPose(
  creditor: ParticipantId | null,
  amountOwedBRL: number,
  eleRatioPct: number,
  elaRatioPct: number,
): IllustrationPose {
  if (!creditor || toCents(amountOwedBRL) <= 0) {
    return 'Eles';
  }

  const diffPct = Math.abs(eleRatioPct - elaRatioPct);
  if (diffPct <= 10) {
    return 'Eles';
  }

  if (diffPct > 30 && amountOwedBRL >= 100) {
    return creditor === 'ele' ? 'EleMagnata' : 'ElaMagnata';
  }

  return creditor === 'ele' ? 'EleRico' : 'ElaRica';
}

export function getLatestSettlement(settlements: Settlement[]): Settlement | null {
  if (settlements.length === 0) return null;
  return [...settlements].sort((a, b) => {
    if (b.createdAt !== a.createdAt) return b.createdAt - a.createdAt;
    return b.date.localeCompare(a.date);
  })[0];
}

/**
 * Returns transactions belonging to the current open cycle (after the most recent settlement),
 * sorted newest first.
 */
export function getCurrentBillTransactions(db: AgiotaDatabase): Transaction[] {
  const latest = getLatestSettlement(db.settlements);
  const filtered = latest
    ? db.transactions.filter((tx) => tx.createdAt > latest.createdAt)
    : [...db.transactions];

  return filtered.sort((a, b) => {
    if (b.date !== a.date) return b.date.localeCompare(a.date);
    return b.createdAt - a.createdAt;
  });
}

/**
 * Returns unified history (all transactions + all settlements) sorted newest first.
 */
export function getUnifiedHistory(db: AgiotaDatabase): HistoryItem[] {
  const items: HistoryItem[] = [
    ...db.transactions.map((data): HistoryItem => ({ kind: 'transaction', data })),
    ...db.settlements.map((data): HistoryItem => ({ kind: 'settlement', data })),
  ];

  return items.sort((a, b) => {
    if (b.data.date !== a.data.date) return b.data.date.localeCompare(a.data.date);
    return b.data.createdAt - a.data.createdAt;
  });
}

/**
 * Computes the live balance across the entire ledger so that editing or deleting
 * any transaction (even before a previous settlement) accurately recalculates
 * the current owed amount.
 */
export function calculateBalanceSummary(db: AgiotaDatabase): BalanceSummary {
  const latest = getLatestSettlement(db.settlements);

  let netAllCents = 0;
  let preCycleNetCents = 0;
  let cycleEleCents = 0;
  let cycleElaCents = 0;

  for (const tx of db.transactions) {
    const cents = toCents(tx.finalImpactBRL);
    const signed = tx.payer === 'ele' ? cents : -cents;
    netAllCents += signed;

    if (!latest || tx.createdAt > latest.createdAt) {
      if (tx.payer === 'ele') {
        cycleEleCents += cents;
      } else {
        cycleElaCents += cents;
      }
    } else {
      preCycleNetCents += signed;
    }
  }

  for (const st of db.settlements) {
    const cents = toCents(st.amountBRL);
    // If Ele paid Ela, Ele reduced what he owed Ela (+cents toward Ele)
    // If Ela paid Ele, Ela reduced what she owed Ele (-cents toward Ela)
    const signed = st.from === 'ele' ? cents : -cents;
    netAllCents += signed;
    preCycleNetCents += signed;
  }

  // If past edits created a non-zero carryover from before the last settlement,
  // reflect it in the current cycle bar so the visual proportion stays honest.
  if (preCycleNetCents > 0) {
    cycleEleCents += preCycleNetCents;
  } else if (preCycleNetCents < 0) {
    cycleElaCents += Math.abs(preCycleNetCents);
  }

  const amountOwedCents = Math.abs(netAllCents);
  const amountOwedBRL = fromCents(amountOwedCents);
  const creditor: ParticipantId | null =
    netAllCents > 0 ? 'ele' : netAllCents < 0 ? 'ela' : null;
  const debtor: ParticipantId | null =
    netAllCents > 0 ? 'ela' : netAllCents < 0 ? 'ele' : null;

  const totalCycleCents = cycleEleCents + cycleElaCents;
  let eleRatioPct = 50;
  let elaRatioPct = 50;

  if (totalCycleCents > 0 && amountOwedCents > 0) {
    eleRatioPct = Math.round((cycleEleCents / totalCycleCents) * 1000) / 10;
    elaRatioPct = Math.round((100 - eleRatioPct) * 10) / 10;
  }

  const pose = determineIllustrationPose(creditor, amountOwedBRL, eleRatioPct, elaRatioPct);

  return {
    netBRL: fromCents(netAllCents),
    amountOwedBRL,
    creditor,
    debtor,
    eleRatioPct,
    elaRatioPct,
    eleTotalBRL: fromCents(cycleEleCents),
    elaTotalBRL: fromCents(cycleElaCents),
    pose,
  };
}

/**
 * Calculates lifetime overall balance by Ele and Ela across all registered
 * expenses and settlements, so that settling a debt balances both totals.
 */
export function calculateTotalSpent(db: AgiotaDatabase): TotalSpentSummary {
  let eleCents = 0;
  let elaCents = 0;

  for (const tx of db.transactions) {
    const cents = toCents(tx.finalImpactBRL);
    if (tx.payer === 'ele') {
      eleCents += cents;
    } else {
      elaCents += cents;
    }
  }

  for (const st of db.settlements) {
    const cents = toCents(st.amountBRL);
    if (st.from === 'ele') {
      eleCents += cents;
    } else {
      elaCents += cents;
    }
  }

  const total = eleCents + elaCents;
  const eleRatioPct = total > 0 ? Math.round((eleCents / total) * 1000) / 10 : 50;
  const elaRatioPct = total > 0 ? Math.round((100 - eleRatioPct) * 10) / 10 : 50;

  return {
    eleTotalBRL: fromCents(eleCents),
    elaTotalBRL: fromCents(elaCents),
    eleRatioPct,
    elaRatioPct,
  };
}
