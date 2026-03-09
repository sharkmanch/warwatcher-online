import type { NewsItem, NewsFilter } from '../types';

interface Props {
  news: NewsItem[];
  filter: NewsFilter;
  onFilterChange: (f: NewsFilter) => void;
  onUpdate: () => void;
  updating: boolean;
  lastUpdated: number | null;
  backendOnline: boolean;
  compact?: boolean;
}

const FILTERS: { label: string; value: NewsFilter; color: string }[] = [
  { label: 'All',    value: 'all',   color: '#60a5fa' },
  { label: '🚨 War', value: 'war',   color: '#ef4444' },
  { label: '🛢 Oil',  value: 'oil',   color: '#f59e0b' },
  { label: '🥇 Gold', value: 'gold',  color: '#fbbf24' },
  { label: '📈 Stocks', value: 'stock', color: '#22c55e' },
];

const CATEGORY_COLORS: Record<string, string> = {
  war:   '#ef4444',
  oil:   '#f59e0b',
  gold:  '#fbbf24',
  stock: '#22c55e',
  general: '#60a5fa',
};

function timeAgo(ms: number): string {
  const diff = Date.now() - ms;
  const m = Math.floor(diff / 60000);
  if (m < 1) return 'just now';
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  return `${Math.floor(h / 24)}d ago`;
}

function formatDateTime(ms: number): string {
  return new Date(ms).toLocaleString('en-US', {
    month: 'short', day: 'numeric',
    hour: '2-digit', minute: '2-digit', hour12: false,
  });
}

interface NewsCardProps {
  item: NewsItem;
}

function NewsCard({ item }: NewsCardProps) {
  const catColor = CATEGORY_COLORS[item.category] ?? '#60a5fa';
  const relSymbols = item.related_symbols
    ? item.related_symbols.split(',').filter(Boolean)
    : [];

  return (
    <article style={styles.newsCard}>
      <div style={styles.newsCardTop}>
        <span style={{ ...styles.catBadge, background: catColor + '22', color: catColor, borderColor: catColor + '44' }}>
          {item.category.toUpperCase()}
        </span>
        <span style={styles.sourceLabel}>{item.source}</span>
        <span style={styles.timeLabel}>{timeAgo(item.published_at)}</span>
      </div>

      <a
        href={item.url}
        target="_blank"
        rel="noreferrer"
        style={styles.newsTitle}
      >
        {item.title}
      </a>

      {item.description && (
        <p style={styles.newsDesc}>{item.description.slice(0, 200)}{item.description.length > 200 ? '…' : ''}</p>
      )}

      <div style={styles.newsFooter}>
        <span style={styles.dateSmall}>{formatDateTime(item.published_at)}</span>
        {relSymbols.length > 0 && (
          <div style={styles.relSymbols}>
            {relSymbols.slice(0, 4).map(s => (
              <span key={s} style={styles.symTag}>{s.replace('.F', '')}</span>
            ))}
          </div>
        )}
      </div>
    </article>
  );
}

export function NewsPanel({ news, filter, onFilterChange, onUpdate, updating, lastUpdated, backendOnline, compact }: Props) {
  return (
    <div style={{ ...styles.panel, ...(compact ? { flex: 1, minHeight: 0, width: '100%', borderLeft: 'none' } : {}) }}>
      {/* Update button (hidden in compact mode — parent handles it) */}
      {!compact && (
        <div style={styles.updateSection}>
          <button
            onClick={onUpdate}
            disabled={updating || !backendOnline}
            style={{
              ...styles.updateBtn,
              opacity: (updating || !backendOnline) ? 0.5 : 1,
              cursor: (updating || !backendOnline) ? 'not-allowed' : 'pointer',
            }}
          >
            <span style={{ display: 'inline-block', animation: updating ? 'spin 1s linear infinite' : 'none' }}>
              🔄
            </span>
            {updating ? ' Updating...' : ' UPDATE'}
          </button>
          {lastUpdated && (
            <div style={styles.lastUpdated}>
              Last updated: {timeAgo(lastUpdated)}
            </div>
          )}
        </div>
      )}

      {/* Filter tabs */}
      <div style={styles.filterRow}>
        {FILTERS.map(f => (
          <button
            key={f.value}
            onClick={() => onFilterChange(f.value)}
            style={{
              ...styles.filterBtn,
              color: filter === f.value ? f.color : '#475569',
              background: filter === f.value ? f.color + '18' : 'transparent',
              borderColor: filter === f.value ? f.color + '44' : 'transparent',
            }}
          >
            {f.label}
          </button>
        ))}
      </div>

      {/* Stats bar */}
      <div style={styles.statsBar}>
        <span style={styles.statsText}>{news.length} article{news.length !== 1 ? 's' : ''}</span>
      </div>

      {/* News list */}
      <div style={styles.newsList}>
        {news.length === 0 ? (
          <div style={styles.emptyState}>
            <div style={{ fontSize: 32, marginBottom: 8 }}>📰</div>
            <div style={{ fontSize: 13, color: '#475569' }}>No news yet.</div>
            <div style={{ fontSize: 12, color: '#374151', marginTop: 4 }}>
              Click UPDATE to fetch latest news.
            </div>
          </div>
        ) : (
          news.map(item => <NewsCard key={item.id} item={item} />)
        )}
      </div>
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  panel: {
    width: 320,
    flexShrink: 0,
    background: '#0d0d18',
    borderLeft: '1px solid #1e1e2e',
    display: 'flex',
    flexDirection: 'column',
    overflow: 'hidden',
  },
  updateSection: {
    padding: '12px 12px 8px',
    borderBottom: '1px solid #1a1a2e',
    flexShrink: 0,
  },
  updateBtn: {
    width: '100%',
    padding: '10px 0',
    background: 'linear-gradient(135deg, #1e2a4a, #0f1729)',
    border: '1px solid #2d4a80',
    borderRadius: 6,
    color: '#60a5fa',
    fontSize: 14,
    fontWeight: 700,
    letterSpacing: '0.08em',
    cursor: 'pointer',
    transition: 'all 0.15s',
  },
  lastUpdated: {
    fontSize: 10,
    color: '#374151',
    textAlign: 'center' as const,
    marginTop: 6,
  },
  filterRow: {
    display: 'flex',
    flexWrap: 'wrap' as const,
    gap: 4,
    padding: '8px 10px',
    borderBottom: '1px solid #1a1a2e',
    flexShrink: 0,
  },
  filterBtn: {
    padding: '3px 8px',
    border: '1px solid transparent',
    borderRadius: 4,
    cursor: 'pointer',
    fontSize: 11,
    fontWeight: 600,
    background: 'transparent',
    transition: 'all 0.1s',
  },
  statsBar: {
    padding: '4px 12px',
    borderBottom: '1px solid #111118',
    flexShrink: 0,
  },
  statsText: {
    fontSize: 10,
    color: '#374151',
  },
  newsList: {
    flex: 1,
    overflowY: 'auto' as const,
    padding: '4px 0',
  },
  emptyState: {
    display: 'flex',
    flexDirection: 'column' as const,
    alignItems: 'center',
    justifyContent: 'center',
    padding: '60px 20px',
    textAlign: 'center' as const,
  },
  newsCard: {
    padding: '10px 12px',
    borderBottom: '1px solid #0f0f1a',
    display: 'flex',
    flexDirection: 'column' as const,
    gap: 5,
    cursor: 'default',
  },
  newsCardTop: {
    display: 'flex',
    alignItems: 'center',
    gap: 6,
    flexWrap: 'wrap' as const,
  },
  catBadge: {
    fontSize: 9,
    fontWeight: 700,
    padding: '1px 5px',
    borderRadius: 3,
    border: '1px solid',
    letterSpacing: '0.06em',
  },
  sourceLabel: {
    fontSize: 10,
    color: '#64748b',
    flex: 1,
  },
  timeLabel: {
    fontSize: 10,
    color: '#374151',
    fontFamily: 'monospace',
  },
  newsTitle: {
    fontSize: 12,
    color: '#cbd5e1',
    lineHeight: 1.5,
    textDecoration: 'none',
    display: 'block',
    cursor: 'pointer',
  },
  newsDesc: {
    fontSize: 11,
    color: '#475569',
    lineHeight: 1.4,
  },
  newsFooter: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
    marginTop: 2,
  },
  dateSmall: {
    fontSize: 10,
    color: '#374151',
    fontFamily: 'monospace',
  },
  relSymbols: {
    display: 'flex',
    gap: 3,
    flexWrap: 'wrap' as const,
  },
  symTag: {
    fontSize: 9,
    color: '#22c55e',
    background: '#0f2615',
    border: '1px solid #1a3d22',
    padding: '1px 4px',
    borderRadius: 2,
    fontFamily: 'monospace',
  },
};
