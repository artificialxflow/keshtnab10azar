import React from 'react';
import Link from 'next/link';
import { BrandLogo } from '@/components/BrandLogo';

export function StoreFooter() {
  return (
    <footer className="mt-20 border-t border-[#E7E5E4] bg-white">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-4">
          <div className="md:col-span-2">
            <BrandLogo size="md" />
            <p className="mt-4 max-w-md text-sm leading-7 text-[#57534E]">
              عرضه مستقیم و بی‌واسطه برنج اصیل شالیزارهای فریدونکنار؛ سورت لیزری‌شده در شالیکوبی
              اختصاصی با ضمانت کامل خلوص و ارسال مستقیم به سراسر کشور برای مصرف خانوار و بنکداران.
            </p>
            <p className="mt-3 text-xs text-[#57534E]">
              نشانی شالیکوبی: مازندران، فریدونکنار، جاده ازباران، مجتمع کشت‌ناب · پشتیبانی: ۰۱۱-۳۵۶۵۴۳۲۱
            </p>
          </div>

          <div>
            <h3 className="text-sm font-bold text-[#1C1917]">دسترسی سریع</h3>
            <ul className="mt-3 space-y-2.5 text-sm text-[#57534E]">
              <li>
                <Link href="/#catalog" className="hover:text-[#14532D] transition-colors">
                  خرید ارقام برنج ۱۴۰۵
                </Link>
              </li>
              <li>
                <Link href="/track" className="hover:text-[#14532D] transition-colors">
                  رهگیری لحظه‌ای سفارش
                </Link>
              </li>
              <li>
                <Link href="/checkout" className="hover:text-[#14532D] transition-colors">
                  تکمیل خرید و محاسبه کرایه
                </Link>
              </li>
              <li>
                <Link href="/auth" className="hover:text-[#14532D] transition-colors">
                  ورود سریع با موبایل
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-bold text-[#1C1917]">سامانه شالیکوبی و فروشندگان</h3>
            <ul className="mt-3 space-y-2.5 text-sm text-[#57534E]">
              <li>
                <Link href="/admin" className="hover:text-[#14532D] transition-colors">
                  داشبورد مدیریت شالیکوبی
                </Link>
              </li>
              <li>
                <Link href="/admin/inventory" className="hover:text-[#14532D] transition-colors">
                  انبار شلتوک و ماشین‌حساب تبدیل
                </Link>
              </li>
              <li>
                <Link href="/admin/accounting" className="hover:text-[#14532D] transition-colors">
                  حسابداری و دفتر بنکداران
                </Link>
              </li>
              <li>
                <Link href="/api/feeds/torob" target="_blank" className="hover:text-[#14532D] transition-colors">
                  فید استاندارد ترب (JSON)
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-3 border-t border-[#E7E5E4] pt-6 text-xs text-[#57534E] sm:flex-row">
          <p>© ۱۴۰۵ کشت‌ناب فریدونکنار — تمامی حقوق محفوظ است.</p>
          <p className="font-medium text-[#1C1917]">
            طراحی و توسعه اختصاصی توسط ابرلاین (09214843361)
          </p>
        </div>
      </div>
    </footer>
  );
}
