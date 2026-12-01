import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { storeRepository } from '@/lib/repositories/store-repository';
import { requireAdmin } from '@/lib/auth';

const createCustomerSchema = z.object({
  mode: z.literal('customer'),
  name: z.string().trim().min(2).max(100),
  businessName: z.string().trim().min(2).max(140),
  phone: z.string().trim().min(8).max(20),
  city: z.string().trim().min(2).max(60),
  creditLimitToman: z.number().int().min(0),
  balanceToman: z.number().int(),
  notes: z.string().trim().max(300).optional(),
});

const createCheckSchema = z.object({
  mode: z.literal('check'),
  customerId: z.string().min(1),
  checkNumber: z.string().trim().min(3).max(60),
  bankName: z.string().trim().min(2).max(60),
  amountToman: z.number().int().positive(),
  dueDate: z.string().trim().min(6).max(20),
  notes: z.string().trim().max(250).optional(),
});

const postSchema = z.discriminatedUnion('mode', [createCustomerSchema, createCheckSchema]);

const patchCheckSchema = z.object({
  checkId: z.string().min(1),
  status: z.enum(['PENDING', 'CLEARED', 'BOUNCED']),
});

export async function POST(req: NextRequest) {
  const auth = await requireAdmin(req);
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  try {
    const body = await req.json();
    const parsed = postSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'اطلاعات ارسالی معتبر نیست.', details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    if (parsed.data.mode === 'customer') {
      const customer = await storeRepository.createWholesaleCustomer(parsed.data);
      return NextResponse.json({ customer }, { status: 201 });
    }

    const updated = await storeRepository.addWholesaleCheck(parsed.data);
    if (!updated) {
      return NextResponse.json({ error: 'مشتری عمده یافت نشد.' }, { status: 404 });
    }
    return NextResponse.json({ customer: updated }, { status: 201 });
  } catch (err) {
    console.error('[POST /api/accounting/wholesale]', err);
    return NextResponse.json({ error: 'خطا در ثبت اطلاعات بنکدار.' }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  const auth = await requireAdmin(req);
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  try {
    const body = await req.json();
    const parsed = patchCheckSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'وضعیت چک نامعتبر است.' }, { status: 400 });
    }

    const updated = await storeRepository.updateWholesaleCheckStatus(parsed.data);
    if (!updated) {
      return NextResponse.json({ error: 'چک مورد نظر یافت نشد.' }, { status: 404 });
    }
    return NextResponse.json({ customer: updated });
  } catch (err) {
    console.error('[PATCH /api/accounting/wholesale]', err);
    return NextResponse.json({ error: 'خطا در تغییر وضعیت چک.' }, { status: 500 });
  }
}
