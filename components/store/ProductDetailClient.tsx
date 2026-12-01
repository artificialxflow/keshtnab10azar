'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  CheckCircle2,
  MapPin,
  Minus,
  Plus,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Scale,
} from 'lucide-react';
import type { ProductDTO } from '@/lib/types';
import { CROP_SEASON_LABELS, formatNumberFa, formatToman } from '@/lib/format';
import { useApp } from '@/components/providers/AppProviders';
import { RiceImage } from '@/components/RiceImage';

export function ProductDetailClient({
  product,
  initialWeight,
}: {
  product: ProductDTO;
  initialWeight?: number;
}) {
  const { addToCart } = useApp();
  const initialVariant =
    product.variants.find((v) => v.weightKg === initialWeight) ||
    product.variants.find((v) => v.weightKg === 10) ||
    product.variants[0];

  const [selectedVariantId, setSelectedVariantId] = useState(initialVariant?.id || '');
  const [quantity, setQuantity] = useState(1);

  const activeVariant =
    product.variants.find((v) => v.id === selectedVariantId) || product.variants[0];
  const isOutOfStock = !activeVariant || activeVariant.stockBags <= 0;

  const perKgRetail = activeVariant
    ? Math.round(activeVariant.priceToman / activeVariant.weightKg)
    : 0;
  const perKgWholesale = activeVariant
    ? Math.round(activeVariant.wholesalePrice / activeVariant.weightKg)
    : 0;

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-6 flex items-center gap-2 text-xs text-[#57534E]">
        <Link href="/" className="inline-flex items-center gap-1 hover:text-[#14532D]">
          <ArrowRight className="h-3.5 w-3.5" />
          <span>بازگشت به فروشگاه</span>
        </Link>
        <span>/</span>
        <span>ارقام برنج فریدونکنار</span>
        <span>/</span>
        <span className="text-[#1C1917] font-medium">{product.name}</span>
      </div>

      <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
        {/* Image & Identity Certificate */}
        <div className="lg:col-span-6 space-y-6">
          <div className="overflow-hidden rounded-xl border border-[#E7E5E4] bg-white">
            <RiceImage
              src={product.imageUrl}
              alt={product.name}
              title={product.name}
              subtitle={product.region}
              aspectClass="aspect-[4/3]"
            />
          </div>

          {/* Product Identity Certificate (شناسنامه اصالت محصول) */}
          <div className="rounded-xl border border-[#E7E5E4] bg-white p-6">
            <div className="flex items-center justify-between border-b border-[#E7E5E4] pb-4">
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-5 w-5 text-[#14532D]" />
                <h2 className="text-base font-bold text-[#1C1917]">شناسنامه اصالت و کیفیت محصول</h2>
              </div>
              <span className="text-xs font-mono text-[#57534E]">{product.purityCode}</span>
            </div>

            <dl className="mt-4 grid grid-cols-1 gap-4 text-sm sm:grid-cols-2">
              <div className="border-b border-[#E7E5E4]/60 pb-3">
                <dt className="text-xs text-[#57534E]">سال و فصل برداشت</dt>
                <dd className="mt-1 font-bold text-[#1C1917] tabular-nums">
                  {formatNumberFa(product.harvestYear)} · {CROP_SEASON_LABELS[product.cropSeason]}
                </dd>
              </div>
              <div className="border-b border-[#E7E5E4]/60 pb-3">
                <dt className="text-xs text-[#57534E]">منطقه کشت دقیق</dt>
                <dd className="mt-1 flex items-center gap-1 font-bold text-[#1C1917]">
                  <MapPin className="h-3.5 w-3.5 text-[#D97706] shrink-0" />
                  <span>{product.region}</span>
                </dd>
              </div>
              <div className="border-b border-[#E7E5E4]/60 pb-3">
                <dt className="text-xs text-[#57534E]">میزان عطر طبیعی</dt>
                <dd className="mt-1.5 flex items-center gap-2">
                  <div className="h-2 flex-1 overflow-hidden rounded-full bg-[#F5F4F0]">
                    <div
                      className="h-full bg-[#14532D]"
                      style={{ width: `${(product.aromaScore / 5) * 100}%` }}
                    />
                  </div>
                  <span className="text-xs font-bold tabular-nums text-[#14532D]">
                    {formatNumberFa(product.aromaScore)} / ۵
                  </span>
                </dd>
              </div>
              <div className="border-b border-[#E7E5E4]/60 pb-3">
                <dt className="text-xs text-[#57534E]">میزان رِی و قدکشیدن</dt>
                <dd className="mt-1.5 flex items-center gap-2">
                  <div className="h-2 flex-1 overflow-hidden rounded-full bg-[#F5F4F0]">
                    <div
                      className="h-full bg-[#D97706]"
                      style={{ width: `${(product.elongationScore / 5) * 100}%` }}
                    />
                  </div>
                  <span className="text-xs font-bold tabular-nums text-[#D97706]">
                    {formatNumberFa(product.elongationScore)} / ۵
                  </span>
                </dd>
              </div>
            </dl>

            <div className="mt-4 space-y-2.5 text-xs leading-6 text-[#57534E]">
              <p className="flex items-start gap-2 text-[#1C1917]">
                <Sparkles className="mt-1 h-4 w-4 shrink-0 text-[#D97706]" />
                <span>
                  <strong className="font-bold">کیفیت پخت: </strong>
                  {product.cookingQuality}
                </span>
              </p>
              <p className="flex items-start gap-2 text-[#14532D]">
                <CheckCircle2 className="mt-1 h-4 w-4 shrink-0" />
                <span>
                  <strong className="font-bold">برگه تایید خلوص: </strong>
                  {product.purityCertificate}
                </span>
              </p>
            </div>
          </div>
        </div>

        {/* Contiguous Sticky Purchase Module */}
        <div className="lg:col-span-6">
          <div className="sticky top-24 rounded-xl border border-[#E7E5E4] bg-white p-6 sm:p-8">
            <p className="text-xs font-medium text-[#D97706]">
              {CROP_SEASON_LABELS[product.cropSeason]} · برداشت {formatNumberFa(product.harvestYear)}
            </p>
            <h1 className="mt-2 text-2xl font-bold text-[#1C1917] sm:text-3xl">{product.name}</h1>
            <p className="mt-3 text-sm leading-7 text-[#57534E]">{product.description}</p>

            {/* Weight Selector */}
            <div className="mt-6 border-t border-[#E7E5E4] pt-6">
              <div className="flex items-center justify-between">
                <span className="text-sm font-bold text-[#1C1917]">انتخاب وزن بسته‌بندی</span>
                <span className="text-xs text-[#57534E] tabular-nums">
                  کد کالا: {activeVariant?.sku}
                </span>
              </div>

              <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
                {product.variants.map((variant) => {
                  const selected = variant.id === activeVariant?.id;
                  return (
                    <button
                      key={variant.id}
                      type="button"
                      onClick={() => {
                        setSelectedVariantId(variant.id);
                        setQuantity(1);
                      }}
                      className={`flex flex-col items-center rounded-lg border px-3 py-3 text-center transition-colors cursor-pointer ${
                        selected
                          ? 'border-[#14532D] bg-[#14532D] text-white'
                          : 'border-[#E7E5E4] bg-[#FAFAF9] text-[#1C1917] hover:border-[#14532D]/40'
                      }`}
                    >
                      <span className="text-sm font-bold tabular-nums">
                        {formatNumberFa(variant.weightKg)} کیلوگرم
                      </span>
                      <span
                        className={`mt-1 text-xs tabular-nums ${
                          selected ? 'text-white/85' : 'text-[#57534E]'
                        }`}
                      >
                        {formatToman(variant.priceToman)}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Price & Wholesale Comparison */}
            {activeVariant && (
              <div className="mt-6 rounded-lg border border-[#E7E5E4] bg-[#FAFAF9] p-4">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <div>
                    <span className="text-xs text-[#57534E]">قیمت هر کیسه</span>
                    <p className="mt-0.5 text-2xl font-bold tabular-nums text-[#14532D]">
                      {formatToman(activeVariant.priceToman)}
                    </p>
                  </div>
                  <div className="text-end text-xs text-[#57534E] tabular-nums">
                    <p>نرخ هر کیلو (خرد): {formatToman(perKgRetail)}</p>
                    <p className="mt-1 text-[#D97706] font-medium">
                      نرخ بنکداری (بالای ۱۰۰ کیلو): {formatToman(perKgWholesale)} / کیلو
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* Quantity & Add to Cart */}
            <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center">
              <div className="inline-flex items-center justify-between rounded-lg border border-[#E7E5E4] bg-white px-2 py-1.5 sm:w-36">
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  className="flex h-8 w-8 items-center justify-center rounded text-[#1C1917] hover:bg-[#FAFAF9] cursor-pointer"
                  aria-label="کاهش تعداد کیسه"
                >
                  <Minus className="h-4 w-4" />
                </button>
                <span className="text-sm font-bold tabular-nums">
                  {formatNumberFa(quantity)} کیسه
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setQuantity((q) => Math.min(activeVariant?.stockBags || 1, q + 1))
                  }
                  className="flex h-8 w-8 items-center justify-center rounded text-[#1C1917] hover:bg-[#FAFAF9] cursor-pointer"
                  aria-label="افزایش تعداد کیسه"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>

              <button
                type="button"
                disabled={isOutOfStock}
                onClick={() => {
                  if (!activeVariant) return;
                  addToCart(
                    {
                      variantId: activeVariant.id,
                      productId: product.id,
                      slug: product.slug,
                      productName: product.name,
                      imageUrl: product.imageUrl,
                      weightKg: activeVariant.weightKg,
                      unitPrice: activeVariant.priceToman,
                      maxStock: activeVariant.stockBags,
                    },
                    quantity
                  );
                }}
                className="flex flex-1 items-center justify-center gap-2 rounded-lg bg-[#14532D] px-6 py-3.5 text-sm font-bold text-white transition-colors hover:bg-[#0F4223] disabled:bg-stone-300 cursor-pointer"
              >
                <ShoppingBag className="h-4 w-4" />
                <span>
                  {isOutOfStock
                    ? 'فعلاً ناموجود در انبار'
                    : `افزودن به سبد خرید (${formatToman(activeVariant.priceToman * quantity)})`}
                </span>
              </button>
            </div>

            <div className="mt-5 flex items-center justify-between text-xs text-[#57534E]">
              <span className="inline-flex items-center gap-1.5">
                <Scale className="h-4 w-4 text-[#14532D]" />
                وزن انتخابی: {formatNumberFa((activeVariant?.weightKg || 0) * quantity)} کیلوگرم
              </span>
              <span className="tabular-nums">
                موجودی انبار شالیکوبی: {formatNumberFa(activeVariant?.stockBags || 0)} کیسه آماده ارسال
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
