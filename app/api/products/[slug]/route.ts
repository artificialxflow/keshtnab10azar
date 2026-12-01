import { NextRequest, NextResponse } from 'next/server';
import { storeRepository } from '@/lib/repositories/store-repository';

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await context.params;
    const product = await storeRepository.getProductBySlug(slug);
    if (!product) {
      return NextResponse.json({ error: 'محصول مورد نظر یافت نشد.' }, { status: 404 });
    }
    return NextResponse.json({ product });
  } catch (err) {
    console.error('[GET /api/products/[slug]]', err);
    return NextResponse.json({ error: 'خطا در دریافت اطلاعات محصول.' }, { status: 500 });
  }
}
