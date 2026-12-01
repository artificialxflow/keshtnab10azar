import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { storeRepository } from '@/lib/repositories/store-repository';
import { requireAdmin, normalizeIranPhone } from '@/lib/auth';

const createOrderSchema = z.object({
  customerName: z.string().trim().min(2, 'نام تحویل‌گیرنده الزامی است.').max(120),
  customerPhone: z.string().trim().min(10, 'شماره موبایل معتبر وارد کنید.'),
  province: z.string().trim().min(2, 'استان الزامی است.').max(60),
  city: z.string().trim().min(2, 'شهر الزامی است.').max(60),
  address: z.string().trim().min(8, 'نشانی کامل تحویل الزامی است.').max(400),
  postalCode: z.string().trim().max(20).optional(),
  shippingMethod: z.enum(['BARBARI', 'TIPAX', 'POST']),
  paymentMethod: z.enum(['ONLINE', 'CARD_TO_CARD', 'WHOLESALE_CREDIT']),
  channel: z.enum(['WEBSITE', 'BASALAM', 'WHOLESALE', 'EITAA', 'RUBIKA']).optional(),
  notes: z.string().trim().max(400).optional(),
  items: z
    .array(
      z.object({
        variantId: z.string().min(1),
        quantity: z.number().int().min(1).max(200),
      })
    )
    .min(1, 'سبد خرید خالی است.'),
});

const updateOrderSchema = z.object({
  orderId: z.string().min(1),
  status: z.enum(['PENDING', 'CONFIRMED', 'SORTING', 'SHIPPED', 'DELIVERED', 'CANCELLED']),
  carrierCode: z.string().trim().max(80).optional(),
});

export async function GET(req: NextRequest) {
  const auth = await requireAdmin(req);
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }
  try {
    const orders = await storeRepository.listOrders();
    return NextResponse.json({ orders });
  } catch (err) {
    console.error('[GET /api/orders]', err);
    return NextResponse.json({ error: 'خطا در دریافت سفارش‌ها.' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = createOrderSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'اطلاعات سفارش کامل یا معتبر نیست.', details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    // Non-website orders (e.g., Basalam/Wholesale manual import) require admin
    if (parsed.data.channel && parsed.data.channel !== 'WEBSITE') {
      const auth = await requireAdmin(req);
      if (!auth.ok) {
        return NextResponse.json({ error: auth.error }, { status: auth.status });
      }
    }

    const phone = normalizeIranPhone(parsed.data.customerPhone);
    if (!phone) {
      return NextResponse.json({ error: 'فرمت شماره موبایل صحیح نیست (مثال: 09123456789).' }, { status: 400 });
    }

    const order = await storeRepository.createOrder({
      ...parsed.data,
      customerPhone: phone,
    });
    return NextResponse.json({ order }, { status: 201 });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'خطا در ثبت سفارش.';
    return NextResponse.json({ error: message }, { status: 400 });
  }
}

export async function PATCH(req: NextRequest) {
  const auth = await requireAdmin(req);
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  try {
    const body = await req.json();
    const parsed = updateOrderSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'وضعیت سفارش نامعتبر است.' }, { status: 400 });
    }

    const updated = await storeRepository.updateOrderStatus(parsed.data);
    if (!updated) {
      return NextResponse.json({ error: 'سفارش یافت نشد.' }, { status: 404 });
    }
    return NextResponse.json({ order: updated });
  } catch (err) {
    console.error('[PATCH /api/orders]', err);
    return NextResponse.json({ error: 'خطا در به‌روزرسانی وضعیت سفارش.' }, { status: 500 });
  }
}
