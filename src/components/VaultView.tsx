import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { isDateStale } from '../lib/desk';
import {
  createManualQuote,
  type FxRates,
  type Instrument,
  type Market,
  type PortfolioDocument,
  type Quote,
} from '../lib/portfolio';
import type { QuoteResolveResult, ResolvedInstrument } from '../lib/quoteApi';

export function isFxStale(asOf?: string, nowMs = Date.now()): boolean {
  return isDateStale(asOf, nowMs);
}

export interface VaultViewProps {
  mode: 'real' | 'demo';
  doc: PortfolioDocument;
  fx: FxRates | null;
  defaultAsOf: string;
  onSaveManualFx: (usdTwd: number, jpyTwd: number, asOf: string) => string | null;
  onAddHolding: (instrument: Instrument, initialQuote?: Quote) => string | null;
  quoteServiceOnline?: boolean;
  isRefreshingQuotes?: boolean;
  lastQuoteSyncAt?: string | null;
  hasManualFxOverride?: boolean;
  onRefreshQuotes?: () => void;
  onClearManualFx?: () => void;
  onResolveSymbol?: (symbol: string, market?: Market | 'AUTO') => Promise<QuoteResolveResult>;
  onSaveCash: (cash: PortfolioDocument['cash'], targetCashWeightPct: number) => string | null;
  onToggleMode: (nextMode: 'real' | 'demo') => void;
  onExportJson: () => void;
  onImportJson: (file: File) => void;
  onClearLocalData: () => void;
}

export function VaultView({
  mode,
  doc,
  fx,
  defaultAsOf,
  onSaveManualFx,
  onAddHolding,
  onSaveCash,
  onToggleMode,
  onExportJson,
  onImportJson,
  onClearLocalData,
  quoteServiceOnline = false,
  isRefreshingQuotes = false,
  hasManualFxOverride = false,
  onRefreshQuotes,
  onClearManualFx,
  onResolveSymbol,
}: VaultViewProps) {
  const isLiveLocal = Boolean(quoteServiceOnline && mode === 'real');
  // Manual FX draft state
  const [usdRateInput, setUsdRateInput] = useState(fx ? String(fx.rates.USD) : '32.2');
  const [jpyRateInput, setJpyRateInput] = useState(fx ? String(fx.rates.JPY) : '0.218');
  const [fxAsOfInput, setFxAsOfInput] = useState(fx?.asOf || defaultAsOf);
  const [fxError, setFxError] = useState<string | null>(null);

  // Add holding draft state
  const [marketInput, setMarketInput] = useState<Market>('TW');
  const [symbolInput, setSymbolInput] = useState('');
  const [nameInput, setNameInput] = useState('');
  const [qtyInput, setQtyInput] = useState('');
  const [targetWeightInput, setTargetWeightInput] = useState('');
  const [avgCostInput, setAvgCostInput] = useState('');
  const [manualPriceInput, setManualPriceInput] = useState('');
  const [longTermTargetPriceInput, setLongTermTargetPriceInput] = useState('');
  const [holdingError, setHoldingError] = useState<string | null>(null);

  // Cash reserves draft state
  const [cashTwdInput, setCashTwdInput] = useState(String(doc.cash.TWD));
  const [cashUsdInput, setCashUsdInput] = useState(String(doc.cash.USD));
  const [cashJpyInput, setCashJpyInput] = useState(String(doc.cash.JPY));
  const [cashTargetInput, setCashTargetInput] = useState(String(doc.targetCashWeightPct ?? 0));
  const [cashError, setCashError] = useState<string | null>(null);

  // Phase 6 online simplification state
  const [fxOverrideOpen, setFxOverrideOpen] = useState(false);
  const [manualPriceOpen, setManualPriceOpen] = useState(false);
  const [resolvingSymbol, setResolvingSymbol] = useState(false);
  const [resolvedInfo, setResolvedInfo] = useState<ResolvedInstrument | null>(null);
  const [resolveError, setResolveError] = useState<string | null>(null);

  // Inline clear confirmation (no window.confirm)
  const [confirmClear, setConfirmClear] = useState(false);
  const importInputRef = useRef<HTMLInputElement | null>(null);
  const symbolInputRef = useRef('');

  useEffect(() => {
    symbolInputRef.current = symbolInput;
  }, [symbolInput]);

  useEffect(() => {
    if (fx) {
      setUsdRateInput(String(fx.rates.USD));
      setJpyRateInput(String(fx.rates.JPY));
      setFxAsOfInput(fx.asOf || defaultAsOf);
    }
  }, [fx, defaultAsOf]);

  useEffect(() => {
    setCashTwdInput(String(doc.cash.TWD));
    setCashUsdInput(String(doc.cash.USD));
    setCashJpyInput(String(doc.cash.JPY));
    setCashTargetInput(String(doc.targetCashWeightPct ?? 0));
  }, [doc.cash.TWD, doc.cash.USD, doc.cash.JPY, doc.targetCashWeightPct]);

  const fxStale = isFxStale(fx?.asOf);
  const fxSourceLabel =
    isLiveLocal && !hasManualFxOverride
      ? (fx?.source ?? '')
      : fx?.source && fx.source !== 'MANUAL FX'
        ? `MANUAL FX · ${fx.source}`
        : 'MANUAL FX';

  const handleFxSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (mode === 'demo') {
      setFxError('示範模式下無法覆寫匯率，請切換至 LOCAL VAULT。');
      return;
    }
    const usd = Number(usdRateInput);
    const jpy = Number(jpyRateInput);
    if (!Number.isFinite(usd) || usd <= 0 || !Number.isFinite(jpy) || jpy <= 0) {
      setFxError('USD/TWD 與 JPY/TWD 匯率必須為大於零的有限數字。');
      return;
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(fxAsOfInput.trim())) {
      setFxError('請輸入有效的 YYYY-MM-DD 基準日期。');
      return;
    }
    const err = onSaveManualFx(usd, jpy, fxAsOfInput.trim());
    setFxError(err);
  };

  const handleSymbolChange = (value: string) => {
    setSymbolInput(value);
    if (resolvedInfo && value.trim().toUpperCase() !== resolvedInfo.symbol.trim().toUpperCase()) {
      setResolvedInfo(null);
    }
  };

  const handleResolveSymbol = async () => {
    if (mode === 'demo' || !symbolInput.trim() || !onResolveSymbol || resolvingSymbol) return;
    const requested = symbolInput.trim();
    setResolvingSymbol(true);
    setResolveError(null);
    try {
      const res = await onResolveSymbol(requested, 'AUTO');
      // Discard stale completions: the user edited the symbol mid-flight.
      if (symbolInputRef.current.trim().toUpperCase() !== requested.toUpperCase()) return;
      if (res.ok) {
        setMarketInput(res.instrument.market);
        setSymbolInput(res.instrument.symbol);
        setNameInput(res.instrument.name);
        setResolvedInfo(res.instrument);
        setResolveError(null);
      } else {
        setResolvedInfo(null);
        setResolveError(res.error);
      }
    } finally {
      setResolvingSymbol(false);
    }
  };

  const handleHoldingSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (mode === 'demo') {
      setHoldingError('示範模式下無法新增持倉，請切換至 LOCAL VAULT。');
      return;
    }
    const symbol = symbolInput.trim().toUpperCase();
    const name = nameInput.trim();
    const quantity = Number(qtyInput);
    const targetWeightPct = Number(targetWeightInput);
    const averageCost = avgCostInput.trim() === '' ? 0 : Number(avgCostInput);

    if (!symbol || !name) {
      setHoldingError('請填寫標的代碼 (Symbol) 與名稱。');
      return;
    }
    if (!Number.isFinite(quantity) || quantity < 0) {
      setHoldingError('持有股數必須為大於等於零的有限數字。');
      return;
    }
    if (!Number.isFinite(targetWeightPct) || targetWeightPct < 0 || targetWeightPct > 100) {
      setHoldingError('目標比例必須介於 0% 至 100%。');
      return;
    }
    if (!Number.isFinite(averageCost) || averageCost < 0) {
      setHoldingError('平均成本必須為大於等於零的有限數字。');
      return;
    }

    let manualPriceOverride: Instrument['manualPriceOverride'];
    let initialQuote: Quote | undefined;
    if (manualPriceInput.trim() !== '') {
      const q = createManualQuote(marketInput, symbol, Number(manualPriceInput), defaultAsOf);
      if (!q) {
        setHoldingError('手動市價必須為大於零的數字。');
        return;
      }
      manualPriceOverride = q;
    } else if (
      resolvedInfo &&
      resolvedInfo.market === marketInput &&
      resolvedInfo.symbol.trim().toUpperCase() === symbol
    ) {
      initialQuote = {
        market: resolvedInfo.market,
        symbol: resolvedInfo.symbol,
        currency: resolvedInfo.currency,
        price: resolvedInfo.price,
        asOf: resolvedInfo.asOf,
        source: resolvedInfo.source,
      };
    }

    const longTermTargetPrice = Number(longTermTargetPriceInput);
    const instrument: Instrument = {
      market: marketInput,
      symbol,
      name,
      averageCost,
      quantity,
      targetWeightPct,
      ...(manualPriceOverride ? { manualPriceOverride } : {}),
      ...(longTermTargetPrice > 0 && Number.isFinite(longTermTargetPrice) ? { longTermTargetPrice } : {}),
    };

    const err = initialQuote ? onAddHolding(instrument, initialQuote) : onAddHolding(instrument);
    if (err) {
      setHoldingError(err);
      return;
    }
    setHoldingError(null);
    setResolvedInfo(null);
    setResolveError(null);
    setManualPriceOpen(false);
    setSymbolInput('');
    setNameInput('');
    setQtyInput('');
    setTargetWeightInput('');
    setAvgCostInput('');
    setManualPriceInput('');
    setLongTermTargetPriceInput('');
  };

  const handleCashSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (mode === 'demo') {
      setCashError('示範模式下無法修改現金配置，請切換至 LOCAL VAULT。');
      return;
    }
    const cash = {
      TWD: Number(cashTwdInput),
      USD: Number(cashUsdInput),
      JPY: Number(cashJpyInput),
    };
    const targetCashWeightPct = Number(cashTargetInput);
    if (Object.values(cash).some((v) => !Number.isFinite(v) || v < 0)) {
      setCashError('各幣別現金必須為大於等於零的有限數字。');
      return;
    }
    if (!Number.isFinite(targetCashWeightPct) || targetCashWeightPct < 0 || targetCashWeightPct > 100) {
      setCashError('現金目標權重必須介於 0% 至 100%。');
      return;
    }
    const err = onSaveCash(cash, targetCashWeightPct);
    setCashError(err);
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (file) onImportJson(file);
  };

  return (
    <div className="inner-shell">
      <div className="editorial-grid">
        <aside className="side-col">
          <div className="meta-eyebrow">LOCAL VAULT</div>
          <div className="meta-block">
            <strong>STORAGE MODE</strong>
            <span>{mode === 'demo' ? 'DEMO SAMPLE (READ-ONLY)' : 'LOCAL VAULT'}</span>
          </div>
          <div className="meta-block">
            <strong>ACTIVE FX STATUS</strong>
            <span className="source-badge" style={{ alignSelf: 'flex-start' }}>
              {fxSourceLabel}
            </span>
            <span className="mono-num">
              {fx
                ? `USD ${fx.rates.USD} · JPY ${fx.rates.JPY} (${fx.asOf})`
                : 'NO FX CONFIGURED'}
            </span>
            {fxStale && (
              <span className="stale-badge" style={{ alignSelf: 'flex-start' }}>
                STALE &gt; 3 DAYS
              </span>
            )}
          </div>
          <div className="meta-block">
            <strong>PRIVACY</strong>
            <span>100% LOCALSTORAGE · ZERO BACKEND</span>
          </div>
        </aside>

        <div>
          <div className="page-head">
            <div className="meta-eyebrow">VAULT // 03</div>
            <h1 className="page-title">本機保險庫與匯率設定。</h1>
            <p className="page-lead">
              集中管理持倉編修、手動匯率設定、多幣別現金儲備與 JSON 匯出匯入，所有資料僅儲存在本機瀏覽器。
            </p>
          </div>

          <div className="vault-stack">
            {/* Panel 1: Manual FX Rates */}
            <section id="vault-fx" className="vault-panel" aria-label="Manual FX Rates">
              <div className="vault-panel-head">
                <span className="vault-panel-title">01 / MANUAL FX RATES (TWD BASE)</span>
                <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                  <span className="source-badge">{fxSourceLabel}</span>
                  {fxStale && <span className="stale-badge">STALE &gt; 3 DAYS</span>}
                </div>
              </div>
              {isLiveLocal && (
                <>
                  <div className="fx-readonly-grid">
                    <div className="spec-cell"><span>USD / TWD</span><strong>{fx ? fx.rates.USD : '--'}</strong></div>
                    <div className="spec-cell"><span>JPY / TWD</span><strong>{fx ? fx.rates.JPY : '--'}</strong></div>
                    <div className="spec-cell"><span>AS OF</span><strong>{fx?.asOf ?? '--'}</strong></div>
                    <div className="spec-cell"><span>SOURCE</span><strong>{fxSourceLabel}</strong></div>
                  </div>
                  <div className="vault-actions">
                    <button type="button" className="primary-btn" disabled={isRefreshingQuotes} onClick={onRefreshQuotes}>
                      <span>{isRefreshingQuotes ? '更新中...' : '一鍵更新'}</span>
                    </button>
                  </div>
                  {hasManualFxOverride && (
                    <div className="override-active-bar">
                      <span>手動覆寫中</span>
                      <button type="button" className="secondary-btn" onClick={onClearManualFx}>
                        恢復即時匯率
                      </button>
                    </div>
                  )}
                  <div className="override-disclosure">
                    <button
                      type="button"
                      className="override-toggle-btn"
                      aria-expanded={fxOverrideOpen}
                      onClick={() => setFxOverrideOpen((v) => !v)}
                    >
                      手動覆寫匯率
                    </button>
                  </div>
                </>
              )}
              {(!isLiveLocal || fxOverrideOpen) && (
              <form className="vault-form" onSubmit={handleFxSubmit}>
                <div className="vault-form-row">
                  <div className="vault-field">
                    <label htmlFor="fx-usd-twd">USD / TWD</label>
                    <input
                      id="fx-usd-twd"
                      className="vault-input"
                      type="number"
                      min="0"
                      step="any"
                      disabled={mode === 'demo'}
                      value={usdRateInput}
                      onChange={(e) => setUsdRateInput(e.target.value)}
                    />
                  </div>
                  <div className="vault-field">
                    <label htmlFor="fx-jpy-twd">JPY / TWD</label>
                    <input
                      id="fx-jpy-twd"
                      className="vault-input"
                      type="number"
                      min="0"
                      step="any"
                      disabled={mode === 'demo'}
                      value={jpyRateInput}
                      onChange={(e) => setJpyRateInput(e.target.value)}
                    />
                  </div>
                  <div className="vault-field">
                    <label htmlFor="fx-as-of">AS OF DATE</label>
                    <input
                      id="fx-as-of"
                      className="vault-input"
                      type="date"
                      disabled={mode === 'demo'}
                      value={fxAsOfInput}
                      onChange={(e) => setFxAsOfInput(e.target.value)}
                    />
                  </div>
                </div>
                {fxError && (
                  <p className="meta-eyebrow" role="alert">
                    {fxError}
                  </p>
                )}
                <div className="vault-actions">
                  <button type="submit" className="primary-btn" disabled={mode === 'demo'}>
                    <span>SAVE MANUAL FX</span>
                  </button>
                </div>
              </form>
              )}
            </section>

            {/* Panel 2: Add Holding */}
            <section className="vault-panel" aria-label="Add Holding">
              <div className="vault-panel-head">
                <span className="vault-panel-title">02 / ADD HOLDING POSITION</span>
                <span className="micro-caption">{`${doc.holdings.length} ACTIVE`}</span>
              </div>
              <form className="vault-form" onSubmit={handleHoldingSubmit}>
                {isLiveLocal && onResolveSymbol && (
                  <>
                    <div className="resolve-row">
                      <div className="vault-field">
                        <label htmlFor="add-symbol">SYMBOL</label>
                        <input
                          id="add-symbol"
                          className="vault-input"
                          type="text"
                          placeholder="2330 / AAPL / 7203"
                          disabled={mode === 'demo'}
                          value={symbolInput}
                          onChange={(e) => handleSymbolChange(e.target.value)}
                        />
                      </div>
                      <button
                        type="button"
                        className="secondary-btn"
                        disabled={resolvingSymbol}
                        onClick={() => void handleResolveSymbol()}
                      >
                        自動解析
                      </button>
                    </div>
                    {resolvedInfo && (
                      <div className="resolved-preview">
                        {`即時現價：${resolvedInfo.price} ${resolvedInfo.currency} · ${resolvedInfo.yahooSymbol} (${resolvedInfo.asOf})`}
                      </div>
                    )}
                    {resolveError && (
                      <p className="meta-eyebrow" role="alert">
                        {resolveError}
                      </p>
                    )}
                  </>
                )}
                <div className="vault-form-row">
                  <div className="vault-field">
                    <label htmlFor="add-market">MARKET</label>
                    <select
                      id="add-market"
                      className="vault-input"
                      disabled={mode === 'demo'}
                      value={marketInput}
                      onChange={(e) => setMarketInput(e.target.value as Market)}
                    >
                      <option value="TW">TW (上市)</option>
                      <option value="TWO">TWO (上櫃)</option>
                      <option value="US">US (美股)</option>
                      <option value="JP">JP (日股)</option>
                    </select>
                  </div>
                  {!(isLiveLocal && onResolveSymbol) && (
                  <div className="vault-field">
                    <label htmlFor="add-symbol">SYMBOL</label>
                    <input
                      id="add-symbol"
                      className="vault-input"
                      type="text"
                      placeholder="2330 / AAPL / 7203"
                      disabled={mode === 'demo'}
                      value={symbolInput}
                      onChange={(e) => handleSymbolChange(e.target.value)}
                    />
                  </div>
                  )}
                  <div className="vault-field">
                    <label htmlFor="add-name">NAME</label>
                    <input
                      id="add-name"
                      className="vault-input"
                      type="text"
                      placeholder="標的名稱"
                      disabled={mode === 'demo'}
                      value={nameInput}
                      onChange={(e) => setNameInput(e.target.value)}
                    />
                  </div>
                </div>
                <div className="vault-form-row">
                  <div className="vault-field">
                    <label htmlFor="add-shares">SHARES</label>
                    <input
                      id="add-shares"
                      className="vault-input"
                      type="number"
                      min="0"
                      step="any"
                      placeholder="0"
                      disabled={mode === 'demo'}
                      value={qtyInput}
                      onChange={(e) => setQtyInput(e.target.value)}
                    />
                  </div>
                  <div className="vault-field">
                    <label htmlFor="add-target-pct">TARGET WEIGHT (%)</label>
                    <input
                      id="add-target-pct"
                      className="vault-input"
                      type="number"
                      min="0"
                      max="100"
                      step="any"
                      placeholder="20"
                      disabled={mode === 'demo'}
                      value={targetWeightInput}
                      onChange={(e) => setTargetWeightInput(e.target.value)}
                    />
                  </div>
                  <div className="vault-field">
                    <label htmlFor="add-avg-cost">AVERAGE COST (OPTIONAL)</label>
                    <input
                      id="add-avg-cost"
                      className="vault-input"
                      type="number"
                      min="0"
                      step="any"
                      placeholder="0"
                      disabled={mode === 'demo'}
                      value={avgCostInput}
                      onChange={(e) => setAvgCostInput(e.target.value)}
                    />
                  </div>
                </div>
                <div className="vault-form-row two-col">
                  <div className="vault-field">
                    {isLiveLocal && (
                      <button
                        type="button"
                        className="override-toggle-btn"
                        aria-expanded={manualPriceOpen}
                        onClick={() => setManualPriceOpen((v) => !v)}
                      >
                        手動覆寫市價
                      </button>
                    )}
                    {(!isLiveLocal || manualPriceOpen) && (
                      <>
                        <label htmlFor="add-manual-price">MANUAL PRICE (OPTIONAL)</label>
                        <input
                          id="add-manual-price"
                          className="vault-input"
                          type="number"
                          min="0"
                          step="any"
                          placeholder="選填即時或手動市價"
                          disabled={mode === 'demo'}
                          value={manualPriceInput}
                          onChange={(e) => setManualPriceInput(e.target.value)}
                        />
                      </>
                    )}
                  </div>
                  <div className="vault-field">
                    <label htmlFor="add-long-term-target-price">LONG-TERM TARGET PRICE</label>
                    <input
                      id="add-long-term-target-price"
                      className="vault-input"
                      type="number"
                      min="0"
                      step="any"
                      placeholder="選填長期目標價"
                      disabled={mode === 'demo'}
                      value={longTermTargetPriceInput}
                      onChange={(e) => setLongTermTargetPriceInput(e.target.value)}
                    />
                  </div>
                </div>
                {holdingError && (
                  <p className="meta-eyebrow" role="alert">
                    {holdingError}
                  </p>
                )}
                <div className="vault-actions">
                  <button type="submit" className="primary-btn" disabled={mode === 'demo'}>
                    <span>ADD HOLDING</span>
                  </button>
                </div>
              </form>
            </section>

            {/* Panel 3: Cash Reserves */}
            <section className="vault-panel" aria-label="Cash Reserves">
              <div className="vault-panel-head">
                <span className="vault-panel-title">03 / MULTI-CURRENCY CASH RESERVES</span>
                <span className="micro-caption">{`TARGET ${doc.targetCashWeightPct ?? 0}%`}</span>
              </div>
              <form className="vault-form" onSubmit={handleCashSubmit}>
                <div className="vault-form-row">
                  <div className="vault-field">
                    <label htmlFor="vault-cash-twd">TWD CASH</label>
                    <input
                      id="vault-cash-twd"
                      className="vault-input"
                      type="number"
                      min="0"
                      step="any"
                      disabled={mode === 'demo'}
                      value={cashTwdInput}
                      onChange={(e) => setCashTwdInput(e.target.value)}
                    />
                  </div>
                  <div className="vault-field">
                    <label htmlFor="vault-cash-usd">USD CASH</label>
                    <input
                      id="vault-cash-usd"
                      className="vault-input"
                      type="number"
                      min="0"
                      step="any"
                      disabled={mode === 'demo'}
                      value={cashUsdInput}
                      onChange={(e) => setCashUsdInput(e.target.value)}
                    />
                  </div>
                  <div className="vault-field">
                    <label htmlFor="vault-cash-jpy">JPY CASH</label>
                    <input
                      id="vault-cash-jpy"
                      className="vault-input"
                      type="number"
                      min="0"
                      step="any"
                      disabled={mode === 'demo'}
                      value={cashJpyInput}
                      onChange={(e) => setCashJpyInput(e.target.value)}
                    />
                  </div>
                </div>
                <div className="vault-form-row two-col">
                  <div className="vault-field">
                    <label htmlFor="vault-cash-target">TARGET CASH WEIGHT (%)</label>
                    <input
                      id="vault-cash-target"
                      className="vault-input"
                      type="number"
                      min="0"
                      max="100"
                      step="any"
                      disabled={mode === 'demo'}
                      value={cashTargetInput}
                      onChange={(e) => setCashTargetInput(e.target.value)}
                    />
                  </div>
                </div>
                {cashError && (
                  <p className="meta-eyebrow" role="alert">
                    {cashError}
                  </p>
                )}
                <div className="vault-actions">
                  <button type="submit" className="primary-btn" disabled={mode === 'demo'}>
                    <span>SAVE CASH RESERVES</span>
                  </button>
                </div>
              </form>
            </section>

            {/* Panel 4: Mode & Archive Backup */}
            <section className="vault-panel" aria-label="Mode and Archive Backup">
              <div className="vault-panel-head">
                <span className="vault-panel-title">04 / ARCHIVE MODE &amp; JSON BACKUP</span>
                <span className="micro-caption">LOCAL-FIRST PORTABILITY</span>
              </div>
              <div className="vault-actions">
                <button
                  type="button"
                  className={mode === 'real' ? 'primary-btn' : 'secondary-btn'}
                  onClick={() => onToggleMode('real')}
                >
                  <span>LOCAL VAULT</span>
                </button>
                <button
                  type="button"
                  className={mode === 'demo' ? 'primary-btn' : 'secondary-btn'}
                  onClick={() => onToggleMode('demo')}
                >
                  <span>DEMO SAMPLE</span>
                </button>
                <button type="button" className="secondary-btn" onClick={onExportJson}>
                  <span>EXPORT JSON</span>
                </button>
                <input
                  ref={importInputRef}
                  type="file"
                  accept=".json,application/json"
                  style={{ display: 'none' }}
                  onChange={handleFileChange}
                />
                <button
                  type="button"
                  className="secondary-btn"
                  onClick={() => importInputRef.current?.click()}
                >
                  <span>IMPORT JSON</span>
                </button>
                {mode === 'real' && !confirmClear && (
                  <button
                    type="button"
                    className="secondary-btn danger-btn"
                    onClick={() => setConfirmClear(true)}
                  >
                    <span>CLEAR LOCAL DATA</span>
                  </button>
                )}
                {mode === 'real' && confirmClear && (
                  <>
                    <button
                      type="button"
                      className="secondary-btn danger-btn"
                      onClick={() => {
                        setConfirmClear(false);
                        onClearLocalData();
                      }}
                    >
                      <span>CONFIRM CLEAR</span>
                    </button>
                    <button
                      type="button"
                      className="secondary-btn"
                      onClick={() => setConfirmClear(false)}
                    >
                      <span>CANCEL</span>
                    </button>
                  </>
                )}
              </div>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
}

export default VaultView;
