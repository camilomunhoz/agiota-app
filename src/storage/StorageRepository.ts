import type { AgiotaDatabase, Settlement, Transaction } from '../types/domain';

/**
 * Decoupled persistence contract.
 * Backed by ApiRepository (`/api/db`: local `data/db.json` in dev, Redis on Vercel).
 */
export interface StorageRepository {
  load(): Promise<AgiotaDatabase>;
  loadIfChanged(): Promise<AgiotaDatabase | null>;
  save(db: AgiotaDatabase): Promise<void>;
  addTransaction(tx: Transaction): Promise<AgiotaDatabase>;
  updateTransaction(tx: Transaction): Promise<AgiotaDatabase>;
  deleteTransaction(id: string): Promise<AgiotaDatabase>;
  addSettlement(settlement: Settlement): Promise<AgiotaDatabase>;
  deleteSettlement(id: string): Promise<AgiotaDatabase>;
}
