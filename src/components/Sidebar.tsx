import type { Quote, SymbolMeta } from '../types';

interface Props {
  symbols: { stocks: SymbolMeta[]; commodities: SymbolMeta[] };
  quotes: Map<string, Quote>;
  selectedSymbol: string;
  onSelect: (symbol: string) => void;
  lastQuoteRefresh: number | null;
  refreshing: boolean;
}

function formatPrice(price: number, currency: string): string {
  if (!price) return '—';
  const opts: Intl.NumberFormatOptions = {
    minimumFractionDigits: 2,
    maximumFractionDigits: price < 10 ? 4 : 2,
  };
  const formatted = price.toLocaleString('en-US', opts);
  return currency === 'EUR' ? `€${formatted}` : `$${formatted}`;
}

function formatPct(pct: number): string {
  if (pct == null || isNaN(pct)) return '—';
  const sign = pct >= 0 ? '+' : '';
  return `${sign}${(pct * 100).toFixed(2)}%`;
}

function timeAgo(ms: number | null): string {
  if (!ms) return '—';
  const diff = Date.now() - ms;
  const s = Math.floor(diff / 1000);
  if (s < 10) return 'just now';
  if (s < 60) return `${s}s ago`;
  const m = Math.floor(s / 60);
  if (m < 60) return `${m}m ago`;
  return `${Math.floor(m / 60)}h ago`;
}

function typeIcon(type: string): string {
  if (type === 'oil')  return '🛢';
  if (type === 'gold') return '🥇';
  return '📈';
}

type MarketState = Quote['market_state'];

function MarketStateBadge({ state }: { state: MarketState }) {
  const cfg: Record<string, { label: string; color: string; dot: string }> = {
    REGULAR:  { label: 'LIVE',  color: '#22c55e', dot: '#22c55e' },
    PRE:      { label: 'PRE',   color: '#f59e0b', dot: '#f59e0b' },
    POST:     { label: 'POST',  color: '#8b5cf6', dot: '#8b5cf6' },
    PREPRE:   { label: 'PRE',   color: '#f59e0b', dot: '#f59e0b' },
    POSTPOST: { label: 'POST',  color: '#8b5cf6', dot: '#8b5cf6' },
    CLOSED:   { label: 'CLOSED', color: '#475569', dot: '#475569' },
    UNKNOWN:  { label: '—',     color: '#374151', dot: '#374151' },
  };
  const c = cfg[state] ?? cfg.UNKNOWN;
  return (
    <span style={{ display: 'flex', alignItems: 'center', gap: 3 }}>
      <span style={{
        width: 5, height: 5, borderRadius: '50%', background: c.dot,
        display: 'inline-block',
        animation: state === 'REGULAR' ? 'pulse 2s infinite' : 'none',
      }} />
      <span style={{ fontSize: 9, color: c.color, fontWeight: 700, letterSpacing: '0.06em' }}>
        {c.label}
      </span>
    </span>
  );
}

interface CardProps {
  meta: SymbolMeta;
  quote: Quote | undefined;
  selected: boolean;
  onClick: () => void;
}

function StockCard({ meta, quote, selected, onClick }: CardProps) {
  const price = quote?.price ?? 0;
  const pct = quote?.change_pct ?? 0;
  const isUp = pct >= 0;
  const pctColor = isUp ? '#22c55e' : '#ef4444';

  // Show extended hours price if market is not regular
  const extPrice = quote?.market_state === 'PRE' ? quote.pre_market_price :
                   (quote?.market_state === 'POST' || quote?.market_state === 'POSTPOST') ? quote.post_market_price :
                   null;

  return (
    <button
      onClick={onClick}
      style={{
        ...styles.card,
        background: selected ? '#1a1a2e' : 'transparent',
        borderColor: selected ? '#3b3b5c' : 'transparent',
      }}
    >
      <div style={styles.cardTop}>
        <span style={styles.cardIcon}>{typeIcon(meta.type)}</span>
        <span style={styles.cardSymbol}>{meta.symbol.replace('.F', '')}</span>
        <span style={{ ...styles.cardPct, color: pctColor }}>
          {quote ? formatPct(pct) : '…'}
        </span>
      </div>

      <div style={styles.cardBottom}>
        <span style={styles.cardName}>{meta.name}</span>
        <span style={styles.cardPrice}>
          {quote ? formatPrice(price, quote.currency) : '—'}
        </span>
      </div>

      {/* Extended hours price */}
      {extPrice != null && (
        <div style={styles.extRow}>
          <span style={{ fontSize: 9, color: '#475569' }}>
            {quote?.market_state === 'PRE' ? 'Pre-mkt' : 'After-hrs'}
          </span>
          <span style={{ fontSize: 10, color: '#94a3b8', fontFamily: 'monospace' }}>
            {formatPrice(extPrice, quote?.currency ?? 'USD')}
          </span>
        </div>
      )}

      {/* Market state + data age */}
      {quote && (
        <div style={styles.cardMeta}>
          <MarketStateBadge state={quote.market_state ?? 'UNKNOWN'} />
          <span style={styles.dataAge}>{timeAgo(quote.fetched_at)}</span>
        </div>
      )}
    </button>
  );
}

export function Sidebar({ symbols, quotes, selectedSymbol, onSelect, lastQuoteRefresh, refreshing }: Props) {
  return (
    <aside style={styles.sidebar}>
      {/* Sidebar header with refresh status */}
      <div style={styles.sidebarHeader}>
        <span style={styles.headerLabel}>MARKETS</span>
        <div style={styles.refreshStatus}>
          {refreshing ? (
            <span style={styles.refreshingDot}>⟳ updating</span>
          ) : (
            <span style={styles.lastRefresh}>↺ {timeAgo(lastQuoteRefresh)}</span>
          )}
        </div>
      </div>

      <div style={styles.sectionLabel}>STOCKS</div>
      {symbols.stocks.map(s => (
        <StockCard
          key={s.symbol}
          meta={s}
          quote={quotes.get(s.symbol)}
          selected={selectedSymbol === s.symbol}
          onClick={() => onSelect(s.symbol)}
        />
      ))}

      <div style={styles.divider} />
      <div style={styles.sectionLabel}>COMMODITIES</div>
      {symbols.commodities.map(s => (
        <StockCard
          key={s.symbol}
          meta={s}
          quote={quotes.get(s.symbol)}
          selected={selectedSymbol === s.symbol}
          onClick={() => onSelect(s.symbol)}
        />
      ))}
    </aside>
  );
}

const styles: Record<string, React.CSSProperties> = {
  sidebar: {
    width: 228,
    flexShrink: 0,
    background: '#0d0d18',
    borderRight: '1px solid #1e1e2e',
    overflowY: 'auto',
    padding: '0 0 12px',
    display: 'flex',
    flexDirection: 'column',
    gap: 1,
  },
  sidebarHeader: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: '10px 12px 6px',
    borderBottom: '1px solid #111118',
    marginBottom: 4,
    flexShrink: 0,
  },
  headerLabel: {
    fontSize: 10,
    fontWeight: 700,
    color: '#334155',
    letterSpacing: '0.12em',
  },
  refreshStatus: {
    display: 'flex',
    alignItems: 'center',
  },
  refreshingDot: {
    fontSize: 10,
    color: '#f59e0b',
    fontFamily: 'monospace',
  },
  lastRefresh: {
    fontSize: 10,
    color: '#334155',
    fontFamily: 'monospace',
  },
  sectionLabel: {
    fontSize: 9,
    fontWeight: 700,
    color: '#334155',
    letterSpacing: '0.1em',
    padding: '2px 12px 4px',
  },
  card: {
    display: 'flex',
    flexDirection: 'column',
    gap: 3,
    padding: '7px 10px',
    border: '1px solid transparent',
    borderRadius: 5,
    cursor: 'pointer',
    textAlign: 'left',
    width: 'calc(100% - 8px)',
    transition: 'background 0.1s, border-color 0.1s',
    margin: '0 4px',
  },
  cardTop: {
    display: 'flex',
    alignItems: 'center',
    gap: 5,
  },
  cardIcon: {
    fontSize: 12,
  },
  cardSymbol: {
    fontSize: 13,
    fontWeight: 700,
    color: '#e2e8f0',
    flex: 1,
    fontFamily: 'monospace',
  },
  cardPct: {
    fontSize: 11,
    fontWeight: 700,
    fontFamily: 'monospace',
  },
  cardBottom: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 4,
  },
  cardName: {
    fontSize: 10,
    color: '#475569',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
    flex: 1,
  },
  cardPrice: {
    fontSize: 12,
    fontWeight: 600,
    color: '#cbd5e1',
    fontFamily: 'monospace',
  },
  extRow: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 1,
  },
  cardMeta: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 1,
  },
  dataAge: {
    fontSize: 9,
    color: '#334155',
    fontFamily: 'monospace',
  },
  divider: {
    height: 1,
    background: '#111118',
    margin: '6px 0',
  },
};
