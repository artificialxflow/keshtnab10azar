'use client';

import React from 'react';
import Link from 'next/link';
import { AnimatePresence, motion } from 'motion/react';
import { Minus, Plus, ShoppingBag, Trash2, X, ArrowLeft } from 'lucide-react';
import { useApp } from '@/components/providers/AppProviders';
import { formatNumberFa, formatToman, formatWeightKg } from '@/lib/format';
import { RiceImage } from '@/components/RiceImage';

export function CartDrawer() {
  const {
    cart,
    cartOpen,
    setCartOpen,
    updateCartQuantity,
    removeFromCart,
    cartSubtotal,
    cartWeightKg,
  } = useApp();

  return (
    <AnimatePresence>
      {cartOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={() => setCartOpen(false)}
            className="fixed inset-0 z-40 bg-[#1C1917]/40 backdrop-blur-[2px]"
          />

          <motion.aside
            initial={{ x: '-100%' }}
            animate={{ x: 0 }}
            exit={{ x: '-100%' }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className="fixed inset-y-0 end-0 z-50 flex w-full max-w-md flex-col border-s border-[#E7E5E4] bg-white shadow-xl"
            aria-label="سبد خرید"
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-[#E7E5E4] px-6 py-4">
              <div className="flex items-center gap-2.5">
                <ShoppingBag className="h-5 w-5 text-[#14532D]" />
                <h2 className="text-base font-bold text-[#1C1917]">سبد خرید شما</h2>
                <span className="text-xs text-[#57534E] tabular-nums">
                  · {formatWeightKg(cartWeightKg)}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setCartOpen(false)}
                className="flex h-9 w-9 items-center justify-center rounded-lg text-[#57534E] hover:bg-[#FAFAF9] hover:text-[#1C1917] cursor-pointer"
                aria-label="بستن سبد خرید"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Items */}
            <div className="flex-1 overflow-y-auto px-6 py-5">
              {cart.length === 0 ? (
                <div className="flex h-full flex-col items-center justify-center py-16 text-center">
                  <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full border border-[#E7E5E4] bg-[#FAFAF9] text-[#57534E]">
                    <ShoppingBag className="h-6 w-6" />
                  </div>
                  <p className="text-base font-bold text-[#1C1917]">سبد خرید شما خالی است</p>
                  <p className="mt-1.5 max-w-xs text-sm text-[#57534E]">
                    از میان ارقام برنج اصیل فریدونکنار، وزن کیسه دلخواه (۵ تا ۵۰ کیلو) را انتخاب
                    کرده و به سبد اضافه کنید.
                  </p>
                  <button
                    type="button"
                    onClick={() => setCartOpen(false)}
                    className="mt-6 rounded-lg border border-[#E7E5E4] px-5 py-2.5 text-sm font-medium text-[#1C1917] hover:bg-[#FAFAF9] cursor-pointer"
                  >
                    مشاهده ارقام برنج
                  </button>
                </div>
              ) : (
                <ul className="divide-y divide-[#E7E5E4]">
                  {cart.map((item) => (
                    <li key={item.variantId} className="flex gap-4 py-4 first:pt-0">
                      <div className="h-20 w-24 shrink-0 overflow-hidden rounded-lg border border-[#E7E5E4]">
                        <RiceImage
                          src={item.imageUrl}
                          alt={item.productName}
                          aspectClass="h-full w-full"
                        />
                      </div>
                      <div className="flex flex-1 flex-col justify-between">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <Link
                              href={`/products/${item.slug}`}
                              onClick={() => setCartOpen(false)}
                              className="text-sm font-bold text-[#1C1917] hover:text-[#14532D]"
                            >
                              {item.productName}
                            </Link>
                            <p className="mt-0.5 text-xs text-[#57534E] tabular-nums">
                              کیسه {formatNumberFa(item.weightKg)} کیلویی ·{' '}
                              {formatToman(item.unitPrice)}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => removeFromCart(item.variantId)}
                            className="p-1 text-[#57534E] hover:text-red-600 cursor-pointer"
                            aria-label="حذف از سبد"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>

                        <div className="mt-3 flex items-center justify-between">
                          <div className="inline-flex items-center rounded-md border border-[#E7E5E4] bg-[#FAFAF9]">
                            <button
                              type="button"
                              onClick={() => updateCartQuantity(item.variantId, item.quantity - 1)}
                              className="flex h-8 w-8 items-center justify-center text-[#1C1917] hover:bg-white cursor-pointer"
                              aria-label="کاهش تعداد"
                            >
                              <Minus className="h-3.5 w-3.5" />
                            </button>
                            <span className="w-8 text-center text-sm font-bold tabular-nums text-[#1C1917]">
                              {formatNumberFa(item.quantity)}
                            </span>
                            <button
                              type="button"
                              onClick={() => updateCartQuantity(item.variantId, item.quantity + 1)}
                              disabled={item.quantity >= item.maxStock}
                              className="flex h-8 w-8 items-center justify-center text-[#1C1917] hover:bg-white disabled:opacity-40 cursor-pointer"
                              aria-label="افزایش تعداد"
                            >
                              <Plus className="h-3.5 w-3.5" />
                            </button>
                          </div>
                          <span className="text-sm font-bold tabular-nums text-[#14532D]">
                            {formatToman(item.unitPrice * item.quantity)}
                          </span>
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {/* Footer Summary */}
            {cart.length > 0 && (
              <div className="border-t border-[#E7E5E4] bg-[#FAFAF9] px-6 py-5">
                <div className="space-y-2 text-sm">
                  <div className="flex items-center justify-between text-[#57534E]">
                    <span>وزن کل سفارش</span>
                    <span className="tabular-nums font-medium text-[#1C1917]">
                      {formatWeightKg(cartWeightKg)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-base font-bold text-[#1C1917]">
                    <span>جمع کالاها</span>
                    <span className="tabular-nums text-[#14532D]">{formatToman(cartSubtotal)}</span>
                  </div>
                  <p className="text-xs text-[#57534E]">
                    هزینه ارسال (باربری / تیپاکس / پست) در مرحله بعد بر اساس وزن دقیق محاسبه می‌شود.
                  </p>
                </div>

                <Link
                  href="/checkout"
                  onClick={() => setCartOpen(false)}
                  className="mt-4 flex w-full items-center justify-center gap-2 rounded-lg bg-[#14532D] px-5 py-3 text-sm font-bold text-white transition-colors hover:bg-[#0F4223]"
                >
                  <span>ادامه و تکمیل سفارش</span>
                  <ArrowLeft className="h-4 w-4" />
                </Link>
              </div>
            )}
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}
