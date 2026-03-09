import { useEffect, useRef, useState } from 'react';
import {
  createChart,
  ColorType,
  CrosshairMode,
  type IChartApi,
  type ISeriesApi,
  type CandlestickData,
  type HistogramData,
  type SeriesMarker,
  type Time,
} from 'lightweight-charts';
import type { ChartData, Quote, SymbolMeta, TimeRange, NewsItem } from '../types';

interface Props {
  chartData: ChartData | null;
  loading: boolean;
  range: TimeRange;
  onRangeChange: (r: TimeRange) => void;
  quote: Quote | null;
  symbols: SymbolMeta[];
  backendOnline: boolean;
}

const RANGES: { label: string; value: TimeRange }[] = [
  { label: '1D', value: '1d' },
  { label: '1W', value: '1w' },
  { label: '1M', value: '1m' },
  { label: '3M', value: '3m' },
];

function formatPrice(p: number, currency = 'USD') {
  if (!p) return '—';
  const s = p.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: p < 10 ? 4 : 2 });
  return currency === 'EUR' ? `€${s}` : `$${s}`;
}

function formatChange(change: number, pct: number) {
  const sign = change >= 0 ? '+' : '';
  return `${sign}${change.toFixed(2)} (${sign}${(pct * 100).toFixed(2)}%)`;
}

function timeAgo(ms: number) {
  const diff = Date.now() - ms;
  const m = Math.floor(diff / 60000);
  if (m < 1) return 'just now';
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  return `${Math.floor(h / 24)}d ago`;
}

export function ChartArea({ chartData, loading, range, onRangeChange, quote, symbols, backendOnline }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const chartRef = useRef<IChartApi | null>(null);
  const candleRef = useRef<ISeriesApi<'Candlestick'> | null>(null);
  const volumeRef = useRef<ISeriesApi<'Histogram'> | null>(null);
  const [hoveredNews, setHoveredNews] = useState<NewsItem | null>(null);
  const [tooltipPos, setTooltipPos] = useState({ x: 0, y: 0 });

  // Initialize chart once
  useEffect(() => {
    if (!containerRef.current) return;

    const chart = createChart(containerRef.current, {
      layout: {
        background: { type: ColorType.Solid, color: '#0e0e1a' },
        textColor: '#94a3b8',
      },
      grid: {
        vertLines: { color: '#1a1a2e' },
        horzLines: { color: '#1a1a2e' },
      },
      crosshair: {
        mode: CrosshairMode.Normal,
        vertLine: { color: '#3b3b5c', labelBackgroundColor: '#1e1e3a' },
        horzLine: { color: '#3b3b5c', labelBackgroundColor: '#1e1e3a' },
      },
      rightPriceScale: {
        borderColor: '#1e1e2e',
      },
      timeScale: {
        borderColor: '#1e1e2e',
        timeVisible: true,
        secondsVisible: false,
      },
      handleScale: { axisPressedMouseMove: true },
      handleScroll: { pressedMouseMove: true },
    });

    // Candlestick series (80% of height)
    const candleSeries = chart.addCandlestickSeries({
      upColor: '#22c55e',
      downColor: '#ef4444',
      borderUpColor: '#22c55e',
      borderDownColor: '#ef4444',
      wickUpColor: '#22c55e',
      wickDownColor: '#ef4444',
      priceScaleId: 'right',
    });

    // Volume histogram (20% of height, separate price scale)
    const volumeSeries = chart.addHistogramSeries({
      color: '#22c55e',
      priceFormat: { type: 'volume' },
      priceScaleId: 'volume',
    });

    chart.priceScale('volume').applyOptions({
      scaleMargins: { top: 0.8, bottom: 0 },
    });

    chart.priceScale('right').applyOptions({
      scaleMargins: { top: 0.05, bottom: 0.25 },
    });

    chartRef.current = chart;
    candleRef.current = candleSeries;
    volumeRef.current = volumeSeries;

    // Resize observer
    const ro = new ResizeObserver(entries => {
      const { width, height } = entries[0].contentRect;
      chart.applyOptions({ width, height });
    });
    ro.observe(containerRef.current);

    return () => {
      ro.disconnect();
      chart.remove();
      chartRef.current = null;
      candleRef.current = null;
      volumeRef.current = null;
    };
  }, []);

  // Update chart data when chartData changes
  useEffect(() => {
    if (!chartData || !candleRef.current || !volumeRef.current) return;

    const { candles, news } = chartData;
    if (candles.length === 0) return;

    // Candlestick data
    const candleData: CandlestickData[] = candles.map(c => ({
      time: c.time as Time,
      open: c.open,
      high: c.high,
      low: c.low,
      close: c.close,
    }));

    // Volume histogram with bullish/bearish color
    const volumeData: HistogramData[] = candles.map(c => ({
      time: c.time as Time,
      value: c.volume,
      color: c.close >= c.open ? 'rgba(34,197,94,0.5)' : 'rgba(239,68,68,0.5)',
    }));

    candleRef.current.setData(candleData);
    volumeRef.current.setData(volumeData);

    // News markers: match news timestamp to nearest candle time
    if (news && news.length > 0) {
      const candleTimes = candles.map(c => c.time);
      const markers: SeriesMarker<Time>[] = [];

      for (const item of news) {
        const newsSec = Math.floor(item.published_at / 1000);
        // Find closest candle time
        let closest = candleTimes[0];
        let minDiff = Math.abs(newsSec - closest);
        for (const t of candleTimes) {
          const diff = Math.abs(newsSec - t);
          if (diff < minDiff) { minDiff = diff; closest = t; }
        }
        // Only add if within 2 candle intervals
        const avgInterval = candleTimes.length > 1
          ? (candleTimes[candleTimes.length - 1] - candleTimes[0]) / candleTimes.length
          : 3600;
        if (minDiff > avgInterval * 2) continue;

        // De-duplicate by time (only one marker per candle)
        if (markers.some(m => m.time === closest)) continue;

        markers.push({
          time: closest as Time,
          position: 'aboveBar',
          color: item.category === 'war' ? '#ef4444' :
                 item.category === 'oil' ? '#f59e0b' :
                 item.category === 'gold' ? '#fbbf24' : '#60a5fa',
          shape: 'arrowUp',
          text: '▲',
          size: 1,
          id: String(item.id),
        });
      }

      markers.sort((a, b) => (a.time as number) - (b.time as number));
      candleRef.current.setMarkers(markers);
    } else {
      candleRef.current.setMarkers([]);
    }

    // Fit content
    chartRef.current?.timeScale().fitContent();
  }, [chartData]);

  // Handle chart click to show news popup
  useEffect(() => {
    if (!chartRef.current || !chartData) return;
    const chart = chartRef.current;

    const handler = (param: { point?: { x: number; y: number }; hoveredMarkerId?: string }) => {
      if (!param.hoveredMarkerId) {
        setHoveredNews(null);
        return;
      }
      const newsItem = chartData.news.find(n => String(n.id) === param.hoveredMarkerId);
      if (newsItem && param.point) {
        setHoveredNews(newsItem);
        setTooltipPos({ x: param.point.x, y: param.point.y });
      }
    };

    chart.subscribeClick(handler as Parameters<typeof chart.subscribeClick>[0]);
    return () => chart.unsubscribeClick(handler as Parameters<typeof chart.unsubscribeClick>[0]);
  }, [chartData]);

  const symMeta = symbols.find(s => s.symbol === chartData?.symbol);
  const isUp = (quote?.change ?? 0) >= 0;

  return (
    <div style={styles.wrapper}>
      {/* Chart header */}
      <div style={styles.chartHeader}>
        <div style={styles.chartInfo}>
          {quote ? (
            <>
              <span style={styles.symLabel}>{chartData?.symbol?.replace('.F', '')}</span>
              <span style={styles.symName}>{symMeta?.name ?? quote.short_name}</span>
              <span style={styles.priceDisplay}>{formatPrice(quote.price, quote.currency)}</span>
              <span style={{ ...styles.changeDisplay, color: isUp ? '#22c55e' : '#ef4444' }}>
                {isUp ? '▲' : '▼'} {formatChange(quote.change, quote.change_pct)}
              </span>
              <span style={styles.exchangeBadge}>{quote.exchange}</span>
            </>
          ) : (
            <span style={styles.symLabel}>{chartData?.symbol ?? 'Select a stock'}</span>
          )}
        </div>

        <div style={styles.rangeBar}>
          {RANGES.map(r => (
            <button
              key={r.value}
              style={{
                ...styles.rangeBtn,
                background: range === r.value ? '#1e2a4a' : 'transparent',
                color: range === r.value ? '#60a5fa' : '#64748b',
                borderColor: range === r.value ? '#2d4a80' : 'transparent',
              }}
              onClick={() => onRangeChange(r.value)}
            >
              {r.label}
            </button>
          ))}
        </div>
      </div>

      {/* Quote stats row */}
      {quote && (
        <div style={styles.statsRow}>
          <StatItem label="Open" value={formatPrice(quote.prev_close, quote.currency)} />
          <StatItem label="High" value={formatPrice(quote.day_high, quote.currency)} />
          <StatItem label="Low" value={formatPrice(quote.day_low, quote.currency)} />
          <StatItem label="Volume" value={quote.volume ? (quote.volume / 1e6).toFixed(2) + 'M' : '—'} />
          {quote.market_cap > 0 && (
            <StatItem label="Mkt Cap" value={`$${(quote.market_cap / 1e9).toFixed(1)}B`} />
          )}
          <StatItem label="Currency" value={quote.currency} />
        </div>
      )}

      {/* Main chart area */}
      <div style={styles.chartOuter} onClick={() => setHoveredNews(null)}>
        {!backendOnline && (
          <div style={styles.loadingOverlay}>
            <span style={{ ...styles.loadingText, color: '#f59e0b' }}>
              Backend offline — run <code style={{ background: '#2d1a00', padding: '1px 6px', borderRadius: 3, fontFamily: 'monospace', color: '#fbbf24' }}>npm start</code> from the project folder
            </span>
          </div>
        )}
        {backendOnline && loading && (
          <div style={styles.loadingOverlay}>
            <span style={styles.loadingText}>Loading chart...</span>
          </div>
        )}
        <div ref={containerRef} style={styles.chartContainer} />

        {/* News marker tooltip */}
        {hoveredNews && (
          <div
            style={{
              ...styles.newsTooltip,
              left: Math.min(tooltipPos.x, window.innerWidth - 360),
              top: tooltipPos.y + 20,
            }}
            onClick={e => e.stopPropagation()}
          >
            <div style={styles.tooltipSource}>{hoveredNews.source} · {timeAgo(hoveredNews.published_at)}</div>
            <div style={styles.tooltipTitle}>{hoveredNews.title}</div>
            {hoveredNews.url && (
              <a href={hoveredNews.url} target="_blank" rel="noreferrer" style={styles.tooltipLink}>
                Read full article →
              </a>
            )}
            <button onClick={() => setHoveredNews(null)} style={styles.tooltipClose}>✕</button>
          </div>
        )}
      </div>

      {/* Legend */}
      <div style={styles.legend}>
        <span style={styles.legendItem}><span style={{ color: '#ef4444' }}>▲</span> War news</span>
        <span style={styles.legendItem}><span style={{ color: '#f59e0b' }}>▲</span> Oil news</span>
        <span style={styles.legendItem}><span style={{ color: '#60a5fa' }}>▲</span> Market news</span>
        <span style={{ ...styles.legendItem, marginLeft: 'auto', color: '#475569' }}>
          Click marker for details
        </span>
      </div>
    </div>
  );
}

function StatItem({ label, value }: { label: string; value: string }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 2, alignItems: 'flex-start' }}>
      <span style={{ fontSize: 10, color: '#475569', fontWeight: 500 }}>{label}</span>
      <span style={{ fontSize: 12, color: '#cbd5e1', fontFamily: 'monospace' }}>{value}</span>
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  wrapper: {
    flex: 1,
    display: 'flex',
    flexDirection: 'column',
    overflow: 'hidden',
    minWidth: 0,
    background: '#0a0a0f',
  },
  chartHeader: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: '10px 16px',
    borderBottom: '1px solid #1e1e2e',
    flexShrink: 0,
    gap: 12,
  },
  chartInfo: {
    display: 'flex',
    alignItems: 'center',
    gap: 10,
    flex: 1,
    flexWrap: 'wrap',
  },
  symLabel: {
    fontSize: 20,
    fontWeight: 700,
    color: '#f1f5f9',
    fontFamily: 'monospace',
  },
  symName: {
    fontSize: 13,
    color: '#64748b',
  },
  priceDisplay: {
    fontSize: 22,
    fontWeight: 700,
    color: '#e2e8f0',
    fontFamily: 'monospace',
  },
  changeDisplay: {
    fontSize: 13,
    fontWeight: 600,
    fontFamily: 'monospace',
  },
  exchangeBadge: {
    fontSize: 10,
    color: '#475569',
    background: '#1a1a2e',
    padding: '2px 6px',
    borderRadius: 3,
    border: '1px solid #2d2d4e',
  },
  rangeBar: {
    display: 'flex',
    gap: 2,
  },
  rangeBtn: {
    padding: '4px 12px',
    border: '1px solid transparent',
    borderRadius: 4,
    cursor: 'pointer',
    fontSize: 12,
    fontWeight: 600,
    fontFamily: 'monospace',
    transition: 'all 0.1s',
  },
  statsRow: {
    display: 'flex',
    gap: 24,
    padding: '8px 16px',
    borderBottom: '1px solid #1a1a2e',
    flexShrink: 0,
  },
  chartOuter: {
    flex: 1,
    position: 'relative',
    overflow: 'hidden',
    minHeight: 0,
    maxHeight: '55vh',
  },
  loadingOverlay: {
    position: 'absolute',
    inset: 0,
    background: 'rgba(10,10,15,0.7)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 10,
  },
  loadingText: {
    color: '#60a5fa',
    fontSize: 14,
    fontWeight: 500,
  },
  chartContainer: {
    width: '100%',
    height: '100%',
  },
  newsTooltip: {
    position: 'absolute',
    background: '#141428',
    border: '1px solid #2d2d4e',
    borderRadius: 8,
    padding: '12px 14px',
    maxWidth: 340,
    zIndex: 100,
    boxShadow: '0 8px 32px rgba(0,0,0,0.6)',
  },
  tooltipSource: {
    fontSize: 11,
    color: '#64748b',
    marginBottom: 6,
  },
  tooltipTitle: {
    fontSize: 13,
    color: '#e2e8f0',
    lineHeight: 1.5,
    marginBottom: 8,
  },
  tooltipLink: {
    fontSize: 12,
    color: '#60a5fa',
    textDecoration: 'none',
    display: 'block',
  },
  tooltipClose: {
    position: 'absolute',
    top: 8,
    right: 10,
    background: 'none',
    border: 'none',
    color: '#475569',
    cursor: 'pointer',
    fontSize: 14,
    padding: 0,
  },
  legend: {
    display: 'flex',
    gap: 16,
    padding: '6px 16px',
    borderTop: '1px solid #1a1a2e',
    flexShrink: 0,
  },
  legendItem: {
    fontSize: 11,
    color: '#64748b',
    display: 'flex',
    alignItems: 'center',
    gap: 4,
  },
};
