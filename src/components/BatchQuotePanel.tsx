import { useEffect, useState, type FormEvent } from 'react';
import { isDateStale, type BatchQuoteUpdate } from '../lib/desk';
import type { HoldingValuation } from '../lib/portfolio';

export interface BatchQuotePanelProps {
  isOpen: boolean;
  holdings: HoldingValuation[];
  mode: 'real' | 'demo';
  defaultAsOf: string;
  onClose: () => void;
  onSwitchToLocal: () => void;
  onApplyBatchQuotes: (updates: BatchQuoteUpdate[], asOf: string) => string | null;
}

function formatPrice(value?: number): string {
  if (value === undefined || !Number.isFinite(value)) return '--';
  return value.toLocaleString('zh-TW', { maximumFractionDigits: 4 });
}

export function BatchQuotePanel({
  isOpen,
  holdings,
  mode,
  defaultAsOf,
  onClose,
  onSwitchToLocal,
  onApplyBatchQuotes,
}: BatchQuotePanelProps) {
  const isDemo = mode === 'demo';
  const [asOfInput, setAsOfInput] = useState(defaultAsOf);
  const [priceDrafts, setPriceDrafts] = useState<Record<number, string>>({});
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const nextDrafts: Record<number, string> = {};
    holdings.forEach((item, idx) => {
      nextDrafts[idx] = item.quote?.price ? String(item.quote.price) : '';
    });
    setPriceDrafts(nextDrafts);
    setAsOfInput(defaultAsOf);
    setFormError(null);
  }, [isOpen, holdings, defaultAsOf]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const dirtyEntries = holdings
    .map((item, idx) => {
      const initial = item.quote?.price ? String(item.quote.price) : '';
      const draft = (priceDrafts[idx] ?? initial).trim();
      const isDirty = draft !== initial && draft !== '';
      return { item, idx, draft, isDirty };
    })
    .filter((entry) => entry.isDirty);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (isDemo) {
      setFormError('示範模式唯讀，請切換至本機保險庫後再更新報價。');
      return;
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(asOfInput.trim())) {
      setFormError('請輸入有效的 YYYY-MM-DD 報價日期。');
      return;
    }
    if (dirtyEntries.length === 0) {
      setFormError('請至少修改一筆標的新報價。');
      return;
    }

    const updates: BatchQuoteUpdate[] = [];
    for (const entry of dirtyEntries) {
      const parsed = Number(entry.draft);
      if (!Number.isFinite(parsed) || parsed <= 0) {
        setFormError(`${entry.item.instrument.symbol} 的報價必須為大於零的有限數字。`);
        return;
      }
      updates.push({ holdingIndex: entry.idx, price: parsed });
    }

    const err = onApplyBatchQuotes(updates, asOfInput.trim());
    if (err) {
      setFormError(err);
      return;
    }
    setFormError(null);
  };

  return (
    <div
      className="batch-modal-backdrop"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="batch-modal-panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby="batch-quote-title"
      >
        <div className="drawer-head">
          <div>
            <div className="meta-eyebrow">BATCH QUOTES // 批次手動報價</div>
            <h2 id="batch-quote-title">批次更新持倉市價</h2>
          </div>
          <button type="button" className="secondary-btn" onClick={onClose} aria-label="Close">
            × CLOSE
          </button>
        </div>

        {isDemo && (
          <div className="demo-banner" role="note">
            <span className="mono-num">DEMO MODE // READ-ONLY 示範模式唯讀</span>
            <button type="button" className="primary-btn" onClick={onSwitchToLocal}>
              <span>SWITCH TO LOCAL</span>
            </button>
          </div>
        )}

        <form className="vault-form" onSubmit={handleSubmit}>
          <div className="vault-form-row two-col">
            <div className="vault-field">
              <label htmlFor="batch-asof-date">AS OF DATE</label>
              <input
                id="batch-asof-date"
                className="vault-input"
                type="date"
                disabled={isDemo}
                value={asOfInput}
                onChange={(e) => setAsOfInput(e.target.value)}
              />
            </div>
            <div className="vault-field">
              <label>PENDING CHANGES</label>
              <div className="vault-input" aria-live="polite">
                {`${dirtyEntries.length} / ${holdings.length} MODIFIED`}
              </div>
            </div>
          </div>

          <div className="batch-quote-list">
            {holdings.length === 0 ? (
              <p className="micro-caption">尚無持倉標的。</p>
            ) : (
              holdings.map((item, idx) => {
                const quote = item.quote;
                const stale = item.instrument.quantity > 0 && (!quote || isDateStale(quote.asOf));
                const draftValue =
                  priceDrafts[idx] !== undefined
                    ? priceDrafts[idx]
                    : quote?.price
                      ? String(quote.price)
                      : '';
                return (
                  <div
                    key={`${item.instrument.market}:${item.instrument.symbol}`}
                    className="batch-quote-row"
                  >
                    <div className="desk-cell-symbol">
                      <div className="desk-symbol-line">
                        <span className="market-tag">{item.instrument.market}</span>
                        <span className="symbol">{item.instrument.symbol}</span>
                        {stale && <span className="desk-stale-tag">STALE &gt;3D</span>}
                      </div>
                      <span className="name">{item.instrument.name}</span>
                      <span className="micro-caption">
                        {quote
                          ? `CURRENT: ${formatPrice(quote.price)} ${quote.currency} (${quote.asOf})`
                          : `NO QUOTE · ${item.currency}`}
                      </span>
                    </div>
                    <div className="vault-field">
                      <label htmlFor={`batch-price-${idx}`}>{`NEW PRICE (${item.currency})`}</label>
                      <input
                        id={`batch-price-${idx}`}
                        className="vault-input"
                        type="number"
                        min="0"
                        step="any"
                        disabled={isDemo}
                        placeholder="輸入最新價格"
                        value={draftValue}
                        onChange={(e) => {
                          const val = e.target.value;
                          setPriceDrafts((prev) => ({ ...prev, [idx]: val }));
                        }}
                      />
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {formError && (
            <p role="alert" className="meta-eyebrow">
              {formError}
            </p>
          )}

          <div className="vault-actions" style={{ justifyContent: 'flex-end' }}>
            <button type="button" className="secondary-btn" onClick={onClose}>
              CANCEL
            </button>
            <button type="submit" className="primary-btn" disabled={isDemo || holdings.length === 0}>
              <span>{`APPLY ${dirtyEntries.length} UPDATES`}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default BatchQuotePanel;
