import React from 'react';
import { notFound } from 'next/navigation';
import { storeRepository } from '@/lib/repositories/store-repository';
import { StoreHeader } from '@/components/store/StoreHeader';
import { StoreFooter } from '@/components/store/StoreFooter';
import { ProductDetailClient } from '@/components/store/ProductDetailClient';

export const dynamic = 'force-dynamic';

export default async function ProductDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ weight?: string }>;
}) {
  const [{ slug }, query] = await Promise.all([params, searchParams]);
  const product = await storeRepository.getProductBySlug(slug);
  if (!product) {
    notFound();
  }

  const initialWeight = query.weight ? Number(query.weight) : undefined;

  return (
    <div className="flex min-h-screen flex-col bg-[#FAFAF9]">
      <StoreHeader />
      <main className="flex-1">
        <ProductDetailClient product={product} initialWeight={initialWeight} />
      </main>
      <StoreFooter />
    </div>
  );
}
