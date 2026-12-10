import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import BatchQuotePanel from '../src/components/BatchQuotePanel';
import DeskView from '../src/components/DeskView';
import PositionDrawer from '../src/components/PositionDrawer';
import RebalanceView from '../src/components/RebalanceView';
import Toast from '../src/components/Toast';
import TopNav from '../src/components/TopNav';
import VaultView, { isFxStale } from '../src/components/VaultView';
import { taipeiDate, type DailySnapshot } from '../src/lib/history';
import {
  DEFAULT_MARKET_MINIMUM_SHARES,
  evaluatePortfolio,
  type MarketSnapshot,
  type PortfolioDocument,
} from '../src/lib/portfolio';
import { FLUTED_GLASS_PRESET } from '../src/lib/webglFlutedGlass';

const sampleDoc: PortfolioDocument = {
  holdings: [
    {
      market: 'TW',
      symbol: '2330',
      name: '台積電',
      averageCost: 880,
      quantity: 2000,
      targetWeightPct: 40,
      longTermTargetPrice: 1250,
    },
    { market: 'US', symbol: 'AAPL', name: 'Apple Inc.', averageCost: 195, quantity: 50, targetWeightPct: 30 },
    { market: 'JP', symbol: '7203', name: 'Toyota Motor', averageCost: 2850, quantity: 200, targetWeightPct: 20 },
  ],
  cash: { TWD: 150000, USD: 1000, JPY: 50000 },
  targetCashWeightPct: 10,
};

const sampleSnapshot: MarketSnapshot = {
  quotes: [
    { market: 'TW', symbol: '2330', currency: 'TWD', price: 1000, asOf: '2024-01-01', source: '手動輸入' },
    { market: 'US', symbol: 'AAPL', currency: 'USD', price: 200, asOf: taipeiDate(), source: '手動輸入' },
    { market: 'JP', symbol: '7203', currency: 'JPY', price: 3000, asOf: taipeiDate(), source: '手動輸入' },
  ],
  fx: {
    base: 'TWD',
    rates: { TWD: 1, USD: 32, JPY: 0.22 },
    asOf: taipeiDate(),
    source: 'MANUAL FX',
  },
  errors: [],
};

describe('ATELIER KŌ × Swing-Trader Decision-First UX contract', () => {
  it('locks all 11 parameters of FLUTED_GLASS_PRESET', () => {
    expect(FLUTED_GLASS_PRESET).toEqual({
      ribFreq: 220,
      ribWarp: 2.15,
      driftSpeed: 0.2,
      contactRadius: 0.9,
      openRate: 0.45,
      recoveryRate: 0.004,
      recoveryIrreg: 1.8,
      refraction: 0.005,
      frostBlur: 0.002,
      chroma: 0.0025,
      frostVeil: 0.28,
    });
  });

  it('renders TopNav 3 routes, mode toggle, P&L color toggle, paper-stock labels, and Toast', () => {
    const noop = () => {};
    const cottonHtml = renderToStaticMarkup(
      createElement(TopNav, {
        activeRoute: 'desk',
        paperStock: 'cotton',
        mode: 'real',
        pnlColorMode: 'tw',
        onNavigate: noop,
        onBrandClick: noop,
        onToggleStock: noop,
        onToggleMode: noop,
        onTogglePnlMode: noop,
      }),
    );
    expect(cottonHtml).toContain('FOLIO: COTTON');
    expect(cottonHtml).toContain('DESK');
    expect(cottonHtml).toContain('LEDGER');
    expect(cottonHtml).toContain('VAULT');
    expect(cottonHtml).toContain('LOCAL');
    expect(cottonHtml).toContain('P&amp;L: TW');
    expect(cottonHtml).toContain('href="https://github.com/ricky5932TW/portfolio-compass"');
    expect(cottonHtml).toContain('target="_blank"');
    expect(cottonHtml).toContain('rel="noopener noreferrer"');
    expect(cottonHtml).toContain('nav-github-link');
    expect(cottonHtml).toContain('GitHub');

    const sumiDemoHtml = renderToStaticMarkup(
      createElement(TopNav, {
        activeRoute: 'ledger',
        paperStock: 'sumi',
        mode: 'demo',
        pnlColorMode: 'intl',
        onNavigate: noop,
        onBrandClick: noop,
        onToggleStock: noop,
        onToggleMode: noop,
        onTogglePnlMode: noop,
      }),
    );
    expect(sumiDemoHtml).toContain('FOLIO: SUMI');
    expect(sumiDemoHtml).toContain('DEMO');
    expect(sumiDemoHtml).toContain('P&amp;L: INTL');
    expect(sumiDemoHtml).toContain('href="https://github.com/ricky5932TW/portfolio-compass"');

    const toastHtml = renderToStaticMarkup(
      createElement(Toast, { message: 'MANUAL FX SAVED', visible: true }),
    );
    expect(toastHtml).toContain('MANUAL FX SAVED');
    expect(toastHtml).toContain('toast show');
  });

  it('renders DeskView KPI strip, 4-col decision table without thumb-flute-veil, stale badges, Demo banner, and empty CTA', () => {
    const valuation = evaluatePortfolio(sampleDoc, sampleSnapshot);
    const noop = () => {};
    const demoHtml = renderToStaticMarkup(
      createElement(DeskView, {
        valuation,
        cash: sampleDoc.cash,
        fx: sampleSnapshot.fx,
        marketMinimumShares: DEFAULT_MARKET_MINIMUM_SHARES,
        mode: 'demo',
        onSelectHolding: noop,
        onOpenBatchQuotes: noop,
        onOpenVaultFx: noop,
        onOpenVault: noop,
        onSwitchToLocal: noop,
      }),
    );
    expect(demoHtml).toContain('kpi-strip');
    expect(demoHtml).toContain('TOTAL ASSETS');
    expect(demoHtml).toContain('REBALANCE QUEUE');
    expect(demoHtml).toContain('CASH LEVEL');
    expect(demoHtml).toContain('DATA FRESHNESS');
    expect(demoHtml).toContain('ACTIONABLE ONLY');
    expect(demoHtml).toContain('BATCH QUOTES');
    expect(demoHtml).toContain('Instrument');
    expect(demoHtml).toContain('Whole-Share Action');
    expect(demoHtml).toContain('STALE &gt;3D');
    expect(demoHtml).toContain('SWITCH TO LOCAL');
    expect(demoHtml).not.toContain('thumb-flute-veil');

    const emptyDoc: PortfolioDocument = { holdings: [], cash: { TWD: 0, USD: 0, JPY: 0 }, targetCashWeightPct: 0 };
    const emptyValuation = evaluatePortfolio(emptyDoc, sampleSnapshot);
    const emptyHtml = renderToStaticMarkup(
      createElement(DeskView, {
        valuation: emptyValuation,
        cash: emptyDoc.cash,
        fx: sampleSnapshot.fx,
        marketMinimumShares: DEFAULT_MARKET_MINIMUM_SHARES,
        mode: 'real',
        onSelectHolding: noop,
        onOpenBatchQuotes: noop,
        onOpenVaultFx: noop,
        onOpenVault: noop,
        onSwitchToLocal: noop,
      }),
    );
    expect(emptyHtml).toContain('OPEN VAULT TO ADD HOLDING');
  });

  it('renders PositionDrawer swing-trader metrics, Quick Quote, Trade Logger, Demo lock, and BatchQuotePanel', () => {
    const valuation = evaluatePortfolio(sampleDoc, sampleSnapshot);
    const noop = () => {};
    const drawerRealHtml = renderToStaticMarkup(
      createElement(PositionDrawer, {
        holding: valuation.holdings[0],
        holdingIndex: 0,
        isOpen: true,
        minimumShares: 1,
        mode: 'real',
        defaultAsOf: taipeiDate(),
        availableCash: 150000,
        onClose: noop,
        onSwitchToLocal: noop,
        onQuickQuote: () => null,
        onExecuteTrade: () => null,
        onUpdateHolding: () => null,
        onDeleteHolding: noop,
      }),
    );
    expect(drawerRealHtml).toContain('AVERAGE COST');
    expect(drawerRealHtml).toContain('LONG-TERM TARGET PRICE');
    expect(drawerRealHtml).toContain('GAP FROM CURRENT PRICE');
    expect(drawerRealHtml).toContain('25.0%'); // (1250 / 1000 - 1) * 100
    expect(drawerRealHtml).toContain('QUICK QUOTE');
    expect(drawerRealHtml).toContain('QUICK TRADE LOGGER');
    expect(drawerRealHtml).toContain('RECORD BUY');

    const drawerDemoHtml = renderToStaticMarkup(
      createElement(PositionDrawer, {
        holding: valuation.holdings[0],
        holdingIndex: 0,
        isOpen: true,
        minimumShares: 1,
        mode: 'demo',
        defaultAsOf: taipeiDate(),
        availableCash: 150000,
        onClose: noop,
        onSwitchToLocal: noop,
        onQuickQuote: () => null,
        onExecuteTrade: () => null,
        onUpdateHolding: () => null,
        onDeleteHolding: noop,
      }),
    );
    expect(drawerDemoHtml).toContain('SWITCH TO LOCAL');
    expect(drawerDemoHtml).toContain('disabled=""');

    const batchHtml = renderToStaticMarkup(
      createElement(BatchQuotePanel, {
        isOpen: true,
        holdings: valuation.holdings,
        mode: 'real',
        defaultAsOf: taipeiDate(),
        onClose: noop,
        onSwitchToLocal: noop,
        onApplyBatchQuotes: () => null,
      }),
    );
    expect(batchHtml).toContain('AS OF DATE');
    expect(batchHtml).toContain('2330');
    expect(batchHtml).toContain('AAPL');
    expect(batchHtml).toContain('7203');
  });

  it('sorts RebalanceView (LEDGER) by descending absolute drift and separates BUY / SELL', () => {
    const rbDoc: PortfolioDocument = {
      holdings: [
        { market: 'TW', symbol: 'OVR', name: 'OverAllocated', averageCost: 100, quantity: 600, targetWeightPct: 20 },
        { market: 'TW', symbol: 'UND', name: 'UnderAllocated', averageCost: 100, quantity: 100, targetWeightPct: 80 },
      ],
      cash: { TWD: 0, USD: 0, JPY: 0 },
      targetCashWeightPct: 0,
    };
    const rbSnapshot: MarketSnapshot = {
      quotes: [
        { market: 'TW', symbol: 'OVR', currency: 'TWD', price: 100, asOf: '2026-12-09', source: '手動輸入' },
        { market: 'TW', symbol: 'UND', currency: 'TWD', price: 100, asOf: '2026-12-09', source: '手動輸入' },
      ],
      fx: { base: 'TWD', rates: { TWD: 1, USD: 32, JPY: 0.22 }, asOf: taipeiDate(), source: 'MANUAL FX' },
      errors: [],
    };
    const rbVal = evaluatePortfolio(rbDoc, rbSnapshot);
    expect(rbVal.holdings[0].differenceTwd).toBeGreaterThan(0);
    expect(rbVal.holdings[1].differenceTwd).toBeLessThan(0);

    const sortedDoc: PortfolioDocument = {
      holdings: [
        { market: 'TW', symbol: 'MID', name: 'SmallDrift', averageCost: 100, quantity: 250, targetWeightPct: 20 },
        { market: 'TW', symbol: 'BIG', name: 'LargeSell', averageCost: 100, quantity: 700, targetWeightPct: 20 },
        { market: 'TW', symbol: 'LOW', name: 'MediumBuy', averageCost: 100, quantity: 50, targetWeightPct: 60 },
      ],
      cash: { TWD: 0, USD: 0, JPY: 0 },
      targetCashWeightPct: 0,
    };
    const sortedSnap: MarketSnapshot = {
      quotes: [
        { market: 'TW', symbol: 'MID', currency: 'TWD', price: 100, asOf: '2026-12-09', source: '手動輸入' },
        { market: 'TW', symbol: 'BIG', currency: 'TWD', price: 100, asOf: '2026-12-09', source: '手動輸入' },
        { market: 'TW', symbol: 'LOW', currency: 'TWD', price: 100, asOf: '2026-12-09', source: '手動輸入' },
      ],
      fx: rbSnapshot.fx,
      errors: [],
    };
    const sortedVal = evaluatePortfolio(sortedDoc, sortedSnap);

    const sampleHistory: DailySnapshot[] = [
      {
        date: '2026-12-08',
        totalAssetsTwd: 95000,
        allocations: [
          { key: 'holding:TW:BIG', label: 'LargeSell', kind: 'holding', valueTwd: 65000, weightPct: 68.4 },
        ],
      },
    ];

    const rebalanceHtml = renderToStaticMarkup(
      createElement(RebalanceView, {
        valuation: sortedVal,
        marketMinimumShares: DEFAULT_MARKET_MINIMUM_SHARES,
        history: sampleHistory,
        onSelectHolding: () => {},
      }),
    );

    expect(rebalanceHtml).toContain('LEDGER // 02');
    expect(rebalanceHtml).toContain('BUY');
    expect(rebalanceHtml).toContain('SELL');
    expect(rebalanceHtml).toContain('2026-12-08');
    expect(rebalanceHtml.indexOf('MediumBuy')).toBeLessThan(rebalanceHtml.indexOf('LargeSell'));
    expect(rebalanceHtml.indexOf('LargeSell')).toBeLessThan(rebalanceHtml.indexOf('SmallDrift'));
  });

  it('renders MANUAL FX source labels and flags FX rates older than 3 days in VaultView', () => {
    const today = taipeiDate();
    expect(isFxStale(today)).toBe(false);
    expect(isFxStale('2020-01-01')).toBe(true);

    const freshHtml = renderToStaticMarkup(
      createElement(VaultView, {
        mode: 'real',
        doc: sampleDoc,
        fx: { base: 'TWD', rates: { TWD: 1, USD: 32.15, JPY: 0.215 }, asOf: today, source: 'MANUAL FX' },
        defaultAsOf: today,
        onSaveManualFx: () => null,
        onAddHolding: () => null,
        onSaveCash: () => null,
        onToggleMode: () => {},
        onExportJson: () => {},
        onImportJson: () => {},
        onClearLocalData: () => {},
      }),
    );
    expect(freshHtml).toContain('MANUAL FX');
    expect(freshHtml).not.toContain('STALE &gt; 3 DAYS');

    const staleHtml = renderToStaticMarkup(
      createElement(VaultView, {
        mode: 'real',
        doc: sampleDoc,
        fx: { base: 'TWD', rates: { TWD: 1, USD: 32.15, JPY: 0.215 }, asOf: '2025-01-01', source: 'MANUAL FX' },
        defaultAsOf: today,
        onSaveManualFx: () => null,
        onAddHolding: () => null,
        onSaveCash: () => null,
        onToggleMode: () => {},
        onExportJson: () => {},
        onImportJson: () => {},
        onClearLocalData: () => {},
      }),
    );
    expect(staleHtml).toContain('MANUAL FX');
    expect(staleHtml).toContain('STALE &gt; 3 DAYS');
  });

  it('Phase 6: DeskView online shows LIVE pill + refresh, 429 variant, demo isolation, offline retry', () => {
    const valuation = evaluatePortfolio(sampleDoc, sampleSnapshot);
    const noop = () => {};

    const onlineHtml = renderToStaticMarkup(
      createElement(DeskView, {
        valuation,
        cash: sampleDoc.cash,
        fx: sampleSnapshot.fx,
        marketMinimumShares: DEFAULT_MARKET_MINIMUM_SHARES,
        mode: 'real',
        onSelectHolding: noop,
        onOpenBatchQuotes: noop,
        onOpenVaultFx: noop,
        onOpenVault: noop,
        onSwitchToLocal: noop,
        quoteServiceOnline: true,
        lastQuoteSyncAt: '2026-12-10T05:30:00.000Z',
        onRefreshQuotes: noop,
      }),
    );
    expect(onlineHtml).toContain('LIVE · 10M AUTO');
    expect(onlineHtml).toContain('一鍵更新');
    expect(onlineHtml).toContain('手動覆寫');
    expect(onlineHtml).toContain('13:30'); // Asia/Taipei conversion of 05:30Z (formatSyncTime lock)
    expect(onlineHtml).not.toContain('BATCH QUOTES');

    const limitedHtml = renderToStaticMarkup(
      createElement(DeskView, {
        valuation,
        cash: sampleDoc.cash,
        fx: sampleSnapshot.fx,
        marketMinimumShares: DEFAULT_MARKET_MINIMUM_SHARES,
        mode: 'real',
        onSelectHolding: noop,
        onOpenBatchQuotes: noop,
        onOpenVaultFx: noop,
        onOpenVault: noop,
        onSwitchToLocal: noop,
        quoteServiceOnline: true,
        quoteRateLimited: true,
        onRefreshQuotes: noop,
      }),
    );
    expect(limitedHtml).toContain('429 RATE LIMITED');

    const demoOnlineHtml = renderToStaticMarkup(
      createElement(DeskView, {
        valuation,
        cash: sampleDoc.cash,
        fx: sampleSnapshot.fx,
        marketMinimumShares: DEFAULT_MARKET_MINIMUM_SHARES,
        mode: 'demo',
        onSelectHolding: noop,
        onOpenBatchQuotes: noop,
        onOpenVaultFx: noop,
        onOpenVault: noop,
        onSwitchToLocal: noop,
        quoteServiceOnline: true,
        onRefreshQuotes: noop,
      }),
    );
    expect(demoOnlineHtml).toContain('BATCH QUOTES');
    expect(demoOnlineHtml).toContain('SWITCH TO LOCAL');

    const offlineRetryHtml = renderToStaticMarkup(
      createElement(DeskView, {
        valuation,
        cash: sampleDoc.cash,
        fx: sampleSnapshot.fx,
        marketMinimumShares: DEFAULT_MARKET_MINIMUM_SHARES,
        mode: 'real',
        onSelectHolding: noop,
        onOpenBatchQuotes: noop,
        onOpenVaultFx: noop,
        onOpenVault: noop,
        onSwitchToLocal: noop,
        onRefreshQuotes: noop,
      }),
    );
    expect(offlineRetryHtml).toContain('BATCH QUOTES');
    expect(offlineRetryHtml).toContain('OFFLINE · LOCAL CACHE');
    expect(offlineRetryHtml).toContain('重試連線');
  });

  it('Phase 6: VaultView online read-only FX grid, override disclosure, pure live source label', () => {
    const today = taipeiDate();
    const noop = () => {};
    const liveFx = {
      base: 'TWD' as const,
      rates: { TWD: 1, USD: 32.15, JPY: 0.215 },
      asOf: today,
      source: 'K棒即時匯率 (Yahoo)',
    };

    const overrideHtml = renderToStaticMarkup(
      createElement(VaultView, {
        mode: 'real',
        doc: sampleDoc,
        fx: liveFx,
        defaultAsOf: today,
        onSaveManualFx: () => null,
        onAddHolding: () => null,
        onSaveCash: () => null,
        onToggleMode: () => {},
        onExportJson: () => {},
        onImportJson: () => {},
        onClearLocalData: () => {},
        quoteServiceOnline: true,
        hasManualFxOverride: true,
        onRefreshQuotes: noop,
        onClearManualFx: noop,
        onResolveSymbol: async () => ({ ok: false, status: 404, error: 'not found', rateLimited: false }),
      }),
    );
    expect(overrideHtml).toContain('fx-readonly-grid');
    expect(overrideHtml).toContain('手動覆寫匯率');
    expect(overrideHtml).toContain('恢復即時匯率');
    expect(overrideHtml).toContain('自動解析');
    expect(overrideHtml).not.toContain('SAVE MANUAL FX'); // disclosure collapsed by initial state

    const pureSourceHtml = renderToStaticMarkup(
      createElement(VaultView, {
        mode: 'real',
        doc: sampleDoc,
        fx: liveFx,
        defaultAsOf: today,
        onSaveManualFx: () => null,
        onAddHolding: () => null,
        onSaveCash: () => null,
        onToggleMode: () => {},
        onExportJson: () => {},
        onImportJson: () => {},
        onClearLocalData: () => {},
        quoteServiceOnline: true,
        onRefreshQuotes: noop,
        onClearManualFx: noop,
        onResolveSymbol: async () => ({ ok: false, status: 404, error: 'not found', rateLimited: false }),
      }),
    );
    expect(pureSourceHtml).toContain('K棒即時匯率 (Yahoo)');
    expect(pureSourceHtml).not.toContain('MANUAL FX ·');
  });

  it('Phase 6: PositionDrawer online collapses quick quote behind override disclosure', () => {
    const overrideDoc: PortfolioDocument = {
      holdings: [
        {
          ...sampleDoc.holdings[0],
          manualPriceOverride: {
            market: 'TW',
            symbol: '2330',
            currency: 'TWD',
            price: 990,
            asOf: taipeiDate(),
            source: '手動輸入',
          },
        },
      ],
      cash: sampleDoc.cash,
      targetCashWeightPct: 10,
    };
    const valuation = evaluatePortfolio(overrideDoc, sampleSnapshot);
    const noop = () => {};
    const html = renderToStaticMarkup(
      createElement(PositionDrawer, {
        holding: valuation.holdings[0],
        holdingIndex: 0,
        isOpen: true,
        minimumShares: 1,
        mode: 'real',
        defaultAsOf: taipeiDate(),
        availableCash: 150000,
        onClose: noop,
        onSwitchToLocal: noop,
        onQuickQuote: () => null,
        onExecuteTrade: () => null,
        onUpdateHolding: () => null,
        onDeleteHolding: noop,
        quoteServiceOnline: true,
        onClearManualQuote: noop,
      }),
    );
    expect(html).toContain('手動覆寫報價');
    expect(html).toContain('手動覆寫中');
    expect(html).toContain('恢復即時報價');
    expect(html).not.toContain('SAVE QUOTE'); // collapsed by initial quickOverrideOpen=false
  });
});
