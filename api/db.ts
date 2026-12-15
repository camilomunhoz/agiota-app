import { createClient } from 'redis';
import { getConfiguredPassword, verifyAuthHeader } from '../src/storage/auth.js';
import { handleDbRequest, type DbStore } from '../src/storage/dbHandler.js';

const DB_KEY = process.env.AGIOTA_REDIS_KEY || 'agiota:db:v1';

type NodeRedisClient = ReturnType<typeof createClient>;

let nodeRedisClientPromise: Promise<NodeRedisClient> | null = null;

async function getRedisClient(): Promise<NodeRedisClient> {
  const url = process.env.REDIS_URL?.trim();
  if (!url) {
    throw new Error('Missing Redis credentials. Set REDIS_URL.');
  }

  if (!nodeRedisClientPromise) {
    const client = createClient({ url });
    client.on('error', () => {
      // Reset cached promise on connection error so next request reconnects
      nodeRedisClientPromise = null;
    });
    nodeRedisClientPromise = client.connect().then(() => client);
  }
  return nodeRedisClientPromise;
}

const redisStore: DbStore = {
  async read() {
    const client = await getRedisClient();
    const raw = await client.get(DB_KEY);
    return typeof raw === 'string' ? JSON.parse(raw) : raw;
  },

  async write(db) {
    const client = await getRedisClient();
    await client.set(DB_KEY, JSON.stringify(db));
  },
};

async function handle(request: Request): Promise<Response> {
  const configuredPassword = getConfiguredPassword();
  if (!configuredPassword) {
    return new Response(
      JSON.stringify({
        error: 'Missing AGIOTA_ACCESS_PASSWORD environment variable.',
      }),
      {
        status: 500,
        headers: {
          'Content-Type': 'application/json',
          'Cache-Control': 'no-store',
        },
      },
    );
  }

  const token = request.headers.get('x-agiota-auth');
  if (!verifyAuthHeader(token, configuredPassword)) {
    return new Response(JSON.stringify({ error: 'Unauthorized' }), {
      status: 401,
      headers: {
        'Content-Type': 'application/json',
        'Cache-Control': 'no-store',
      },
    });
  }

  const rawBody =
    request.method === 'PUT' || request.method === 'POST'
      ? await request.text()
      : null;
  const { status, data, etag } = await handleDbRequest(
    request.method,
    rawBody,
    redisStore,
    request.headers.get('if-none-match'),
  );

  const headers: Record<string, string> = {
    'Cache-Control': 'no-store',
  };
  if (etag) {
    headers.ETag = etag;
  }

  if (status === 304) {
    return new Response(null, { status: 304, headers });
  }

  headers['Content-Type'] = 'application/json';
  return new Response(JSON.stringify(data), {
    status,
    headers,
  });
}

export const GET = handle;
export const PUT = handle;
export const POST = handle;
