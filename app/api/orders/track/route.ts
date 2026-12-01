import { NextRequest, NextResponse } from 'next/server';
import { storeRepository } from '@/lib/repositories/store-repository';

function maskPhone(phone: string): string {
  if (phone.length < 7) return phone;
  return `${phone.slice(0, 4)}***${phone.slice(-3)}`;
}

export async function GET(req: NextRequest) {
  const code = req.nextUrl.searchParams.get('code')?.trim();
  if (!code) {
    return NextResponse.json({ error: 'کد پیگیری را وارد کنید.' }, { status: 400 });
  }

  try {
    const order = await storeRepository.findOrderByTrackingCode(code);
    if (!order) {
      return NextResponse.json(
        { error: 'سفارشی با این کد پیگیری یافت نشد. لطفاً کد را بررسی کنید.' },
        { status: 404 }
      );
    }

    return NextResponse.json({
      order: {
        ...order,
        customerPhone: maskPhone(order.customerPhone),
      },
    });
  } catch (err) {
    console.error('[GET /api/orders/track]', err);
    return NextResponse.json({ error: 'خطا در استعلام وضعیت سفارش.' }, { status: 500 });
  }
}
