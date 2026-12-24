export type Language = 'en' | 'ur';

export type SkinType = 'dry' | 'oily' | 'sensitive' | 'combination' | 'normal';
export type SkinTypeFilter = 'all' | SkinType;

export type CategorySlug =
  | 'all'
  | 'makeup'
  | 'skincare'
  | 'cleansers'
  | 'moisturizers'
  | 'sunscreens'
  | 'face-serums'
  | 'exfoliators'
  | 'toners'
  | 'eye-care'
  | 'lip-care'
  | 'sheet-masks'
  | 'makeup-removers'
  | 'foundations'
  | 'concealers'
  | 'bb-cc-creams'
  | 'lipsticks'
  | 'lip-gloss-tints'
  | 'blush-highlighters'
  | 'bronzers-contour'
  | 'mascaras'
  | 'eyeliners'
  | 'eyeshadow-palettes'
  | 'setting-powders-sprays'
  | 'primers'
  | 'beauty-accessories';

export type FinishType =
  | 'Matte'
  | 'Creamy'
  | 'Satin'
  | 'Glossy'
  | 'Velvet'
  | 'Dewy'
  | 'Shimmer'
  | 'Luminous';

export interface LocalizedText {
  en: string;
  ur: string;
}

export interface ShadeOption {
  id: string;
  code?: string;
  name: LocalizedText;
  hex: string;
  finish: FinishType;
  finishLabel: LocalizedText;
  image?: string;
}

export interface ReviewItem {
  id: string;
  author: LocalizedText;
  location: LocalizedText;
  rating: number;
  date: string;
  comment: LocalizedText;
  verified: boolean;
  isSample?: boolean;
  photo?: string;
}

export interface Product {
  id: string;
  slug: string;
  brand: string;
  name: LocalizedText;
  subtitle: LocalizedText;
  category: Exclude<CategorySlug, 'all'>;
  parentGroup: 'makeup' | 'skincare' | 'beauty-accessories';
  skinTypes: SkinType[];
  allSkinTypesSuitable?: boolean;
  price: number;
  originalPrice?: number;
  rating: number;
  reviewCount: number;
  images: string[];
  description: LocalizedText;
  ingredients: LocalizedText;
  howToUse: LocalizedText;
  size: string;
  shades: ShadeOption[];
  isBestSeller?: boolean;
  isNewArrival?: boolean;
  isTrending?: boolean;
  isSkincareEssential?: boolean;
  isCustomerFavorite?: boolean;
  isSpecialOffer?: boolean;
  stock?: number;
  lowStockThreshold?: number;
  isAvailable?: boolean;
  collection: 'velvet-rose' | 'golden-nectar' | 'silk-atelier';
  reviews: ReviewItem[];
}

export interface CartItem {
  productId: string;
  shadeId: string;
  quantity: number;
}

export interface OrderRecord {
  orderNumber: string;
  createdAt: string;
  status: 'pending_whatsapp_verification' | 'confirmed';
  customer: {
    fullName: string;
    email?: string;
    phone: string;
    address: string;
    city: string;
    postalCode?: string;
    country?: string;
    notes?: string;
  };
  paymentMethod?: 'cod' | 'card' | 'bank';
  items: Array<{
    product: Product;
    shade: ShadeOption;
    quantity: number;
  }>;
  subtotal: number;
  discount: number;
  loyaltyDiscount?: number;
  shipping: number;
  total: number;
  couponCode?: string;
  pointsEarned?: number;
  whatsappMessage?: string;
}

export interface LocalOrderSummary {
  orderNumber: string;
  createdAt: string;
  status: 'pending_whatsapp_send' | 'awaiting_manual_verification';
  city: string;
  itemsCount: number;
  total: number;
}

export type LoyaltyTierId = 'pearl' | 'rose-gold' | 'royal-noor';

export interface LoyaltyReward {
  id: string;
  pointsCost: number;
  discountAmount: number;
  title: LocalizedText;
  subtitle: LocalizedText;
}

export interface LoyaltyState {
  isEnrolled: boolean;
  memberName: string;
  memberEmail: string;
  points: number;
  lifetimePoints: number;
  activeRewardId: string | null;
  claimedWishlistBonus: boolean;
  claimedNewsletterBonus: boolean;
  history: LoyaltyTransaction[];
}

export interface LoyaltyTransaction {
  id: string;
  date: string;
  description: LocalizedText;
  points: number;
  type: 'earn' | 'redeem';
}

export type ManagedOrderStatus =
  | 'pending'
  | 'awaiting_verification'
  | 'confirmed'
  | 'processing'
  | 'shipped'
  | 'delivered'
  | 'cancelled';

export type ManagedPaymentStatus = 'pending' | 'paid' | 'refunded';

export interface CategoryRecord {
  slug: string;
  parentGroup: 'makeup' | 'skincare' | 'beauty-accessories';
  name: LocalizedText;
  description: LocalizedText;
  image: string;
  sortOrder: number;
  isActive: boolean;
  productCount?: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface PromoBannerItem {
  id: string;
  kicker: LocalizedText;
  title: LocalizedText;
  subtitle: LocalizedText;
  ctaLabel: LocalizedText;
  ctaLink: string;
  image: string;
  isActive: boolean;
}

export interface FeaturedCollectionItem {
  id: 'velvet-rose' | 'golden-nectar' | 'silk-atelier' | string;
  title: LocalizedText;
  subtitle: LocalizedText;
  image: string;
  ctaLink: string;
  isActive: boolean;
}

export interface SiteOfferItem {
  id: string;
  code: string;
  discountPercent: number;
  label: LocalizedText;
  description: LocalizedText;
  isActive: boolean;
}

export interface SiteContentConfig {
  announcement: {
    enabled: boolean;
    text: LocalizedText;
    link: string;
  };
  hero: {
    kicker: LocalizedText;
    title: LocalizedText;
    subtitle: LocalizedText;
    ctaLabel: LocalizedText;
    ctaLink: string;
    image: string;
  };
  promoBanners: PromoBannerItem[];
  featuredCollections: FeaturedCollectionItem[];
  offers: SiteOfferItem[];
  contactInfo: {
    storeName: LocalizedText;
    ownerName: LocalizedText;
    whatsappPhone: string;
    displayPhone: string;
    email: string;
    address: LocalizedText;
    hours: LocalizedText;
  };
  storeSettings: {
    currency: string;
    shippingFee: number;
    freeShippingThreshold: number;
    lowStockDefaultThreshold: number;
    maintenanceMode: boolean;
  };
}

export interface ManagedOrderItem {
  productId: string;
  productName: LocalizedText;
  slug: string;
  shadeId: string;
  shadeName: LocalizedText;
  shadeCode?: string;
  shadeHex?: string;
  image?: string;
  unitPrice: number;
  quantity: number;
}

export interface ManagedOrderRecord {
  id: string;
  orderNumber: string;
  customerId: string | null;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  shippingAddress: string;
  city: string;
  postalCode: string;
  notes: string;
  paymentMethod: 'cod' | 'card' | 'bank';
  paymentStatus: ManagedPaymentStatus;
  status: ManagedOrderStatus;
  items: ManagedOrderItem[];
  subtotal: number;
  discount: number;
  loyaltyDiscount: number;
  shipping: number;
  total: number;
  couponCode: string;
  createdAt: string;
  updatedAt: string;
}

export interface CustomerRecord {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  city: string;
  address: string;
  notes: string;
  ordersCount: number;
  totalSpent: number;
  createdAt: string;
  updatedAt: string;
}

export interface ActivityLogItem {
  id: number;
  actorEmail: string;
  action: string;
  entityType: string;
  entityId: string;
  summary: string;
  createdAt: string;
}

export interface UploadedMediaItem {
  id: string;
  filename: string;
  mimeType: string;
  sizeBytes: number;
  url: string;
  createdAt: string;
}

