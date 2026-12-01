import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { storeRepository } from '@/lib/repositories/store-repository';
import { requireAdmin } from '@/lib/auth';

const updateVariantSchema = z.object({
  variantId: z.string().min(1),
  priceToman: z.number().int().positive().optional(),
  wholesalePrice: z.number().int().positive().optional(),
  stockBags: z.number().int().min(0).optional(),
});

export async function GET() {
  try {
    const products = await storeRepository.listProducts();
    return NextResponse.json({ products });
  } catch (err) {
    console.error('[GET /api/products]', err);
    return NextResponse.json({ error: 'خطا در دریافت لیست محصولات.' }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  const auth = await requireAdmin(req);
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  try {
    const body = await req.json();
    const parsed = updateVariantSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'مقادیر قیمت یا موجودی نامعتبر است.', details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const updated = await storeRepository.updateVariant(parsed.data);
    if (!updated) {
      return NextResponse.json({ error: 'تنوع محصول یافت نشد.' }, { status: 404 });
    }
    return NextResponse.json({ product: updated });
  } catch (err) {
    console.error('[PATCH /api/products]', err);
    return NextResponse.json({ error: 'خطا در به‌روزرسانی قیمت یا موجودی.' }, { status: 500 });
  }
}
