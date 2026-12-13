export type ParticipantId = 'ele' | 'ela';

export type CurrencyCode = 'BRL' | 'USD' | 'ARS';

export type CategoryId =
  | 'food'
  | 'market'
  | 'online'
  | 'uber'
  | 'parking'
  | 'gas'
  | 'ticket'
  | 'others';

export interface ParticipantPixConfig {
  id: ParticipantId;
  name: string;
  pixKey: string;
  pixName: string;
  pixCity: string;
}

export interface Transaction {
  id: string;
  payer: ParticipantId;
  /** Raw amount typed by user in the transaction's currency */
  rawAmount: number;
  /** Whether the raw amount was NOT yet divided by 2 (default true) */
  isNotDivided: boolean;
  /** Discount subtracted from the resulting owed amount (in transaction's currency) */
  discount: number;
  currency: CurrencyCode;
  /** Snapshot of exchange rate (1 unit of currency = exchangeRate BRL). Always 1 for BRL */
  exchangeRate: number;
  /** Calculated net impact in BRL (what the other person owes the payer for this transaction) */
  finalImpactBRL: number;
  description: string;
  category: CategoryId;
  /** ISO date YYYY-MM-DD (date only, no time) */
  date: string;
  /** Timestamp (ms) for deterministic ordering when dates match */
  createdAt: number;
}

export interface Settlement {
  id: string;
  /** Who paid the settlement (the debtor) */
  from: ParticipantId;
  /** Who received the settlement (the creditor) */
  to: ParticipantId;
  /** Amount settled in BRL */
  amountBRL: number;
  /** ISO date YYYY-MM-DD */
  date: string;
  /** Timestamp (ms) for deterministic ordering */
  createdAt: number;
}

export interface AgiotaDatabase {
  transactions: Transaction[];
  settlements: Settlement[];
}

export type IllustrationPose =
  | 'Eles'
  | 'EleRico'
  | 'ElaRica'
  | 'EleMagnata'
  | 'ElaMagnata';

export interface BalanceSummary {
  /** Net balance in BRL: > 0 means Ele is creditor (Ela owes Ele); < 0 means Ela is creditor (Ele owes Ela) */
  netBRL: number;
  /** Absolute amount owed in BRL */
  amountOwedBRL: number;
  /** Who should receive money (null if settled / 0) */
  creditor: ParticipantId | null;
  /** Who owes money (null if settled / 0) */
  debtor: ParticipantId | null;
  /** Ele's share percentage on the proportion bar (0..100) */
  eleRatioPct: number;
  /** Ela's share percentage on the proportion bar (0..100) */
  elaRatioPct: number;
  /** Sum of Ele's contributions in current cycle (or effective credit) */
  eleTotalBRL: number;
  /** Sum of Ela's contributions in current cycle (or effective credit) */
  elaTotalBRL: number;
  /** Dynamic illustration pose for the home screen */
  pose: IllustrationPose;
}

export interface TotalSpentSummary {
  eleTotalBRL: number;
  elaTotalBRL: number;
  eleRatioPct: number;
  elaRatioPct: number;
}

export type HistoryItem =
  | { kind: 'transaction'; data: Transaction }
  | { kind: 'settlement'; data: Settlement };
