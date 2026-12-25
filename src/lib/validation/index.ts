import { z } from "zod";
import { FULFILLMENT_STATUSES, REGIONS } from "@/types";

/** Trims and removes control characters and angle brackets from free text. */
const text = (max: number, label = "This field") =>
  z.string().transform((v) => v.replace(/[\u0000-\u001f\u007f<>]/g, " ").replace(/ {2,}/g, " ").trim())
    .pipe(z.string().min(1, `${label} is required.`).max(max, `${label} must be ${max} characters or fewer.`));
const optionalText = (max: number) =>
  z.string().nullish().transform((v) => v?.replace(/[\u0000-\u001f\u007f<>]/g, " ").trim() || null).pipe(z.string().max(max).nullable());
const longText = (max: number) => z.string().trim().max(max, `Use ${max} characters or fewer.`).default("");

export const emailSchema = z.string().trim().toLowerCase().pipe(z.email("Enter a valid email address.").max(200));

export const cartLines = z.array(z.object({ variantId: z.uuid(), quantity: z.number().int().min(1).max(20) })).max(30);
export const quoteSchema = z.object({ lines: cartLines, coupon: z.string().max(40).nullish() });

export const PAYMENT_METHODS = ["card", "ewallet", "bank_transfer"] as const;

export const customerSchema = z.object({
  name: text(120, "Full name"),
  email: emailSchema,
  phone: z.string().trim().regex(/^\+?[0-9][0-9 ()-]{7,19}$/, "Enter a phone number with country code, for example +62 812 3456 7890."),
  destination: text(120, "Destination"),
  travelDate: z.union([z.literal(""), z.iso.date("Choose a valid date.")]).nullish()
    .transform((v) => v || null)
    .refine((v) => !v || v >= new Date(Date.now() - 864e5).toISOString().slice(0, 10), "Departure date cannot be in the past."),
  paymentMethod: z.enum(PAYMENT_METHODS),
});
export const orderSchema = customerSchema.extend({
  lines: cartLines.min(1, "Your cart is empty."),
  coupon: z.string().max(40).nullish(),
  /** Total the customer saw. A mismatch stops the order instead of silently charging another amount. */
  expectedTotal: z.number().nonnegative(),
  idempotencyKey: z.uuid(),
});

const orderAccess = { reference: z.string().trim().toUpperCase().regex(/^JM-[A-Z0-9-]{4,24}$/, "Use the format JM-XXXX-XXXXXXXX."), token: z.uuid() };
export const orderAccessSchema = z.object(orderAccess);
export const mockPaymentSchema = z.object({ ...orderAccess, outcome: z.enum(["success", "pending", "decline", "expire"]) });
export const trackSchema = z.object({ reference: orderAccess.reference, email: emailSchema });

export const loginSchema = z.object({ email: emailSchema, password: z.string().min(1, "Enter your password.").max(200) });
export const signUpSchema = z.object({
  name: text(120, "Full name"),
  email: emailSchema,
  password: z.string().min(10, "Use at least 10 characters.").max(200),
});

export const USAGE_KEYS = ["maps", "social", "calls", "streaming", "work"] as const;
export const requirementsSchema = z.object({
  destinationCode: z.string().length(2).nullable().default(null),
  days: z.number().int().min(1).max(180).nullable().default(null),
  travelers: z.number().int().min(1).max(20).nullable().default(null),
  usage: z.array(z.enum(USAGE_KEYS)).default([]),
  dataGb: z.number().positive().max(500).nullable().default(null),
  budgetUsd: z.number().positive().max(10000).nullable().default(null),
});
export type Requirements = z.infer<typeof requirementsSchema>;
export const assistantSchema = z.object({
  message: z.string().trim().min(1, "Type a question first.").max(600, "Keep your message under 600 characters."),
  context: requirementsSchema.optional(),
});

// ── CMS
const slug = z.string().trim().toLowerCase().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "Use lowercase letters, numbers and hyphens.").max(100);
const imageUrl = z.string().trim().max(500).refine(
  (v) => /^\/(?!\/)[\w\-./]+$/.test(v) || /^https:\/\/images\.unsplash\.com\//.test(v) || /^https:\/\/[\w-]+\.supabase\.co\/storage\//.test(v),
  "Upload an image, or use a path such as /images/japan.webp or an images.unsplash.com URL.",
);
const href = z.string().trim().max(300).refine((v) => v === "" || /^\/(?!\/)/.test(v) || /^https:\/\//.test(v), "Start links with / or https://.");
const stringList = z.array(z.string().trim().min(1).max(300)).max(20).default([]);
const sortOrder = z.coerce.number().int().min(0).max(9999).default(0);

export const variantSchema = z.object({
  id: z.uuid().nullish(),
  dataGb: z.coerce.number().positive("Data must be above 0.").max(9999).nullable(),
  validityDays: z.coerce.number().int().min(1, "At least 1 day.").max(365, "At most 365 days."),
  price: z.coerce.number().positive("Enter a price above 0.").max(99999).multipleOf(0.01, "Use at most two decimals."),
  isDefault: z.boolean().default(false),
});
export const productSchema = z.object({
  name: text(120, "Name"),
  slug,
  categoryId: z.uuid("Choose a category."),
  tagline: longText(160),
  description: longText(2000),
  imageUrl,
  badge: optionalText(40),
  networkProvider: optionalText(120),
  networkType: optionalText(40),
  hotspot: z.boolean().default(true),
  features: stringList,
  activationSteps: stringList,
  supportedDevices: stringList,
  stock: z.coerce.number().int().min(0).max(1_000_000).nullable(),
  status: z.enum(["active", "draft", "archived"]),
  isFeatured: z.boolean().default(false),
  sortOrder,
  destinationCodes: z.array(z.string().length(2)).min(1, "Choose at least one destination."),
  variants: z.array(variantSchema).min(1, "Add at least one plan option.").max(40)
    .refine((v) => new Set(v.map((x) => `${x.dataGb}/${x.validityDays}`)).size === v.length, "Two options share the same data and validity."),
});
export const destinationSchema = z.object({
  code: z.string().trim().toUpperCase().regex(/^[A-Z]{2}$/, "Use the two-letter country code."),
  isoNumeric: z.string().trim().regex(/^\d{3}$/, "Use the three-digit ISO number.").nullable().or(z.literal("").transform(() => null)),
  name: text(80, "Country name"),
  region: z.enum(REGIONS),
  capital: optionalText(80),
  currencyCode: optionalText(3),
  headline: longText(120),
  description: longText(1200),
  cities: stringList,
  imageUrl,
  networkProvider: optionalText(120),
  networkType: optionalText(40),
  latitude: z.coerce.number().min(-90).max(90),
  longitude: z.coerce.number().min(-180).max(180),
  isFeatured: z.boolean().default(false),
  isPopular: z.boolean().default(false),
  status: z.enum(["active", "draft"]),
  sortOrder,
});
export const categorySchema = z.object({
  name: text(60, "Name"), slug, description: longText(300), isPhysical: z.boolean().default(false), isActive: z.boolean().default(true), sortOrder,
});
export const orderUpdateSchema = z.object({ fulfillmentStatus: z.enum(FULFILLMENT_STATUSES) }).strict();

export const faqSchema = z.object({ question: text(200, "Question"), answer: text(1000, "Answer"), topic: z.enum(["general", "esim", "device", "orders"]), isActive: z.boolean().default(true), sortOrder });
export const bannerSchema = z.object({
  title: text(120, "Title"), body: longText(300), ctaLabel: longText(40), ctaHref: href,
  couponCode: z.string().trim().toUpperCase().max(40).nullish().transform((v) => v || null), isActive: z.boolean().default(true), sortOrder,
});
export const contentSchemas = {
  hero: z.object({ headline: text(60, "Headline"), headlineAccent: text(60, "Accent line"), subtext: text(300, "Supporting text"), imageUrl }),
  footer: z.object({ tagline: text(200, "Tagline"), note: text(300, "Note") }),
  testimonials: z.array(z.object({ quote: text(400, "Quote"), name: text(80, "Name"), context: text(80, "Context") })).max(6),
} as const;
export const contentPatchSchema = z.object({
  hero: contentSchemas.hero.optional(),
  footer: contentSchemas.footer.optional(),
  testimonials: contentSchemas.testimonials.optional(),
  featuredDestinationIds: z.array(z.uuid()).max(12).optional(),
  featuredProductIds: z.array(z.uuid()).max(6).optional(),
}).refine((v) => Object.values(v).some((x) => x !== undefined), "Nothing to update.");
