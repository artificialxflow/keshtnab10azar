import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { storeRepository } from '@/lib/repositories/store-repository';
import { requireAdmin } from '@/lib/auth';

const createEntrySchema = z.object({
  type: z.enum(['INCOME', 'EXPENSE']),
  category: z.enum([
    'ONLINE_SALE',
    'WHOLESALE_SALE',
    'BASALAM_SALE',
    'SEED_TRANSPLANT',
    'FERTILIZER_PESTICIDE',
    'LABOR',
    'MILLING_FEE',
    'PACKAGING_SACKS',
    'SHIPPING_LOGISTICS',
    'OTHER',
  ]),
  amountToman: z.number().int().positive(),
  seasonLabel: z.string().trim().min(2).max(60),
  entryDate: z.string().trim().min(4).max(20),
  description: z.string().trim().min(3).max(300),
  referenceCode: z.string().trim().max(60).optional(),
  wholesaleCustomerId: z.string().trim().optional(),
});

export async function GET(req: NextRequest) {
  const auth = await requireAdmin(req);
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  try {
    const [entries, wholesaleCustomers] = await Promise.all([
      storeRepository.listAccountingEntries(),
      storeRepository.listWholesaleCustomers(),
    ]);

    const totalIncome = entries
      .filter((e) => e.type === 'INCOME')
      .reduce((acc, e) => acc + e.amountToman, 0);
    const totalExpense = entries
      .filter((e) => e.type === 'EXPENSE')
      .reduce((acc, e) => acc + e.amountToman, 0);
    const netProfit = totalIncome - totalExpense;
    const totalReceivables = wholesaleCustomers.reduce(
      (acc, c) => acc + Math.max(0, c.balanceToman),
      0
    );
    const pendingChecksTotal = wholesaleCustomers
      .flatMap((c) => c.checks)
      .filter((chk) => chk.status === 'PENDING')
      .reduce((acc, chk) => acc + chk.amountToman, 0);

    const categoryBreakdown = entries.reduce<Record<string, number>>((acc, e) => {
      acc[e.category] = (acc[e.category] || 0) + e.amountToman;
      return acc;
    }, {});

    return NextResponse.json({
      entries,
      wholesaleCustomers,
      summary: {
        totalIncome,
        totalExpense,
        netProfit,
        profitMarginPct: totalIncome > 0 ? Math.round((netProfit / totalIncome) * 1000) / 10 : 0,
        totalReceivables,
        pendingChecksTotal,
        categoryBreakdown,
      },
    });
  } catch (err) {
    console.error('[GET /api/accounting]', err);
    return NextResponse.json({ error: 'خطا در دریافت اطلاعات حسابداری.' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const auth = await requireAdmin(req);
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  try {
    const body = await req.json();
    const parsed = createEntrySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'اطلاعات سند حسابداری نامعتبر است.', details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const entry = await storeRepository.createAccountingEntry(parsed.data);
    return NextResponse.json({ entry }, { status: 201 });
  } catch (err) {
    console.error('[POST /api/accounting]', err);
    return NextResponse.json({ error: 'خطا در ثبت سند حسابداری.' }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  const auth = await requireAdmin(req);
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const id = req.nextUrl.searchParams.get('id');
  if (!id) {
    return NextResponse.json({ error: 'شناسه سند الزامی است.' }, { status: 400 });
  }

  try {
    const deleted = await storeRepository.deleteAccountingEntry(id);
    if (!deleted) {
      return NextResponse.json({ error: 'سند مورد نظر یافت نشد.' }, { status: 404 });
    }
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error('[DELETE /api/accounting]', err);
    return NextResponse.json({ error: 'خطا در حذف سند.' }, { status: 500 });
  }
}
