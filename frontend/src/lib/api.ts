// ============================================================================
// SENTIO TRADE — API CLIENT
// ============================================================================

import type { TraderProfile, CopilotSession, CopilotMessage, JournalEntry, JournalStats, JournalNote, JournalLesson } from './types';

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
    throw new Error(errorBody.message || errorBody.error || `API error: ${res.status}`);
  }

  const json = await res.json();
  return json.data !== undefined ? json.data : json;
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

  updateRule: (ruleId: string, rule: any) =>
    request<any>(`/rules/${ruleId}`, { method: 'PUT', body: JSON.stringify(rule) }),

  toggleRule: (ruleId: string, isEnabled: boolean) =>
    request<any>(`/rules/${ruleId}`, { method: 'PATCH', body: JSON.stringify({ isEnabled }) }),

  deleteRule: (ruleId: string) =>
    request<void>(`/rules/${ruleId}`, { method: 'DELETE' }),

  // Alerts
  getAlerts: (userId: string = 'demo-user', limit: number = 50) =>
    request<any[]>(`/alerts?userId=${userId}&limit=${limit}`),

  updateAlertFeedback: (alertId: string, feedback: string) =>
    request<any>(`/alerts/${alertId}/feedback`, { method: 'PUT', body: JSON.stringify({ feedback }) }),

  // Watchlists
  getWatchlist: (userId: string = 'demo-user') =>
    request<any[]>(`/watchlists?userId=${userId}`),

  syncWatchlist: (symbols: string[], userId: string = 'demo-user') =>
    request<any>('/watchlists', { method: 'PUT', body: JSON.stringify({ symbols, userId }) }),

  getCryptoSymbols: () => request<string[]>('/assets/crypto-symbols'),

  // Billing & Subscriptions
  createCheckoutSession: (tier: 'STRATEGIST') =>
    request<{ url: string }>('/billing/checkout-session', { method: 'POST', body: JSON.stringify({ tier }) }),

  createPortalSession: () =>
    request<{ url: string }>('/billing/portal-session', { method: 'POST' }),

  mockUpgrade: (tier: 'OBSERVER' | 'STRATEGIST') =>
    request<any>('/billing/mock-upgrade', { method: 'POST', body: JSON.stringify({ tier }) }),

  cancelSubscription: () =>
    request<{ success: boolean }>('/billing/cancel-subscription', { method: 'POST' }),

  reactivateSubscription: () =>
    request<{ success: boolean }>('/billing/reactivate-subscription', { method: 'POST' }),

  changeTier: (targetTier: 'STRATEGIST') =>
    request<{ success: boolean }>('/billing/change-tier', { method: 'POST', body: JSON.stringify({ targetTier }) }),

  getMe: () =>
    request<{ user: any; preferences: any }>('/auth/me'),

  updatePreferences: (preferences: any) =>
    request<any>('/preferences', { method: 'PUT', body: JSON.stringify(preferences) }),

  // Copilot ("Trade Bro" AI)
  getCopilotProfile: (userId?: string) =>
    request<TraderProfile>(`/copilot/profile${userId ? `?userId=${userId}` : ''}`),

  getCopilotSessions: (userId?: string) =>
    request<CopilotSession[]>(`/copilot/sessions${userId ? `?userId=${userId}` : ''}`),

  createCopilotSession: (title?: string, userId?: string) =>
    request<CopilotSession>('/copilot/sessions', {
      method: 'POST',
      body: JSON.stringify({ title, userId }),
    }),

  deleteCopilotSession: (sessionId: string, userId?: string) =>
    request<{ success: boolean; message: string }>(`/copilot/sessions/${sessionId}${userId ? `?userId=${userId}` : ''}`, {
      method: 'DELETE',
    }),

  sendCopilotMessage: (message: string, userId?: string, sessionId?: string, imageUrl?: string) =>
    request<CopilotMessage>('/copilot/message', {
      method: 'POST',
      body: JSON.stringify({ message, userId, sessionId, imageUrl }),
    }),

  getCopilotHistory: (userId?: string, limit = 50, sessionId?: string) => {
    const q = new URLSearchParams();
    if (limit) q.set('limit', limit.toString());
    if (userId) q.set('userId', userId);
    if (sessionId) q.set('sessionId', sessionId);
    return request<CopilotMessage[]>(`/copilot/history?${q.toString()}`);
  },

  resetCopilot: (userId?: string) =>
    request<{ success: boolean; message: string }>('/copilot/reset', {
      method: 'POST',
      body: JSON.stringify({ userId }),
    }),

  clearCopilotHistory: (userId?: string, sessionId?: string) => {
    const q = new URLSearchParams();
    if (userId) q.set('userId', userId);
    if (sessionId) q.set('sessionId', sessionId);
    const qs = q.toString() ? `?${q.toString()}` : '';
    return request<{ success: boolean; message: string }>(`/copilot/history${qs}`, {
      method: 'DELETE',
    });
  },

  getCopilotKlines: (symbol: string, interval = '15m', limit = 100) =>
    request<{ time: number; open: number; high: number; low: number; close: number; volume: number }[]>(
      `/copilot/klines?symbol=${encodeURIComponent(symbol)}&interval=${interval}&limit=${limit}`
    ),

  // Trading Journal & Analytics
  getJournalEntries: (params?: { symbol?: string; outcome?: string; userId?: string }) => {
    const queryParts: string[] = [];
    if (params?.symbol) queryParts.push(`symbol=${encodeURIComponent(params.symbol)}`);
    if (params?.outcome) queryParts.push(`outcome=${encodeURIComponent(params.outcome)}`);
    if (params?.userId) queryParts.push(`userId=${encodeURIComponent(params.userId)}`);
    const qs = queryParts.length ? `?${queryParts.join('&')}` : '';
    return request<JournalEntry[]>(`/journal${qs}`);
  },

  getJournalStats: (userId?: string) =>
    request<JournalStats>(`/journal/stats${userId ? `?userId=${userId}` : ''}`),

  createJournalEntry: (entry: Partial<JournalEntry>) =>
    request<JournalEntry>('/journal', {
      method: 'POST',
      body: JSON.stringify(entry),
    }),

  updateJournalEntry: (id: string, entry: Partial<JournalEntry>) =>
    request<JournalEntry>(`/journal/${id}`, {
      method: 'PUT',
      body: JSON.stringify(entry),
    }),

  deleteJournalEntry: (id: string, userId?: string) =>
    request<{ success: boolean; message: string }>(`/journal/${id}${userId ? `?userId=${userId}` : ''}`, {
      method: 'DELETE',
    }),

  // Trader's Diary & Journal Notes
  getJournalNotes: (params?: { category?: string; search?: string; mood?: string; userId?: string }) => {
    const queryParts: string[] = [];
    if (params?.category) queryParts.push(`category=${encodeURIComponent(params.category)}`);
    if (params?.search) queryParts.push(`search=${encodeURIComponent(params.search)}`);
    if (params?.mood) queryParts.push(`mood=${encodeURIComponent(params.mood)}`);
    if (params?.userId) queryParts.push(`userId=${encodeURIComponent(params.userId)}`);
    const qs = queryParts.length ? `?${queryParts.join('&')}` : '';
    return request<JournalNote[]>(`/journal/notes${qs}`);
  },

  getJournalNote: (id: string, userId?: string) =>
    request<JournalNote>(`/journal/notes/${id}${userId ? `?userId=${userId}` : ''}`),

  createJournalNote: (note: Partial<JournalNote>) =>
    request<JournalNote>('/journal/notes', {
      method: 'POST',
      body: JSON.stringify(note),
    }),

  updateJournalNote: (id: string, note: Partial<JournalNote>) =>
    request<JournalNote>(`/journal/notes/${id}`, {
      method: 'PUT',
      body: JSON.stringify(note),
    }),

  togglePinJournalNote: (id: string, userId?: string) =>
    request<JournalNote>(`/journal/notes/${id}/pin${userId ? `?userId=${userId}` : ''}`, {
      method: 'PATCH',
    }),

  deleteJournalNote: (id: string, userId?: string) =>
    request<{ success: boolean; message: string }>(`/journal/notes/${id}${userId ? `?userId=${userId}` : ''}`, {
      method: 'DELETE',
    }),

  getJournalLessons: (userId?: string) =>
    request<JournalLesson[]>(`/journal/lessons${userId ? `?userId=${userId}` : ''}`),

  // Health & Status
  health: () => request<any>('/health'),
  getSystemStatus: () => request<any>('/status'),

  // Analytics & Retention Telemetry
  trackEvent: (eventName: string, properties?: Record<string, any>, userId?: string) =>
    request<{ recorded: boolean }>('/analytics/event', {
      method: 'POST',
      body: JSON.stringify({ eventName, properties, userId }),
    }).catch(() => ({ recorded: false })),

  getAnalyticsFunnel: () => request<{ funnel: any[]; generatedAt: string }>('/analytics/funnel'),

  // Support Tickets
  createSupportTicket: (data: { category: string; message: string; email?: string }) =>
    request<{ success: boolean; data: any }>('/support', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  // Reviews
  submitReview: (data: { userName: string; tradingStyle?: string; rating: number; reviewText: string; allowDisplay?: boolean }) =>
    request<{ success: boolean; data: any }>('/reviews', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  getReviews: () => request<any[]>('/reviews'),
};
