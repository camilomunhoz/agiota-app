import { describe, expect, it } from 'vitest';
import type { AgiotaDatabase } from '../types/domain';
import { computeDbEtag, handleDbRequest, type DbStore } from './dbHandler';
import { EMPTY_DATABASE } from './dbMutations';

function createMemoryStore(initial: AgiotaDatabase = EMPTY_DATABASE): DbStore {
  let state: AgiotaDatabase = initial;
  return {
    async read() {
      return state;
    },
    async write(db) {
      state = db;
    },
  };
}

describe('dbHandler ETag / conditional GET', () => {
  it('returns 200 with an ETag on GET and 304 when If-None-Match matches', async () => {
    const store = createMemoryStore();
    const first = await handleDbRequest('GET', null, store);

    expect(first.status).toBe(200);
    expect(first.etag).toBe(computeDbEtag(EMPTY_DATABASE));

    const notModified = await handleDbRequest('GET', null, store, first.etag);
    expect(notModified.status).toBe(304);
    expect(notModified.data).toBeNull();
    expect(notModified.etag).toBe(first.etag);

    const weakNotModified = await handleDbRequest(
      'GET',
      null,
      store,
      `W/${first.etag}`,
    );
    expect(weakNotModified.status).toBe(304);
  });

  it('returns 200 with a new ETag after a mutation', async () => {
    const store = createMemoryStore();
    const initial = await handleDbRequest('GET', null, store);

    const mutated = await handleDbRequest(
      'POST',
      JSON.stringify({
        action: 'addSettlement',
        payload: {
          id: 's1',
          from: 'ele',
          to: 'ela',
          amountBRL: 50,
          date: '2026-12-15',
          createdAt: 1700000000000,
        },
      }),
      store,
    );

    expect(mutated.status).toBe(200);
    expect(mutated.etag).toBeTruthy();
    expect(mutated.etag).not.toBe(initial.etag);

    const afterMutation = await handleDbRequest('GET', null, store, initial.etag);
    expect(afterMutation.status).toBe(200);
    expect(afterMutation.etag).toBe(mutated.etag);
  });
});
