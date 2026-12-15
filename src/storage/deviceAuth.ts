const AUTH_TOKEN_STORAGE_KEY = 'agiota:auth_token';
const AUTH_ENDPOINT = '/api/auth';

export function getStoredAuthToken(): string | null {
  try {
    const raw = window.localStorage.getItem(AUTH_TOKEN_STORAGE_KEY);
    return raw && raw.trim() ? raw.trim() : null;
  } catch {
    return null;
  }
}

export function setStoredAuthToken(token: string | null): void {
  try {
    if (token === null) {
      window.localStorage.removeItem(AUTH_TOKEN_STORAGE_KEY);
    } else {
      window.localStorage.setItem(AUTH_TOKEN_STORAGE_KEY, token);
    }
  } catch {
    // Ignore storage quota / private mode errors
  }
}

export async function authenticateDevice(password: string): Promise<string> {
  const res = await fetch(AUTH_ENDPOINT, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ password }),
    cache: 'no-store',
  });

  let payload: { token?: unknown; error?: unknown } | null = null;
  try {
    payload = (await res.json()) as { token?: unknown; error?: unknown };
  } catch {
    payload = null;
  }

  if (!res.ok) {
    const message =
      typeof payload?.error === 'string' && payload.error
        ? payload.error
        : 'Não foi possível validar a senha.';
    throw new Error(message);
  }

  if (typeof payload?.token !== 'string' || !payload.token) {
    throw new Error('Resposta de autenticação inválida.');
  }

  setStoredAuthToken(payload.token);
  return payload.token;
}
