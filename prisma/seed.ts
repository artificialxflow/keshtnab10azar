import { PrismaClient } from '@prisma/client';
import {
  SEED_ACCOUNTING_ENTRIES,
  SEED_BATCHES,
  SEED_CHANNEL_LOGS,
  SEED_ORDERS,
  SEED_PRODUCTS,
  SEED_WHOLESALE_CUSTOMERS,
} from '../lib/seed-data';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding KeshtNab Fereydunkenar PostgreSQL database...');

  for (const p of SEED_PRODUCTS) {
    await prisma.product.upsert({
      where: { slug: p.slug },
      update: {},
      create: {
        id: p.id,
        slug: p.slug,
        name: p.name,
        englishName: p.englishName,
        subtitle: p.subtitle,
        description: p.description,
        harvestYear: p.harvestYear,
        cropSeason: p.cropSeason,
        region: p.region,
        aromaScore: p.aromaScore,
        elongationScore: p.elongationScore,
        cookingQuality: p.cookingQuality,
        purityCertificate: p.purityCertificate,
        purityCode: p.purityCode,
        imageUrl: p.imageUrl,
        featured: p.featured,
        active: p.active,
        basalamProductId: p.basalamProductId ?? null,
        basalamSyncedAt: p.basalamSyncedAt ? new Date(p.basalamSyncedAt) : null,
        variants: {
          create: p.variants.map((v) => ({
            id: v.id,
            sku: v.sku,
            weightKg: v.weightKg,
            priceToman: v.priceToman,
            wholesalePrice: v.wholesalePrice,
            stockBags: v.stockBags,
            lowStockThreshold: v.lowStockThreshold,
          })),
        },
      },
    });
  }

  for (const b of SEED_BATCHES) {
    await prisma.harvestBatch.upsert({
      where: { batchCode: b.batchCode },
      update: {},
      create: {
        id: b.id,
        batchCode: b.batchCode,
        productId: b.productId,
        cropSeason: b.cropSeason,
        harvestYear: b.harvestYear,
        stage: b.stage,
        weightKg: b.weightKg,
        millingYieldPct: b.millingYieldPct ?? null,
        nimdaneYieldPct: b.nimdaneYieldPct ?? null,
        branYieldPct: b.branYieldPct ?? null,
        moisturePct: b.moisturePct ?? null,
        millName: b.millName ?? null,
        notes: b.notes ?? null,
      },
    });
  }

  for (const c of SEED_WHOLESALE_CUSTOMERS) {
    await prisma.wholesaleCustomer.upsert({
      where: { id: c.id },
      update: {},
      create: {
        id: c.id,
        name: c.name,
        businessName: c.businessName,
        phone: c.phone,
        city: c.city,
        creditLimitToman: c.creditLimitToman,
        balanceToman: c.balanceToman,
        notes: c.notes ?? null,
        checks: {
          create: c.checks.map((chk) => ({
            id: chk.id,
            checkNumber: chk.checkNumber,
            bankName: chk.bankName,
            amountToman: chk.amountToman,
            dueDate: chk.dueDate,
            status: chk.status,
            notes: chk.notes ?? null,
          })),
        },
      },
    });
  }

  for (const o of SEED_ORDERS) {
    await prisma.order.upsert({
      where: { trackingCode: o.trackingCode },
      update: {},
      create: {
        id: o.id,
        trackingCode: o.trackingCode,
        customerName: o.customerName,
        customerPhone: o.customerPhone,
        province: o.province,
        city: o.city,
        address: o.address,
        postalCode: o.postalCode ?? null,
        shippingMethod: o.shippingMethod,
        shippingCost: o.shippingCost,
        subtotalToman: o.subtotalToman,
        totalToman: o.totalToman,
        totalWeightKg: o.totalWeightKg,
        paymentMethod: o.paymentMethod,
        channel: o.channel,
        status: o.status,
        carrierCode: o.carrierCode ?? null,
        notes: o.notes ?? null,
        items: {
          create: o.items.map((item) => ({
            id: item.id,
            variantId: item.variantId,
            productName: item.productName,
            weightKg: item.weightKg,
            quantity: item.quantity,
            unitPrice: item.unitPrice,
            lineTotal: item.lineTotal,
          })),
        },
      },
    });
  }

  for (const a of SEED_ACCOUNTING_ENTRIES) {
    await prisma.accountingEntry.upsert({
      where: { id: a.id },
      update: {},
      create: {
        id: a.id,
        type: a.type,
        category: a.category,
        amountToman: a.amountToman,
        seasonLabel: a.seasonLabel,
        entryDate: a.entryDate,
        description: a.description,
        referenceCode: a.referenceCode ?? null,
        orderId: a.orderId ?? null,
        wholesaleCustomerId: a.wholesaleCustomerId ?? null,
      },
    });
  }

  for (const s of SEED_CHANNEL_LOGS) {
    await prisma.channelSyncLog.upsert({
      where: { id: s.id },
      update: {},
      create: {
        id: s.id,
        channel: s.channel,
        action: s.action,
        status: s.status,
        itemCount: s.itemCount,
        summary: s.summary,
        payload: s.payload ?? null,
      },
    });
  }

  console.log('Seeding completed successfully.');
}

main()
  .catch((err) => {
    console.error('Seed failed:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
