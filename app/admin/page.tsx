'use client';

import React from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  ArrowUpLeft,
  Calculator,
  CalendarClock,
  ShoppingCart,
  Wheat,
} from 'lucide-react';
import { useSwrData } from '@/hooks/use-swr-data';
import {
  formatNumberFa,
  formatToman,
  formatWeightKg,
  ORDER_CHANNEL_LABELS,
  ORDER_STATUS_LABELS,
} from '@/lib/format';
import type { OrderDTO, WholesaleCheckDTO } from '@/lib/types';

interface OverviewResponse {
  kpis: {
    totalIncome: number;
    totalExpense: number;
    netProfit: number;
    paddyKg: number;
    whiteRiceKg: number;
    activeOrdersCount: number;
    totalOrdersCount: number;
    lowStockCount: number;
  };
  lowStockVariants: Array<{
    variantId: string;
    productName: string;
    sku: string;
    weightKg: number;
    stockBags: number;
    lowStockThreshold: number;
  }>;
  recentOrders: OrderDTO[];
  upcomingChecks: Array<WholesaleCheckDTO & { customerName: string }>;
}

export default function AdminOverviewPage() {
  const { data, loading, error } = useSwrData<OverviewResponse>(
    'admin:overview',
    '/api/admin/overview'
  );

  if (loading && !data) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="h-28 rounded-xl border border-[#E7E5E4] bg-white p-5 animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="rounded-xl border border-red-200 bg-red-50 p-6 text-sm text-red-800">
        {error || 'خطا در دریافت داده‌های پیشخوان.'}
      </div>
    );
  }

  const { kpis, lowStockVariants, recentOrders, upcomingChecks } = data;

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold text-[#D97706]">فصل زراعی برداشت ۱۴۰۵</p>
          <h1 className="mt-1 text-2xl font-bold text-[#1C1917]">
            خلاصه وضعیت شالیکوبی، انبار و فروش
          </h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            href="/admin/inventory"
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#14532D] px-4 py-2 text-xs font-bold text-white hover:bg-[#0F4223]"
          >
            <Wheat className="h-4 w-4" />
            <span>ثبت تبدیل شالیکوبی</span>
          </Link>
          <Link
            href="/admin/accounting"
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#E7E5E4] bg-white px-4 py-2 text-xs font-bold text-[#1C1917] hover:border-[#14532D]"
          >
            <Calculator className="h-4 w-4" />
            <span>ثبت سند مالی</span>
          </Link>
        </div>
      </div>

      {/* 4-Column Flat KPI Grid */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-[#E7E5E4] bg-white p-5">
          <p className="text-xs text-[#57534E]">سود خالص فصل (درآمد منهای هزینه)</p>
          <p className="mt-2 text-xl font-bold tabular-nums text-[#14532D]">
            {formatToman(kpis.netProfit)}
          </p>
          <p className="mt-2 text-xs text-[#57534E] tabular-nums">
            فروش: {formatToman(kpis.totalIncome)} · هزینه: {formatToman(kpis.totalExpense)}
          </p>
        </div>

        <div className="rounded-xl border border-[#E7E5E4] bg-white p-5">
          <p className="text-xs text-[#57534E]">موجودی انبار شلتوک (جو)</p>
          <p className="mt-2 text-xl font-bold tabular-nums text-[#1C1917]">
            {formatWeightKg(kpis.paddyKg)}
          </p>
          <p className="mt-2 text-xs text-[#57534E] tabular-nums">
            برنج سفید سورت‌شده: {formatWeightKg(kpis.whiteRiceKg)}
          </p>
        </div>

        <div className="rounded-xl border border-[#E7E5E4] bg-white p-5">
          <p className="text-xs text-[#57534E]">سفارش‌های فعال در جریان</p>
          <p className="mt-2 text-xl font-bold tabular-nums text-[#1C1917]">
            {formatNumberFa(kpis.activeOrdersCount)} سفارش
          </p>
          <p className="mt-2 text-xs text-[#57534E] tabular-nums">
            کل سفارش‌های ثبت‌شده: {formatNumberFa(kpis.totalOrdersCount)}
          </p>
        </div>

        <div className="rounded-xl border border-[#E7E5E4] bg-white p-5">
          <p className="text-xs text-[#57534E]">هشدار اتمام کیسه آماده فروش</p>
          <p
            className={`mt-2 text-xl font-bold tabular-nums ${
              kpis.lowStockCount > 0 ? 'text-[#D97706]' : 'text-[#14532D]'
            }`}
          >
            {formatNumberFa(kpis.lowStockCount)} قلم بحرانی
          </p>
          <Link
            href="/admin/inventory"
            className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-[#14532D] hover:underline"
          >
            <span>مدیریت انبار کیسه‌ها</span>
            <ArrowUpLeft className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Recent Orders Table */}
        <section className="rounded-xl border border-[#E7E5E4] bg-white p-6 lg:col-span-7">
          <div className="flex items-center justify-between border-b border-[#E7E5E4] pb-4">
            <h2 className="flex items-center gap-2 text-base font-bold text-[#1C1917]">
              <ShoppingCart className="h-4 w-4 text-[#14532D]" />
              <span>سفارش‌های اخیر (سایت، باسلام و بنکداری)</span>
            </h2>
            <Link href="/admin/orders" className="text-xs font-medium text-[#14532D] hover:underline">
              مشاهده همه
            </Link>
          </div>

          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-right text-sm">
              <thead>
                <tr className="border-b border-[#E7E5E4] text-xs text-[#57534E]">
                  <th className="pb-2.5 font-medium">کد پیگیری</th>
                  <th className="pb-2.5 font-medium">مشتری / کانال</th>
                  <th className="pb-2.5 font-medium">وزن</th>
                  <th className="pb-2.5 font-medium">مبلغ</th>
                  <th className="pb-2.5 font-medium">وضعیت</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E7E5E4]/70">
                {recentOrders.map((o) => (
                  <tr key={o.id} className="hover:bg-[#FAFAF9]">
                    <td className="py-3 font-mono text-xs font-bold text-[#14532D]">
                      {o.trackingCode}
                    </td>
                    <td className="py-3">
                      <p className="font-medium text-[#1C1917]">{o.customerName}</p>
                      <p className="text-xs text-[#57534E]">{ORDER_CHANNEL_LABELS[o.channel]}</p>
                    </td>
                    <td className="py-3 text-xs tabular-nums text-[#57534E]">
                      {formatNumberFa(o.totalWeightKg)} کیلو
                    </td>
                    <td className="py-3 text-xs font-bold tabular-nums text-[#1C1917]">
                      {formatToman(o.totalToman)}
                    </td>
                    <td className="py-3 text-xs font-medium text-[#14532D]">
                      {ORDER_STATUS_LABELS[o.status]}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Alerts & Checks */}
        <div className="space-y-6 lg:col-span-5">
          {/* Low Stock Alerts */}
          <section className="rounded-xl border border-[#E7E5E4] bg-white p-6">
            <div className="flex items-center justify-between border-b border-[#E7E5E4] pb-3">
              <h2 className="flex items-center gap-2 text-sm font-bold text-[#1C1917]">
                <AlertTriangle className="h-4 w-4 text-[#D97706]" />
                <span>هشدار اتمام کیسه‌های آماده فروش</span>
              </h2>
              <Link href="/admin/inventory" className="text-xs text-[#14532D] hover:underline">
                تکمیل موجودی
              </Link>
            </div>
            {lowStockVariants.length === 0 ? (
              <p className="mt-4 text-xs text-[#57534E]">تمامی کیسه‌ها بالای آستانه هشدار هستند.</p>
            ) : (
              <ul className="mt-3 divide-y divide-[#E7E5E4]/70 text-xs">
                {lowStockVariants.map((v) => (
                  <li key={v.variantId} className="flex items-center justify-between py-2.5">
                    <div>
                      <p className="font-medium text-[#1C1917]">{v.productName}</p>
                      <p className="text-[#57534E] tabular-nums">
                        کیسه {formatNumberFa(v.weightKg)} کیلویی · کد {v.sku}
                      </p>
                    </div>
                    <span className="font-bold tabular-nums text-[#D97706]">
                      موجودی: {formatNumberFa(v.stockBags)} کیسه
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {/* Upcoming Wholesale Checks */}
          <section className="rounded-xl border border-[#E7E5E4] bg-white p-6">
            <div className="flex items-center justify-between border-b border-[#E7E5E4] pb-3">
              <h2 className="flex items-center gap-2 text-sm font-bold text-[#1C1917]">
                <CalendarClock className="h-4 w-4 text-[#14532D]" />
                <span>چک‌های دریافتی در شرف سررسید</span>
              </h2>
              <Link href="/admin/accounting" className="text-xs text-[#14532D] hover:underline">
                دفتر بنکداران
              </Link>
            </div>
            {upcomingChecks.length === 0 ? (
              <p className="mt-4 text-xs text-[#57534E]">چک در انتظاری ثبت نشده است.</p>
            ) : (
              <ul className="mt-3 divide-y divide-[#E7E5E4]/70 text-xs">
                {upcomingChecks.map((chk) => (
                  <li key={chk.id} className="flex items-center justify-between py-2.5">
                    <div>
                      <p className="font-medium text-[#1C1917]">{chk.customerName}</p>
                      <p className="text-[#57534E]">
                        {chk.bankName} · سررسید {chk.dueDate}
                      </p>
                    </div>
                    <span className="font-bold tabular-nums text-[#14532D]">
                      {formatToman(chk.amountToman)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
