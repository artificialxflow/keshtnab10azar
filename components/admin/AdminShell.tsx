'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Calculator,
  LayoutDashboard,
  Menu,
  Package,
  Share2,
  ShoppingCart,
  Store,
  Wheat,
  X,
  ShieldCheck,
} from 'lucide-react';
import { BrandLogo } from '@/components/BrandLogo';
import { useApp } from '@/components/providers/AppProviders';

const NAV_ITEMS = [
  { href: '/admin', label: 'پیشخوان مدیریت', icon: LayoutDashboard },
  { href: '/admin/inventory', label: 'انبار شلتوک و شالیکوبی', icon: Wheat },
  { href: '/admin/orders', label: 'سفارش‌ها و ارسال', icon: ShoppingCart },
  { href: '/admin/accounting', label: 'حسابداری و بنکداران', icon: Calculator },
  { href: '/admin/channels', label: 'ترب، باسلام و کانال‌ها', icon: Share2 },
];

export function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { user, authLoading, switchRole } = useApp();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const currentNav =
    NAV_ITEMS.find((item) => item.href === pathname) ||
    NAV_ITEMS.find((item) => item.href !== '/admin' && pathname.startsWith(item.href)) ||
    NAV_ITEMS[0];

  const isAdmin = user?.role === 'ADMIN';

  return (
    <div className="flex min-h-screen bg-[#FAFAF9] text-[#1C1917]">
      {/* Desktop Sidebar (260px RTL) */}
      <aside className="hidden w-[264px] shrink-0 flex-col border-e border-[#E7E5E4] bg-white lg:flex">
        <div className="flex h-16 items-center border-b border-[#E7E5E4] px-5">
          <Link href="/admin">
            <BrandLogo size="sm" />
          </Link>
        </div>

        <nav className="flex-1 space-y-1 p-4">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active =
              item.href === '/admin'
                ? pathname === '/admin'
                : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                prefetch
                className={`flex items-center gap-3 rounded-lg px-3.5 py-2.5 text-sm font-medium transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-[#14532D] text-white'
                    : 'text-[#57534E] hover:bg-[#FAFAF9] hover:text-[#1C1917]'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="border-t border-[#E7E5E4] p-4">
          <button
            type="button"
            onClick={() => switchRole('CUSTOMER', true)}
            className="flex w-full items-center justify-center gap-2 rounded-lg border border-[#E7E5E4] bg-[#FAFAF9] px-3.5 py-2.5 text-xs font-bold text-[#14532D] transition-colors hover:border-[#14532D] hover:bg-white cursor-pointer whitespace-nowrap"
          >
            <Store className="h-4 w-4" />
            <span>بازگشت به ویترین فروشگاه</span>
          </button>
          <p className="mt-3 text-center text-[11px] leading-5 text-[#57534E]">
            طراحی و توسعه اختصاصی توسط ابرلاین (09214843361)
          </p>
        </div>
      </aside>

      {/* Mobile Sidebar Drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            onClick={() => setSidebarOpen(false)}
            className="fixed inset-0 bg-[#1C1917]/40"
          />
          <aside className="relative z-10 flex w-72 flex-col bg-white shadow-xl">
            <div className="flex h-16 items-center justify-between border-b border-[#E7E5E4] px-5">
              <BrandLogo size="sm" />
              <button
                type="button"
                onClick={() => setSidebarOpen(false)}
                className="p-1.5 text-[#57534E]"
                aria-label="بستن منو"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <nav className="flex-1 space-y-1 p-4">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active =
                  item.href === '/admin'
                    ? pathname === '/admin'
                    : pathname.startsWith(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setSidebarOpen(false)}
                    className={`flex items-center gap-3 rounded-lg px-3.5 py-2.5 text-sm font-medium ${
                      active
                        ? 'bg-[#14532D] text-white'
                        : 'text-[#57534E] hover:bg-[#FAFAF9]'
                    }`}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </nav>
            <div className="border-t border-[#E7E5E4] p-4">
              <button
                type="button"
                onClick={() => {
                  setSidebarOpen(false);
                  switchRole('CUSTOMER', true);
                }}
                className="flex w-full items-center justify-center gap-2 rounded-lg border border-[#E7E5E4] py-2.5 text-xs font-bold text-[#14532D]"
              >
                <Store className="h-4 w-4" />
                <span>ویترین فروشگاه (مشتری)</span>
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Workspace */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Bar with Breadcrumbs & Instant Demo Switch */}
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-4 border-b border-[#E7E5E4] bg-white px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#E7E5E4] text-[#1C1917] lg:hidden cursor-pointer"
              aria-label="منوی مدیریت"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="flex items-center gap-2 text-sm truncate">
              <span className="hidden text-[#57534E] sm:inline">پنل کشاورز و شالیکوبی</span>
              <span className="hidden text-[#E7E5E4] sm:inline">/</span>
              <span className="font-bold text-[#1C1917] truncate">{currentNav.label}</span>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {isAdmin && (
              <span className="hidden text-xs text-[#57534E] md:inline whitespace-nowrap">
                {user.name}
              </span>
            )}
            <button
              type="button"
              onClick={() => switchRole('CUSTOMER', true)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#E7E5E4] bg-[#FAFAF9] px-3.5 py-2 text-xs font-medium text-[#1C1917] transition-colors hover:border-[#14532D] hover:text-[#14532D] cursor-pointer whitespace-nowrap shrink-0"
            >
              <Store className="h-3.5 w-3.5" />
              <span>نمای ویترین فروشگاه</span>
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8">
          {authLoading ? (
            <div className="flex items-center justify-center py-24 text-sm text-[#57534E]">
              در حال بررسی نشست مدیریت...
            </div>
          ) : !isAdmin ? (
            <div className="mx-auto max-w-lg rounded-xl border border-[#E7E5E4] bg-white p-8 text-center">
              <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-[#14532D]/10 text-[#14532D]">
                <ShieldCheck className="h-6 w-6" />
              </div>
              <h1 className="text-lg font-bold text-[#1C1917]">ورود به پنل مدیریت کشت‌ناب</h1>
              <p className="mt-2 text-sm leading-6 text-[#57534E]">
                برای مشاهده انبار شلتوک، ماشین‌حساب شالیکوبی، حسابداری فصل و اتصال به ترب و باسلام،
                نمای مدیریت دمو را فعال کنید یا با شماره موبایل وارد شوید.
              </p>
              <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => switchRole('ADMIN', false)}
                  className="inline-flex items-center gap-2 rounded-lg bg-[#14532D] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#0F4223] cursor-pointer"
                >
                  <Package className="h-4 w-4" />
                  <span>ورود فوری (دموی کشاورز و مدیر)</span>
                </button>
                <Link
                  href="/auth"
                  className="rounded-lg border border-[#E7E5E4] px-4 py-2.5 text-sm font-medium text-[#1C1917] hover:bg-[#FAFAF9]"
                >
                  ورود با پیامک OTP
                </Link>
              </div>
            </div>
          ) : (
            children
          )}
        </main>

        <footer className="border-t border-[#E7E5E4] bg-white px-6 py-4 text-xs text-[#57534E]">
          <div className="flex flex-col items-center justify-between gap-2 sm:flex-row">
            <span>سامانه یکپارچه شالیکوبی، فروش و حسابداری کشت‌ناب فریدونکنار</span>
            <span className="font-medium text-[#1C1917]">
              طراحی و توسعه اختصاصی توسط ابرلاین (09214843361)
            </span>
          </div>
        </footer>
      </div>
    </div>
  );
}
