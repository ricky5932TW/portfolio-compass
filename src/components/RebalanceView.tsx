import { useState } from 'react';
import type { DailySnapshot } from '../lib/history';
import {
  recommendWholeShareTrade,
  type MarketMinimumShares,
  type PortfolioValuation,
} from '../lib/portfolio';

export interface RebalanceViewProps {
  valuation: PortfolioValuation;
  marketMinimumShares: MarketMinimumShares;
  history: DailySnapshot[];
  onSelectHolding: (index: number) => void;
}

function formatTwd(value?: number): string {
  if (value === undefined || !Number.isFinite(value)) return '--';
  return `NT$ ${Math.round(value).toLocaleString('zh-TW')}`;
}

function formatSignedTwd(value?: number): string {
  if (value === undefined || !Number.isFinite(value)) return '--';
  const sign = value > 0 ? '+' : value < 0 ? '−' : '';
  return `${sign}NT$ ${Math.round(Math.abs(value)).toLocaleString('zh-TW')}`;
}

export function RebalanceView({
  valuation,
  marketMinimumShares,
  history,
  onSelectHolding,
}: RebalanceViewProps) {
  const [expandedTrades, setExpandedTrades] = useState<Record<string, boolean>>({});
  const [expandedDates, setExpandedDates] = useState<Record<string, boolean>>({});

  const rows = valuation.holdings
    .map((item, originalIndex) => {
      const minimumShares = marketMinimumShares[item.instrument.market] ?? 1;
      const trade = recommendWholeShareTrade(item.differenceNative, item.quote?.price, minimumShares);
      const diff = item.differenceTwd;
      let actionBadge: 'BUY' | 'SELL' | 'HOLD' = 'HOLD';
      let actionClass = 'action-hold';
      if (diff !== undefined && trade && trade.shares > 0) {
        if (diff < 0) {
          actionBadge = 'BUY';
          actionClass = 'action-buy';
        } else if (diff > 0) {
          actionBadge = 'SELL';
          actionClass = 'action-sell';
        }
      }
      return {
        item,
        originalIndex,
        minimumShares,
        trade,
        actionBadge,
        actionClass,
      };
    })
    .sort((a, b) => Math.abs(b.item.differenceTwd ?? 0) - Math.abs(a.item.differenceTwd ?? 0));

  const totalAbsDriftTwd = rows.reduce(
    (sum, r) => sum + (r.item.differenceTwd !== undefined ? Math.abs(r.item.differenceTwd) : 0),
    0,
  );
  const actionableCount = rows.filter((r) => r.actionBadge !== 'HOLD').length;
  const sortedHistory = [...history].sort((a, b) => b.date.localeCompare(a.date));

  const toggleTrade = (key: string) => {
    setExpandedTrades((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const toggleDate = (date: string) => {
    setExpandedDates((prev) => ({ ...prev, [date]: !prev[date] }));
  };

  return (
    <div className="inner-shell">
      <div className="editorial-grid">
        <aside className="side-col">
          <div className="meta-eyebrow">LEDGER</div>
          <div className="meta-block">
            <strong>TOTAL DRIFT</strong>
            <span className="mono-num">
              {valuation.complete ? formatTwd(totalAbsDriftTwd) : '--'}
            </span>
          </div>
          <div className="meta-block">
            <strong>ACTIONABLE TRADES</strong>
            <span className="mono-num">{`${actionableCount} / ${rows.length} POSITIONS`}</span>
          </div>
          <div className="meta-block">
            <strong>DAILY SNAPSHOTS</strong>
            <span className="mono-num">{`${sortedHistory.length} TAIPEI RECORDS`}</span>
          </div>
            <div className="meta-block">
            <strong>TOTAL UNREALIZED P&L</strong>
            <span className="mono-num">
              {valuation.complete && valuation.totalUnrealizedPlTwd !== undefined ? (
                <span className={valuation.totalUnrealizedPlTwd > 0 ? 'pnl-pos' : valuation.totalUnrealizedPlTwd < 0 ? 'pnl-neg' : ''}>
                  {formatSignedTwd(valuation.totalUnrealizedPlTwd)}
                </span>
              ) : (
                '--'
              )}
            </span>
          </div>
            <div className="meta-block">
            <strong>REBALANCE RULE</strong>
            <span>差額 = 現值 − 目標（正數賣出、負數買進）</span>
          </div>
        </aside>

        <div>
          <div className="page-head">
            <div className="meta-eyebrow">LEDGER // 02</div>
            <h1 className="page-title">整股再平衡與每日資產紀錄。</h1>
            <p className="page-lead">
              依偏離目標之絕對新台幣差額降冪排列，將再平衡執行動作與未實現損益完全分離，點擊任一列即可展開完整算式。
            </p>
          </div>

          <div className="note-list" aria-label="Rebalance Recommendations">
            {rows.length === 0 ? (
              <div className="note-row">
                <div className="note-head">
                  <span className="note-date">--</span>
                  <span className="note-title">尚無持倉標的進行再平衡試算</span>
                  <span className="note-tag action-hold">HOLD</span>
                </div>
              </div>
            ) : (
              rows.map(({ item, originalIndex, minimumShares, trade, actionBadge, actionClass }) => {
                const key = `${item.instrument.market}:${item.instrument.symbol}`;
                const isExpanded = !!expandedTrades[key];
                const sharesText =
                  trade && trade.shares > 0
                    ? `${actionBadge === 'BUY' ? '建議買進' : '建議賣出'} ${trade.shares.toLocaleString('zh-TW')} 股`
                    : trade === null
                      ? '缺少報價或匯率，無法試算整股'
                      : `未達最小交易單位 (${minimumShares} 股) 或已貼合目標`;

                return (
                  <div
                    key={key}
                    className={`note-row${isExpanded ? ' expanded' : ''}`}
                    role="button"
                    tabIndex={0}
                    aria-expanded={isExpanded}
                    onClick={() => toggleTrade(key)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        toggleTrade(key);
                      }
                    }}
                  >
                    <div className="note-head">
                      <span className="note-date">{key}</span>
                      <span className="note-title">
                        {`${item.instrument.name} · ${formatSignedTwd(item.differenceTwd)}`}
                      </span>
                      <span className={`note-tag ${actionClass}`}>{actionBadge}</span>
                    </div>
                    <div className="note-body mono-num">
                      <p>
                        {`目標配置 ${formatTwd(item.targetAmountTwd)} · 目前估值 ${formatTwd(item.currentValueTwd)} · 差額（現值 − 目標）${formatSignedTwd(item.differenceTwd)}。`}
                      </p>
                      <p style={{ marginTop: 8 }}>{sharesText}</p>
                      <div style={{ marginTop: 12 }}>
                        <button
                          type="button"
                          className="secondary-btn"
                          onClick={(e) => {
                            e.stopPropagation();
                            onSelectHolding(originalIndex);
                          }}
                        >
                          INSPECT / EDIT POSITION →
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          <div className="rebalance-section-head">
            <span className="meta-eyebrow">DAILY SNAPSHOT LEDGER (ASIA/TAIPEI)</span>
            <span className="micro-caption mono-num">{`${sortedHistory.length} RECORDS`}</span>
          </div>

          <div className="note-list" aria-label="Daily Snapshot History">
            {sortedHistory.length === 0 ? (
              <div className="note-row">
                <div className="note-head">
                  <span className="note-date">--</span>
                  <span className="note-title">尚無台北時間每日估值快照（完整估值後自動寫入）</span>
                  <span className="note-tag action-hold">EMPTY</span>
                </div>
              </div>
            ) : (
              sortedHistory.map((snap) => {
                const isExpanded = !!expandedDates[snap.date];
                const topItems = [...snap.allocations]
                  .sort((a, b) => b.valueTwd - a.valueTwd)
                  .slice(0, 5);
                return (
                  <div
                    key={snap.date}
                    className={`note-row${isExpanded ? ' expanded' : ''}`}
                    role="button"
                    tabIndex={0}
                    aria-expanded={isExpanded}
                    onClick={() => toggleDate(snap.date)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        toggleDate(snap.date);
                      }
                    }}
                  >
                    <div className="note-head">
                      <span className="note-date">{snap.date}</span>
                      <span className="note-title">{`總資產估值 ${formatTwd(snap.totalAssetsTwd)}`}</span>
                      <span className="note-tag">{`${snap.allocations.length} ITEMS`}</span>
                    </div>
                    <div className="note-body mono-num">
                      {topItems.map((alloc) => (
                        <div key={alloc.key}>
                          {`${alloc.label} · ${formatTwd(alloc.valueTwd)} (${alloc.weightPct.toFixed(1)}%)`}
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default RebalanceView;
