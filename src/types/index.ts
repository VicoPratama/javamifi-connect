export const REGIONS = ["Asia", "Europe", "Americas", "Oceania", "Middle East"] as const;
export type Region = (typeof REGIONS)[number];

export const PAYMENT_STATUSES = ["pending", "challenge", "paid", "failed", "expired", "cancelled", "refunded"] as const;
export type PaymentStatus = (typeof PAYMENT_STATUSES)[number];
export const FULFILLMENT_STATUSES = ["unfulfilled", "processing", "ready", "shipped", "completed", "cancelled"] as const;
export type FulfillmentStatus = (typeof FULFILLMENT_STATUSES)[number];

export interface Category {
  id: string;
  slug: string;
  name: string;
  description: string;
  isPhysical: boolean;
  isActive: boolean;
  sortOrder: number;
  productCount: number;
}

export interface Destination {
  id: string;
  code: string;
  isoNumeric: string | null;
  name: string;
  region: Region;
  capital: string | null;
  currencyCode: string | null;
  headline: string;
  description: string;
  cities: string[];
  imageUrl: string;
  networkProvider: string | null;
  networkType: string | null;
  latitude: number;
  longitude: number;
  isFeatured: boolean;
  isPopular: boolean;
  status: "active" | "draft";
  sortOrder: number;
  isDemo: boolean;
  /** Derived from active products. */
  productCount: number;
  startingPrice: number | null;
  categories: string[];
}

export interface Variant {
  id: string;
  dataGb: number | null;
  validityDays: number;
  price: number;
  isDefault: boolean;
}

export interface Product {
  id: string;
  slug: string;
  name: string;
  tagline: string;
  description: string;
  imageUrl: string;
  badge: string | null;
  categoryId: string;
  categorySlug: string;
  categoryName: string;
  isPhysical: boolean;
  networkProvider: string | null;
  networkType: string | null;
  hotspot: boolean;
  features: string[];
  activationSteps: string[];
  supportedDevices: string[];
  stock: number | null;
  status: "active" | "draft" | "archived";
  isFeatured: boolean;
  sortOrder: number;
  isDemo: boolean;
  destinations: { code: string; name: string; isPrimary: boolean }[];
  variants: Variant[];
}

export interface CartLine {
  variantId: string;
  quantity: number;
}

export interface QuoteLine extends CartLine {
  productId: string;
  slug: string;
  name: string;
  categorySlug: string;
  categoryName: string;
  destination: string;
  imageUrl: string;
  dataGb: number | null;
  validityDays: number;
  unitPrice: number;
  lineTotal: number;
  activationSteps: string[];
  siblings: Variant[];
  /** Set when the line cannot be bought as requested. */
  issue: string | null;
}

export interface Quote {
  lines: QuoteLine[];
  removed: string[];
  subtotal: number;
  discount: number;
  total: number;
  coupon: { code: string; percentOff: number; applied: boolean; message: string } | null;
  charge: { amountIdr: number; rate: number; source: string };
}

export interface TrackedOrder {
  reference: string;
  customerName: string;
  createdAt: string;
  paidAt: string | null;
  travelDate: string | null;
  destination: string;
  subtotal: number;
  discount: number;
  total: number;
  couponCode: string | null;
  paymentStatus: PaymentStatus;
  fulfillmentStatus: FulfillmentStatus;
  isDemo: boolean;
  payment: { provider: "midtrans" | "mock"; type: string | null; chargeAmount: number } | null;
  items: {
    name: string;
    categorySlug: string;
    destination: string;
    dataGb: number | null;
    validityDays: number;
    quantity: number;
    lineTotal: number;
    activationSteps: string[];
  }[];
  events: { type: string; message: string; createdAt: string }[];
}

export interface Faq {
  id: string;
  question: string;
  answer: string;
  topic: string;
  isActive: boolean;
  sortOrder: number;
}

export interface Banner {
  id: string;
  title: string;
  body: string;
  ctaLabel: string;
  ctaHref: string;
  couponCode: string | null;
  isActive: boolean;
  sortOrder: number;
}

export interface SiteContent {
  hero: { headline: string; headlineAccent: string; subtext: string; imageUrl: string };
  footer: { tagline: string; note: string };
  testimonials: { quote: string; name: string; context: string }[];
}

export interface CountryInfo {
  code: string;
  code3: string;
  name: string;
  region: string;
  capital: string | null;
  currencies: { code: string; name: string; symbol: string | null }[];
  flagUrl: string | null;
}
