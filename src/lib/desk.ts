// Pure swing-trader domain engine — zero DOM dependencies, directly Vitest testable.
// Does not touch src/lib/portfolio.ts schema.

import {
  MARKET_CURRENCY_MAP,
  createManualQuote,
  recommendWholeShareTrade,
  type WholeShareAction,
  validatePortfolioDocument,
  type Currency,
  type FxRates,
  type HoldingValuation,
  type MarketMinimumShares,
  type PortfolioDocument,
  type PortfolioValuation,
} from './portfolio';

export const THREE_DAYS_MS = 3 * 24 * 60 * 60 * 1000;

export function isDateStale(
  asOf?: string,
  nowMs = Date.now(),
  maxAgeDays = 3
): boolean {
  if (!asOf || !asOf.trim()) return true;
  const trimmed = asOf.trim();
  const parsedMs = /^\d{4}-\d{2}-\d{2}$/.test(trimmed)
    ? Date.parse(`${trimmed}T00:00:00+08:00`)
    : Date.parse(trimmed);
  if (!Number.isFinite(parsedMs)) return true;
  return nowMs - parsedMs > maxAgeDays * 24 * 60 * 60 * 1000;
}

export type DeskMarketFilter = 'ALL' | 'TW' | 'US' | 'JP';

export type DeskAction = 'BUY' | 'SELL' | 'HOLD';

export interface DeskRow {
  item: HoldingValuation;
  originalIndex: number;
  minimumShares: number;
  trade: WholeShareAction | null;
  action: DeskAction;
  actionShares: number;
  isQuoteStale: boolean;
  isActionable: boolean;
}

export interface DeskKpis {
  totalAssetsTwd: number;
  totalUnrealizedPlTwd: number;
  totalUnrealizedPlPct: number | undefined;
  actionableCount: number;
  totalAbsDriftTwd: number;
  actualCashPct: number | undefined;
  targetCashWeightPct: number;
  staleQuoteCount: number;
  fxStale: boolean;
}

export interface TradeExecutionInput {
  doc: PortfolioDocument;
  holdingIndex: number;
  side: 'buy' | 'sell';
  shares: number;
  price: number;
  syncCash: boolean;
}

export type TradeExecutionResult =
  | {
      ok: true;
      doc: PortfolioDocument;
      nextQuantity: number;
      nextAverageCost: number;
      currency: Currency;
      cashDelta: number;
    }
  | { ok: false; error: string };

export interface BatchQuoteUpdate {
  holdingIndex: number;
  price: number;
}

export type BatchQuoteResult =
  | { ok: true; doc: PortfolioDocument; updatedCount: number }
  | { ok: false; error: string };

const MARKET_CURRENCY: Record<string, Currency> = {
  TW: 'TWD',
  TWO: 'TWD',
  US: 'USD',
  JP: 'JPY',
};

export function buildDeskRows(
  valuation: PortfolioValuation,
  marketMinimumShares: MarketMinimumShares,
  nowMs = Date.now()
): DeskRow[] {
  return valuation.holdings.map((item, originalIndex) => {
    const market = item.instrument.market;
    const minimumShares = marketMinimumShares[market as keyof MarketMinimumShares] ?? 1;
    const trade = recommendWholeShareTrade(item.differenceNative, item.quote?.price, minimumShares);
    const actionShares = trade?.shares ?? 0;

    let action: DeskAction = 'HOLD';
    if (trade && trade.shares > 0) {
      if (item.differenceTwd !== undefined && item.differenceTwd < 0) action = 'BUY';
      else if (item.differenceTwd !== undefined && item.differenceTwd > 0) action = 'SELL';
    }

    const quote = item.quote;
    const isQuoteStale = item.instrument.quantity > 0 && (!quote || isDateStale(quote.asOf, nowMs));

    return {
      item,
      originalIndex,
      minimumShares,
      trade,
      action,
      actionShares,
      isQuoteStale,
      isActionable: action !== 'HOLD',
    } as DeskRow;
  });
}

export function sortDeskRows(rows: DeskRow[]): DeskRow[] {
  return [...rows].sort((a, b) => {
    // Actionable before HOLD.
    if (a.isActionable && !b.isActionable) return -1;
    if (!a.isActionable && b.isActionable) return 1;
    // Descending |differenceTwd|, keeping missing-quote (undefined) rows after valued rows.
    const diffA = a.item.differenceTwd !== undefined ? Math.abs(a.item.differenceTwd) : -1;
    const diffB = b.item.differenceTwd !== undefined ? Math.abs(b.item.differenceTwd) : -1;
    if (diffB !== diffA) return diffB - diffA;
    // Ascending originalIndex.
    return a.originalIndex - b.originalIndex;
  });
}

export function filterDeskRows(
  rows: DeskRow[],
  marketFilter: DeskMarketFilter,
  actionableOnly: boolean
): DeskRow[] {
  let result = rows;
  if (marketFilter !== 'ALL') {
    result = result.filter((row) => {
      const market = row.item.instrument.market;
      if (marketFilter === 'TW') return market === 'TW' || market === 'TWO';
      return market === marketFilter;
    });
  }
  if (actionableOnly) {
    result = result.filter((row) => row.isActionable);
  }
  return result;
}

export function computeDeskKpis(
  valuation: PortfolioValuation,
  rows: DeskRow[],
  fx: FxRates | null,
  cash: PortfolioDocument['cash'],
  nowMs = Date.now()
): DeskKpis {
  const totalAssetsTwd = valuation.totalAssetsTwd ?? 0;
  const totalUnrealizedPlTwd = valuation.totalUnrealizedPlTwd ?? 0;
  const totalCostBasisTwd = valuation.totalCostBasisTwd ?? 0;
  const totalUnrealizedPlPct =
    totalCostBasisTwd > 0 && valuation.totalUnrealizedPlTwd !== undefined
      ? (totalUnrealizedPlTwd / totalCostBasisTwd) * 100
      : undefined;
  const actionableCount = rows.filter((row) => row.isActionable).length;
  const totalAbsDriftTwd = rows.reduce((sum, row) => sum + Math.abs(row.item.differenceTwd ?? 0), 0);
  const actualCashPct =
    valuation.totalAssetsTwd !== undefined &&
    valuation.totalAssetsTwd > 0 &&
    valuation.totalCashTwd !== undefined
      ? (valuation.totalCashTwd / valuation.totalAssetsTwd) * 100
      : undefined;
  const targetCashWeightPct = valuation.cashTargetWeightPct ?? 0;
  const staleQuoteCount = rows.filter((row) => row.isQuoteStale).length;

  const needsFx =
    rows.some((row) => row.item.instrument.market === 'US' || row.item.instrument.market === 'JP') ||
    cash.USD > 0 ||
    cash.JPY > 0;
  const fxStale = needsFx && (!fx || isDateStale(fx.asOf, nowMs));

  return {
    totalAssetsTwd,
    totalUnrealizedPlTwd,
    totalUnrealizedPlPct,
    actionableCount,
    totalAbsDriftTwd,
    actualCashPct,
    targetCashWeightPct,
    staleQuoteCount,
    fxStale,
  };
}

export function applyTradeExecution(input: TradeExecutionInput): TradeExecutionResult {
  const { doc, holdingIndex, side, shares, price, syncCash } = input;

  if (holdingIndex < 0 || holdingIndex >= doc.holdings.length) {
    return { ok: false, error: '持股索引超出範圍' };
  }
  if (!Number.isFinite(shares) || shares <= 0) {
    return { ok: false, error: '股數必須為大於零的有限數字' };
  }
  if (!Number.isFinite(price) || price <= 0) {
    return { ok: false, error: '價格必須為大於零的有限數字' };
  }

  const holding = doc.holdings[holdingIndex];
  const market = holding.market;
  const currency: Currency = MARKET_CURRENCY_MAP[market] ?? MARKET_CURRENCY[market] ?? 'TWD';

  if (side === 'sell' && shares > holding.quantity) {
    return { ok: false, error: '賣出股數不可超過目前持有股數。' };
  }

  const notional = shares * price;
  const currentCash = doc.cash[currency] ?? 0;

  if (side === 'buy' && syncCash) {
    if (currentCash + 1e-9 < notional) {
      return {
        ok: false,
        error: '對應幣別現金不足，請先補充現金或取消勾選「同步調整現金」。',
      };
    }
  }

  let nextQuantity: number;
  let nextAverageCost: number;

  if (side === 'buy') {
    if (holding.quantity === 0) {
      nextQuantity = shares;
      nextAverageCost = price;
    } else {
      nextQuantity = holding.quantity + shares;
      nextAverageCost = (holding.quantity * holding.averageCost + shares * price) / nextQuantity;
    }
  } else {
    nextQuantity = Math.max(holding.quantity - shares, 0);
    if (Math.abs(nextQuantity) < 1e-9) nextQuantity = 0;
    nextAverageCost = holding.averageCost;
  }

  let nextCashMap = doc.cash;
  let cashDelta = 0;
  if (syncCash) {
    const rawNextCash = side === 'buy' ? currentCash - notional : currentCash + notional;
    const clampedNextCash = Math.abs(rawNextCash) < 1e-9 ? 0 : Math.max(rawNextCash, 0);
    nextCashMap = { ...doc.cash, [currency]: clampedNextCash };
    cashDelta = clampedNextCash - currentCash;
  }

  const nextDoc: PortfolioDocument = {
    ...doc,
    holdings: doc.holdings.map((h, i) =>
      i === holdingIndex ? { ...holding, quantity: nextQuantity, averageCost: nextAverageCost } : h
    ),
    cash: nextCashMap,
  };

  const validateErrors = validatePortfolioDocument(nextDoc);
  if (validateErrors.length > 0) {
    return { ok: false, error: validateErrors.join('；') };
  }

  return { ok: true, doc: nextDoc, nextQuantity, nextAverageCost, currency, cashDelta };
}

export function applyBatchManualQuotes(
  doc: PortfolioDocument,
  updates: BatchQuoteUpdate[],
  asOf: string
): BatchQuoteResult {
  const trimmedAsOf = asOf.trim();
  if (!createManualQuote('TW', 'CHECK', 1, trimmedAsOf)) {
    return { ok: false, error: '請輸入有效的 YYYY-MM-DD 報價日期。' };
  }

  const updateMap = new Map<number, number>();
  for (const update of updates) {
    if (!Number.isInteger(update.holdingIndex) || update.holdingIndex < 0 || update.holdingIndex >= doc.holdings.length) {
      return { ok: false, error: `持股索引超出範圍: ${update.holdingIndex}` };
    }
    if (!Number.isFinite(update.price) || update.price <= 0) {
      return { ok: false, error: `價格必須為大於零的有限數字: ${update.price}` };
    }
    updateMap.set(update.holdingIndex, update.price);
  }

  const newHoldings = doc.holdings.map((h, i) => {
    const price = updateMap.get(i);
    if (price === undefined) return h;
    const quote = createManualQuote(h.market, h.symbol, price, trimmedAsOf);
    if (!quote) return h;
    return { ...h, manualPriceOverride: quote };
  });

  const nextDoc: PortfolioDocument = { ...doc, holdings: newHoldings };
  const validateErrors = validatePortfolioDocument(nextDoc);
  if (validateErrors.length > 0) {
    return { ok: false, error: validateErrors.join('；') };
  }

  return { ok: true, doc: nextDoc, updatedCount: updateMap.size };
}
