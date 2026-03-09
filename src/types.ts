export interface SymbolMeta {
  symbol: string;
  name: string;
  type: 'stock' | 'oil' | 'gold';
}

export interface Quote {
  symbol: string;
  price: number;
  change: number;
  change_pct: number;
  prev_close: number;
  day_high: number;
  day_low: number;
  market_cap: number;
  volume: number;
  currency: string;
  exchange: string;
  short_name: string;
  market_state: 'REGULAR' | 'PRE' | 'POST' | 'CLOSED' | 'PREPRE' | 'POSTPOST' | 'UNKNOWN';
  pre_market_price: number | null;
  post_market_price: number | null;
  fetched_at: number;
}

export interface Candle {
  time: number;   // unix seconds
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

export interface NewsItem {
  id: number;
  title: string;
  description: string;
  url: string;
  published_at: number;  // ms
  source: string;
  category: 'war' | 'oil' | 'gold' | 'stock' | 'general';
  related_symbols: string;
  fetched_at: number;
}

export interface ChartData {
  symbol: string;
  range: string;
  candles: Candle[];
  news: NewsItem[];
}

export type TimeRange = '1d' | '1w' | '1m' | '3m';
export type NewsFilter = 'all' | 'war' | 'oil' | 'gold' | 'stock';

// Hormuz monitoring data types
export interface TankerFlowEntry {
  date: string;
  ships: number;
}

export interface InsuranceEntry {
  date: string;
  rate: number;
}

export interface AISEntry {
  date: string;
  missing: number;
}

export interface RerouteEntry {
  date: string;
  reroutes: number;
}

export interface AttackEntry {
  date: string;
  missiles: number;
  drones: number;
  naval: number;
}

export type RiskLevel = 'LOW' | 'MODERATE' | 'HIGH' | 'CRITICAL';

export interface HormuzData {
  tankerFlow: TankerFlowEntry[];
  insurance: InsuranceEntry[];
  aisDisappearance: AISEntry[];
  rerouting: RerouteEntry[];
  attacks: AttackEntry[];
  shockIndex: number;
  riskLevel: RiskLevel;
}
