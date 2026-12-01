import { NextRequest, NextResponse } from 'next/server';
import { storeRepository } from '@/lib/repositories/store-repository';
import { requireAdmin } from '@/lib/auth';

export async function GET(req: NextRequest) {
  const auth = await requireAdmin(req);
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  try {
    const [products, batches, orders, entries, wholesaleCustomers] = await Promise.all([
      storeRepository.listProducts(),
      storeRepository.listBatches(),
      storeRepository.listOrders(),
      storeRepository.listAccountingEntries(),
      storeRepository.listWholesaleCustomers(),
    ]);

    const totalIncome = entries
      .filter((e) => e.type === 'INCOME')
      .reduce((sum, e) => sum + e.amountToman, 0);
    const totalExpense = entries
      .filter((e) => e.type === 'EXPENSE')
      .reduce((sum, e) => sum + e.amountToman, 0);
    const netProfit = totalIncome - totalExpense;

    const paddyKg = batches
      .filter((b) => b.stage === 'PADDY')
      .reduce((sum, b) => sum + b.weightKg, 0);
    const whiteRiceKg = batches
      .filter((b) => b.stage === 'WHITE_RICE')
      .reduce((sum, b) => sum + b.weightKg, 0);

    const lowStockVariants = products.flatMap((p) =>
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

    const upcomingChecks = wholesaleCustomers
      .flatMap((c) =>
        c.checks
          .filter((chk) => chk.status === 'PENDING')
          .map((chk) => ({ ...chk, customerName: c.businessName }))
      )
      .slice(0, 5);

    return NextResponse.json({
      kpis: {
        totalIncome,
        totalExpense,
        netProfit,
        paddyKg,
        whiteRiceKg,
        activeOrdersCount: orders.filter(
          (o) => o.status !== 'DELIVERED' && o.status !== 'CANCELLED'
        ).length,
        totalOrdersCount: orders.length,
        lowStockCount: lowStockVariants.length,
      },
      lowStockVariants,
      recentOrders: orders.slice(0, 5),
      upcomingChecks,
    });
  } catch (err) {
    console.error('[GET /api/admin/overview]', err);
    return NextResponse.json({ error: 'خطا در بارگذاری خلاصه مدیریت.' }, { status: 500 });
  }
}
