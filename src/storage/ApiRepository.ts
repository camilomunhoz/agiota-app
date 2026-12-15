import type { AgiotaDatabase, Settlement, Transaction } from '../types/domain';
import type { StorageRepository } from './StorageRepository';
import { normalizeDatabase, type DbMutationAction } from './dbMutations';
import { getStoredAuthToken, setStoredAuthToken } from './deviceAuth';

const API_ENDPOINT = '/api/db';

export class UnauthorizedError extends Error {
  constructor(message = 'Dispositivo não autorizado.') {
    super(message);
    this.name = 'UnauthorizedError';
  }
}

function buildAuthHeaders(extra?: Record<string, string>): Record<string, string> {
  const token = getStoredAuthToken();
  return token
    ? { ...extra, 'x-agiota-auth': token }
    : { ...extra };
}

function handleUnauthorized(status: number): void {
  if (status === 401) {
    setStoredAuthToken(null);
    throw new UnauthorizedError();
  }
}

/**
 * Shared API persistence implementation.
 * - In local `npm run dev`, `/api/db` is served by Vite middleware backed by `data/db.json`.
 * - In Vercel production, `/api/db` is served by `api/db.ts` backed by Redis.
 */
export class ApiRepository implements StorageRepository {
  async load(): Promise<AgiotaDatabase> {
    const res = await fetch(API_ENDPOINT, {
      cache: 'no-store',
      headers: buildAuthHeaders(),
    });
    handleUnauthorized(res.status);
    if (!res.ok) {
      throw new Error(`Failed to load database (${res.status})`);
    }
    const data = await res.json();
    return normalizeDatabase(data);
  }

  async save(db: AgiotaDatabase): Promise<void> {
    const res = await fetch(API_ENDPOINT, {
      method: 'PUT',
      headers: buildAuthHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify(db),
    });
    handleUnauthorized(res.status);
    if (!res.ok) {
      throw new Error(`Failed to save database (${res.status})`);
    }
  }

  async addTransaction(tx: Transaction): Promise<AgiotaDatabase> {
    return this.mutate({ action: 'addTransaction', payload: tx });
  }

  async updateTransaction(tx: Transaction): Promise<AgiotaDatabase> {
    return this.mutate({ action: 'updateTransaction', payload: tx });
  }

  async deleteTransaction(id: string): Promise<AgiotaDatabase> {
    return this.mutate({ action: 'deleteTransaction', payload: { id } });
  }

  async addSettlement(settlement: Settlement): Promise<AgiotaDatabase> {
    return this.mutate({ action: 'addSettlement', payload: settlement });
  }

  async deleteSettlement(id: string): Promise<AgiotaDatabase> {
    return this.mutate({ action: 'deleteSettlement', payload: { id } });
  }

  private async mutate(mutation: DbMutationAction): Promise<AgiotaDatabase> {
    const res = await fetch(API_ENDPOINT, {
      method: 'POST',
      headers: buildAuthHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify(mutation),
    });
    handleUnauthorized(res.status);
    if (!res.ok) {
      throw new Error(`Failed to mutate database (${res.status})`);
    }
    const data = await res.json();
    return normalizeDatabase(data);
  }
}

export const storageRepository: StorageRepository = new ApiRepository();
