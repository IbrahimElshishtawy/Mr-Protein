export type Language = 'ar' | 'en';

export interface LocalizedText {
  ar: string;
  en: string;
}

export type AvailabilityStatus = 'in_stock' | 'low_stock' | 'out_of_stock' | 'pre_order' | 'unknown';

export type OrderStatus =
  | 'pending'
  | 'contacted'
  | 'confirmed'
  | 'preparing'
  | 'ready'
  | 'completed'
  | 'cancelled';

export interface ProductImage {
  mainWebp: string;
  cardWebp: string;
  thumbWebp: string;
  fallbackJpg: string;
  storagePath: string;
  alt: LocalizedText;
  isPrimary?: boolean;
}

export interface Product {
  id: string;
  slug: string;
  sku: string;
  packagingBrand: string;
  name: LocalizedText;
  shortDescription: LocalizedText;
  description: LocalizedText;
  categoryId: string;
  collectionIds: string[];
  price: number | null;
  compareAtPrice?: number | null;
  currency: string;
  availability: AvailabilityStatus;
  sizeText?: string;
  images: ProductImage[];
  benefits: {
    ar: string[];
    en: string[];
  };
  ingredients: {
    verified: boolean;
    keyIngredients: LocalizedText[];
    fullInci?: string;
  };
  usageInstructions: {
    ar: string[];
    en: string[];
  };
  hairTypes: LocalizedText[];
  isBestSeller?: boolean;
  isFeatured?: boolean;
  published: boolean;
  missingFields: string[];
  updatedAt?: string;
}

export interface Category {
  id: string;
  slug: string;
  name: LocalizedText;
  description: LocalizedText;
  order: number;
  published: boolean;
}

export interface Collection {
  id: string;
  slug: string;
  name: LocalizedText;
  subtitle: LocalizedText;
  description: LocalizedText;
  image: string;
  featured: boolean;
  published: boolean;
}

export interface Bundle {
  id: string;
  slug: string;
  name: LocalizedText;
  description: LocalizedText;
  productIds: string[];
  price: number | null;
  compareAtPrice?: number | null;
  currency: string;
  availability: AvailabilityStatus;
  image: string;
  published: boolean;
  missingFields: string[];
}

export interface Article {
  id: string;
  slug: string;
  title: LocalizedText;
  excerpt: LocalizedText;
  content: LocalizedText;
  category: LocalizedText;
  readTimeMinutes: number;
  coverImage: string;
  relatedProductIds: string[];
  publishedAt: string;
  published: boolean;
}

export interface Testimonial {
  id: string;
  customerName: string;
  city: string;
  quote: LocalizedText;
  productId?: string;
  verified: boolean;
  published: boolean;
}

export interface Promotion {
  id: string;
  title: LocalizedText;
  code?: string;
  description: LocalizedText;
  discountPercent?: number | null;
  active: boolean;
  startsAt?: string;
  endsAt?: string;
}

export interface SiteSettings {
  brandName: string;
  whatsappNumber: string;
  whatsappBusinessHours: LocalizedText;
  currency: string;
  deliveryFee: number | null;
  freeDeliveryThreshold?: number | null;
  governorates: string[];
  contactEmail?: string;
  instagramUrl?: string;
  facebookUrl?: string;
  tiktokUrl?: string;
  heroTitle: LocalizedText;
  heroSubtitle: LocalizedText;
  heroImage: string;
  showTestimonials: boolean;
}

export interface BagItem {
  productId: string;
  slug: string;
  sku: string;
  name: LocalizedText;
  packagingBrand: string;
  sizeText?: string;
  image: string;
  unitPrice: number | null;
  currency: string;
  quantity: number;
  availability: AvailabilityStatus;
}

export interface CustomerOrderInput {
  customerName: string;
  phone: string;
  whatsappPhone?: string;
  governorate: string;
  city: string;
  fullAddress: string;
  deliveryNotes?: string;
  orderNotes?: string;
}

export interface OrderItemSnapshot {
  productId: string;
  slug: string;
  sku: string;
  name: LocalizedText;
  packagingBrand: string;
  sizeText?: string;
  quantity: number;
  unitPrice: number | null;
  lineTotal: number | null;
}

export interface OrderRecord {
  id: string;
  orderRef: string;
  customer: CustomerOrderInput;
  items: OrderItemSnapshot[];
  subtotal: number | null;
  deliveryCost: number | null;
  total: number | null;
  hasUnpricedItems: boolean;
  currency: string;
  status: OrderStatus;
  adminNotes?: string;
  publicNote?: string;
  createdAt: string;
  updatedAt: string;
}

export interface OrderStatusHistoryEntry {
  id: string;
  orderId: string;
  orderRef: string;
  fromStatus: OrderStatus | null;
  toStatus: OrderStatus;
  note?: string;
  changedBy: string;
  changedAt: string;
}

export interface CustomerSummary {
  id: string;
  name: string;
  phone: string;
  governorate: string;
  city: string;
  ordersCount: number;
  lastOrderRef: string;
  lastOrderAt: string;
}

export * from './support';
