import { useState } from 'react';
import {
  type DeskMarketFilter,
  buildDeskRows,
  computeDeskKpis,
  filterDeskRows,
  sortDeskRows,
} from '../lib/desk';
import type {
  FxRates,
  MarketMinimumShares,
  PortfolioDocument,
  PortfolioValuation,
} from '../lib/portfolio';

export interface DeskViewProps {
  valuation: PortfolioValuation;
  cash: PortfolioDocument['cash'];
  fx: FxRates | null;
  marketMinimumShares: MarketMinimumShares;
  mode: 'real' | 'demo';
  onSelectHolding: (originalIndex: number) => void;
  onOpenBatchQuotes: () => void;
  onOpenVaultFx: () => void;
  onOpenVault: () => void;
  onSwitchToLocal: () => void;
  quoteServiceOnline?: boolean;
  isRefreshingQuotes?: boolean;
  lastQuoteSyncAt?: string | null;
  quoteRateLimited?: boolean;
  onRefreshQuotes?: () => void;
}

/** Always Asia/Taipei HH:MM (truncating, never browser-local); '' when invalid. */
export function formatSyncTime(iso?: string | null): string {
  if (!iso) return '';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleTimeString('zh-TW', {
    timeZone: 'Asia/Taipei',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
}

const MARKET_FILTERS: DeskMarketFilter[] = ['ALL', 'TW', 'US', 'JP'];

function formatTwd(value?: number): string {
  if (value === undefined || !Number.isFinite(value)) return '--';
  return `NT$ ${Math.round(value).toLocaleString('zh-TW')}`;
}

function formatPct(value?: number): string {
  if (value === undefined || !Number.isFinite(value)) return '--';
  return `${value.toFixed(1)}%`;
}

export function DeskView({
  valuation,
  cash,
  fx,
  marketMinimumShares,
  mode,
  onSelectHolding,
  onOpenBatchQuotes,
  onOpenVaultFx,
  onOpenVault,
  onSwitchToLocal,
  quoteServiceOnline = false,
  isRefreshingQuotes = false,
  lastQuoteSyncAt = null,
  quoteRateLimited = false,
  onRefreshQuotes,
}: DeskViewProps) {
  const isLiveLocal = Boolean(quoteServiceOnline && mode === 'real');
  const syncTime = formatSyncTime(lastQuoteSyncAt);
  const [marketFilter, setMarketFilter] = useState<DeskMarketFilter>('ALL');
  const [actionableOnly, setActionableOnly] = useState<boolean>(false);

  const rows = sortDeskRows(buildDeskRows(valuation, marketMinimumShares));
  const filteredRows = filterDeskRows(rows, marketFilter, actionableOnly);
  const kpis = computeDeskKpis(valuation, rows, fx, cash);

  const hasStaleData = kpis.staleQuoteCount > 0 || kpis.fxStale;
  const freshnessPrimary =
    kpis.staleQuoteCount > 0
      ? `${kpis.staleQuoteCount} QUOTE${kpis.staleQuoteCount > 1 ? 'S' : ''} STALE`
      : kpis.fxStale
        ? 'FX STALE'
        : 'ALL FRESH (≤3D)';
  const freshnessSub =
    isLiveLocal && onRefreshQuotes && hasStaleData
      ? 'CLICK TO REFRESH LIVE →'
      : kpis.staleQuoteCount > 0
        ? 'UPDATE BATCH QUOTES →'
        : kpis.fxStale
          ? 'UPDATE VAULT FX →'
          : 'QUOTES & FX CURRENT';

  const handleFreshnessClick = () => {
    if (isLiveLocal && onRefreshQuotes) {
      onRefreshQuotes();
    } else if (kpis.staleQuoteCount > 0) {
      onOpenBatchQuotes();
    } else {
      onOpenVaultFx();
    }
  };

  return (
    <div className="inner-shell">
      {mode === 'demo' && (
        <div className="demo-banner" role="note">
          <span className="mono-num">MODE // DEMO (READ-ONLY) · 示範模式唯讀</span>
          <button type="button" className="primary-btn" onClick={onSwitchToLocal}>
            <span>SWITCH TO LOCAL</span>
          </button>
        </div>
      )}

      <div className="kpi-strip">
        <div className="kpi-cell">
          <span className="micro-caption">TOTAL ASSETS</span>
          <span className="kpi-value mono-num">
            {valuation.complete ? formatTwd(kpis.totalAssetsTwd) : '--'}
          </span>
          <span
            className={`mono-num ${
              kpis.totalUnrealizedPlPct !== undefined
                ? kpis.totalUnrealizedPlPct >= 0
                  ? 'pnl-pos'
                  : 'pnl-neg'
                : ''
            }`}
          >
            {kpis.totalUnrealizedPlPct !== undefined
              ? `P&L ${kpis.totalUnrealizedPlPct >= 0 ? '+' : ''}${kpis.totalUnrealizedPlPct.toFixed(1)}%`
              : '--'}
          </span>
        </div>
        <div className="kpi-cell">
          <span className="micro-caption">REBALANCE QUEUE</span>
          <span className="kpi-value mono-num">{kpis.actionableCount} ACTIONABLE</span>
          <span className="mono-num">
            {valuation.complete ? `${formatTwd(kpis.totalAbsDriftTwd)} ABS DRIFT` : '--'}
          </span>
        </div>
        <div className="kpi-cell">
          <span className="micro-caption">CASH LEVEL</span>
          <span className="kpi-value mono-num">
            {kpis.actualCashPct !== undefined ? `${kpis.actualCashPct.toFixed(1)}%` : '--'}
          </span>
          <span className="mono-num">TARGET {kpis.targetCashWeightPct.toFixed(0)}%</span>
        </div>
        {hasStaleData ? (
          <button
            type="button"
            className="kpi-cell kpi-cell-clickable"
            onClick={handleFreshnessClick}
          >
            <span className="micro-caption">DATA FRESHNESS</span>
            <span className="kpi-value mono-num kpi-stale-value">{freshnessPrimary}</span>
            <span className="mono-num">{freshnessSub}</span>
          </button>
        ) : (
          <div className="kpi-cell">
            <span className="micro-caption">DATA FRESHNESS</span>
            <span className="kpi-value mono-num">{freshnessPrimary}</span>
            <span className="mono-num">{freshnessSub}</span>
          </div>
        )}
      </div>

      <div className="desk-toolbar">
        <div className="market-filters">
          {MARKET_FILTERS.map((filter) => (
            <button
              key={filter}
              type="button"
              className={`market-pill${marketFilter === filter ? ' active' : ''}`}
              onClick={() => setMarketFilter(filter)}
            >
              {filter}
            </button>
          ))}
        </div>
        <button
          id="btn-actionable-only"
          type="button"
          className={`actionable-pill${actionableOnly ? ' active' : ''}`}
          aria-pressed={actionableOnly}
          onClick={() => setActionableOnly((v) => !v)}
        >
          ACTIONABLE ONLY
        </button>
        {isLiveLocal ? (
          <div className="desk-quote-controls">
            <span className={`quote-status-pill ${quoteRateLimited ? 'is-warn' : 'is-online'}`}>
              {`${quoteRateLimited ? '429 RATE LIMITED · CACHE' : 'LIVE · 10M AUTO'}${syncTime ? ` · ${syncTime}` : ''}`}
            </span>
            <button type="button" className="primary-btn" disabled={isRefreshingQuotes} onClick={onRefreshQuotes}>
              {isRefreshingQuotes ? '更新中...' : '一鍵更新'}
            </button>
            <button type="button" className="secondary-btn" onClick={onOpenBatchQuotes}>
              手動覆寫
            </button>
          </div>
        ) : (
          <>
            <button type="button" className="batch-btn" onClick={onOpenBatchQuotes}>
              BATCH QUOTES
            </button>
            {mode === 'real' && (
              <>
                <span className="quote-status-pill is-offline">OFFLINE · LOCAL CACHE</span>
                {onRefreshQuotes && (
                  <button type="button" className="secondary-btn" disabled={isRefreshingQuotes} onClick={onRefreshQuotes}>
                    重試連線
                  </button>
                )}
              </>
            )}
          </>
        )}
      </div>

      {valuation.holdings.length === 0 ? (
        <div className="empty-editorial">
          <div className="meta-eyebrow">EMPTY DESK</div>
          <p className="page-lead" style={{ marginTop: 0 }}>
            目前本機保險庫尚無持倉資料。請前往 VAULT 新增第一筆標的，或切換至 Demo 範例預覽完整介面。
          </p>
          <button type="button" className="primary-btn" onClick={onOpenVault}>
            <span>OPEN VAULT TO ADD HOLDING</span>
            <span aria-hidden="true">→</span>
          </button>
        </div>
      ) : filteredRows.length === 0 ? (
        <div className="empty-editorial">
          <div className="meta-eyebrow">EMPTY DESK</div>
          <p className="page-lead" style={{ marginTop: 0 }}>
            目前所選篩選條件下尚無持倉標的。
          </p>
          <button
            type="button"
            className="primary-btn"
            onClick={() => {
              setMarketFilter('ALL');
              setActionableOnly(false);
            }}
          >
            <span>RESET FILTERS</span>
          </button>
        </div>
      ) : (
        <div className="desk-table" role="table" aria-label="Portfolio Decision Table">
          <div className="desk-table-head" role="row">
            <span role="columnheader">Instrument</span>
            <span role="columnheader">Value / P&amp;L</span>
            <span role="columnheader">Weight (Actual / Target)</span>
            <span role="columnheader">Whole-Share Action</span>
          </div>
          {filteredRows.map((row) => {
            const item = row.item;
            const pl = item.unrealizedPlTwd;
            const plClass = pl === undefined ? '' : pl >= 0 ? 'pnl-pos' : 'pnl-neg';
            const isStale = row.isQuoteStale;
            const actionBadge =
              row.action === 'BUY' ? 'action-buy' : row.action === 'SELL' ? 'action-sell' : 'action-hold';
            return (
              <button
                key={row.originalIndex}
                type="button"
                className={`desk-row${isStale ? ' desk-row-stale' : ''}`}
                onClick={() => onSelectHolding(row.originalIndex)}
              >
                <div className="desk-cell-symbol">
                  <div className="desk-symbol-line">
                    <span className="market-tag">{item.instrument.market}</span>
                    <span className="symbol">{item.instrument.symbol}</span>
                    {isStale && <span className="desk-stale-tag">STALE &gt;3D</span>}
                  </div>
                  <span className="name">{item.instrument.name}</span>
                </div>
                <div className="desk-cell-value">
                  <span className="mono-num">{formatTwd(item.currentValueTwd)}</span>
                  <span className={`pnl-text mono-num ${plClass}`}>
                    {item.unrealizedPlPct !== undefined
                      ? `${item.unrealizedPlPct >= 0 ? '+' : ''}${formatPct(item.unrealizedPlPct)}`
                      : '--'}
                  </span>
                </div>
                <div className="desk-cell-weight">
                  <span className="mono-num">
                    {item.currentWeightPct !== undefined ? `${item.currentWeightPct.toFixed(1)}%` : '--'}
                  </span>
                  <span className="mono-num">
                    {`/ ${item.instrument.targetWeightPct.toFixed(1)}% TGT`}
                  </span>
                </div>
                <div className="desk-cell-action">
                  <span className={`desk-action-badge ${actionBadge}`}>
                    {row.actionShares > 0
                      ? `${row.action} ${row.actionShares.toLocaleString('zh-TW')}`
                      : row.action}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default DeskView;
