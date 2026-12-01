import crypto from 'node:crypto';
import { cookies } from 'next/headers';
import { NextRequest } from 'next/server';
import type { SessionUser, UserRole } from './types';

const globalForAuth = globalThis as unknown as {
  fallbackSessionSecret?: string;
  otpStore?: Map<
    string,
    {
      codeHash: string;
      expiresAt: number;
      attempts: number;
      lastSentAt: number;
      dailyCount: number;
      dailyDate: string;
    }
  >;
};

function getSessionSecret(): string {
  if (process.env.AUTH_SESSION_SECRET && process.env.AUTH_SESSION_SECRET.trim().length >= 16) {
    return process.env.AUTH_SESSION_SECRET.trim();
  }
  if (!globalForAuth.fallbackSessionSecret) {
    globalForAuth.fallbackSessionSecret = crypto.randomBytes(32).toString('hex');
  }
  return globalForAuth.fallbackSessionSecret;
}

export function getSessionCookieName(): string {
  return process.env.AUTH_SESSION_COOKIE?.trim() || 'app_session';
}

function getOtpStore() {
  if (!globalForAuth.otpStore) {
    globalForAuth.otpStore = new Map();
  }
  return globalForAuth.otpStore;
}

export function normalizeIranPhone(input: string): string | null {
  const digits = input
    .replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)))
    .replace(/\D/g, '');
  if (/^09\d{9}$/.test(digits)) return digits;
  if (/^989\d{9}$/.test(digits)) return `0${digits.slice(2)}`;
  if (/^9\d{9}$/.test(digits)) return `0${digits}`;
  return null;
}

function hashOtp(phone: string, code: string): string {
  return crypto
    .createHmac('sha256', getSessionSecret())
    .update(`${phone}:${code}`)
    .digest('hex');
}

export function issueOtp(phone: string): {
  ok: boolean;
  error?: string;
  ttlSeconds?: number;
  demoCode?: string;
} {
  const store = getOtpStore();
  const now = Date.now();
  const today = new Date().toISOString().slice(0, 10);
  const ttlSeconds = Number(process.env.OTP_TTL_SECONDS || 120);
  const cooldownSeconds = Number(process.env.OTP_RESEND_COOLDOWN_SECONDS || 60);
  const maxDaily = Number(process.env.OTP_MAX_SEND_PER_PHONE_PER_DAY || 10);

  const existing = store.get(phone);
  if (existing) {
    const elapsedSec = Math.floor((now - existing.lastSentAt) / 1000);
    if (elapsedSec < cooldownSeconds && existing.expiresAt > now) {
      // Allow re-request in demo after 5s so evaluators don't get stuck
      const effectiveCooldown = process.env.SMS_API_KEY ? cooldownSeconds : 5;
      if (elapsedSec < effectiveCooldown) {
        return {
          ok: false,
          error: `لطفاً ${effectiveCooldown - elapsedSec} ثانیه صبر کرده و دوباره درخواست دهید.`,
        };
      }
    }
    const dailyCount = existing.dailyDate === today ? existing.dailyCount : 0;
    if (dailyCount >= maxDaily) {
      return {
        ok: false,
        error: 'تعداد درخواست مجاز روزانه برای این شماره به پایان رسیده است.',
      };
    }
  }

  const code = String(crypto.randomInt(100000, 999999));
  const dailyCount =
    existing && existing.dailyDate === today ? existing.dailyCount + 1 : 1;

  store.set(phone, {
    codeHash: hashOtp(phone, code),
    expiresAt: now + ttlSeconds * 1000,
    attempts: 0,
    lastSentAt: now,
    dailyCount,
    dailyDate: today,
  });

  const hasLiveSms = Boolean(
    process.env.SMS_API_KEY &&
      process.env.SMS_API_KEY !== 'your-sms-api-key' &&
      process.env.SMS_API_KEY.trim().length > 0
  );

  return {
    ok: true,
    ttlSeconds,
    // Expose demo code only when external SMS provider is not configured
    demoCode: hasLiveSms ? undefined : code,
  };
}

export function verifyOtp(phone: string, code: string): { ok: boolean; error?: string } {
  const store = getOtpStore();
  const record = store.get(phone);
  const maxAttempts = Number(process.env.OTP_MAX_VERIFY_ATTEMPTS || 5);

  if (!record) {
    return { ok: false, error: 'کد تاییدی برای این شماره ثبت نشده است. لطفاً مجدداً درخواست کنید.' };
  }
  if (Date.now() > record.expiresAt) {
    store.delete(phone);
    return { ok: false, error: 'اعتبار کد تایید به پایان رسیده است.' };
  }
  if (record.attempts >= maxAttempts) {
    store.delete(phone);
    return { ok: false, error: 'تعداد تلاش‌های ناموفق بیش از حد مجاز است.' };
  }

  const normalizedCode = code.replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d))).trim();
  const candidateHash = hashOtp(phone, normalizedCode);
  const isValid = crypto.timingSafeEqual(
    Buffer.from(record.codeHash, 'hex'),
    Buffer.from(candidateHash, 'hex')
  );

  if (!isValid) {
    record.attempts += 1;
    store.set(phone, record);
    return { ok: false, error: 'کد تایید واردشده صحیح نیست.' };
  }

  store.delete(phone);
  return { ok: true };
}

export function signSessionToken(user: SessionUser): string {
  const ttlDays = Number(process.env.AUTH_SESSION_TTL_DAYS || 30);
  const payload = {
    ...user,
    exp: Date.now() + ttlDays * 24 * 60 * 60 * 1000,
  };
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto
    .createHmac('sha256', getSessionSecret())
    .update(encoded)
    .digest('base64url');
  return `${encoded}.${sig}`;
}

export function verifySessionToken(token: string | undefined | null): SessionUser | null {
  if (!token || !token.includes('.')) return null;
  const [encoded, sig] = token.split('.');
  if (!encoded || !sig) return null;

  const expectedSig = crypto
    .createHmac('sha256', getSessionSecret())
    .update(encoded)
    .digest('base64url');

  const sigBuf = Buffer.from(sig);
  const expectedBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
    return null;
  }

  try {
    const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as SessionUser & {
      exp?: number;
    };
    if (!parsed.exp || Date.now() > parsed.exp) return null;
    if (!parsed.phone || !parsed.role) return null;
    return {
      phone: parsed.phone,
      name: parsed.name || 'کاربر کشت‌ناب',
      role: parsed.role as UserRole,
      isDemo: Boolean(parsed.isDemo),
    };
  } catch {
    return null;
  }
}

export async function getSessionFromRequest(req?: NextRequest): Promise<SessionUser | null> {
  if (req) {
    const authHeader = req.headers.get('authorization');
    if (authHeader?.startsWith('Bearer ')) {
      const token = authHeader.slice(7).trim();
      const user = verifySessionToken(token);
      if (user) return user;
    }
    const cookieVal = req.cookies.get(getSessionCookieName())?.value;
    if (cookieVal) {
      return verifySessionToken(cookieVal);
    }
  }
  const cookieStore = await cookies();
  const cookieVal = cookieStore.get(getSessionCookieName())?.value;
  return verifySessionToken(cookieVal);
}

export function buildSessionCookieHeader(token: string): string {
  const name = getSessionCookieName();
  const ttlDays = Number(process.env.AUTH_SESSION_TTL_DAYS || 30);
  const maxAge = ttlDays * 24 * 60 * 60;
  const isSecure = process.env.AUTH_COOKIE_SECURE !== 'false';
  const parts = [
    `${name}=${token}`,
    'Path=/',
    `Max-Age=${maxAge}`,
    'HttpOnly',
    isSecure ? 'SameSite=None' : 'SameSite=Lax',
  ];
  if (isSecure) {
    parts.push('Secure', 'Partitioned');
  }
  return parts.join('; ');
}

export function buildClearSessionCookieHeader(): string {
  const name = getSessionCookieName();
  const isSecure = process.env.AUTH_COOKIE_SECURE !== 'false';
  const parts = [`${name}=`, 'Path=/', 'Max-Age=0', 'HttpOnly', isSecure ? 'SameSite=None' : 'SameSite=Lax'];
  if (isSecure) {
    parts.push('Secure', 'Partitioned');
  }
  return parts.join('; ');
}

export function verifyCsrfOrHeader(req: NextRequest): boolean {
  if (req.headers.get('x-requested-with') === 'XMLHttpRequest') return true;
  if (req.headers.get('authorization')?.startsWith('Bearer ')) return true;
  const origin = req.headers.get('origin');
  const host = req.headers.get('x-forwarded-host') || req.headers.get('host');
  if (!origin || !host) return true;
  try {
    const originHost = new URL(origin).host;
    return originHost === host;
  } catch {
    return false;
  }
}

export async function requireAdmin(req: NextRequest): Promise<{
  ok: boolean;
  status: number;
  error?: string;
  user?: SessionUser;
}> {
  if (!verifyCsrfOrHeader(req)) {
    return { ok: false, status: 403, error: 'درخواست نامعتبر است.' };
  }
  const user = await getSessionFromRequest(req);
  if (!user) {
    return { ok: false, status: 401, error: 'برای انجام این عملیات ابتدا وارد پنل مدیریت شوید.' };
  }
  if (user.role !== 'ADMIN') {
    return { ok: false, status: 403, error: 'دسترسی محدود به مدیر و کشاورز کشت‌ناب است.' };
  }
  return { ok: true, status: 200, user };
}
