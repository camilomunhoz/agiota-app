import type { AgiotaDatabase, Settlement, Transaction } from '../types/domain';
import type { StorageRepository } from './StorageRepository';
import { SEED_DATABASE } from './seedData';

const STORAGE_KEY = 'agiota_local_db_v1';
const API_ENDPOINT = '/api/db';

function cloneDb(db: AgiotaDatabase): AgiotaDatabase {
  return {
    transactions: db.transactions.map((t) => ({ ...t })),
    settlements: db.settlements.map((s) => ({ ...s })),
  };
}

/**
 * Local JSON implementation for the PoC.
 * Reads/writes `data/db.json` through the Vite dev server middleware (`/api/db`),
 * and automatically mirrors/falls back to `localStorage` when running as a static build.
 */
export class LocalJsonRepository implements StorageRepository {
  async load(): Promise<AgiotaDatabase> {
    try {
      const res = await fetch(API_ENDPOINT, { cache: 'no-store' });
      if (res.ok) {
        const data = (await res.json()) as AgiotaDatabase;
        this.saveToLocalStorage(data);
        return data;
      }
      if (res.status === 404) {
        const fallback = this.loadFromLocalStorage() ?? cloneDb(SEED_DATABASE);
        await this.save(fallback);
        return fallback;
      }
    } catch {
      // Static build or offline: fall back to localStorage
    }

    const local = this.loadFromLocalStorage();
    if (local) return local;

    const seeded = cloneDb(SEED_DATABASE);
    this.saveToLocalStorage(seeded);
    return seeded;
  }

  async save(db: AgiotaDatabase): Promise<void> {
    this.saveToLocalStorage(db);
    try {
      await fetch(API_ENDPOINT, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(db),
      });
    } catch {
      // Running statically without dev middleware; localStorage already updated
    }
  }

  async addTransaction(tx: Transaction): Promise<AgiotaDatabase> {
    const db = await this.load();
    const next: AgiotaDatabase = {
      ...db,
      transactions: [...db.transactions, tx],
    };
    await this.save(next);
    return next;
  }

  async updateTransaction(tx: Transaction): Promise<AgiotaDatabase> {
    const db = await this.load();
    const next: AgiotaDatabase = {
      ...db,
      transactions: db.transactions.map((item) => (item.id === tx.id ? tx : item)),
    };
    await this.save(next);
    return next;
  }

  async deleteTransaction(id: string): Promise<AgiotaDatabase> {
    const db = await this.load();
    const next: AgiotaDatabase = {
      ...db,
      transactions: db.transactions.filter((item) => item.id !== id),
    };
    await this.save(next);
    return next;
  }

  async addSettlement(settlement: Settlement): Promise<AgiotaDatabase> {
    const db = await this.load();
    const next: AgiotaDatabase = {
      ...db,
      settlements: [...db.settlements, settlement],
    };
    await this.save(next);
    return next;
  }

  async deleteSettlement(id: string): Promise<AgiotaDatabase> {
    const db = await this.load();
    const next: AgiotaDatabase = {
      ...db,
      settlements: db.settlements.filter((item) => item.id !== id),
    };
    await this.save(next);
    return next;
  }

  private loadFromLocalStorage(): AgiotaDatabase | null {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      return JSON.parse(raw) as AgiotaDatabase;
    } catch {
      return null;
    }
  }

  private saveToLocalStorage(db: AgiotaDatabase): void {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
    } catch {
      // Ignore storage quota errors
    }
  }
}

export const storageRepository: StorageRepository = new LocalJsonRepository();
