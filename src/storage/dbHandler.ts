import { createHash } from 'node:crypto';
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
  etag?: string;
}

export function computeDbEtag(db: AgiotaDatabase): string {
  const hash = createHash('sha1')
    .update(JSON.stringify(db), 'utf8')
    .digest('base64url');
  return `"${hash}"`;
}

function normalizeEtagHeader(value: string | string[] | null | undefined): string | null {
  const raw = Array.isArray(value) ? value[0] : value;
  if (!raw || typeof raw !== 'string') {
    return null;
  }
  const trimmed = raw.trim();
  return trimmed.startsWith('W/') ? trimmed.slice(2).trim() : trimmed;
}

export async function handleDbRequest(
  method: string | undefined,
  rawBody: string | null,
  store: DbStore,
  ifNoneMatch?: string | string[] | null,
): Promise<DbHttpResult> {
  if (method === 'GET') {
    try {
      const raw = await store.read();
      const db = normalizeDatabase(raw);
      const etag = computeDbEtag(db);
      const clientEtag = normalizeEtagHeader(ifNoneMatch);
      if (clientEtag && clientEtag === etag) {
        return { status: 304, data: null, etag };
      }
      return { status: 200, data: db, etag };
    } catch (err) {
      return { status: 500, data: { error: String(err) } };
    }
  }

  if (method === 'PUT') {
    try {
      const parsed = rawBody ? JSON.parse(rawBody) : null;
      const next = normalizeDatabase(parsed);
      await store.write(next);
      return { status: 200, data: next, etag: computeDbEtag(next) };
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
      return { status: 200, data: next, etag: computeDbEtag(next) };
    } catch (err) {
      return { status: 500, data: { error: String(err) } };
    }
  }

  return { status: 405, data: { error: 'Method not allowed' } };
}
