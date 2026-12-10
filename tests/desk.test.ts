import { describe, expect, it } from 'vitest';
import {
  THREE_DAYS_MS,
  applyBatchManualQuotes,
  applyTradeExecution,
  buildDeskRows,
  computeDeskKpis,
  filterDeskRows,
  isDateStale,
  sortDeskRows,
} from '../src/lib/desk';
import {
  DEFAULT_MARKET_MINIMUM_SHARES,
  evaluatePortfolio,
  type FxRates,
  type MarketSnapshot,
  type PortfolioDocument,
} from '../src/lib/portfolio';

const FX_TODAY: FxRates = {
  base: 'TWD',
  rates: { TWD: 1, USD: 32, JPY: 0.22 },
  asOf: '2026-12-10',
  source: 'MANUAL FX',
};

const NOW_MS = Date.parse('2026-12-10T12:00:00+08:00');

describe('desk domain helpers', () => {
  it('checks staleness with Taipei +08:00 3-day threshold', () => {
    expect(isDateStale('2026-12-10', NOW_MS)).toBe(false);
    // Exactly 3 days ago from 2026-12-10T00:00:00+08:00 vs NOW_MS (12:00) is 3.5 days -> check boundary at 00:00
    const midnightMs = Date.parse('2026-12-10T00:00:00+08:00');
    expect(isDateStale('2026-12-07', midnightMs)).toBe(false);
    expect(midnightMs - Date.parse('2026-12-07T00:00:00+08:00')).toBe(THREE_DAYS_MS);
    expect(isDateStale('2026-12-06', midnightMs)).toBe(true);
    expect(isDateStale(undefined, NOW_MS)).toBe(true);
    expect(isDateStale('', NOW_MS)).toBe(true);
    expect(isDateStale('not-a-date', NOW_MS)).toBe(true);
  });

  it('builds and sorts actionable BUY/SELL rows before HOLD, then descending |differenceTwd|', () => {
    const doc: PortfolioDocument = {
      holdings: [
        // JP min lot = 100, price 3000 JPY = 660 TWD/sh -> 100 sh = 66,000 TWD.
        // Give it a 50,000 TWD drift so it stays HOLD even though |diff| > small actionable row!
        { market: 'JP', symbol: '7203', name: 'Toyota', averageCost: 2800, quantity: 100, targetWeightPct: 16.5 },
        // Small actionable TW row (min lot 1): diff around -20,000 TWD -> BUY
        { market: 'TW', symbol: '2330', name: 'TSMC', averageCost: 900, quantity: 100, targetWeightPct: 24 },
        // Larger actionable US row (min lot 1): diff around +50,000 TWD -> SELL
        { market: 'US', symbol: 'AAPL', name: 'Apple', averageCost: 150, quantity: 30, targetWeightPct: 20 },
        // Missing quote row
        { market: 'TW', symbol: '0050', name: 'ETF50', averageCost: 180, quantity: 100, targetWeightPct: 10 },
      ],
      cash: { TWD: 100000, USD: 0, JPY: 0 },
      targetCashWeightPct: 29.5,
    };

    const snapshot: MarketSnapshot = {
      quotes: [
        { market: 'JP', symbol: '7203', currency: 'JPY', price: 3000, asOf: '2026-12-10', source: '手動輸入' },
        { market: 'TW', symbol: '2330', currency: 'TWD', price: 1000, asOf: '2026-12-10', source: '手動輸入' },
        { market: 'US', symbol: 'AAPL', currency: 'USD', price: 200, asOf: '2026-12-01', source: '手動輸入' },
      ],
      fx: FX_TODAY,
      errors: [],
    };

    const valuation = evaluatePortfolio(doc, snapshot);
    const rows = sortDeskRows(buildDeskRows(valuation, DEFAULT_MARKET_MINIMUM_SHARES, NOW_MS));

    expect(rows).toHaveLength(4);
    expect(rows.find((r) => r.item.instrument.symbol === 'AAPL')?.isQuoteStale).toBe(true);
    expect(rows.find((r) => r.item.instrument.symbol === '0050')?.isQuoteStale).toBe(true);

    // Complete valuation verifies actionable BUY/SELL ordering before HOLD and descending |differenceTwd|
    const completeDoc: PortfolioDocument = {
      holdings: doc.holdings.slice(0, 3),
      cash: { TWD: 100000, USD: 0, JPY: 0 },
      targetCashWeightPct: 29.5,
    };
    const completeVal = evaluatePortfolio(completeDoc, snapshot);
    const completeRows = sortDeskRows(buildDeskRows(completeVal, DEFAULT_MARKET_MINIMUM_SHARES, NOW_MS));

    // Total assets: JP 66,000 + TW 100,000 + US 192,000 + Cash 100,000 = 458,000
    // JP target (16.5%) = 75,570 -> diff -9,570 (< 66,000 lot) => HOLD
    // TW target (24%) = 109,920 -> diff -9,920 => BUY 9
    // US target (20%) = 91,600 -> diff +100,400 => SELL 15
    expect(completeRows.map((r) => r.item.instrument.symbol)).toEqual(['AAPL', '2330', '7203']);
    expect(completeRows[0].action).toBe('SELL');
    expect(completeRows[0].isActionable).toBe(true);
    expect(completeRows[0].isQuoteStale).toBe(true);
    expect(completeRows[1].action).toBe('BUY');
    expect(completeRows[2].action).toBe('HOLD');
  });

  it('keeps HOLD row with larger |differenceTwd| below smaller actionable BUY/SELL row', () => {
    const doc: PortfolioDocument = {
      holdings: [
        // JP lot = 100 sh * 3000 JPY * 0.22 = 66,000 TWD per lot.
        // Current 66,000, Target 120,000 (60%) => diff -54,000 (< 1 lot => HOLD)
        { market: 'JP', symbol: '7203', name: 'Toyota', averageCost: 2800, quantity: 100, targetWeightPct: 60 },
        // TW lot = 1 sh * 1000 = 1,000 TWD.
        // Current 134,000, Target 80,000 (40%) => diff +54,000 (Wait: let's make TW diff smaller, e.g. 20,000)
        { market: 'TW', symbol: '2330', name: 'TSMC', averageCost: 900, quantity: 134, targetWeightPct: 40 },
      ],
      cash: { TWD: 0, USD: 0, JPY: 0 },
      targetCashWeightPct: 0,
    };
    // Total 200,000. Let's adjust TW targetWeightPct to 35% (70,000 -> diff +64,000) vs JP 45% (90,000 -> diff -24,000)?
    // Instead: JP 100 sh = 66,000, target 50% = 100,000 -> diff -34,000 (< 66,000 lot => HOLD).
    // TW 134 sh = 134,000, target 50% = 100,000 -> wait both 34,000. Use target 40% TW (80k -> diff 54k) and 50% JP (100k -> diff -34k).
    // Better: 3 holdings so JP HOLD diff (-50,000) > TW BUY diff (-20,000):
    const doc3: PortfolioDocument = {
      holdings: [
        { market: 'JP', symbol: '7203', name: 'Toyota', averageCost: 3000, quantity: 100, targetWeightPct: 58 }, // 66k vs 116k = -50k (HOLD)
        { market: 'TW', symbol: '2330', name: 'TSMC', averageCost: 1000, quantity: 10, targetWeightPct: 15 }, // 10k vs 30k = -20k (BUY)
        { market: 'US', symbol: 'AAPL', name: 'Apple', averageCost: 200, quantity: 19.375, targetWeightPct: 27 }, // 124k vs 54k = +70k (SELL)
      ],
      cash: { TWD: 0, USD: 0, JPY: 0 },
      targetCashWeightPct: 0,
    };
    const snapshot: MarketSnapshot = {
      quotes: [
        { market: 'JP', symbol: '7203', currency: 'JPY', price: 3000, asOf: '2026-12-10', source: '手動輸入' },
        { market: 'TW', symbol: '2330', currency: 'TWD', price: 1000, asOf: '2026-12-10', source: '手動輸入' },
        { market: 'US', symbol: 'AAPL', currency: 'USD', price: 200, asOf: '2026-12-10', source: '手動輸入' },
      ],
      fx: FX_TODAY,
      errors: [],
    };
    const val = evaluatePortfolio(doc3, snapshot);
    const sorted = sortDeskRows(buildDeskRows(val, DEFAULT_MARKET_MINIMUM_SHARES, NOW_MS));
    expect(sorted.map((r) => r.item.instrument.symbol)).toEqual(['AAPL', '2330', '7203']);
    expect(sorted[1].action).toBe('BUY');
    expect(sorted[2].action).toBe('HOLD');
  });

  it('filters TW including TWO and supports actionableOnly filter', () => {
    const doc: PortfolioDocument = {
      holdings: [
        { market: 'TW', symbol: '2330', name: 'TSMC', averageCost: 900, quantity: 100, targetWeightPct: 40 },
        { market: 'TWO', symbol: '6488', name: 'GlobalWafers', averageCost: 500, quantity: 100, targetWeightPct: 30 },
        { market: 'US', symbol: 'AAPL', name: 'Apple', averageCost: 200, quantity: 10, targetWeightPct: 30 },
      ],
      cash: { TWD: 0, USD: 0, JPY: 0 },
      targetCashWeightPct: 0,
    };
    const snapshot: MarketSnapshot = {
      quotes: [
        { market: 'TW', symbol: '2330', currency: 'TWD', price: 1000, asOf: '2026-12-10', source: '手動輸入' },
        { market: 'TWO', symbol: '6488', currency: 'TWD', price: 500, asOf: '2026-12-10', source: '手動輸入' },
        { market: 'US', symbol: 'AAPL', currency: 'USD', price: 200, asOf: '2026-12-10', source: '手動輸入' },
      ],
      fx: FX_TODAY,
      errors: [],
    };
    const val = evaluatePortfolio(doc, snapshot);
    const rows = buildDeskRows(val, DEFAULT_MARKET_MINIMUM_SHARES, NOW_MS);
    const twOnly = filterDeskRows(rows, 'TW', false);
    expect(twOnly.map((r) => r.item.instrument.market)).toEqual(['TW', 'TWO']);

    const actionable = filterDeskRows(rows, 'ALL', true);
    expect(actionable.every((r) => r.action === 'BUY' || r.action === 'SELL')).toBe(true);
  });

  it('computes KPI strip metrics accurately without double-counting cash', () => {
    const doc: PortfolioDocument = {
      holdings: [
        { market: 'TW', symbol: '2330', name: 'TSMC', averageCost: 800, quantity: 100, targetWeightPct: 80 },
      ],
      cash: { TWD: 20000, USD: 0, JPY: 0 },
      targetCashWeightPct: 20,
    };
    const snapshot: MarketSnapshot = {
      quotes: [{ market: 'TW', symbol: '2330', currency: 'TWD', price: 1000, asOf: '2026-12-01', source: '手動輸入' }],
      fx: null,
      errors: [],
    };
    const val = evaluatePortfolio(doc, snapshot);
    const rows = buildDeskRows(val, DEFAULT_MARKET_MINIMUM_SHARES, NOW_MS);
    const kpis = computeDeskKpis(val, rows, null, doc.cash, NOW_MS);

    expect(kpis.totalAssetsTwd).toBe(120000);
    expect(kpis.totalUnrealizedPlTwd).toBe(20000);
    expect(kpis.totalUnrealizedPlPct).toBeCloseTo(25, 5);
    expect(kpis.actualCashPct).toBeCloseTo((20000 / 120000) * 100, 5);
    expect(kpis.targetCashWeightPct).toBe(20);
    expect(kpis.staleQuoteCount).toBe(1);
    expect(kpis.fxStale).toBe(false); // TWD-only portfolio does not require FX

    // Foreign cash/assets with stale FX flags fxStale: true
    const foreignDoc: PortfolioDocument = {
      holdings: [{ market: 'US', symbol: 'AAPL', name: 'Apple', averageCost: 200, quantity: 10, targetWeightPct: 80 }],
      cash: { TWD: 0, USD: 100, JPY: 0 },
      targetCashWeightPct: 20,
    };
    const staleFx: FxRates = { ...FX_TODAY, asOf: '2026-12-01' };
    const foreignVal = evaluatePortfolio(foreignDoc, {
      quotes: [{ market: 'US', symbol: 'AAPL', currency: 'USD', price: 200, asOf: '2026-12-10', source: '手動輸入' }],
      fx: staleFx,
      errors: [],
    });
    const foreignRows = buildDeskRows(foreignVal, DEFAULT_MARKET_MINIMUM_SHARES, NOW_MS);
    const foreignKpis = computeDeskKpis(foreignVal, foreignRows, staleFx, foreignDoc.cash, NOW_MS);
    expect(foreignKpis.fxStale).toBe(true);
    expect(foreignKpis.staleQuoteCount).toBe(0);
  });

  it('executes buy/sell trades with weighted avg cost, oversell guard, and cash sync', () => {
    const baseDoc: PortfolioDocument = {
      holdings: [
        { market: 'TW', symbol: '2330', name: 'TSMC', averageCost: 800, quantity: 100, targetWeightPct: 80 },
        { market: 'US', symbol: 'AAPL', name: 'Apple', averageCost: 200, quantity: 0, targetWeightPct: 10 },
      ],
      cash: { TWD: 100000, USD: 1000, JPY: 0 },
      targetCashWeightPct: 10,
    };

    // Buy 100 @ 1000 -> weighted avg (100*800 + 100*1000)/200 = 900, cash 100000 - 100000 = 0
    const buyExact = applyTradeExecution({
      doc: baseDoc,
      holdingIndex: 0,
      side: 'buy',
      shares: 100,
      price: 1000,
      syncCash: true,
    });
    expect(buyExact.ok).toBe(true);
    if (buyExact.ok) {
      expect(buyExact.nextQuantity).toBe(200);
      expect(buyExact.nextAverageCost).toBe(900);
      expect(buyExact.doc.cash.TWD).toBe(0);
      expect(buyExact.cashDelta).toBe(-100000);
    }

    // Buy from 0 quantity sets averageCost = buyPrice
    const buyFromZero = applyTradeExecution({
      doc: baseDoc,
      holdingIndex: 1,
      side: 'buy',
      shares: 2,
      price: 225,
      syncCash: true,
    });
    expect(buyFromZero.ok).toBe(true);
    if (buyFromZero.ok) {
      expect(buyFromZero.nextQuantity).toBe(2);
      expect(buyFromZero.nextAverageCost).toBe(225);
      expect(buyFromZero.doc.cash.USD).toBe(550);
    }

    // Reject insufficient cash without mutating doc
    const buyNoCash = applyTradeExecution({
      doc: baseDoc,
      holdingIndex: 0,
      side: 'buy',
      shares: 200,
      price: 1000,
      syncCash: true,
    });
    expect(buyNoCash.ok).toBe(false);
    expect(baseDoc.holdings[0].quantity).toBe(100);
    expect(baseDoc.cash.TWD).toBe(100000);

    // Sell preserves averageCost and credits cash; 100% sell leaves quantity 0
    const sellAll = applyTradeExecution({
      doc: baseDoc,
      holdingIndex: 0,
      side: 'sell',
      shares: 100,
      price: 950,
      syncCash: true,
    });
    expect(sellAll.ok).toBe(true);
    if (sellAll.ok) {
      expect(sellAll.nextQuantity).toBe(0);
      expect(sellAll.nextAverageCost).toBe(800);
      expect(sellAll.doc.cash.TWD).toBe(195000);
      expect(sellAll.cashDelta).toBe(95000);
    }

    // Reject oversell without mutating doc
    const oversell = applyTradeExecution({
      doc: baseDoc,
      holdingIndex: 0,
      side: 'sell',
      shares: 101,
      price: 950,
      syncCash: false,
    });
    expect(oversell.ok).toBe(false);
    expect(baseDoc.holdings[0].quantity).toBe(100);
  });

  it('applies batch manual quotes atomically and preserves longTermTargetPrice', () => {
    const doc: PortfolioDocument = {
      holdings: [
        {
          market: 'TW',
          symbol: '2330',
          name: 'TSMC',
          averageCost: 800,
          quantity: 100,
          targetWeightPct: 50,
          longTermTargetPrice: 1200,
        },
        {
          market: 'US',
          symbol: 'AAPL',
          name: 'Apple',
          averageCost: 190,
          quantity: 10,
          targetWeightPct: 50,
        },
      ],
      cash: { TWD: 0, USD: 0, JPY: 0 },
      targetCashWeightPct: 0,
    };

    const okRes = applyBatchManualQuotes(
      doc,
      [
        { holdingIndex: 0, price: 1050 },
        { holdingIndex: 1, price: 230 },
      ],
      '2026-12-10'
    );
    expect(okRes.ok).toBe(true);
    if (okRes.ok) {
      expect(okRes.updatedCount).toBe(2);
      expect(okRes.doc.holdings[0].manualPriceOverride?.price).toBe(1050);
      expect(okRes.doc.holdings[0].manualPriceOverride?.asOf).toBe('2026-12-10');
      expect(okRes.doc.holdings[0].longTermTargetPrice).toBe(1200);
      expect(okRes.doc.holdings[1].manualPriceOverride?.price).toBe(230);
    }

    // Reject invalid price atomically without partial mutation
    const badPrice = applyBatchManualQuotes(
      doc,
      [
        { holdingIndex: 0, price: 1100 },
        { holdingIndex: 1, price: -5 },
      ],
      '2026-12-10'
    );
    expect(badPrice.ok).toBe(false);
    expect(doc.holdings[0].manualPriceOverride).toBeUndefined();

    // Reject invalid date atomically
    const badDate = applyBatchManualQuotes(doc, [{ holdingIndex: 0, price: 1100 }], '2026-99-99');
    expect(badDate.ok).toBe(false);
  });
});
