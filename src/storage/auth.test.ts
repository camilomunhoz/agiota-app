import { describe, expect, it } from 'vitest';
import {
  deriveAuthToken,
  getConfiguredPassword,
  handleAuthRequest,
  verifyAuthHeader,
  verifyPassword,
} from './auth';

describe('auth', () => {
  it('verifies 8-digit passwords in constant time', () => {
    expect(verifyPassword('12345678', '12345678')).toBe(true);
    expect(verifyPassword('87654321', '12345678')).toBe(false);
    expect(verifyPassword('1234567', '12345678')).toBe(false);
    expect(verifyPassword('1234567a', '12345678')).toBe(false);
  });

  it('validates derived device token headers', () => {
    const token = deriveAuthToken('12345678');
    expect(verifyAuthHeader(token, '12345678')).toBe(true);
    expect(verifyAuthHeader(token, '00000000')).toBe(false);
    expect(verifyAuthHeader(undefined, '12345678')).toBe(false);
    expect(verifyAuthHeader('invalid-token', '12345678')).toBe(false);
  });

  it('handles /api/auth requests properly', () => {
    expect(handleAuthRequest('GET', null, '12345678').status).toBe(405);
    expect(handleAuthRequest('POST', JSON.stringify({ password: '123' }), '12345678').status).toBe(400);
    expect(handleAuthRequest('POST', JSON.stringify({ password: '00000000' }), '12345678').status).toBe(401);
    expect(handleAuthRequest('POST', JSON.stringify({ password: '12345678' }), null).status).toBe(500);

    const ok = handleAuthRequest('POST', JSON.stringify({ password: '12345678' }), '12345678');
    expect(ok.status).toBe(200);
    expect(ok.data).toEqual({ token: deriveAuthToken('12345678') });
  });

  it('reads configured password from env', () => {
    expect(getConfiguredPassword({ AGIOTA_ACCESS_PASSWORD: ' 24681357 ' })).toBe('24681357');
    expect(getConfiguredPassword({})).toBeNull();
  });
});
