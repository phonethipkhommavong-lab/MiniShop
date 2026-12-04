import type { AppNotification, StoreCreditTransaction } from '../types/shop';

export type RealtimeEventType =
  | 'connected'
  | 'storefront_updated'
  | 'game_topups_updated'
  | 'shop_application_created'
  | 'shop_applications_updated'
  | 'store_change_requests_updated'
  | 'store_change_reviewed'
  | 'store_credit_updated'
  | 'customers_updated'
  | 'customer_blocked'
  | 'customer_deleted'
  | 'orders_updated'
  | 'managed_admins_updated'
  | 'chat_updated'
  | 'ads_updated'
  | 'presence_updated';

export interface RealtimeEventPayload {
  type: RealtimeEventType;
  ts: number;
  serverless?: boolean;
  storeName?: string;
  shopType?: 'general' | 'game_topup';
  applicationId?: string;
  requestId?: string;
  customerId?: string;
  orderId?: string;
  action?: 'credit' | 'debit';
  amount?: number;
  storeCreditBalance?: number;
  transaction?: StoreCreditTransaction;
  notification?: AppNotification;
  closed?: boolean;
  summaryTh?: string;
  summaryLo?: string;
  blocked?: boolean;
  sessionId?: string;
  storeId?: string;
}

type RealtimeListener = (event: RealtimeEventPayload) => void;

const listeners = new Set<RealtimeListener>();
let eventSource: EventSource | null = null;
let reconnectTimer: number | null = null;
let reconnectDelayMs = 1500;
let sseDisabledByServerless = false;

function clearReconnectTimer(): void {
  if (reconnectTimer !== null && typeof window !== 'undefined') {
    window.clearTimeout(reconnectTimer);
    reconnectTimer = null;
  }
}

function dispatchEvent(payload: RealtimeEventPayload): void {
  listeners.forEach((fn) => {
    try {
      fn(payload);
    } catch {
      // keep other subscribers isolated
    }
  });
}

function ensureConnection(): void {
  if (typeof window === 'undefined' || typeof EventSource === 'undefined') {
    return;
  }
  if (sseDisabledByServerless || listeners.size === 0) return;
  if (eventSource && eventSource.readyState !== EventSource.CLOSED) {
    return;
  }

  clearReconnectTimer();
  try {
    const es = new EventSource('/api/realtime/events');
    eventSource = es;

    es.onopen = () => {
      reconnectDelayMs = 1500;
    };

    es.onmessage = (evt) => {
      if (!evt.data) return;
      try {
        const parsed = JSON.parse(evt.data) as RealtimeEventPayload;
        if (parsed && parsed.serverless) {
          // On Vercel serverless, SSE closes immediately; polling handles live sync cleanly.
          sseDisabledByServerless = true;
          clearReconnectTimer();
          try {
            es.close();
          } catch {
            // ignore close error
          }
          if (eventSource === es) {
            eventSource = null;
          }
          return;
        }
        if (parsed && typeof parsed.type === 'string') {
          dispatchEvent(parsed);
        }
      } catch {
        // ignore malformed heartbeat chunks
      }
    };

    es.onerror = () => {
      try {
        es.close();
      } catch {
        // ignore close error
      }
      if (eventSource === es) {
        eventSource = null;
      }
      if (sseDisabledByServerless) return;
      if (listeners.size > 0) {
        clearReconnectTimer();
        const delay = reconnectDelayMs;
        reconnectDelayMs = Math.min(reconnectDelayMs * 1.7, 30000);
        reconnectTimer = window.setTimeout(() => {
          reconnectTimer = null;
          ensureConnection();
        }, delay);
      }
    };
  } catch {
    // EventSource unavailable
  }
}

function teardownIfUnused(): void {
  if (listeners.size > 0) return;
  clearReconnectTimer();
  if (eventSource) {
    try {
      eventSource.close();
    } catch {
      // ignore
    }
    eventSource = null;
  }
}

export function subscribeRealtimeEvents(listener: RealtimeListener): () => void {
  listeners.add(listener);
  ensureConnection();

  return () => {
    listeners.delete(listener);
    teardownIfUnused();
  };
}
