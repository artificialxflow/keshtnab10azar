import React from 'react';
import Link from 'next/link';
import { ArrowLeft, ShieldCheck, Truck, Award, Wheat } from 'lucide-react';
import { storeRepository } from '@/lib/repositories/store-repository';
import { StoreHeader } from '@/components/store/StoreHeader';
import { StoreFooter } from '@/components/store/StoreFooter';
import { ProductCatalog } from '@/components/store/ProductCatalog';
import { RiceImage } from '@/components/RiceImage';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const products = await storeRepository.listProducts();

  return (
    <div className="flex min-h-screen flex-col bg-[#FAFAF9]">
      <StoreHeader />

      <main className="flex-1">
        {/* Balanced 2-Column Editorial Hero */}
        <section className="border-b border-[#E7E5E4] bg-white">
          <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
            <div className="grid grid-cols-1 items-stretch gap-10 lg:grid-cols-12">
              <div className="flex flex-col justify-center lg:col-span-6">
                <p className="text-xs font-bold text-[#D97706]">
                  شالیزار و شالیکوبی اختصاصی کشت‌ناب · فریدونکنار، مازندران
                </p>
                <h1 className="mt-3 text-3xl font-bold leading-[1.3] text-[#1C1917] sm:text-4xl lg:text-[2.75rem] [text-wrap:balance]">
                  برنج خالص فریدونکنار، مستقیم از شالیزار تا سفره شما
                </h1>
                <p className="mt-5 max-w-xl text-base leading-8 text-[#57534E]">
                  بدون واسطه و بدون یک دانه اختلاط؛ طارم هاشمی، طارم محلی، دم‌سیاه و کشت دوم
                  برداشت امسال با سورتینگ لیزری، برگه تایید خلوص و ارسال مستقیم به سراسر کشور برای
                  خانوار و بنکداران.
                </p>

                <div className="mt-8 flex flex-wrap items-center gap-3">
                  <a
                    href="#catalog"
                    className="inline-flex items-center gap-2 rounded-lg bg-[#14532D] px-6 py-3 text-sm font-bold text-white transition-colors hover:bg-[#0F4223] whitespace-nowrap"
                  >
                    <span>مشاهده و خرید برداشت ۱۴۰۵</span>
                    <ArrowLeft className="h-4 w-4" />
                  </a>
                  <Link
                    href="/track"
                    className="inline-flex items-center gap-2 rounded-lg border border-[#E7E5E4] bg-white px-5 py-3 text-sm font-medium text-[#1C1917] transition-colors hover:border-[#14532D]/40 hover:bg-[#FAFAF9] whitespace-nowrap"
                  >
                    <span>رهگیری سفارش با کد پیگیری</span>
                  </Link>
                </div>
              </div>

              <div className="lg:col-span-6">
                <div className="h-full overflow-hidden rounded-xl border border-[#E7E5E4]">
                  <RiceImage
                    src="/images/rice/hero-paddy.jpg"
                    alt="شالیزارهای سرسبز و طلایی فریدونکنار در فصل برداشت"
                    title="شالیزارهای فریدونکنار"
                    subtitle="برداشت خالص ۱۴۰۵"
                    aspectClass="aspect-[16/10] lg:aspect-auto lg:h-full lg:min-h-[380px]"
                  />
                </div>
              </div>
            </div>

            {/* Full-Width 4-Column Quantitative Proof Strip */}
            <div className="mt-12 grid grid-cols-1 divide-y divide-[#E7E5E4] border-t border-[#E7E5E4] pt-8 sm:grid-cols-2 sm:divide-y-0 lg:grid-cols-4 lg:gap-8">
              <div className="py-3 sm:py-0">
                <div className="flex items-center gap-2 text-sm font-bold text-[#14532D]">
                  <ShieldCheck className="h-4 w-4 text-[#D97706]" />
                  <span>ضمانت خلوص ۱۰۰٪</span>
                </div>
                <p className="mt-1.5 text-xs leading-6 text-[#57534E]">
                  هر کیسه دارای کد شناسنامه پارت برداشت و ضمانت بازگشت در صورت نارضایتی از پخت.
                </p>
              </div>
              <div className="py-3 sm:py-0">
                <div className="flex items-center gap-2 text-sm font-bold text-[#14532D]">
                  <Wheat className="h-4 w-4 text-[#D97706]" />
                  <span>سورتینگ لیزری تک‌مرحله‌ای</span>
                </div>
                <p className="mt-1.5 text-xs leading-6 text-[#57534E]">
                  تبدیل مستقیم شلتوک در شالیکوبی کشت‌ناب بدون دپوی طولانی و با حفظ رطوبت استاندارد.
                </p>
              </div>
              <div className="py-3 sm:py-0">
                <div className="flex items-center gap-2 text-sm font-bold text-[#14532D]">
                  <Truck className="h-4 w-4 text-[#D97706]" />
                  <span>ارسال باربری، تیپاکس و پست</span>
                </div>
                <p className="mt-1.5 text-xs leading-6 text-[#57534E]">
                  محاسبه شفاف کرایه حمل در سبد خرید و ارسال رایگان باربری برای خریدهای عمده.
                </p>
              </div>
              <div className="py-3 sm:py-0">
                <div className="flex items-center gap-2 text-sm font-bold text-[#14532D]">
                  <Award className="h-4 w-4 text-[#D97706]" />
                  <span>فروش خرد و بنکداری</span>
                </div>
                <p className="mt-1.5 text-xs leading-6 text-[#57534E]">
                  عرضه در کیسه‌های ۵، ۱۰، ۲۰ و ۵۰ کیلویی با قیمت‌گذاری پلکانی و تسویه شفاف.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Product Catalog (SSR hydrated, zero skeleton flicker) */}
        <ProductCatalog products={products} />

        {/* Origin & Harvest Craftsmanship Section */}
        <section id="origin" className="border-t border-[#E7E5E4] bg-white py-16">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl">
              <p className="text-xs font-bold text-[#D97706]">شفافیت از شالیزار تا انبار</p>
              <h2 className="mt-1.5 text-2xl font-bold text-[#1C1917] sm:text-3xl">
                چرا برنج کشت‌ناب فریدونکنار یکدست و خوش‌عطر می‌ماند؟
              </h2>
            </div>

            <div className="mt-10 grid grid-cols-1 gap-8 md:grid-cols-3">
              <div className="border-t border-[#E7E5E4] pt-5">
                <p className="text-sm font-bold text-[#14532D]">۰۱. تفکیک کامل کشت اول و کشت دوم</p>
                <p className="mt-2.5 text-sm leading-7 text-[#57534E]">
                  هر پارت شلتوک با کد اختصاصی زمین (ازباران، سوته و شالیزارهای ساحلی) ثبت شده و
                  جداگانه خشک و نگهداری می‌شود تا هیچ اختلاطی میان ارقام صورت نگیرد.
                </p>
              </div>
              <div className="border-t border-[#E7E5E4] pt-5">
                <p className="text-sm font-bold text-[#14532D]">۰۲. تبدیل تازه در شالیکوبی اختصاصی</p>
                <p className="mt-2.5 text-sm leading-7 text-[#57534E]">
                  برخلاف بازار عمده، شلتوک تنها متناسب با سفارش‌های هفتگی سفید می‌شود تا عطر طبیعی
                  برنج تازه در کیسه حفظ شده و برنج کهنه یا خشک نشود.
                </p>
              </div>
              <div className="border-t border-[#E7E5E4] pt-5">
                <p className="text-sm font-bold text-[#14532D]">۰۳. شناسنامه پخت و رهگیری دقیق</p>
                <p className="mt-2.5 text-sm leading-7 text-[#57534E]">
                  روی هر محصول سال برداشت، منطقه کشت، امتیاز عطر و قدکشیدن درج شده و مشتری از لحظه
                  سورتینگ تا تحویل باربری می‌تواند وضعیت سفارش خود را آنلاین پیگیری کند.
                </p>
              </div>
            </div>

            {/* Adjacent Attributable Proof */}
            <div className="mt-12 grid grid-cols-1 gap-6 border-t border-[#E7E5E4] pt-10 md:grid-cols-2">
              <blockquote className="rounded-xl border border-[#E7E5E4] bg-[#FAFAF9] p-6">
                <p className="text-sm leading-7 text-[#1C1917]">
                  «پنج سال است تمام طارم هاشمی و محلی مغازه‌مان در بازار مولوی را مستقیم از شالیکوبی
                  کشت‌ناب می‌گیریم. یکدست بودن دانه و نبودن نیم‌دانه اضافی باعث شده مشتریان ثابت ما
                  هیچ‌وقت برنجشان را عوض نکنند.»
                </p>
                <footer className="mt-4 text-xs font-medium text-[#57534E]">
                  حاج مرتضی اکبری · مدیر بنکداری برنج اکبری، تهران
                </footer>
              </blockquote>
              <blockquote className="rounded-xl border border-[#E7E5E4] bg-[#FAFAF9] p-6">
                <p className="text-sm leading-7 text-[#1C1917]">
                  «برای اولین بار کشت دوم پاییزه فریدونکنار را در کیسه ۱۰ کیلویی سفارش دادم؛ موقع
                  دم‌کشیدن عطر برنج کل ساختمان را پر کرد و با کد پیگیری دقیقاً سر موعد با تیپاکس به
                  دستم رسید.»
                </p>
                <footer className="mt-4 text-xs font-medium text-[#57534E]">
                  سارا موسوی · خریدار خانگی، اصفهان
                </footer>
              </blockquote>
            </div>
          </div>
        </section>
      </main>

      <StoreFooter />
    </div>
  );
}
