type CacheEntry<T> = {
  data: T;
  updatedAt: number;
};

const memoryCache = new Map<string, CacheEntry<unknown>>();
const listeners = new Map<string, Set<() => void>>();

export function getCachedData<T>(key: string): T | undefined {
  const entry = memoryCache.get(key);
  return entry ? (entry.data as T) : undefined;
}

export function setCachedData<T>(key: string, data: T): void {
  memoryCache.set(key, { data, updatedAt: Date.now() });
  const keyListeners = listeners.get(key);
  if (keyListeners) {
    keyListeners.forEach((fn) => fn());
  }
}

export function invalidateCache(prefix?: string): void {
  if (!prefix) {
    memoryCache.clear();
    listeners.forEach((set) => set.forEach((fn) => fn()));
    return;
  }
  for (const key of Array.from(memoryCache.keys())) {
    if (key.startsWith(prefix)) {
      memoryCache.delete(key);
      const set = listeners.get(key);
      if (set) set.forEach((fn) => fn());
    }
  }
}

export function subscribeCache(key: string, listener: () => void): () => void {
  let set = listeners.get(key);
  if (!set) {
    set = new Set();
    listeners.set(key, set);
  }
  set.add(listener);
  return () => {
    set?.delete(listener);
  };
}
