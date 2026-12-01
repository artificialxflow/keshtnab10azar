'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { ExternalLink, Save, Search } from 'lucide-react';
import { useSwrData } from '@/hooks/use-swr-data';
import { useApp } from '@/components/providers/AppProviders';
import { invalidateCache } from '@/lib/swr-cache';
import {
  formatNumberFa,
  formatToman,
  formatWeightKg,
  ORDER_CHANNEL_LABELS,
  ORDER_STATUS_LABELS,
  SHIPPING_METHOD_LABELS,
} from '@/lib/format';
import type { OrderDTO, OrderStatus } from '@/lib/types';

export default function AdminOrdersPage() {
  const { apiFetch, notify } = useApp();
  const { data, loading, revalidate } = useSwrData<{ orders: OrderDTO[] }>(
    'admin:orders',
    '/api/orders'
  );

  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | OrderStatus>('ALL');
  const [drafts, setDrafts] = useState<
    Record<string, { status: OrderStatus; carrierCode: string }>
  >({});
  const [savingId, setSavingId] = useState<string | null>(null);

  const orders = useMemo(() => {
    return (data?.orders || []).filter((o) => {
      if (statusFilter !== 'ALL' && o.status !== statusFilter) return false;
      if (query.trim()) {
        const q = query.trim().toLowerCase();
        return (
          o.trackingCode.toLowerCase().includes(q) ||
          o.customerName.toLowerCase().includes(q) ||
          o.customerPhone.includes(q)
        );
      }
      return true;
    });
  }, [data, query, statusFilter]);

  async function handleSaveOrder(order: OrderDTO) {
    const draft = drafts[order.id] || {
      status: order.status,
      carrierCode: order.carrierCode || '',
    };
    setSavingId(order.id);
    try {
      const res = await apiFetch('/api/orders', {
        method: 'PATCH',
        body: JSON.stringify({
          orderId: order.id,
          status: draft.status,
          carrierCode: draft.carrierCode || undefined,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        notify(json.error || 'خطا در ذخیره وضعیت سفارش', 'error');
        return;
      }
      notify(`وضعیت سفارش ${order.trackingCode} به «${ORDER_STATUS_LABELS[draft.status]}» تغییر یافت`);
      invalidateCache('admin:');
      await revalidate(true);
    } finally {
      setSavingId(null);
    }
  }

  if (loading && !data) {
    return <div className="py-12 text-sm text-[#57534E]">در حال بارگذاری سفارش‌ها...</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold text-[#D97706]">فروش آنلاین، باسلام و بنکداری</p>
          <h1 className="mt-1 text-2xl font-bold text-[#1C1917]">مدیریت سفارش‌ها و ارسال باربری</h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="pointer-events-none absolute start-3 top-2.5 h-4 w-4 text-[#57534E]" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="جستجو کد پیگیری یا نام مشتری..."
              className="rounded-lg border border-[#E7E5E4] bg-white py-2 pe-3 ps-9 text-xs text-[#1C1917] focus:border-[#14532D] focus:outline-none"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'ALL' | OrderStatus)}
            className="rounded-lg border border-[#E7E5E4] bg-white px-3 py-2 text-xs text-[#1C1917]"
          >
            <option value="ALL">همه وضعیت‌ها</option>
            {Object.entries(ORDER_STATUS_LABELS).map(([k, label]) => (
              <option key={k} value={k}>
                {label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="space-y-4">
        {orders.map((order) => {
          const draft = drafts[order.id] || {
            status: order.status,
            carrierCode: order.carrierCode || '',
          };
          const dirty =
            draft.status !== order.status || draft.carrierCode !== (order.carrierCode || '');

          return (
            <article
              key={order.id}
              className="rounded-xl border border-[#E7E5E4] bg-white p-5 sm:p-6"
            >
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#E7E5E4] pb-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#57534E]">
                    <span className="font-mono text-sm font-bold text-[#14532D]">
                      {order.trackingCode}
                    </span>
                    <span>·</span>
                    <span>{ORDER_CHANNEL_LABELS[order.channel]}</span>
                    <span>·</span>
                    <span className="tabular-nums">{formatWeightKg(order.totalWeightKg)}</span>
                  </div>
                  <p className="mt-1.5 text-base font-bold text-[#1C1917]">
                    {order.customerName}{' '}
                    <span className="text-xs font-normal text-[#57534E] tabular-nums">
                      ({order.customerPhone})
                    </span>
                  </p>
                  <p className="mt-1 text-xs text-[#57534E]">
                    {order.province}، {order.city} — {order.address} ·{' '}
                    {SHIPPING_METHOD_LABELS[order.shippingMethod]}
                  </p>
                </div>

                <div className="text-end">
                  <p className="text-xs text-[#57534E]">مبلغ کل سفارش</p>
                  <p className="mt-0.5 text-lg font-bold tabular-nums text-[#14532D]">
                    {formatToman(order.totalToman)}
                  </p>
                  <Link
                    href={`/track?code=${encodeURIComponent(order.trackingCode)}`}
                    className="mt-1 inline-flex items-center gap-1 text-xs text-[#57534E] hover:text-[#14532D]"
                  >
                    <span>نمای رهگیری مشتری</span>
                    <ExternalLink className="h-3 w-3" />
                  </Link>
                </div>
              </div>

              {/* Items + Status Controls */}
              <div className="mt-4 flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
                <ul className="space-y-1 text-xs text-[#1C1917]">
                  {order.items.map((item) => (
                    <li key={item.id} className="tabular-nums">
                      {item.productName} — کیسه {formatNumberFa(item.weightKg)} کیلویی ×{' '}
                      {formatNumberFa(item.quantity)} ({formatToman(item.lineTotal)})
                    </li>
                  ))}
                </ul>

                <div className="flex flex-wrap items-center gap-2">
                  <input
                    dir="ltr"
                    value={draft.carrierCode}
                    onChange={(e) =>
                      setDrafts((prev) => ({
                        ...prev,
                        [order.id]: { ...draft, carrierCode: e.target.value },
                      }))
                    }
                    placeholder="کد بارنامه / تیپاکس"
                    className="w-40 rounded-lg border border-[#E7E5E4] bg-[#FAFAF9] px-3 py-2 text-left font-mono text-xs text-[#1C1917]"
                  />
                  <select
                    value={draft.status}
                    onChange={(e) =>
                      setDrafts((prev) => ({
                        ...prev,
                        [order.id]: { ...draft, status: e.target.value as OrderStatus },
                      }))
                    }
                    className="rounded-lg border border-[#E7E5E4] bg-[#FAFAF9] px-3 py-2 text-xs font-medium text-[#1C1917]"
                  >
                    {Object.entries(ORDER_STATUS_LABELS).map(([k, label]) => (
                      <option key={k} value={k}>
                        {label}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    disabled={!dirty || savingId === order.id}
                    onClick={() => handleSaveOrder(order)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#14532D] px-4 py-2 text-xs font-bold text-white disabled:bg-stone-200 disabled:text-stone-500 cursor-pointer"
                  >
                    <Save className="h-3.5 w-3.5" />
                    <span>{savingId === order.id ? '...' : 'ثبت تغییرات'}</span>
                  </button>
                </div>
              </div>
            </article>
          );
        })}

        {orders.length === 0 && (
          <div className="rounded-xl border border-[#E7E5E4] bg-white p-10 text-center text-sm text-[#57534E]">
            سفارشی مطابق فیلتر جستجو یافت نشد.
          </div>
        )}
      </div>
    </div>
  );
}
