import { describe, expect, it } from 'vitest';
import {
  AUTO_REFRESH_INTERVAL_MS,
  checkQuoteServiceHealth,
  fetchPortfolioQuotes,
  getQuoteApiBase,
  isDemoQuoteMutationBlocked,
  mergeLiveMarketSnapshot,
  resolvePortfolioSymbol,
  shouldRunAutoRefresh,
  type FetchLike,
  type LiveQuotesResponse,
} from '../src/lib/quoteApi';
import type { FxRates, Market, MarketSnapshot, Quote } from '../src/lib/portfolio';

const q = (market: Market, symbol: string, price: number, currency: Quote['currency']): Quote => ({
  market,
  symbol,
  currency,
  price,
  asOf: '2026-12-10',
  source: 'K棒即時報價 (Yahoo)',
});

const prevFx: FxRates = {
  base: 'TWD',
  rates: { TWD: 1, USD: 32, JPY: 0.21 },
  asOf: '2026-12-09',
  source: 'K棒即時匯率 (Yahoo)',
};

const prev: MarketSnapshot = {
  quotes: [q('TW', '2330', 1000, 'TWD'), q('US', 'AAPL', 250, 'USD')],
  fx: prevFx,
  errors: [{ message: 'stale error' }],
};

function jsonFetch(status: number, body: unknown): FetchLike {
  return (async () => ({
    status,
    ok: status >= 200 && status < 300,
    json: async () => body,
  })) as unknown as FetchLike;
}

const failingFetch = (async () => {
  throw new Error('network down');
}) as unknown as FetchLike;

function liveResponse(overrides: Partial<LiveQuotesResponse> = {}): LiveQuotesResponse {
  return {
    ok: true,
    quotes: [],
    fx: null,
    errors: [],
    fetchedAt: '2026-12-10T05:30:00.000Z',
    rateLimited: false,
    ...overrides,
  };
}

describe('getQuoteApiBase', () => {
  it('defaults to the local quote service and strips trailing slashes', () => {
    expect(getQuoteApiBase()).toBe('http://127.0.0.1:4173');
    expect(getQuoteApiBase('http://127.0.0.1:4173///')).toBe('http://127.0.0.1:4173');
    expect(getQuoteApiBase('  http://localhost:9999/  ')).toBe('http://localhost:9999');
  });
});

describe('checkQuoteServiceHealth', () => {
  it('passes through the service string on an online health body', async () => {
    const result = await checkQuoteServiceHealth(
      'http://127.0.0.1:4173',
      2000,
      jsonFetch(200, { ok: true, service: 'portfolio-compass-quotes', yfinanceAvailable: true }),
    );
    expect(result).toEqual({ ok: true, service: 'portfolio-compass-quotes', yfinanceAvailable: true });
  });

  it('reports ok:false when a present service differs', async () => {
    const result = await checkQuoteServiceHealth(
      'http://127.0.0.1:4173',
      2000,
      jsonFetch(200, { ok: true, service: 'unrelated-service' }),
    );
    expect(result.ok).toBe(false);
    expect(result.service).toBe('unrelated-service');
  });

  it('counts a legacy health body without service as online', async () => {
    const result = await checkQuoteServiceHealth(
      'http://127.0.0.1:4173',
      2000,
      jsonFetch(200, { ok: true, cacheEntries: 3, ttl: 60 }),
    );
    expect(result.ok).toBe(true);
  });

  it('returns ok:false without throwing on network error, non-200, or timeout', async () => {
    await expect(checkQuoteServiceHealth('http://127.0.0.1:4173', 2000, failingFetch)).resolves.toEqual({ ok: false });
    await expect(
      checkQuoteServiceHealth('http://127.0.0.1:4173', 2000, jsonFetch(500, { ok: false })),
    ).resolves.toEqual({ ok: false });

    const hanging = ((_url: string, init?: RequestInit) =>
      new Promise((_resolve, reject) => {
        init?.signal?.addEventListener('abort', () => reject(new Error('aborted')));
      })) as unknown as FetchLike;
    await expect(checkQuoteServiceHealth('http://127.0.0.1:4173', 20, hanging)).resolves.toEqual({ ok: false });
  });
});

describe('fetchPortfolioQuotes', () => {
  it('sends only market+symbol pairs and drops invalid quotes', async () => {
    let sentBody: unknown = null;
    const capturing = (async (_url: string, init?: RequestInit) => {
      sentBody = JSON.parse(String(init?.body ?? 'null'));
      return {
        status: 200,
        ok: true,
        json: async () => ({
          ok: true,
          quotes: [
            { market: 'TW', symbol: '2330', currency: 'TWD', price: 1000, asOf: '2026-12-10', source: 'Yahoo' },
            { market: 'TW', symbol: 'bad-nan', currency: 'TWD', price: NaN, asOf: '2026-12-10', source: 'Yahoo' },
            { market: 'US', symbol: 'inf', currency: 'USD', price: Infinity, asOf: '2026-12-10', source: 'Yahoo' },
            { market: 'US', symbol: 'neg', currency: 'USD', price: -5, asOf: '2026-12-10', source: 'Yahoo' },
            { market: 'TW', symbol: 'wrong-cur', currency: 'USD', price: 100, asOf: '2026-12-10', source: 'Yahoo' },
            { market: 'US', symbol: 'AAPL', currency: 'USD', price: 250, asOf: '2026-12-10', source: 'Yahoo' },
          ],
          fx: { base: 'TWD', rates: { TWD: 1, USD: 32.15, JPY: 0.214 }, asOf: '2026-12-10', source: 'Yahoo FX' },
          errors: [],
          fetchedAt: '2026-12-10T05:30:00.000Z',
          rateLimited: false,
        }),
      };
    }) as unknown as FetchLike;

    const result = await fetchPortfolioQuotes(
      [
        { market: 'TW', symbol: '2330' },
        { market: 'US', symbol: 'AAPL' },
      ],
      'http://127.0.0.1:4173',
      2000,
      capturing,
    );
    expect(sentBody).toEqual({
      instruments: [
        { market: 'TW', symbol: '2330' },
        { market: 'US', symbol: 'AAPL' },
      ],
    });
    expect(result?.quotes.map((x) => x.symbol)).toEqual(['2330', 'AAPL']);
    expect(result?.fx?.rates.USD).toBe(32.15);
    expect(result?.rateLimited).toBe(false);
  });

  it('returns null when unreachable', async () => {
    await expect(
      fetchPortfolioQuotes([{ market: 'TW', symbol: '2330' }], 'http://127.0.0.1:4173', 2000, failingFetch),
    ).resolves.toBeNull();
  });
});

describe('mergeLiveMarketSnapshot', () => {
  it('retains cached quotes on empty incoming and replaces errors wholesale', () => {
    const merged = mergeLiveMarketSnapshot(prev, liveResponse({ quotes: [], errors: [] }));
    expect(merged.quotes).toEqual(prev.quotes);
    expect(merged.errors).toEqual([]);
  });

  it('defensively merges partial FX and keeps previous fx when incomplete', () => {
    const partialUsd = mergeLiveMarketSnapshot(
      prev,
      liveResponse({ fx: { base: 'TWD', rates: { USD: 33 }, asOf: '2026-12-10', source: 'live' } }),
    );
    expect(partialUsd.fx?.rates).toEqual({ TWD: 1, USD: 33, JPY: 0.21 });

    const noPrev: MarketSnapshot = { quotes: [], fx: null, errors: [] };
    const incomplete = mergeLiveMarketSnapshot(
      noPrev,
      liveResponse({ fx: { base: 'TWD', rates: { USD: 33 }, asOf: '2026-12-10', source: 'live' } }),
    );
    expect(incomplete.fx).toBeNull();
  });

  it('preserves previous order for retained symbols and appends new symbols in incoming order', () => {
    const seeded: MarketSnapshot = {
      quotes: [q('TW', '2330', 1000, 'TWD'), q('US', 'AAPL', 250, 'USD'), q('JP', '7203', 3000, 'JPY')],
      fx: prevFx,
      errors: [],
    };
    const merged = mergeLiveMarketSnapshot(
      seeded,
      liveResponse({
        quotes: [q('US', 'AAPL', 260, 'USD'), q('US', 'NVDA', 180, 'USD')],
        fx: { base: 'TWD', rates: { USD: 32.15, JPY: 0.214 }, asOf: '2026-12-10', source: 'live' },
      }),
    );
    expect(merged.quotes.map((x) => x.symbol)).toEqual(['2330', 'AAPL', '7203', 'NVDA']);
    expect(merged.quotes[1].price).toBe(260);
  });

  it('is idempotent: applying the same response twice is byte-equal to once', () => {
    const incoming = liveResponse({
      quotes: [q('TW', '2330', 1010, 'TWD'), q('US', 'NVDA', 180, 'USD')],
      fx: { base: 'TWD', rates: { USD: 32.15, JPY: 0.214 }, asOf: '2026-12-10', source: 'live' },
    });
    const once = mergeLiveMarketSnapshot(prev, incoming);
    const twice = mergeLiveMarketSnapshot(once, incoming);
    expect(JSON.stringify(twice.quotes)).toBe(JSON.stringify(once.quotes));
    expect(JSON.stringify(twice.fx)).toBe(JSON.stringify(once.fx));
  });

  it('end-to-end 429 leaves quotes/fx byte-equal, only errors replaced', async () => {
    const fetch429 = jsonFetch(200, {
      ok: true,
      quotes: [],
      fx: null,
      errors: [{ message: '行情來源速率受限 (HTTP 429)，已保留先前快取報價' }],
      fetchedAt: '2026-12-10T05:30:00.000Z',
      rateLimited: true,
    });
    const fetched = await fetchPortfolioQuotes(prev.quotes, 'http://127.0.0.1:4173', 2000, fetch429);
    expect(fetched?.rateLimited).toBe(true);
    const merged = mergeLiveMarketSnapshot(prev, fetched!);
    expect(JSON.stringify(merged.quotes)).toBe(JSON.stringify(prev.quotes));
    expect(JSON.stringify(merged.fx)).toBe(JSON.stringify(prev.fx));
    expect(merged.errors).toEqual([{ message: '行情來源速率受限 (HTTP 429)，已保留先前快取報價' }]);
  });
});

describe('shouldRunAutoRefresh / isDemoQuoteMutationBlocked', () => {
  const base = {
    status: 'online' as const,
    mode: 'real' as const,
    visibilityState: 'visible',
    lastSyncAttemptMs: 1_000_000,
  };

  it('is false at attempt+599999 and true at attempt+600000', () => {
    expect(AUTO_REFRESH_INTERVAL_MS).toBe(600_000);
    expect(shouldRunAutoRefresh({ ...base, nowMs: 1_000_000 + 599_999 })).toBe(false);
    expect(shouldRunAutoRefresh({ ...base, nowMs: 1_000_000 + 600_000 })).toBe(true);
  });

  it('blocks hidden tabs, demo mode, and offline status', () => {
    const due = 1_000_000 + 600_000;
    expect(shouldRunAutoRefresh({ ...base, visibilityState: 'hidden', nowMs: due })).toBe(false);
    expect(shouldRunAutoRefresh({ ...base, mode: 'demo', nowMs: due })).toBe(false);
    expect(shouldRunAutoRefresh({ ...base, status: 'offline', nowMs: due })).toBe(false);
    expect(shouldRunAutoRefresh({ ...base, status: 'checking', nowMs: due })).toBe(false);
  });

  it('blocks demo mutations only in demo mode', () => {
    expect(isDemoQuoteMutationBlocked('demo')).toBe(true);
    expect(isDemoQuoteMutationBlocked('real')).toBe(false);
  });
});

describe('resolvePortfolioSymbol', () => {
  it('returns the resolved instrument on HTTP 200', async () => {
    const result = await resolvePortfolioSymbol(
      ' 2330 ',
      'AUTO',
      'http://127.0.0.1:4173',
      2000,
      jsonFetch(200, {
        ok: true,
        market: 'TW',
        symbol: '2330',
        yahooSymbol: '2330.TW',
        name: 'TSMC',
        currency: 'TWD',
        price: 1000,
        asOf: '2026-12-10',
        source: 'K棒即時報價 (Yahoo)',
      }),
    );
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.instrument.market).toBe('TW');
      expect(result.instrument.price).toBe(1000);
    }
  });

  it('classifies 404, 429, and offline without throwing', async () => {
    await expect(
      resolvePortfolioSymbol('ZZZZ', 'AUTO', 'http://127.0.0.1:4173', 2000, jsonFetch(404, { error: 'not found' })),
    ).resolves.toEqual({ ok: false, status: 404, error: 'not found', rateLimited: false });
    const limited = await resolvePortfolioSymbol(
      '2330',
      'AUTO',
      'http://127.0.0.1:4173',
      2000,
      jsonFetch(429, { error: 'rate limited' }),
    );
    expect(limited).toEqual({ ok: false, status: 429, error: 'rate limited', rateLimited: true });
    const offline = await resolvePortfolioSymbol('2330', 'AUTO', 'http://127.0.0.1:4173', 2000, failingFetch);
    expect(offline.ok).toBe(false);
    if (!offline.ok) expect(offline.status).toBe(0);
  });
});
