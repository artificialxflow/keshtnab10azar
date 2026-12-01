import type {
  AccountingCategory,
  CheckStatus,
  CropSeason,
  InventoryStage,
  OrderChannel,
  OrderStatus,
  PaymentMethod,
  ShippingMethod,
} from './types';

const PERSIAN_DIGITS = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'];

export function toPersianDigits(input: string | number): string {
  return String(input).replace(/\d/g, (d) => PERSIAN_DIGITS[Number(d)] ?? d);
}

export function formatToman(amount: number): string {
  const formatted = new Intl.NumberFormat('fa-IR').format(Math.round(amount));
  return `${formatted} تومان`;
}

export function formatNumberFa(value: number): string {
  return new Intl.NumberFormat('fa-IR').format(value);
}

export function formatWeightKg(kg: number): string {
  return `${new Intl.NumberFormat('fa-IR', { maximumFractionDigits: 1 }).format(kg)} کیلوگرم`;
}

export function calculateShippingCost(
  method: ShippingMethod,
  totalWeightKg: number,
  subtotalToman: number
): number {
  if (totalWeightKg <= 0) return 0;
  // Free shipping on barbari for orders above 30,000,000 Toman
  if (method === 'BARBARI') {
    if (subtotalToman >= 35_000_000) return 0;
    const base = 180_000;
    const perKg = 4_500;
    return base + Math.ceil(totalWeightKg) * perKg;
  }
  if (method === 'TIPAX') {
    const base = 145_000;
    const perKg = 11_000;
    return base + Math.ceil(totalWeightKg) * perKg;
  }
  // POST
  const base = 95_000;
  const perKg = 8_500;
  return base + Math.ceil(totalWeightKg) * perKg;
}

export const CROP_SEASON_LABELS: Record<CropSeason, string> = {
  FIRST_CROP: 'کشت اول (تابستان)',
  SECOND_CROP: 'کشت دوم (پاییزه)',
};

export const INVENTORY_STAGE_LABELS: Record<InventoryStage, string> = {
  PADDY: 'شلتوک (جو)',
  WHITE_RICE: 'برنج سفید سورت‌شده',
  NIMDANE: 'نیم‌دانه معطر',
  BRAN: 'سبوس برنج',
};

export const SHIPPING_METHOD_LABELS: Record<ShippingMethod, string> = {
  BARBARI: 'باربری اختصاصی شمال (مناسب وزن بالا)',
  TIPAX: 'تیپاکس اکسپرس (تحویل درب منزل)',
  POST: 'پست پیشتاز سراسری',
};

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  ONLINE: 'پرداخت آنلاین (درگاه بانکی)',
  CARD_TO_CARD: 'کارت‌به‌کارت / واریز مستقیم شالیکوبی',
  WHOLESALE_CREDIT: 'تسویه بنکداری / چکی (مشتریان عمده)',
};

export const ORDER_CHANNEL_LABELS: Record<OrderChannel, string> = {
  WEBSITE: 'وب‌سایت کشت‌ناب',
  BASALAM: 'غرفه باسلام',
  WHOLESALE: 'فروش حضوری / بنکداری',
  EITAA: 'کانال ایتا',
  RUBIKA: 'کانال روبیکا',
};

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  PENDING: 'در انتظار تایید',
  CONFIRMED: 'تاییدشده',
  SORTING: 'در حال سورتینگ و کیسه‌گیری',
  SHIPPED: 'تحویل به باربری / ارسال‌شده',
  DELIVERED: 'تحویل داده‌شده',
  CANCELLED: 'لغوشده',
};

export const ACCOUNTING_CATEGORY_LABELS: Record<AccountingCategory, string> = {
  ONLINE_SALE: 'فروش آنلاین وب‌سایت',
  WHOLESALE_SALE: 'فروش عمده و بنکداری',
  BASALAM_SALE: 'فروش غرفه باسلام',
  SEED_TRANSPLANT: 'بذر، خزانه و نشاء',
  FERTILIZER_PESTICIDE: 'کود، سم و تغذیه شالیزار',
  LABOR: 'دستمزد کارگر و برداشت',
  MILLING_FEE: 'کارمزد شالیکوبی و بوجاری',
  PACKAGING_SACKS: 'کیسه، دوخت و بسته‌بندی',
  SHIPPING_LOGISTICS: 'کرایه حمل و باربری',
  OTHER: 'سایر هزینه‌ها / درآمدها',
};

export const CHECK_STATUS_LABELS: Record<CheckStatus, string> = {
  PENDING: 'در انتظار سررسید',
  CLEARED: 'پاس‌شده',
  BOUNCED: 'برگشت‌خورده / نیاز به پیگیری',
};
