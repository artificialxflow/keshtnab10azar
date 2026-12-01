import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import {
  buildClearSessionCookieHeader,
  buildSessionCookieHeader,
  getSessionFromRequest,
  signSessionToken,
} from '@/lib/auth';
import type { SessionUser } from '@/lib/types';

const switchSchema = z.object({
  role: z.enum(['CUSTOMER', 'ADMIN']),
});

export async function GET(req: NextRequest) {
  const user = await getSessionFromRequest(req);
  return NextResponse.json({ user });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = switchSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'نقش انتخابی معتبر نیست.' }, { status: 400 });
    }

    const user: SessionUser =
      parsed.data.role === 'ADMIN'
        ? {
            phone: '09112140000',
            name: 'حاج علی رضایی (کشاورز و مدیر شالیکوبی)',
            role: 'ADMIN',
            isDemo: true,
          }
        : {
            phone: '09123456789',
            name: 'مشتری فروشگاه کشت‌ناب',
            role: 'CUSTOMER',
            isDemo: true,
          };

    const token = signSessionToken(user);
    const res = NextResponse.json({ user, token });
    res.headers.append('Set-Cookie', buildSessionCookieHeader(token));
    return res;
  } catch (err) {
    console.error('[POST /api/auth/session]', err);
    return NextResponse.json({ error: 'خطا در تغییر نمای کاربری.' }, { status: 500 });
  }
}

export async function DELETE() {
  const res = NextResponse.json({ ok: true });
  res.headers.append('Set-Cookie', buildClearSessionCookieHeader());
  return res;
}
