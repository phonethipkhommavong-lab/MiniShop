// Defensive null/undefined fallback helpers to prevent runtime crashes on partial or corrupt data

export const FRIENDLY_SYSTEM_ERROR_LAO =
  'ລະບົບກຳລັງປັບປຸງຂໍ້ມູນຊົ່ວຄາວ ກະລຸນາລໍຖ້າຈັກໜ່ອຍ ຫຼື ກົດໂຫຼດໜ້າເວັບໃໝ່ອີກຄັ້ງ.';

export function safeArray<T>(value: unknown, fallback: T[] = []): T[] {
  if (Array.isArray(value)) {
    return value as T[];
  }
  return fallback;
}

export function safeString(value: unknown, fallback = ''): string {
  if (typeof value === 'string') return value;
  if (typeof value === 'number' && Number.isFinite(value)) return String(value);
  return fallback;
}

export function safeNumber(value: unknown, fallback = 0): number {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value === 'string') {
    const parsed = Number(value.trim());
    if (Number.isFinite(parsed)) return parsed;
  }
  return fallback;
}

export function safeBoolean(value: unknown, fallback = false): boolean {
  if (typeof value === 'boolean') return value;
  return fallback;
}

export function safeObject<T extends Record<string, unknown>>(
  value: unknown,
  fallback: T
): T {
  if (value && typeof value === 'object' && !Array.isArray(value)) {
    return value as T;
  }
  return fallback;
}

export function safeJsonParse<T>(raw: string | null | undefined, fallback: T): T {
  if (typeof raw !== 'string' || !raw.trim()) return fallback;
  try {
    const parsed = JSON.parse(raw);
    return parsed === null || parsed === undefined ? fallback : (parsed as T);
  } catch {
    return fallback;
  }
}

export function safeStorageGet<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (raw === null || raw === undefined) return fallback;
    const parsed = JSON.parse(raw);
    if (parsed === null || parsed === undefined) return fallback;
    if (Array.isArray(fallback) && !Array.isArray(parsed)) return fallback;
    if (
      fallback !== null &&
      typeof fallback === 'object' &&
      !Array.isArray(fallback) &&
      (typeof parsed !== 'object' || Array.isArray(parsed))
    ) {
      return fallback;
    }
    return parsed as T;
  } catch {
    return fallback;
  }
}

export function safeNormalizeRecords<T extends Record<string, unknown>>(
  input: unknown,
  requiredStringKey?: string
): T[] {
  if (!Array.isArray(input)) return [];
  return input.filter((item): item is T => {
    if (!item || typeof item !== 'object' || Array.isArray(item)) return false;
    if (requiredStringKey) {
      const val = (item as Record<string, unknown>)[requiredStringKey];
      if (typeof val !== 'string' || !val.trim()) return false;
    }
    return true;
  });
}

export function sanitizeHydratedArrayWithFallbacks<T extends Record<string, unknown>>(
  input: unknown,
  normalizer: (raw: Record<string, unknown>) => T | null
): T[] {
  if (!Array.isArray(input)) return [];
  const out: T[] = [];
  for (const item of input) {
    if (!item || typeof item !== 'object' || Array.isArray(item)) continue;
    try {
      const normalized = normalizer(item as Record<string, unknown>);
      if (normalized) out.push(normalized);
    } catch {
      // Skip corrupted individual entry instead of crashing entire list
    }
  }
  return out;
}
