import { getConfiguredPassword, handleAuthRequest } from '../src/storage/auth.js';

async function handle(request: Request): Promise<Response> {
  const rawBody = request.method === 'POST' ? await request.text() : null;
  const { status, data } = handleAuthRequest(
    request.method,
    rawBody,
    getConfiguredPassword(),
  );

  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json',
      'Cache-Control': 'no-store',
    },
  });
}

export const POST = handle;
