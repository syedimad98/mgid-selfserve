const CACHE_PREFIX = 'adbliss_mgid_stats_';
const DEFAULT_TTL_MS = 15 * 60 * 1000; // 15 minutes

interface CachedEntry<T> {
  timestamp: number;
  data: T;
}

export function getCachedStats<T>(key: string, ttlMs = DEFAULT_TTL_MS): T | null {
  try {
    const raw = localStorage.getItem(`${CACHE_PREFIX}${key}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CachedEntry<T>;
    if (!parsed || typeof parsed.timestamp !== 'number') return null;
    if (Date.now() - parsed.timestamp > ttlMs) {
      localStorage.removeItem(`${CACHE_PREFIX}${key}`);
      return null;
    }
    return parsed.data;
  } catch {
    return null;
  }
}

export function setCachedStats<T>(key: string, data: T): void {
  try {
    const entry: CachedEntry<T> = { timestamp: Date.now(), data };
    localStorage.setItem(`${CACHE_PREFIX}${key}`, JSON.stringify(entry));
  } catch {
    // Ignore storage quota errors
  }
}
