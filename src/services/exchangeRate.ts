import type { CurrencyCode } from '../types/domain';

export interface ExchangeRateResult {
  rate: number;
  source: 'api' | 'fallback';
}

const FALLBACK_RATES: Record<CurrencyCode, number> = {
  BRL: 1,
  USD: 5.5,
  ARS: 0.005,
};

const cache: Partial<Record<CurrencyCode, { rate: number; fetchedAt: number }>> = {};
const CACHE_TTL_MS = 10 * 60 * 1000;

/**
 * Fetches live exchange rate to BRL using AwesomeAPI (widely used in Brazil, supports USD-BRL and ARS-BRL).
 * Falls back gracefully to a reasonable default if offline or rate-limited.
 */
export async function fetchExchangeRateToBRL(currency: CurrencyCode): Promise<ExchangeRateResult> {
  if (currency === 'BRL') {
    return { rate: 1, source: 'api' };
  }

  const cached = cache[currency];
  if (cached && Date.now() - cached.fetchedAt < CACHE_TTL_MS) {
    return { rate: cached.rate, source: 'api' };
  }

  try {
    const pair = `${currency}-BRL`;
    const response = await fetch(`https://economia.awesomeapi.com.br/json/last/${pair}`);
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const data = (await response.json()) as Record<string, { bid?: string; ask?: string }>;
    const key = `${currency}BRL`;
    const quote = data[key];
    const parsed = Number(quote?.bid ?? quote?.ask);
    if (Number.isFinite(parsed) && parsed > 0) {
      cache[currency] = { rate: parsed, fetchedAt: Date.now() };
      return { rate: parsed, source: 'api' };
    }
  } catch {
    // Fallback below
  }

  return {
    rate: FALLBACK_RATES[currency],
    source: 'fallback',
  };
}
