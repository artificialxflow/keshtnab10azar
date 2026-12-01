'use client';

import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Plus,
  Trash2,
  TrendingDown,
  TrendingUp,
  Users,
  FileSpreadsheet,
} from 'lucide-react';
import { useSwrData } from '@/hooks/use-swr-data';
import { useApp } from '@/components/providers/AppProviders';
import { invalidateCache } from '@/lib/swr-cache';
import {
  ACCOUNTING_CATEGORY_LABELS,
  CHECK_STATUS_LABELS,
  formatNumberFa,
  formatToman,
} from '@/lib/format';
import type {
  AccountingCategory,
  AccountingEntryDTO,
  AccountingType,
  CheckStatus,
  WholesaleCustomerDTO,
} from '@/lib/types';

interface AccountingResponse {
  entries: AccountingEntryDTO[];
  wholesaleCustomers: WholesaleCustomerDTO[];
  summary: {
    totalIncome: number;
    totalExpense: number;
    netProfit: number;
    profitMarginPct: number;
    totalReceivables: number;
    pendingChecksTotal: number;
    categoryBreakdown: Record<string, number>;
  };
}

const EXPENSE_CATEGORIES: AccountingCategory[] = [
  'SEED_TRANSPLANT',
  'FERTILIZER_PESTICIDE',
  'LABOR',
  'MILLING_FEE',
  'PACKAGING_SACKS',
  'SHIPPING_LOGISTICS',
  'OTHER',
];

const INCOME_CATEGORIES: AccountingCategory[] = [
  'WHOLESALE_SALE',
  'ONLINE_SALE',
  'BASALAM_SALE',
  'OTHER',
];

export default function AdminAccountingPage() {
  const { apiFetch, notify } = useApp();
  const { data, loading, revalidate } = useSwrData<AccountingResponse>(
    'admin:accounting',
    '/api/accounting'
  );

  const [tab, setTab] = useState<'ledger' | 'wholesale'>('ledger');
  const [typeFilter, setTypeFilter] = useState<'ALL' | AccountingType>('ALL');

  // New accounting entry form
  const [entryType, setEntryType] = useState<AccountingType>('EXPENSE');
  const [entryCategory, setEntryCategory] = useState<AccountingCategory>('LABOR');
  const [entryAmount, setEntryAmount] = useState(2_500_000);
  const [entryDate, setEntryDate] = useState('1405/09/10');
  const [entryDesc, setEntryDesc] = useState('');
  const [submittingEntry, setSubmittingEntry] = useState(false);

  // New wholesale check form
  const [checkCustomerId, setCheckCustomerId] = useState('');
  const [checkNumber, setCheckNumber] = useState('');
  const [bankName, setBankName] = useState('بانک کشاورزی');
  const [checkAmount, setCheckAmount] = useState(15_000_000);
  const [checkDueDate, setCheckDueDate] = useState('1405/10/20');
  const [submittingCheck, setSubmittingCheck] = useState(false);

  // New wholesale customer form
  const [custName, setCustName] = useState('');
  const [custBusiness, setCustBusiness] = useState('');
  const [custPhone, setCustPhone] = useState('');
  const [custCity, setCustCity] = useState('تهران');
  const [custBalance, setCustBalance] = useState(0);
  const [submittingCust, setSubmittingCust] = useState(false);

  const filteredEntries = useMemo(() => {
    return (data?.entries || []).filter((e) => {
      if (typeFilter !== 'ALL' && e.type !== typeFilter) return false;
      return true;
    });
  }, [data, typeFilter]);

  const effectiveCheckCustId = checkCustomerId || data?.wholesaleCustomers[0]?.id || '';

  async function handleAddEntry(e: React.FormEvent) {
    e.preventDefault();
    setSubmittingEntry(true);
    try {
      const res = await apiFetch('/api/accounting', {
        method: 'POST',
        body: JSON.stringify({
          type: entryType,
          category: entryCategory,
          amountToman: Number(entryAmount),
          seasonLabel: 'برداشت ۱۴۰۵',
          entryDate,
          description: entryDesc,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        notify(json.error || 'خطا در ثبت سند مالی', 'error');
        return;
      }
      setEntryDesc('');
      notify('سند حسابداری در دفتر فصل ۱۴۰۵ ثبت شد');
      invalidateCache('admin:');
      await revalidate(true);
    } finally {
      setSubmittingEntry(false);
    }
  }

  async function handleDeleteEntry(id: string) {
    const res = await apiFetch(`/api/accounting?id=${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
    if (res.ok) {
      notify('سند حذف شد', 'info');
      invalidateCache('admin:');
      await revalidate(true);
    }
  }

  async function handleAddCheck(e: React.FormEvent) {
    e.preventDefault();
    if (!effectiveCheckCustId) return;
    setSubmittingCheck(true);
    try {
      const res = await apiFetch('/api/accounting/wholesale', {
        method: 'POST',
        body: JSON.stringify({
          mode: 'check',
          customerId: effectiveCheckCustId,
          checkNumber,
          bankName,
          amountToman: Number(checkAmount),
          dueDate: checkDueDate,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        notify(json.error || 'خطا در ثبت چک', 'error');
        return;
      }
      setCheckNumber('');
      notify('چک صیادی جدید در حساب بنکدار ثبت شد');
      invalidateCache('admin:');
      await revalidate(true);
    } finally {
      setSubmittingCheck(false);
    }
  }

  async function handleAddCustomer(e: React.FormEvent) {
    e.preventDefault();
    setSubmittingCust(true);
    try {
      const res = await apiFetch('/api/accounting/wholesale', {
        method: 'POST',
        body: JSON.stringify({
          mode: 'customer',
          name: custName,
          businessName: custBusiness,
          phone: custPhone,
          city: custCity,
          creditLimitToman: 80_000_000,
          balanceToman: Number(custBalance),
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        notify(json.error || 'خطا در ثبت بنکدار جدید', 'error');
        return;
      }
      setCustName('');
      setCustBusiness('');
      setCustPhone('');
      setCustBalance(0);
      notify('حساب مشتری عمده جدید ایجاد شد');
      invalidateCache('admin:');
      await revalidate(true);
    } finally {
      setSubmittingCust(false);
    }
  }

  async function handleCheckStatus(checkId: string, status: CheckStatus) {
    const res = await apiFetch('/api/accounting/wholesale', {
      method: 'PATCH',
      body: JSON.stringify({ checkId, status }),
    });
    if (res.ok) {
      notify(`وضعیت چک به «${CHECK_STATUS_LABELS[status]}» تغییر یافت`);
      invalidateCache('admin:');
      await revalidate(true);
    }
  }

  if (loading && !data) {
    return <div className="py-12 text-sm text-[#57534E]">در حال بارگذاری دفتر حسابداری...</div>;
  }

  const summary = data?.summary;

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold text-[#D97706]">حسابداری اختصاصی شالیزار و برنج‌فروشی</p>
          <h1 className="mt-1 text-2xl font-bold text-[#1C1917]">
            سود و زیان فصل ۱۴۰۵، هزینه‌های زراعی و دفتر بنکداران
          </h1>
        </div>

        {/* Section Switch Tabs */}
        <div className="inline-flex rounded-lg border border-[#E7E5E4] bg-white p-1">
          <button
            type="button"
            onClick={() => setTab('ledger')}
            className={`inline-flex items-center gap-1.5 rounded-md px-4 py-2 text-xs font-bold cursor-pointer ${
              tab === 'ledger' ? 'bg-[#14532D] text-white' : 'text-[#57534E]'
            }`}
          >
            <FileSpreadsheet className="h-4 w-4" />
            <span>دفتر درآمد و هزینه فصل</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('wholesale')}
            className={`inline-flex items-center gap-1.5 rounded-md px-4 py-2 text-xs font-bold cursor-pointer ${
              tab === 'wholesale' ? 'bg-[#14532D] text-white' : 'text-[#57534E]'
            }`}
          >
            <Users className="h-4 w-4" />
            <span>دفتر بنکداران و سررسید چک‌ها</span>
          </button>
        </div>
      </div>

      {/* Seasonal P&L Strip */}
      {summary && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-xl border border-[#E7E5E4] bg-white p-5">
            <div className="flex items-center justify-between text-xs text-[#57534E]">
              <span>کل درآمد فروش فصل</span>
              <TrendingUp className="h-4 w-4 text-[#14532D]" />
            </div>
            <p className="mt-2 text-xl font-bold tabular-nums text-[#14532D]">
              {formatToman(summary.totalIncome)}
            </p>
          </div>
          <div className="rounded-xl border border-[#E7E5E4] bg-white p-5">
            <div className="flex items-center justify-between text-xs text-[#57534E]">
              <span>کل هزینه‌های کشاورزی و شالیکوبی</span>
              <TrendingDown className="h-4 w-4 text-red-600" />
            </div>
            <p className="mt-2 text-xl font-bold tabular-nums text-[#1C1917]">
              {formatToman(summary.totalExpense)}
            </p>
          </div>
          <div className="rounded-xl border border-[#E7E5E4] bg-white p-5">
            <p className="text-xs text-[#57534E]">سود خالص فصل (حاشیه سود)</p>
            <p className="mt-2 text-xl font-bold tabular-nums text-[#14532D]">
              {formatToman(summary.netProfit)}
            </p>
            <p className="mt-1 text-xs font-medium text-[#D97706] tabular-nums">
              حاشیه سود خالص: {formatNumberFa(summary.profitMarginPct)}٪
            </p>
          </div>
          <div className="rounded-xl border border-[#E7E5E4] bg-white p-5">
            <p className="text-xs text-[#57534E]">مطالبات بنکداران / چک‌های در جریان</p>
            <p className="mt-2 text-xl font-bold tabular-nums text-[#D97706]">
              {formatToman(summary.totalReceivables)}
            </p>
            <p className="mt-1 text-xs text-[#57534E] tabular-nums">
              چک در انتظار وصول: {formatToman(summary.pendingChecksTotal)}
            </p>
          </div>
        </div>
      )}

      {tab === 'ledger' ? (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Manual Entry Form + Farming Cost Breakdown */}
          <div className="space-y-6 lg:col-span-4">
            <form
              onSubmit={handleAddEntry}
              className="rounded-xl border border-[#E7E5E4] bg-white p-6 space-y-4"
            >
              <h2 className="flex items-center gap-2 border-b border-[#E7E5E4] pb-3 text-sm font-bold text-[#1C1917]">
                <Plus className="h-4 w-4 text-[#14532D]" />
                <span>ثبت سند درآمد یا هزینه جدید</span>
              </h2>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setEntryType('EXPENSE');
                    setEntryCategory('LABOR');
                  }}
                  className={`rounded-lg border py-2 text-xs font-bold cursor-pointer ${
                    entryType === 'EXPENSE'
                      ? 'border-red-700 bg-red-700 text-white'
                      : 'border-[#E7E5E4] bg-[#FAFAF9] text-[#57534E]'
                  }`}
                >
                  هزینه فصل کشاورزی
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setEntryType('INCOME');
                    setEntryCategory('WHOLESALE_SALE');
                  }}
                  className={`rounded-lg border py-2 text-xs font-bold cursor-pointer ${
                    entryType === 'INCOME'
                      ? 'border-[#14532D] bg-[#14532D] text-white'
                      : 'border-[#E7E5E4] bg-[#FAFAF9] text-[#57534E]'
                  }`}
                >
                  فروش حضوری / بنکداری
                </button>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-[#1C1917]">سرفصل حساب</label>
                <select
                  value={entryCategory}
                  onChange={(e) => setEntryCategory(e.target.value as AccountingCategory)}
                  className="w-full rounded-lg border border-[#E7E5E4] bg-[#FAFAF9] px-3 py-2 text-xs"
                >
                  {(entryType === 'EXPENSE' ? EXPENSE_CATEGORIES : INCOME_CATEGORIES).map((cat) => (
                    <option key={cat} value={cat}>
                      {ACCOUNTING_CATEGORY_LABELS[cat]}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-[#1C1917]">مبلغ (تومان)</label>
                  <input
                    required
                    type="number"
                    min={1000}
                    step={50000}
                    value={entryAmount}
                    onChange={(e) => setEntryAmount(Number(e.target.value))}
                    className="w-full rounded-lg border border-[#E7E5E4] bg-[#FAFAF9] px-3 py-2 text-xs tabular-nums"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-[#1C1917]">تاریخ سند</label>
                  <input
                    required
                    value={entryDate}
                    onChange={(e) => setEntryDate(e.target.value)}
                    className="w-full rounded-lg border border-[#E7E5E4] bg-[#FAFAF9] px-3 py-2 text-xs tabular-nums"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-[#1C1917]">شرح سند *</label>
                <input
                  required
                  value={entryDesc}
                  onChange={(e) => setEntryDesc(e.target.value)}
                  placeholder="مثلاً: دستمزد نشاءکاری، خرید کیسه کنفی یا فروش نقدی..."
                  className="w-full rounded-lg border border-[#E7E5E4] bg-[#FAFAF9] px-3 py-2 text-xs"
                />
              </div>

              <button
                type="submit"
                disabled={submittingEntry}
                className="w-full rounded-lg bg-[#14532D] py-2.5 text-xs font-bold text-white hover:bg-[#0F4223] cursor-pointer"
              >
                {submittingEntry ? 'در حال ثبت...' : 'ثبت در دفتر حسابداری'}
              </button>
            </form>

            {/* Expense Category Breakdown */}
            {summary && (
              <div className="rounded-xl border border-[#E7E5E4] bg-white p-6">
                <h2 className="border-b border-[#E7E5E4] pb-3 text-sm font-bold text-[#1C1917]">
                  تفکیک هزینه‌های فصل کشاورزی
                </h2>
                <div className="mt-4 space-y-3">
                  {EXPENSE_CATEGORIES.map((cat) => {
                    const amount = summary.categoryBreakdown[cat] || 0;
                    if (amount <= 0) return null;
                    const pct =
                      summary.totalExpense > 0
                        ? Math.round((amount / summary.totalExpense) * 100)
                        : 0;
                    return (
                      <div key={cat}>
                        <div className="flex justify-between text-xs">
                          <span className="text-[#1C1917]">{ACCOUNTING_CATEGORY_LABELS[cat]}</span>
                          <span className="font-bold tabular-nums text-[#57534E]">
                            {formatToman(amount)} ({formatNumberFa(pct)}٪)
                          </span>
                        </div>
                        <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-[#F5F4F0]">
                          <div
                            className="h-full bg-[#D97706]"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Accounting Ledger Table */}
          <section className="rounded-xl border border-[#E7E5E4] bg-white p-6 lg:col-span-8">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E7E5E4] pb-4">
              <h2 className="text-base font-bold text-[#1C1917]">
                دفتر روزنامه درآمدها و هزینه‌ها
              </h2>
              <div className="inline-flex rounded-lg border border-[#E7E5E4] bg-[#FAFAF9] p-0.5 text-xs">
                {(['ALL', 'INCOME', 'EXPENSE'] as const).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setTypeFilter(t)}
                    className={`rounded px-3 py-1 font-medium cursor-pointer ${
                      typeFilter === t ? 'bg-white text-[#14532D] font-bold shadow-xs' : 'text-[#57534E]'
                    }`}
                  >
                    {t === 'ALL' ? 'همه اسناد' : t === 'INCOME' ? 'درآمدها' : 'هزینه‌ها'}
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-right text-sm">
                <thead>
                  <tr className="border-b border-[#E7E5E4] text-xs text-[#57534E]">
                    <th className="pb-2.5 font-medium">تاریخ</th>
                    <th className="pb-2.5 font-medium">سرفصل</th>
                    <th className="pb-2.5 font-medium">شرح سند</th>
                    <th className="pb-2.5 font-medium">مبلغ (تومان)</th>
                    <th className="pb-2.5 font-medium">حذف</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E7E5E4]/70">
                  {filteredEntries.map((entry) => (
                    <tr key={entry.id} className="hover:bg-[#FAFAF9]">
                      <td className="py-3 text-xs tabular-nums text-[#57534E] whitespace-nowrap">
                        {entry.entryDate}
                      </td>
                      <td className="py-3 text-xs font-medium text-[#1C1917] whitespace-nowrap">
                        {ACCOUNTING_CATEGORY_LABELS[entry.category]}
                      </td>
                      <td className="py-3 text-xs text-[#57534E]">{entry.description}</td>
                      <td
                        className={`py-3 text-xs font-bold tabular-nums whitespace-nowrap ${
                          entry.type === 'INCOME' ? 'text-[#14532D]' : 'text-red-700'
                        }`}
                      >
                        {entry.type === 'INCOME' ? '+' : '-'} {formatToman(entry.amountToman)}
                      </td>
                      <td className="py-3">
                        <button
                          type="button"
                          onClick={() => handleDeleteEntry(entry.id)}
                          className="p-1 text-[#57534E] hover:text-red-700 cursor-pointer"
                          aria-label="حذف سند"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      ) : (
        /* Wholesale Customers & Checks Tab */
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-8">
            {(data?.wholesaleCustomers || []).map((customer) => (
              <article
                key={customer.id}
                className="rounded-xl border border-[#E7E5E4] bg-white p-6"
              >
                <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#E7E5E4] pb-4">
                  <div>
                    <h3 className="text-base font-bold text-[#1C1917]">{customer.businessName}</h3>
                    <p className="mt-1 text-xs text-[#57534E]">
                      {customer.name} · {customer.city} ·{' '}
                      <span className="tabular-nums">{customer.phone}</span>
                    </p>
                  </div>
                  <div className="text-end">
                    <p className="text-xs text-[#57534E]">مانده حساب بدهکاری</p>
                    <p
                      className={`mt-0.5 text-lg font-bold tabular-nums ${
                        customer.balanceToman > 0 ? 'text-[#D97706]' : 'text-[#14532D]'
                      }`}
                    >
                      {customer.balanceToman > 0
                        ? formatToman(customer.balanceToman)
                        : 'تسویه کامل'}
                    </p>
                  </div>
                </div>

                {/* Customer Checks */}
                <div className="mt-4">
                  <p className="text-xs font-bold text-[#1C1917]">چک‌های دریافتی و سررسیدها</p>
                  {customer.checks.length === 0 ? (
                    <p className="mt-2 text-xs text-[#57534E]">چکی برای این بنکدار ثبت نشده است.</p>
                  ) : (
                    <div className="mt-2 divide-y divide-[#E7E5E4]/70">
                      {customer.checks.map((chk) => (
                        <div
                          key={chk.id}
                          className="flex flex-wrap items-center justify-between gap-3 py-2.5 text-xs"
                        >
                          <div>
                            <span className="font-bold text-[#1C1917]">
                              شماره {chk.checkNumber} ({chk.bankName})
                            </span>
                            <span className="mx-2 text-[#57534E]">·</span>
                            <span className="tabular-nums text-[#57534E]">
                              سررسید: {chk.dueDate}
                            </span>
                          </div>
                          <div className="flex items-center gap-3">
                            <span className="font-bold tabular-nums text-[#14532D]">
                              {formatToman(chk.amountToman)}
                            </span>
                            {chk.status === 'CLEARED' ? (
                              <span className="inline-flex items-center gap-1 font-bold text-[#14532D]">
                                <CheckCircle2 className="h-3.5 w-3.5" />
                                پاس‌شده
                              </span>
                            ) : (
                              <button
                                type="button"
                                onClick={() => handleCheckStatus(chk.id, 'CLEARED')}
                                className="rounded border border-[#14532D] px-2.5 py-1 text-[11px] font-bold text-[#14532D] hover:bg-[#14532D] hover:text-white cursor-pointer"
                              >
                                ثبت وصول چک
                              </button>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </article>
            ))}
          </div>

          <div className="space-y-6 lg:col-span-4">
            {/* Add Check Form */}
            <form
              onSubmit={handleAddCheck}
              className="rounded-xl border border-[#E7E5E4] bg-white p-6 space-y-3.5"
            >
              <h2 className="border-b border-[#E7E5E4] pb-3 text-sm font-bold text-[#1C1917]">
                ثبت چک جدید (فروش نسیه / بنکداری)
              </h2>
              <div>
                <label className="mb-1 block text-xs font-medium">بنکدار / خریدار عمده</label>
                <select
                  value={effectiveCheckCustId}
                  onChange={(e) => setCheckCustomerId(e.target.value)}
                  className="w-full rounded-lg border border-[#E7E5E4] bg-[#FAFAF9] px-3 py-2 text-xs"
                >
                  {(data?.wholesaleCustomers || []).map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.businessName}
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="mb-1 block text-xs font-medium">شماره صیادی چک</label>
                  <input
                    required
                    value={checkNumber}
                    onChange={(e) => setCheckNumber(e.target.value)}
                    placeholder="552190-صیاد"
                    className="w-full rounded-lg border border-[#E7E5E4] bg-[#FAFAF9] px-3 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium">بانک صادرکننده</label>
                  <input
                    required
                    value={bankName}
                    onChange={(e) => setBankName(e.target.value)}
                    className="w-full rounded-lg border border-[#E7E5E4] bg-[#FAFAF9] px-3 py-2 text-xs"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="mb-1 block text-xs font-medium">مبلغ چک (تومان)</label>
                  <input
                    required
                    type="number"
                    step={500000}
                    value={checkAmount}
                    onChange={(e) => setCheckAmount(Number(e.target.value))}
                    className="w-full rounded-lg border border-[#E7E5E4] bg-[#FAFAF9] px-3 py-2 text-xs tabular-nums"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium">تاریخ سررسید</label>
                  <input
                    required
                    value={checkDueDate}
                    onChange={(e) => setCheckDueDate(e.target.value)}
                    className="w-full rounded-lg border border-[#E7E5E4] bg-[#FAFAF9] px-3 py-2 text-xs tabular-nums"
                  />
                </div>
              </div>
              <button
                type="submit"
                disabled={submittingCheck}
                className="w-full rounded-lg bg-[#14532D] py-2.5 text-xs font-bold text-white hover:bg-[#0F4223] cursor-pointer"
              >
                {submittingCheck ? 'در حال ثبت...' : 'ثبت چک در دفتر بنکدار'}
              </button>
            </form>

            {/* Add Wholesale Customer Form */}
            <form
              onSubmit={handleAddCustomer}
              className="rounded-xl border border-[#E7E5E4] bg-white p-6 space-y-3.5"
            >
              <h2 className="border-b border-[#E7E5E4] pb-3 text-sm font-bold text-[#1C1917]">
                افزودن حساب بنکدار جدید
              </h2>
              <input
                required
                value={custBusiness}
                onChange={(e) => setCustBusiness(e.target.value)}
                placeholder="نام بنکداری / فروشگاه (مثلاً: پخش برنج سحر)"
                className="w-full rounded-lg border border-[#E7E5E4] bg-[#FAFAF9] px-3 py-2 text-xs"
              />
              <div className="grid grid-cols-2 gap-2.5">
                <input
                  required
                  value={custName}
                  onChange={(e) => setCustName(e.target.value)}
                  placeholder="نام مسئول"
                  className="w-full rounded-lg border border-[#E7E5E4] bg-[#FAFAF9] px-3 py-2 text-xs"
                />
                <input
                  required
                  value={custCity}
                  onChange={(e) => setCustCity(e.target.value)}
                  placeholder="شهر"
                  className="w-full rounded-lg border border-[#E7E5E4] bg-[#FAFAF9] px-3 py-2 text-xs"
                />
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <input
                  required
                  dir="ltr"
                  value={custPhone}
                  onChange={(e) => setCustPhone(e.target.value)}
                  placeholder="09120000000"
                  className="w-full rounded-lg border border-[#E7E5E4] bg-[#FAFAF9] px-3 py-2 text-left text-xs tabular-nums"
                />
                <input
                  type="number"
                  value={custBalance}
                  onChange={(e) => setCustBalance(Number(e.target.value))}
                  placeholder="مانده اولیه (تومان)"
                  className="w-full rounded-lg border border-[#E7E5E4] bg-[#FAFAF9] px-3 py-2 text-xs tabular-nums"
                />
              </div>
              <button
                type="submit"
                disabled={submittingCust}
                className="w-full rounded-lg border border-[#14532D] py-2.5 text-xs font-bold text-[#14532D] hover:bg-[#14532D] hover:text-white transition-colors cursor-pointer"
              >
                {submittingCust ? 'در حال ایجاد...' : 'ایجاد حساب بنکدار'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
