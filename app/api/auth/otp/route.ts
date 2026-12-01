import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import {
  buildSessionCookieHeader,
  issueOtp,
  normalizeIranPhone,
  signSessionToken,
  verifyOtp,
} from '@/lib/auth';
import type { SessionUser, UserRole } from '@/lib/types';

const requestSchema = z.object({
  action: z.literal('request'),
  phone: z.string().trim().min(10),
});

const verifySchema = z.object({
  action: z.literal('verify'),
  phone: z.string().trim().min(10),
  code: z.string().trim().min(4).max(8),
  name: z.string().trim().max(80).optional(),
  role: z.enum(['CUSTOMER', 'ADMIN']).optional(),
});

const bodySchema = z.discriminatedUnion('action', [requestSchema, verifySchema]);

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = bodySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'ورودی نامعتبر است.' }, { status: 400 });
    }

    const phone = normalizeIranPhone(parsed.data.phone);
    if (!phone) {
      return NextResponse.json(
        { error: 'شماره موبایل معتبر نیست. مثال صحیح: 09123456789' },
        { status: 400 }
      );
    }

    if (parsed.data.action === 'request') {
      const issued = issueOtp(phone);
      if (!issued.ok) {
        return NextResponse.json({ error: issued.error }, { status: 429 });
      }
      return NextResponse.json({
        ok: true,
        phone,
        ttlSeconds: issued.ttlSeconds,
        demoCode: issued.demoCode,
        message: issued.demoCode
          ? 'کد تایید تولید شد (در حالت پیش‌نمایش بدون پنل پیامک، کد روی صفحه نمایش داده شده است).'
          : 'کد تایید به شماره موبایل شما پیامک شد.',
      });
    }

    const checked = verifyOtp(phone, parsed.data.code);
    if (!checked.ok) {
      return NextResponse.json({ error: checked.error }, { status: 401 });
    }

    const role: UserRole =
      parsed.data.role === 'ADMIN' || phone === '09214843361' || phone === '09111111111'
        ? 'ADMIN'
        : 'CUSTOMER';

    const user: SessionUser = {
      phone,
      name:
        parsed.data.name?.trim() ||
        (role === 'ADMIN' ? 'مدیر شالیکوبی کشت‌ناب' : 'مشتری گرامی کشت‌ناب'),
      role,
    };

    const token = signSessionToken(user);
    const res = NextResponse.json({ user, token });
    res.headers.append('Set-Cookie', buildSessionCookieHeader(token));
    return res;
  } catch (err) {
    console.error('[POST /api/auth/otp]', err);
    return NextResponse.json({ error: 'خطا در احراز هویت پیامکی.' }, { status: 500 });
  }
}
