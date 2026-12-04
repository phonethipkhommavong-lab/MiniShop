import { FRIENDLY_SYSTEM_ERROR_LAO } from '../utils/safeData';

export interface SystemErrorLogEntry {
  id: string;
  timestamp: string;
  source:
    | 'error_boundary'
    | 'window_error'
    | 'unhandled_rejection'
    | 'api_retry_exhausted'
    | 'manual';
  fileName: string;
  lineNumber: number | null;
  columnNumber: number | null;
  cause: string;
  componentName?: string;
  componentStack?: string;
  url: string;
  userAgent: string;
}

const LOCAL_ERROR_LOGS_KEY = 'minishop_auto_error_logs_v1';
const CHUNK_RELOAD_GUARD_KEY = 'minishop_chunk_reload_at';
const MAX_LOCAL_ERROR_LOGS = 50;
const ERROR_DEDUP_WINDOW_MS = 10_000;
const AUTO_RETRY_ATTEMPTS = 3;
const RETRY_DELAYS_MS = [450, 950, 1800];

let rawFetchRef: typeof window.fetch | null = null;
let resilientFetchInstalled = false;
let globalHandlersInstalled = false;

const recentErrorFingerprints = new Map<string, number>();

type NetworkRecoveryListener = (state: {
  degraded: boolean;
  message: string;
  failedUrl?: string;
}) => void;

const recoveryListeners = new Set<NetworkRecoveryListener>();
let currentDegradedState = false;

export function subscribeGlobalRecoveryBanner(
  listener: NetworkRecoveryListener
): () => void {
  recoveryListeners.add(listener);
  return () => {
    recoveryListeners.delete(listener);
  };
}

function notifyRecoveryListeners(
  degraded: boolean,
  failedUrl?: string
): void {
  if (currentDegradedState === degraded && !degraded) return;
  currentDegradedState = degraded;
  recoveryListeners.forEach((fn) => {
    try {
      fn({
        degraded,
        message: FRIENDLY_SYSTEM_ERROR_LAO,
        failedUrl,
      });
    } catch {
      // Never allow listener failure to cascade
    }
  });
}

export function dismissGlobalRecoveryBanner(): void {
  notifyRecoveryListeners(false);
}

export function isChunkLoadErrorMessage(msg: string): boolean {
  return (
    msg.includes('Failed to fetch dynamically imported module') ||
    msg.includes('Importing a module script failed') ||
    msg.includes('Loading chunk') ||
    msg.includes('ChunkLoadError') ||
    msg.includes('Unable to preload CSS')
  );
}

export function recoverFromStaleChunkError(): void {
  if (typeof window === 'undefined') return;
  try {
    const lastReload = Number(
      window.sessionStorage.getItem(CHUNK_RELOAD_GUARD_KEY) || '0'
    );
    const now = Date.now();
    if (!lastReload || now - lastReload > 15_000) {
      window.sessionStorage.setItem(CHUNK_RELOAD_GUARD_KEY, String(now));
      window.location.reload();
    }
  } catch {
    // ignore storage restriction
  }
}

export function parseErrorLocation(
  error: unknown,
  fallbackFile = 'unknown',
  fallbackLine: number | null = null,
  fallbackCol: number | null = null
): {
  fileName: string;
  lineNumber: number | null;
  columnNumber: number | null;
  cause: string;
} {
  let cause = 'Unknown runtime error';
  let stack = '';
  if (error instanceof Error) {
    cause = error.message || error.name || cause;
    stack = error.stack || '';
  } else if (typeof error === 'string') {
    cause = error;
  } else if (error && typeof error === 'object') {
    const obj = error as Record<string, unknown>;
    if (typeof obj.message === 'string') cause = obj.message;
    else {
      try {
        cause = JSON.stringify(error).slice(0, 300);
      } catch {
        cause = String(error);
      }
    }
    if (typeof obj.stack === 'string') stack = obj.stack;
  }

  let fileName = fallbackFile;
  let lineNumber = fallbackLine;
  let columnNumber = fallbackCol;

  if (stack) {
    // Match Chrome/Edge/Safari/Firefox stack frames: (https://.../file.js:123:45) or @https://.../file.js:123:45
    const lines = stack.split('\n');
    for (const line of lines) {
      const m = line.match(/(?:at\s+.*?\(?|@)([^\s()@]+):(\d+):(\d+)\)?/);
      if (m) {
        const candidateFile = m[1];
        if (candidateFile.includes('errorRecoveryService')) continue;
        fileName = candidateFile;
        lineNumber = Number(m[2]) || null;
        columnNumber = Number(m[3]) || null;
        break;
      }
    }
  }

  return {
    fileName: fileName.slice(0, 260),
    lineNumber,
    columnNumber,
    cause: cause.slice(0, 500),
  };
}

export function getLocalErrorLogs(): SystemErrorLogEntry[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(LOCAL_ERROR_LOGS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as SystemErrorLogEntry[]) : [];
  } catch {
    return [];
  }
}

export function logAndReportError(params: {
  source: SystemErrorLogEntry['source'];
  error: unknown;
  fileName?: string;
  lineNumber?: number | null;
  columnNumber?: number | null;
  componentName?: string;
  componentStack?: string;
}): SystemErrorLogEntry | null {
  const parsed = parseErrorLocation(
    params.error,
    params.fileName || 'unknown',
    params.lineNumber ?? null,
    params.columnNumber ?? null
  );

  const fingerprint = `${params.source}|${parsed.fileName}|${parsed.lineNumber ?? ''}|${parsed.cause.slice(0, 120)}`;
  const now = Date.now();
  const lastSeen = recentErrorFingerprints.get(fingerprint) || 0;
  if (now - lastSeen < ERROR_DEDUP_WINDOW_MS) {
    return null;
  }
  recentErrorFingerprints.set(fingerprint, now);
  if (recentErrorFingerprints.size > 100) {
    const oldestKey = recentErrorFingerprints.keys().next().value;
    if (oldestKey) recentErrorFingerprints.delete(oldestKey);
  }

  const entry: SystemErrorLogEntry = {
    id: `err_${now}_${Math.random().toString(36).slice(2, 7)}`,
    timestamp: new Date(now).toISOString(),
    source: params.source,
    fileName: parsed.fileName,
    lineNumber: parsed.lineNumber,
    columnNumber: parsed.columnNumber,
    cause: parsed.cause,
    componentName: params.componentName,
    componentStack: params.componentStack
      ? params.componentStack.slice(0, 800)
      : undefined,
    url: typeof window !== 'undefined' ? window.location.href : '',
    userAgent: typeof navigator !== 'undefined' ? navigator.userAgent : '',
  };

  // Structured developer diagnostic log in Console
  try {
    console.warn(
      `[AutoErrorLogger] ${entry.source} | file=${entry.fileName}:${entry.lineNumber ?? '?'} | cause=${entry.cause}`,
      entry
    );
  } catch {
    // ignore console restriction
  }

  // Persist locally (capped at 50 entries)
  if (typeof window !== 'undefined') {
    try {
      const existing = getLocalErrorLogs();
      const next = [entry, ...existing].slice(0, MAX_LOCAL_ERROR_LOGS);
      window.localStorage.setItem(LOCAL_ERROR_LOGS_KEY, JSON.stringify(next));
    } catch {
      // ignore storage quota error
    }
  }

  // Non-blocking report to backend DB using raw unpatched fetch (never recurses)
  const sender =
    rawFetchRef || (typeof window !== 'undefined' ? window.fetch.bind(window) : null);
  if (sender && typeof window !== 'undefined') {
    try {
      void sender('/api/system/error-log', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Requested-With': 'XMLHttpRequest',
        },
        keepalive: true,
        body: JSON.stringify(entry),
      }).catch(() => {
        // Silent failure: telemetry must never impact UX
      });
    } catch {
      // ignore
    }
  }

  return entry;
}

function getRequestUrlAndMethod(
  input: RequestInfo | URL,
  init?: RequestInit
): { url: string; method: string } {
  let url = '';
  let method = (init?.method || '').toUpperCase();
  if (typeof input === 'string') {
    url = input;
  } else if (input instanceof URL) {
    url = input.toString();
  } else if (typeof Request !== 'undefined' && input instanceof Request) {
    url = input.url;
    if (!method) method = (input.method || 'GET').toUpperCase();
  }
  if (!method) method = 'GET';
  return { url, method };
}

function isSameOriginApiRequest(url: string): boolean {
  if (!url) return false;
  if (url.startsWith('/api/')) return true;
  if (typeof window !== 'undefined') {
    try {
      const parsed = new URL(url, window.location.origin);
      return (
        parsed.origin === window.location.origin &&
        parsed.pathname.startsWith('/api/')
      );
    } catch {
      return false;
    }
  }
  return false;
}

function isRetryableStatus(status: number): boolean {
  return (
    status === 408 ||
    status === 429 ||
    status === 500 ||
    status === 502 ||
    status === 503 ||
    status === 504
  );
}

function isNonIdempotentMutationPath(url: string): boolean {
  return (
    url.includes('/api/orders') ||
    url.includes('/api/customer/register') ||
    url.includes('/api/customer/login') ||
    url.includes('/api/admin/login') ||
    url.includes('/api/payments') ||
    url.includes('/api/system/error-log') ||
    url.includes('/api/realtime/events')
  );
}

function isSilentBackgroundPath(url: string): boolean {
  return (
    url.includes('/api/customer/presence') ||
    url.includes('/api/system/error-log') ||
    url.includes('/api/realtime/events')
  );
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => {
    window.setTimeout(resolve, ms);
  });
}

export async function fetchWithAutoRetry(
  input: RequestInfo | URL,
  init?: RequestInit,
  maxRetries = AUTO_RETRY_ATTEMPTS
): Promise<Response> {
  const baseFetch =
    rawFetchRef || window.fetch.bind(window);
  const { url, method } = getRequestUrlAndMethod(input, init);

  // Bypass SSE streams, error logger, and non-API third-party URLs
  if (
    !isSameOriginApiRequest(url) ||
    url.includes('/api/realtime/events') ||
    url.includes('/api/system/error-log')
  ) {
    return baseFetch(input, init);
  }

  const isIdempotentRead = method === 'GET' || method === 'HEAD';
  const canRetryNetworkError =
    isIdempotentRead || !isNonIdempotentMutationPath(url);
  const effectiveMaxRetries = canRetryNetworkError ? maxRetries : 0;

  let lastError: unknown = null;
  let lastResponse: Response | null = null;

  for (let attempt = 0; attempt <= effectiveMaxRetries; attempt += 1) {
    if (init?.signal?.aborted) {
      throw new DOMException('Aborted', 'AbortError');
    }
    try {
      const response = await baseFetch(input, init);
      // Never retry 4xx auth/validation/blocked responses (400, 401, 403, 404, 409, 422)
      if (response.ok) {
        if (currentDegradedState && !isSilentBackgroundPath(url)) {
          notifyRecoveryListeners(false);
        }
        return response;
      }
      if (isIdempotentRead && isRetryableStatus(response.status)) {
        lastResponse = response;
        if (attempt < effectiveMaxRetries) {
          const delay = RETRY_DELAYS_MS[attempt] ?? 1800;
          await sleep(delay);
          continue;
        }
      } else {
        return response;
      }
    } catch (err) {
      lastError = err;
      if (err instanceof DOMException && err.name === 'AbortError') {
        throw err;
      }
      if (attempt < effectiveMaxRetries) {
        const delay = RETRY_DELAYS_MS[attempt] ?? 1800;
        await sleep(delay);
        continue;
      }
    }
  }

  // All 3 retries exhausted -> log cleanly & show polite Lao banner for user-facing API calls
  const failureCause = lastResponse
    ? `API ${method} ${url} failed with HTTP ${lastResponse.status} after ${effectiveMaxRetries} retries`
    : `Network failure on ${method} ${url} after ${effectiveMaxRetries} retries: ${
        lastError instanceof Error ? lastError.message : String(lastError || 'offline')
      }`;

  logAndReportError({
    source: 'api_retry_exhausted',
    error: new Error(failureCause),
    fileName: url,
  });

  if (!isSilentBackgroundPath(url)) {
    notifyRecoveryListeners(true, url);
  }

  if (lastResponse) {
    return lastResponse;
  }
  throw lastError instanceof Error ? lastError : new Error(FRIENDLY_SYSTEM_ERROR_LAO);
}

export function installGlobalResilientFetch(): void {
  if (typeof window === 'undefined' || resilientFetchInstalled) return;
  if (typeof window.fetch !== 'function') return;
  resilientFetchInstalled = true;
  rawFetchRef = window.fetch.bind(window);

  const wrappedFetch: typeof window.fetch = (
    input: RequestInfo | URL,
    init?: RequestInit
  ): Promise<Response> => {
    return fetchWithAutoRetry(input, init, AUTO_RETRY_ATTEMPTS);
  };

  try {
    const desc = Object.getOwnPropertyDescriptor(window, 'fetch');
    if (desc && !desc.writable && desc.configurable) {
      Object.defineProperty(window, 'fetch', {
        configurable: true,
        writable: true,
        value: wrappedFetch,
      });
    } else if (!desc || desc.writable || desc.set) {
      window.fetch = wrappedFetch;
    } else if (desc.configurable) {
      Object.defineProperty(window, 'fetch', {
        configurable: true,
        writable: true,
        value: wrappedFetch,
      });
    }
  } catch {
    // Environment exposes a non-configurable getter-only window.fetch; keep native fetch safely.
  }
}

export function installGlobalErrorHandlers(): void {
  if (typeof window === 'undefined' || globalHandlersInstalled) return;
  globalHandlersInstalled = true;

  window.addEventListener('vite:preloadError', (event) => {
    event.preventDefault();
    logAndReportError({
      source: 'window_error',
      error: new Error('Vite preload chunk error'),
      fileName: 'vite:preloadError',
    });
    recoverFromStaleChunkError();
  });

  window.addEventListener('error', (event: ErrorEvent) => {
    const rawMsg = String(
      event.error instanceof Error
        ? event.error.message
        : event.message || ''
    );
    // Ignore benign ResizeObserver loop notifications
    if (rawMsg.includes('ResizeObserver loop')) {
      return;
    }
    logAndReportError({
      source: 'window_error',
      error: event.error || new Error(rawMsg || 'Uncaught window error'),
      fileName: event.filename || undefined,
      lineNumber: event.lineno || null,
      columnNumber: event.colno || null,
    });
    if (isChunkLoadErrorMessage(rawMsg)) {
      event.preventDefault();
      recoverFromStaleChunkError();
    }
  });

  window.addEventListener('unhandledrejection', (event: PromiseRejectionEvent) => {
    const rawMsg = String(
      event.reason instanceof Error
        ? event.reason.message
        : event.reason || ''
    );
    if (rawMsg.includes('AbortError')) {
      return;
    }
    logAndReportError({
      source: 'unhandled_rejection',
      error: event.reason || new Error('Unhandled promise rejection'),
    });
    if (isChunkLoadErrorMessage(rawMsg)) {
      event.preventDefault();
      recoverFromStaleChunkError();
    }
  });
}

// Auto-Fix: Clear stale caches, unregister stale service workers, repair corrupt storage, and reload cleanly
export async function autoFixClearCacheAndReload(): Promise<void> {
  if (typeof window === 'undefined') return;
  try {
    // 1. Clear Cache Storage (SW/browser caches)
    if ('caches' in window && window.caches) {
      const names = await window.caches.keys().catch(() => [] as string[]);
      await Promise.allSettled(names.map((name) => window.caches.delete(name)));
    }
  } catch {
    // ignore
  }

  try {
    // 2. Unregister any stale service workers
    if ('serviceWorker' in navigator && navigator.serviceWorker) {
      const regs = await navigator.serviceWorker
        .getRegistrations()
        .catch(() => []);
      await Promise.allSettled(regs.map((r) => r.unregister()));
    }
  } catch {
    // ignore
  }

  try {
    // 3. Remove any corrupted JSON entries & transient cache keys in localStorage/sessionStorage
    const preservePrefixes = [
      'firebase:',
      'minishop_terms_accepted',
      'minishop_customer_rehydrate',
    ];
    const keysToRemove: string[] = [];
    for (let i = 0; i < window.localStorage.length; i += 1) {
      const key = window.localStorage.key(i);
      if (!key) continue;
      if (preservePrefixes.some((p) => key.startsWith(p))) {
        // Still remove if corrupted JSON
        try {
          const val = window.localStorage.getItem(key);
          if (val && (val.startsWith('{') || val.startsWith('['))) {
            JSON.parse(val);
          }
        } catch {
          keysToRemove.push(key);
        }
        continue;
      }
      keysToRemove.push(key);
    }
    keysToRemove.forEach((k) => {
      try {
        window.localStorage.removeItem(k);
      } catch {
        // ignore
      }
    });
    window.sessionStorage.clear();
  } catch {
    // ignore storage errors
  }

  try {
    const cleanUrl = new URL(window.location.href);
    cleanUrl.searchParams.set('_recover', String(Date.now()));
    window.location.replace(cleanUrl.toString());
  } catch {
    window.location.reload();
  }
}
