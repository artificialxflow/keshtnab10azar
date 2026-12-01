import { NextRequest, NextResponse } from 'next/server';
import { storeRepository } from '@/lib/repositories/store-repository';

export async function GET(req: NextRequest) {
  try {
    const products = await storeRepository.listProducts();
    const baseUrl = (
      process.env.NEXT_PUBLIC_APP_URL ||
      `${req.nextUrl.protocol}//${req.nextUrl.host}`
    ).replace(/\/$/, '');

    const torobProducts = products.flatMap((product) =>
      product.variants.map((variant) => ({
        product_id: variant.sku,
        page_url: `${baseUrl}/products/${product.slug}?weight=${variant.weightKg}`,
        title: `${product.name} - کیسه ${variant.weightKg} کیلویی (${product.harvestYear})`,
        subtitle: product.subtitle,
        price: variant.priceToman,
        old_price: Math.round(variant.priceToman * 1.04),
        availability: variant.stockBags > 0 ? 'instock' : 'outofstock',
        stock_count: variant.stockBags,
        category: 'مواد غذایی > برنج ایرانی > برنج شمال فریدونکنار',
        guarantee: `ضمانت خلوص ۱۰۰٪ بدون اختلاط (${product.purityCode})`,
        image_link: `${baseUrl}${product.imageUrl}`,
        specs: {
          weight_kg: variant.weightKg,
          harvest_year: product.harvestYear,
          crop_season: product.cropSeason === 'SECOND_CROP' ? 'کشت دوم پاییزه' : 'کشت اول',
          region: product.region,
        },
      }))
    );

    return NextResponse.json(
      {
        shop_name: 'کشت‌ناب فریدونکنار',
        currency: 'IRT',
        generated_at: new Date().toISOString(),
        count: torobProducts.length,
        products: torobProducts,
      },
      {
        headers: {
          'Cache-Control': 'no-store',
        },
      }
    );
  } catch (err) {
    console.error('[GET /api/feeds/torob]', err);
    return NextResponse.json({ error: 'خطا در تولید فید ترب.' }, { status: 500 });
  }
}
