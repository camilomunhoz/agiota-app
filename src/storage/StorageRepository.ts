import type { AgiotaDatabase, Settlement, Transaction } from '../types/domain';

/**
 * Decoupled persistence contract.
 * Currently backed by LocalJsonRepository (data/db.json + localStorage fallback).
 * Future migrations (Supabase, Firebase, REST API) only need to implement this interface.
 */
export interface StorageRepository {
  load(): Promise<AgiotaDatabase>;
  save(db: AgiotaDatabase): Promise<void>;
  addTransaction(tx: Transaction): Promise<AgiotaDatabase>;
  updateTransaction(tx: Transaction): Promise<AgiotaDatabase>;
  deleteTransaction(id: string): Promise<AgiotaDatabase>;
  addSettlement(settlement: Settlement): Promise<AgiotaDatabase>;
  deleteSettlement(id: string): Promise<AgiotaDatabase>;
}
