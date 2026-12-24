import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { IMAGES, products as seedProducts } from '../data/products';
import type { CategoryRecord, Product, SiteContentConfig } from '../types';

export const CATALOG_SYNC_CHANNEL = 'noore_catalog_sync';

export const DEFAULT_SITE_CONTENT: SiteContentConfig = {
  announcement: {
    enabled: true,
    text: {
      en: 'Complimentary delivery on orders over PKR 3,500 · Use code NOORE15 for 15% off',
      ur: '۳,۵۰۰ روپے سے زائد کے آرڈر پر مفت ڈلیوری · کوڈ NOORE15 سے ۱۵٪ رعایت',
    },
    link: '/shop',
  },
  hero: {
    kicker: {
      en: 'Botanical Skincare · Editorial Color',
      ur: 'نباتاتی اسکن کیئر · جدید میک اپ',
    },
    title: {
      en: 'Radiant rituals crafted for luminous skin.',
      ur: 'آپ کی قدرتی چمک کے لیے ریشمی بیوٹی۔',
    },
    subtitle: {
      en: 'Clinically thoughtful skincare and couture lip & complexion shades calibrated for every undertone.',
      ur: 'ہر رنگت اور جلد کی قسم کے مطابق تیار کردہ اسکن کیئر اور لگژری میک اپ کلیکشن۔',
    },
    ctaLabel: {
      en: 'Shop Collection',
      ur: 'کلیکشن دیکھیں',
    },
    ctaLink: '/shop',
    image: '/src/assets/images/hero_skincare_model_glow_1796208078109.webp',
  },
  promoBanners: [
    {
      id: 'promo-velvet-lips',
      kicker: { en: 'Signature Lip Studio', ur: 'سگنیچر لپ اسٹوڈیو' },
      title: { en: '46 Calibrated Shades Across 3 Skin Tones', ur: '۴۶ حسین شیڈز، ہر رنگت کے مطابق' },
      subtitle: {
        en: 'Explore Velvet Matte, Satin Cream, Peptide Lip Oils, and Crystal Mirror Gloss.',
        ur: 'ویلوٹ میٹ، ساٹن کریم، پیپٹائڈ لپ آئل اور کرسٹل گلاس گلوس۔',
      },
      ctaLabel: { en: 'Explore Lip Shades', ur: 'لپ شیڈز دیکھیں' },
      ctaLink: '/shop?category=lipsticks',
      image: IMAGES.editorialBeautyRitual,
      isActive: true,
    },
  ],
  featuredCollections: [
    {
      id: 'velvet-rose',
      title: { en: 'Velvet Rose', ur: 'ویلوٹ روز' },
      subtitle: { en: 'Damask rose & cashmere matte color rituals', ur: 'گلاب اور مخملی رنگوں کی دنیا' },
      image: IMAGES.lipstick,
      ctaLink: '/shop?category=lipsticks',
      isActive: true,
    },
    {
      id: 'golden-nectar',
      title: { en: 'Golden Nectar', ur: 'گولڈن نیکٹر' },
      subtitle: { en: 'Saffron, Vitamin C & luminous barrier glow', ur: 'زعفران، وٹامن سی اور سنہری نکھار' },
      image: IMAGES.serum,
      ctaLink: '/shop?category=face-serums',
      isActive: true,
    },
    {
      id: 'silk-atelier',
      title: { en: 'Silk Atelier', ur: 'سلک اٹیلیئر' },
      subtitle: { en: 'Breathable serums & effortless daily wear', ur: 'ہلکی اور روزمرہ خوبصورتی' },
      image: IMAGES.foundation,
      ctaLink: '/shop?category=foundations',
      isActive: true,
    },
  ],
  offers: [
    {
      id: 'offer-noore15',
      code: 'NOORE15',
      discountPercent: 15,
      label: { en: '15% Off Boutique Edit', ur: '۱۵٪ رعایت' },
      description: { en: 'Save 15% on any skincare or makeup bag.', ur: 'تمام پروڈکٹس پر ۱۵٪ رعایت حاصل کریں۔' },
      isActive: true,
    },
    {
      id: 'offer-glow20',
      code: 'GLOW20',
      discountPercent: 20,
      label: { en: '20% Off Radiance Event', ur: '۲۰٪ خصوصی رعایت' },
      description: { en: 'Seasonal 20% privilege on complete beauty rituals.', ur: 'سیزنل ۲۰٪ خصوصی آفر۔' },
      isActive: true,
    },
  ],
  contactInfo: {
    storeName: { en: "noore'beauty", ur: 'نورِ بیوٹی' },
    ownerName: { en: 'Tahreem', ur: 'تحریم' },
    whatsappPhone: '923322127629',
    displayPhone: '+92 332 212 7629',
    email: 'concierge@noorebeauty.com',
    address: { en: 'Lahore · Nationwide Pakistan Delivery', ur: 'لاہور · پورے پاکستان میں ڈلیوری' },
    hours: { en: 'Mon – Sat · 10:00 AM – 8:00 PM PKT', ur: 'پیر تا ہفتہ · صبح ۱۰ تا رات ۸ بجے' },
  },
  storeSettings: {
    currency: 'PKR',
    shippingFee: 200,
    freeShippingThreshold: 3500,
    lowStockDefaultThreshold: 5,
    maintenanceMode: false,
  },
};

interface CatalogContextValue {
  products: Product[];
  categories: CategoryRecord[];
  siteContent: SiteContentConfig;
  catalogVersion: string;
  isLoaded: boolean;
  refreshCatalog: () => Promise<void>;
  notifyCatalogUpdated: () => void;
}

const CatalogContext = createContext<CatalogContextValue | undefined>(undefined);

interface CatalogApiResponse {
  version?: string;
  products?: Product[];
  categories?: CategoryRecord[];
  siteContent?: SiteContentConfig;
}

export const CatalogProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [products, setProducts] = useState<Product[]>(seedProducts);
  const [categories, setCategories] = useState<CategoryRecord[]>([]);
  const [siteContent, setSiteContent] = useState<SiteContentConfig>(DEFAULT_SITE_CONTENT);
  const [catalogVersion, setCatalogVersion] = useState<string>('initial');
  const [isLoaded, setIsLoaded] = useState(false);
  const channelRef = useRef<BroadcastChannel | null>(null);
  const fetchingRef = useRef(false);

  const refreshCatalog = useCallback(async () => {
    if (fetchingRef.current) return;
    fetchingRef.current = true;
    try {
      const res = await fetch('/api/catalog', {
        method: 'GET',
        headers: { Accept: 'application/json' },
        cache: 'no-store',
      });
      if (!res.ok) return;
      const data = (await res.json()) as CatalogApiResponse;
      if (Array.isArray(data.products)) {
        setProducts(data.products);
      }
      if (Array.isArray(data.categories)) {
        setCategories(data.categories);
      }
      if (data.siteContent) {
        setSiteContent({
          announcement: data.siteContent.announcement || DEFAULT_SITE_CONTENT.announcement,
          hero: data.siteContent.hero || DEFAULT_SITE_CONTENT.hero,
          promoBanners: Array.isArray(data.siteContent.promoBanners)
            ? data.siteContent.promoBanners
            : DEFAULT_SITE_CONTENT.promoBanners,
          featuredCollections: Array.isArray(data.siteContent.featuredCollections)
            ? data.siteContent.featuredCollections
            : DEFAULT_SITE_CONTENT.featuredCollections,
          offers: Array.isArray(data.siteContent.offers)
            ? data.siteContent.offers
            : DEFAULT_SITE_CONTENT.offers,
          contactInfo: data.siteContent.contactInfo || DEFAULT_SITE_CONTENT.contactInfo,
          storeSettings: data.siteContent.storeSettings || DEFAULT_SITE_CONTENT.storeSettings,
        });
      }
      if (data.version) {
        setCatalogVersion(data.version);
      }
      setIsLoaded(true);
    } catch {
      // Keep current catalog state cleanly if offline/transient error
      setIsLoaded(true);
    } finally {
      fetchingRef.current = false;
    }
  }, []);

  const notifyCatalogUpdated = useCallback(() => {
    try {
      if (typeof BroadcastChannel !== 'undefined') {
        const ch = channelRef.current || new BroadcastChannel(CATALOG_SYNC_CHANNEL);
        ch.postMessage({ type: 'catalog_updated', ts: Date.now() });
      }
    } catch {
      // ignore BroadcastChannel restrictions
    }
    try {
      localStorage.setItem('noore_catalog_ping', String(Date.now()));
    } catch {
      // ignore
    }
    void refreshCatalog();
  }, [refreshCatalog]);

  useEffect(() => {
    void refreshCatalog();

    let channel: BroadcastChannel | null = null;
    if (typeof BroadcastChannel !== 'undefined') {
      try {
        channel = new BroadcastChannel(CATALOG_SYNC_CHANNEL);
        channelRef.current = channel;
        channel.onmessage = () => {
          void refreshCatalog();
        };
      } catch {
        channel = null;
      }
    }

    const onFocus = () => {
      void refreshCatalog();
    };
    const onStorage = (e: StorageEvent) => {
      if (e.key === 'noore_catalog_ping') {
        void refreshCatalog();
      }
    };

    window.addEventListener('focus', onFocus);
    window.addEventListener('storage', onStorage);

    return () => {
      window.removeEventListener('focus', onFocus);
      window.removeEventListener('storage', onStorage);
      if (channel) {
        channel.close();
      }
      channelRef.current = null;
    };
  }, [refreshCatalog]);

  const value = useMemo<CatalogContextValue>(
    () => ({
      products,
      categories,
      siteContent,
      catalogVersion,
      isLoaded,
      refreshCatalog,
      notifyCatalogUpdated,
    }),
    [products, categories, siteContent, catalogVersion, isLoaded, refreshCatalog, notifyCatalogUpdated]
  );

  return <CatalogContext.Provider value={value}>{children}</CatalogContext.Provider>;
};

export function useCatalog(): CatalogContextValue {
  const ctx = useContext(CatalogContext);
  if (!ctx) {
    throw new Error('useCatalog must be used within CatalogProvider');
  }
  return ctx;
}
