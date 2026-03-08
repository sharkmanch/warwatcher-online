import type { Quote, ChartData, NewsItem, Candle } from './types';

// ── Demo quotes (realistic March 2026 prices) ─────────────────────────────────

const now = Date.now();

export const DEMO_QUOTES: Quote[] = [
  { symbol: 'NVDA',   price: 118.42, change: -2.31, change_pct: -0.0191, prev_close: 120.73, day_high: 121.50, day_low: 117.80, market_cap: 2890000000000, volume: 312000000, currency: 'USD', exchange: 'NMS', short_name: 'NVIDIA Corp', market_state: 'CLOSED', pre_market_price: null, post_market_price: 118.90, fetched_at: now },
  { symbol: 'TSM',    price: 178.55, change: 1.20,  change_pct: 0.0068,  prev_close: 177.35, day_high: 179.80, day_low: 176.90, market_cap: 925000000000,  volume: 18500000,  currency: 'USD', exchange: 'NYQ', short_name: 'Taiwan Semi', market_state: 'CLOSED', pre_market_price: null, post_market_price: 178.20, fetched_at: now },
  { symbol: 'AVAV',   price: 224.10, change: 8.45,  change_pct: 0.0392,  prev_close: 215.65, day_high: 226.30, day_low: 216.00, market_cap: 5400000000,    volume: 2100000,   currency: 'USD', exchange: 'NMS', short_name: 'AeroVironment', market_state: 'CLOSED', pre_market_price: null, post_market_price: 225.00, fetched_at: now },
  { symbol: 'TSLA',   price: 342.80, change: -5.60, change_pct: -0.0161, prev_close: 348.40, day_high: 350.20, day_low: 340.50, market_cap: 1100000000000, volume: 95000000,  currency: 'USD', exchange: 'NMS', short_name: 'Tesla Inc', market_state: 'CLOSED', pre_market_price: null, post_market_price: 343.50, fetched_at: now },
  { symbol: 'PLTR',   price: 78.92,  change: 0.85,  change_pct: 0.0109,  prev_close: 78.07,  day_high: 79.50,  day_low: 77.60,  market_cap: 180000000000,  volume: 42000000,  currency: 'USD', exchange: 'NYQ', short_name: 'Palantir', market_state: 'CLOSED', pre_market_price: null, post_market_price: 79.10, fetched_at: now },
  { symbol: 'SLB',    price: 42.35,  change: -0.72, change_pct: -0.0167, prev_close: 43.07,  day_high: 43.40,  day_low: 42.10,  market_cap: 59000000000,   volume: 11000000,  currency: 'USD', exchange: 'NYQ', short_name: 'SLB', market_state: 'CLOSED', pre_market_price: null, post_market_price: null, fetched_at: now },
  { symbol: 'TEM',    price: 68.20,  change: 2.10,  change_pct: 0.0318,  prev_close: 66.10,  day_high: 69.00,  day_low: 65.80,  market_cap: 12000000000,   volume: 5600000,   currency: 'USD', exchange: 'NMS', short_name: 'Tempus AI', market_state: 'CLOSED', pre_market_price: null, post_market_price: 68.50, fetched_at: now },
  { symbol: 'HY9H.F', price: 148.60, change: -1.40, change_pct: -0.0093, prev_close: 150.00, day_high: 151.20, day_low: 147.80, market_cap: 98000000000,   volume: 45000,     currency: 'EUR', exchange: 'FRA', short_name: 'SK Hynix', market_state: 'CLOSED', pre_market_price: null, post_market_price: null, fetched_at: now },
  { symbol: 'CL=F',   price: 78.42,  change: 2.85,  change_pct: 0.0377,  prev_close: 75.57,  day_high: 79.10,  day_low: 75.20,  market_cap: 0,             volume: 680000,    currency: 'USD', exchange: 'NYM', short_name: 'Crude Oil', market_state: 'CLOSED', pre_market_price: null, post_market_price: null, fetched_at: now },
  { symbol: 'BZ=F',   price: 82.10,  change: 3.15,  change_pct: 0.0399,  prev_close: 78.95,  day_high: 83.00,  day_low: 78.50,  market_cap: 0,             volume: 320000,    currency: 'USD', exchange: 'NYM', short_name: 'Brent Crude', market_state: 'CLOSED', pre_market_price: null, post_market_price: null, fetched_at: now },
  { symbol: 'GC=F',   price: 2985.30, change: 18.50, change_pct: 0.0062, prev_close: 2966.80, day_high: 2992.00, day_low: 2960.00, market_cap: 0,           volume: 210000,    currency: 'USD', exchange: 'CMX', short_name: 'Gold', market_state: 'CLOSED', pre_market_price: null, post_market_price: null, fetched_at: now },
];

// ── Demo news ──────────────────────────────────────────────────────────────────

export const DEMO_NEWS: NewsItem[] = [
  { id: 1,  title: 'US Navy deploys additional carrier group to Persian Gulf amid rising tensions', description: 'The Pentagon confirmed deployment of the USS Eisenhower strike group as a show of force following Iranian missile tests near the Strait of Hormuz.', url: '#', published_at: now - 3600000, source: 'BBC News', category: 'war', related_symbols: 'AVAV,PLTR', fetched_at: now },
  { id: 2,  title: 'Brent crude surges past $82 as Hormuz shipping insurance rates spike', description: 'Oil prices jumped 4% as war risk premiums for tankers crossing the Strait of Hormuz reached their highest level since 2019.', url: '#', published_at: now - 7200000, source: 'MarketWatch', category: 'oil', related_symbols: 'BZ=F,CL=F,SLB', fetched_at: now },
  { id: 3,  title: 'Gold hits $2,985 as investors flee to safe havens', description: 'Spot gold rallied to near-record highs as geopolitical uncertainty drove demand for safe-haven assets.', url: '#', published_at: now - 10800000, source: 'Investing.com', category: 'gold', related_symbols: 'GC=F', fetched_at: now },
  { id: 4,  title: 'NVIDIA earnings beat expectations despite supply chain concerns', description: 'NVIDIA reported strong quarterly results but warned about potential chip export disruption if conflict escalates.', url: '#', published_at: now - 14400000, source: 'MarketWatch', category: 'stock', related_symbols: 'NVDA,TSM', fetched_at: now },
  { id: 5,  title: 'Iran warns of "decisive response" to US sanctions escalation', description: 'Iranian foreign ministry issued a strongly-worded statement threatening to close the Strait of Hormuz if new sanctions are imposed.', url: '#', published_at: now - 18000000, source: 'Al Jazeera', category: 'war', related_symbols: '', fetched_at: now },
  { id: 6,  title: 'AeroVironment shares jump 4% on Pentagon drone contract expansion', description: 'AVAV received a $450M contract extension for Switchblade drone systems amid Middle East operations.', url: '#', published_at: now - 21600000, source: 'MarketWatch', category: 'stock', related_symbols: 'AVAV', fetched_at: now },
  { id: 7,  title: 'Tanker rerouting increases as shipping companies avoid Strait of Hormuz', description: 'Multiple major shipping lines are diverting oil tankers around the Cape of Good Hope, adding 10-14 days to delivery times.', url: '#', published_at: now - 25200000, source: 'BBC News', category: 'oil', related_symbols: 'CL=F,BZ=F', fetched_at: now },
  { id: 8,  title: 'Palantir secures new intelligence contract for Middle East operations', description: 'PLTR awarded classified defense contract supporting US Central Command operations.', url: '#', published_at: now - 28800000, source: 'Investing.com', category: 'stock', related_symbols: 'PLTR', fetched_at: now },
  { id: 9,  title: 'IRGC conducts missile drill near Strait of Hormuz', description: 'Iranian Revolutionary Guard Corps launched a series of anti-ship missile tests in waters near the Strait, raising alarm among Gulf states.', url: '#', published_at: now - 32400000, source: 'Al Jazeera', category: 'war', related_symbols: '', fetched_at: now },
  { id: 10, title: 'TSMC warns of potential disruption to chip deliveries amid global tension', description: 'Taiwan Semiconductor flagged risks of shipping delays through contested sea lanes.', url: '#', published_at: now - 36000000, source: 'MarketWatch', category: 'stock', related_symbols: 'TSM,NVDA,HY9H.F', fetched_at: now },
  { id: 11, title: 'SLB reports increased oilfield services demand in Middle East', description: 'Schlumberger sees surging demand as Gulf states accelerate production capacity.', url: '#', published_at: now - 43200000, source: 'Investing.com', category: 'stock', related_symbols: 'SLB', fetched_at: now },
  { id: 12, title: 'WTI crude hits $78 amid supply disruption fears', description: 'West Texas Intermediate rose sharply as traders priced in potential Strait of Hormuz disruption.', url: '#', published_at: now - 50000000, source: 'MarketWatch', category: 'oil', related_symbols: 'CL=F', fetched_at: now },
  { id: 13, title: 'US deploys Patriot missile systems to Gulf region allies', description: 'Additional air defense assets sent to Saudi Arabia and UAE as precautionary measure.', url: '#', published_at: now - 57600000, source: 'BBC News', category: 'war', related_symbols: 'AVAV', fetched_at: now },
  { id: 14, title: 'Gold traders eye $3,000 level as geopolitical risk premium builds', description: 'Analysts predict gold could breach $3,000 if Hormuz tensions escalate further.', url: '#', published_at: now - 72000000, source: 'Investing.com', category: 'gold', related_symbols: 'GC=F', fetched_at: now },
  { id: 15, title: 'Tesla adjusts production forecast citing Middle East logistics uncertainty', description: 'Elon Musk noted potential battery material supply impacts from Gulf shipping disruptions.', url: '#', published_at: now - 86400000, source: 'MarketWatch', category: 'stock', related_symbols: 'TSLA', fetched_at: now },
];

// ── Demo candle generator ──────────────────────────────────────────────────────

function generateCandles(basePrice: number, days: number, volatility: number): Candle[] {
  const candles: Candle[] = [];
  let price = basePrice * (0.92 + Math.random() * 0.08); // start lower
  const nowSec = Math.floor(Date.now() / 1000);
  const interval = days <= 1 ? 300 : days <= 7 ? 3600 : 86400; // 5min / 1h / 1d
  const count = days <= 1 ? 78 : days <= 7 ? (days * 7) : days;
  const startTime = nowSec - count * interval;

  for (let i = 0; i < count; i++) {
    const move = (Math.random() - 0.48) * volatility * price;
    const open = price;
    const close = price + move;
    const high = Math.max(open, close) + Math.random() * volatility * price * 0.5;
    const low = Math.min(open, close) - Math.random() * volatility * price * 0.5;
    const volume = Math.floor(5000000 + Math.random() * 20000000);
    candles.push({
      time: startTime + i * interval,
      open: +open.toFixed(2),
      high: +high.toFixed(2),
      low: +low.toFixed(2),
      close: +close.toFixed(2),
      volume,
    });
    price = close;
  }
  return candles;
}

const PRICE_MAP: Record<string, { base: number; vol: number }> = {
  'NVDA':   { base: 118, vol: 0.025 },
  'TSM':    { base: 178, vol: 0.018 },
  'AVAV':   { base: 224, vol: 0.03 },
  'TSLA':   { base: 342, vol: 0.028 },
  'PLTR':   { base: 79,  vol: 0.022 },
  'SLB':    { base: 42,  vol: 0.015 },
  'TEM':    { base: 68,  vol: 0.035 },
  'HY9H.F': { base: 148, vol: 0.02 },
  'CL=F':   { base: 78,  vol: 0.03 },
  'BZ=F':   { base: 82,  vol: 0.028 },
  'GC=F':   { base: 2985, vol: 0.008 },
};

const RANGE_DAYS: Record<string, number> = { '1d': 1, '1w': 7, '1m': 30, '3m': 90 };

// Cache so repeated calls for same symbol/range don't regenerate
const chartCache = new Map<string, ChartData>();

export function getDemoChart(symbol: string, range: string): ChartData {
  const key = `${symbol}:${range}`;
  if (chartCache.has(key)) return chartCache.get(key)!;

  const cfg = PRICE_MAP[symbol] ?? { base: 100, vol: 0.02 };
  const days = RANGE_DAYS[range] ?? 7;
  const candles = generateCandles(cfg.base, days, cfg.vol);

  // Pick news items that relate to this symbol
  const relatedNews = DEMO_NEWS.filter(n => {
    if (!n.related_symbols) return false;
    return n.related_symbols.split(',').some(s => s.trim() === symbol);
  }).slice(0, 5);

  const data: ChartData = { symbol, range, candles, news: relatedNews };
  chartCache.set(key, data);
  return data;
}

// ── Randomize quotes slightly (for UPDATE button) ──────────────────────────────

export function jitterQuotes(quotes: Quote[]): Quote[] {
  return quotes.map(q => {
    const move = (Math.random() - 0.48) * 0.015 * q.price;
    const newPrice = +(q.price + move).toFixed(2);
    const change = +(newPrice - q.prev_close).toFixed(2);
    const change_pct = q.prev_close ? change / q.prev_close : 0;
    return { ...q, price: newPrice, change, change_pct, fetched_at: Date.now() };
  });
}
