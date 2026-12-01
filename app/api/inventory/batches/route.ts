import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { storeRepository } from '@/lib/repositories/store-repository';
import { requireAdmin } from '@/lib/auth';

const createBatchSchema = z.object({
  productId: z.string().min(1),
  cropSeason: z.enum(['FIRST_CROP', 'SECOND_CROP']),
  harvestYear: z.number().int().min(1400).max(1415),
  stage: z.enum(['PADDY', 'WHITE_RICE', 'NIMDANE', 'BRAN']),
  weightKg: z.number().positive(),
  moisturePct: z.number().min(5).max(30).optional(),
  millName: z.string().trim().max(120).optional(),
  notes: z.string().trim().max(400).optional(),
});

export async function GET(req: NextRequest) {
  const auth = await requireAdmin(req);
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  try {
    const [batches, products] = await Promise.all([
      storeRepository.listBatches(),
      storeRepository.listProducts(),
    ]);

    const lowStockAlerts = products.flatMap((p) =>
      p.variants
        .filter((v) => v.stockBags <= v.lowStockThreshold)
        .map((v) => ({
          variantId: v.id,
          productName: p.name,
          sku: v.sku,
          weightKg: v.weightKg,
          stockBags: v.stockBags,
          lowStockThreshold: v.lowStockThreshold,
        }))
    );

    return NextResponse.json({ batches, products, lowStockAlerts });
  } catch (err) {
    console.error('[GET /api/inventory/batches]', err);
    return NextResponse.json({ error: 'خطا در دریافت اطلاعات انبار.' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const auth = await requireAdmin(req);
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  try {
    const body = await req.json();
    const parsed = createBatchSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'اطلاعات پارت انبار نامعتبر است.', details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const batch = await storeRepository.createBatch(parsed.data);
    return NextResponse.json({ batch }, { status: 201 });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'خطا در ثبت پارت جدید.';
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
