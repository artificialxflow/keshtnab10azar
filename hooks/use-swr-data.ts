'use client';

import { useCallback, useEffect, useState } from 'react';
import { getCachedData, setCachedData, subscribeCache } from '@/lib/swr-cache';
import { useApp } from '@/components/providers/AppProviders';

export function useSwrData<T>(cacheKey: string, url: string, enabled = true) {
  const { apiFetch } = useApp();
  const [data, setData] = useState<T | undefined>(() => getCachedData<T>(cacheKey));
  const [loading, setLoading] = useState<boolean>(() => enabled && !getCachedData<T>(cacheKey));
  const [error, setError] = useState<string>('');

  const revalidate = useCallback(
    async (silent = false) => {
      if (!enabled) return;
      if (!silent && !getCachedData<T>(cacheKey)) {
        setLoading(true);
      }
      try {
        const res = await apiFetch(url);
        const json = await res.json();
        if (!res.ok) {
          setError(json.error || 'خطا در دریافت اطلاعات.');
          return;
        }
        setError('');
        setCachedData(cacheKey, json);
        setData(json as T);
      } catch {
        setError('خطا در برقراری ارتباط با سرور.');
      } finally {
        setLoading(false);
      }
    },
    [apiFetch, cacheKey, enabled, url]
  );

  useEffect(() => {
    if (!enabled) return;
    let cancelled = false;
    apiFetch(url)
      .then((res) => res.json().then((json) => ({ ok: res.ok, json })))
      .then(({ ok, json }) => {
        if (cancelled) return;
        if (!ok) {
          setError(json.error || 'خطا در دریافت اطلاعات.');
        } else {
          setError('');
          setCachedData(cacheKey, json);
          setData(json as T);
        }
      })
      .catch(() => {
        if (!cancelled) setError('خطا در برقراری ارتباط با سرور.');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [apiFetch, cacheKey, enabled, url]);

  useEffect(() => {
    return subscribeCache(cacheKey, () => {
      const next = getCachedData<T>(cacheKey);
      if (next !== undefined) {
        setData(next);
      } else if (enabled) {
        void revalidate(true);
      }
    });
  }, [cacheKey, enabled, revalidate]);

  return { data, loading, error, revalidate };
}
