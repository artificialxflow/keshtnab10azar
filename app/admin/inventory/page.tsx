'use client';

import React, { useMemo, useState } from 'react';
import { AlertTriangle, Calculator, Plus, Save, Wheat } from 'lucide-react';
import { useSwrData } from '@/hooks/use-swr-data';
import { useApp } from '@/components/providers/AppProviders';
import { invalidateCache } from '@/lib/swr-cache';
import {
  CROP_SEASON_LABELS,
  formatNumberFa,
  formatToman,
  formatWeightKg,
  INVENTORY_STAGE_LABELS,
} from '@/lib/format';
import type { CropSeason, HarvestBatchDTO, InventoryStage, ProductDTO } from '@/lib/types';

interface InventoryResponse {
  batches: HarvestBatchDTO[];
  products: ProductDTO[];
  lowStockAlerts: Array<{
    variantId: string;
    productName: string;
    sku: string;
    weightKg: number;
    stockBags: number;
    lowStockThreshold: number;
  }>;
}

export default function AdminInventoryPage() {
  const { apiFetch, notify } = useApp();
  const { data, loading, revalidate } = useSwrData<InventoryResponse>(
    'admin:inventory',
    '/api/inventory/batches'
  );

  // Filter batches
  const [stageFilter, setStageFilter] = useState<'ALL' | InventoryStage>('ALL');
  const [seasonFilter, setSeasonFilter] = useState<'ALL' | CropSeason>('ALL');

  // Milling calculator state
  const [paddyBatchId, setPaddyBatchId] = useState('');
  const [paddyInputKg, setPaddyInputKg] = useState(500);
  const [wholeRicePct, setWholeRicePct] = useState(64);
  const [nimdanePct, setNimdanePct] = useState(8);
  const [branPct, setBranPct] = useState(10);
  const [bagWeightKg, setBagWeightKg] = useState(10);
  const [millingFeeToman, setMillingFeeToman] = useState(1_250_000);
  const [millingBusy, setMillingBusy] = useState(false);

  // Add harvest batch modal/form state
  const [newProductId, setNewProductId] = useState('prod_tarom_hashemi');
  const [newStage, setNewStage] = useState<InventoryStage>('PADDY');
  const [newSeason, setNewSeason] = useState<CropSeason>('FIRST_CROP');
  const [newWeightKg, setNewWeightKg] = useState(1000);
  const [newMoisture, setNewMoisture] = useState(12.5);
  const [newNotes, setNewNotes] = useState('');
  const [addingBatch, setAddingBatch] = useState(false);

  // Variant inline edit draft
  const [variantEdits, setVariantEdits] = useState<
    Record<string, { priceToman: number; stockBags: number }>
  >({});
  const [savingVariantId, setSavingVariantId] = useState<string | null>(null);

  const paddyBatches = useMemo(
    () => (data?.batches || []).filter((b) => b.stage === 'PADDY' && b.weightKg > 0),
    [data]
  );

  const effectivePaddyId = paddyBatchId || paddyBatches[0]?.id || '';
  const selectedPaddy = paddyBatches.find((b) => b.id === effectivePaddyId);

  const calcPreview = useMemo(() => {
    const white = Math.round(paddyInputKg * (wholeRicePct / 100) * 10) / 10;
    const nimdane = Math.round(paddyInputKg * (nimdanePct / 100) * 10) / 10;
    const bran = Math.round(paddyInputKg * (branPct / 100) * 10) / 10;
    const husk = Math.max(0, Math.round((paddyInputKg - white - nimdane - bran) * 10) / 10);
    const bags = Math.floor(white / bagWeightKg);
    return { white, nimdane, bran, husk, bags };
  }, [paddyInputKg, wholeRicePct, nimdanePct, branPct, bagWeightKg]);

  const filteredBatches = useMemo(() => {
    return (data?.batches || []).filter((b) => {
      if (stageFilter !== 'ALL' && b.stage !== stageFilter) return false;
      if (seasonFilter !== 'ALL' && b.cropSeason !== seasonFilter) return false;
      return true;
    });
  }, [data, stageFilter, seasonFilter]);

  const stageTotals = useMemo(() => {
    const batches = data?.batches || [];
    return {
      PADDY: batches.filter((b) => b.stage === 'PADDY').reduce((s, b) => s + b.weightKg, 0),
      WHITE_RICE: batches
        .filter((b) => b.stage === 'WHITE_RICE')
        .reduce((s, b) => s + b.weightKg, 0),
      NIMDANE: batches.filter((b) => b.stage === 'NIMDANE').reduce((s, b) => s + b.weightKg, 0),
      BRAN: batches.filter((b) => b.stage === 'BRAN').reduce((s, b) => s + b.weightKg, 0),
    };
  }, [data]);

  async function handleRunMilling(e: React.FormEvent) {
    e.preventDefault();
    if (!effectivePaddyId) {
      notify('ابتدا یک پارت شلتوک موجود انتخاب کنید', 'error');
      return;
    }
    setMillingBusy(true);
    try {
      const res = await apiFetch('/api/inventory/milling', {
        method: 'POST',
        body: JSON.stringify({
          paddyBatchId: effectivePaddyId,
          paddyInputKg: Number(paddyInputKg),
          wholeRicePct: Number(wholeRicePct),
          nimdanePct: Number(nimdanePct),
          branPct: Number(branPct),
          bagWeightKg: Number(bagWeightKg),
          millingFeeToman: Number(millingFeeToman),
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        notify(json.error || 'خطا در ثبت تبدیل شالیکوبی', 'error');
        return;
      }
      notify(
        `تبدیل ثبت شد: ${formatWeightKg(json.result.whiteRiceKg)} برنج سفید (${formatNumberFa(
          json.result.bagsAdded
        )} کیسه ${formatNumberFa(bagWeightKg)} کیلویی) به انبار اضافه شد`
      );
      invalidateCache('admin:');
      await revalidate(true);
    } finally {
      setMillingBusy(false);
    }
  }

  async function handleAddBatch(e: React.FormEvent) {
    e.preventDefault();
    setAddingBatch(true);
    try {
      const res = await apiFetch('/api/inventory/batches', {
        method: 'POST',
        body: JSON.stringify({
          productId: newProductId,
          cropSeason: newSeason,
          harvestYear: 1405,
          stage: newStage,
          weightKg: Number(newWeightKg),
          moisturePct: Number(newMoisture),
          notes: newNotes || undefined,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        notify(json.error || 'خطا در ثبت پارت جدید', 'error');
        return;
      }
      setNewNotes('');
      notify(`پارت جدید با کد ${json.batch.batchCode} در انبار ثبت شد`);
      invalidateCache('admin:');
      await revalidate(true);
    } finally {
      setAddingBatch(false);
    }
  }

  async function handleSaveVariant(variantId: string) {
    const draft = variantEdits[variantId];
    if (!draft) return;
    setSavingVariantId(variantId);
    try {
      const res = await apiFetch('/api/products', {
        method: 'PATCH',
        body: JSON.stringify({
          variantId,
          priceToman: Number(draft.priceToman),
          stockBags: Number(draft.stockBags),
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        notify(json.error || 'ذخیره ناموفق بود', 'error');
        return;
      }
      notify('قیمت و موجودی کیسه به‌روزرسانی شد (همگام با ویترین و فید ترب)');
      invalidateCache('admin:');
      await revalidate(true);
    } finally {
      setSavingVariantId(null);
    }
  }

  if (loading && !data) {
    return <div className="py-12 text-sm text-[#57534E]">در حال بارگذاری اطلاعات انبار و شالیکوبی...</div>;
  }

  return (
    <div className="space-y-8">
      <div>
        <p className="text-xs font-bold text-[#D97706]">مدیریت انبار کشاورزی و تبدیل</p>
        <h1 className="mt-1 text-2xl font-bold text-[#1C1917]">
          انبار شلتوک (جو)، برنج سفید و ماشین‌حساب شالیکوبی
        </h1>
      </div>

      {/* Stage Totals */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-xl border border-[#E7E5E4] bg-white p-5">
          <p className="text-xs text-[#57534E]">موجودی شلتوک (جو)</p>
          <p className="mt-2 text-xl font-bold tabular-nums text-[#D97706]">
            {formatWeightKg(stageTotals.PADDY)}
          </p>
        </div>
        <div className="rounded-xl border border-[#E7E5E4] bg-white p-5">
          <p className="text-xs text-[#57534E]">برنج سفید سورت‌شده</p>
          <p className="mt-2 text-xl font-bold tabular-nums text-[#14532D]">
            {formatWeightKg(stageTotals.WHITE_RICE)}
          </p>
        </div>
        <div className="rounded-xl border border-[#E7E5E4] bg-white p-5">
          <p className="text-xs text-[#57534E]">انبار نیم‌دانه معطر</p>
          <p className="mt-2 text-xl font-bold tabular-nums text-[#1C1917]">
            {formatWeightKg(stageTotals.NIMDANE)}
          </p>
        </div>
        <div className="rounded-xl border border-[#E7E5E4] bg-white p-5">
          <p className="text-xs text-[#57534E]">سبوس آماده فروش</p>
          <p className="mt-2 text-xl font-bold tabular-nums text-[#1C1917]">
            {formatWeightKg(stageTotals.BRAN)}
          </p>
        </div>
      </div>

      {/* Milling Conversion Calculator + New Batch Form */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <form
          onSubmit={handleRunMilling}
          className="rounded-xl border border-[#E7E5E4] bg-white p-6 lg:col-span-7 space-y-5"
        >
          <div className="border-b border-[#E7E5E4] pb-4">
            <h2 className="flex items-center gap-2 text-base font-bold text-[#1C1917]">
              <Calculator className="h-5 w-5 text-[#14532D]" />
              <span>ماشین‌حساب و ثبت فرآیند تبدیل شالیکوبی</span>
            </h2>
            <p className="mt-1 text-xs text-[#57534E]">
              وزن شلتوک ورودی را مشخص کنید تا راندمان تبدیل به برنج سالم، نیم‌دانه و سبوس محاسبه
              و به‌صورت خودکار در انبار و حسابداری ثبت شود.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="mb-1.5 block text-xs font-medium text-[#1C1917]">
                انتخاب پارت شلتوک (جو) موجود
              </label>
              <select
                value={effectivePaddyId}
                onChange={(e) => setPaddyBatchId(e.target.value)}
                className="w-full rounded-lg border border-[#E7E5E4] bg-[#FAFAF9] px-3 py-2.5 text-sm text-[#1C1917] focus:border-[#14532D] focus:bg-white focus:outline-none"
              >
                {paddyBatches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.batchCode} — {b.productName} ({CROP_SEASON_LABELS[b.cropSeason]}) · موجودی:{' '}
                    {formatWeightKg(b.weightKg)}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-[#1C1917]">
                وزن شلتوک ورودی به دستگاه (کیلوگرم)
              </label>
              <input
                type="number"
                min={50}
                max={selectedPaddy?.weightKg || 10000}
                value={paddyInputKg}
                onChange={(e) => setPaddyInputKg(Number(e.target.value))}
                className="w-full rounded-lg border border-[#E7E5E4] bg-[#FAFAF9] px-3 py-2 text-sm tabular-nums text-[#1C1917]"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-[#1C1917]">
                کیسه‌گیری خودکار در وزن
              </label>
              <select
                value={bagWeightKg}
                onChange={(e) => setBagWeightKg(Number(e.target.value))}
                className="w-full rounded-lg border border-[#E7E5E4] bg-[#FAFAF9] px-3 py-2 text-sm text-[#1C1917]"
              >
                <option value={5}>کیسه ۵ کیلویی</option>
                <option value={10}>کیسه ۱۰ کیلویی</option>
                <option value={20}>کیسه ۲۰ کیلویی</option>
                <option value={50}>کیسه ۵۰ کیلویی</option>
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-[#1C1917]">
                راندمان برنج سالم (٪)
              </label>
              <input
                type="number"
                step="0.5"
                min={40}
                max={75}
                value={wholeRicePct}
                onChange={(e) => setWholeRicePct(Number(e.target.value))}
                className="w-full rounded-lg border border-[#E7E5E4] bg-[#FAFAF9] px-3 py-2 text-sm tabular-nums"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1.5 block text-xs font-medium text-[#1C1917]">
                  نیم‌دانه (٪)
                </label>
                <input
                  type="number"
                  step="0.5"
                  min={0}
                  max={20}
                  value={nimdanePct}
                  onChange={(e) => setNimdanePct(Number(e.target.value))}
                  className="w-full rounded-lg border border-[#E7E5E4] bg-[#FAFAF9] px-3 py-2 text-sm tabular-nums"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-medium text-[#1C1917]">سبوس (٪)</label>
                <input
                  type="number"
                  step="0.5"
                  min={0}
                  max={18}
                  value={branPct}
                  onChange={(e) => setBranPct(Number(e.target.value))}
                  className="w-full rounded-lg border border-[#E7E5E4] bg-[#FAFAF9] px-3 py-2 text-sm tabular-nums"
                />
              </div>
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1.5 block text-xs font-medium text-[#1C1917]">
                دستمزد شالیکوبی و بوجاری (تومان — ثبت خودکار در هزینه حسابداری)
              </label>
              <input
                type="number"
                min={0}
                step={50000}
                value={millingFeeToman}
                onChange={(e) => setMillingFeeToman(Number(e.target.value))}
                className="w-full rounded-lg border border-[#E7E5E4] bg-[#FAFAF9] px-3 py-2 text-sm tabular-nums"
              />
            </div>
          </div>

          {/* Live Calculated Output Preview */}
          <div className="grid grid-cols-2 gap-3 rounded-lg border border-[#E7E5E4] bg-[#FAFAF9] p-4 sm:grid-cols-4 text-center">
            <div>
              <p className="text-[11px] text-[#57534E]">برنج سالم خروجی</p>
              <p className="mt-1 text-sm font-bold tabular-nums text-[#14532D]">
                {formatWeightKg(calcPreview.white)}
              </p>
              <p className="text-[11px] text-[#57534E] tabular-nums">
                +{formatNumberFa(calcPreview.bags)} کیسه {formatNumberFa(bagWeightKg)} کیلویی
              </p>
            </div>
            <div>
              <p className="text-[11px] text-[#57534E]">نیم‌دانه</p>
              <p className="mt-1 text-sm font-bold tabular-nums text-[#1C1917]">
                {formatWeightKg(calcPreview.nimdane)}
              </p>
            </div>
            <div>
              <p className="text-[11px] text-[#57534E]">سبوس</p>
              <p className="mt-1 text-sm font-bold tabular-nums text-[#1C1917]">
                {formatWeightKg(calcPreview.bran)}
              </p>
            </div>
            <div>
              <p className="text-[11px] text-[#57534E]">پوسته شلتوک (افت)</p>
              <p className="mt-1 text-sm font-bold tabular-nums text-[#57534E]">
                {formatWeightKg(calcPreview.husk)}
              </p>
            </div>
          </div>

          <button
            type="submit"
            disabled={millingBusy || paddyBatches.length === 0}
            className="w-full rounded-lg bg-[#14532D] py-3 text-sm font-bold text-white hover:bg-[#0F4223] disabled:opacity-50 cursor-pointer"
          >
            {millingBusy
              ? 'در حال ثبت تبدیل و به‌روزرسانی انبار...'
              : 'اجرا و ثبت تبدیل شالیکوبی در انبار'}
          </button>
        </form>

        {/* Add New Harvest Batch */}
        <form
          onSubmit={handleAddBatch}
          className="rounded-xl border border-[#E7E5E4] bg-white p-6 lg:col-span-5 space-y-4"
        >
          <div className="border-b border-[#E7E5E4] pb-4">
            <h2 className="flex items-center gap-2 text-base font-bold text-[#1C1917]">
              <Plus className="h-5 w-5 text-[#D97706]" />
              <span>ورود پارت جدید به انبار</span>
            </h2>
            <p className="mt-1 text-xs text-[#57534E]">
              ثبت برداشت جدید شلتوک از شالیزار یا ورود برنج سفید به تفکیک کشت اول و دوم.
            </p>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-[#1C1917]">رقم برنج</label>
            <select
              value={newProductId}
              onChange={(e) => setNewProductId(e.target.value)}
              className="w-full rounded-lg border border-[#E7E5E4] bg-[#FAFAF9] px-3 py-2 text-sm"
            >
              {(data?.products || []).map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-[#1C1917]">نوع انبار</label>
              <select
                value={newStage}
                onChange={(e) => setNewStage(e.target.value as InventoryStage)}
                className="w-full rounded-lg border border-[#E7E5E4] bg-[#FAFAF9] px-3 py-2 text-sm"
              >
                <option value="PADDY">شلتوک (جو)</option>
                <option value="WHITE_RICE">برنج سفید</option>
                <option value="NIMDANE">نیم‌دانه</option>
                <option value="BRAN">سبوس</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-[#1C1917]">فصل کشت</label>
              <select
                value={newSeason}
                onChange={(e) => setNewSeason(e.target.value as CropSeason)}
                className="w-full rounded-lg border border-[#E7E5E4] bg-[#FAFAF9] px-3 py-2 text-sm"
              >
                <option value="FIRST_CROP">کشت اول</option>
                <option value="SECOND_CROP">کشت دوم</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-[#1C1917]">وزن (کیلوگرم)</label>
              <input
                type="number"
                min={10}
                value={newWeightKg}
                onChange={(e) => setNewWeightKg(Number(e.target.value))}
                className="w-full rounded-lg border border-[#E7E5E4] bg-[#FAFAF9] px-3 py-2 text-sm tabular-nums"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-[#1C1917]">رطوبت (٪)</label>
              <input
                type="number"
                step="0.1"
                value={newMoisture}
                onChange={(e) => setNewMoisture(Number(e.target.value))}
                className="w-full rounded-lg border border-[#E7E5E4] bg-[#FAFAF9] px-3 py-2 text-sm tabular-nums"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-[#1C1917]">
              توضیحات زمین / خشک‌کن
            </label>
            <input
              value={newNotes}
              onChange={(e) => setNewNotes(e.target.value)}
              placeholder="مثلاً: زمین غربی ازباران، خشک‌کن شماره ۲"
              className="w-full rounded-lg border border-[#E7E5E4] bg-[#FAFAF9] px-3 py-2 text-sm"
            />
          </div>

          <button
            type="submit"
            disabled={addingBatch}
            className="w-full rounded-lg border border-[#14532D] bg-white py-2.5 text-sm font-bold text-[#14532D] hover:bg-[#14532D] hover:text-white transition-colors cursor-pointer"
          >
            {addingBatch ? 'در حال ثبت...' : 'ثبت ورود پارت به انبار'}
          </button>
        </form>
      </div>

      {/* Harvest Batches Table */}
      <section className="rounded-xl border border-[#E7E5E4] bg-white p-6">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E7E5E4] pb-4">
          <h2 className="flex items-center gap-2 text-base font-bold text-[#1C1917]">
            <Wheat className="h-4 w-4 text-[#14532D]" />
            <span>دفتر موجودی پارت‌های انبار (تفکیک شلتوک و برنج سفید)</span>
          </h2>
          <div className="flex flex-wrap gap-2">
            <select
              value={stageFilter}
              onChange={(e) => setStageFilter(e.target.value as 'ALL' | InventoryStage)}
              className="rounded-lg border border-[#E7E5E4] bg-[#FAFAF9] px-3 py-1.5 text-xs"
            >
              <option value="ALL">همه مراحل انبار</option>
              <option value="PADDY">فقط شلتوک (جو)</option>
              <option value="WHITE_RICE">فقط برنج سفید</option>
              <option value="NIMDANE">فقط نیم‌دانه</option>
              <option value="BRAN">فقط سبوس</option>
            </select>
            <select
              value={seasonFilter}
              onChange={(e) => setSeasonFilter(e.target.value as 'ALL' | CropSeason)}
              className="rounded-lg border border-[#E7E5E4] bg-[#FAFAF9] px-3 py-1.5 text-xs"
            >
              <option value="ALL">کشت اول و دوم</option>
              <option value="FIRST_CROP">فقط کشت اول</option>
              <option value="SECOND_CROP">فقط کشت دوم</option>
            </select>
          </div>
        </div>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-right text-sm">
            <thead>
              <tr className="border-b border-[#E7E5E4] text-xs text-[#57534E]">
                <th className="pb-2.5 font-medium">کد پارت</th>
                <th className="pb-2.5 font-medium">رقم برنج</th>
                <th className="pb-2.5 font-medium">مرحله انبار</th>
                <th className="pb-2.5 font-medium">فصل برداشت</th>
                <th className="pb-2.5 font-medium">وزن موجود</th>
                <th className="pb-2.5 font-medium">راندمان / توضیحات</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E7E5E4]/70">
              {filteredBatches.map((b) => (
                <tr key={b.id} className="hover:bg-[#FAFAF9]">
                  <td className="py-3 font-mono text-xs font-bold text-[#14532D]">{b.batchCode}</td>
                  <td className="py-3 font-medium text-[#1C1917]">{b.productName}</td>
                  <td className="py-3 text-xs font-medium text-[#1C1917]">
                    {INVENTORY_STAGE_LABELS[b.stage]}
                  </td>
                  <td className="py-3 text-xs text-[#57534E]">
                    {CROP_SEASON_LABELS[b.cropSeason]} · {formatNumberFa(b.harvestYear)}
                  </td>
                  <td className="py-3 font-bold tabular-nums text-[#1C1917]">
                    {formatWeightKg(b.weightKg)}
                  </td>
                  <td className="py-3 text-xs text-[#57534E]">
                    {b.millingYieldPct
                      ? `راندمان سالم ${formatNumberFa(b.millingYieldPct)}٪ · `
                      : ''}
                    {b.notes || '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Packaged Bags Price & Stock Management */}
      <section className="rounded-xl border border-[#E7E5E4] bg-white p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E7E5E4] pb-4">
          <div>
            <h2 className="text-base font-bold text-[#1C1917]">
              مدیریت قیمت روز و موجودی کیسه‌های آماده فروش
            </h2>
            <p className="mt-1 text-xs text-[#57534E]">
              تغییرات قیمت و موجودی بلافاصله در ویترین فروشگاه و فید ترب (`/api/feeds/torob`) اعمال
              می‌شود.
            </p>
          </div>
          {(data?.lowStockAlerts.length || 0) > 0 && (
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#D97706]">
              <AlertTriangle className="h-4 w-4" />
              {formatNumberFa(data?.lowStockAlerts.length || 0)} تنوع در آستانه اتمام موجودی
            </span>
          )}
        </div>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-right text-sm">
            <thead>
              <tr className="border-b border-[#E7E5E4] text-xs text-[#57534E]">
                <th className="pb-2.5 font-medium">محصول و وزن کیسه</th>
                <th className="pb-2.5 font-medium">کد SKU</th>
                <th className="pb-2.5 font-medium">قیمت مصرف‌کننده (تومان)</th>
                <th className="pb-2.5 font-medium">موجودی (کیسه)</th>
                <th className="pb-2.5 font-medium">وضعیت</th>
                <th className="pb-2.5 font-medium">عملیات</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E7E5E4]/70">
              {(data?.products || []).flatMap((p) =>
                p.variants.map((v) => {
                  const draft = variantEdits[v.id] || {
                    priceToman: v.priceToman,
                    stockBags: v.stockBags,
                  };
                  const isDirty =
                    draft.priceToman !== v.priceToman || draft.stockBags !== v.stockBags;
                  const low = draft.stockBags <= v.lowStockThreshold;
                  return (
                    <tr key={v.id} className="hover:bg-[#FAFAF9]">
                      <td className="py-2.5">
                        <span className="font-medium text-[#1C1917]">{p.name}</span>
                        <span className="ms-2 text-xs text-[#57534E] tabular-nums">
                          ({formatNumberFa(v.weightKg)} کیلو)
                        </span>
                      </td>
                      <td className="py-2.5 font-mono text-xs text-[#57534E]">{v.sku}</td>
                      <td className="py-2.5">
                        <input
                          type="number"
                          step={10000}
                          value={draft.priceToman}
                          onChange={(e) =>
                            setVariantEdits((prev) => ({
                              ...prev,
                              [v.id]: { ...draft, priceToman: Number(e.target.value) },
                            }))
                          }
                          className="w-36 rounded border border-[#E7E5E4] bg-[#FAFAF9] px-2.5 py-1 text-xs tabular-nums focus:border-[#14532D] focus:bg-white focus:outline-none"
                        />
                      </td>
                      <td className="py-2.5">
                        <input
                          type="number"
                          min={0}
                          value={draft.stockBags}
                          onChange={(e) =>
                            setVariantEdits((prev) => ({
                              ...prev,
                              [v.id]: { ...draft, stockBags: Number(e.target.value) },
                            }))
                          }
                          className="w-20 rounded border border-[#E7E5E4] bg-[#FAFAF9] px-2.5 py-1 text-xs tabular-nums focus:border-[#14532D] focus:bg-white focus:outline-none"
                        />
                      </td>
                      <td className="py-2.5 text-xs">
                        {low ? (
                          <span className="font-bold text-[#D97706]">کمبود موجودی</span>
                        ) : (
                          <span className="text-[#14532D]">مطلوب</span>
                        )}
                      </td>
                      <td className="py-2.5">
                        <button
                          type="button"
                          disabled={!isDirty || savingVariantId === v.id}
                          onClick={() => handleSaveVariant(v.id)}
                          className="inline-flex items-center gap-1 rounded-md bg-[#14532D] px-3 py-1.5 text-xs font-medium text-white disabled:bg-stone-200 disabled:text-stone-500 cursor-pointer"
                        >
                          <Save className="h-3.5 w-3.5" />
                          <span>{savingVariantId === v.id ? '...' : 'ذخیره'}</span>
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
