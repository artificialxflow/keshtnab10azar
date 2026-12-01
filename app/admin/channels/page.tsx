'use client';

import React, { useMemo, useState } from 'react';
import {
  Check,
  Copy,
  ExternalLink,
  Info,
  RefreshCw,
  Send,
  ShoppingBag,
  Sparkles,
} from 'lucide-react';
import { useSwrData } from '@/hooks/use-swr-data';
import { useApp } from '@/components/providers/AppProviders';
import { invalidateCache } from '@/lib/swr-cache';
import { CROP_SEASON_LABELS, formatNumberFa, formatToman } from '@/lib/format';
import type { ChannelSyncLogDTO, ProductDTO } from '@/lib/types';
import { BrandLogo } from '@/components/BrandLogo';
import { RiceImage } from '@/components/RiceImage';

interface ChannelsResponse {
  logs: ChannelSyncLogDTO[];
  products: ProductDTO[];
}

interface TorobFeedResponse {
  shop_name: string;
  currency: string;
  generated_at: string;
  count: number;
  products: Array<{
    product_id: string;
    page_url: string;
    title: string;
    price: number;
    availability: string;
    stock_count: number;
  }>;
}

type ChannelTab = 'TOROB' | 'BASALAM' | 'MESSENGERS' | 'INSTAGRAM';

export default function AdminChannelsPage() {
  const { apiFetch, notify } = useApp();
  const { data, loading, revalidate } = useSwrData<ChannelsResponse>(
    'admin:channels',
    '/api/channels'
  );
  const { data: torobFeed, revalidate: revalidateTorob } = useSwrData<TorobFeedResponse>(
    'admin:torob-feed',
    '/api/feeds/torob'
  );

  const [activeTab, setActiveTab] = useState<ChannelTab>('TOROB');
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Basalam quick order import
  const [basalamCustomer, setBasalamCustomer] = useState('نرگس رضایی (غرفه باسلام)');
  const [basalamCity, setBasalamCity] = useState('شیراز');
  const [basalamVariantId, setBasalamVariantId] = useState('');
  const [basalamQty, setBasalamQty] = useState(1);

  // Eitaa & Rubika composer
  const [messengerTarget, setMessengerTarget] = useState<'EITAA' | 'RUBIKA'>('EITAA');
  const [selectedProductId, setSelectedProductId] = useState('');
  const [channelHandle, setChannelHandle] = useState('@keshtnab_fereydunkenar');

  const products = data?.products || [];
  const selectedProduct =
    products.find((p) => p.id === selectedProductId) || products[0] || null;

  const effectiveBasalamVariantId =
    basalamVariantId || products[0]?.variants[1]?.id || products[0]?.variants[0]?.id || '';

  const generatedMessengerText = useMemo(() => {
    if (!selectedProduct) return '';
    const priceLines = selectedProduct.variants
      .map(
        (v) =>
          `• کیسه ${formatNumberFa(v.weightKg)} کیلویی: ${formatToman(v.priceToman)} (${
            v.stockBags > 0 ? 'موجود' : 'ناموجود'
          })`
      )
      .join('\n');

    return `🌾 ${selectedProduct.name} — برداشت ${formatNumberFa(selectedProduct.harvestYear)}
📍 منطقه کشت: ${selectedProduct.region} (${CROP_SEASON_LABELS[selectedProduct.cropSeason]})
✨ عطر: ${formatNumberFa(selectedProduct.aromaScore)}/۵ | رِی و پخت: ${selectedProduct.cookingQuality}
✅ ${selectedProduct.purityCertificate}

💰 لیست قیمت روز مستقیم از شالیکوبی:
${priceLines}

🛒 ثبت سفارش آنلاین و رهگیری لحظه‌ای:
https://keshtnab.ir/products/${selectedProduct.slug}`;
  }, [selectedProduct]);

  const generatedInstagramCaption = useMemo(() => {
    if (!selectedProduct) return '';
    const v10 = selectedProduct.variants.find((v) => v.weightKg === 10) || selectedProduct.variants[0];
    return `عطر شالیزارهای فریدونکنار در آشپزخانه شما 🌾✨

${selectedProduct.name} (${CROP_SEASON_LABELS[selectedProduct.cropSeason]} ${formatNumberFa(
      selectedProduct.harvestYear
    )}) مستقیم از شالیکوبی اختصاصی کشت‌ناب، بدون حتی یک دانه اختلاط!

▫️ منطقه برداشت: ${selectedProduct.region}
▫️ گواهی خلوص: ${selectedProduct.purityCode}
▫️ قیمت کیسه ${formatNumberFa(v10?.weightKg || 10)} کیلویی امروز: ${formatToman(
      v10?.priceToman || 0
    )}
▫️ ارسال مستقیم به سراسر کشور (باربری، تیپاکس، پست)

برای مشاهده شناسنامه کامل و ثبت سفارش، لینک بیو را لمس کنید یا کلمه «برنج» را دایرکت بفرستید.

#برنج_فریدونکنار #طارم_هاشمی #برنج_ایرانی #کشت_ناب #خرید_مستقیم_از_کشاورز`;
  }, [selectedProduct]);

  function copyText(key: string, text: string, label: string) {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(text).catch(() => {});
    }
    setCopiedKey(key);
    notify(`${label} در حافظه کپی شد`);
    setTimeout(() => setCopiedKey(null), 2000);
  }

  async function runChannelAction(payload: Record<string, unknown>, key: string, successMsg: string) {
    setBusyAction(key);
    try {
      const res = await apiFetch('/api/channels', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok) {
        notify(json.error || 'خطا در اجرای عملیات کانال', 'error');
        return;
      }
      notify(successMsg);
      invalidateCache('admin:');
      await Promise.all([revalidate(true), revalidateTorob(true)]);
    } finally {
      setBusyAction(null);
    }
  }

  if (loading && !data) {
    return <div className="py-12 text-sm text-[#57534E]">در حال بارگذاری مرکز کانال‌های فروش...</div>;
  }

  const torobUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}/api/feeds/torob`
      : '/api/feeds/torob';

  return (
    <div className="space-y-8">
      <div>
        <p className="text-xs font-bold text-[#D97706]">فروش چندکاناله یکپارچه (Omnichannel Hub)</p>
        <h1 className="mt-1 text-2xl font-bold text-[#1C1917]">
          اتصال به ترب، باسلام، ایتا، روبیکا و اینستاگرام
        </h1>
      </div>

      {/* Channel Tabs */}
      <div className="inline-flex flex-wrap gap-1 rounded-lg border border-[#E7E5E4] bg-white p-1">
        {(
          [
            { key: 'TOROB', label: 'فید هوشمند ترب (Torob)' },
            { key: 'BASALAM', label: 'غرفه باسلام (Basalam)' },
            { key: 'MESSENGERS', label: 'کانال ایتا و روبیکا' },
            { key: 'INSTAGRAM', label: 'اینستاگرام (کپشن و کارت)' },
          ] as Array<{ key: ChannelTab; label: string }>
        ).map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setActiveTab(t.key)}
            className={`rounded-md px-4 py-2 text-xs font-bold transition-colors whitespace-nowrap cursor-pointer ${
              activeTab === t.key
                ? 'bg-[#14532D] text-white'
                : 'text-[#57534E] hover:bg-[#FAFAF9] hover:text-[#1C1917]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* TAB 1: TOROB */}
      {activeTab === 'TOROB' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="rounded-xl border border-[#E7E5E4] bg-white p-6 lg:col-span-5 space-y-5">
            <div className="border-b border-[#E7E5E4] pb-4">
              <h2 className="text-base font-bold text-[#1C1917]">همگام‌سازی خودکار با ربات ترب</h2>
              <p className="mt-1.5 text-xs leading-6 text-[#57534E]">
                ربات خزنده ترب با خواندن آدرس استاندارد زیر، قیمت روز و وضعیت موجودی تمامی کیسه‌های
                ۵ تا ۵۰ کیلویی شما را بدون نیاز به ویرایش دستی به‌روز نگه می‌دارد.
              </p>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-[#1C1917]">
                آدرس رسمی JSON Feed ترب
              </label>
              <div className="flex items-center gap-2">
                <input
                  readOnly
                  dir="ltr"
                  value={torobUrl}
                  className="flex-1 rounded-lg border border-[#E7E5E4] bg-[#FAFAF9] px-3 py-2 text-left font-mono text-xs text-[#1C1917]"
                />
                <button
                  type="button"
                  onClick={() => copyText('torob-url', torobUrl, 'آدرس فید ترب')}
                  className="inline-flex items-center gap-1 rounded-lg border border-[#E7E5E4] bg-white px-3 py-2 text-xs font-bold text-[#14532D] hover:bg-[#FAFAF9] cursor-pointer"
                >
                  {copiedKey === 'torob-url' ? (
                    <Check className="h-4 w-4" />
                  ) : (
                    <Copy className="h-4 w-4" />
                  )}
                  <span>کپی</span>
                </button>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={busyAction === 'torob'}
                onClick={() =>
                  runChannelAction(
                    { channel: 'TOROB', action: 'REFRESH_FEED' },
                    'torob',
                    'فید ترب با آخرین قیمت‌های انبار بازبینی و ثبت شد'
                  )
                }
                className="inline-flex items-center gap-2 rounded-lg bg-[#14532D] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#0F4223] cursor-pointer"
              >
                <RefreshCw className={`h-4 w-4 ${busyAction === 'torob' ? 'animate-spin' : ''}`} />
                <span>به‌روزرسانی و ثبت لاگ ترب</span>
              </button>
              <a
                href="/api/feeds/torob"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#E7E5E4] px-4 py-2.5 text-xs font-medium text-[#1C1917] hover:bg-[#FAFAF9]"
              >
                <span>مشاهده خروجی خام JSON</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>
          </div>

          <div className="rounded-xl border border-[#E7E5E4] bg-white p-6 lg:col-span-7">
            <div className="flex items-center justify-between border-b border-[#E7E5E4] pb-3">
              <h3 className="text-sm font-bold text-[#1C1917]">
                پیش‌نمایش زنده خروجی `/api/feeds/torob`
              </h3>
              <span className="text-xs font-mono text-[#14532D] tabular-nums">
                {formatNumberFa(torobFeed?.count || 0)} محصول/تنوع فعال
              </span>
            </div>
            <pre
              dir="ltr"
              className="mt-4 max-h-96 overflow-auto rounded-lg border border-[#E7E5E4] bg-[#1C1917] p-4 text-left font-mono text-xs leading-6 text-stone-100"
            >
              {JSON.stringify(
                torobFeed
                  ? {
                      shop_name: torobFeed.shop_name,
                      currency: torobFeed.currency,
                      count: torobFeed.count,
                      products: torobFeed.products.slice(0, 4),
                    }
                  : { status: 'loading...' },
                null,
                2
              )}
            </pre>
          </div>
        </div>
      )}

      {/* TAB 2: BASALAM */}
      {activeTab === 'BASALAM' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="rounded-xl border border-[#E7E5E4] bg-white p-6 lg:col-span-7 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E7E5E4] pb-4">
              <div>
                <h2 className="text-base font-bold text-[#1C1917]">مدیریت غرفه باسلام کشت‌ناب</h2>
                <p className="mt-1 text-xs text-[#57534E]">
                  همگام‌سازی یکجای قیمت روز و موجودی کیسه‌ها با غرفه باسلام جهت جلوگیری از فروش
                  مازاد بر موجودی.
                </p>
              </div>
              <button
                type="button"
                disabled={busyAction === 'basalam-sync'}
                onClick={() =>
                  runChannelAction(
                    { channel: 'BASALAM', action: 'SYNC_CATALOG' },
                    'basalam-sync',
                    'قیمت و موجودی تمامی محصولات با غرفه باسلام همگام‌سازی شد'
                  )
                }
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#14532D] px-4 py-2 text-xs font-bold text-white hover:bg-[#0F4223] cursor-pointer"
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 ${busyAction === 'basalam-sync' ? 'animate-spin' : ''}`}
                />
                <span>همگام‌سازی یکجای غرفه</span>
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-right text-xs">
                <thead>
                  <tr className="border-b border-[#E7E5E4] text-[#57534E]">
                    <th className="pb-2 font-medium">رقم برنج</th>
                    <th className="pb-2 font-medium">شناسه باسلام</th>
                    <th className="pb-2 font-medium">قیمت ۱۰ کیلویی</th>
                    <th className="pb-2 font-medium">موجودی کل کیسه‌ها</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E7E5E4]/70">
                  {products.map((p) => {
                    const v10 = p.variants.find((v) => v.weightKg === 10) || p.variants[0];
                    const totalBags = p.variants.reduce((s, v) => s + v.stockBags, 0);
                    return (
                      <tr key={p.id}>
                        <td className="py-2.5 font-medium text-[#1C1917]">{p.name}</td>
                        <td className="py-2.5 font-mono text-[#57534E]">
                          {p.basalamProductId || '—'}
                        </td>
                        <td className="py-2.5 font-bold tabular-nums text-[#14532D]">
                          {v10 ? formatToman(v10.priceToman) : '—'}
                        </td>
                        <td className="py-2.5 tabular-nums text-[#1C1917]">
                          {formatNumberFa(totalBags)} کیسه
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Import Order from Basalam into Central Warehouse */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              runChannelAction(
                {
                  channel: 'BASALAM',
                  action: 'IMPORT_ORDER',
                  variantId: effectiveBasalamVariantId,
                  customerName: basalamCustomer,
                  city: basalamCity,
                  quantity: Number(basalamQty),
                },
                'basalam-order',
                'سفارش باسلام در سیستم ثبت، از انبار مرکزی کسر و در حسابداری اعمال شد'
              );
            }}
            className="rounded-xl border border-[#E7E5E4] bg-white p-6 lg:col-span-5 space-y-4"
          >
            <div className="border-b border-[#E7E5E4] pb-3">
              <h3 className="flex items-center gap-2 text-sm font-bold text-[#1C1917]">
                <ShoppingBag className="h-4 w-4 text-[#D97706]" />
                <span>ثبت سفارش دریافتی از باسلام در انبار مرکزی</span>
              </h3>
              <p className="mt-1 text-xs text-[#57534E]">
                با ثبت سفارش باسلام، موجودی انبار به صورت خودکار کسر و سند درآمد «فروش باسلام» صادر
                می‌شود.
              </p>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium">محصول و وزن کیسه</label>
              <select
                value={effectiveBasalamVariantId}
                onChange={(e) => setBasalamVariantId(e.target.value)}
                className="w-full rounded-lg border border-[#E7E5E4] bg-[#FAFAF9] px-3 py-2 text-xs"
              >
                {products.flatMap((p) =>
                  p.variants.map((v) => (
                    <option key={v.id} value={v.id}>
                      {p.name} ({formatNumberFa(v.weightKg)} کیلو) — موجودی:{' '}
                      {formatNumberFa(v.stockBags)}
                    </option>
                  ))
                )}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-medium">نام خریدار باسلام</label>
                <input
                  required
                  value={basalamCustomer}
                  onChange={(e) => setBasalamCustomer(e.target.value)}
                  className="w-full rounded-lg border border-[#E7E5E4] bg-[#FAFAF9] px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium">شهر مقصد</label>
                <input
                  required
                  value={basalamCity}
                  onChange={(e) => setBasalamCity(e.target.value)}
                  className="w-full rounded-lg border border-[#E7E5E4] bg-[#FAFAF9] px-3 py-2 text-xs"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium">تعداد کیسه</label>
              <input
                type="number"
                min={1}
                max={50}
                value={basalamQty}
                onChange={(e) => setBasalamQty(Number(e.target.value))}
                className="w-full rounded-lg border border-[#E7E5E4] bg-[#FAFAF9] px-3 py-2 text-xs tabular-nums"
              />
            </div>

            <button
              type="submit"
              disabled={busyAction === 'basalam-order'}
              className="w-full rounded-lg bg-[#D97706] py-2.5 text-xs font-bold text-white hover:bg-[#B45309] cursor-pointer"
            >
              {busyAction === 'basalam-order'
                ? 'در حال کسر از انبار و ثبت سند...'
                : 'ثبت سفارش باسلام و کسر از انبار مرکزی'}
            </button>
          </form>
        </div>
      )}

      {/* TAB 3: EITAA & RUBIKA */}
      {activeTab === 'MESSENGERS' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="rounded-xl border border-[#E7E5E4] bg-white p-6 lg:col-span-6 space-y-4">
            <h2 className="border-b border-[#E7E5E4] pb-3 text-base font-bold text-[#1C1917]">
              انتشار تک‌کلیکی کارت محصول در کانال ایتا و روبیکا
            </h2>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setMessengerTarget('EITAA')}
                className={`rounded-lg border py-2.5 text-xs font-bold cursor-pointer ${
                  messengerTarget === 'EITAA'
                    ? 'border-[#D97706] bg-[#D97706] text-white'
                    : 'border-[#E7E5E4] bg-[#FAFAF9] text-[#1C1917]'
                }`}
              >
                پیام‌رسان ایتا (Eitaa)
              </button>
              <button
                type="button"
                onClick={() => setMessengerTarget('RUBIKA')}
                className={`rounded-lg border py-2.5 text-xs font-bold cursor-pointer ${
                  messengerTarget === 'RUBIKA'
                    ? 'border-[#14532D] bg-[#14532D] text-white'
                    : 'border-[#E7E5E4] bg-[#FAFAF9] text-[#1C1917]'
                }`}
              >
                پیام‌رسان روبیکا (Rubika)
              </button>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium">انتخاب محصول جهت تولید پست</label>
              <select
                value={selectedProduct?.id || ''}
                onChange={(e) => setSelectedProductId(e.target.value)}
                className="w-full rounded-lg border border-[#E7E5E4] bg-[#FAFAF9] px-3 py-2 text-xs"
              >
                {products.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium">شناسه کانال مقصد</label>
              <input
                dir="ltr"
                value={channelHandle}
                onChange={(e) => setChannelHandle(e.target.value)}
                className="w-full rounded-lg border border-[#E7E5E4] bg-[#FAFAF9] px-3 py-2 text-left font-mono text-xs"
              />
            </div>

            <div className="flex flex-wrap gap-2 pt-2">
              <button
                type="button"
                disabled={!selectedProduct || busyAction === 'messenger-send'}
                onClick={() => {
                  if (!selectedProduct) return;
                  runChannelAction(
                    {
                      channel: messengerTarget,
                      action: 'PUBLISH_POST',
                      productId: selectedProduct.id,
                      channelHandle,
                      messageText: generatedMessengerText,
                    },
                    'messenger-send',
                    `پست قیمت روز در کانال ${
                      messengerTarget === 'EITAA' ? 'ایتا' : 'روبیکا'
                    } (${channelHandle}) منتشر شد`
                  );
                }}
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg bg-[#14532D] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#0F4223] cursor-pointer"
              >
                <Send className="h-4 w-4" />
                <span>
                  انتشار تک‌کلیکی در {messengerTarget === 'EITAA' ? 'ایتا' : 'روبیکا'}
                </span>
              </button>
              <button
                type="button"
                onClick={() => copyText('msg', generatedMessengerText, 'متن پست پیام‌رسان')}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#E7E5E4] px-4 py-2.5 text-xs font-medium text-[#1C1917] hover:bg-[#FAFAF9] cursor-pointer"
              >
                <Copy className="h-3.5 w-3.5" />
                <span>کپی متن</span>
              </button>
            </div>
          </div>

          {/* Live Messenger Bubble Preview */}
          <div className="rounded-xl border border-[#E7E5E4] bg-[#F2F0EB] p-6 lg:col-span-6">
            <p className="mb-3 text-xs font-bold text-[#57534E]">
              پیش‌نمایش زنده پیام در {messengerTarget === 'EITAA' ? 'کانال ایتا' : 'کانال روبیکا'} (
              {channelHandle})
            </p>
            <div className="mx-auto max-w-md overflow-hidden rounded-xl border border-[#E7E5E4] bg-white shadow-xs">
              {selectedProduct && (
                <RiceImage
                  src={selectedProduct.imageUrl}
                  alt={selectedProduct.name}
                  title={selectedProduct.name}
                  aspectClass="aspect-[16/9]"
                />
              )}
              <div className="p-4">
                <pre className="whitespace-pre-wrap font-sans text-xs leading-6 text-[#1C1917]">
                  {generatedMessengerText}
                </pre>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: INSTAGRAM */}
      {activeTab === 'INSTAGRAM' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="rounded-xl border border-[#E7E5E4] bg-white p-6 lg:col-span-7 space-y-4">
            <div className="flex items-start gap-3 rounded-lg border border-[#D97706]/30 bg-[#D97706]/[0.06] p-4 text-xs leading-6 text-[#1C1917]">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#D97706]" />
              <div>
                <p className="font-bold">راهنمای شفاف اتصال به اینستاگرام (محدودیت API متا)</p>
                <p className="mt-1 text-[#57534E]">
                  انتشار خودکار مستقیم روی اینستاگرام نیازمند تایید رسمی Meta Business و اتصال به
                  صفحه فیسبوک بدون محدودیت تحریمی است. بنابراین برای حفظ امنیت پیج فروشگاهی شما در
                  برابر مسدودسازی (Shadowban)، این ابزار کپشن استاندارد فروش و کارت گرافیکی آماده را
                  تولید می‌کند تا با یک کلیک کپی و به صورت دستی و کاملاً ایمن منتشر کنید.
                </p>
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium">انتخاب رقم برنج</label>
              <select
                value={selectedProduct?.id || ''}
                onChange={(e) => setSelectedProductId(e.target.value)}
                className="w-full rounded-lg border border-[#E7E5E4] bg-[#FAFAF9] px-3 py-2 text-xs"
              >
                {products.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium">کپشن هوشمند آماده کپی</label>
              <textarea
                readOnly
                rows={11}
                value={generatedInstagramCaption}
                className="w-full rounded-lg border border-[#E7E5E4] bg-[#FAFAF9] p-3.5 text-xs leading-6 text-[#1C1917]"
              />
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => {
                  copyText('ig', generatedInstagramCaption, 'کپشن اینستاگرام');
                  if (selectedProduct) {
                    runChannelAction(
                      {
                        channel: 'INSTAGRAM',
                        action: 'EXPORT_CAPTION',
                        productId: selectedProduct.id,
                        captionText: generatedInstagramCaption,
                      },
                      'ig-log',
                      'کپشن کپی شد و در تاریخچه آماده‌سازی اینستاگرام ثبت گردید'
                    );
                  }
                }}
                className="inline-flex items-center gap-2 rounded-lg bg-[#14532D] px-5 py-2.5 text-xs font-bold text-white hover:bg-[#0F4223] cursor-pointer"
              >
                <Sparkles className="h-4 w-4" />
                <span>کپی کپشن و ثبت آماده انتشار</span>
              </button>
            </div>
          </div>

          {/* Ready-to-Share Graphic Product Card Preview */}
          <div className="rounded-xl border border-[#E7E5E4] bg-white p-6 lg:col-span-5">
            <p className="mb-3 text-xs font-bold text-[#57534E]">
              پیشنمایش کارت گرافیکی معرفی محصول (مناسب استوری و پست)
            </p>
            {selectedProduct && (
              <div className="overflow-hidden rounded-xl border border-[#14532D]/20 bg-[#FAFAF9]">
                <div className="relative">
                  <RiceImage
                    src={selectedProduct.imageUrl}
                    alt={selectedProduct.name}
                    title={selectedProduct.name}
                    aspectClass="aspect-[4/3]"
                  />
                  <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#1C1917]/85 via-[#1C1917]/40 to-transparent p-4 text-white">
                    <p className="text-[11px] text-[#FCD34D]">
                      برداشت مستقیم {formatNumberFa(selectedProduct.harvestYear)} ·{' '}
                      {selectedProduct.region}
                    </p>
                    <p className="mt-0.5 text-lg font-bold">{selectedProduct.name}</p>
                  </div>
                </div>
                <div className="p-5">
                  <div className="grid grid-cols-2 gap-2.5 text-xs">
                    {selectedProduct.variants.map((v) => (
                      <div
                        key={v.id}
                        className="flex items-center justify-between rounded-lg border border-[#E7E5E4] bg-white px-3 py-2"
                      >
                        <span className="font-medium text-[#57534E] tabular-nums">
                          {formatNumberFa(v.weightKg)} کیلو
                        </span>
                        <span className="font-bold tabular-nums text-[#14532D]">
                          {formatToman(v.priceToman)}
                        </span>
                      </div>
                    ))}
                  </div>
                  <div className="mt-4 flex items-center justify-between border-t border-[#E7E5E4] pt-3">
                    <BrandLogo size="sm" />
                    <span className="text-[11px] font-medium text-[#D97706]">
                      ضمانت خلوص ۱۰۰٪
                    </span>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Sync Activity Log */}
      <section className="rounded-xl border border-[#E7E5E4] bg-white p-6">
        <h2 className="border-b border-[#E7E5E4] pb-3 text-base font-bold text-[#1C1917]">
          تاریخچه همگام‌سازی و انتشار در کانال‌ها
        </h2>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-right text-xs">
            <thead>
              <tr className="border-b border-[#E7E5E4] text-[#57534E]">
                <th className="pb-2.5 font-medium">کانال</th>
                <th className="pb-2.5 font-medium">عملیات</th>
                <th className="pb-2.5 font-medium">خلاصه نتیجه</th>
                <th className="pb-2.5 font-medium">وضعیت</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E7E5E4]/70">
              {(data?.logs || []).map((log) => (
                <tr key={log.id} className="hover:bg-[#FAFAF9]">
                  <td className="py-3 font-bold text-[#14532D] whitespace-nowrap">{log.channel}</td>
                  <td className="py-3 font-medium text-[#1C1917]">{log.action}</td>
                  <td className="py-3 text-[#57534E]">{log.summary}</td>
                  <td className="py-3 whitespace-nowrap font-medium">
                    {log.status === 'SUCCESS' ? (
                      <span className="text-[#14532D]">موفق</span>
                    ) : log.status === 'MANUAL_REQUIRED' ? (
                      <span className="text-[#D97706]">آماده انتشار دستی</span>
                    ) : (
                      <span className="text-red-700">نیازمند بررسی</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
