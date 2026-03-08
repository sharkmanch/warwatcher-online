import type { Quote, ChartData, NewsItem, SymbolMeta, TimeRange, NewsFilter } from './types';
import { DEMO_QUOTES, DEMO_NEWS, getDemoChart, jitterQuotes } from './demoData';

// ── Backend URL ────────────────────────────────────────────────────────────────
// In production: VITE_API_URL = "https://warwatcher-backend.onrender.com"
// In local dev:  falls back to "/api" (Vite proxy → localhost:3001)
const API_BASE = import.meta.env.VITE_API_URL
  ? `${import.meta.env.VITE_API_URL}/api`
  : '/api';

// ── Backend availability tracking ──────────────────────────────────────────────
let _backendAvailable: boolean | null = null;
let _lastCheck = 0;
const CHECK_COOLDOWN = 5_000; // Don't re-check more than once every 5s

async function checkBackend(): Promise<boolean> {
  const now = Date.now();
  if (_backendAvailable !== null && now - _lastCheck < CHECK_COOLDOWN) return _backendAvailable;

  try {
    const res = await fetch(`${API_BASE}/health`, { signal: AbortSignal.timeout(8000) });
    _backendAvailable = res.ok;
  } catch {
    _backendAvailable = false;
  }
  _lastCheck = now;
  return _backendAvailable;
}

function resetBackendCheck() {
  _backendAvailable = null;
  _lastCheck = 0;
}

// ── HTTP helpers ───────────────────────────────────────────────────────────────

async function get<T>(path: string): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`);
  if (!res.ok) throw new Error(`API error ${res.status}: ${await res.text()}`);
  return res.json();
}

async function post<T>(path: string, body?: unknown): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!res.ok) throw new Error(`API error ${res.status}: ${await res.text()}`);
  return res.json();
}

// ── Exported API (auto-switches between real backend and demo fallback) ────────

export const api = {
  checkBackend,
  resetBackendCheck,

  getSymbols: async () => {
    if (await checkBackend()) {
      return get<{ stocks: SymbolMeta[]; commodities: SymbolMeta[] }>('/symbols');
    }
    return { stocks: [], commodities: [] };
  },

  getQuotes: async (): Promise<Quote[]> => {
    if (await checkBackend()) {
      return get<Quote[]>('/quotes');
    }
    return DEMO_QUOTES;
  },

  refreshQuotes: async (): Promise<{ refreshed: number; quotes: Quote[] }> => {
    if (await checkBackend()) {
      return get<{ refreshed: number; quotes: Quote[] }>('/quotes/refresh');
    }
    const quotes = jitterQuotes(DEMO_QUOTES);
    return { refreshed: quotes.length, quotes };
  },

  getChart: async (symbol: string, range: TimeRange): Promise<ChartData> => {
    if (await checkBackend()) {
      return get<ChartData>(`/chart/${encodeURIComponent(symbol)}?range=${range}`);
    }
    return getDemoChart(symbol, range);
  },

  getNews: async (category: NewsFilter = 'all', limit = 150): Promise<NewsItem[]> => {
    if (await checkBackend()) {
      return get<NewsItem[]>(`/news?category=${category}&limit=${limit}`);
    }
    let news = DEMO_NEWS;
    if (category !== 'all') news = news.filter(n => n.category === category);
    return news.slice(0, limit);
  },

  triggerUpdate: async (): Promise<{
    success: boolean;
    quotesRefreshed: number;
    newsAdded: number;
    quotes: Quote[];
    news: NewsItem[];
    timestamp: number;
  }> => {
    // On UPDATE press, always re-check backend (it may have woken up)
    resetBackendCheck();
    if (await checkBackend()) {
      return post('/news/update');
    }
    const quotes = jitterQuotes(DEMO_QUOTES);
    return {
      success: true,
      quotesRefreshed: quotes.length,
      newsAdded: 0,
      quotes,
      news: DEMO_NEWS,
      timestamp: Date.now(),
    };
  },
};
