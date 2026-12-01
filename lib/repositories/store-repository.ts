import { getPrismaClient } from '../prisma';
import {
  SEED_ACCOUNTING_ENTRIES,
  SEED_BATCHES,
  SEED_CHANNEL_LOGS,
  SEED_ORDERS,
  SEED_PRODUCTS,
  SEED_WHOLESALE_CUSTOMERS,
} from '../seed-data';
import { calculateShippingCost } from '../format';
import type {
  AccountingCategory,
  AccountingEntryDTO,
  AccountingType,
  ChannelSyncLogDTO,
  CheckStatus,
  CropSeason,
  HarvestBatchDTO,
  InventoryStage,
  OrderChannel,
  OrderDTO,
  OrderStatus,
  PaymentMethod,
  ProductDTO,
  ShippingMethod,
  SyncChannel,
  SyncStatus,
  WholesaleCustomerDTO,
} from '../types';

interface InMemoryState {
  products: ProductDTO[];
  batches: HarvestBatchDTO[];
  orders: OrderDTO[];
  accountingEntries: AccountingEntryDTO[];
  wholesaleCustomers: WholesaleCustomerDTO[];
  channelLogs: ChannelSyncLogDTO[];
}

const globalForStore = globalThis as unknown as {
  keshtnabMemoryStore?: InMemoryState;
};

function getMemoryStore(): InMemoryState {
  if (!globalForStore.keshtnabMemoryStore) {
    globalForStore.keshtnabMemoryStore = {
      products: structuredClone(SEED_PRODUCTS),
      batches: structuredClone(SEED_BATCHES),
      orders: structuredClone(SEED_ORDERS),
      accountingEntries: structuredClone(SEED_ACCOUNTING_ENTRIES),
      wholesaleCustomers: structuredClone(SEED_WHOLESALE_CUSTOMERS),
      channelLogs: structuredClone(SEED_CHANNEL_LOGS),
    };
  }
  return globalForStore.keshtnabMemoryStore;
}

function makeId(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

function getTodayJalaliApprox(): string {
  return '1405/09/10';
}

export const storeRepository = {
  async listProducts(): Promise<ProductDTO[]> {
    const prisma = getPrismaClient();
    if (prisma) {
      const rows = await prisma.product.findMany({
        where: { active: true },
        include: { variants: { orderBy: { weightKg: 'asc' } } },
        orderBy: [{ featured: 'desc' }, { createdAt: 'asc' }],
      });
      return rows.map((p) => ({
        id: p.id,
        slug: p.slug,
        name: p.name,
        englishName: p.englishName,
        subtitle: p.subtitle,
        description: p.description,
        harvestYear: p.harvestYear,
        cropSeason: p.cropSeason as CropSeason,
        region: p.region,
        aromaScore: p.aromaScore,
        elongationScore: p.elongationScore,
        cookingQuality: p.cookingQuality,
        purityCertificate: p.purityCertificate,
        purityCode: p.purityCode,
        imageUrl: p.imageUrl,
        featured: p.featured,
        active: p.active,
        basalamProductId: p.basalamProductId,
        basalamSyncedAt: p.basalamSyncedAt?.toISOString() ?? null,
        variants: p.variants.map((v) => ({
          id: v.id,
          productId: v.productId,
          sku: v.sku,
          weightKg: v.weightKg,
          priceToman: v.priceToman,
          wholesalePrice: v.wholesalePrice,
          stockBags: v.stockBags,
          lowStockThreshold: v.lowStockThreshold,
        })),
      }));
    }
    return structuredClone(getMemoryStore().products);
  },

  async getProductBySlug(slug: string): Promise<ProductDTO | null> {
    const prisma = getPrismaClient();
    if (prisma) {
      const p = await prisma.product.findUnique({
        where: { slug },
        include: { variants: { orderBy: { weightKg: 'asc' } } },
      });
      if (!p) return null;
      return {
        id: p.id,
        slug: p.slug,
        name: p.name,
        englishName: p.englishName,
        subtitle: p.subtitle,
        description: p.description,
        harvestYear: p.harvestYear,
        cropSeason: p.cropSeason as CropSeason,
        region: p.region,
        aromaScore: p.aromaScore,
        elongationScore: p.elongationScore,
        cookingQuality: p.cookingQuality,
        purityCertificate: p.purityCertificate,
        purityCode: p.purityCode,
        imageUrl: p.imageUrl,
        featured: p.featured,
        active: p.active,
        basalamProductId: p.basalamProductId,
        basalamSyncedAt: p.basalamSyncedAt?.toISOString() ?? null,
        variants: p.variants.map((v) => ({
          id: v.id,
          productId: v.productId,
          sku: v.sku,
          weightKg: v.weightKg,
          priceToman: v.priceToman,
          wholesalePrice: v.wholesalePrice,
          stockBags: v.stockBags,
          lowStockThreshold: v.lowStockThreshold,
        })),
      };
    }
    const found = getMemoryStore().products.find((p) => p.slug === slug);
    return found ? structuredClone(found) : null;
  },

  async updateVariant(input: {
    variantId: string;
    priceToman?: number;
    wholesalePrice?: number;
    stockBags?: number;
  }): Promise<ProductDTO | null> {
    const prisma = getPrismaClient();
    if (prisma) {
      const updated = await prisma.productVariant.update({
        where: { id: input.variantId },
        data: {
          ...(input.priceToman !== undefined ? { priceToman: input.priceToman } : {}),
          ...(input.wholesalePrice !== undefined ? { wholesalePrice: input.wholesalePrice } : {}),
          ...(input.stockBags !== undefined ? { stockBags: input.stockBags } : {}),
        },
        include: { product: { include: { variants: { orderBy: { weightKg: 'asc' } } } } },
      });
      const p = updated.product;
      return {
        ...p,
        cropSeason: p.cropSeason as CropSeason,
        basalamSyncedAt: p.basalamSyncedAt?.toISOString() ?? null,
      };
    }

    const mem = getMemoryStore();
    for (const p of mem.products) {
      const v = p.variants.find((item) => item.id === input.variantId);
      if (v) {
        if (input.priceToman !== undefined) v.priceToman = input.priceToman;
        if (input.wholesalePrice !== undefined) v.wholesalePrice = input.wholesalePrice;
        if (input.stockBags !== undefined) v.stockBags = Math.max(0, input.stockBags);
        return structuredClone(p);
      }
    }
    return null;
  },

  async listOrders(): Promise<OrderDTO[]> {
    const prisma = getPrismaClient();
    if (prisma) {
      const rows = await prisma.order.findMany({
        include: { items: true },
        orderBy: { createdAt: 'desc' },
      });
      return rows.map((o) => ({
        ...o,
        shippingMethod: o.shippingMethod as ShippingMethod,
        paymentMethod: o.paymentMethod as PaymentMethod,
        channel: o.channel as OrderChannel,
        status: o.status as OrderStatus,
        createdAt: o.createdAt.toISOString(),
      }));
    }
    return structuredClone(getMemoryStore().orders).sort((a, b) =>
      b.createdAt.localeCompare(a.createdAt)
    );
  },

  async findOrderByTrackingCode(code: string): Promise<OrderDTO | null> {
    const normalized = code.trim().toUpperCase();
    const prisma = getPrismaClient();
    if (prisma) {
      const o = await prisma.order.findUnique({
        where: { trackingCode: normalized },
        include: { items: true },
      });
      if (!o) return null;
      return {
        ...o,
        shippingMethod: o.shippingMethod as ShippingMethod,
        paymentMethod: o.paymentMethod as PaymentMethod,
        channel: o.channel as OrderChannel,
        status: o.status as OrderStatus,
        createdAt: o.createdAt.toISOString(),
      };
    }
    const found = getMemoryStore().orders.find(
      (o) => o.trackingCode.toUpperCase() === normalized
    );
    return found ? structuredClone(found) : null;
  },

  async createOrder(input: {
    customerName: string;
    customerPhone: string;
    province: string;
    city: string;
    address: string;
    postalCode?: string;
    shippingMethod: ShippingMethod;
    paymentMethod: PaymentMethod;
    channel?: OrderChannel;
    notes?: string;
    items: Array<{ variantId: string; quantity: number }>;
  }): Promise<OrderDTO> {
    const channel: OrderChannel = input.channel || 'WEBSITE';
    const trackingCode = `KN-1405-${Math.floor(5000 + Math.random() * 4900)}`;

    const prisma = getPrismaClient();
    if (prisma) {
      const variantIds = input.items.map((i) => i.variantId);
      const variants = await prisma.productVariant.findMany({
        where: { id: { in: variantIds } },
        include: { product: true },
      });
      const variantMap = new Map(variants.map((v) => [v.id, v]));

      let subtotalToman = 0;
      let totalWeightKg = 0;
      const preparedItems = input.items.map((reqItem) => {
        const v = variantMap.get(reqItem.variantId);
        if (!v) throw new Error('بسته انتخاب‌شده در انبار یافت نشد.');
        if (v.stockBags < reqItem.quantity) {
          throw new Error(`موجودی ${v.product.name} (${v.weightKg} کیلویی) کافی نیست.`);
        }
        const unitPrice = channel === 'WHOLESALE' ? v.wholesalePrice : v.priceToman;
        const lineTotal = unitPrice * reqItem.quantity;
        subtotalToman += lineTotal;
        totalWeightKg += v.weightKg * reqItem.quantity;
        return {
          variantId: v.id,
          productName: v.product.name,
          weightKg: v.weightKg,
          quantity: reqItem.quantity,
          unitPrice,
          lineTotal,
        };
      });

      const shippingCost = calculateShippingCost(input.shippingMethod, totalWeightKg, subtotalToman);
      const totalToman = subtotalToman + shippingCost;

      const created = await prisma.$transaction(async (tx) => {
        for (const item of preparedItems) {
          await tx.productVariant.update({
            where: { id: item.variantId },
            data: { stockBags: { decrement: item.quantity } },
          });
        }

        const order = await tx.order.create({
          data: {
            trackingCode,
            customerName: input.customerName,
            customerPhone: input.customerPhone,
            province: input.province,
            city: input.city,
            address: input.address,
            postalCode: input.postalCode || null,
            shippingMethod: input.shippingMethod,
            shippingCost,
            subtotalToman,
            totalToman,
            totalWeightKg,
            paymentMethod: input.paymentMethod,
            channel,
            status: 'CONFIRMED',
            notes: input.notes || null,
            items: { create: preparedItems },
          },
          include: { items: true },
        });

        const category: AccountingCategory =
          channel === 'BASALAM'
            ? 'BASALAM_SALE'
            : channel === 'WHOLESALE'
              ? 'WHOLESALE_SALE'
              : 'ONLINE_SALE';

        await tx.accountingEntry.create({
          data: {
            type: 'INCOME',
            category,
            amountToman: totalToman,
            seasonLabel: 'برداشت ۱۴۰۵',
            entryDate: getTodayJalaliApprox(),
            description: `ثبت خودکار سفارش ${trackingCode} — ${input.customerName} (${totalWeightKg} کیلوگرم)`,
            referenceCode: trackingCode,
            orderId: order.id,
          },
        });

        return order;
      });

      return {
        ...created,
        shippingMethod: created.shippingMethod as ShippingMethod,
        paymentMethod: created.paymentMethod as PaymentMethod,
        channel: created.channel as OrderChannel,
        status: created.status as OrderStatus,
        createdAt: created.createdAt.toISOString(),
      };
    }

    const mem = getMemoryStore();
    let subtotalToman = 0;
    let totalWeightKg = 0;
    const preparedItems = input.items.map((reqItem) => {
      let foundProduct: ProductDTO | undefined;
      let foundVariant: ProductDTO['variants'][number] | undefined;
      for (const p of mem.products) {
        const v = p.variants.find((item) => item.id === reqItem.variantId);
        if (v) {
          foundProduct = p;
          foundVariant = v;
          break;
        }
      }
      if (!foundProduct || !foundVariant) {
        throw new Error('بسته انتخاب‌شده در انبار یافت نشد.');
      }
      if (foundVariant.stockBags < reqItem.quantity) {
        throw new Error(`موجودی ${foundProduct.name} (${foundVariant.weightKg} کیلویی) کافی نیست.`);
      }
      const unitPrice = channel === 'WHOLESALE' ? foundVariant.wholesalePrice : foundVariant.priceToman;
      const lineTotal = unitPrice * reqItem.quantity;
      subtotalToman += lineTotal;
      totalWeightKg += foundVariant.weightKg * reqItem.quantity;
      return {
        variant: foundVariant,
        dto: {
          id: makeId('oi'),
          variantId: foundVariant.id,
          productName: foundProduct.name,
          weightKg: foundVariant.weightKg,
          quantity: reqItem.quantity,
          unitPrice,
          lineTotal,
        },
      };
    });

    for (const item of preparedItems) {
      item.variant.stockBags -= item.dto.quantity;
    }

    const shippingCost = calculateShippingCost(input.shippingMethod, totalWeightKg, subtotalToman);
    const totalToman = subtotalToman + shippingCost;
    const nowIso = new Date().toISOString();

    const newOrder: OrderDTO = {
      id: makeId('ord'),
      trackingCode,
      customerName: input.customerName,
      customerPhone: input.customerPhone,
      province: input.province,
      city: input.city,
      address: input.address,
      postalCode: input.postalCode || null,
      shippingMethod: input.shippingMethod,
      shippingCost,
      subtotalToman,
      totalToman,
      totalWeightKg,
      paymentMethod: input.paymentMethod,
      channel,
      status: 'CONFIRMED',
      carrierCode: null,
      notes: input.notes || null,
      createdAt: nowIso,
      items: preparedItems.map((i) => i.dto),
    };

    mem.orders.unshift(newOrder);

    const category: AccountingCategory =
      channel === 'BASALAM'
        ? 'BASALAM_SALE'
        : channel === 'WHOLESALE'
          ? 'WHOLESALE_SALE'
          : 'ONLINE_SALE';

    mem.accountingEntries.unshift({
      id: makeId('acc'),
      type: 'INCOME',
      category,
      amountToman: totalToman,
      seasonLabel: 'برداشت ۱۴۰۵',
      entryDate: getTodayJalaliApprox(),
      description: `ثبت خودکار سفارش ${trackingCode} — ${input.customerName} (${totalWeightKg} کیلوگرم)`,
      referenceCode: trackingCode,
      orderId: newOrder.id,
      createdAt: nowIso,
    });

    return structuredClone(newOrder);
  },

  async updateOrderStatus(input: {
    orderId: string;
    status: OrderStatus;
    carrierCode?: string;
  }): Promise<OrderDTO | null> {
    const prisma = getPrismaClient();
    if (prisma) {
      const updated = await prisma.order.update({
        where: { id: input.orderId },
        data: {
          status: input.status,
          ...(input.carrierCode !== undefined ? { carrierCode: input.carrierCode } : {}),
        },
        include: { items: true },
      });
      return {
        ...updated,
        shippingMethod: updated.shippingMethod as ShippingMethod,
        paymentMethod: updated.paymentMethod as PaymentMethod,
        channel: updated.channel as OrderChannel,
        status: updated.status as OrderStatus,
        createdAt: updated.createdAt.toISOString(),
      };
    }

    const mem = getMemoryStore();
    const target = mem.orders.find((o) => o.id === input.orderId);
    if (!target) return null;
    target.status = input.status;
    if (input.carrierCode !== undefined) target.carrierCode = input.carrierCode;
    return structuredClone(target);
  },

  async listBatches(): Promise<HarvestBatchDTO[]> {
    const prisma = getPrismaClient();
    if (prisma) {
      const rows = await prisma.harvestBatch.findMany({
        include: { product: true },
        orderBy: { createdAt: 'desc' },
      });
      return rows.map((b) => ({
        id: b.id,
        batchCode: b.batchCode,
        productId: b.productId,
        productName: b.product.name,
        cropSeason: b.cropSeason as CropSeason,
        harvestYear: b.harvestYear,
        stage: b.stage as InventoryStage,
        weightKg: b.weightKg,
        millingYieldPct: b.millingYieldPct,
        nimdaneYieldPct: b.nimdaneYieldPct,
        branYieldPct: b.branYieldPct,
        moisturePct: b.moisturePct,
        millName: b.millName,
        notes: b.notes,
        createdAt: b.createdAt.toISOString(),
      }));
    }
    return structuredClone(getMemoryStore().batches).sort((a, b) =>
      b.createdAt.localeCompare(a.createdAt)
    );
  },

  async createBatch(input: {
    productId: string;
    cropSeason: CropSeason;
    harvestYear: number;
    stage: InventoryStage;
    weightKg: number;
    moisturePct?: number;
    millName?: string;
    notes?: string;
  }): Promise<HarvestBatchDTO> {
    const prefix =
      input.stage === 'PADDY'
        ? 'PD'
        : input.stage === 'WHITE_RICE'
          ? 'WR'
          : input.stage === 'NIMDANE'
            ? 'ND'
            : 'BR';
    const batchCode = `${prefix}-${input.harvestYear}-${Math.floor(100 + Math.random() * 899)}`;

    const prisma = getPrismaClient();
    if (prisma) {
      const created = await prisma.harvestBatch.create({
        data: {
          batchCode,
          productId: input.productId,
          cropSeason: input.cropSeason,
          harvestYear: input.harvestYear,
          stage: input.stage,
          weightKg: input.weightKg,
          moisturePct: input.moisturePct ?? null,
          millName: input.millName || 'شالیکوبی مدرن کشت‌ناب',
          notes: input.notes || null,
        },
        include: { product: true },
      });
      return {
        id: created.id,
        batchCode: created.batchCode,
        productId: created.productId,
        productName: created.product.name,
        cropSeason: created.cropSeason as CropSeason,
        harvestYear: created.harvestYear,
        stage: created.stage as InventoryStage,
        weightKg: created.weightKg,
        moisturePct: created.moisturePct,
        millName: created.millName,
        notes: created.notes,
        createdAt: created.createdAt.toISOString(),
      };
    }

    const mem = getMemoryStore();
    const product = mem.products.find((p) => p.id === input.productId);
    if (!product) throw new Error('رقم برنج انتخاب‌شده یافت نشد.');

    const batch: HarvestBatchDTO = {
      id: makeId('batch'),
      batchCode,
      productId: input.productId,
      productName: product.name,
      cropSeason: input.cropSeason,
      harvestYear: input.harvestYear,
      stage: input.stage,
      weightKg: input.weightKg,
      moisturePct: input.moisturePct ?? null,
      millName: input.millName || 'شالیکوبی مدرن کشت‌ناب',
      notes: input.notes || null,
      createdAt: new Date().toISOString(),
    };
    mem.batches.unshift(batch);
    return structuredClone(batch);
  },

  async runMillingConversion(input: {
    paddyBatchId: string;
    paddyInputKg: number;
    wholeRicePct: number;
    nimdanePct: number;
    branPct: number;
    bagWeightKg?: number;
    millingFeeToman?: number;
  }): Promise<{
    whiteRiceKg: number;
    nimdaneKg: number;
    branKg: number;
    huskLossKg: number;
    bagsAdded: number;
    createdBatch: HarvestBatchDTO;
  }> {
    const whiteRiceKg = Math.round(input.paddyInputKg * (input.wholeRicePct / 100) * 10) / 10;
    const nimdaneKg = Math.round(input.paddyInputKg * (input.nimdanePct / 100) * 10) / 10;
    const branKg = Math.round(input.paddyInputKg * (input.branPct / 100) * 10) / 10;
    const huskLossKg = Math.max(0, Math.round((input.paddyInputKg - whiteRiceKg - nimdaneKg - branKg) * 10) / 10);
    const bagWeight = input.bagWeightKg || 10;
    const bagsAdded = Math.floor(whiteRiceKg / bagWeight);

    const prisma = getPrismaClient();
    if (prisma) {
      const paddyBatch = await prisma.harvestBatch.findUnique({
        where: { id: input.paddyBatchId },
        include: { product: { include: { variants: true } } },
      });
      if (!paddyBatch || paddyBatch.stage !== 'PADDY') {
        throw new Error('پارت شلتوک انتخاب‌شده معتبر نیست.');
      }
      if (paddyBatch.weightKg < input.paddyInputKg) {
        throw new Error('موجودی شلتوک این پارت کمتر از مقدار ورودی تبدیل است.');
      }

      const result = await prisma.$transaction(async (tx) => {
        await tx.harvestBatch.update({
          where: { id: paddyBatch.id },
          data: { weightKg: { decrement: input.paddyInputKg } },
        });

        const whiteBatch = await tx.harvestBatch.create({
          data: {
            batchCode: `WR-${paddyBatch.harvestYear}-${Math.floor(100 + Math.random() * 899)}`,
            productId: paddyBatch.productId,
            cropSeason: paddyBatch.cropSeason,
            harvestYear: paddyBatch.harvestYear,
            stage: 'WHITE_RICE',
            weightKg: whiteRiceKg,
            millingYieldPct: input.wholeRicePct,
            nimdaneYieldPct: input.nimdanePct,
            branYieldPct: input.branPct,
            millName: paddyBatch.millName || 'شالیکوبی مدرن کشت‌ناب',
            notes: `تبدیل ${input.paddyInputKg} کیلو شلتوک از پارت ${paddyBatch.batchCode}`,
          },
          include: { product: true },
        });

        if (nimdaneKg > 0) {
          await tx.harvestBatch.create({
            data: {
              batchCode: `ND-${paddyBatch.harvestYear}-${Math.floor(100 + Math.random() * 899)}`,
              productId: paddyBatch.productId,
              cropSeason: paddyBatch.cropSeason,
              harvestYear: paddyBatch.harvestYear,
              stage: 'NIMDANE',
              weightKg: nimdaneKg,
              millName: paddyBatch.millName || 'شالیکوبی مدرن کشت‌ناب',
              notes: `نیم‌دانه حاصل از تبدیل پارت ${paddyBatch.batchCode}`,
            },
          });
        }

        if (branKg > 0) {
          await tx.harvestBatch.create({
            data: {
              batchCode: `BR-${paddyBatch.harvestYear}-${Math.floor(100 + Math.random() * 899)}`,
              productId: paddyBatch.productId,
              cropSeason: paddyBatch.cropSeason,
              harvestYear: paddyBatch.harvestYear,
              stage: 'BRAN',
              weightKg: branKg,
              millName: paddyBatch.millName || 'شالیکوبی مدرن کشت‌ناب',
              notes: `سبوس حاصل از تبدیل پارت ${paddyBatch.batchCode}`,
            },
          });
        }

        const matchingVariant = paddyBatch.product.variants.find((v) => v.weightKg === bagWeight);
        if (matchingVariant && bagsAdded > 0) {
          await tx.productVariant.update({
            where: { id: matchingVariant.id },
            data: { stockBags: { increment: bagsAdded } },
          });
        }

        if (input.millingFeeToman && input.millingFeeToman > 0) {
          await tx.accountingEntry.create({
            data: {
              type: 'EXPENSE',
              category: 'MILLING_FEE',
              amountToman: input.millingFeeToman,
              seasonLabel: 'برداشت ۱۴۰۵',
              entryDate: getTodayJalaliApprox(),
              description: `دستمزد تبدیل شالیکوبی ${input.paddyInputKg} کیلو شلتوک (${paddyBatch.product.name})`,
              referenceCode: whiteBatch.batchCode,
            },
          });
        }

        return whiteBatch;
      });

      return {
        whiteRiceKg,
        nimdaneKg,
        branKg,
        huskLossKg,
        bagsAdded,
        createdBatch: {
          id: result.id,
          batchCode: result.batchCode,
          productId: result.productId,
          productName: result.product.name,
          cropSeason: result.cropSeason as CropSeason,
          harvestYear: result.harvestYear,
          stage: result.stage as InventoryStage,
          weightKg: result.weightKg,
          millingYieldPct: result.millingYieldPct,
          nimdaneYieldPct: result.nimdaneYieldPct,
          branYieldPct: result.branYieldPct,
          millName: result.millName,
          notes: result.notes,
          createdAt: result.createdAt.toISOString(),
        },
      };
    }

    const mem = getMemoryStore();
    const paddyBatch = mem.batches.find(
      (b) => b.id === input.paddyBatchId && b.stage === 'PADDY'
    );
    if (!paddyBatch) throw new Error('پارت شلتوک انتخاب‌شده یافت نشد.');
    if (paddyBatch.weightKg < input.paddyInputKg) {
      throw new Error('موجودی شلتوک این پارت کمتر از وزن ورودی تبدیل است.');
    }

    paddyBatch.weightKg = Math.round((paddyBatch.weightKg - input.paddyInputKg) * 10) / 10;
    const nowIso = new Date().toISOString();

    const whiteBatch: HarvestBatchDTO = {
      id: makeId('batch'),
      batchCode: `WR-${paddyBatch.harvestYear}-${Math.floor(100 + Math.random() * 899)}`,
      productId: paddyBatch.productId,
      productName: paddyBatch.productName,
      cropSeason: paddyBatch.cropSeason,
      harvestYear: paddyBatch.harvestYear,
      stage: 'WHITE_RICE',
      weightKg: whiteRiceKg,
      millingYieldPct: input.wholeRicePct,
      nimdaneYieldPct: input.nimdanePct,
      branYieldPct: input.branPct,
      millName: paddyBatch.millName || 'شالیکوبی مدرن کشت‌ناب',
      notes: `تبدیل ${input.paddyInputKg} کیلو شلتوک از پارت ${paddyBatch.batchCode}`,
      createdAt: nowIso,
    };
    mem.batches.unshift(whiteBatch);

    if (nimdaneKg > 0) {
      mem.batches.unshift({
        id: makeId('batch'),
        batchCode: `ND-${paddyBatch.harvestYear}-${Math.floor(100 + Math.random() * 899)}`,
        productId: paddyBatch.productId,
        productName: paddyBatch.productName,
        cropSeason: paddyBatch.cropSeason,
        harvestYear: paddyBatch.harvestYear,
        stage: 'NIMDANE',
        weightKg: nimdaneKg,
        millName: paddyBatch.millName || 'شالیکوبی مدرن کشت‌ناب',
        notes: `نیم‌دانه حاصل از تبدیل پارت ${paddyBatch.batchCode}`,
        createdAt: nowIso,
      });
    }

    if (branKg > 0) {
      mem.batches.unshift({
        id: makeId('batch'),
        batchCode: `BR-${paddyBatch.harvestYear}-${Math.floor(100 + Math.random() * 899)}`,
        productId: paddyBatch.productId,
        productName: paddyBatch.productName,
        cropSeason: paddyBatch.cropSeason,
        harvestYear: paddyBatch.harvestYear,
        stage: 'BRAN',
        weightKg: branKg,
        millName: paddyBatch.millName || 'شالیکوبی مدرن کشت‌ناب',
        notes: `سبوس حاصل از تبدیل پارت ${paddyBatch.batchCode}`,
        createdAt: nowIso,
      });
    }

    const product = mem.products.find((p) => p.id === paddyBatch.productId);
    const matchingVariant = product?.variants.find((v) => v.weightKg === bagWeight);
    if (matchingVariant && bagsAdded > 0) {
      matchingVariant.stockBags += bagsAdded;
    }

    if (input.millingFeeToman && input.millingFeeToman > 0) {
      mem.accountingEntries.unshift({
        id: makeId('acc'),
        type: 'EXPENSE',
        category: 'MILLING_FEE',
        amountToman: input.millingFeeToman,
        seasonLabel: 'برداشت ۱۴۰۵',
        entryDate: getTodayJalaliApprox(),
        description: `دستمزد تبدیل شالیکوبی ${input.paddyInputKg} کیلو شلتوک (${paddyBatch.productName})`,
        referenceCode: whiteBatch.batchCode,
        createdAt: nowIso,
      });
    }

    return {
      whiteRiceKg,
      nimdaneKg,
      branKg,
      huskLossKg,
      bagsAdded,
      createdBatch: structuredClone(whiteBatch),
    };
  },

  async listAccountingEntries(): Promise<AccountingEntryDTO[]> {
    const prisma = getPrismaClient();
    if (prisma) {
      const rows = await prisma.accountingEntry.findMany({
        orderBy: { createdAt: 'desc' },
      });
      return rows.map((a) => ({
        ...a,
        type: a.type as AccountingType,
        category: a.category as AccountingCategory,
        createdAt: a.createdAt.toISOString(),
      }));
    }
    return structuredClone(getMemoryStore().accountingEntries).sort((a, b) =>
      b.createdAt.localeCompare(a.createdAt)
    );
  },

  async createAccountingEntry(input: {
    type: AccountingType;
    category: AccountingCategory;
    amountToman: number;
    seasonLabel: string;
    entryDate: string;
    description: string;
    referenceCode?: string;
    wholesaleCustomerId?: string;
  }): Promise<AccountingEntryDTO> {
    const prisma = getPrismaClient();
    if (prisma) {
      const created = await prisma.accountingEntry.create({
        data: {
          type: input.type,
          category: input.category,
          amountToman: input.amountToman,
          seasonLabel: input.seasonLabel,
          entryDate: input.entryDate,
          description: input.description,
          referenceCode: input.referenceCode || null,
          wholesaleCustomerId: input.wholesaleCustomerId || null,
        },
      });
      return {
        ...created,
        type: created.type as AccountingType,
        category: created.category as AccountingCategory,
        createdAt: created.createdAt.toISOString(),
      };
    }

    const mem = getMemoryStore();
    const entry: AccountingEntryDTO = {
      id: makeId('acc'),
      type: input.type,
      category: input.category,
      amountToman: input.amountToman,
      seasonLabel: input.seasonLabel,
      entryDate: input.entryDate,
      description: input.description,
      referenceCode: input.referenceCode || null,
      wholesaleCustomerId: input.wholesaleCustomerId || null,
      createdAt: new Date().toISOString(),
    };
    mem.accountingEntries.unshift(entry);
    return structuredClone(entry);
  },

  async deleteAccountingEntry(id: string): Promise<boolean> {
    const prisma = getPrismaClient();
    if (prisma) {
      await prisma.accountingEntry.delete({ where: { id } });
      return true;
    }
    const mem = getMemoryStore();
    const idx = mem.accountingEntries.findIndex((a) => a.id === id);
    if (idx === -1) return false;
    mem.accountingEntries.splice(idx, 1);
    return true;
  },

  async listWholesaleCustomers(): Promise<WholesaleCustomerDTO[]> {
    const prisma = getPrismaClient();
    if (prisma) {
      const rows = await prisma.wholesaleCustomer.findMany({
        include: { checks: { orderBy: { dueDate: 'asc' } } },
        orderBy: { balanceToman: 'desc' },
      });
      return rows.map((c) => ({
        ...c,
        checks: c.checks.map((chk) => ({
          ...chk,
          status: chk.status as CheckStatus,
        })),
      }));
    }
    return structuredClone(getMemoryStore().wholesaleCustomers);
  },

  async createWholesaleCustomer(input: {
    name: string;
    businessName: string;
    phone: string;
    city: string;
    creditLimitToman: number;
    balanceToman: number;
    notes?: string;
  }): Promise<WholesaleCustomerDTO> {
    const prisma = getPrismaClient();
    if (prisma) {
      const created = await prisma.wholesaleCustomer.create({
        data: {
          name: input.name,
          businessName: input.businessName,
          phone: input.phone,
          city: input.city,
          creditLimitToman: input.creditLimitToman,
          balanceToman: input.balanceToman,
          notes: input.notes || null,
        },
        include: { checks: true },
      });
      return {
        ...created,
        checks: created.checks.map((chk) => ({ ...chk, status: chk.status as CheckStatus })),
      };
    }

    const mem = getMemoryStore();
    const customer: WholesaleCustomerDTO = {
      id: makeId('wc'),
      name: input.name,
      businessName: input.businessName,
      phone: input.phone,
      city: input.city,
      creditLimitToman: input.creditLimitToman,
      balanceToman: input.balanceToman,
      notes: input.notes || null,
      checks: [],
    };
    mem.wholesaleCustomers.unshift(customer);
    return structuredClone(customer);
  },

  async addWholesaleCheck(input: {
    customerId: string;
    checkNumber: string;
    bankName: string;
    amountToman: number;
    dueDate: string;
    notes?: string;
  }): Promise<WholesaleCustomerDTO | null> {
    const prisma = getPrismaClient();
    if (prisma) {
      await prisma.wholesaleCheck.create({
        data: {
          customerId: input.customerId,
          checkNumber: input.checkNumber,
          bankName: input.bankName,
          amountToman: input.amountToman,
          dueDate: input.dueDate,
          notes: input.notes || null,
        },
      });
      const updated = await prisma.wholesaleCustomer.update({
        where: { id: input.customerId },
        data: { balanceToman: { increment: input.amountToman } },
        include: { checks: true },
      });
      return {
        ...updated,
        checks: updated.checks.map((chk) => ({ ...chk, status: chk.status as CheckStatus })),
      };
    }

    const mem = getMemoryStore();
    const customer = mem.wholesaleCustomers.find((c) => c.id === input.customerId);
    if (!customer) return null;
    customer.checks.push({
      id: makeId('chk'),
      customerId: input.customerId,
      checkNumber: input.checkNumber,
      bankName: input.bankName,
      amountToman: input.amountToman,
      dueDate: input.dueDate,
      status: 'PENDING',
      notes: input.notes || null,
    });
    customer.balanceToman += input.amountToman;
    return structuredClone(customer);
  },

  async updateWholesaleCheckStatus(input: {
    checkId: string;
    status: CheckStatus;
  }): Promise<WholesaleCustomerDTO | null> {
    const prisma = getPrismaClient();
    if (prisma) {
      const existing = await prisma.wholesaleCheck.findUnique({ where: { id: input.checkId } });
      if (!existing) return null;
      await prisma.wholesaleCheck.update({
        where: { id: input.checkId },
        data: { status: input.status },
      });
      if (existing.status !== 'CLEARED' && input.status === 'CLEARED') {
        await prisma.wholesaleCustomer.update({
          where: { id: existing.customerId },
          data: { balanceToman: { decrement: existing.amountToman } },
        });
      }
      const customer = await prisma.wholesaleCustomer.findUnique({
        where: { id: existing.customerId },
        include: { checks: true },
      });
      if (!customer) return null;
      return {
        ...customer,
        checks: customer.checks.map((chk) => ({ ...chk, status: chk.status as CheckStatus })),
      };
    }

    const mem = getMemoryStore();
    for (const c of mem.wholesaleCustomers) {
      const chk = c.checks.find((item) => item.id === input.checkId);
      if (chk) {
        const wasCleared = chk.status === 'CLEARED';
        chk.status = input.status;
        if (!wasCleared && input.status === 'CLEARED') {
          c.balanceToman = Math.max(0, c.balanceToman - chk.amountToman);
        }
        return structuredClone(c);
      }
    }
    return null;
  },

  async listChannelLogs(): Promise<ChannelSyncLogDTO[]> {
    const prisma = getPrismaClient();
    if (prisma) {
      const rows = await prisma.channelSyncLog.findMany({
        orderBy: { createdAt: 'desc' },
        take: 40,
      });
      return rows.map((l) => ({
        ...l,
        channel: l.channel as SyncChannel,
        status: l.status as SyncStatus,
        createdAt: l.createdAt.toISOString(),
      }));
    }
    return structuredClone(getMemoryStore().channelLogs).sort((a, b) =>
      b.createdAt.localeCompare(a.createdAt)
    );
  },

  async recordChannelLog(input: {
    channel: SyncChannel;
    action: string;
    status: SyncStatus;
    itemCount: number;
    summary: string;
    payload?: string;
  }): Promise<ChannelSyncLogDTO> {
    const prisma = getPrismaClient();
    if (prisma) {
      const created = await prisma.channelSyncLog.create({
        data: {
          channel: input.channel,
          action: input.action,
          status: input.status,
          itemCount: input.itemCount,
          summary: input.summary,
          payload: input.payload || null,
        },
      });
      if (input.channel === 'BASALAM') {
        await prisma.product.updateMany({
          where: { active: true },
          data: { basalamSyncedAt: new Date() },
        });
      }
      return {
        ...created,
        channel: created.channel as SyncChannel,
        status: created.status as SyncStatus,
        createdAt: created.createdAt.toISOString(),
      };
    }

    const mem = getMemoryStore();
    const nowIso = new Date().toISOString();
    if (input.channel === 'BASALAM') {
      for (const p of mem.products) {
        p.basalamSyncedAt = nowIso;
      }
    }
    const log: ChannelSyncLogDTO = {
      id: makeId('sync'),
      channel: input.channel,
      action: input.action,
      status: input.status,
      itemCount: input.itemCount,
      summary: input.summary,
      payload: input.payload || null,
      createdAt: nowIso,
    };
    mem.channelLogs.unshift(log);
    return structuredClone(log);
  },
};
