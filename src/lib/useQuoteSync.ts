import { useCallback, useEffect, useRef, useState, type Dispatch, type SetStateAction } from 'react';
import {
  AUTO_REFRESH_INTERVAL_MS,
  checkQuoteServiceHealth,
  fetchPortfolioQuotes,
  isDemoQuoteMutationBlocked,
  mergeLiveMarketSnapshot,
  shouldRunAutoRefresh,
  type QuoteServiceStatus,
} from './quoteApi';
import type { Instrument, MarketSnapshot } from './portfolio';

export interface UseQuoteSyncOptions {
  mode: 'real' | 'demo';
  holdings: Instrument[];
  setRealSnapshot: Dispatch<SetStateAction<MarketSnapshot>>;
  showToast: (message: string) => void;
  baseUrl?: string;
}

export interface UseQuoteSyncResult {
  quoteServiceStatus: QuoteServiceStatus;
  quoteServiceOnline: boolean;
  isRefreshingQuotes: boolean;
  lastQuoteSyncAt: string | null;
  quoteRateLimited: boolean;
  refreshLiveQuotes: (options?: { silent?: boolean }) => Promise<boolean>;
}

export function useQuoteSync({ mode, holdings, setRealSnapshot, showToast, baseUrl }: UseQuoteSyncOptions): UseQuoteSyncResult {
  const [quoteServiceStatus, setQuoteServiceStatus] = useState<QuoteServiceStatus>('checking');
  const [isRefreshingQuotes, setIsRefreshingQuotes] = useState(false);
  const [lastQuoteSyncAt, setLastQuoteSyncAt] = useState<string | null>(null);
  const [quoteRateLimited, setQuoteRateLimited] = useState(false);

  const refreshingRef = useRef(false);
  const lastSyncAttemptMsRef = useRef(0);
  const holdingsRef = useRef(holdings);
  holdingsRef.current = holdings;
  const modeRef = useRef(mode);
  modeRef.current = mode;
  const baseUrlRef = useRef(baseUrl);
  baseUrlRef.current = baseUrl;
  const showToastRef = useRef(showToast);
  showToastRef.current = showToast;
  const setRealSnapshotRef = useRef(setRealSnapshot);
  setRealSnapshotRef.current = setRealSnapshot;

  const refreshLiveQuotes = useCallback(async (options?: { silent?: boolean }): Promise<boolean> => {
    if (isDemoQuoteMutationBlocked(modeRef.current) || refreshingRef.current) return false;
    refreshingRef.current = true;
    setIsRefreshingQuotes(true);
    // Stamp the ATTEMPT time before fetching: 429/unreachable failures still
    // consume the full interval, so the next tick is due at attempt + 600_000.
    lastSyncAttemptMsRef.current = Date.now();
    try {
      const result = await fetchPortfolioQuotes(holdingsRef.current, baseUrlRef.current);
      if (modeRef.current !== 'real') return false;
      if (!result) {
        setQuoteServiceStatus('offline');
        if (!options?.silent) showToastRef.current('本機報價服務離線 · 沿用快取與手動模式');
        return false;
      }
      setQuoteServiceStatus('online');
      setRealSnapshotRef.current((prev) => mergeLiveMarketSnapshot(prev, result));
      setLastQuoteSyncAt(result.fetchedAt || new Date().toISOString());
      setQuoteRateLimited(Boolean(result.rateLimited));
      if (result.rateLimited) {
        showToastRef.current('上游速率受限 (HTTP 429) · 已保留快取報價');
      } else if (!options?.silent && holdingsRef.current.length === 0) {
        showToastRef.current('LIVE FX UPDATED // USD/TWD · JPY/TWD');
      } else if (!options?.silent) {
        showToastRef.current(`LIVE QUOTES UPDATED // ${result.quotes.length} QUOTES`);
      }
      return true;
    } finally {
      refreshingRef.current = false;
      setIsRefreshingQuotes(false);
    }
  }, []);

  // Silent mount health probe: offline/static hosting fails quietly with no
  // error toasts; online triggers one immediate silent refresh.
  useEffect(() => {
    let cancelled = false;
    void (async () => {
      const health = await checkQuoteServiceHealth(baseUrlRef.current);
      if (cancelled) return;
      if (health.ok) {
        setQuoteServiceStatus('online');
        if (modeRef.current === 'real') void refreshLiveQuotes({ silent: true });
      } else {
        setQuoteServiceStatus('offline');
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [refreshLiveQuotes]);

  // 10-minute auto-refresh with Page Visibility catch-up (hidden tabs skip).
  useEffect(() => {
    if (quoteServiceStatus !== 'online' || mode !== 'real') return;
    const maybeRefresh = () => {
      if (
        shouldRunAutoRefresh({
          status: quoteServiceStatus,
          mode,
          visibilityState: document.visibilityState,
          nowMs: Date.now(),
          lastSyncAttemptMs: lastSyncAttemptMsRef.current,
        })
      ) {
        void refreshLiveQuotes({ silent: true });
      }
    };
    const intervalId = window.setInterval(maybeRefresh, AUTO_REFRESH_INTERVAL_MS);
    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible') maybeRefresh();
    };
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => {
      window.clearInterval(intervalId);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, [quoteServiceStatus, mode, refreshLiveQuotes]);

  return {
    quoteServiceStatus,
    quoteServiceOnline: quoteServiceStatus === 'online',
    isRefreshingQuotes,
    lastQuoteSyncAt,
    quoteRateLimited,
    refreshLiveQuotes,
  };
}
