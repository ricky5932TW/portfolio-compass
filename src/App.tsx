import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import BatchQuotePanel from './components/BatchQuotePanel';
import DeskView from './components/DeskView';
import HeroCover from './components/HeroCover';
import OpticalCurtain from './components/OpticalCurtain';
import PositionDrawer from './components/PositionDrawer';
import RebalanceView from './components/RebalanceView';
import Toast from './components/Toast';
import TopNav, { type AppRoute, type PaperStock, type PnlColorMode } from './components/TopNav';
import VaultView from './components/VaultView';
import {
  applyBatchManualQuotes,
  applyTradeExecution,
  type BatchQuoteUpdate,
} from './lib/desk';
import {

  buildDailySnapshot,
  isDailySnapshot,
  parseDailyHistory,
  taipeiDate,
  upsertDailySnapshot,
  type DailySnapshot,
} from './lib/history';
import { useQuoteSync } from './lib/useQuoteSync';
import { resolvePortfolioSymbol, type QuoteResolveResult } from './lib/quoteApi';
import {

  DEFAULT_MARKET_MINIMUM_SHARES,
  evaluatePortfolio,
  loadMarketMinimumShares,
  quoteKey,
  validatePortfolioDocument,
  type FxRates,
  type Instrument,
  type Market,
  type MarketMinimumShares,
  type MarketSnapshot,
  type PortfolioDocument,
  type Quote,
} from './lib/portfolio';
import type { CoverPosterData } from './lib/webglFlutedGlass';

const STORAGE_PORTFOLIO_REAL = 'portfolio-visualizer-v1:portfolio';
const STORAGE_SNAPSHOT_REAL = 'portfolio-visualizer-v1:market';
const STORAGE_HISTORY_REAL = 'portfolio-visualizer-v1:history';
const STORAGE_PAPER_STOCK = 'portfolio-compass:paper-stock';
const STORAGE_PNL_MODE = 'portfolio-compass:pnl-color-mode';
export const STORAGE_MANUAL_FX = 'portfolio-compass:manual-fx';

const INITIAL_REAL_DOC: PortfolioDocument = {
  holdings: [],
  cash: { TWD: 0, USD: 0, JPY: 0 },
  targetCashWeightPct: 0,
};

const INITIAL_REAL_SNAPSHOT: MarketSnapshot = {
  quotes: [],
  fx: null,
  errors: [],
};

const DEMO_DOC: PortfolioDocument = {
  holdings: [
    { market: 'TW', symbol: '2330', name: '台積電', averageCost: 880, quantity: 2000, targetWeightPct: 35 },
    { market: 'TW', symbol: '0050', name: '元大台灣50', averageCost: 165, quantity: 5000, targetWeightPct: 25 },
    { market: 'US', symbol: 'AAPL', name: 'Apple Inc.', averageCost: 195, quantity: 50, targetWeightPct: 20 },
    { market: 'JP', symbol: '7203', name: 'Toyota Motor', averageCost: 2850, quantity: 200, targetWeightPct: 10 },
  ],
  cash: { TWD: 250000, USD: 3000, JPY: 150000 },
  targetCashWeightPct: 10,
};

const DEMO_SNAPSHOT: MarketSnapshot = {
  quotes: [
    { market: 'TW', symbol: '2330', currency: 'TWD', price: 980, asOf: '2024-01-01', source: '示範資料' },
    { market: 'TW', symbol: '0050', currency: 'TWD', price: 182.5, asOf: '2024-01-01', source: '示範資料' },
    { market: 'US', symbol: 'AAPL', currency: 'USD', price: 228.4, asOf: '2024-01-01', source: '示範資料' },
    { market: 'JP', symbol: '7203', currency: 'JPY', price: 3120, asOf: '2024-01-01', source: '示範資料' },
  ],
  fx: {
    base: 'TWD',
    rates: { TWD: 1, USD: 32.2, JPY: 0.218 },
    asOf: '2024-01-01',
    source: '示範資料',
  },
  errors: [],
};

function isValidFxRates(input: unknown): input is FxRates {
  if (!input || typeof input !== 'object' || Array.isArray(input)) return false;
  const fx = input as Partial<FxRates>;
  return (
    fx.base === 'TWD' &&
    typeof fx.asOf === 'string' &&
    typeof fx.source === 'string' &&
    !!fx.rates &&
    Number.isFinite(fx.rates.USD) &&
    fx.rates.USD > 0 &&
    Number.isFinite(fx.rates.JPY) &&
    fx.rates.JPY > 0
  );
}

function isSavedSnapshot(input: unknown): input is MarketSnapshot {
  if (!input || typeof input !== 'object') return false;
  const value = input as Partial<MarketSnapshot>;
  return (
    Array.isArray(value.quotes) &&
    value.quotes.every(
      (q) =>
        q && typeof q.symbol === 'string' && typeof q.market === 'string' &&
        Number.isFinite(q.price) && typeof q.asOf === 'string' && typeof q.source === 'string',
    ) &&
    (value.fx === null || isValidFxRates(value.fx)) &&
    Array.isArray(value.errors)
  );
}

export default function App() {
  const [paperStock, setPaperStock] = useState<PaperStock>(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_PAPER_STOCK);
      return saved === 'sumi' ? 'sumi' : 'cotton';
    } catch {
      return 'cotton';
    }
  });

  const [currentRoute, setCurrentRoute] = useState<AppRoute>('cover');
  const [drawerHoldingIdx, setDrawerHoldingIdx] = useState<number | null>(null);
  const [batchQuotesOpen, setBatchQuotesOpen] = useState<boolean>(false);
  const [pnlColorMode, setPnlColorMode] = useState<PnlColorMode>(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_PNL_MODE);
      return saved === 'intl' ? 'intl' : 'tw';
    } catch {
      return 'tw';
    }
  });
  const [detachingRoute, setDetachingRoute] = useState<AppRoute | null>(null);
  const [preEnterRoute, setPreEnterRoute] = useState<AppRoute | null>(null);
  const [curtainActive, setCurtainActive] = useState<boolean>(false);
  const [breathSignal, setBreathSignal] = useState<number>(0);
  const [toastMessage, setToastMessage] = useState<string>('');
  const [toastVisible, setToastVisible] = useState<boolean>(false);

  const transitioningRef = useRef<boolean>(false);
  const detachTimerRef = useRef<number | null>(null);
  const settleTimerRef = useRef<number | null>(null);
  const rafRef = useRef<number | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const viewRefs = useRef<Record<AppRoute, HTMLElement | null>>({
    cover: null,
    desk: null,
    ledger: null,
    vault: null,
  });

  const [mode, setMode] = useState<'real' | 'demo'>('real');
  const [historyDate, setHistoryDate] = useState(() => taipeiDate());
  const [marketMinimumShares, setMarketMinimumShares] =
    useState<MarketMinimumShares>(loadMarketMinimumShares);

  const [realDoc, setRealDoc] = useState<PortfolioDocument>(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_PORTFOLIO_REAL);
      if (saved) {
        const parsed: unknown = JSON.parse(saved);
        if (validatePortfolioDocument(parsed).length === 0) return parsed as PortfolioDocument;
      }
    } catch (e) {
      console.error('Failed to load saved portfolio', e);
    }
    return INITIAL_REAL_DOC;
  });

  const [realSnapshot, setRealSnapshot] = useState<MarketSnapshot>(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_SNAPSHOT_REAL);
      if (saved) {
        const parsed: unknown = JSON.parse(saved);
        if (isSavedSnapshot(parsed)) return parsed;
      }
    } catch {
      // Ignore storage read errors.
    }
    return INITIAL_REAL_SNAPSHOT;
  });

  const [manualFx, setManualFx] = useState<FxRates | null>(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_MANUAL_FX);
      if (saved) {
        const parsed: unknown = JSON.parse(saved);
        if (isValidFxRates(parsed)) return parsed;
      }
    } catch {
      // Ignore storage read errors.
    }
    return null;
  });

  const [realHistory, setRealHistory] = useState<DailySnapshot[]>(() => {
    try {
      return parseDailyHistory(JSON.parse(window.localStorage.getItem(STORAGE_HISTORY_REAL) ?? '[]'));
    } catch {
      return [];
    }
  });

  const effectiveRealSnapshot = useMemo<MarketSnapshot>(
    () => (manualFx ? { ...realSnapshot, fx: manualFx } : realSnapshot),
    [realSnapshot, manualFx],
  );

  const currentDoc = mode === 'demo' ? DEMO_DOC : realDoc;
  const currentSnapshot = mode === 'demo' ? DEMO_SNAPSHOT : effectiveRealSnapshot;
  const currentHistory = mode === 'demo' ? [] : realHistory;

  const showToast = useCallback((message: string) => {
    setToastMessage(message);
    setToastVisible(true);
    if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToastVisible(false), 2400);
  }, []);

  // Optional local quote service: silent mount probe + 10-min auto-refresh in
  // LOCAL mode only; views receive the status/handlers below.
  const { quoteServiceOnline, isRefreshingQuotes, lastQuoteSyncAt, quoteRateLimited, refreshLiveQuotes } =
    useQuoteSync({ mode, holdings: realDoc.holdings, setRealSnapshot, showToast });

  // Paper stock persistence & DOM synchronization
  useEffect(() => {
    document.body.classList.toggle('sumi', paperStock === 'sumi');
    const themeMeta = document.querySelector('meta[name="theme-color"]');
    if (themeMeta) {
      themeMeta.setAttribute('content', paperStock === 'sumi' ? '#0c0d0f' : '#ece8df');
    }
    try {
      window.localStorage.setItem(STORAGE_PAPER_STOCK, paperStock);
    } catch {
      // Ignore storage write errors in restricted environments.
    }
  }, [paperStock]);

  // P&L color mode persistence & DOM synchronization
  useEffect(() => {
    document.body.dataset.pnlMode = pnlColorMode;
    try {
      window.localStorage.setItem(STORAGE_PNL_MODE, pnlColorMode);
    } catch {
      // Ignore storage write errors in restricted environments.
    }
  }, [pnlColorMode]);

  // Keep Taipei date current
  useEffect(() => {
    const timer = window.setInterval(() => setHistoryDate(taipeiDate()), 60_000);
    return () => window.clearInterval(timer);
  }, []);

  // Persistence for Real Mode
  useEffect(() => {
    if (mode === 'real') {
      try {
        window.localStorage.setItem(STORAGE_PORTFOLIO_REAL, JSON.stringify(realDoc));
      } catch {
        // Ignore storage write errors in restricted environments.
      }
    }
  }, [realDoc, mode]);

  useEffect(() => {
    if (mode === 'real') {
      try {
        window.localStorage.setItem(STORAGE_SNAPSHOT_REAL, JSON.stringify(realSnapshot));
      } catch {
        // Ignore storage write errors in restricted environments.
      }
    }
  }, [realSnapshot, mode]);

  useEffect(() => {
    if (mode === 'real') {
      try {
        if (manualFx) {
          window.localStorage.setItem(STORAGE_MANUAL_FX, JSON.stringify(manualFx));
        } else {
          window.localStorage.removeItem(STORAGE_MANUAL_FX);
        }
      } catch {
        // Ignore storage write errors in restricted environments.
      }
    }
  }, [manualFx, mode]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_HISTORY_REAL, JSON.stringify(realHistory));
    } catch {
      // Ignore storage write errors in restricted environments.
    }
  }, [realHistory]);

  // Cleanup transition timers on unmount
  useEffect(() => {
    return () => {
      if (detachTimerRef.current !== null) window.clearTimeout(detachTimerRef.current);
      if (settleTimerRef.current !== null) window.clearTimeout(settleTimerRef.current);
      if (rafRef.current !== null) window.cancelAnimationFrame(rafRef.current);
      if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
    };
  }, []);

  const evaluation = useMemo(
    () => evaluatePortfolio(currentDoc, currentSnapshot),
    [currentDoc, currentSnapshot],
  );

  useEffect(() => {
    if (mode !== 'real') return;
    const snapshot = buildDailySnapshot(evaluation, historyDate, currentDoc.cash, currentSnapshot.fx?.rates);
    if (!snapshot) return;
    setRealHistory((previous) => {
      const next = upsertDailySnapshot(previous, snapshot);
      return JSON.stringify(previous) === JSON.stringify(next) ? previous : next;
    });
  }, [mode, evaluation, currentDoc.cash, currentSnapshot.fx, historyDate]);

  // 670ms 3-act Optical Curtain router (0–320ms detach, swap at 320ms, 320–670ms settle)
  const navigate = useCallback(
    (route: AppRoute) => {
      if (transitioningRef.current) return;
      if (route === currentRoute) return;

      setDrawerHoldingIdx(null);
      setBatchQuotesOpen(false);
      transitioningRef.current = true;
      setDetachingRoute(currentRoute);
      setCurtainActive(true);

      detachTimerRef.current = window.setTimeout(() => {
        setDetachingRoute(null);
        setCurrentRoute(route);
        setPreEnterRoute(route);

        const incomingEl = viewRefs.current[route];
        if (incomingEl) {
          incomingEl.scrollTop = 0;
        }

        rafRef.current = window.requestAnimationFrame(() => {
          rafRef.current = window.requestAnimationFrame(() => {
            setPreEnterRoute(null);
            setCurtainActive(false);
            settleTimerRef.current = window.setTimeout(() => {
              transitioningRef.current = false;
            }, 350);
          });
        });
      }, 320);
    },
    [currentRoute],
  );

  const handleBrandClick = useCallback(() => {
    setBreathSignal((prev) => prev + 1);
    if (currentRoute !== 'cover') {
      navigate('cover');
    }
  }, [currentRoute, navigate]);

  const handleToggleStock = useCallback(() => {
    setPaperStock((prev) => (prev === 'cotton' ? 'sumi' : 'cotton'));
  }, []);

  const posterData = useMemo<CoverPosterData>(() => {
    const totalAssets = evaluation.totalAssetsTwd ?? 0;
    const totalCash = evaluation.totalCashTwd ?? 0;
    const cashSharePct = totalAssets > 0 ? (totalCash / totalAssets) * 100 : 0;
    const sorted = [...evaluation.holdings].sort(
      (a, b) => (b.currentValueTwd ?? 0) - (a.currentValueTwd ?? 0),
    );
    const topHoldings = sorted.slice(0, 3).map((item, idx) => ({
      indexLabel: String(idx + 1).padStart(2, '0'),
      name: `${item.instrument.symbol} ${item.instrument.name}`,
      marketLabel: item.instrument.market,
      weightLabel:
        item.currentWeightPct !== undefined
          ? `${item.currentWeightPct.toFixed(1)}%`
          : `${item.instrument.targetWeightPct.toFixed(1)}% TGT`,
    }));
    return {
      totalValueTwd: totalAssets,
      holdingCount: currentDoc.holdings.length,
      cashSharePct,
      modeLabel: mode === 'demo' ? 'DEMO SAMPLE' : 'LOCAL VAULT',
      asOfDate: currentSnapshot.fx?.asOf || historyDate,
      topHoldings,
    };
  }, [evaluation, currentDoc.holdings.length, currentSnapshot.fx?.asOf, historyDate, mode]);

  const handleSaveManualFx = useCallback(
    (usdTwd: number, jpyTwd: number, asOf: string): string | null => {
      if (mode === 'demo') return '示範模式下無法修改匯率。';
      const nextFx: FxRates = {
        base: 'TWD',
        rates: { TWD: 1, USD: usdTwd, JPY: jpyTwd },
        asOf,
        source: 'MANUAL FX',
      };
      setManualFx(nextFx);
      setRealSnapshot((prev) => ({ ...prev, fx: nextFx }));
      showToast(`MANUAL FX SAVED // ${asOf}`);
      return null;
    },
    [mode, showToast],
  );

  const handleAddHolding = useCallback(
    (instrument: Instrument, initialQuote?: Quote): string | null => {
      if (mode === 'demo') return '示範模式下無法新增標的。';
      const candidate: PortfolioDocument = {
        ...realDoc,
        holdings: [...realDoc.holdings, instrument],
      };
      const errors = validatePortfolioDocument(candidate);
      if (errors.length > 0) return errors.join('；');
      setRealDoc(candidate);
      if (initialQuote && !instrument.manualPriceOverride) {
        try {
          setRealSnapshot((prev) => {
            const merged = new Map(prev.quotes.map((q) => [quoteKey(q.market, q.symbol), q]));
            merged.set(quoteKey(initialQuote.market, initialQuote.symbol), initialQuote);
            return { ...prev, quotes: Array.from(merged.values()) };
          });
        } catch {
          // Non-rollback: the holding stays added; auto-refresh self-heals.
        }
      }
      showToast(`ADDED // ${instrument.market}:${instrument.symbol}`);
      return null;
    },
    [mode, realDoc, showToast],
  );

  const handleRefreshQuotes = useCallback(() => {
    void refreshLiveQuotes({ silent: false });
  }, [refreshLiveQuotes]);

  const handleClearManualFx = useCallback(() => {
    if (mode === 'demo') return;
    setManualFx(null);
    showToast('LIVE FX RESTORED');
  }, [mode, showToast]);

  const handleClearManualQuote = useCallback(
    (index: number, expectedMarket: Market, expectedSymbol: string) => {
      if (mode === 'demo') return;
      const target = realDoc.holdings[index];
      if (
        !target ||
        !target.manualPriceOverride ||
        quoteKey(target.market, target.symbol) !== quoteKey(expectedMarket, expectedSymbol)
      ) {
        showToast('POSITION CHANGED · LIVE QUOTE NOT CLEARED');
        return;
      }
      setRealDoc((prev) => {
        const current = prev.holdings[index];
        if (
          !current ||
          !current.manualPriceOverride ||
          quoteKey(current.market, current.symbol) !== quoteKey(expectedMarket, expectedSymbol)
        ) {
          return prev;
        }
        const holdings = prev.holdings.map((h, i) => {
          if (i !== index) return h;
          const copy = { ...h };
          delete copy.manualPriceOverride;
          return copy;
        });
        return { ...prev, holdings };
      });
      showToast(`LIVE QUOTE RESTORED // ${target.symbol}`);
    },
    [mode, realDoc.holdings, showToast],
  );

  // App layer is the authoritative demo guard for symbol resolution; the 403
  // below is unreachable by design via VaultView (which guards first and
  // requires real mode) and is retained as a type-completeness backstop.
  const handleResolveSymbol = useCallback(
    async (symbol: string, market: Market | 'AUTO' = 'AUTO'): Promise<QuoteResolveResult> => {
      if (mode === 'demo') return { ok: false, status: 403, error: '示範模式下無法解析標的。', rateLimited: false };
      return resolvePortfolioSymbol(symbol, market);
    },
    [mode],
  );

  const handleUpdateHolding = useCallback(
    (index: number, nextInstrument: Instrument): string | null => {
      if (mode === 'demo') return '示範模式下無法編修標的。';
      const nextHoldings = realDoc.holdings.map((h, i) => (i === index ? nextInstrument : h));
      const candidate: PortfolioDocument = { ...realDoc, holdings: nextHoldings };
      const errors = validatePortfolioDocument(candidate);
      if (errors.length > 0) return errors.join('；');
      setRealDoc(candidate);
      showToast(`UPDATED // ${nextInstrument.market}:${nextInstrument.symbol}`);
      return null;
    },
    [mode, realDoc, showToast],
  );

  const handleDeleteHolding = useCallback(
    (index: number) => {
      if (mode === 'demo') {
        showToast('DEMO MODE READ-ONLY');
        return;
      }
      const target = realDoc.holdings[index];
      setRealDoc((prev) => ({ ...prev, holdings: prev.holdings.filter((_, i) => i !== index) }));
      setDrawerHoldingIdx(null);
      showToast(target ? `REMOVED // ${target.symbol}` : 'POSITION REMOVED');
    },
    [mode, realDoc.holdings, showToast],
  );

  const handleQuickQuote = useCallback(
    (holdingIndex: number, price: number, asOf: string): string | null => {
      if (mode === 'demo') return '示範模式下無法修改報價。';
      const result = applyBatchManualQuotes(realDoc, [{ holdingIndex, price }], asOf);
      if (!result.ok) return result.error;
      setRealDoc(result.doc);
      const target = result.doc.holdings[holdingIndex];
      showToast(target ? `QUOTE UPDATED // ${target.symbol}` : 'QUOTE UPDATED');
      return null;
    },
    [mode, realDoc, showToast],
  );

  const handleExecuteTrade = useCallback(
    (input: {
      holdingIndex: number;
      side: 'buy' | 'sell';
      shares: number;
      price: number;
      syncCash: boolean;
    }): string | null => {
      if (mode === 'demo') return '示範模式下無法紀錄成交。';
      const result = applyTradeExecution({ doc: realDoc, ...input });
      if (!result.ok) return result.error;
      setRealDoc(result.doc);
      const target = result.doc.holdings[input.holdingIndex];
      showToast(
        target
          ? `TRADE RECORDED // ${input.side.toUpperCase()} ${target.symbol}`
          : 'TRADE RECORDED',
      );
      return null;
    },
    [mode, realDoc, showToast],
  );

  const handleApplyBatchQuotes = useCallback(
    (updates: BatchQuoteUpdate[], asOf: string): string | null => {
      if (mode === 'demo') return '示範模式下無法批次更新報價。';
      const result = applyBatchManualQuotes(realDoc, updates, asOf);
      if (!result.ok) return result.error;
      setRealDoc(result.doc);
      setBatchQuotesOpen(false);
      showToast(`BATCH QUOTES SAVED // ${result.updatedCount} POSITIONS`);
      return null;
    },
    [mode, realDoc, showToast],
  );

  const handleSaveCash = useCallback(
    (cash: PortfolioDocument['cash'], targetCashWeightPct: number): string | null => {
      if (mode === 'demo') return '示範模式下無法修改現金。';
      const candidate: PortfolioDocument = { ...realDoc, cash, targetCashWeightPct };
      const errors = validatePortfolioDocument(candidate);
      if (errors.length > 0) return errors.join('；');
      setRealDoc(candidate);
      showToast('CASH RESERVES SAVED');
      return null;
    },
    [mode, realDoc, showToast],
  );

  const handleToggleMode = useCallback(
    (nextMode: 'real' | 'demo') => {
      setMode(nextMode);
      setDrawerHoldingIdx(null);
      showToast(nextMode === 'demo' ? 'MODE // DEMO (READ-ONLY)' : 'MODE // LOCAL');
    },
    [showToast],
  );

  const handleTogglePnlMode = useCallback(() => {
    setPnlColorMode((prev) => (prev === 'tw' ? 'intl' : 'tw'));
  }, []);

  const handleExportJson = useCallback(() => {
    const exportData = {
      exportedAt: new Date().toISOString(),
      portfolio: currentDoc,
      snapshot: currentSnapshot,
      manualFx: mode === 'demo' ? DEMO_SNAPSHOT.fx : manualFx,
      history: realHistory,
    };
    const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `portfolio_${mode}_${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('JSON BACKUP EXPORTED');
  }, [currentDoc, currentSnapshot, manualFx, mode, realHistory, showToast]);

  const handleImportJson = useCallback(
    async (file: File) => {
      try {
        if (file.size > 5 * 1024 * 1024) throw new Error('檔案不可超過 5 MB。');
        const parsed: unknown = JSON.parse(await file.text());
        const bundle =
          parsed && typeof parsed === 'object' && !Array.isArray(parsed)
            ? (parsed as Record<string, unknown>)
            : null;
        const portfolio = bundle && 'portfolio' in bundle ? bundle.portfolio : parsed;
        const errors = validatePortfolioDocument(portfolio);
        if (errors.length) throw new Error(errors.join('；'));

        const snapshot = bundle && 'snapshot' in bundle ? bundle.snapshot : undefined;
        if (snapshot !== undefined && !isSavedSnapshot(snapshot)) {
          throw new Error('報價資料格式錯誤，請使用 App 匯出的 JSON 備份。');
        }

        const history = bundle && 'history' in bundle ? bundle.history : [];
        if (!Array.isArray(history) || !history.every(isDailySnapshot)) {
          throw new Error('每日資產紀錄格式錯誤。');
        }

        const importedFxCandidate =
          bundle && 'manualFx' in bundle ? bundle.manualFx : snapshot?.fx ?? null;
        if (
          importedFxCandidate !== null &&
          importedFxCandidate !== undefined &&
          !isValidFxRates(importedFxCandidate)
        ) {
          throw new Error('手動匯率格式錯誤。');
        }

        const nextManualFx =
          importedFxCandidate && isValidFxRates(importedFxCandidate) ? importedFxCandidate : null;

        setRealDoc(portfolio as PortfolioDocument);
        setRealSnapshot(snapshot ?? INITIAL_REAL_SNAPSHOT);
        setManualFx(nextManualFx);
        setRealHistory(parseDailyHistory(history));
        setMode('real');
        setDrawerHoldingIdx(null);
        setBatchQuotesOpen(false);
        showToast(`IMPORTED // ${file.name.toUpperCase()}`);
      } catch (error) {
        showToast(`IMPORT ERROR // ${error instanceof Error ? error.message : '無效 JSON'}`);
      }
    },
    [showToast],
  );

  const handleClearLocalData = useCallback(() => {
    for (let i = window.localStorage.length - 1; i >= 0; i -= 1) {
      const key = window.localStorage.key(i);
      if (key?.startsWith('portfolio-visualizer-v1:') || key === STORAGE_MANUAL_FX) {
        window.localStorage.removeItem(key);
      }
    }
    setRealDoc(INITIAL_REAL_DOC);
    setRealSnapshot(INITIAL_REAL_SNAPSHOT);
    setManualFx(null);
    setRealHistory([]);
    setMarketMinimumShares({ ...DEFAULT_MARKET_MINIMUM_SHARES });
    setDrawerHoldingIdx(null);
    setBatchQuotesOpen(false);
    showToast('LOCAL VAULT CLEARED');
  }, [showToast]);

  const getLayerClass = (route: AppRoute): string => {
    const classes = ['view-layer'];
    if (currentRoute === route) classes.push('active');
    if (detachingRoute === route) classes.push('detaching');
    if (preEnterRoute === route) classes.push('pre-enter');
    return classes.join(' ');
  };

  const safeDetailIdx =
    evaluation.holdings.length > 0
      ? Math.max(0, Math.min(drawerHoldingIdx ?? 0, evaluation.holdings.length - 1))
      : 0;
  const selectedHolding = evaluation.holdings[safeDetailIdx];
  const selectedMinShares = selectedHolding
    ? marketMinimumShares[selectedHolding.instrument.market] ?? 1
    : 1;

  const handleOpenVaultFx = useCallback(() => {
    setDrawerHoldingIdx(null);
    navigate('vault');
    window.setTimeout(() => {
      const el = document.getElementById('vault-fx');
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 700);
  }, [navigate]);

  return (
    <>
      <OpticalCurtain active={curtainActive} />
      <TopNav
        activeRoute={currentRoute}
        paperStock={paperStock}
        mode={mode}
        pnlColorMode={pnlColorMode}
        onNavigate={(route) => navigate(route)}
        onBrandClick={handleBrandClick}
        onToggleStock={handleToggleStock}
        onToggleMode={() => handleToggleMode(mode === 'demo' ? 'real' : 'demo')}
        onTogglePnlMode={handleTogglePnlMode}
      />
      <main
        id="view-cover"
        ref={(el) => {
          viewRefs.current.cover = el;
        }}
        className={getLayerClass('cover')}
      >
        <HeroCover
          isActive={currentRoute === 'cover'}
          isSumi={paperStock === 'sumi'}
          posterData={posterData}
          breathSignal={breathSignal}
          onEnterHoldings={() => navigate('desk')}
        />
      </main>
      <section
        id="view-desk"
        ref={(el) => {
          viewRefs.current.desk = el;
        }}
        className={getLayerClass('desk')}
      >
        <DeskView
          valuation={evaluation}
          cash={currentDoc.cash}
          fx={currentSnapshot.fx}
          marketMinimumShares={marketMinimumShares}
          mode={mode}
          onSelectHolding={(idx) => setDrawerHoldingIdx(idx)}
          onOpenBatchQuotes={() => setBatchQuotesOpen(true)}
          onOpenVaultFx={handleOpenVaultFx}
          onOpenVault={() => navigate('vault')}
          onSwitchToLocal={() => handleToggleMode('real')}
          quoteServiceOnline={quoteServiceOnline}
          isRefreshingQuotes={isRefreshingQuotes}
          lastQuoteSyncAt={lastQuoteSyncAt}
          quoteRateLimited={quoteRateLimited}
          onRefreshQuotes={handleRefreshQuotes}
        />
      </section>
      <section
        id="view-ledger"
        ref={(el) => {
          viewRefs.current.ledger = el;
        }}
        className={getLayerClass('ledger')}
      >
        <RebalanceView
          valuation={evaluation}
          marketMinimumShares={marketMinimumShares}
          history={currentHistory}
          onSelectHolding={(idx) => setDrawerHoldingIdx(idx)}
        />
      </section>
      <section
        id="view-vault"
        ref={(el) => {
          viewRefs.current.vault = el;
        }}
        className={getLayerClass('vault')}
      >
        <VaultView
          mode={mode}
          doc={currentDoc}
          fx={currentSnapshot.fx}
          defaultAsOf={historyDate}
          onSaveManualFx={handleSaveManualFx}
          onAddHolding={handleAddHolding}
          onSaveCash={handleSaveCash}
          onToggleMode={handleToggleMode}
          onExportJson={handleExportJson}
          onImportJson={(file) => void handleImportJson(file)}
          onClearLocalData={handleClearLocalData}
          quoteServiceOnline={quoteServiceOnline}
          isRefreshingQuotes={isRefreshingQuotes}
          lastQuoteSyncAt={lastQuoteSyncAt}
          hasManualFxOverride={Boolean(manualFx)}
          onRefreshQuotes={handleRefreshQuotes}
          onClearManualFx={handleClearManualFx}
          onResolveSymbol={handleResolveSymbol}
        />
      </section>
      <PositionDrawer
        holding={drawerHoldingIdx !== null ? selectedHolding : undefined}
        holdingIndex={safeDetailIdx}
        isOpen={drawerHoldingIdx !== null}
        minimumShares={selectedMinShares}
        mode={mode}
        defaultAsOf={historyDate}
        availableCash={selectedHolding ? (currentDoc.cash[selectedHolding.currency] ?? 0) : 0}
        onClose={() => setDrawerHoldingIdx(null)}
        onSwitchToLocal={() => handleToggleMode('real')}
        onQuickQuote={handleQuickQuote}
        onExecuteTrade={handleExecuteTrade}
        onUpdateHolding={handleUpdateHolding}
        onDeleteHolding={handleDeleteHolding}
        quoteServiceOnline={quoteServiceOnline}
        onClearManualQuote={handleClearManualQuote}
      />
      <BatchQuotePanel
        isOpen={batchQuotesOpen}
        holdings={evaluation.holdings}
        mode={mode}
        defaultAsOf={historyDate}
        onClose={() => setBatchQuotesOpen(false)}
        onSwitchToLocal={() => handleToggleMode('real')}
        onApplyBatchQuotes={handleApplyBatchQuotes}
      />
      <Toast message={toastMessage} visible={toastVisible} />
    </>
  );
}