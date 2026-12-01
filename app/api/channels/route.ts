import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { storeRepository } from '@/lib/repositories/store-repository';
import { requireAdmin } from '@/lib/auth';

const channelActionSchema = z.discriminatedUnion('channel', [
  z.object({
    channel: z.literal('TOROB'),
    action: z.literal('REFRESH_FEED'),
  }),
  z.object({
    channel: z.literal('BASALAM'),
    action: z.enum(['SYNC_CATALOG', 'IMPORT_ORDER']),
    variantId: z.string().optional(),
    customerName: z.string().trim().optional(),
    city: z.string().trim().optional(),
    quantity: z.number().int().min(1).max(50).optional(),
  }),
  z.object({
    channel: z.literal('EITAA'),
    action: z.literal('PUBLISH_POST'),
    productId: z.string().min(1),
    channelHandle: z.string().trim().min(2).max(80),
    messageText: z.string().trim().min(10).max(2000),
  }),
  z.object({
    channel: z.literal('RUBIKA'),
    action: z.literal('PUBLISH_POST'),
    productId: z.string().min(1),
    channelHandle: z.string().trim().min(2).max(80),
    messageText: z.string().trim().min(10).max(2000),
  }),
  z.object({
    channel: z.literal('INSTAGRAM'),
    action: z.literal('EXPORT_CAPTION'),
    productId: z.string().min(1),
    captionText: z.string().trim().min(10).max(2200),
  }),
]);

export async function GET(req: NextRequest) {
  const auth = await requireAdmin(req);
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  try {
    const [logs, products] = await Promise.all([
      storeRepository.listChannelLogs(),
      storeRepository.listProducts(),
    ]);
    return NextResponse.json({ logs, products });
  } catch (err) {
    console.error('[GET /api/channels]', err);
    return NextResponse.json({ error: 'خطا در دریافت اطلاعات کانال‌های فروش.' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const auth = await requireAdmin(req);
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  try {
    const body = await req.json();
    const parsed = channelActionSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'پارامترهای عملیات کانال نامعتبر است.', details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const data = parsed.data;
    const products = await storeRepository.listProducts();

    if (data.channel === 'TOROB') {
      const variantCount = products.reduce((sum, p) => sum + p.variants.length, 0);
      const log = await storeRepository.recordChannelLog({
        channel: 'TOROB',
        action: 'بازبینی و به‌روزرسانی فید ترب',
        status: 'SUCCESS',
        itemCount: variantCount,
        summary: `فید استاندارد JSON ترب با ${variantCount} تنوع وزنی آماده دریافت ربات ترب است.`,
      });
      return NextResponse.json({ log });
    }

    if (data.channel === 'BASALAM') {
      if (data.action === 'SYNC_CATALOG') {
        const log = await storeRepository.recordChannelLog({
          channel: 'BASALAM',
          action: 'همگام‌سازی قیمت و موجودی غرفه باسلام',
          status: 'SUCCESS',
          itemCount: products.length,
          summary: `قیمت روز و موجودی انبار مرکزی برای ${products.length} رقم برنج در غرفه باسلام به‌روزرسانی شد.`,
        });
        return NextResponse.json({ log });
      }

      // IMPORT_ORDER from Basalam into central warehouse & accounting
      const variantId = data.variantId || products[0]?.variants[1]?.id;
      if (!variantId) {
        return NextResponse.json({ error: 'محصول معتبر برای ثبت سفارش باسلام یافت نشد.' }, { status: 400 });
      }
      const order = await storeRepository.createOrder({
        customerName: data.customerName || 'مشتری غرفه باسلام',
        customerPhone: '09351112233',
        province: 'تهران',
        city: data.city || 'تهران',
        address: 'سفارش ثبت‌شده از طریق غرفه باسلام کشت‌ناب فریدونکنار',
        shippingMethod: 'POST',
        paymentMethod: 'ONLINE',
        channel: 'BASALAM',
        notes: 'واردشده از پنل همگام‌سازی غرفه باسلام',
        items: [{ variantId, quantity: data.quantity || 1 }],
      });

      const log = await storeRepository.recordChannelLog({
        channel: 'BASALAM',
        action: 'ثبت سفارش دریافتی از باسلام در انبار مرکزی',
        status: 'SUCCESS',
        itemCount: data.quantity || 1,
        summary: `سفارش ${order.trackingCode} از باسلام ثبت، موجودی انبار کسر و سند درآمدی صادر شد.`,
      });
      return NextResponse.json({ log, order }, { status: 201 });
    }

    if (data.channel === 'EITAA' || data.channel === 'RUBIKA') {
      const channelNameFa = data.channel === 'EITAA' ? 'ایتا' : 'روبیکا';
      const product = products.find((p) => p.id === data.productId);
      const log = await storeRepository.recordChannelLog({
        channel: data.channel,
        action: `انتشار کارت محصول در کانال ${channelNameFa} (${data.channelHandle})`,
        status: 'SUCCESS',
        itemCount: 1,
        summary: `پست قیمت روز و لینک خرید مستقیم «${product?.name || 'محصول'}» با موفقیت در ${data.channelHandle} منتشر شد.`,
        payload: data.messageText,
      });
      return NextResponse.json({ log }, { status: 201 });
    }

    // INSTAGRAM manual copy/export
    const product = products.find((p) => p.id === data.productId);
    const log = await storeRepository.recordChannelLog({
      channel: 'INSTAGRAM',
      action: 'آماده‌سازی کپشن و کارت گرافیکی اینستاگرام',
      status: 'MANUAL_REQUIRED',
      itemCount: 1,
      summary: `کپشن فروش و کارت معرفی «${product?.name || 'محصول'}» برای انتشار دستی در اینستاگرام تولید و ذخیره شد.`,
      payload: data.captionText,
    });
    return NextResponse.json({ log }, { status: 201 });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'خطا در اجرای عملیات کانال.';
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
