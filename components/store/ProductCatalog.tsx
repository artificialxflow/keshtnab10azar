'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { ShoppingBag, ShieldCheck, ArrowUpLeft } from 'lucide-react';
import type { ProductDTO } from '@/lib/types';
import { CROP_SEASON_LABELS, formatNumberFa, formatToman } from '@/lib/format';
import { useApp } from '@/components/providers/AppProviders';
import { RiceImage } from '@/components/RiceImage';

type FilterTab = 'ALL' | 'FIRST_CROP' | 'SECOND_CROP' | 'ECONOMY';

function ProductCard({ product }: { product: ProductDTO }) {
  const { addToCart } = useApp();
  // Default to 10kg bag if available
  const defaultVariant =
    product.variants.find((v) => v.weightKg === 10) || product.variants[0];
  const [selectedVariantId, setSelectedVariantId] = useState(defaultVariant?.id || '');

  const activeVariant =
    product.variants.find((v) => v.id === selectedVariantId) || product.variants[0];

  const perKgPrice = activeVariant
    ? Math.round(activeVariant.priceToman / activeVariant.weightKg)
    : 0;
  const isOutOfStock = !activeVariant || activeVariant.stockBags <= 0;
  const isLowStock =
    activeVariant &&
    activeVariant.stockBags > 0 &&
    activeVariant.stockBags <= activeVariant.lowStockThreshold;

  return (
    <article className="group flex flex-col overflow-hidden rounded-xl border border-[#E7E5E4] bg-white transition-all duration-200 hover:-translate-y-0.5 hover:border-[#14532D]/35">
      <Link href={`/products/${product.slug}`} className="block overflow-hidden">
        <RiceImage
          src={product.imageUrl}
          alt={product.name}
          title={product.name}
          subtitle={product.region}
          aspectClass="aspect-[4/3]"
        />
      </Link>

      <div className="flex flex-1 flex-col p-5">
        {/* Clean unboxed metadata with typographic separators */}
        <div className="flex flex-wrap items-center gap-1.5 text-xs text-[#57534E]">
          <span>{CROP_SEASON_LABELS[product.cropSeason]}</span>
          <span aria-hidden="true">·</span>
          <span className="tabular-nums">برداشت {formatNumberFa(product.harvestYear)}</span>
          <span aria-hidden="true">·</span>
          <span className="tabular-nums text-[#D97706] font-medium">
            عطر {formatNumberFa(product.aromaScore)} از ۵
          </span>
        </div>

        <Link
          href={`/products/${product.slug}`}
          className="mt-2 text-base font-bold text-[#1C1917] transition-colors hover:text-[#14532D] leading-snug"
        >
          {product.name}
        </Link>
        <p className="mt-1 line-clamp-2 text-xs leading-6 text-[#57534E]">{product.subtitle}</p>

        {/* Purity note */}
        <div className="mt-3 flex items-center gap-1.5 text-xs text-[#14532D]">
          <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
          <span className="truncate">{product.region}</span>
        </div>

        {/* Weight Segmented Control */}
        <div className="mt-4">
          <div className="mb-1.5 flex items-center justify-between text-xs text-[#57534E]">
            <span>انتخاب وزن کیسه</span>
            <span className="tabular-nums">
              کیلویی {formatToman(perKgPrice)}
            </span>
          </div>
          <div className="grid grid-cols-4 gap-1.5 rounded-lg border border-[#E7E5E4] bg-[#FAFAF9] p-1">
            {product.variants.map((variant) => {
              const selected = variant.id === activeVariant?.id;
              return (
                <button
                  key={variant.id}
                  type="button"
                  onClick={() => setSelectedVariantId(variant.id)}
                  className={`rounded-md py-1.5 text-xs font-medium tabular-nums transition-colors whitespace-nowrap cursor-pointer ${
                    selected
                      ? 'bg-[#14532D] text-white'
                      : 'text-[#57534E] hover:bg-white hover:text-[#1C1917]'
                  }`}
                >
                  {formatNumberFa(variant.weightKg)} کیلو
                </button>
              );
            })}
          </div>
        </div>

        {/* Price & Stock Row */}
        <div className="mt-5 flex items-end justify-between border-t border-[#E7E5E4] pt-4">
          <div>
            <p className="text-xs text-[#57534E]">قیمت مصرف‌کننده</p>
            <p className="mt-0.5 text-base font-bold tabular-nums text-[#1C1917]">
              {activeVariant ? formatToman(activeVariant.priceToman) : '—'}
            </p>
          </div>
          <div className="text-end text-xs">
            {isOutOfStock ? (
              <span className="font-medium text-red-700">ناموجود در انبار</span>
            ) : isLowStock ? (
              <span className="font-medium text-[#D97706] tabular-nums">
                فقط {formatNumberFa(activeVariant.stockBags)} کیسه مانده
              </span>
            ) : (
              <span className="font-medium text-[#14532D] tabular-nums">
                موجود ({formatNumberFa(activeVariant.stockBags)} کیسه)
              </span>
            )}
          </div>
        </div>

        {/* Actions */}
        <div className="mt-4 flex items-center gap-2">
          <button
            type="button"
            disabled={isOutOfStock}
            onClick={() => {
              if (!activeVariant) return;
              addToCart({
                variantId: activeVariant.id,
                productId: product.id,
                slug: product.slug,
                productName: product.name,
                imageUrl: product.imageUrl,
                weightKg: activeVariant.weightKg,
                unitPrice: activeVariant.priceToman,
                maxStock: activeVariant.stockBags,
              });
            }}
            className="flex flex-1 items-center justify-center gap-2 rounded-lg bg-[#14532D] px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#0F4223] disabled:cursor-not-allowed disabled:bg-stone-300 cursor-pointer whitespace-nowrap"
          >
            <ShoppingBag className="h-4 w-4 shrink-0" />
            <span>افزودن به سبد</span>
          </button>

          <Link
            href={`/products/${product.slug}`}
            className="inline-flex items-center justify-center gap-1 rounded-lg border border-[#E7E5E4] px-3 py-2.5 text-xs font-medium text-[#1C1917] transition-colors hover:border-[#14532D]/40 hover:bg-[#FAFAF9] whitespace-nowrap shrink-0"
            title="مشاهده شناسنامه کامل محصول"
          >
            <span>شناسنامه</span>
            <ArrowUpLeft className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>
    </article>
  );
}

export function ProductCatalog({ products }: { products: ProductDTO[] }) {
  const [filter, setFilter] = useState<FilterTab>('ALL');

  const filteredProducts = useMemo(() => {
    if (filter === 'ALL') return products;
    if (filter === 'FIRST_CROP') {
      return products.filter(
        (p) => p.cropSeason === 'FIRST_CROP' && !p.slug.includes('nimdane') && !p.slug.includes('sarlashe')
      );
    }
    if (filter === 'SECOND_CROP') {
      return products.filter((p) => p.cropSeason === 'SECOND_CROP');
    }
    return products.filter((p) => p.slug.includes('nimdane') || p.slug.includes('sarlashe'));
  }, [products, filter]);

  const tabs: Array<{ key: FilterTab; label: string }> = [
    { key: 'ALL', label: 'همه ارقام فریدونکنار' },
    { key: 'FIRST_CROP', label: 'ارقام مجلسی کشت اول' },
    { key: 'SECOND_CROP', label: 'کشت دوم پاییزه' },
    { key: 'ECONOMY', label: 'سرلاشه و نیم‌دانه' },
  ];

  return (
    <section id="catalog" className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
      <div className="flex flex-col justify-between gap-5 border-b border-[#E7E5E4] pb-6 md:flex-row md:items-end">
        <div>
          <p className="text-xs font-medium text-[#D97706]">محصول تازه شالیکوبی ۱۴۰۵</p>
          <h2 className="mt-1.5 text-2xl font-bold text-[#1C1917] sm:text-3xl">
            ارقام اصیل برنج فریدونکنار
          </h2>
          <p className="mt-2 max-w-2xl text-sm text-[#57534E]">
            وزن کیسه (۵، ۱۰، ۲۰ یا ۵۰ کیلویی) را مستقیماً روی هر محصول انتخاب کنید؛ برای خرید
            عمده و بنکداری تخفیف پلکانی روی کیسه‌های ۲۰ و ۵۰ کیلویی اعمال شده است.
          </p>
        </div>

        {/* Interactive Filter Tabs */}
        <div className="inline-flex flex-wrap items-center gap-1 rounded-lg border border-[#E7E5E4] bg-white p-1">
          {tabs.map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setFilter(tab.key)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                filter === tab.key
                  ? 'bg-[#14532D] text-white'
                  : 'text-[#57534E] hover:bg-[#FAFAF9] hover:text-[#1C1917]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-8 grid grid-cols-1 gap-7 md:grid-cols-2 lg:grid-cols-3">
        {filteredProducts.map((product) => (
          <ProductCard key={product.id} product={product} />
        ))}
      </div>
    </section>
  );
}
