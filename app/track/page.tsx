'use client';

import React, { Suspense, useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { CheckCircle2, Clock, Package, Search, Truck } from 'lucide-react';
import { StoreHeader } from '@/components/store/StoreHeader';
import { StoreFooter } from '@/components/store/StoreFooter';
import {
  formatNumberFa,
  formatToman,
  formatWeightKg,
  ORDER_STATUS_LABELS,
  SHIPPING_METHOD_LABELS,
} from '@/lib/format';
import type { OrderDTO, OrderStatus } from '@/lib/types';

const STAGES: Array<{ key: OrderStatus; label: string; desc: string }> = [
  { key: 'CONFIRMED', label: 'ثبت و تایید سفارش', desc: 'دریافت سفارش و رزرو موجودی در شالیکوبی' },
  { key: 'SORTING', label: 'سورتینگ و کیسه‌گیری', desc: 'کنترل کیفیت، توزین دقیق و پلمپ کیسه' },
  { key: 'SHIPPED', label: 'تحویل به باربری / ارسال', desc: 'صدور بارنامه و حرکت مرسوله از فریدونکنار' },
  { key: 'DELIVERED', label: 'تحویل به مشتری', desc: 'تحویل کامل سفارش در نشانی مقصد' },
];

function stageIndex(status: OrderStatus): number {
  if (status === 'PENDING') return 0;
  if (status === 'CONFIRMED') return 0;
  if (status === 'SORTING') return 1;
  if (status === 'SHIPPED') return 2;
  if (status === 'DELIVERED') return 3;
  return -1;
}

function TrackOrderContent() {
  const searchParams = useSearchParams();
  const initialCode = searchParams.get('code') || '';
  const [code, setCode] = useState(initialCode);
  const [order, setOrder] = useState<OrderDTO | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const lookupOrder = useCallback(async (targetCode: string) => {
    const trimmed = targetCode.trim();
    if (!trimmed) return;
    setLoading(true);
    setError('');
    try {
      const res = await fetch(`/api/orders/track?code=${encodeURIComponent(trimmed)}`);
      const data = await res.json();
      if (!res.ok) {
        setOrder(null);
        setError(data.error || 'سفارش یافت نشد.');
      } else {
        setOrder(data.order);
      }
    } catch {
      setError('خطا در استعلام سفارش.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!initialCode) return;
    let cancelled = false;
    fetch(`/api/orders/track?code=${encodeURIComponent(initialCode.trim())}`)
      .then((res) => res.json().then((data) => ({ ok: res.ok, data })))
      .then(({ ok, data }) => {
        if (cancelled) return;
        if (!ok) {
          setOrder(null);
          setError(data.error || 'سفارش یافت نشد.');
        } else {
          setError('');
          setOrder(data.order);
        }
      })
      .catch(() => {
        if (!cancelled) setError('خطا در استعلام سفارش.');
      });
    return () => {
      cancelled = true;
    };
  }, [initialCode]);

  const currentIdx = order ? stageIndex(order.status) : -1;

  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="rounded-xl border border-[#E7E5E4] bg-white p-6 sm:p-8">
        <p className="text-xs font-bold text-[#D97706]">رهگیری لحظه‌ای مرسولات کشت‌ناب</p>
        <h1 className="mt-1.5 text-2xl font-bold text-[#1C1917]">پیگیری وضعیت سفارش برنج</h1>
        <p className="mt-2 text-sm text-[#57534E]">
          کد پیگیری پیامک‌شده (مانند <span className="font-mono font-bold text-[#1C1917]">KN-1405-4821</span>) را وارد کنید تا مرحله دقیق آماده‌سازی و ارسال مرسوله نمایش داده شود.
        </p>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            lookupOrder(code);
          }}
          className="mt-6 flex flex-col gap-3 sm:flex-row"
        >
          <input
            dir="ltr"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder="KN-1405-4821"
            className="flex-1 rounded-lg border border-[#E7E5E4] bg-[#FAFAF9] px-4 py-3 text-left font-mono text-sm text-[#1C1917] focus:border-[#14532D] focus:bg-white focus:outline-none"
          />
          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#14532D] px-6 py-3 text-sm font-bold text-white hover:bg-[#0F4223] disabled:opacity-60 cursor-pointer whitespace-nowrap"
          >
            <Search className="h-4 w-4" />
            <span>{loading ? 'در حال جستجو...' : 'استعلام وضعیت'}</span>
          </button>
        </form>

        {/* Quick demo tracking buttons */}
        <div className="mt-4 flex flex-wrap items-center gap-2 text-xs text-[#57534E]">
          <span>کدهای نمونه جهت تست سریع:</span>
          {['KN-1405-4821', 'KN-1405-4835', 'KN-1405-4840'].map((sample) => (
            <button
              key={sample}
              type="button"
              onClick={() => {
                setCode(sample);
                lookupOrder(sample);
              }}
              className="rounded border border-[#E7E5E4] bg-[#FAFAF9] px-2.5 py-1 font-mono text-[#1C1917] hover:border-[#14532D] hover:text-[#14532D] cursor-pointer"
            >
              {sample}
            </button>
          ))}
        </div>

        {error && (
          <div className="mt-6 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
            {error}
          </div>
        )}
      </div>

      {order && (
        <div className="mt-8 rounded-xl border border-[#E7E5E4] bg-white p-6 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E7E5E4] pb-5">
            <div>
              <p className="text-xs text-[#57534E]">کد پیگیری سفارش</p>
              <p className="mt-1 font-mono text-xl font-bold text-[#14532D]">{order.trackingCode}</p>
            </div>
            <div className="text-end">
              <p className="text-xs text-[#57534E]">وضعیت فعلی</p>
              <p className="mt-1 text-base font-bold text-[#D97706]">
                {ORDER_STATUS_LABELS[order.status]}
              </p>
            </div>
          </div>

          {/* 4-Stage Progress Timeline */}
          <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-4">
            {STAGES.map((stage, idx) => {
              const reached = currentIdx >= idx;
              const isCurrent = currentIdx === idx;
              return (
                <div
                  key={stage.key}
                  className={`rounded-lg border p-4 ${
                    isCurrent
                      ? 'border-[#14532D] bg-[#14532D]/[0.05]'
                      : reached
                        ? 'border-[#14532D]/30 bg-white'
                        : 'border-[#E7E5E4] bg-[#FAFAF9] opacity-70'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    {reached ? (
                      <CheckCircle2 className="h-4 w-4 text-[#14532D]" />
                    ) : (
                      <Clock className="h-4 w-4 text-[#57534E]" />
                    )}
                    <span className="text-xs font-bold text-[#1C1917]">{stage.label}</span>
                  </div>
                  <p className="mt-2 text-xs leading-5 text-[#57534E]">{stage.desc}</p>
                </div>
              );
            })}
          </div>

          {/* Logistics & Items */}
          <div className="mt-8 grid grid-cols-1 gap-6 border-t border-[#E7E5E4] pt-6 md:grid-cols-2">
            <div className="space-y-2 text-sm">
              <h2 className="flex items-center gap-2 font-bold text-[#1C1917]">
                <Truck className="h-4 w-4 text-[#14532D]" />
                <span>اطلاعات ارسال و تحویل</span>
              </h2>
              <p className="text-[#57534E]">
                تحویل‌گیرنده: <span className="font-medium text-[#1C1917]">{order.customerName}</span>
              </p>
              <p className="text-[#57534E]">
                مقصد: <span className="font-medium text-[#1C1917]">{order.province}، {order.city}</span>
              </p>
              <p className="text-[#57534E]">
                روش ارسال:{' '}
                <span className="font-medium text-[#1C1917]">
                  {SHIPPING_METHOD_LABELS[order.shippingMethod]}
                </span>
              </p>
              {order.carrierCode && (
                <p className="text-[#57534E]">
                  کد بارنامه / مرسوله:{' '}
                  <span className="font-mono font-bold text-[#14532D]">{order.carrierCode}</span>
                </p>
              )}
            </div>

            <div>
              <h2 className="flex items-center gap-2 text-sm font-bold text-[#1C1917]">
                <Package className="h-4 w-4 text-[#14532D]" />
                <span>اقلام سفارش ({formatWeightKg(order.totalWeightKg)})</span>
              </h2>
              <ul className="mt-2 divide-y divide-[#E7E5E4] text-sm">
                {order.items.map((item) => (
                  <li key={item.id} className="flex justify-between py-2">
                    <span className="text-[#1C1917]">
                      {item.productName} ({formatNumberFa(item.weightKg)} کیلو ×{' '}
                      {formatNumberFa(item.quantity)})
                    </span>
                    <span className="font-bold tabular-nums text-[#14532D]">
                      {formatToman(item.lineTotal)}
                    </span>
                  </li>
                ))}
              </ul>
              <div className="mt-2 flex justify-between border-t border-[#E7E5E4] pt-2 text-sm font-bold text-[#1C1917]">
                <span>مبلغ کل با ارسال</span>
                <span className="tabular-nums">{formatToman(order.totalToman)}</span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function TrackOrderPage() {
  return (
    <div className="flex min-h-screen flex-col bg-[#FAFAF9]">
      <StoreHeader />
      <main className="flex-1">
        <Suspense fallback={<div className="mx-auto max-w-4xl px-4 py-12 text-sm text-[#57534E]">در حال آماده‌سازی...</div>}>
          <TrackOrderContent />
        </Suspense>
      </main>
      <StoreFooter />
    </div>
  );
}
