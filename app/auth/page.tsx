'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { KeyRound, LayoutDashboard, LogOut, Smartphone, Store } from 'lucide-react';
import { StoreHeader } from '@/components/store/StoreHeader';
import { StoreFooter } from '@/components/store/StoreFooter';
import { useApp } from '@/components/providers/AppProviders';

export default function AuthPage() {
  const router = useRouter();
  const { user, setAuthSession, switchRole, logout, apiFetch, notify } = useApp();

  const [step, setStep] = useState<'phone' | 'verify'>('phone');
  const [phone, setPhone] = useState('09123456789');
  const [name, setName] = useState('');
  const [role, setRole] = useState<'CUSTOMER' | 'ADMIN'>('CUSTOMER');
  const [code, setCode] = useState('');
  const [demoCode, setDemoCode] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function handleRequestOtp(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await apiFetch('/api/auth/otp', {
        method: 'POST',
        body: JSON.stringify({ action: 'request', phone }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'ارسال کد تایید ناموفق بود.');
        return;
      }
      setDemoCode(data.demoCode || null);
      if (data.demoCode) setCode(data.demoCode);
      setStep('verify');
      notify(data.message || 'کد تایید ارسال شد', 'info');
    } catch {
      setError('ارتباط با سرور برقرار نشد.');
    } finally {
      setLoading(false);
    }
  }

  async function handleVerifyOtp(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await apiFetch('/api/auth/otp', {
        method: 'POST',
        body: JSON.stringify({ action: 'verify', phone, code, name: name || undefined, role }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'کد تایید صحیح نیست.');
        return;
      }
      setAuthSession(data.user, data.token);
      notify(`خوش آمدید، ${data.user.name}`);
      router.push(data.user.role === 'ADMIN' ? '/admin' : '/');
    } catch {
      setError('خطا در تایید کد.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#FAFAF9]">
      <StoreHeader />

      <main className="mx-auto flex w-full max-w-lg flex-1 flex-col justify-center px-4 py-12">
        <div className="rounded-xl border border-[#E7E5E4] bg-white p-6 sm:p-8">
          <div className="border-b border-[#E7E5E4] pb-5">
            <p className="text-xs font-bold text-[#D97706]">احراز هویت سریع با پیامک (OTP)</p>
            <h1 className="mt-1 text-xl font-bold text-[#1C1917]">ورود به کشت‌ناب فریدونکنار</h1>
          </div>

          {user && (
            <div className="mt-5 rounded-lg border border-[#14532D]/25 bg-[#14532D]/[0.04] p-4">
              <p className="text-sm font-bold text-[#14532D]">
                هم‌اکنون با حساب «{user.name}» وارد شده‌اید
              </p>
              <p className="mt-1 text-xs text-[#57534E] tabular-nums">
                شماره تماس: {user.phone} · سطح دسترسی: {user.role === 'ADMIN' ? 'مدیر و کشاورز' : 'مشتری فروشگاه'}
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => switchRole('ADMIN', true)}
                  className="inline-flex items-center gap-1.5 rounded-md bg-[#14532D] px-3 py-1.5 text-xs font-medium text-white cursor-pointer"
                >
                  <LayoutDashboard className="h-3.5 w-3.5" />
                  ورود به پنل مدیریت
                </button>
                <button
                  type="button"
                  onClick={logout}
                  className="inline-flex items-center gap-1.5 rounded-md border border-[#E7E5E4] bg-white px-3 py-1.5 text-xs font-medium text-red-700 cursor-pointer"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  خروج از حساب
                </button>
              </div>
            </div>
          )}

          {error && (
            <div className="mt-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
              {error}
            </div>
          )}

          {step === 'phone' ? (
            <form onSubmit={handleRequestOtp} className="mt-6 space-y-4">
              <div>
                <label className="mb-1.5 block text-xs font-medium text-[#1C1917]">
                  شماره موبایل
                </label>
                <div className="relative">
                  <Smartphone className="pointer-events-none absolute start-3 top-3 h-4 w-4 text-[#57534E]" />
                  <input
                    required
                    dir="ltr"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="09123456789"
                    className="w-full rounded-lg border border-[#E7E5E4] bg-[#FAFAF9] py-2.5 pe-4 ps-10 text-left text-sm tabular-nums text-[#1C1917] focus:border-[#14532D] focus:bg-white focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-[#1C1917]">
                  نوع ورود (انتخاب نقش کاربری)
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setRole('CUSTOMER')}
                    className={`flex items-center justify-center gap-2 rounded-lg border py-2.5 text-xs font-medium cursor-pointer ${
                      role === 'CUSTOMER'
                        ? 'border-[#14532D] bg-[#14532D] text-white'
                        : 'border-[#E7E5E4] bg-[#FAFAF9] text-[#1C1917]'
                    }`}
                  >
                    <Store className="h-4 w-4" />
                    مشتری فروشگاه
                  </button>
                  <button
                    type="button"
                    onClick={() => setRole('ADMIN')}
                    className={`flex items-center justify-center gap-2 rounded-lg border py-2.5 text-xs font-medium cursor-pointer ${
                      role === 'ADMIN'
                        ? 'border-[#14532D] bg-[#14532D] text-white'
                        : 'border-[#E7E5E4] bg-[#FAFAF9] text-[#1C1917]'
                    }`}
                  >
                    <LayoutDashboard className="h-4 w-4" />
                    کشاورز / مدیر شالیکوبی
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-lg bg-[#14532D] py-3 text-sm font-bold text-white hover:bg-[#0F4223] disabled:opacity-60 cursor-pointer"
              >
                {loading ? 'در حال ارسال کد...' : 'دریافت کد تایید پیامکی'}
              </button>
            </form>
          ) : (
            <form onSubmit={handleVerifyOtp} className="mt-6 space-y-4">
              {demoCode && (
                <div className="rounded-lg border border-[#D97706]/35 bg-[#D97706]/[0.07] p-3.5 text-xs text-[#1C1917]">
                  کد تایید آزمایشی (حالت بدون پنل پیامک):{' '}
                  <strong className="font-mono text-base text-[#14532D]">{demoCode}</strong>
                </div>
              )}

              <div>
                <label className="mb-1.5 block text-xs font-medium text-[#1C1917]">
                  کد تایید ۶ رقمی ارسال‌شده به {phone}
                </label>
                <div className="relative">
                  <KeyRound className="pointer-events-none absolute start-3 top-3 h-4 w-4 text-[#57534E]" />
                  <input
                    required
                    dir="ltr"
                    value={code}
                    onChange={(e) => setCode(e.target.value)}
                    placeholder="123456"
                    className="w-full rounded-lg border border-[#E7E5E4] bg-[#FAFAF9] py-2.5 pe-4 ps-10 text-left font-mono text-base tracking-widest text-[#1C1917] focus:border-[#14532D] focus:bg-white focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-[#1C1917]">
                  نام شما (اختیاری)
                </label>
                <input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="مثلاً: علی رضایی"
                  className="w-full rounded-lg border border-[#E7E5E4] bg-[#FAFAF9] px-3.5 py-2.5 text-sm text-[#1C1917] focus:border-[#14532D] focus:bg-white focus:outline-none"
                />
              </div>

              <div className="flex gap-2">
                <button
                  type="submit"
                  disabled={loading}
                  className="flex-1 rounded-lg bg-[#14532D] py-3 text-sm font-bold text-white hover:bg-[#0F4223] disabled:opacity-60 cursor-pointer"
                >
                  {loading ? 'در حال بررسی...' : 'تایید و ورود به سامانه'}
                </button>
                <button
                  type="button"
                  onClick={() => setStep('phone')}
                  className="rounded-lg border border-[#E7E5E4] px-4 py-3 text-xs font-medium text-[#57534E] hover:bg-[#FAFAF9] cursor-pointer"
                >
                  تغییر شماره
                </button>
              </div>
            </form>
          )}

          {/* Instant Demo Access */}
          <div className="mt-7 border-t border-[#E7E5E4] pt-5">
            <p className="text-xs font-medium text-[#57534E]">ورود تک‌کلیکی ویژه ارائه دمو:</p>
            <div className="mt-3 grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => switchRole('ADMIN', true)}
                className="rounded-lg border border-[#14532D]/30 bg-[#FAFAF9] px-3 py-2.5 text-xs font-bold text-[#14532D] hover:bg-[#14532D] hover:text-white transition-colors cursor-pointer"
              >
                دموی پنل کشاورز و حسابداری
              </button>
              <button
                type="button"
                onClick={() => switchRole('CUSTOMER', true)}
                className="rounded-lg border border-[#E7E5E4] bg-[#FAFAF9] px-3 py-2.5 text-xs font-bold text-[#1C1917] hover:border-[#14532D]/40 transition-colors cursor-pointer"
              >
                دموی ویترین مشتری
              </button>
            </div>
          </div>
        </div>
      </main>

      <StoreFooter />
    </div>
  );
}
