import { createHash, timingSafeEqual } from 'node:crypto';

const ACCESS_PASSWORD_REGEX = /^\d{8}$/;

function sha256Buffer(value: string): Buffer {
  return createHash('sha256').update(value, 'utf8').digest();
}

export function constantTimeEqual(a: string, b: string): boolean {
  return timingSafeEqual(sha256Buffer(a), sha256Buffer(b));
}

export function getConfiguredPassword(
  env: Record<string, string | undefined> = process.env,
): string | null {
  const raw = env.AGIOTA_ACCESS_PASSWORD?.trim();
  return raw ? raw : null;
}

export function deriveAuthToken(password: string): string {
  return createHash('sha256')
    .update(`agiota:device-auth:v1:${password}`, 'utf8')
    .digest('hex');
}

export function verifyPassword(
  candidate: string,
  configuredPassword: string,
): boolean {
  if (!ACCESS_PASSWORD_REGEX.test(candidate)) {
    return false;
  }
  return constantTimeEqual(candidate, configuredPassword);
}

export function verifyAuthHeader(
  headerValue: string | string[] | null | undefined,
  configuredPassword: string,
): boolean {
  const raw = Array.isArray(headerValue) ? headerValue[0] : headerValue;
  if (!raw || typeof raw !== 'string') {
    return false;
  }
  const expectedToken = deriveAuthToken(configuredPassword);
  return constantTimeEqual(raw.trim(), expectedToken);
}

export interface AuthHttpResult {
  status: number;
  data: unknown;
}

export function handleAuthRequest(
  method: string | undefined,
  rawBody: string | null,
  configuredPassword: string | null,
): AuthHttpResult {
  if (method !== 'POST') {
    return { status: 405, data: { error: 'Method not allowed' } };
  }

  if (!configuredPassword) {
    return {
      status: 500,
      data: { error: 'Missing AGIOTA_ACCESS_PASSWORD environment variable.' },
    };
  }

  let parsed: { password?: unknown } | null = null;
  try {
    parsed = rawBody ? (JSON.parse(rawBody) as { password?: unknown }) : null;
  } catch {
    return { status: 400, data: { error: 'Invalid JSON payload' } };
  }

  const password = typeof parsed?.password === 'string' ? parsed.password.trim() : '';
  if (!ACCESS_PASSWORD_REGEX.test(password)) {
    return {
      status: 400,
      data: { error: 'A senha deve ter exatamente 8 digitos numericos.' },
    };
  }

  if (!verifyPassword(password, configuredPassword)) {
    return { status: 401, data: { error: 'Senha incorreta.' } };
  }

  return {
    status: 200,
    data: { token: deriveAuthToken(configuredPassword) },
  };
}
