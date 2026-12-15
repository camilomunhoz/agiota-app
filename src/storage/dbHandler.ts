import type { AgiotaDatabase } from '../types/domain';
import {
  applyDbMutation,
  normalizeDatabase,
  type DbMutationAction,
} from './dbMutations.js';

export interface DbStore {
  read(): Promise<unknown>;
  write(db: AgiotaDatabase): Promise<void>;
}

export interface DbHttpResult {
  status: number;
  data: unknown;
}

export async function handleDbRequest(
  method: string | undefined,
  rawBody: string | null,
  store: DbStore,
): Promise<DbHttpResult> {
  if (method === 'GET') {
    try {
      const raw = await store.read();
      return { status: 200, data: normalizeDatabase(raw) };
    } catch (err) {
      return { status: 500, data: { error: String(err) } };
    }
  }

  if (method === 'PUT') {
    try {
      const parsed = rawBody ? JSON.parse(rawBody) : null;
      const next = normalizeDatabase(parsed);
      await store.write(next);
      return { status: 200, data: next };
    } catch (err) {
      return { status: 400, data: { error: String(err) } };
    }
  }

  if (method === 'POST') {
    try {
      const mutation = (rawBody ? JSON.parse(rawBody) : null) as DbMutationAction | null;
      if (!mutation || typeof mutation.action !== 'string') {
        return { status: 400, data: { error: 'Invalid mutation payload' } };
      }

      const current = normalizeDatabase(await store.read());
      const next = applyDbMutation(current, mutation);
      await store.write(next);
      return { status: 200, data: next };
    } catch (err) {
      return { status: 500, data: { error: String(err) } };
    }
  }

  return { status: 405, data: { error: 'Method not allowed' } };
}
