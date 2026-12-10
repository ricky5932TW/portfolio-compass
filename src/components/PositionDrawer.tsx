import { useEffect, useState, type FormEvent } from 'react';
import {
  createManualQuote,
  recommendWholeShareTrade,
  targetPriceGapFromCostPct,
  targetPriceGapPct,
  type HoldingValuation,
  type Instrument,
  type Market,
} from '../lib/portfolio';
import { isDateStale } from '../lib/desk';

export interface PositionDrawerProps {
  holding: HoldingValuation | undefined;
  holdingIndex: number;
  isOpen: boolean;
  minimumShares: number;
  mode: 'real' | 'demo';
  defaultAsOf: string;
  availableCash: number;
  onClose: () => void;
  onSwitchToLocal: () => void;
  onQuickQuote: (index: number, price: number, asOf: string) => string | null;
  onExecuteTrade: (input: {
    holdingIndex: number;
    side: 'buy' | 'sell';
    shares: number;
    price: number;
    syncCash: boolean;
  }) => string | null;
  onUpdateHolding: (
    index: number,
    updated: Instrument,
    meta?: { manualQuoteCleared?: boolean },
  ) => string | null;
  onDeleteHolding: (index: number) => void;
  quoteServiceOnline?: boolean;
  onClearManualQuote?: (index: number, market: Market, symbol: string) => void;
}

const fmtTwd = (v?: number) =>
  v === undefined || !Number.isFinite(v) ? '--' : `NT$ ${Math.round(v).toLocaleString('zh-TW')}`;
const fmtPct = (v?: number | null) =>
  v === undefined || v === null || !Number.isFinite(v) ? '--' : `${v.toFixed(1)}%`;
const fmtNum = (v?: number) =>
  v === undefined || !Number.isFinite(v) ? '--' : v.toLocaleString('zh-TW', { maximumFractionDigits: 4 });

export function PositionDrawer(props: PositionDrawerProps) {
  const {
    holding,
    holdingIndex,
    isOpen,
    minimumShares,
    mode,
    defaultAsOf,
    availableCash,
    onClose,
  } = props;
  const isDemo = mode === 'demo';
  const isLiveLocal = Boolean(props.quoteServiceOnline && mode === 'real');
  const instrument = holding?.instrument;
  const currency = holding?.currency ?? 'TWD';
  const quote = holding?.quote;

  const [quickOverrideOpen, setQuickOverrideOpen] = useState(false);
  const [quickPrice, setQuickPrice] = useState('');
  const [quickAsOf, setQuickAsOf] = useState(defaultAsOf);
  const [quickError, setQuickError] = useState<string | null>(null);
  const [side, setSide] = useState<'buy' | 'sell'>('buy');
  const [tradeShares, setTradeShares] = useState('');
  const [tradePrice, setTradePrice] = useState('');
  const [syncCash, setSyncCash] = useState(true);
  const [tradeError, setTradeError] = useState<string | null>(null);
  const [editOpen, setEditOpen] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [editQty, setEditQty] = useState('');
  const [editTargetWeight, setEditTargetWeight] = useState('');
  const [editAvgCost, setEditAvgCost] = useState('');
  const [editLongTermTarget, setEditLongTermTarget] = useState('');
  const [editManualPrice, setEditManualPrice] = useState('');
  const [editManualAsOf, setEditManualAsOf] = useState(defaultAsOf);
  const [editError, setEditError] = useState<string | null>(null);

  useEffect(() => {
    setQuickOverrideOpen(false);
    setQuickPrice(quote?.price ? String(quote.price) : '');
    setQuickAsOf(quote?.asOf || defaultAsOf);
    setQuickError(null);
    setSide('buy');
    setTradeShares('');
    setTradePrice(quote?.price ? String(quote.price) : '');
    setSyncCash(true);
    setTradeError(null);
    setEditOpen(false);
    setConfirmDelete(false);
    setEditError(null);
    if (instrument) {
      setEditQty(String(instrument.quantity));
      setEditTargetWeight(String(instrument.targetWeightPct));
      setEditAvgCost(String(instrument.averageCost));
      setEditLongTermTarget(instrument.longTermTargetPrice ? String(instrument.longTermTargetPrice) : '');
      setEditManualPrice(instrument.manualPriceOverride ? String(instrument.manualPriceOverride.price) : '');
      setEditManualAsOf(instrument.manualPriceOverride?.asOf || defaultAsOf);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [holdingIndex, instrument?.symbol, isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;
  if (!holding || !instrument) {
    return (
      <>
        <div className="drawer-backdrop" onClick={props.onClose} aria-hidden="true" />
        <aside className="position-drawer" role="dialog" aria-modal="true" aria-label="Position">
          <div className="drawer-head">
            <div><div className="meta-eyebrow">POSITION</div><h2>尚無選取標的</h2></div>
            <button type="button" className="secondary-btn" onClick={props.onClose}>× CLOSE</button>
          </div>
        </aside>
      </>
    );
  }

  const stale = isDateStale(quote?.asOf);
  const trade = recommendWholeShareTrade(holding.differenceNative, quote?.price, minimumShares);
  let actionLabel = 'HOLD';
  let actionClass = '';
  if (trade && trade.shares > 0) {
    if (trade.side === 'buy') { actionLabel = `BUY ${trade.shares.toLocaleString('zh-TW')} SH`; actionClass = 'action-buy'; }
    else if (trade.side === 'sell') { actionLabel = `SELL ${trade.shares.toLocaleString('zh-TW')} SH`; actionClass = 'action-sell'; }
  } else if (!trade) actionLabel = 'NO QUOTE DATA';

  const pnl = holding.unrealizedPlTwd;
  const pnlClass = pnl === undefined ? '' : pnl >= 0 ? 'pnl-pos' : 'pnl-neg';
  const gapFromPrice = targetPriceGapPct(quote?.price, instrument.longTermTargetPrice);
  const gapFromCost = targetPriceGapFromCostPct(instrument.averageCost, instrument.longTermTargetPrice);

  const parsedShares = Number(tradeShares);
  const parsedPrice = Number(tradePrice);
  const previewQty = Number.isFinite(parsedShares) && parsedShares > 0
    ? (side === 'buy' ? instrument.quantity + parsedShares : Math.max(instrument.quantity - parsedShares, 0))
    : instrument.quantity;
  const previewAvg = side === 'buy' && Number.isFinite(parsedShares) && parsedShares > 0 && Number.isFinite(parsedPrice) && parsedPrice > 0
    ? (instrument.quantity === 0 ? parsedPrice : (instrument.quantity * instrument.averageCost + parsedShares * parsedPrice) / (instrument.quantity + parsedShares))
    : instrument.averageCost;
  const oversell = side === 'sell' && Number.isFinite(parsedShares) && parsedShares > instrument.quantity;

  const submitQuick = (e: FormEvent) => {
    e.preventDefault();
    if (isDemo) { setQuickError('示範模式唯讀，請切換至本機保險庫。'); return; }
    const price = Number(quickPrice);
    if (!Number.isFinite(price) || price <= 0) { setQuickError('價格必須為大於零的有限數字。'); return; }
    if (!quickAsOf) { setQuickError('請選擇報價日期。'); return; }
    const err = props.onQuickQuote(holdingIndex, price, quickAsOf);
    setQuickError(err);
  };

  const submitTrade = (e: FormEvent) => {
    e.preventDefault();
    if (isDemo) { setTradeError('示範模式唯讀，請切換至本機保險庫。'); return; }
    if (!Number.isFinite(parsedShares) || parsedShares <= 0) { setTradeError('股數必須為大於零的有限數字。'); return; }
    if (!Number.isFinite(parsedPrice) || parsedPrice <= 0) { setTradeError('價格必須為大於零的有限數字。'); return; }
    if (oversell) { setTradeError('賣出股數不可超過目前持有股數。'); return; }
    const err = props.onExecuteTrade({ holdingIndex, side, shares: parsedShares, price: parsedPrice, syncCash });
    setTradeError(err);
  };

  const submitEdit = (e: FormEvent) => {
    e.preventDefault();
    if (isDemo) { setEditError('示範模式唯讀，請切換至本機保險庫。'); return; }
    const quantity = Number(editQty);
    const targetWeightPct = Number(editTargetWeight);
    const averageCost = Number(editAvgCost);
    if (!Number.isFinite(quantity) || quantity < 0) { setEditError('持有股數必須為大於等於零的有限數字。'); return; }
    if (!Number.isFinite(targetWeightPct) || targetWeightPct < 0 || targetWeightPct > 100) { setEditError('目標權重必須介於 0% 至 100% 之間。'); return; }
    if (!Number.isFinite(averageCost) || averageCost < 0) { setEditError('平均成本必須為大於等於零的有限數字。'); return; }
    let longTermTargetPrice: number | undefined;
    if (editLongTermTarget.trim() !== '') {
      longTermTargetPrice = Number(editLongTermTarget);
      if (!Number.isFinite(longTermTargetPrice) || longTermTargetPrice <= 0) { setEditError('長期目標價必須為大於零的數字。'); return; }
    }
    let manualPriceOverride = instrument.manualPriceOverride;
    let manualQuoteCleared = false;
    if (editManualPrice.trim() === '') {
      manualQuoteCleared = Boolean(instrument.manualPriceOverride);
      manualPriceOverride = undefined;
    } else {
      const q = createManualQuote(instrument.market, instrument.symbol, Number(editManualPrice), editManualAsOf || defaultAsOf);
      if (!q) { setEditError('手動市價需為大於零的數字，且日期格式為 YYYY-MM-DD。'); return; }
      manualPriceOverride = q;
    }
    const updated: Instrument = { ...instrument, quantity, targetWeightPct, averageCost };
    if (longTermTargetPrice !== undefined) updated.longTermTargetPrice = longTermTargetPrice;
    else delete updated.longTermTargetPrice;
    if (manualPriceOverride) updated.manualPriceOverride = manualPriceOverride;
    else delete updated.manualPriceOverride;
    const err = props.onUpdateHolding(holdingIndex, updated, manualQuoteCleared ? { manualQuoteCleared: true } : undefined);
    if (err) { setEditError(err); return; }
    setEditError(null);
    setEditOpen(false);
  };

  return (
    <>
      <div className="drawer-backdrop" onClick={props.onClose} aria-hidden="true" />
      <aside className="position-drawer" role="dialog" aria-modal="true" aria-label={`${instrument.market} ${instrument.symbol} ${instrument.name}`}>
        <div className="drawer-head">
          <div>
            <div className="meta-eyebrow">{`${instrument.market} · ${instrument.symbol}`}</div>
            <h2>{instrument.name}</h2>
            <div className="mono-num">
              {quote ? `${fmtNum(quote.price)} ${quote.currency} · ${quote.source} · ${quote.asOf}` : 'MISSING QUOTE'}
              {stale && <span className="desk-stale-tag"> STALE &gt;3D</span>}
            </div>
          </div>
          <button type="button" className="secondary-btn" onClick={props.onClose} aria-label="Close">× CLOSE</button>
        </div>

        {isDemo && (
          <div className="demo-banner" role="note">
            <span className="mono-num">DEMO MODE // READ-ONLY 示範模式唯讀</span>
            <button type="button" className="primary-btn" onClick={props.onSwitchToLocal}><span>SWITCH TO LOCAL</span></button>
          </div>
        )}

        <section className="drawer-section" aria-label="Decision">
          <div className="drawer-spec-grid">
            <div className="spec-cell"><span>CURRENT VALUE (TWD)</span><strong>{fmtTwd(holding.currentValueTwd)}</strong></div>
            <div className="spec-cell"><span>ACTUAL / TARGET WEIGHT</span><strong>{`${fmtPct(holding.currentWeightPct)} / ${fmtPct(instrument.targetWeightPct)}`}</strong></div>
            <div className="spec-cell"><span>WHOLE-SHARE ACTION</span><strong className={actionClass}>{actionLabel}</strong></div>
            <div className="spec-cell"><span>UNREALIZED P&amp;L</span><strong className={pnlClass}>{pnl === undefined ? '--' : `${fmtTwd(pnl)} (${fmtPct(holding.unrealizedPlPct)})`}</strong></div>
          </div>
        </section>

        <section className="drawer-section" aria-label="Swing-trader target metrics">
          <h3>SWING TARGET / 目標價</h3>
          <div className="drawer-spec-grid">
            <div className="spec-cell"><span>AVERAGE COST</span><strong>{`${fmtNum(instrument.averageCost)} ${currency}`}</strong></div>
            <div className="spec-cell"><span>LONG-TERM TARGET PRICE</span><strong>{instrument.longTermTargetPrice ? `${fmtNum(instrument.longTermTargetPrice)} ${currency}` : '--'}</strong></div>
            <div className="spec-cell"><span>GAP FROM CURRENT PRICE</span><strong>{fmtPct(gapFromPrice)}</strong></div>
            <div className="spec-cell"><span>GAP FROM COST BASIS</span><strong>{fmtPct(gapFromCost)}</strong></div>
          </div>
          <p className="mono-num">{`${fmtNum(instrument.quantity)} 股 · 最小整股 ${minimumShares} 股`}</p>
        </section>

        <section className="drawer-section" aria-label="Quick quote">
          {isLiveLocal ? (
            <>
              <button
                type="button"
                className="override-toggle-btn"
                aria-expanded={quickOverrideOpen}
                onClick={() => setQuickOverrideOpen((v) => !v)}
              >
                手動覆寫報價 / MANUAL OVERRIDE
              </button>
              {instrument.manualPriceOverride && (
                <div className="override-active-bar">
                  <span>手動覆寫中</span>
                  <button
                    type="button"
                    className="secondary-btn"
                    onClick={() => props.onClearManualQuote?.(holdingIndex, instrument.market, instrument.symbol)}
                  >
                    恢復即時報價
                  </button>
                </div>
              )}
            </>
          ) : (
            <h3>QUICK QUOTE / 快速報價</h3>
          )}
          {(!isLiveLocal || quickOverrideOpen) && (
          <form onSubmit={submitQuick} className="vault-form">
            <div className="vault-form-row two-col">
              <div className="vault-field">
                <label htmlFor="drawer-quick-price">{`PRICE (${currency})`}</label>
                <input id="drawer-quick-price" className="vault-input" type="number" min="0" step="any" disabled={isDemo} value={quickPrice} onChange={(e) => setQuickPrice(e.target.value)} />
              </div>
              <div className="vault-field">
                <label htmlFor="drawer-quick-asof">AS OF</label>
                <input id="drawer-quick-asof" className="vault-input" type="date" disabled={isDemo} value={quickAsOf} onChange={(e) => setQuickAsOf(e.target.value)} />
              </div>
            </div>
            {quickError && <p role="alert" className="meta-eyebrow">{quickError}</p>}
            <div className="vault-actions"><button type="submit" className="primary-btn" disabled={isDemo}><span>SAVE QUOTE</span></button></div>
          </form>
          )}
        </section>

        <section className="drawer-section" aria-label="Quick trade logger">
          <h3>QUICK TRADE LOGGER / 快速交易紀錄</h3>
          <form onSubmit={submitTrade} className="vault-form">
            <div className="segmented-control" role="tablist" aria-label="Trade side">
              <button type="button" className={side === 'buy' ? 'active' : ''} aria-pressed={side === 'buy'} disabled={isDemo} onClick={() => setSide('buy')}>BUY 買入</button>
              <button type="button" className={side === 'sell' ? 'active' : ''} aria-pressed={side === 'sell'} disabled={isDemo} onClick={() => setSide('sell')}>SELL 賣出</button>
            </div>
            <div className="vault-form-row two-col">
              <div className="vault-field">
                <label htmlFor="drawer-trade-shares">SHARES</label>
                <input id="drawer-trade-shares" className="vault-input" type="number" min="0" step="any" disabled={isDemo} value={tradeShares} onChange={(e) => setTradeShares(e.target.value)} />
              </div>
              <div className="vault-field">
                <label htmlFor="drawer-trade-price">EXECUTION PRICE</label>
                <input id="drawer-trade-price" className="vault-input" type="number" min="0" step="any" disabled={isDemo} value={tradePrice} onChange={(e) => setTradePrice(e.target.value)} />
              </div>
            </div>
            <div className="trade-preview-box">
              <span>{`RESULTING QTY: ${fmtNum(previewQty)} 股`}</span>
              <span>{side === 'buy' ? `NEW AVG COST: ${fmtNum(previewAvg)} ${currency}` : `AVG COST KEPT: ${fmtNum(instrument.averageCost)} ${currency}`}</span>
              {oversell && <span role="alert" className="pnl-neg">⚠ 賣出股數超過持有股數，不可送出。</span>}
            </div>
            <label className="mono-num">
              <input type="checkbox" checked={syncCash} disabled={isDemo} onChange={(e) => setSyncCash(e.target.checked)} />
              {` 同步調整 ${currency} 現金儲備（可用：${fmtNum(availableCash)}）`}
            </label>
            {tradeError && <p role="alert" className="meta-eyebrow">{tradeError}</p>}
            <div className="vault-actions">
              <button type="submit" className="primary-btn" disabled={isDemo || oversell}><span>{side === 'buy' ? 'RECORD BUY' : 'RECORD SELL'}</span></button>
            </div>
          </form>
        </section>

        <section className="drawer-section" aria-label="Full edit and delete">
          <button type="button" className="secondary-btn" onClick={() => { setEditOpen((v) => !v); setConfirmDelete(false); }}>
            {editOpen ? 'CLOSE FULL EDIT' : 'FULL EDIT / 完整編輯'}
          </button>
          {!confirmDelete ? (
            <button type="button" className="secondary-btn danger-btn" disabled={isDemo} onClick={() => setConfirmDelete(true)}>DELETE POSITION</button>
          ) : (
            <>
              <span className="mono-num">確定刪除此持倉？</span>
              <button type="button" className="secondary-btn danger-btn" disabled={isDemo} onClick={() => props.onDeleteHolding(holdingIndex)}>CONFIRM DELETE</button>
              <button type="button" className="secondary-btn" onClick={() => setConfirmDelete(false)}>CANCEL</button>
            </>
          )}
          {editOpen && (
            <form onSubmit={submitEdit} className="vault-form">
              <div className="vault-form-row">
                <div className="vault-field"><label htmlFor="drawer-edit-qty">SHARES (數量)</label><input id="drawer-edit-qty" className="vault-input" type="number" min="0" step="any" disabled={isDemo} value={editQty} onChange={(e) => setEditQty(e.target.value)} /></div>
                <div className="vault-field"><label htmlFor="drawer-edit-target">TARGET WEIGHT (%)</label><input id="drawer-edit-target" className="vault-input" type="number" min="0" max="100" step="any" disabled={isDemo} value={editTargetWeight} onChange={(e) => setEditTargetWeight(e.target.value)} /></div>
                <div className="vault-field"><label htmlFor="drawer-edit-cost">{`AVG COST (${currency})`}</label><input id="drawer-edit-cost" className="vault-input" type="number" min="0" step="any" disabled={isDemo} value={editAvgCost} onChange={(e) => setEditAvgCost(e.target.value)} /></div>
              </div>
              <div className="vault-form-row two-col">
                <div className="vault-field"><label htmlFor="drawer-edit-target-price">{`LONG-TERM TARGET PRICE (${currency})`}</label><input id="drawer-edit-target-price" className="vault-input" type="number" min="0" step="any" disabled={isDemo} value={editLongTermTarget} onChange={(e) => setEditLongTermTarget(e.target.value)} /></div>
                <div className="vault-field"><label htmlFor="drawer-edit-manual">{`MANUAL PRICE OVERRIDE (${currency})`}</label><input id="drawer-edit-manual" className="vault-input" type="number" min="0" step="any" placeholder="留空清除手動報價" disabled={isDemo} value={editManualPrice} onChange={(e) => setEditManualPrice(e.target.value)} /></div>
              </div>
              <div className="vault-field"><label htmlFor="drawer-edit-manual-asof">MANUAL PRICE AS OF</label><input id="drawer-edit-manual-asof" className="vault-input" type="date" disabled={isDemo} value={editManualAsOf} onChange={(e) => setEditManualAsOf(e.target.value)} /></div>
              {editError && <p role="alert" className="meta-eyebrow">{editError}</p>}
              <div className="vault-actions"><button type="submit" className="primary-btn" disabled={isDemo}><span>SAVE CHANGES</span></button></div>
            </form>
          )}
        </section>
      </aside>
    </>
  );
}

export default PositionDrawer;
