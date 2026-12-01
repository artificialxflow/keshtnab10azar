'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Menu, ShoppingBag, Store, LayoutDashboard, X } from 'lucide-react';
import { BrandLogo } from '@/components/BrandLogo';
import { useApp } from '@/components/providers/AppProviders';
import { formatNumberFa } from '@/lib/format';
import { CartDrawer } from './CartDrawer';

export function StoreHeader() {
  const pathname = usePathname();
  const { cartCount, setCartOpen, user, switchRole } = useApp();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navLinks = [
    { href: '/#catalog', label: 'ارقام برنج' },
    { href: '/#origin', label: 'اصالت برداشت' },
    { href: '/track', label: 'رهگیری سفارش' },
    { href: '/auth', label: user ? user.name.split(' ')[0] : 'ورود با موبایل' },
  ];

  return (
    <>
      {/* Slim Demo Role Switcher Strip */}
      <div className="border-b border-[#E7E5E4] bg-[#F5F4F0]">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-1.5 sm:px-6 lg:px-8">
          <p className="hidden text-xs text-[#57534E] sm:block whitespace-nowrap">
            ارسال مستقیم از شالیکوبی فریدونکنار · بدون واسطه
          </p>
          <div className="flex w-full items-center justify-between gap-2 sm:w-auto sm:justify-end">
            <span className="text-xs text-[#57534E] whitespace-nowrap">جابه‌جایی سریع نما:</span>
            <div className="inline-flex items-center rounded-md border border-[#E7E5E4] bg-white p-0.5">
              <button
                type="button"
                onClick={() => switchRole('CUSTOMER', pathname.startsWith('/admin'))}
                className={`inline-flex items-center gap-1.5 rounded px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  !pathname.startsWith('/admin')
                    ? 'bg-[#14532D] text-white'
                    : 'text-[#57534E] hover:text-[#1C1917]'
                }`}
              >
                <Store className="h-3.5 w-3.5" />
                ویترین مشتری
              </button>
              <button
                type="button"
                onClick={() => switchRole('ADMIN', true)}
                className={`inline-flex items-center gap-1.5 rounded px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  pathname.startsWith('/admin')
                    ? 'bg-[#14532D] text-white'
                    : 'text-[#57534E] hover:text-[#1C1917]'
                }`}
              >
                <LayoutDashboard className="h-3.5 w-3.5" />
                پنل کشاورز و حسابداری
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Main 3-Zone Top Navigation Bar */}
      <header className="sticky top-0 z-30 border-b border-[#E7E5E4] bg-[#FFFFFF]/95 backdrop-blur-sm">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
          {/* Zone 1: Single-line Brand Wordmark */}
          <Link href="/" className="shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#14532D] rounded-md">
            <BrandLogo size="md" />
          </Link>

          {/* Zone 2: 4 Clean Single-Line Nav Links */}
          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-[#57534E]">
            {navLinks.map((link) => {
              const active = pathname === link.href;
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  prefetch
                  className={`whitespace-nowrap shrink-0 py-1 transition-colors hover:text-[#14532D] ${
                    active ? 'text-[#14532D] font-bold' : ''
                  }`}
                >
                  {link.label}
                </Link>
              );
            })}
          </nav>

          {/* Zone 3: 1 Primary Action (Cart) + Mobile Drawer Toggle */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setCartOpen(true)}
              className="inline-flex items-center gap-2 rounded-lg bg-[#14532D] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#0F4223] whitespace-nowrap shrink-0 cursor-pointer"
              aria-label="باز کردن سبد خرید"
            >
              <ShoppingBag className="h-4 w-4" />
              <span>سبد خرید</span>
              {cartCount > 0 && (
                <span className="tabular-nums font-bold text-[#FCD34D]">
                  ({formatNumberFa(cartCount)})
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[#E7E5E4] text-[#1C1917] md:hidden cursor-pointer"
              aria-label="منوی ناوبری"
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Nav Dropdown */}
        {mobileMenuOpen && (
          <div className="border-t border-[#E7E5E4] bg-white px-4 py-3 md:hidden">
            <nav className="flex flex-col gap-2">
              {navLinks.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className="rounded-md px-3 py-2 text-sm font-medium text-[#1C1917] hover:bg-[#FAFAF9]"
                >
                  {link.label}
                </Link>
              ))}
            </nav>
          </div>
        )}
      </header>

      <CartDrawer />
    </>
  );
}
