import {
  MARKET_CURRENCY_MAP,
  quoteKey,
  type Currency,
  type FxRates,
  type Instrument,
  type Market,
  type MarketSnapshot,
  type Quote,
} from './portfolio';

export const DEFAULT_QUOTE_API_BASE = 'http://127.0.0.1:4173';
export const AUTO_REFRESH_INTERVAL_MS = 10 * 60 * 1000;

export type QuoteServiceStatus = 'checking' | 'online' | 'offline';
export type FetchLike = typeof fetch;

const VALID_MARKETS: Market[] = ['TW', 'TWO', 'US', 'JP'];

export function getQuoteApiBase(overrideBase?: string): string {
  const viteEnv = (import.meta as unknown as { env?: Record<string, string | undefined> }).env;
  const raw = overrideBase ?? viteEnv?.VITE_QUOTE_API_BASE ?? DEFAULT_QUOTE_API_BASE;
  return raw.trim().replace(/\/+$/, '');
}

export interface QuoteHealthResult {
  ok: boolean;
  service?: string;
  yfinanceAvailable?: boolean;
}

export interface LiveFx {
  base: 'TWD';
  rates: Partial<Record<Currency, number>>;
  asOf: string;
  source: string;
}

export interface LiveQuotesResponse {
  ok?: boolean;
  quotes: Quote[];
  fx: LiveFx | FxRates | null;
  errors: MarketSnapshot['errors'];
  fetchedAt?: string;
  rateLimited: boolean;
}

export interface ResolvedInstrument {
  market: Market;
  symbol: string;
  yahooSymbol: string;
  name: string;
  currency: Currency;
  price: number;
  asOf: string;
  source: string;
}

export type QuoteResolveResult =
  | { ok: true; instrument: ResolvedInstrument }
  | { ok: false; status: number; error: string; rateLimited: boolean };

export interface AutoRefreshGuardInput {
  status: QuoteServiceStatus;
  mode: 'real' | 'demo';
  visibilityState: string;
  nowMs: number;
  /** Last ATTEMPT timestamp (stamped before each fetch), never last success. */
  lastSyncAttemptMs: number;
  intervalMs?: number;
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const positive = (value: unknown): value is number =>
  typeof value === 'number' && Number.isFinite(value) && value > 0;

interface FetchOutcome {
  status: number;
  body: unknown;
}

async function fetchJsonWithTimeout(
  url: string,
  init: RequestInit,
  timeoutMs: number,
  fetchImpl: FetchLike,
): Promise<FetchOutcome | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetchImpl(url, { ...init, signal: controller.signal });
    const status = typeof res.status === 'number' ? res.status : res.ok ? 200 : 0;
    let body: unknown = null;
    try {
      body = await res.json();
    } catch {
      body = null;
    }
    return { status, body };
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export async function checkQuoteServiceHealth(
  baseUrl?: string,
  timeoutMs = 2000,
  fetchImpl: FetchLike = fetch,
): Promise<QuoteHealthResult> {
  const outcome = await fetchJsonWithTimeout(`${getQuoteApiBase(baseUrl)}/api/health`, { method: 'GET' }, timeoutMs, fetchImpl);
  if (!outcome || outcome.status !== 200 || !isRecord(outcome.body) || outcome.body.ok !== true) {
    const service = isRecord(outcome?.body) && typeof outcome.body.service === 'string' ? outcome.body.service : undefined;
    return service ? { ok: false, service } : { ok: false };
  }
  const service = typeof outcome.body.service === 'string' ? outcome.body.service : undefined;
  const yfinanceAvailable =
    typeof outcome.body.yfinanceAvailable === 'boolean' ? outcome.body.yfinanceAvailable : undefined;
  // A present-but-different service means an unrelated process squats on the
  // port; a legacy health body with no service field still counts as online.
  if (service !== undefined && service !== 'portfolio-compass-quotes') {
    return { ok: false, service };
  }
  return { ok: true, service, yfinanceAvailable };
}

function validateQuote(value: unknown): Quote | null {
  if (!isRecord(value)) return null;
  const market = value.market;
  if (typeof market !== 'string' || !VALID_MARKETS.includes(market as Market)) return null;
  if (typeof value.symbol !== 'string' || !value.symbol.trim()) return null;
  if (!positive(value.price)) return null;
  if (value.currency !== MARKET_CURRENCY_MAP[market as Market]) return null;
  if (typeof value.asOf !== 'string' || !value.asOf) return null;
  if (typeof value.source !== 'string' || !value.source) return null;
  return {
    market: market as Market,
    symbol: value.symbol.trim(),
    currency: value.currency as Currency,
    price: value.price,
    asOf: value.asOf,
    source: value.source,
  };
}

export async function fetchPortfolioQuotes(
  instruments: Array<Pick<Instrument, 'market' | 'symbol'>>,
  baseUrl?: string,
  timeoutMs = 15000,
  fetchImpl: FetchLike = fetch,
): Promise<LiveQuotesResponse | null> {
  const outcome = await fetchJsonWithTimeout(
    `${getQuoteApiBase(baseUrl)}/api/portfolio/quotes`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        instruments: instruments.map(({ market, symbol }) => ({ market, symbol })),
      }),
    },
    timeoutMs,
    fetchImpl,
  );
  if (!outcome || outcome.status !== 200 || !isRecord(outcome.body)) return null;

  const rawQuotes = Array.isArray(outcome.body.quotes) ? outcome.body.quotes : [];
  const quotes = rawQuotes
    .map(validateQuote)
    .filter((q): q is Quote => q !== null);

  let fx: LiveQuotesResponse['fx'] = null;
  if (isRecord(outcome.body.fx)) {
    const rates: LiveFx['rates'] = {};
    if (isRecord(outcome.body.fx.rates)) {
      for (const currency of ['TWD', 'USD', 'JPY'] as Currency[]) {
        const rate = outcome.body.fx.rates[currency];
        if (typeof rate === 'number' && Number.isFinite(rate)) rates[currency] = rate;
      }
    }
    fx = {
      base: 'TWD',
      rates,
      asOf: typeof outcome.body.fx.asOf === 'string' ? outcome.body.fx.asOf : '',
      source: typeof outcome.body.fx.source === 'string' ? outcome.body.fx.source : '',
    };
  }

  const errors = Array.isArray(outcome.body.errors)
    ? outcome.body.errors.filter(
        (e): e is MarketSnapshot['errors'][number] =>
          isRecord(e) && typeof e.message === 'string',
      )
    : [];

  return {
    ok: outcome.body.ok === true,
    quotes,
    fx,
    errors,
    fetchedAt: typeof outcome.body.fetchedAt === 'string' ? outcome.body.fetchedAt : undefined,
    rateLimited: outcome.body.rateLimited === true,
  };
}

export async function resolvePortfolioSymbol(
  symbol: string,
  market: Market | 'AUTO' = 'AUTO',
  baseUrl?: string,
  timeoutMs = 8000,
  fetchImpl: FetchLike = fetch,
): Promise<QuoteResolveResult> {
  const url = `${getQuoteApiBase(baseUrl)}/api/portfolio/resolve?symbol=${encodeURIComponent(
    symbol.trim(),
  )}&market=${encodeURIComponent(market)}`;
  const outcome = await fetchJsonWithTimeout(url, { method: 'GET' }, timeoutMs, fetchImpl);
  if (!outcome) {
    return { ok: false, status: 0, error: '本機報價服務離線，無法自動解析標的。', rateLimited: false };
  }
  if (outcome.status === 200 && isRecord(outcome.body) && outcome.body.ok !== false) {
    const instrument: ResolvedInstrument = {
      market: outcome.body.market as Market,
      symbol: typeof outcome.body.symbol === 'string' ? outcome.body.symbol : symbol.trim().toUpperCase(),
      yahooSymbol: typeof outcome.body.yahooSymbol === 'string' ? outcome.body.yahooSymbol : '',
      name: typeof outcome.body.name === 'string' ? outcome.body.name : '',
      currency: outcome.body.currency as Currency,
      price: typeof outcome.body.price === 'number' ? outcome.body.price : NaN,
      asOf: typeof outcome.body.asOf === 'string' ? outcome.body.asOf : '',
      source: typeof outcome.body.source === 'string' ? outcome.body.source : '',
    };
    if (
      VALID_MARKETS.includes(instrument.market) &&
      instrument.symbol &&
      positive(instrument.price) &&
      instrument.currency === MARKET_CURRENCY_MAP[instrument.market]
    ) {
      return { ok: true, instrument };
    }
    return { ok: false, status: 502, error: '解析回應格式無效。', rateLimited: false };
  }
  const error =
    isRecord(outcome.body) && typeof outcome.body.error === 'string'
      ? outcome.body.error
      : `標的解析失敗 (HTTP ${outcome.status})`;
  return { ok: false, status: outcome.status, error, rateLimited: outcome.status === 429 };
}

export function mergeLiveMarketSnapshot(
  previous: MarketSnapshot,
  incoming: LiveQuotesResponse,
): MarketSnapshot {
  const merged = new Map<string, Quote>();
  for (const q of previous.quotes) merged.set(quoteKey(q.market, q.symbol), q);
  for (const q of incoming.quotes) merged.set(quoteKey(q.market, q.symbol), q);

  const usd = positive(incoming.fx?.rates?.USD) ? incoming.fx!.rates.USD : previous.fx?.rates?.USD;
  const jpy = positive(incoming.fx?.rates?.JPY) ? incoming.fx!.rates.JPY : previous.fx?.rates?.JPY;
  const nextFx: FxRates | null =
    positive(usd) && positive(jpy)
      ? {
          base: 'TWD',
          rates: { TWD: 1, USD: usd, JPY: jpy },
          asOf: incoming.fx?.asOf ?? previous.fx?.asOf ?? '',
          source: incoming.fx?.source ?? previous.fx?.source ?? '',
        }
      : previous.fx;

  return {
    quotes: Array.from(merged.values()),
    fx: nextFx,
    // Intentional: latest-attempt errors wholesale replace previous errors.
    errors: incoming.errors,
  };
}

export function shouldRunAutoRefresh(input: AutoRefreshGuardInput): boolean {
  if (input.status !== 'online') return false;
  if (input.mode !== 'real') return false;
  if (input.visibilityState === 'hidden') return false;
  const intervalMs = input.intervalMs ?? AUTO_REFRESH_INTERVAL_MS;
  return input.nowMs - input.lastSyncAttemptMs >= intervalMs;
}

export function isDemoQuoteMutationBlocked(mode: 'real' | 'demo'): boolean {
  return mode === 'demo';
}
