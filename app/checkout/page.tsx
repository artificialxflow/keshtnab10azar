'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { CheckCircle2, Truck, CreditCard, ArrowRight, PackageCheck } from 'lucide-react';
import { StoreHeader } from '@/components/store/StoreHeader';
import { StoreFooter } from '@/components/store/StoreFooter';
import { useApp } from '@/components/providers/AppProviders';
import {
  calculateShippingCost,
  formatNumberFa,
  formatToman,
  formatWeightKg,
  PAYMENT_METHOD_LABELS,
  SHIPPING_METHOD_LABELS,
} from '@/lib/format';
import type { OrderDTO, PaymentMethod, ShippingMethod } from '@/lib/types';

export default function CheckoutPage() {
  const { cart, cartSubtotal, cartWeightKg, clearCart, apiFetch, notify, user } = useApp();

  const [customerName, setCustomerName] = useState(user?.name || '');
  const [customerPhone, setCustomerPhone] = useState(user?.phone || '');
  const [province, setProvince] = useState('تهران');
  const [city, setCity] = useState('تهران');
  const [address, setAddress] = useState('');
  const [postalCode, setPostalCode] = useState('');
  const [shippingMethod, setShippingMethod] = useState<ShippingMethod>('BARBARI');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('ONLINE');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [createdOrder, setCreatedOrder] = useState<OrderDTO | null>(null);

  const shippingCost = calculateShippingCost(shippingMethod, cartWeightKg, cartSubtotal);
  const grandTotal = cartSubtotal + shippingCost;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    if (cart.length === 0) {
      setError('سبد خرید شما خالی است.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await apiFetch('/api/orders', {
        method: 'POST',
        body: JSON.stringify({
          customerName,
          customerPhone,
          province,
          city,
          address,
          postalCode: postalCode || undefined,
          shippingMethod,
          paymentMethod,
          notes: notes || undefined,
          items: cart.map((i) => ({ variantId: i.variantId, quantity: i.quantity })),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'خطا در ثبت سفارش. لطفاً فیلدها را بررسی کنید.');
        setSubmitting(false);
        return;
      }

      setCreatedOrder(data.order);
      clearCart();
      notify(`سفارش شما با کد پیگیری ${data.order.trackingCode} ثبت شد`);
    } catch {
      setError('خطا در برقراری ارتباط با سرور.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#FAFAF9]">
      <StoreHeader />

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-10 sm:px-6 lg:px-8">
        {createdOrder ? (
          <div className="mx-auto max-w-2xl rounded-xl border border-[#E7E5E4] bg-white p-8">
            <div className="flex items-center gap-3 text-[#14532D]">
              <CheckCircle2 className="h-8 w-8 shrink-0" />
              <div>
                <h1 className="text-xl font-bold text-[#1C1917]">سفارش شما با موفقیت ثبت شد</h1>
                <p className="mt-0.5 text-sm text-[#57534E]">
                  موجودی انبار به‌روزرسانی و سند فروش در سیستم شالیکوبی ثبت گردید.
                </p>
              </div>
            </div>

            <div className="mt-6 rounded-lg border border-[#E7E5E4] bg-[#FAFAF9] p-5">
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E7E5E4] pb-4">
                <div>
                  <p className="text-xs text-[#57534E]">کد پیگیری اختصاصی سفارش</p>
                  <p className="mt-1 text-2xl font-bold font-mono tracking-wide text-[#14532D]">
                    {createdOrder.trackingCode}
                  </p>
                </div>
                <div className="text-end">
                  <p className="text-xs text-[#57534E]">مبلغ نهایی</p>
                  <p className="mt-1 text-lg font-bold tabular-nums text-[#1C1917]">
                    {formatToman(createdOrder.totalToman)}
                  </p>
                </div>
              </div>

              <div className="mt-4 space-y-2 text-sm text-[#57534E]">
                <p>
                  <strong className="text-[#1C1917]">تحویل‌گیرنده: </strong>
                  {createdOrder.customerName} ({createdOrder.province}، {createdOrder.city})
                </p>
                <p>
                  <strong className="text-[#1C1917]">روش ارسال: </strong>
                  {SHIPPING_METHOD_LABELS[createdOrder.shippingMethod]} · وزن کل{' '}
                  {formatWeightKg(createdOrder.totalWeightKg)}
                </p>
              </div>
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-3">
              <Link
                href={`/track?code=${encodeURIComponent(createdOrder.trackingCode)}`}
                className="inline-flex items-center gap-2 rounded-lg bg-[#14532D] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#0F4223]"
              >
                <PackageCheck className="h-4 w-4" />
                <span>مشاهده وضعیت لحظه‌ای سفارش</span>
              </Link>
              <Link
                href="/"
                className="inline-flex items-center gap-2 rounded-lg border border-[#E7E5E4] px-5 py-2.5 text-sm font-medium text-[#1C1917] hover:bg-[#FAFAF9]"
              >
                <span>بازگشت به ویترین فروشگاه</span>
              </Link>
            </div>
          </div>
        ) : cart.length === 0 ? (
          <div className="mx-auto max-w-xl rounded-xl border border-[#E7E5E4] bg-white p-10 text-center">
            <h1 className="text-xl font-bold text-[#1C1917]">سبد خرید شما خالی است</h1>
            <p className="mt-2 text-sm text-[#57534E]">
              برای ثبت سفارش ابتدا ارقام برنج مورد نظر خود را از ویترین فروشگاه انتخاب کنید.
            </p>
            <Link
              href="/#catalog"
              className="mt-6 inline-flex items-center gap-2 rounded-lg bg-[#14532D] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#0F4223]"
            >
              <ArrowRight className="h-4 w-4" />
              <span>مشاهده ارقام برنج</span>
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
            {/* Checkout Form */}
            <form
              onSubmit={handleSubmit}
              className="space-y-6 rounded-xl border border-[#E7E5E4] bg-white p-6 sm:p-8 lg:col-span-7"
            >
              <div className="border-b border-[#E7E5E4] pb-4">
                <h1 className="text-xl font-bold text-[#1C1917]">تکمیل سفارش و اطلاعات ارسال</h1>
                <p className="mt-1 text-xs text-[#57534E]">
                  سفارش شما مستقیم از انبار شالیکوبی فریدونکنار بسته‌بندی و ارسال می‌شود.
                </p>
              </div>

              {error && (
                <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
                  {error}
                </div>
              )}

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-[#1C1917]">
                    نام و نام خانوادگی تحویل‌گیرنده *
                  </label>
                  <input
                    required
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="مثلاً: رضا محمدی"
                    className="w-full rounded-lg border border-[#E7E5E4] bg-[#FAFAF9] px-3.5 py-2.5 text-sm text-[#1C1917] focus:border-[#14532D] focus:bg-white focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-[#1C1917]">
                    شماره موبایل (جهت پیامک رهگیری) *
                  </label>
                  <input
                    required
                    dir="ltr"
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder="09123456789"
                    className="w-full rounded-lg border border-[#E7E5E4] bg-[#FAFAF9] px-3.5 py-2.5 text-left text-sm tabular-nums text-[#1C1917] focus:border-[#14532D] focus:bg-white focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-[#1C1917]">استان *</label>
                  <input
                    required
                    value={province}
                    onChange={(e) => setProvince(e.target.value)}
                    className="w-full rounded-lg border border-[#E7E5E4] bg-[#FAFAF9] px-3.5 py-2.5 text-sm text-[#1C1917] focus:border-[#14532D] focus:bg-white focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-[#1C1917]">شهر *</label>
                  <input
                    required
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    className="w-full rounded-lg border border-[#E7E5E4] bg-[#FAFAF9] px-3.5 py-2.5 text-sm text-[#1C1917] focus:border-[#14532D] focus:bg-white focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div className="sm:col-span-2">
                  <label className="mb-1.5 block text-xs font-medium text-[#1C1917]">
                    نشانی دقیق پستی / باربری *
                  </label>
                  <input
                    required
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="خیابان، کوچه، پلاک و واحد"
                    className="w-full rounded-lg border border-[#E7E5E4] bg-[#FAFAF9] px-3.5 py-2.5 text-sm text-[#1C1917] focus:border-[#14532D] focus:bg-white focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-[#1C1917]">
                    کد پستی (اختیاری)
                  </label>
                  <input
                    dir="ltr"
                    value={postalCode}
                    onChange={(e) => setPostalCode(e.target.value)}
                    placeholder="1914733511"
                    className="w-full rounded-lg border border-[#E7E5E4] bg-[#FAFAF9] px-3.5 py-2.5 text-left text-sm tabular-nums text-[#1C1917] focus:border-[#14532D] focus:bg-white focus:outline-none"
                  />
                </div>
              </div>

              {/* Shipping Method */}
              <div className="border-t border-[#E7E5E4] pt-5">
                <div className="mb-3 flex items-center gap-2 text-sm font-bold text-[#1C1917]">
                  <Truck className="h-4 w-4 text-[#14532D]" />
                  <span>انتخاب روش ارسال (محاسبه خودکار بر اساس وزن کل)</span>
                </div>
                <div className="space-y-2.5">
                  {(['BARBARI', 'TIPAX', 'POST'] as ShippingMethod[]).map((method) => {
                    const cost = calculateShippingCost(method, cartWeightKg, cartSubtotal);
                    const active = shippingMethod === method;
                    return (
                      <label
                        key={method}
                        className={`flex cursor-pointer items-center justify-between rounded-lg border p-3.5 transition-colors ${
                          active
                            ? 'border-[#14532D] bg-[#14532D]/[0.04]'
                            : 'border-[#E7E5E4] hover:border-[#14532D]/30'
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <input
                            type="radio"
                            name="shippingMethod"
                            checked={active}
                            onChange={() => setShippingMethod(method)}
                            className="accent-[#14532D]"
                          />
                          <span className="text-sm font-medium text-[#1C1917]">
                            {SHIPPING_METHOD_LABELS[method]}
                          </span>
                        </div>
                        <span className="text-sm font-bold tabular-nums text-[#14532D]">
                          {cost === 0 ? 'رایگان' : formatToman(cost)}
                        </span>
                      </label>
                    );
                  })}
                </div>
              </div>

              {/* Payment Method */}
              <div className="border-t border-[#E7E5E4] pt-5">
                <div className="mb-3 flex items-center gap-2 text-sm font-bold text-[#1C1917]">
                  <CreditCard className="h-4 w-4 text-[#14532D]" />
                  <span>شیوه تسویه حساب</span>
                </div>
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                  {(['ONLINE', 'CARD_TO_CARD', 'WHOLESALE_CREDIT'] as PaymentMethod[]).map(
                    (method) => (
                      <button
                        key={method}
                        type="button"
                        onClick={() => setPaymentMethod(method)}
                        className={`rounded-lg border px-3 py-3 text-xs font-medium text-start transition-colors cursor-pointer ${
                          paymentMethod === method
                            ? 'border-[#14532D] bg-[#14532D] text-white'
                            : 'border-[#E7E5E4] bg-[#FAFAF9] text-[#1C1917] hover:bg-white'
                        }`}
                      >
                        {PAYMENT_METHOD_LABELS[method]}
                      </button>
                    )
                  )}
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-[#1C1917]">
                  توضیحات تکمیلی سفارش (اختیاری)
                </label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="مثلاً: ساعت مناسب تحویل یا هماهنگی باربری"
                  className="w-full rounded-lg border border-[#E7E5E4] bg-[#FAFAF9] px-3.5 py-2 text-sm text-[#1C1917] focus:border-[#14532D] focus:bg-white focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full rounded-lg bg-[#14532D] px-6 py-3.5 text-sm font-bold text-white transition-colors hover:bg-[#0F4223] disabled:opacity-60 cursor-pointer"
              >
                {submitting
                  ? 'در حال ثبت سفارش و صدور کد پیگیری...'
                  : `ثبت نهایی سفارش · ${formatToman(grandTotal)}`}
              </button>
            </form>

            {/* Order Summary */}
            <aside className="lg:col-span-5">
              <div className="sticky top-24 rounded-xl border border-[#E7E5E4] bg-white p-6">
                <h2 className="border-b border-[#E7E5E4] pb-4 text-base font-bold text-[#1C1917]">
                  خلاصه فاکتور خرید
                </h2>

                <ul className="divide-y divide-[#E7E5E4] py-2">
                  {cart.map((item) => (
                    <li key={item.variantId} className="flex items-center justify-between py-3 text-sm">
                      <div>
                        <p className="font-medium text-[#1C1917]">{item.productName}</p>
                        <p className="text-xs text-[#57534E] tabular-nums">
                          {formatNumberFa(item.quantity)} کیسه × {formatNumberFa(item.weightKg)} کیلوگرم
                        </p>
                      </div>
                      <span className="font-bold tabular-nums text-[#1C1917]">
                        {formatToman(item.unitPrice * item.quantity)}
                      </span>
                    </li>
                  ))}
                </ul>

                <div className="mt-4 space-y-2.5 border-t border-[#E7E5E4] pt-4 text-sm">
                  <div className="flex justify-between text-[#57534E]">
                    <span>وزن کل محموله</span>
                    <span className="tabular-nums font-medium text-[#1C1917]">
                      {formatWeightKg(cartWeightKg)}
                    </span>
                  </div>
                  <div className="flex justify-between text-[#57534E]">
                    <span>جمع کالاها</span>
                    <span className="tabular-nums font-medium text-[#1C1917]">
                      {formatToman(cartSubtotal)}
                    </span>
                  </div>
                  <div className="flex justify-between text-[#57534E]">
                    <span>هزینه ارسال ({shippingMethod === 'BARBARI' ? 'باربری' : shippingMethod === 'TIPAX' ? 'تیپاکس' : 'پست'})</span>
                    <span className="tabular-nums font-medium text-[#1C1917]">
                      {shippingCost === 0 ? 'رایگان' : formatToman(shippingCost)}
                    </span>
                  </div>
                  <div className="flex justify-between border-t border-[#E7E5E4] pt-3 text-base font-bold text-[#1C1917]">
                    <span>مبلغ قابل پرداخت</span>
                    <span className="tabular-nums text-[#14532D]">{formatToman(grandTotal)}</span>
                  </div>
                </div>
              </div>
            </aside>
          </div>
        )}
      </main>

      <StoreFooter />
    </div>
  );
}
