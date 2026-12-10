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
      </div>
    </header>
  );
}
