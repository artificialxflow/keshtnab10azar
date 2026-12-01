'use client';

import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import type { CartItem, SessionUser, UserRole } from '@/lib/types';
import { invalidateCache } from '@/lib/swr-cache';

interface ToastMessage {
  id: string;
  text: string;
  tone: 'success' | 'error' | 'info';
}

interface AppContextValue {
  // Cart state
  cart: CartItem[];
  cartOpen: boolean;
  setCartOpen: (open: boolean) => void;
  addToCart: (item: Omit<CartItem, 'quantity'>, quantity?: number) => void;
  updateCartQuantity: (variantId: string, quantity: number) => void;
  removeFromCart: (variantId: string) => void;
  clearCart: () => void;
  cartCount: number;
  cartSubtotal: number;
  cartWeightKg: number;
  // Auth & Instant Role Switch
  user: SessionUser | null;
  authLoading: boolean;
  setAuthSession: (user: SessionUser | null, token?: string | null) => void;
  switchRole: (role: UserRole, navigate?: boolean) => Promise<void>;
  logout: () => Promise<void>;
  apiFetch: (url: string, init?: RequestInit) => Promise<Response>;
  // Toast
  notify: (text: string, tone?: ToastMessage['tone']) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProviders({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [cart, setCart] = useState<CartItem[]>([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [user, setUser] = useState<SessionUser | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  // In-memory session token (never stored in localStorage)
  const tokenRef = useRef<string | null>(null);

  const notify = useCallback((text: string, tone: ToastMessage['tone'] = 'success') => {
    const id = `${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-2), { id, text, tone }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3400);
  }, []);

  const apiFetch = useCallback(async (url: string, init: RequestInit = {}) => {
    const headers = new Headers(init.headers);
    headers.set('X-Requested-With', 'XMLHttpRequest');
    if (tokenRef.current && !headers.has('Authorization')) {
      headers.set('Authorization', `Bearer ${tokenRef.current}`);
    }
    if (init.body && !headers.has('Content-Type')) {
      headers.set('Content-Type', 'application/json');
    }
    return fetch(url, {
      ...init,
      headers,
      credentials: 'include',
    });
  }, []);

  useEffect(() => {
    let active = true;
    fetch('/api/auth/session', { credentials: 'include' })
      .then((res) => (res.ok ? res.json() : { user: null }))
      .then((data) => {
        if (active) {
          setUser(data.user ?? null);
          setAuthLoading(false);
        }
      })
      .catch(() => {
        if (active) setAuthLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const setAuthSession = useCallback((nextUser: SessionUser | null, token?: string | null) => {
    setUser(nextUser);
    if (token !== undefined) {
      tokenRef.current = token;
    }
    invalidateCache();
  }, []);

  const switchRole = useCallback(
    async (role: UserRole, navigate = true) => {
      try {
        const res = await apiFetch('/api/auth/session', {
          method: 'POST',
          body: JSON.stringify({ role }),
        });
        const data = await res.json();
        if (!res.ok) {
          notify(data.error || 'خطا در جابه‌جایی نقش کاربری', 'error');
          return;
        }
        tokenRef.current = data.token || null;
        setUser(data.user);
        invalidateCache();
        if (role === 'ADMIN') {
          notify('نمای پنل مدیریت، شالیکوبی و حسابداری فعال شد', 'info');
          if (navigate) router.push('/admin');
        } else {
          notify('نمای ویترین فروشگاه (مشتری) فعال شد', 'info');
          if (navigate) router.push('/');
        }
      } catch {
        notify('اتصال به سرور برقرار نشد', 'error');
      }
    },
    [apiFetch, notify, router]
  );

  const logout = useCallback(async () => {
    await apiFetch('/api/auth/session', { method: 'DELETE' }).catch(() => {});
    tokenRef.current = null;
    setUser(null);
    invalidateCache();
    notify('از حساب کاربری خارج شدید', 'info');
    router.push('/');
  }, [apiFetch, notify, router]);

  const addToCart = useCallback(
    (item: Omit<CartItem, 'quantity'>, quantity = 1) => {
      setCart((prev) => {
        const existing = prev.find((i) => i.variantId === item.variantId);
        if (existing) {
          const nextQty = Math.min(item.maxStock, existing.quantity + quantity);
          return prev.map((i) =>
            i.variantId === item.variantId ? { ...i, quantity: nextQty } : i
          );
        }
        return [...prev, { ...item, quantity: Math.min(item.maxStock, quantity) }];
      });
      setCartOpen(true);
      notify(`${item.productName} (${item.weightKg} کیلویی) به سبد خرید اضافه شد`);
    },
    [notify]
  );

  const updateCartQuantity = useCallback((variantId: string, quantity: number) => {
    if (quantity <= 0) {
      setCart((prev) => prev.filter((i) => i.variantId !== variantId));
      return;
    }
    setCart((prev) =>
      prev.map((i) =>
        i.variantId === variantId
          ? { ...i, quantity: Math.min(i.maxStock, quantity) }
          : i
      )
    );
  }, []);

  const removeFromCart = useCallback((variantId: string) => {
    setCart((prev) => prev.filter((i) => i.variantId !== variantId));
  }, []);

  const clearCart = useCallback(() => {
    setCart([]);
  }, []);

  const cartCount = useMemo(() => cart.reduce((sum, i) => sum + i.quantity, 0), [cart]);
  const cartSubtotal = useMemo(
    () => cart.reduce((sum, i) => sum + i.unitPrice * i.quantity, 0),
    [cart]
  );
  const cartWeightKg = useMemo(
    () => cart.reduce((sum, i) => sum + i.weightKg * i.quantity, 0),
    [cart]
  );

  const value = useMemo<AppContextValue>(
    () => ({
      cart,
      cartOpen,
      setCartOpen,
      addToCart,
      updateCartQuantity,
      removeFromCart,
      clearCart,
      cartCount,
      cartSubtotal,
      cartWeightKg,
      user,
      authLoading,
      setAuthSession,
      switchRole,
      logout,
      apiFetch,
      notify,
    }),
    [
      cart,
      cartOpen,
      addToCart,
      updateCartQuantity,
      removeFromCart,
      clearCart,
      cartCount,
      cartSubtotal,
      cartWeightKg,
      user,
      authLoading,
      setAuthSession,
      switchRole,
      logout,
      apiFetch,
      notify,
    ]
  );

  return (
    <AppContext.Provider value={value}>
      {children}
      {/* Toast Notifications */}
      <div
        aria-live="polite"
        className="pointer-events-none fixed bottom-5 start-5 z-50 flex flex-col gap-2 max-w-sm"
      >
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className={`pointer-events-auto rounded-lg border px-4 py-3 text-sm font-medium shadow-md transition-all ${
              toast.tone === 'error'
                ? 'border-red-200 bg-red-50 text-red-900'
                : toast.tone === 'info'
                  ? 'border-[#D97706]/30 bg-white text-[#1C1917]'
                  : 'border-[#14532D]/25 bg-[#14532D] text-white'
            }`}
          >
            {toast.text}
          </div>
        ))}
      </div>
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error('useApp must be used inside AppProviders');
  }
  return ctx;
}
