import fs from 'node:fs';
import path from 'node:path';
import type { IncomingMessage, ServerResponse } from 'node:http';
import type { Plugin } from 'vite';
import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import {
  getConfiguredPassword,
  handleAuthRequest,
  verifyAuthHeader,
} from './src/storage/auth';
import { handleDbRequest, type DbStore } from './src/storage/dbHandler';
import { EMPTY_DATABASE } from './src/storage/dbMutations';

function readBody(req: IncomingMessage): Promise<string> {
  return new Promise((resolve, reject) => {
    let body = '';
    req.on('data', (chunk) => {
      body += chunk;
    });
    req.on('end', () => resolve(body));
    req.on('error', reject);
  });
}

function sendJson(
  res: ServerResponse,
  statusCode: number,
  data: unknown,
  etag?: string,
): void {
  res.setHeader('Cache-Control', 'no-store');
  if (etag) {
    res.setHeader('ETag', etag);
  }
  if (statusCode === 304) {
    res.statusCode = 304;
    res.end();
    return;
  }
  res.setHeader('Content-Type', 'application/json');
  res.statusCode = statusCode;
  res.end(JSON.stringify(data));
}

function localJsonDbPlugin(configuredPassword: string): Plugin {
  const dataDir = path.resolve(process.cwd(), 'data');
  const dbPath = path.join(dataDir, 'db.json');

  const localStore: DbStore = {
    async read() {
      if (!fs.existsSync(dbPath)) {
        return EMPTY_DATABASE;
      }
      return JSON.parse(fs.readFileSync(dbPath, 'utf-8'));
    },
    async write(db) {
      fs.mkdirSync(dataDir, { recursive: true });
      fs.writeFileSync(dbPath, JSON.stringify(db, null, 2), 'utf-8');
    },
  };

  return {
    name: 'agiota-local-json-db',
    configureServer(server) {
      server.middlewares.use('/api/auth', async (req, res, next) => {
        if (req.method !== 'POST') {
          next();
          return;
        }

        const rawBody = await readBody(req);
        const { status, data } = handleAuthRequest(
          req.method,
          rawBody,
          configuredPassword,
        );
        sendJson(res, status, data);
      });

      server.middlewares.use('/api/db', async (req, res, next) => {
        if (req.method !== 'GET' && req.method !== 'PUT' && req.method !== 'POST') {
          next();
          return;
        }

        if (!verifyAuthHeader(req.headers['x-agiota-auth'], configuredPassword)) {
          sendJson(res, 401, { error: 'Unauthorized' });
          return;
        }

        const rawBody =
          req.method === 'PUT' || req.method === 'POST'
            ? await readBody(req)
            : null;
        const { status, data, etag } = await handleDbRequest(
          req.method,
          rawBody,
          localStore,
          req.headers['if-none-match'],
        );
        sendJson(res, status, data, etag);
      });
    },
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const configuredPassword =
    getConfiguredPassword(env) ?? getConfiguredPassword() ?? '12345678';

  return {
    plugins: [react(), localJsonDbPlugin(configuredPassword)],
  };
});
