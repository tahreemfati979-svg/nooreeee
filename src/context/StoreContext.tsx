import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { useCatalog } from './CatalogContext';
import {
  CartItem,
  LocalOrderSummary,
  LoyaltyReward,
  LoyaltyState,
  LoyaltyTierId,
  Product,
  ReviewItem,
  ShadeOption,
} from '../types';

interface DetailedCartItem {
  product: Product;
  shade: ShadeOption;
  quantity: number;
}

export interface LoyaltyTierInfo {
  id: LoyaltyTierId;
  minPoints: number;
  nextThreshold: number | null;
  multiplier: number;
  freeShippingAt: number;
}

export const LOYALTY_TIERS: LoyaltyTierInfo[] = [
  {
    id: 'pearl',
    minPoints: 0,
    nextThreshold: 1000,
    multiplier: 1,
    freeShippingAt: 3500,
  },
  {
    id: 'rose-gold',
    minPoints: 1000,
    nextThreshold: 3000,
    multiplier: 1.5,
    freeShippingAt: 2000,
  },
  {
    id: 'royal-noor',
    minPoints: 3000,
    nextThreshold: null,
    multiplier: 2,
    freeShippingAt: 0,
  },
];

export const LOYALTY_REWARDS: LoyaltyReward[] = [
  {
    id: 'reward-200',
    pointsCost: 200,
    discountAmount: 200,
    title: {
      en: 'PKR 200 Boutique Credit',
      ur: '۲۰۰ روپے بوتیک کریڈٹ',
    },
    subtitle: {
      en: 'Instant savings on any lipstick, serum, or gift',
      ur: 'کسی بھی لپ اسٹک، سیرم یا پروڈکٹ پر فوری رعایت',
    },
  },
  {
    id: 'reward-450',
    pointsCost: 450,
    discountAmount: 500,
    title: {
      en: 'PKR 500 Radiance Voucher',
      ur: '۵۰۰ روپے ریڈیئنس واؤچر',
    },
    subtitle: {
      en: 'Best-value mid-tier voucher for daily rituals',
      ur: 'روزمرہ کی خریداری پر بہترین رعایتی واؤچر',
    },
  },
  {
    id: 'reward-900',
    pointsCost: 900,
    discountAmount: 1100,
    title: {
      en: 'PKR 1,100 Royal Ritual Credit',
      ur: '۱,۱۰۰ روپے شاہی کریڈٹ',
    },
    subtitle: {
      en: 'Signature elite savings on palettes, serums & sets',
      ur: 'آئی شیڈو پیلیٹس، سیرمز اور سیٹس پر خصوصی رعایت',
    },
  },
];

export const getLoyaltyTier = (lifetimePoints: number): LoyaltyTierInfo => {
  if (lifetimePoints >= 3000) return LOYALTY_TIERS[2];
  if (lifetimePoints >= 1000) return LOYALTY_TIERS[1];
  return LOYALTY_TIERS[0];
};

export type LegalDocType = 'privacy' | 'shipping' | 'terms';

interface StoreContextValue {
  cart: CartItem[];
  detailedCart: DetailedCartItem[];
  cartCount: number;
  wishlist: string[];
  recentlyViewed: string[];
  recordProductView: (productId: string) => void;
  subtotal: number;
  discountRate: number;
  discountAmount: number;
  loyaltyDiscountAmount: number;
  activeLoyaltyReward: LoyaltyReward | null;
  shippingCost: number;
  freeShippingThreshold: number;
  total: number;
  couponCode: string;
  applyCoupon: (code: string) => boolean;
  clearCoupon: () => void;
  addToCart: (productId: string, shadeId?: string, quantity?: number, openDrawer?: boolean) => void;
  removeFromCart: (productId: string, shadeId: string) => void;
  updateQuantity: (productId: string, shadeId: string, quantity: number) => void;
  clearCart: () => void;
  toggleWishlist: (productId: string) => void;
  isInWishlist: (productId: string) => boolean;
  isCartDrawerOpen: boolean;
  openCartDrawer: () => void;
  closeCartDrawer: () => void;
  isSearchOpen: boolean;
  openSearch: () => void;
  closeSearch: () => void;
  quickViewProductId: string | null;
  quickViewInitialShadeId: string | null;
  openQuickView: (productId: string, shadeId?: string) => void;
  closeQuickView: () => void;
  legalDoc: LegalDocType | null;
  openLegalDoc: (doc: LegalDocType) => void;
  closeLegalDoc: () => void;
  getProductReviews: (productId: string) => ReviewItem[];
  addProductReview: (productId: string, review: Omit<ReviewItem, 'id' | 'date' | 'verified'>) => void;
  toast: string | null;
  showToast: (msg: string) => void;
  loyalty: LoyaltyState;
  currentTier: LoyaltyTierInfo;
  enrollLoyalty: (name: string, email: string) => void;
  redeemLoyaltyReward: (rewardId: string) => boolean;
  removeActiveLoyaltyReward: () => void;
  awardOrderPoints: (spentAmount: number, orderNumber: string) => number;
  claimLoyaltyBonus: (type: 'wishlist' | 'newsletter') => boolean;
  calculateOrderPoints: (amount: number) => number;
  recentOrders: LocalOrderSummary[];
  recordOrderSummary: (order: LocalOrderSummary) => void;
}

const StoreContext = createContext<StoreContextValue | undefined>(undefined);

const CART_KEY = 'ln_cart_v1';
const WISHLIST_KEY = 'ln_wishlist_v1';
const RECENT_KEY = 'ln_recently_viewed_v1';
const REVIEWS_KEY = 'ln_reviews_v1';
const COUPON_KEY = 'ln_coupon_v1';
const LOYALTY_KEY = 'ln_loyalty_v1';
const ORDERS_KEY = 'ln_orders_v1';

const FALLBACK_COUPONS: Record<string, number> = {
  NOORE15: 0.15,
  LUMIERE15: 0.15,
  GLOW20: 0.2,
};

const DEFAULT_LOYALTY: LoyaltyState = {
  isEnrolled: false,
  memberName: '',
  memberEmail: '',
  points: 0,
  lifetimePoints: 0,
  activeRewardId: null,
  claimedWishlistBonus: false,
  claimedNewsletterBonus: false,
  history: [],
};

const FALLBACK_SHADE: ShadeOption = {
  id: 'default',
  name: { en: 'Signature', ur: 'اصل' },
  hex: '#7A233E',
  finish: 'Satin',
  finishLabel: { en: 'Satin Finish', ur: 'ساٹن فنش' },
};

function resolveProductShade(product: Product, rawShadeId?: string): ShadeOption {
  const shades = product.shades || [];
  if (shades.length === 0) return FALLBACK_SHADE;
  if (!rawShadeId) return shades[0];

  const clean = rawShadeId.trim();
  const exact = shades.find((s) => s.id === clean);
  if (exact) return exact;

  const lower = clean.toLowerCase();
  const fuzzy = shades.find(
    (s) =>
      s.id.toLowerCase() === lower ||
      s.name.en.toLowerCase() === lower ||
      s.name.ur === clean ||
      (s.code && s.code.toLowerCase() === lower)
  );
  return fuzzy || shades[0];
}

const MAX_CART_QTY = 99;

function normalizeCartList(rawList: unknown, productsById: Map<string, Product>): CartItem[] {
  if (!Array.isArray(rawList)) return [];
  const merged = new Map<string, CartItem>();
  for (const entry of rawList) {
    if (
      !entry ||
      typeof entry !== 'object' ||
      typeof (entry as CartItem).productId !== 'string' ||
      !productsById.has((entry as CartItem).productId) ||
      typeof (entry as CartItem).quantity !== 'number' ||
      !Number.isFinite((entry as CartItem).quantity) ||
      (entry as CartItem).quantity <= 0
    ) {
      continue;
    }
    const product = productsById.get((entry as CartItem).productId);
    if (!product) continue;
    const shade = resolveProductShade(product, (entry as CartItem).shadeId);
    const key = `${product.id}::${shade.id}`;
    const existing = merged.get(key);
    const qty = Math.min(MAX_CART_QTY, Math.max(1, Math.round((entry as CartItem).quantity)));
    if (existing) {
      existing.quantity = Math.min(MAX_CART_QTY, existing.quantity + qty);
    } else {
      merged.set(key, { productId: product.id, shadeId: shade.id, quantity: qty });
    }
  }
  return Array.from(merged.values());
}

function normalizeStoredReviews(raw: unknown): Record<string, ReviewItem[]> {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const result: Record<string, ReviewItem[]> = {};
  for (const [productId, list] of Object.entries(raw as Record<string, unknown>)) {
    if (!Array.isArray(list)) continue;
    const validReviews = list.filter((item): item is ReviewItem => {
      if (!item || typeof item !== 'object') return false;
      const rev = item as Partial<ReviewItem>;
      return (
        typeof rev.id === 'string' &&
        typeof rev.rating === 'number' &&
        Number.isFinite(rev.rating) &&
        Boolean(rev.comment && typeof rev.comment.en === 'string') &&
        Boolean(rev.author && typeof rev.author.en === 'string')
      );
    });
    if (validReviews.length > 0) {
      result[productId] = validReviews.slice(0, 30);
    }
  }
  return result;
}

function normalizeStoredLoyalty(raw: unknown): LoyaltyState {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return DEFAULT_LOYALTY;
  const obj = raw as Partial<LoyaltyState>;
  const isEnrolled = Boolean(obj.isEnrolled);
  const rawActiveId = typeof obj.activeRewardId === 'string' ? obj.activeRewardId : null;
  const activeRewardExists =
    rawActiveId !== null && LOYALTY_REWARDS.some((r) => r.id === rawActiveId);
  return {
    isEnrolled,
    memberName: typeof obj.memberName === 'string' ? obj.memberName.slice(0, 100) : '',
    memberEmail: typeof obj.memberEmail === 'string' ? obj.memberEmail.slice(0, 120) : '',
    points:
      typeof obj.points === 'number' && Number.isFinite(obj.points)
        ? Math.max(0, Math.round(obj.points))
        : 0,
    lifetimePoints:
      typeof obj.lifetimePoints === 'number' && Number.isFinite(obj.lifetimePoints)
        ? Math.max(0, Math.round(obj.lifetimePoints))
        : 0,
    activeRewardId: isEnrolled && activeRewardExists ? rawActiveId : null,
    claimedWishlistBonus: Boolean(obj.claimedWishlistBonus),
    claimedNewsletterBonus: Boolean(obj.claimedNewsletterBonus),
    history: Array.isArray(obj.history)
      ? obj.history
          .filter(
            (h): h is LoyaltyState['history'][number] =>
              Boolean(h && typeof h === 'object' && typeof h.id === 'string' && typeof h.points === 'number')
          )
          .slice(0, 50)
      : [],
  };
}

function normalizeStoredOrders(raw: unknown): LocalOrderSummary[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter(
      (item): item is LocalOrderSummary =>
        Boolean(
          item &&
            typeof item === 'object' &&
            typeof (item as LocalOrderSummary).orderNumber === 'string' &&
            typeof (item as LocalOrderSummary).total === 'number' &&
            Number.isFinite((item as LocalOrderSummary).total)
        )
    )
    .slice(0, 8);
}

export const StoreProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { products: liveProducts, siteContent, isLoaded: isCatalogLoaded } = useCatalog();

  const productsById = useMemo(
    () => new Map(liveProducts.map((p) => [p.id, p])),
    [liveProducts]
  );

  const productsByIdRef = useRef(productsById);
  useEffect(() => {
    productsByIdRef.current = productsById;
  }, [productsById]);

  const activeCoupons = useMemo<Record<string, number>>(() => {
    const map: Record<string, number> = {};
    if (siteContent.offers && siteContent.offers.length > 0) {
      for (const offer of siteContent.offers) {
        if (offer.isActive && offer.code) {
          map[offer.code.trim().toUpperCase()] = offer.discountPercent / 100;
        }
      }
      return map;
    }
    return FALLBACK_COUPONS;
  }, [siteContent.offers]);

  const [cart, setCart] = useState<CartItem[]>(() => {
    try {
      const raw = localStorage.getItem(CART_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed)
        ? parsed.filter(
            (e): e is CartItem =>
              Boolean(
                e &&
                  typeof e === 'object' &&
                  typeof e.productId === 'string' &&
                  typeof e.quantity === 'number' &&
                  Number.isFinite(e.quantity) &&
                  e.quantity > 0
              )
          )
        : [];
    } catch {
      return [];
    }
  });

  // Reconcile cart entries once live catalog finishes loading (removes deleted/unavailable items)
  useEffect(() => {
    if (!isCatalogLoaded) return;
    setCart((prev) => {
      const normalized = normalizeCartList(prev, productsById);
      if (normalized.length === prev.length && normalized.every((n, i) => n.productId === prev[i]?.productId && n.shadeId === prev[i]?.shadeId && n.quantity === prev[i]?.quantity)) {
        return prev;
      }
      return normalized;
    });
  }, [isCatalogLoaded, productsById]);

  const [wishlist, setWishlist] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(WISHLIST_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) return [];
      return parsed.filter((id): id is string => typeof id === 'string');
    } catch {
      return [];
    }
  });

  const [recentlyViewed, setRecentlyViewed] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(RECENT_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) return [];
      return parsed.filter((id): id is string => typeof id === 'string').slice(0, 8);
    } catch {
      return [];
    }
  });

  const [customReviews, setCustomReviews] = useState<Record<string, ReviewItem[]>>(() => {
    try {
      const raw = localStorage.getItem(REVIEWS_KEY);
      return raw ? normalizeStoredReviews(JSON.parse(raw)) : {};
    } catch {
      return {};
    }
  });

  const [couponCode, setCouponCode] = useState<string>(() => {
    try {
      return (localStorage.getItem(COUPON_KEY) || '').trim().toUpperCase();
    } catch {
      return '';
    }
  });

  const [loyalty, setLoyalty] = useState<LoyaltyState>(() => {
    try {
      const raw = localStorage.getItem(LOYALTY_KEY);
      return raw ? normalizeStoredLoyalty(JSON.parse(raw)) : DEFAULT_LOYALTY;
    } catch {
      return DEFAULT_LOYALTY;
    }
  });

  const [recentOrders, setRecentOrders] = useState<LocalOrderSummary[]>(() => {
    try {
      const raw = localStorage.getItem(ORDERS_KEY);
      if (!raw) return [];
      return normalizeStoredOrders(JSON.parse(raw));
    } catch {
      return [];
    }
  });

  const [isCartDrawerOpen, setIsCartDrawerOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [quickViewProductId, setQuickViewProductId] = useState<string | null>(null);
  const [quickViewInitialShadeId, setQuickViewInitialShadeId] = useState<string | null>(null);
  const [legalDoc, setLegalDoc] = useState<LegalDocType | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const cartMountedRef = useRef(false);
  const wishlistMountedRef = useRef(false);
  const recentMountedRef = useRef(false);
  const reviewsMountedRef = useRef(false);
  const couponMountedRef = useRef(false);
  const loyaltyMountedRef = useRef(false);
  const ordersMountedRef = useRef(false);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!cartMountedRef.current) {
      cartMountedRef.current = true;
      return;
    }
    try {
      localStorage.setItem(CART_KEY, JSON.stringify(cart));
    } catch {
      // ignore
    }
  }, [cart]);

  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key !== CART_KEY) return;
      try {
        if (!e.newValue) {
          setCart([]);
          return;
        }
        setCart(normalizeCartList(JSON.parse(e.newValue), productsByIdRef.current));
      } catch {
        setCart([]);
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  useEffect(() => {
    if (!wishlistMountedRef.current) {
      wishlistMountedRef.current = true;
      return;
    }
    try {
      localStorage.setItem(WISHLIST_KEY, JSON.stringify(wishlist));
    } catch {
      // ignore
    }
  }, [wishlist]);

  useEffect(() => {
    if (!recentMountedRef.current) {
      recentMountedRef.current = true;
      return;
    }
    try {
      localStorage.setItem(RECENT_KEY, JSON.stringify(recentlyViewed));
    } catch {
      // ignore
    }
  }, [recentlyViewed]);

  useEffect(() => {
    if (!reviewsMountedRef.current) {
      reviewsMountedRef.current = true;
      return;
    }
    try {
      localStorage.setItem(REVIEWS_KEY, JSON.stringify(customReviews));
    } catch {
      // ignore
    }
  }, [customReviews]);

  useEffect(() => {
    if (!couponMountedRef.current) {
      couponMountedRef.current = true;
      return;
    }
    try {
      if (couponCode) {
        localStorage.setItem(COUPON_KEY, couponCode);
      } else {
        localStorage.removeItem(COUPON_KEY);
      }
    } catch {
      // ignore
    }
  }, [couponCode]);

  useEffect(() => {
    if (!loyaltyMountedRef.current) {
      loyaltyMountedRef.current = true;
      return;
    }
    try {
      localStorage.setItem(LOYALTY_KEY, JSON.stringify(loyalty));
    } catch {
      // ignore
    }
  }, [loyalty]);

  useEffect(() => {
    if (!ordersMountedRef.current) {
      ordersMountedRef.current = true;
      return;
    }
    try {
      localStorage.setItem(ORDERS_KEY, JSON.stringify(recentOrders));
    } catch {
      // ignore
    }
  }, [recentOrders]);

  const recordOrderSummary = useCallback((summary: LocalOrderSummary) => {
    setRecentOrders((prev) => {
      const filtered = prev.filter((o) => o.orderNumber !== summary.orderNumber);
      return [summary, ...filtered].slice(0, 8);
    });
  }, []);

  const showToast = useCallback((msg: string) => {
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    setToast(msg);
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
      toastTimerRef.current = null;
    }, 2600);
  }, []);

  const currentTier = useMemo(
    () => getLoyaltyTier(loyalty.lifetimePoints),
    [loyalty.lifetimePoints]
  );

  const enrollLoyalty = useCallback((name: string, email: string) => {
    const cleanName = name.trim();
    const cleanEmail = email.trim();
    if (!cleanName || !cleanEmail) return;

    setLoyalty((prev) => {
      if (prev.isEnrolled) {
        return {
          ...prev,
          memberName: cleanName,
          memberEmail: cleanEmail,
        };
      }
      const welcomeBonus = 200;
      return {
        ...prev,
        isEnrolled: true,
        memberName: cleanName,
        memberEmail: cleanEmail,
        points: prev.points + welcomeBonus,
        lifetimePoints: prev.lifetimePoints + welcomeBonus,
        history: [
          {
            id: `loy-${Date.now()}`,
            date: new Date().toISOString().split('T')[0],
            description: {
              en: 'Noore Glow Club Welcome Gift',
              ur: 'نور گلو کلب خوش آمدید بونس',
            },
            points: welcomeBonus,
            type: 'earn',
          },
          ...prev.history,
        ],
      };
    });
  }, []);

  const redeemLoyaltyReward = useCallback(
    (rewardId: string): boolean => {
      const reward = LOYALTY_REWARDS.find((r) => r.id === rewardId);
      if (!reward || !loyalty.isEnrolled) return false;

      const existingActive = loyalty.activeRewardId
        ? LOYALTY_REWARDS.find((r) => r.id === loyalty.activeRewardId)
        : null;
      const availableAfterRefund =
        loyalty.points + (existingActive ? existingActive.pointsCost : 0);

      if (availableAfterRefund < reward.pointsCost) {
        return false;
      }

      setLoyalty((prev) => {
        if (!prev.isEnrolled) return prev;
        const prevActive = prev.activeRewardId
          ? LOYALTY_REWARDS.find((r) => r.id === prev.activeRewardId)
          : null;
        const prevAvailable = prev.points + (prevActive ? prevActive.pointsCost : 0);
        if (prevAvailable < reward.pointsCost) return prev;
        return {
          ...prev,
          points: prevAvailable - reward.pointsCost,
          activeRewardId: reward.id,
          history: [
            {
              id: `loy-${Date.now()}`,
              date: new Date().toISOString().split('T')[0],
              description: reward.title,
              points: -reward.pointsCost,
              type: 'redeem',
            },
            ...prev.history,
          ],
        };
      });
      return true;
    },
    [loyalty.activeRewardId, loyalty.isEnrolled, loyalty.points]
  );

  const removeActiveLoyaltyReward = useCallback(() => {
    setLoyalty((prev) => {
      if (!prev.activeRewardId) return prev;
      const active = LOYALTY_REWARDS.find((r) => r.id === prev.activeRewardId);
      if (!active) return { ...prev, activeRewardId: null };
      return {
        ...prev,
        points: prev.points + active.pointsCost,
        activeRewardId: null,
        history: [
          {
            id: `loy-${Date.now()}`,
            date: new Date().toISOString().split('T')[0],
            description: {
              en: `Returned voucher: ${active.title.en}`,
              ur: `واپس کردہ واؤچر: ${active.title.ur}`,
            },
            points: active.pointsCost,
            type: 'earn',
          },
          ...prev.history,
        ],
      };
    });
  }, []);

  const calculateOrderPoints = useCallback(
    (amount: number) => {
      if (amount <= 0) return 0;
      return Math.max(10, Math.round((amount / 20) * currentTier.multiplier));
    },
    [currentTier.multiplier]
  );

  const awardOrderPoints = useCallback(
    (spentAmount: number, orderNumber: string): number => {
      if (!loyalty.isEnrolled || spentAmount <= 0) {
        setLoyalty((prev) => ({ ...prev, activeRewardId: null }));
        return 0;
      }
      const earned = Math.max(10, Math.round((spentAmount / 20) * currentTier.multiplier));
      setLoyalty((prev) => ({
        ...prev,
        points: prev.points + earned,
        lifetimePoints: prev.lifetimePoints + earned,
        activeRewardId: null,
        history: [
          {
            id: `loy-${Date.now()}`,
            date: new Date().toISOString().split('T')[0],
            description: {
              en: `Order #${orderNumber} Beauty Ritual`,
              ur: `آرڈر #${orderNumber} پر حاصل کردہ پوائنٹس`,
            },
            points: earned,
            type: 'earn',
          },
          ...prev.history,
        ],
      }));
      return earned;
    },
    [currentTier.multiplier, loyalty.isEnrolled]
  );

  const claimLoyaltyBonus = useCallback(
    (type: 'wishlist' | 'newsletter'): boolean => {
      if (!loyalty.isEnrolled) return false;
      if (type === 'wishlist' && loyalty.claimedWishlistBonus) return false;
      if (type === 'newsletter' && loyalty.claimedNewsletterBonus) return false;

      setLoyalty((prev) => {
        if (!prev.isEnrolled) return prev;
        if (type === 'wishlist' && prev.claimedWishlistBonus) return prev;
        if (type === 'newsletter' && prev.claimedNewsletterBonus) return prev;
        const bonus = 75;
        return {
          ...prev,
          points: prev.points + bonus,
          lifetimePoints: prev.lifetimePoints + bonus,
          claimedWishlistBonus: type === 'wishlist' ? true : prev.claimedWishlistBonus,
          claimedNewsletterBonus: type === 'newsletter' ? true : prev.claimedNewsletterBonus,
          history: [
            {
              id: `loy-${Date.now()}`,
              date: new Date().toISOString().split('T')[0],
              description:
                type === 'wishlist'
                  ? { en: 'Curated Wishlist Bonus', ur: 'پسندیدہ فہرست بنانے کا بونس' }
                  : { en: 'Atelier Dispatch Bonus', ur: 'نیوزلیٹر شمولیت بونس' },
              points: bonus,
              type: 'earn',
            },
            ...prev.history,
          ],
        };
      });
      return true;
    },
    [loyalty.claimedNewsletterBonus, loyalty.claimedWishlistBonus, loyalty.isEnrolled]
  );

  const addToCart = useCallback(
    (productId: string, shadeId?: string, quantity = 1, openDrawer = true) => {
      const product = productsByIdRef.current.get(productId);
      if (!product || !Number.isFinite(quantity) || quantity <= 0) return;
      const safeQty = Math.min(MAX_CART_QTY, Math.max(1, Math.round(quantity)));
      const targetShade = resolveProductShade(product, shadeId).id;
      setCart((prev) => {
        const existingIndex = prev.findIndex(
          (item) =>
            item.productId === productId &&
            (item.shadeId === targetShade ||
              resolveProductShade(product, item.shadeId).id === targetShade)
        );
        if (existingIndex >= 0) {
          const updated = [...prev];
          updated[existingIndex] = {
            ...updated[existingIndex],
            shadeId: targetShade,
            quantity: Math.min(MAX_CART_QTY, updated[existingIndex].quantity + safeQty),
          };
          return updated;
        }
        return [...prev, { productId, shadeId: targetShade, quantity: safeQty }];
      });
      if (openDrawer) {
        setIsCartDrawerOpen(true);
      }
    },
    []
  );

  const removeFromCart = useCallback((productId: string, shadeId: string) => {
    const product = productsByIdRef.current.get(productId);
    const cleanShadeId = typeof shadeId === 'string' ? shadeId.trim() : '';
    const canonicalTarget =
      product && cleanShadeId ? resolveProductShade(product, cleanShadeId).id : cleanShadeId;

    setCart((prev) =>
      prev.filter((item) => {
        if (item.productId !== productId) return true;
        if (!cleanShadeId) return false;
        const itemCanonical = product
          ? resolveProductShade(product, item.shadeId).id
          : item.shadeId;
        return (
          item.shadeId !== cleanShadeId &&
          item.shadeId !== canonicalTarget &&
          itemCanonical !== canonicalTarget
        );
      })
    );
  }, []);

  const updateQuantity = useCallback(
    (productId: string, shadeId: string, quantity: number) => {
      if (!Number.isFinite(quantity) || quantity <= 0) {
        removeFromCart(productId, shadeId);
        return;
      }
      const nextQty = Math.min(MAX_CART_QTY, Math.round(quantity));
      const product = productsByIdRef.current.get(productId);
      const cleanShadeId = typeof shadeId === 'string' ? shadeId.trim() : '';
      const canonicalTarget = product
        ? resolveProductShade(product, cleanShadeId).id
        : cleanShadeId;

      setCart((prev) => {
        let updatedFirst = false;
        const nextList: CartItem[] = [];
        for (const item of prev) {
          if (item.productId !== productId) {
            nextList.push(item);
            continue;
          }
          const itemCanonical = product
            ? resolveProductShade(product, item.shadeId).id
            : item.shadeId;
          const isMatch =
            !cleanShadeId ||
            item.shadeId === cleanShadeId ||
            item.shadeId === canonicalTarget ||
            itemCanonical === canonicalTarget;

          if (!isMatch) {
            nextList.push(item);
            continue;
          }
          if (!updatedFirst) {
            updatedFirst = true;
            nextList.push({
              ...item,
              shadeId: canonicalTarget || item.shadeId,
              quantity: nextQty,
            });
          }
        }
        return nextList;
      });
    },
    [removeFromCart]
  );

  const clearCart = useCallback(() => {
    setCart([]);
    setCouponCode('');
  }, []);

  const toggleWishlist = useCallback((productId: string) => {
    setWishlist((prev) =>
      prev.includes(productId) ? prev.filter((id) => id !== productId) : [...prev, productId]
    );
  }, []);

  const recordProductView = useCallback((productId: string) => {
    if (!productsByIdRef.current.has(productId)) return;
    setRecentlyViewed((prev) => [productId, ...prev.filter((id) => id !== productId)].slice(0, 8));
  }, []);

  const isInWishlist = useCallback((productId: string) => wishlist.includes(productId), [wishlist]);

  const applyCoupon = useCallback(
    (rawCode: string): boolean => {
      const normalized = rawCode.trim().toUpperCase();
      if (activeCoupons[normalized]) {
        setCouponCode(normalized);
        return true;
      }
      return false;
    },
    [activeCoupons]
  );

  const clearCoupon = useCallback(() => {
    setCouponCode('');
  }, []);

  const detailedCart = useMemo<DetailedCartItem[]>(() => {
    const merged = new Map<string, DetailedCartItem>();
    for (const item of cart) {
      const product = productsById.get(item.productId);
      if (!product) continue;
      const shade = resolveProductShade(product, item.shadeId);
      const key = `${product.id}::${shade.id}`;
      const existing = merged.get(key);
      if (existing) {
        existing.quantity = Math.min(MAX_CART_QTY, existing.quantity + item.quantity);
      } else {
        merged.set(key, { product, shade, quantity: item.quantity });
      }
    }
    return Array.from(merged.values());
  }, [cart, productsById]);

  const cartCount = useMemo(
    () => detailedCart.reduce((acc, item) => acc + item.quantity, 0),
    [detailedCart]
  );

  const subtotal = useMemo(
    () => detailedCart.reduce((acc, entry) => acc + entry.product.price * entry.quantity, 0),
    [detailedCart]
  );

  const discountRate = couponCode ? activeCoupons[couponCode] || 0 : 0;
  const discountAmount = Math.round(subtotal * discountRate);
  const activeLoyaltyReward = useMemo(
    () =>
      loyalty.activeRewardId
        ? LOYALTY_REWARDS.find((r) => r.id === loyalty.activeRewardId) || null
        : null,
    [loyalty.activeRewardId]
  );
  const afterPromo = Math.max(0, subtotal - discountAmount);
  const loyaltyDiscountAmount = activeLoyaltyReward
    ? Math.min(afterPromo, activeLoyaltyReward.discountAmount)
    : 0;
  const discountedSubtotal = Math.max(0, afterPromo - loyaltyDiscountAmount);
  const baseFreeShipping = siteContent.storeSettings?.freeShippingThreshold ?? 3500;
  const baseShippingFee = siteContent.storeSettings?.shippingFee ?? 200;
  const freeShippingThreshold = loyalty.isEnrolled
    ? Math.min(baseFreeShipping, currentTier.freeShippingAt)
    : baseFreeShipping;
  const shippingCost =
    subtotal === 0
      ? 0
      : freeShippingThreshold === 0 || discountedSubtotal >= freeShippingThreshold
      ? 0
      : baseShippingFee;
  const total = discountedSubtotal + shippingCost;

  const getProductReviews = useCallback(
    (productId: string): ReviewItem[] => {
      const base = productsById.get(productId)?.reviews || [];
      const extra = customReviews[productId] || [];
      // Deduplicate by id in case optimistic review was persisted into live product
      const seen = new Set<string>();
      return [...extra, ...base].filter((r) => {
        if (seen.has(r.id)) return false;
        seen.add(r.id);
        return true;
      });
    },
    [customReviews, productsById]
  );

  const addProductReview = useCallback(
    (productId: string, review: Omit<ReviewItem, 'id' | 'date' | 'verified'>) => {
      const newReview: ReviewItem = {
        ...review,
        id: `rev-${Date.now()}`,
        date: new Date().toISOString().split('T')[0],
        verified: false,
        isSample: false,
      };
      setCustomReviews((prev) => ({
        ...prev,
        [productId]: [newReview, ...(prev[productId] || [])],
      }));
      void fetch(`/api/products/${encodeURIComponent(productId)}/reviews`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          author: review.author,
          location: review.location,
          rating: review.rating,
          comment: review.comment,
          photo: review.photo,
        }),
      }).catch(() => {
        // Optimistic local review remains saved
      });
      setLoyalty((prev) => {
        if (!prev.isEnrolled) return prev;
        const reviewPoints = 50;
        return {
          ...prev,
          points: prev.points + reviewPoints,
          lifetimePoints: prev.lifetimePoints + reviewPoints,
          history: [
            {
              id: `loy-${Date.now()}`,
              date: new Date().toISOString().split('T')[0],
              description: {
                en: 'Product Review Reward',
                ur: 'تبصرہ لکھنے پر حاصل کردہ پوائنٹس',
              },
              points: reviewPoints,
              type: 'earn',
            },
            ...prev.history,
          ],
        };
      });
    },
    []
  );

  const openCartDrawer = useCallback(() => setIsCartDrawerOpen(true), []);
  const closeCartDrawer = useCallback(() => setIsCartDrawerOpen(false), []);
  const openSearch = useCallback(() => setIsSearchOpen(true), []);
  const closeSearch = useCallback(() => setIsSearchOpen(false), []);
  const openQuickView = useCallback((productId: string, shadeId?: string) => {
    setQuickViewInitialShadeId(shadeId || null);
    setQuickViewProductId(productId);
    recordProductView(productId);
  }, [recordProductView]);
  const closeQuickView = useCallback(() => {
    setQuickViewProductId(null);
    setQuickViewInitialShadeId(null);
  }, []);
  const openLegalDoc = useCallback((doc: LegalDocType) => setLegalDoc(doc), []);
  const closeLegalDoc = useCallback(() => setLegalDoc(null), []);

  const value = useMemo<StoreContextValue>(
    () => ({
      cart,
      detailedCart,
      cartCount,
      wishlist,
      recentlyViewed,
      recordProductView,
      subtotal,
      discountRate,
      discountAmount,
      loyaltyDiscountAmount,
      activeLoyaltyReward,
      shippingCost,
      freeShippingThreshold,
      total,
      couponCode,
      applyCoupon,
      clearCoupon,
      addToCart,
      removeFromCart,
      updateQuantity,
      clearCart,
      toggleWishlist,
      isInWishlist,
      isCartDrawerOpen,
      openCartDrawer,
      closeCartDrawer,
      isSearchOpen,
      openSearch,
      closeSearch,
      quickViewProductId,
      quickViewInitialShadeId,
      openQuickView,
      closeQuickView,
      legalDoc,
      openLegalDoc,
      closeLegalDoc,
      getProductReviews,
      addProductReview,
      toast,
      showToast,
      loyalty,
      currentTier,
      enrollLoyalty,
      redeemLoyaltyReward,
      removeActiveLoyaltyReward,
      awardOrderPoints,
      claimLoyaltyBonus,
      calculateOrderPoints,
      recentOrders,
      recordOrderSummary,
    }),
    [
      activeLoyaltyReward,
      addProductReview,
      addToCart,
      applyCoupon,
      awardOrderPoints,
      calculateOrderPoints,
      cart,
      cartCount,
      claimLoyaltyBonus,
      clearCart,
      clearCoupon,
      closeCartDrawer,
      closeLegalDoc,
      closeQuickView,
      closeSearch,
      couponCode,
      currentTier,
      detailedCart,
      discountAmount,
      discountRate,
      enrollLoyalty,
      freeShippingThreshold,
      getProductReviews,
      isCartDrawerOpen,
      isInWishlist,
      isSearchOpen,
      legalDoc,
      loyalty,
      loyaltyDiscountAmount,
      openCartDrawer,
      openLegalDoc,
      openQuickView,
      openSearch,
      quickViewInitialShadeId,
      quickViewProductId,
      recentOrders,
      recentlyViewed,
      recordOrderSummary,
      recordProductView,
      redeemLoyaltyReward,
      removeActiveLoyaltyReward,
      removeFromCart,
      shippingCost,
      showToast,
      subtotal,
      toast,
      toggleWishlist,
      total,
      updateQuantity,
      wishlist,
    ]
  );

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
};

export const useStore = () => {
  const ctx = useContext(StoreContext);
  if (!ctx) {
    throw new Error('useStore must be used within StoreProvider');
  }
  return ctx;
};
