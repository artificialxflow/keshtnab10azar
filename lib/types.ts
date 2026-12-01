export type CropSeason = 'FIRST_CROP' | 'SECOND_CROP';
export type InventoryStage = 'PADDY' | 'WHITE_RICE' | 'NIMDANE' | 'BRAN';
export type ShippingMethod = 'BARBARI' | 'TIPAX' | 'POST';
export type OrderChannel = 'WEBSITE' | 'BASALAM' | 'WHOLESALE' | 'EITAA' | 'RUBIKA';
export type OrderStatus =
  | 'PENDING'
  | 'CONFIRMED'
  | 'SORTING'
  | 'SHIPPED'
  | 'DELIVERED'
  | 'CANCELLED';
export type PaymentMethod = 'ONLINE' | 'CARD_TO_CARD' | 'WHOLESALE_CREDIT';
export type AccountingType = 'INCOME' | 'EXPENSE';
export type AccountingCategory =
  | 'ONLINE_SALE'
  | 'WHOLESALE_SALE'
  | 'BASALAM_SALE'
  | 'SEED_TRANSPLANT'
  | 'FERTILIZER_PESTICIDE'
  | 'LABOR'
  | 'MILLING_FEE'
  | 'PACKAGING_SACKS'
  | 'SHIPPING_LOGISTICS'
  | 'OTHER';
export type CheckStatus = 'PENDING' | 'CLEARED' | 'BOUNCED';
export type SyncChannel = 'TOROB' | 'BASALAM' | 'EITAA' | 'RUBIKA' | 'INSTAGRAM';
export type SyncStatus = 'SUCCESS' | 'PENDING' | 'MANUAL_REQUIRED' | 'FAILED';
export type UserRole = 'CUSTOMER' | 'ADMIN';

export interface ProductVariantDTO {
  id: string;
  productId: string;
  sku: string;
  weightKg: number;
  priceToman: number;
  wholesalePrice: number;
  stockBags: number;
  lowStockThreshold: number;
}

export interface ProductDTO {
  id: string;
  slug: string;
  name: string;
  englishName: string;
  subtitle: string;
  description: string;
  harvestYear: number;
  cropSeason: CropSeason;
  region: string;
  aromaScore: number;
  elongationScore: number;
  cookingQuality: string;
  purityCertificate: string;
  purityCode: string;
  imageUrl: string;
  featured: boolean;
  active: boolean;
  basalamProductId?: string | null;
  basalamSyncedAt?: string | null;
  variants: ProductVariantDTO[];
}

export interface HarvestBatchDTO {
  id: string;
  batchCode: string;
  productId: string;
  productName: string;
  cropSeason: CropSeason;
  harvestYear: number;
  stage: InventoryStage;
  weightKg: number;
  millingYieldPct?: number | null;
  nimdaneYieldPct?: number | null;
  branYieldPct?: number | null;
  moisturePct?: number | null;
  millName?: string | null;
  notes?: string | null;
  createdAt: string;
}

export interface OrderItemDTO {
  id: string;
  variantId: string;
  productName: string;
  weightKg: number;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
}

export interface OrderDTO {
  id: string;
  trackingCode: string;
  customerName: string;
  customerPhone: string;
  province: string;
  city: string;
  address: string;
  postalCode?: string | null;
  shippingMethod: ShippingMethod;
  shippingCost: number;
  subtotalToman: number;
  totalToman: number;
  totalWeightKg: number;
  paymentMethod: PaymentMethod;
  channel: OrderChannel;
  status: OrderStatus;
  carrierCode?: string | null;
  notes?: string | null;
  createdAt: string;
  items: OrderItemDTO[];
}

export interface WholesaleCheckDTO {
  id: string;
  customerId: string;
  checkNumber: string;
  bankName: string;
  amountToman: number;
  dueDate: string;
  status: CheckStatus;
  notes?: string | null;
}

export interface WholesaleCustomerDTO {
  id: string;
  name: string;
  businessName: string;
  phone: string;
  city: string;
  creditLimitToman: number;
  balanceToman: number; // positive = customer owes us (بدهکار), negative = credit (بستانکار)
  notes?: string | null;
  checks: WholesaleCheckDTO[];
}

export interface AccountingEntryDTO {
  id: string;
  type: AccountingType;
  category: AccountingCategory;
  amountToman: number;
  seasonLabel: string;
  entryDate: string;
  description: string;
  referenceCode?: string | null;
  orderId?: string | null;
  wholesaleCustomerId?: string | null;
  createdAt: string;
}

export interface ChannelSyncLogDTO {
  id: string;
  channel: SyncChannel;
  action: string;
  status: SyncStatus;
  itemCount: number;
  summary: string;
  payload?: string | null;
  createdAt: string;
}

export interface SessionUser {
  phone: string;
  name: string;
  role: UserRole;
  isDemo?: boolean;
}

export interface CartItem {
  variantId: string;
  productId: string;
  slug: string;
  productName: string;
  imageUrl: string;
  weightKg: number;
  unitPrice: number;
  quantity: number;
  maxStock: number;
}
