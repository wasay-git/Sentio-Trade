// ============================================================================
// SENTIO TRADE — API CLIENT
// ============================================================================

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api';

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };

  if (typeof window !== 'undefined') {
    const token = localStorage.getItem('sentio_token');
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }
  }

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: {
      ...headers,
      ...options?.headers,
    },
  });

  if (!res.ok) {
    const errorBody = await res.json().catch(() => ({}));
    throw new Error(errorBody.error || `API error: ${res.status}`);
  }

  const json = await res.json();
  return json.data;
}

export const api = {
  // Assets
  getAssets: (filter?: string) =>
    request<any[]>(`/assets${filter ? `?asset_class=${filter}` : ''}`),

  getAsset: (symbol: string) =>
    request<any>(`/assets/${symbol}`),

  // Rules
  getRules: (userId: string = 'demo-user') =>
    request<any[]>(`/rules?userId=${userId}`),

  createRule: (rule: any) =>
    request<any>('/rules', { method: 'POST', body: JSON.stringify(rule) }),

  toggleRule: (ruleId: string, isEnabled: boolean) =>
    request<any>(`/rules/${ruleId}`, { method: 'PATCH', body: JSON.stringify({ isEnabled }) }),

  deleteRule: (ruleId: string) =>
    request<void>(`/rules/${ruleId}`, { method: 'DELETE' }),

  // Clusters
  getClusters: (params?: { urgency?: string; asset?: string; limit?: number }) => {
    const searchParams = new URLSearchParams();
    if (params?.urgency) searchParams.set('urgency', params.urgency);
    if (params?.asset) searchParams.set('asset', params.asset);
    if (params?.limit) searchParams.set('limit', String(params.limit));
    return request<any[]>(`/clusters?${searchParams.toString()}`);
  },

  getLiveClusters: () => request<any[]>('/clusters/live'),

  // Alerts
  getAlerts: (userId: string = 'demo-user', limit: number = 50) =>
    request<any[]>(`/alerts?userId=${userId}&limit=${limit}`),

  getAlertStats: (userId: string = 'demo-user', symbol?: string) => {
    const params = new URLSearchParams({ userId });
    if (symbol) params.set('symbol', symbol);
    return request<any>(`/alerts/stats?${params.toString()}`);
  },

  // Watchlists
  getWatchlist: (userId: string = 'demo-user') =>
    request<any[]>(`/watchlists?userId=${userId}`),

  syncWatchlist: (symbols: string[], userId: string = 'demo-user') =>
    request<any>('/watchlists', { method: 'PUT', body: JSON.stringify({ symbols, userId }) }),

  getCryptoSymbols: () => request<string[]>('/assets/crypto-symbols'),

  // Health
  health: () => request<any>('/health'),
};
