import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { storeRepository } from '@/lib/repositories/store-repository';
import { requireAdmin } from '@/lib/auth';

const millingSchema = z.object({
  paddyBatchId: z.string().min(1),
  paddyInputKg: z.number().positive(),
  wholeRicePct: z.number().min(30).max(78),
  nimdanePct: z.number().min(0).max(25),
  branPct: z.number().min(0).max(20),
  bagWeightKg: z.enum(['5', '10', '20', '50']).transform(Number).optional(),
  millingFeeToman: z.number().int().min(0).optional(),
});

export async function POST(req: NextRequest) {
  const auth = await requireAdmin(req);
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  try {
    const body = await req.json();
    const normalizedBody = {
      ...body,
      bagWeightKg: body.bagWeightKg !== undefined ? String(body.bagWeightKg) : undefined,
    };
    const parsed = millingSchema.safeParse(normalizedBody);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'مقادیر ورودی تبدیل شالیکوبی نامعتبر است.', details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    if (parsed.data.wholeRicePct + parsed.data.nimdanePct + parsed.data.branPct > 98) {
      return NextResponse.json(
        { error: 'مجموع درصد برنج سالم، نیم‌دانه و سبوس نمی‌تواند از ۹۸٪ بیشتر باشد.' },
        { status: 400 }
      );
    }

    const result = await storeRepository.runMillingConversion(parsed.data);
    return NextResponse.json({ result }, { status: 201 });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'خطا در ثبت تبدیل شالیکوبی.';
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
