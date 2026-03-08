import type { Quote, ChartData, NewsItem, SymbolMeta, TimeRange, NewsFilter } from './types';
import { DEMO_QUOTES, DEMO_NEWS, getDemoChart, jitterQuotes } from './demoData';

// ── Detect if a real backend is available ──────────────────────────────────────
// In production (Vercel), there's no backend — always use demo mode.
// In dev with backend running, use real API.

let _backendAvailable: boolean | null = null;

async function checkBackend(): Promise<boolean> {
  if (_backendAvailable !== null) return _backendAvailable;
  try {
    const res = await fetch('/api/health', { signal: AbortSignal.timeout(2000) });
    _backendAvailable = res.ok;
  } catch {
    _backendAvailable = false;
  }
  return _backendAvailable;
}

// Allow re-checking (e.g. on UPDATE press)
function resetBackendCheck() { _backendAvailable = null; }

// ── Real API calls ─────────────────────────────────────────────────────────────

async function get<T>(path: string): Promise<T> {
  const res = await fetch(`/api${path}`);
  if (!res.ok) throw new Error(`API error ${res.status}: ${await res.text()}`);
  return res.json();
}

async function post<T>(path: string, body?: unknown): Promise<T> {
  const res = await fetch(`/api${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!res.ok) throw new Error(`API error ${res.status}: ${await res.text()}`);
  return res.json();
}

// ── Exported API (auto-switches between real and demo) ─────────────────────────

export const api = {
  checkBackend,
  resetBackendCheck,

  getSymbols: async () => {
    if (await checkBackend()) {
      return get<{ stocks: SymbolMeta[]; commodities: SymbolMeta[] }>('/symbols');
    }
    // Not needed — symbols are hardcoded in App.tsx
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
    if (await checkBackend()) {
      return post('/news/update');
    }
    // Demo mode: return jittered data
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
