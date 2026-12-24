import { z } from 'zod';

const SAFE_URL_REGEX = /^(https?:\/\/|\/[^/]|\/$)/i;

export function isSafeMediaOrLinkUrl(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed) return true;
  if (trimmed.startsWith('//')) return false;
  if (/^(javascript|vbscript|data):/i.test(trimmed)) return false;
  return SAFE_URL_REGEX.test(trimmed);
}

const safeUrlSchema = z
  .string()
  .trim()
  .max(600)
  .refine(isSafeMediaOrLinkUrl, 'URL must be a relative path or http(s) URL');

export const localizedTextSchema = z.object({
  en: z.string().trim().min(1).max(2000),
  ur: z.string().trim().max(2000).default(''),
});

export const optionalLocalizedTextSchema = z.object({
  en: z.string().trim().max(2000).default(''),
  ur: z.string().trim().max(2000).default(''),
});

const skinTypeSchema = z.enum(['dry', 'oily', 'sensitive', 'combination', 'normal']);

const finishTypeSchema = z.enum([
  'Matte',
  'Creamy',
  'Satin',
  'Glossy',
  'Velvet',
  'Dewy',
  'Shimmer',
  'Luminous',
]);

export const shadeSchema = z.object({
  id: z.string().trim().min(1).max(80),
  code: z.string().trim().max(24).optional(),
  name: localizedTextSchema,
  hex: z
    .string()
    .trim()
    .regex(/^#[0-9a-fA-F]{3,8}$/, 'Hex color must look like #7A233E'),
  finish: finishTypeSchema.default('Satin'),
  finishLabel: optionalLocalizedTextSchema.default({ en: 'Satin Finish', ur: 'ساٹن فنش' }),
  image: safeUrlSchema.optional(),
});

export const productInputSchema = z.object({
  id: z.string().trim().min(2).max(60).optional(),
  slug: z
    .string()
    .trim()
    .min(2)
    .max(120)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Slug may only contain lowercase letters, numbers, and hyphens')
    .optional(),
  brand: z.string().trim().min(1).max(80),
  name: localizedTextSchema,
  subtitle: optionalLocalizedTextSchema.default({ en: '', ur: '' }),
  category: z
    .string()
    .trim()
    .min(2)
    .max(60)
    .regex(/^[a-z0-9-]+$/),
  parentGroup: z.enum(['makeup', 'skincare', 'beauty-accessories']),
  skinTypes: z.array(skinTypeSchema).default(['normal']),
  allSkinTypesSuitable: z.boolean().default(false),
  price: z.coerce.number().finite().min(0).max(10_000_000),
  originalPrice: z.union([z.coerce.number().finite().min(0).max(10_000_000), z.null()]).optional(),
  rating: z.coerce.number().finite().min(0).max(5).default(4.8),
  reviewCount: z.coerce.number().int().min(0).max(1_000_000).default(0),
  images: z.array(safeUrlSchema).max(20).default([]),
  description: optionalLocalizedTextSchema.default({ en: '', ur: '' }),
  ingredients: optionalLocalizedTextSchema.default({ en: '', ur: '' }),
  howToUse: optionalLocalizedTextSchema.default({ en: '', ur: '' }),
  size: z.string().trim().min(1).max(60).default('30ml'),
  shades: z.array(shadeSchema).max(30).default([]),
  stock: z.coerce.number().int().min(0).max(1_000_000).default(25),
  lowStockThreshold: z.coerce.number().int().min(0).max(10_000).default(5),
  isAvailable: z.boolean().default(true),
  isBestSeller: z.boolean().default(false),
  isNewArrival: z.boolean().default(false),
  isTrending: z.boolean().default(false),
  isSkincareEssential: z.boolean().default(false),
  isCustomerFavorite: z.boolean().default(false),
  isSpecialOffer: z.boolean().default(false),
  collection: z.enum(['velvet-rose', 'golden-nectar', 'silk-atelier']).default('velvet-rose'),
});

export const stockPatchSchema = z.object({
  stock: z.coerce.number().int().min(0).max(1_000_000),
  lowStockThreshold: z.coerce.number().int().min(0).max(10_000).optional(),
  isAvailable: z.boolean().optional(),
});

export const categoryInputSchema = z.object({
  slug: z
    .string()
    .trim()
    .min(2)
    .max(60)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Category slug must use lowercase letters, numbers, and hyphens'),
  parentGroup: z.enum(['makeup', 'skincare', 'beauty-accessories']),
  name: localizedTextSchema,
  description: optionalLocalizedTextSchema.default({ en: '', ur: '' }),
  image: safeUrlSchema.default(''),
  sortOrder: z.coerce.number().int().min(0).max(10_000).default(0),
  isActive: z.boolean().default(true),
});

export const categoryUpdateSchema = categoryInputSchema.omit({ slug: true }).partial();

export const orderCreateSchema = z.object({
  orderNumber: z
    .string()
    .trim()
    .min(3)
    .max(40)
    .regex(/^[A-Za-z0-9-]+$/),
  customer: z.object({
    fullName: z.string().trim().min(2).max(120),
    email: z.union([z.string().trim().email().max(160), z.literal('')]).optional(),
    phone: z.string().trim().min(7).max(32),
    address: z.string().trim().min(4).max(300),
    city: z.string().trim().min(2).max(80),
    postalCode: z.string().trim().max(24).optional(),
    notes: z.string().trim().max(600).optional(),
  }),
  paymentMethod: z.enum(['cod', 'card', 'bank']).default('cod'),
  couponCode: z.string().trim().max(32).optional(),
  loyaltyDiscount: z.coerce.number().finite().min(0).max(50_000).default(0),
  items: z
    .array(
      z.object({
        productId: z.string().trim().min(1).max(60),
        shadeId: z.string().trim().max(80).default(''),
        quantity: z.coerce.number().int().min(1).max(99),
      })
    )
    .min(1)
    .max(50),
});

export const orderStatusPatchSchema = z.object({
  status: z.enum([
    'pending',
    'awaiting_verification',
    'confirmed',
    'processing',
    'shipped',
    'delivered',
    'cancelled',
  ]),
  paymentStatus: z.enum(['pending', 'paid', 'refunded']).optional(),
  notes: z.string().trim().max(600).optional(),
});

export const customerInputSchema = z.object({
  fullName: z.string().trim().min(2).max(120),
  email: z.union([z.string().trim().email().max(160), z.literal('')]).default(''),
  phone: z.string().trim().min(7).max(32),
  city: z.string().trim().max(80).default(''),
  address: z.string().trim().max(300).default(''),
  notes: z.string().trim().max(600).default(''),
});

export const reviewCreateSchema = z.object({
  author: localizedTextSchema,
  location: optionalLocalizedTextSchema.default({ en: 'Client', ur: 'صارف' }),
  rating: z.coerce.number().int().min(1).max(5),
  comment: localizedTextSchema,
  photo: safeUrlSchema.optional(),
});

export const contentAnnouncementSchema = z.object({
  enabled: z.boolean(),
  text: localizedTextSchema,
  link: safeUrlSchema.default('/shop'),
});

export const contentHeroSchema = z.object({
  kicker: optionalLocalizedTextSchema,
  title: localizedTextSchema,
  subtitle: optionalLocalizedTextSchema,
  ctaLabel: localizedTextSchema,
  ctaLink: safeUrlSchema.default('/shop'),
  image: safeUrlSchema.default(''),
});

export const contentPromoBannersSchema = z.array(
  z.object({
    id: z.string().trim().min(1).max(60),
    kicker: optionalLocalizedTextSchema,
    title: localizedTextSchema,
    subtitle: optionalLocalizedTextSchema,
    ctaLabel: localizedTextSchema,
    ctaLink: safeUrlSchema.default('/shop'),
    image: safeUrlSchema.default(''),
    isActive: z.boolean().default(true),
  })
);

export const contentFeaturedCollectionsSchema = z.array(
  z.object({
    id: z.string().trim().min(1).max(60),
    title: localizedTextSchema,
    subtitle: optionalLocalizedTextSchema,
    image: safeUrlSchema.default(''),
    ctaLink: safeUrlSchema.default('/shop'),
    isActive: z.boolean().default(true),
  })
);

export const contentOffersSchema = z.array(
  z.object({
    id: z.string().trim().min(1).max(60),
    code: z
      .string()
      .trim()
      .min(2)
      .max(32)
      .transform((v) => v.toUpperCase()),
    discountPercent: z.coerce.number().finite().min(1).max(90),
    label: localizedTextSchema,
    description: optionalLocalizedTextSchema,
    isActive: z.boolean().default(true),
  })
);

export const contentContactInfoSchema = z.object({
  storeName: localizedTextSchema,
  ownerName: localizedTextSchema,
  whatsappPhone: z
    .string()
    .trim()
    .regex(/^\d{7,15}$/, 'WhatsApp number should contain 7 to 15 digits only'),
  displayPhone: z.string().trim().min(5).max(40),
  email: z.string().trim().email().max(160),
  address: optionalLocalizedTextSchema,
  hours: optionalLocalizedTextSchema,
});

export const contentStoreSettingsSchema = z.object({
  currency: z.string().trim().min(2).max(10).default('PKR'),
  shippingFee: z.coerce.number().finite().min(0).max(50_000),
  freeShippingThreshold: z.coerce.number().finite().min(0).max(500_000),
  lowStockDefaultThreshold: z.coerce.number().int().min(0).max(1000),
  maintenanceMode: z.boolean().default(false),
});

export const loginSchema = z.object({
  email: z.string().trim().email().max(160),
  password: z.string().min(1).max(200),
});

export const setupAdminSchema = z.object({
  email: z.string().trim().email().max(160),
  password: z.string().min(8, 'Password must be at least 8 characters').max(200),
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1).max(200),
  newPassword: z.string().min(8, 'New password must be at least 8 characters').max(200),
});

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .slice(0, 100);
}
