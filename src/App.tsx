import { useState, useEffect, useCallback, useRef } from 'react';
import { api } from './api';
import type { Quote, ChartData, NewsItem, SymbolMeta, TimeRange, NewsFilter, TankerFlowEntry, InsuranceEntry, AISEntry, RerouteEntry, RiskLevel } from './types';
import { Sidebar } from './components/Sidebar';
import { ChartArea } from './components/ChartArea';
import { NewsPanel } from './components/NewsPanel';
import { MonitoringPanels } from './components/MonitoringPanels';
import { ShockIndex } from './components/ShockIndex';

const DEFAULT_SYMBOL = 'NVDA';
const DEFAULT_RANGE: TimeRange = '1w';
const QUOTE_REFRESH_INTERVAL = 60_000; // 60 seconds

// ── Placeholder data for Hormuz monitoring panels ──────────────────────────────

const PLACEHOLDER_TANKER_FLOW: TankerFlowEntry[] = [
  { date: '2026-02-25', ships: 41 }, { date: '2026-02-26', ships: 39 },
  { date: '2026-02-27', ships: 33 }, { date: '2026-02-28', ships: 35 },
  { date: '2026-03-01', ships: 30 }, { date: '2026-03-02', ships: 28 },
  { date: '2026-03-03', ships: 31 }, { date: '2026-03-04', ships: 27 },
  { date: '2026-03-05', ships: 25 }, { date: '2026-03-06', ships: 29 },
  { date: '2026-03-07', ships: 32 }, { date: '2026-03-08', ships: 27 },
  { date: '2026-03-09', ships: 32 },
];

const PLACEHOLDER_INSURANCE: InsuranceEntry[] = [
  { date: '2026-02-25', rate: 1.2 }, { date: '2026-02-26', rate: 1.4 },
  { date: '2026-02-27', rate: 1.6 }, { date: '2026-02-28', rate: 1.55 },
  { date: '2026-03-01', rate: 1.7 }, { date: '2026-03-02', rate: 1.85 },
  { date: '2026-03-03', rate: 1.9 }, { date: '2026-03-04', rate: 2.1 },
  { date: '2026-03-05', rate: 2.0 }, { date: '2026-03-06', rate: 1.95 },
  { date: '2026-03-07', rate: 1.85 }, { date: '2026-03-08', rate: 1.72 },
  { date: '2026-03-09', rate: 1.85 },
];

const PLACEHOLDER_AIS: AISEntry[] = [
  { date: '2026-02-25', missing: 1 }, { date: '2026-02-26', missing: 2 },
  { date: '2026-02-27', missing: 3 }, { date: '2026-02-28', missing: 1 },
  { date: '2026-03-01', missing: 2 }, { date: '2026-03-02', missing: 4 },
  { date: '2026-03-03', missing: 3 }, { date: '2026-03-04', missing: 5 },
  { date: '2026-03-05', missing: 2 }, { date: '2026-03-06', missing: 3 },
  { date: '2026-03-07', missing: 2 }, { date: '2026-03-08', missing: 1 },
  { date: '2026-03-09', missing: 3 },
];

const PLACEHOLDER_REROUTING: RerouteEntry[] = [
  { date: '2026-02-25', reroutes: 1 }, { date: '2026-02-26', reroutes: 2 },
  { date: '2026-02-27', reroutes: 3 }, { date: '2026-02-28', reroutes: 2 },
  { date: '2026-03-01', reroutes: 4 }, { date: '2026-03-02', reroutes: 5 },
  { date: '2026-03-03', reroutes: 4 }, { date: '2026-03-04', reroutes: 6 },
  { date: '2026-03-05', reroutes: 3 }, { date: '2026-03-06', reroutes: 5 },
  { date: '2026-03-07', reroutes: 4 }, { date: '2026-03-08', reroutes: 2 },
  { date: '2026-03-09', reroutes: 6 },
];

function calculateShockIndex(
  tankerFlow: TankerFlowEntry[],
  insurance: InsuranceEntry[],
  ais: AISEntry[],
  rerouting: RerouteEntry[],
): { index: number; level: RiskLevel } {
  let score = 0;
  const todayShips = tankerFlow[tankerFlow.length - 1]?.ships ?? 50;
  if (todayShips < 20) score += 3;
  else if (todayShips < 30) score += 2;
  else if (todayShips < 40) score += 1;

  const todayRate = insurance[insurance.length - 1]?.rate ?? 0;
  if (todayRate > 3.0) score += 3;
  else if (todayRate > 2.0) score += 2;
  else if (todayRate > 1.5) score += 1;

  const todayMissing = ais[ais.length - 1]?.missing ?? 0;
  if (todayMissing > 4) score += 2;
  else if (todayMissing > 2) score += 1;

  const todayReroutes = rerouting[rerouting.length - 1]?.reroutes ?? 0;
  if (todayReroutes > 5) score += 2;
  else if (todayReroutes > 3) score += 1;

  const index = Math.min(10, score);
  const level: RiskLevel = index >= 8 ? 'CRITICAL' : index >= 5 ? 'HIGH' : index >= 3 ? 'MODERATE' : 'LOW';
  return { index, level };
}

// Hardcoded symbol list — no need to fetch from backend (it never changes)
const SYMBOLS: { stocks: SymbolMeta[]; commodities: SymbolMeta[] } = {
  stocks: [
    { symbol: 'NVDA',   name: 'NVIDIA',        type: 'stock' },
    { symbol: 'TSM',    name: 'TSMC',           type: 'stock' },
    { symbol: 'AVAV',   name: 'AeroVironment',  type: 'stock' },
    { symbol: 'TSLA',   name: 'Tesla',          type: 'stock' },
    { symbol: 'PLTR',   name: 'Palantir',       type: 'stock' },
    { symbol: 'SLB',    name: 'SLB',            type: 'stock' },
    { symbol: 'TEM',    name: 'Tempus AI',      type: 'stock' },
    { symbol: 'HY9H.F', name: 'SK Hynix',       type: 'stock' },
  ],
  commodities: [
    { symbol: 'CL=F',  name: 'WTI Crude Oil',  type: 'oil'  },
    { symbol: 'BZ=F',  name: 'Brent Crude',    type: 'oil'  },
    { symbol: 'GC=F',  name: 'Gold',           type: 'gold' },
  ],
};

function useLiveClock() {
  const [time, setTime] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(id);
  }, []);
  return time;
}

export default function App() {
  const now = useLiveClock();

  const [quotes, setQuotes] = useState<Map<string, Quote>>(new Map());
  const [selectedSymbol, setSelectedSymbol] = useState<string>(DEFAULT_SYMBOL);
  const [range, setRange] = useState<TimeRange>(DEFAULT_RANGE);
  const [chartData, setChartData] = useState<ChartData | null>(null);
  const [news, setNews] = useState<NewsItem[]>([]);
  const [newsFilter, setNewsFilter] = useState<NewsFilter>('all');
  const [updating, setUpdating] = useState(false);
  const [refreshingQuotes, setRefreshingQuotes] = useState(false);
  const [lastUpdated, setLastUpdated] = useState<number | null>(null);
  const [lastQuoteRefresh, setLastQuoteRefresh] = useState<number | null>(null);
  const [loadingChart, setLoadingChart] = useState(false);
  const [backendStatus, setBackendStatus] = useState<'connecting' | 'online' | 'offline' | 'demo'>('connecting');
  const refreshTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const retryTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Hormuz monitoring data (placeholder — recalculates on UPDATE)
  const [tankerFlow, setTankerFlow] = useState<TankerFlowEntry[]>(PLACEHOLDER_TANKER_FLOW);
  const [insurance, setInsurance] = useState<InsuranceEntry[]>(PLACEHOLDER_INSURANCE);
  const [aisData, setAisData] = useState<AISEntry[]>(PLACEHOLDER_AIS);
  const [rerouteData, setRerouteData] = useState<RerouteEntry[]>(PLACEHOLDER_REROUTING);

  // ── Load quotes (works with both real backend and demo data) ─────────────────
  const loadQuotes = useCallback(async () => {
    try {
      const quotesArr = await api.getQuotes();
      if (quotesArr.length > 0) {
        setQuotes(new Map(quotesArr.map((q: Quote) => [q.symbol, q])));
        setLastQuoteRefresh(quotesArr[0]?.fetched_at ?? Date.now());
      }
      return true;
    } catch {
      return false;
    }
  }, []);

  // ── Load news (works with both real backend and demo data) ───────────────────
  const loadNews = useCallback(async () => {
    try {
      const newsArr = await api.getNews('all', 150);
      setNews(newsArr);
      return true;
    } catch {
      return false;
    }
  }, []);

  // ── Initial connection: try real backend, fall back to demo mode ─────────────
  // Then keep retrying — Render backend may wake up after cold start (~30s)
  useEffect(() => {
    let cancelled = false;

    const tryConnect = async () => {
      api.resetBackendCheck();
      const hasBackend = await api.checkBackend();
      if (cancelled) return;

      const newStatus = hasBackend ? 'online' : 'demo';
      setBackendStatus(prev => {
        // If we just went from demo → online, reload real data
        if (prev === 'demo' && newStatus === 'online') {
          loadQuotes();
          loadNews();
        }
        return newStatus;
      });
      return hasBackend;
    };

    // Initial load
    const init = async () => {
      await tryConnect();
      // Load data right away (api.ts handles demo fallback)
      const [quotesOk, newsOk] = await Promise.all([loadQuotes(), loadNews()]);
      if (quotesOk || newsOk) setLastUpdated(Date.now());
    };
    init();

    // Keep polling: 15s when in demo (backend may wake up), 30s when online
    const poll = async () => {
      if (cancelled) return;
      await tryConnect();
      if (!cancelled) {
        retryTimerRef.current = setTimeout(poll, 15_000);
      }
    };
    retryTimerRef.current = setTimeout(poll, 10_000);

    return () => {
      cancelled = true;
      if (retryTimerRef.current) clearTimeout(retryTimerRef.current);
    };
  }, [loadQuotes, loadNews]);

  // ── Refresh quotes (lightweight) ────────────────────────────────────────────
  const refreshQuotes = useCallback(async (silent = false) => {
    if (backendStatus !== 'online' && backendStatus !== 'demo') return;
    if (!silent) setRefreshingQuotes(true);
    try {
      const result = await api.refreshQuotes();
      setQuotes(new Map(result.quotes.map((q: Quote) => [q.symbol, q])));
      setLastQuoteRefresh(Date.now());
    } catch { /* ignore */ }
    finally {
      if (!silent) setRefreshingQuotes(false);
    }
  }, [backendStatus]);

  // ── Auto-refresh quotes every 60s ───────────────────────────────────────────
  useEffect(() => {
    if (backendStatus !== 'online' && backendStatus !== 'demo') return;
    refreshQuotes(true);
    refreshTimerRef.current = setInterval(() => refreshQuotes(true), QUOTE_REFRESH_INTERVAL);
    return () => {
      if (refreshTimerRef.current) clearInterval(refreshTimerRef.current);
    };
  }, [backendStatus]); // eslint-disable-line react-hooks/exhaustive-deps

  // ── Load chart on symbol/range change ───────────────────────────────────────
  useEffect(() => {
    if (!selectedSymbol || (backendStatus !== 'online' && backendStatus !== 'demo')) return;
    setLoadingChart(true);
    api.getChart(selectedSymbol, range)
      .then(data => setChartData(data))
      .catch(err => console.error('Chart load error:', err))
      .finally(() => setLoadingChart(false));
  }, [selectedSymbol, range, backendStatus]);

  // ── Simulate small random variation in monitoring data on update ─────────────
  const refreshMonitoringData = useCallback(() => {
    const jitter = (base: number, range: number) => Math.max(0, base + Math.round((Math.random() - 0.5) * range));
    const today = new Date().toISOString().slice(0, 10);

    setTankerFlow(prev => {
      const last = prev[prev.length - 1]?.ships ?? 32;
      return [...prev.slice(0, -1), { date: today, ships: jitter(last, 6) }];
    });
    setInsurance(prev => {
      const last = prev[prev.length - 1]?.rate ?? 1.85;
      return [...prev.slice(0, -1), { date: today, rate: Math.max(0.5, +(last + (Math.random() - 0.45) * 0.3).toFixed(2)) }];
    });
    setAisData(prev => {
      const last = prev[prev.length - 1]?.missing ?? 3;
      return [...prev.slice(0, -1), { date: today, missing: jitter(last, 3) }];
    });
    setRerouteData(prev => {
      const last = prev[prev.length - 1]?.reroutes ?? 6;
      return [...prev.slice(0, -1), { date: today, reroutes: jitter(last, 4) }];
    });
  }, []);

  // ── Full update (quotes + news + monitoring) via UPDATE button ──────────────
  const handleUpdate = useCallback(async () => {
    setUpdating(true);
    try {
      const result = await api.triggerUpdate();
      setQuotes(new Map(result.quotes.map((q: Quote) => [q.symbol, q])));
      setNews(result.news);
      setLastUpdated(result.timestamp);
      setLastQuoteRefresh(result.timestamp);
      refreshMonitoringData();
      if (selectedSymbol) {
        const fresh = await api.getChart(selectedSymbol, range);
        setChartData(fresh);
      }
    } catch { /* ignore in demo mode */ }
    finally {
      setUpdating(false);
    }
  }, [selectedSymbol, range, refreshMonitoringData]);

  const filteredNews = newsFilter === 'all'
    ? news
    : news.filter(n => n.category === newsFilter);

  const selectedQuote = quotes.get(selectedSymbol);
  const marketState = selectedQuote?.market_state ?? 'UNKNOWN';
  const { index: shockIndexValue, level: shockLevel } = calculateShockIndex(tankerFlow, insurance, aisData, rerouteData);
  const isOnline = backendStatus === 'online' || backendStatus === 'demo';

  return (
    <div style={styles.root}>
      {/* Header */}
      <header style={styles.header}>
        <div style={styles.headerLeft}>
          <span style={styles.logo}>⚡ WAR WATCHER ONLINE</span>
          <span style={styles.headerSep}>|</span>
          <span style={styles.headerTitle}>Iran–US Conflict · Market Tracker</span>
        </div>
        <div style={styles.headerRight}>
          <StatusBadge status={backendStatus} />
          {isOnline && <MarketStatusPill state={marketState} />}
          {isOnline && (
            <span style={styles.autoRefresh}>↺ {Math.round(QUOTE_REFRESH_INTERVAL / 1000)}s</span>
          )}
          <span style={styles.clock}>
            {now.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
            {'  '}
            {now.toLocaleTimeString('en-US', { hour12: false })}
          </span>
          <span style={styles.conflict}>🚨 CONFLICT ACTIVE</span>
        </div>
      </header>

      {/* Hormuz Shock Index bar */}
      <ShockIndex index={shockIndexValue} riskLevel={shockLevel} />

      {/* Main 3-column layout */}
      <div style={styles.main}>
        <Sidebar
          symbols={SYMBOLS}
          quotes={quotes}
          selectedSymbol={selectedSymbol}
          onSelect={setSelectedSymbol}
          lastQuoteRefresh={lastQuoteRefresh}
          refreshing={refreshingQuotes}
        />
        <ChartArea
          chartData={chartData}
          loading={loadingChart}
          range={range}
          onRangeChange={setRange}
          quote={selectedQuote ?? null}
          symbols={[...SYMBOLS.stocks, ...SYMBOLS.commodities]}
          backendOnline={isOnline}
        />
        {/* Right sidebar: UPDATE + monitoring panels + news */}
        <aside style={styles.rightSidebar}>
          {/* UPDATE button section */}
          <div style={styles.updateSection}>
            <button
              onClick={handleUpdate}
              disabled={updating}
              style={{
                ...styles.updateBtn,
                opacity: updating ? 0.5 : 1,
                cursor: updating ? 'not-allowed' : 'pointer',
              }}
            >
              <span style={{ display: 'inline-block', animation: updating ? 'spin 1s linear infinite' : 'none' }}>
                🔄
              </span>
              {updating ? ' Updating...' : ' UPDATE'}
            </button>
          </div>

          {/* Monitoring panels */}
          <MonitoringPanels
            tankerFlow={tankerFlow}
            insurance={insurance}
            aisDisappearance={aisData}
            rerouting={rerouteData}
          />

          {/* Divider */}
          <div style={styles.sidebarDivider} />

          {/* News (compact) */}
          <NewsPanel
            news={filteredNews}
            filter={newsFilter}
            onFilterChange={setNewsFilter}
            onUpdate={handleUpdate}
            updating={updating}
            lastUpdated={lastUpdated}
            backendOnline={isOnline}
            compact
          />
        </aside>
      </div>
    </div>
  );
}

function StatusBadge({ status }: { status: 'connecting' | 'online' | 'offline' | 'demo' }) {
  const cfg = {
    connecting: { label: '● Connecting...', color: '#f59e0b', bg: '#1a1200', border: '#3a2800' },
    online:     { label: '● Live',          color: '#22c55e', bg: '#0a2615', border: '#1a4a2a' },
    offline:    { label: '● Offline',       color: '#ef4444', bg: '#1a0808', border: '#450a0a' },
    demo:       { label: '● Demo — waking backend...', color: '#f59e0b', bg: '#1a1200', border: '#3a2800' },
  };
  const c = cfg[status];
  return (
    <span style={{
      fontSize: 11, fontWeight: 600, color: c.color,
      background: c.bg, border: `1px solid ${c.border}`,
      padding: '2px 8px', borderRadius: 4,
    }}>
      {c.label}
    </span>
  );
}

function MarketStatusPill({ state }: { state: string }) {
  const cfg: Record<string, { label: string; bg: string; color: string; border: string }> = {
    REGULAR:  { label: '● MARKET OPEN',   bg: '#0a2615', color: '#22c55e', border: '#1a4a2a' },
    PRE:      { label: '◐ PRE-MARKET',    bg: '#1a1600', color: '#f59e0b', border: '#3a3000' },
    POST:     { label: '◑ AFTER-HOURS',   bg: '#0f0a1f', color: '#8b5cf6', border: '#2d1f5c' },
    POSTPOST: { label: '◑ AFTER-HOURS',   bg: '#0f0a1f', color: '#8b5cf6', border: '#2d1f5c' },
    PREPRE:   { label: '◐ PRE-MARKET',    bg: '#1a1600', color: '#f59e0b', border: '#3a3000' },
    CLOSED:   { label: '○ MARKET CLOSED', bg: '#111118', color: '#475569', border: '#1e1e2e' },
    UNKNOWN:  { label: '— —',             bg: '#111118', color: '#374151', border: '#1e1e2e' },
  };
  const c = cfg[state] ?? cfg.UNKNOWN;
  return (
    <span style={{
      fontSize: 10, fontWeight: 700, letterSpacing: '0.06em',
      background: c.bg, color: c.color,
      border: `1px solid ${c.border}`,
      padding: '2px 8px', borderRadius: 4,
    }}>
      {c.label}
    </span>
  );
}

const styles: Record<string, React.CSSProperties> = {
  root: {
    display: 'flex',
    flexDirection: 'column',
    height: '100vh',
    background: '#0a0a0f',
    color: '#e2e8f0',
    overflow: 'hidden',
  },
  header: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: '0 20px',
    height: 46,
    background: '#0d0d18',
    borderBottom: '1px solid #1e1e2e',
    flexShrink: 0,
    gap: 16,
  },
  headerLeft: {
    display: 'flex',
    alignItems: 'center',
    gap: 12,
  },
  logo: {
    fontSize: 17,
    fontWeight: 700,
    color: '#f59e0b',
    letterSpacing: '0.05em',
  },
  headerSep: {
    color: '#2d2d4e',
    fontSize: 18,
  },
  headerTitle: {
    fontSize: 12,
    color: '#64748b',
    letterSpacing: '0.02em',
  },
  headerRight: {
    display: 'flex',
    alignItems: 'center',
    gap: 12,
  },
  autoRefresh: {
    fontSize: 10,
    color: '#334155',
    fontFamily: 'monospace',
  },
  clock: {
    fontSize: 12,
    fontFamily: 'monospace',
    color: '#475569',
    letterSpacing: '0.04em',
  },
  conflict: {
    fontSize: 10,
    fontWeight: 700,
    color: '#ef4444',
    background: '#1a0808',
    border: '1px solid #450a0a',
    padding: '2px 8px',
    borderRadius: 4,
    letterSpacing: '0.05em',
  },
  main: {
    display: 'flex',
    flex: 1,
    overflow: 'hidden',
    minHeight: 0,
  },
  rightSidebar: {
    width: 320,
    flexShrink: 0,
    background: '#0d0d18',
    borderLeft: '1px solid #1e1e2e',
    display: 'flex',
    flexDirection: 'column' as const,
    overflow: 'hidden',
  },
  updateSection: {
    padding: '10px 12px 8px',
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
  sidebarDivider: {
    height: 1,
    background: '#2d2d4e',
    flexShrink: 0,
  },
};
