export type AppRoute = 'cover' | 'desk' | 'ledger' | 'vault';
export type PaperStock = 'cotton' | 'sumi';
export type PnlColorMode = 'tw' | 'intl';

export interface TopNavProps {
  activeRoute: AppRoute;
  paperStock: PaperStock;
  mode: 'real' | 'demo';
  pnlColorMode: PnlColorMode;
  onNavigate: (route: AppRoute) => void;
  onBrandClick: () => void;
  onToggleStock: () => void;
  onToggleMode: () => void;
  onTogglePnlMode: () => void;
}

const NAV_ITEMS: Array<{ route: Exclude<AppRoute, 'cover'>; label: string }> = [
  { route: 'desk', label: 'DESK' },
  { route: 'ledger', label: 'LEDGER' },
  { route: 'vault', label: 'VAULT' },
];

export default function TopNav({
  activeRoute,
  paperStock,
  mode,
  pnlColorMode,
  onNavigate,
  onBrandClick,
  onToggleStock,
  onToggleMode,
  onTogglePnlMode,
}: TopNavProps) {
  return (
    <header className="top-nav">
      <div className="nav-group">
        <button
          id="btn-home"
          className="brand-btn"
          type="button"
          onClick={onBrandClick}
        >
          <span className="brand-full">PORTFOLIO COMPASS</span>
          <span className="brand-short" aria-hidden="true">COMPASS</span>
        </button>
        <span className="v-sep hide-sm" aria-hidden="true" />
        {NAV_ITEMS.map(({ route, label }) => {
          const isActive = activeRoute === route;
          return (
            <button
              key={route}
              className={`nav-btn${isActive ? ' active' : ''}`}
              data-route={route}
              type="button"
              aria-current={isActive ? 'page' : undefined}
              onClick={() => onNavigate(route)}
            >
              {label}
            </button>
          );
        })}
      </div>
      <div className="nav-group">
        <button
          id="btn-mode"
          className={`nav-btn nav-mode-btn${mode === 'demo' ? ' is-demo' : ''}`}
          type="button"
          onClick={onToggleMode}
        >
          {mode === 'demo' ? 'DEMO' : 'LOCAL'}
        </button>
        <button
          id="btn-pnl-mode"
          className="nav-btn"
          type="button"
          onClick={onTogglePnlMode}
        >
          {pnlColorMode === 'tw' ? 'P&L: TW' : 'P&L: INTL'}
        </button>
        <button
          id="btn-stock"
          className="nav-btn"
          type="button"
          onClick={onToggleStock}
        >
          {paperStock === 'sumi' ? 'FOLIO: SUMI' : 'FOLIO: COTTON'}
        </button>
        <a
          id="nav-github"
          className="nav-btn nav-github-link"
          href="https://github.com/ricky5932TW/portfolio-compass"
          target="_blank"
          rel="noopener noreferrer"
          title="GitHub 專案：ricky5932TW/portfolio-compass"
          aria-label="GitHub 專案：ricky5932TW/portfolio-compass（新分頁開啟）"
        >
          <svg
            width="13"
            height="13"
            viewBox="0 0 16 16"
            fill="currentColor"
            aria-hidden="true"
            focusable="false"
          >
            <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27s1.36.09 2 .27c1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0 0 16 8c0-4.42-3.58-8-8-8Z" />
          </svg>
          <span className="nav-github-label">GitHub</span>
        </a>
      </div>
    </header>
  );
}
