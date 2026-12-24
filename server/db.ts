import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import os from 'node:os';
import { fileURLToPath } from 'node:url';
import { IMAGES, products as seedProducts } from '../src/data/products.ts';
import type {
  ActivityLogItem,
  CategoryRecord,
  CustomerRecord,
  LocalizedText,
  ManagedOrderItem,
  ManagedOrderRecord,
  ManagedOrderStatus,
  ManagedPaymentStatus,
  Product,
  ReviewItem,
  ShadeOption,
  SiteContentConfig,
  SkinType,
  UploadedMediaItem,
} from '../src/types/index.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const IS_SERVERLESS = Boolean(process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME);
const DATA_DIR = IS_SERVERLESS
  ? path.join(os.tmpdir(), 'noore-data')
  : path.resolve(__dirname, 'data');
const DB_PATH = path.resolve(DATA_DIR, 'noore.db');

export const UPLOADS_DIR = IS_SERVERLESS
  ? path.join(os.tmpdir(), 'noore-uploads')
  : path.resolve(__dirname, '..', 'public', 'uploads');

const DEFAULT_CATEGORIES: Array<Omit<CategoryRecord, 'productCount' | 'createdAt' | 'updatedAt'>> = [
  { slug: 'cleansers', parentGroup: 'skincare', name: { en: 'Face Cleansers', ur: 'فیس کلینزر' }, description: { en: 'Gentle pH-balanced cleansers and washes', ur: 'نرم اور متوازن فیس واش' }, image: IMAGES.silkCleanser, sortOrder: 1, isActive: true },
  { slug: 'moisturizers', parentGroup: 'skincare', name: { en: 'Moisturizers', ur: 'موئسچرائزر' }, description: { en: 'Barrier-repair creams and oil-free gels', ur: 'نمی اور بیریئر کیئر کریمیں' }, image: IMAGES.moisturizer, sortOrder: 2, isActive: true },
  { slug: 'sunscreens', parentGroup: 'skincare', name: { en: 'Sunscreens', ur: 'سن اسکرین' }, description: { en: 'SPF 30 & SPF 50 zero-white-cast defense', ur: 'ایس پی ایف ۳۰ اور ۵۰ تحفظ' }, image: IMAGES.sunscreen, sortOrder: 3, isActive: true },
  { slug: 'face-serums', parentGroup: 'skincare', name: { en: 'Face Serums', ur: 'فیس سیرم' }, description: { en: 'Vitamin C, Hyaluronic Acid & Niacinamide elixirs', ur: 'وٹامن سی اور ہائیلورونک سیرم' }, image: IMAGES.serum, sortOrder: 4, isActive: true },
  { slug: 'exfoliators', parentGroup: 'skincare', name: { en: 'Exfoliators', ur: 'ایکسفولیئیٹر' }, description: { en: 'Gentle PHA and enzyme resurfacing tonics', ur: 'نرم ایکسفولیئیٹنگ ٹونکس' }, image: IMAGES.editorialRitual, sortOrder: 5, isActive: true },
  { slug: 'toners', parentGroup: 'skincare', name: { en: 'Face Toners', ur: 'فیس ٹونر' }, description: { en: 'Alcohol-free botanical hydrosol mists', ur: 'الکوہل فری ہائیڈریٹنگ مسٹ' }, image: IMAGES.roseMistToner, sortOrder: 6, isActive: true },
  { slug: 'eye-care', parentGroup: 'skincare', name: { en: 'Eye Care', ur: 'آئی کیئر' }, description: { en: 'Peptide eye creams and collagen patches', ur: 'آئی کریم اور پیچز' }, image: IMAGES.eyeCream, sortOrder: 7, isActive: true },
  { slug: 'lip-care', parentGroup: 'skincare', name: { en: 'Lip Care', ur: 'لپ کیئر' }, description: { en: 'Overnight sleeping masks and nourishing balms', ur: 'لپ سلیپنگ ماسک اور بام' }, image: IMAGES.sleepingLipMask, sortOrder: 8, isActive: true },
  { slug: 'sheet-masks', parentGroup: 'skincare', name: { en: 'Masks & Sheet Masks', ur: 'فیس اور شیٹ ماسک' }, description: { en: 'Hydrating sheet masks and purifying clay', ur: 'ہائیڈریٹنگ شیٹ اور کلے ماسک' }, image: IMAGES.sheetMask, sortOrder: 9, isActive: true },
  { slug: 'makeup-removers', parentGroup: 'skincare', name: { en: 'Makeup Removers', ur: 'میک اپ ریموور' }, description: { en: 'Silky cleansing oils and micellar balms', ur: 'کلینزنگ آئل اور بام' }, image: IMAGES.cleansingOil, sortOrder: 10, isActive: true },
  { slug: 'foundations', parentGroup: 'makeup', name: { en: 'Foundations', ur: 'فاؤنڈیشن' }, description: { en: 'Luminous serum and soft matte coverage', ur: 'سیرم اور میٹ فاؤنڈیشن' }, image: IMAGES.foundation, sortOrder: 11, isActive: true },
  { slug: 'concealers', parentGroup: 'makeup', name: { en: 'Concealers', ur: 'کنسیلر' }, description: { en: 'Crease-resistant brightening coverage', ur: 'برائٹننگ اور سموتھ کنسیلر' }, image: IMAGES.concealer, sortOrder: 12, isActive: true },
  { slug: 'bb-cc-creams', parentGroup: 'makeup', name: { en: 'BB & CC Creams', ur: 'بی بی / سی سی کریم' }, description: { en: 'Lightweight tinted skin perfection', ur: 'ہلکی ٹنٹڈ کریم' }, image: IMAGES.matteFoundation, sortOrder: 13, isActive: true },
  { slug: 'lipsticks', parentGroup: 'makeup', name: { en: 'Lipsticks', ur: 'لپ اسٹک' }, description: { en: 'Velvet matte, creamy and satin bullets', ur: 'میٹ، کریمی اور ساٹن لپ اسٹک' }, image: IMAGES.lipstick, sortOrder: 14, isActive: true },
  { slug: 'lip-gloss-tints', parentGroup: 'makeup', name: { en: 'Lip Gloss & Tints', ur: 'لپ گلوس اور ٹنٹ' }, description: { en: 'Mirror-shine lip oils, glosses & gel tints', ur: 'چمکدار لپ گلوس اور ٹنٹ' }, image: IMAGES.shadePinkGloss, sortOrder: 15, isActive: true },
  { slug: 'blush-highlighters', parentGroup: 'makeup', name: { en: 'Blush & Highlighters', ur: 'بلش اور ہائی لائٹر' }, description: { en: 'Luminous baked powders and velvet compacts', ur: 'بلش اور ہائی لائٹر' }, image: IMAGES.blush, sortOrder: 16, isActive: true },
  { slug: 'bronzers-contour', parentGroup: 'makeup', name: { en: 'Bronzers & Contour', ur: 'برانزر اور کنٹور' }, description: { en: 'Warm sun-kissed sculpting powders', ur: 'اسکلپٹنگ برانزر' }, image: IMAGES.bronzerContour, sortOrder: 17, isActive: true },
  { slug: 'mascaras', parentGroup: 'makeup', name: { en: 'Mascaras', ur: 'مسکارا' }, description: { en: 'Panoramic lengthening & lash volume', ur: 'والیوم اور لینتھ مسکارا' }, image: IMAGES.mascara, sortOrder: 18, isActive: true },
  { slug: 'eyeliners', parentGroup: 'makeup', name: { en: 'Eyeliners', ur: 'آئی لائنر' }, description: { en: 'Smudge-proof silk kajal and precision liners', ur: 'واٹر پروف کاجل اور لائنر' }, image: IMAGES.kajalEyeliner, sortOrder: 19, isActive: true },
  { slug: 'eyeshadow-palettes', parentGroup: 'makeup', name: { en: 'Eyeshadow Palettes', ur: 'آئی شیڈو پیلیٹس' }, description: { en: 'Velvet mattes and bridal shimmer quads', ur: 'مخملی اور شمر آئی شیڈو' }, image: IMAGES.eyeshadow, sortOrder: 20, isActive: true },
  { slug: 'setting-powders-sprays', parentGroup: 'makeup', name: { en: 'Setting Powders & Sprays', ur: 'سیٹنگ پاؤڈر اور اسپرے' }, description: { en: 'Micro-fine setting veil and dewy mist', ur: 'سیٹنگ پاؤڈر اور اسپرے' }, image: IMAGES.settingPowder, sortOrder: 21, isActive: true },
  { slug: 'primers', parentGroup: 'makeup', name: { en: 'Primers', ur: 'پرائمر' }, description: { en: 'Pore-blurring hydrating base primers', ur: 'سموتھنگ پرائمر' }, image: IMAGES.glowSettingSpray, sortOrder: 22, isActive: true },
  { slug: 'beauty-accessories', parentGroup: 'beauty-accessories', name: { en: 'Beauty Accessories', ur: 'بیوٹی اسیسریز' }, description: { en: 'Artisan brushes, blending sponges & gua sha', ur: 'برش، سپنج اور گوا شا' }, image: IMAGES.accessories, sortOrder: 23, isActive: true },
];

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

export const REVENUE_ELIGIBLE_STATUSES = new Set<ManagedOrderStatus>([
  'confirmed',
  'processing',
  'shipped',
  'delivered',
]);

let dbInstance: DatabaseSync | null = null;

function ensureDirs() {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  if (!fs.existsSync(UPLOADS_DIR)) fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

function nowIso(): string {
  return new Date().toISOString();
}

function parseJson<T>(raw: string | null | undefined, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function getDb(): DatabaseSync {
  if (dbInstance) return dbInstance;
  ensureDirs();
  const db = new DatabaseSync(DB_PATH);
  db.exec('PRAGMA journal_mode = WAL;');
  db.exec('PRAGMA synchronous = NORMAL;');
  db.exec('PRAGMA foreign_keys = ON;');
  db.exec('PRAGMA busy_timeout = 5000;');
  initSchema(db);
  seedIfEmpty(db);
  dbInstance = db;
  return db;
}

function initSchema(db: DatabaseSync) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS admin_credentials (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      email TEXT NOT NULL,
      password_hash TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS admin_sessions (
      token_hash TEXT PRIMARY KEY,
      email TEXT NOT NULL,
      csrf_token TEXT NOT NULL,
      created_at INTEGER NOT NULL,
      expires_at INTEGER NOT NULL,
      last_seen_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS login_attempts (
      key TEXT PRIMARY KEY,
      count INTEGER NOT NULL,
      reset_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS categories (
      slug TEXT PRIMARY KEY,
      parent_group TEXT NOT NULL,
      name_en TEXT NOT NULL,
      name_ur TEXT NOT NULL,
      description_en TEXT NOT NULL DEFAULT '',
      description_ur TEXT NOT NULL DEFAULT '',
      image TEXT NOT NULL DEFAULT '',
      sort_order INTEGER NOT NULL DEFAULT 0,
      is_active INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS products (
      id TEXT PRIMARY KEY,
      slug TEXT UNIQUE NOT NULL,
      brand TEXT NOT NULL,
      name_en TEXT NOT NULL,
      name_ur TEXT NOT NULL,
      subtitle_en TEXT NOT NULL DEFAULT '',
      subtitle_ur TEXT NOT NULL DEFAULT '',
      category TEXT NOT NULL,
      parent_group TEXT NOT NULL,
      skin_types_json TEXT NOT NULL DEFAULT '[]',
      all_skin_types_suitable INTEGER NOT NULL DEFAULT 0,
      price REAL NOT NULL,
      original_price REAL,
      rating REAL NOT NULL DEFAULT 4.8,
      review_count INTEGER NOT NULL DEFAULT 0,
      images_json TEXT NOT NULL DEFAULT '[]',
      description_en TEXT NOT NULL DEFAULT '',
      description_ur TEXT NOT NULL DEFAULT '',
      ingredients_en TEXT NOT NULL DEFAULT '',
      ingredients_ur TEXT NOT NULL DEFAULT '',
      how_to_use_en TEXT NOT NULL DEFAULT '',
      how_to_use_ur TEXT NOT NULL DEFAULT '',
      size TEXT NOT NULL DEFAULT '',
      shades_json TEXT NOT NULL DEFAULT '[]',
      stock INTEGER NOT NULL DEFAULT 25,
      low_stock_threshold INTEGER NOT NULL DEFAULT 5,
      is_available INTEGER NOT NULL DEFAULT 1,
      is_best_seller INTEGER NOT NULL DEFAULT 0,
      is_new_arrival INTEGER NOT NULL DEFAULT 0,
      is_trending INTEGER NOT NULL DEFAULT 0,
      is_skincare_essential INTEGER NOT NULL DEFAULT 0,
      is_customer_favorite INTEGER NOT NULL DEFAULT 0,
      is_special_offer INTEGER NOT NULL DEFAULT 0,
      collection TEXT NOT NULL DEFAULT 'velvet-rose',
      reviews_json TEXT NOT NULL DEFAULT '[]',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS customers (
      id TEXT PRIMARY KEY,
      full_name TEXT NOT NULL,
      email TEXT NOT NULL DEFAULT '',
      phone TEXT NOT NULL,
      city TEXT NOT NULL DEFAULT '',
      address TEXT NOT NULL DEFAULT '',
      notes TEXT NOT NULL DEFAULT '',
      orders_count INTEGER NOT NULL DEFAULT 0,
      total_spent REAL NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS orders (
      id TEXT PRIMARY KEY,
      order_number TEXT UNIQUE NOT NULL,
      customer_id TEXT,
      customer_name TEXT NOT NULL,
      customer_email TEXT NOT NULL DEFAULT '',
      customer_phone TEXT NOT NULL,
      shipping_address TEXT NOT NULL,
      city TEXT NOT NULL,
      postal_code TEXT NOT NULL DEFAULT '',
      notes TEXT NOT NULL DEFAULT '',
      payment_method TEXT NOT NULL DEFAULT 'cod',
      payment_status TEXT NOT NULL DEFAULT 'pending',
      status TEXT NOT NULL DEFAULT 'pending',
      items_json TEXT NOT NULL DEFAULT '[]',
      subtotal REAL NOT NULL,
      discount REAL NOT NULL DEFAULT 0,
      loyalty_discount REAL NOT NULL DEFAULT 0,
      shipping REAL NOT NULL DEFAULT 0,
      total REAL NOT NULL,
      coupon_code TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE SET NULL
    );

    CREATE TABLE IF NOT EXISTS site_content (
      key TEXT PRIMARY KEY,
      value_json TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS activity_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      actor_email TEXT NOT NULL,
      action TEXT NOT NULL,
      entity_type TEXT NOT NULL,
      entity_id TEXT NOT NULL DEFAULT '',
      summary TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS uploaded_media (
      id TEXT PRIMARY KEY,
      filename TEXT NOT NULL,
      mime_type TEXT NOT NULL,
      size_bytes INTEGER NOT NULL,
      url TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS meta_state (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_products_category ON products(category);
    CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status);
    CREATE INDEX IF NOT EXISTS idx_orders_customer ON orders(customer_id);
    CREATE INDEX IF NOT EXISTS idx_activity_created ON activity_logs(created_at DESC);
    CREATE INDEX IF NOT EXISTS idx_sessions_expires ON admin_sessions(expires_at);
  `);
}

function seedIfEmpty(db: DatabaseSync) {
  const ts = nowIso();
  const catCount = (db.prepare('SELECT COUNT(*) AS cnt FROM categories').get() as { cnt: number }).cnt;
  if (catCount === 0) {
    const insertCat = db.prepare(`
      INSERT OR IGNORE INTO categories
      (slug, parent_group, name_en, name_ur, description_en, description_ur, image, sort_order, is_active, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    for (const c of DEFAULT_CATEGORIES) {
      insertCat.run(
        c.slug,
        c.parentGroup,
        c.name.en,
        c.name.ur,
        c.description.en,
        c.description.ur,
        c.image,
        c.sortOrder,
        c.isActive ? 1 : 0,
        ts,
        ts
      );
    }
  }

  const prodSeedFlag = db.prepare("SELECT value FROM meta_state WHERE key = 'seeded_products_v1'").get() as
    | { value: string }
    | undefined;
  const prodCount = (db.prepare('SELECT COUNT(*) AS cnt FROM products').get() as { cnt: number }).cnt;

  if (!prodSeedFlag && prodCount === 0) {
    const insertProd = db.prepare(`
      INSERT OR IGNORE INTO products (
        id, slug, brand, name_en, name_ur, subtitle_en, subtitle_ur,
        category, parent_group, skin_types_json, all_skin_types_suitable,
        price, original_price, rating, review_count, images_json,
        description_en, description_ur, ingredients_en, ingredients_ur,
        how_to_use_en, how_to_use_ur, size, shades_json,
        stock, low_stock_threshold, is_available,
        is_best_seller, is_new_arrival, is_trending, is_skincare_essential,
        is_customer_favorite, is_special_offer, collection, reviews_json,
        created_at, updated_at
      ) VALUES (
        ?, ?, ?, ?, ?, ?, ?,
        ?, ?, ?, ?,
        ?, ?, ?, ?, ?,
        ?, ?, ?, ?,
        ?, ?, ?, ?,
        ?, ?, ?,
        ?, ?, ?, ?,
        ?, ?, ?, ?,
        ?, ?
      )
    `);
    for (let i = 0; i < seedProducts.length; i++) {
      const p = seedProducts[i];
      // Deterministic realistic starting stock levels for real inventory tracking
      const initialStock = p.isBestSeller ? 18 : p.isTrending ? 12 : 24;
      insertProd.run(
        p.id,
        p.slug,
        p.brand,
        p.name.en,
        p.name.ur,
        p.subtitle.en,
        p.subtitle.ur,
        p.category,
        p.parentGroup,
        JSON.stringify(p.skinTypes || []),
        p.allSkinTypesSuitable ? 1 : 0,
        p.price,
        p.originalPrice ?? null,
        p.rating,
        p.reviewCount,
        JSON.stringify(p.images || []),
        p.description.en,
        p.description.ur,
        p.ingredients.en,
        p.ingredients.ur,
        p.howToUse.en,
        p.howToUse.ur,
        p.size,
        JSON.stringify(p.shades || []),
        initialStock,
        5,
        1,
        p.isBestSeller ? 1 : 0,
        p.isNewArrival ? 1 : 0,
        p.isTrending ? 1 : 0,
        p.isSkincareEssential ? 1 : 0,
        p.isCustomerFavorite ? 1 : 0,
        p.isSpecialOffer ? 1 : 0,
        p.collection,
        JSON.stringify(p.reviews || []),
        ts,
        ts
      );
    }
    db.prepare("INSERT OR REPLACE INTO meta_state (key, value) VALUES ('seeded_products_v1', '1')").run();
  }

  const upsertContent = db.prepare(`
    INSERT OR IGNORE INTO site_content (key, value_json, updated_at) VALUES (?, ?, ?)
  `);
  const contentEntries: Array<[keyof SiteContentConfig, unknown]> = [
    ['announcement', DEFAULT_SITE_CONTENT.announcement],
    ['hero', DEFAULT_SITE_CONTENT.hero],
    ['promoBanners', DEFAULT_SITE_CONTENT.promoBanners],
    ['featuredCollections', DEFAULT_SITE_CONTENT.featuredCollections],
    ['offers', DEFAULT_SITE_CONTENT.offers],
    ['contactInfo', DEFAULT_SITE_CONTENT.contactInfo],
    ['storeSettings', DEFAULT_SITE_CONTENT.storeSettings],
  ];
  for (const [k, v] of contentEntries) {
    upsertContent.run(k, JSON.stringify(v), ts);
  }

  db.prepare("INSERT OR IGNORE INTO meta_state (key, value) VALUES ('catalog_version', ?)").run(ts);
}

export function bumpCatalogVersion() {
  const db = getDb();
  const ts = nowIso();
  db.prepare("INSERT OR REPLACE INTO meta_state (key, value) VALUES ('catalog_version', ?)").run(ts);
  return ts;
}

export function getCatalogVersion(): string {
  const db = getDb();
  const row = db.prepare("SELECT value FROM meta_state WHERE key = 'catalog_version'").get() as
    | { value: string }
    | undefined;
  return row?.value || nowIso();
}

function rowToProduct(row: Record<string, unknown>): Product {
  return {
    id: String(row.id),
    slug: String(row.slug),
    brand: String(row.brand),
    name: { en: String(row.name_en), ur: String(row.name_ur) },
    subtitle: { en: String(row.subtitle_en), ur: String(row.subtitle_ur) },
    category: String(row.category) as Product['category'],
    parentGroup: String(row.parent_group) as Product['parentGroup'],
    skinTypes: parseJson<SkinType[]>(String(row.skin_types_json), []),
    allSkinTypesSuitable: Boolean(row.all_skin_types_suitable),
    price: Number(row.price),
    originalPrice: row.original_price !== null && row.original_price !== undefined ? Number(row.original_price) : undefined,
    rating: Number(row.rating),
    reviewCount: Number(row.review_count),
    images: parseJson<string[]>(String(row.images_json), []),
    description: { en: String(row.description_en), ur: String(row.description_ur) },
    ingredients: { en: String(row.ingredients_en), ur: String(row.ingredients_ur) },
    howToUse: { en: String(row.how_to_use_en), ur: String(row.how_to_use_ur) },
    size: String(row.size),
    shades: parseJson<ShadeOption[]>(String(row.shades_json), []),
    stock: Number(row.stock ?? 0),
    lowStockThreshold: Number(row.low_stock_threshold ?? 5),
    isAvailable: Boolean(row.is_available),
    isBestSeller: Boolean(row.is_best_seller),
    isNewArrival: Boolean(row.is_new_arrival),
    isTrending: Boolean(row.is_trending),
    isSkincareEssential: Boolean(row.is_skincare_essential),
    isCustomerFavorite: Boolean(row.is_customer_favorite),
    isSpecialOffer: Boolean(row.is_special_offer),
    collection: (String(row.collection) as Product['collection']) || 'velvet-rose',
    reviews: parseJson<ReviewItem[]>(String(row.reviews_json), []),
  };
}

function rowToCategory(row: Record<string, unknown>): CategoryRecord {
  return {
    slug: String(row.slug),
    parentGroup: String(row.parent_group) as CategoryRecord['parentGroup'],
    name: { en: String(row.name_en), ur: String(row.name_ur) },
    description: { en: String(row.description_en || ''), ur: String(row.description_ur || '') },
    image: String(row.image || ''),
    sortOrder: Number(row.sort_order ?? 0),
    isActive: Boolean(row.is_active),
    productCount: row.product_count !== undefined ? Number(row.product_count) : undefined,
    createdAt: row.created_at ? String(row.created_at) : undefined,
    updatedAt: row.updated_at ? String(row.updated_at) : undefined,
  };
}

function rowToOrder(row: Record<string, unknown>): ManagedOrderRecord {
  return {
    id: String(row.id),
    orderNumber: String(row.order_number),
    customerId: row.customer_id ? String(row.customer_id) : null,
    customerName: String(row.customer_name),
    customerEmail: String(row.customer_email || ''),
    customerPhone: String(row.customer_phone),
    shippingAddress: String(row.shipping_address),
    city: String(row.city),
    postalCode: String(row.postal_code || ''),
    notes: String(row.notes || ''),
    paymentMethod: (String(row.payment_method) as ManagedOrderRecord['paymentMethod']) || 'cod',
    paymentStatus: (String(row.payment_status) as ManagedPaymentStatus) || 'pending',
    status: (String(row.status) as ManagedOrderStatus) || 'pending',
    items: parseJson<ManagedOrderItem[]>(String(row.items_json), []),
    subtotal: Number(row.subtotal),
    discount: Number(row.discount),
    loyaltyDiscount: Number(row.loyalty_discount),
    shipping: Number(row.shipping),
    total: Number(row.total),
    couponCode: String(row.coupon_code || ''),
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  };
}

function rowToCustomer(row: Record<string, unknown>): CustomerRecord {
  return {
    id: String(row.id),
    fullName: String(row.full_name),
    email: String(row.email || ''),
    phone: String(row.phone),
    city: String(row.city || ''),
    address: String(row.address || ''),
    notes: String(row.notes || ''),
    ordersCount: Number(row.orders_count ?? 0),
    totalSpent: Number(row.total_spent ?? 0),
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  };
}

export function getAllProducts(options?: { onlyAvailable?: boolean }): Product[] {
  const db = getDb();
  const sql = options?.onlyAvailable
    ? 'SELECT * FROM products WHERE is_available = 1 ORDER BY updated_at DESC, rowid ASC'
    : 'SELECT * FROM products ORDER BY updated_at DESC, rowid ASC';
  const rows = db.prepare(sql).all() as Array<Record<string, unknown>>;
  return rows.map(rowToProduct);
}

export function getProductById(id: string): Product | null {
  const db = getDb();
  const row = db.prepare('SELECT * FROM products WHERE id = ?').get(id) as Record<string, unknown> | undefined;
  return row ? rowToProduct(row) : null;
}

export function getProductBySlug(slug: string): Product | null {
  const db = getDb();
  const row = db.prepare('SELECT * FROM products WHERE slug = ?').get(slug) as Record<string, unknown> | undefined;
  return row ? rowToProduct(row) : null;
}

export function queryAdminProducts(params: {
  search?: string;
  category?: string;
  availability?: 'all' | 'available' | 'hidden';
  stock?: 'all' | 'low' | 'out' | 'in';
  page?: number;
  limit?: number;
}): { items: Product[]; total: number; page: number; limit: number } {
  const db = getDb();
  const where: string[] = [];
  const args: Array<string | number> = [];

  if (params.search?.trim()) {
    const q = `%${params.search.trim().toLowerCase()}%`;
    where.push('(LOWER(name_en) LIKE ? OR LOWER(name_ur) LIKE ? OR LOWER(brand) LIKE ? OR LOWER(slug) LIKE ? OR LOWER(id) LIKE ?)');
    args.push(q, q, q, q, q);
  }
  if (params.category && params.category !== 'all') {
    where.push('(category = ? OR parent_group = ?)');
    args.push(params.category, params.category);
  }
  if (params.availability === 'available') {
    where.push('is_available = 1');
  } else if (params.availability === 'hidden') {
    where.push('is_available = 0');
  }
  if (params.stock === 'out') {
    where.push('stock <= 0');
  } else if (params.stock === 'low') {
    where.push('stock > 0 AND stock <= low_stock_threshold');
  } else if (params.stock === 'in') {
    where.push('stock > low_stock_threshold');
  }

  const whereSql = where.length > 0 ? `WHERE ${where.join(' AND ')}` : '';
  const total = (db.prepare(`SELECT COUNT(*) AS cnt FROM products ${whereSql}`).get(...args) as { cnt: number }).cnt;
  const limit = Math.max(1, Math.min(100, params.limit || 12));
  const page = Math.max(1, params.page || 1);
  const offset = (page - 1) * limit;

  const rows = db
    .prepare(`SELECT * FROM products ${whereSql} ORDER BY updated_at DESC, rowid DESC LIMIT ? OFFSET ?`)
    .all(...args, limit, offset) as Array<Record<string, unknown>>;

  return { items: rows.map(rowToProduct), total, page, limit };
}

export function createProduct(input: Omit<Product, 'reviews'> & { id: string; slug: string }): Product {
  const db = getDb();
  const ts = nowIso();
  db.prepare(`
    INSERT INTO products (
      id, slug, brand, name_en, name_ur, subtitle_en, subtitle_ur,
      category, parent_group, skin_types_json, all_skin_types_suitable,
      price, original_price, rating, review_count, images_json,
      description_en, description_ur, ingredients_en, ingredients_ur,
      how_to_use_en, how_to_use_ur, size, shades_json,
      stock, low_stock_threshold, is_available,
      is_best_seller, is_new_arrival, is_trending, is_skincare_essential,
      is_customer_favorite, is_special_offer, collection, reviews_json,
      created_at, updated_at
    ) VALUES (
      ?, ?, ?, ?, ?, ?, ?,
      ?, ?, ?, ?,
      ?, ?, ?, ?, ?,
      ?, ?, ?, ?,
      ?, ?, ?, ?,
      ?, ?, ?,
      ?, ?, ?, ?,
      ?, ?, ?, ?,
      ?, ?
    )
  `).run(
    input.id,
    input.slug,
    input.brand,
    input.name.en,
    input.name.ur || input.name.en,
    input.subtitle.en || '',
    input.subtitle.ur || input.subtitle.en || '',
    input.category,
    input.parentGroup,
    JSON.stringify(input.skinTypes || []),
    input.allSkinTypesSuitable ? 1 : 0,
    input.price,
    input.originalPrice ?? null,
    input.rating ?? 4.8,
    input.reviewCount ?? 0,
    JSON.stringify(input.images || []),
    input.description.en || '',
    input.description.ur || input.description.en || '',
    input.ingredients.en || '',
    input.ingredients.ur || input.ingredients.en || '',
    input.howToUse.en || '',
    input.howToUse.ur || input.howToUse.en || '',
    input.size || '30ml',
    JSON.stringify(input.shades || []),
    input.stock ?? 25,
    input.lowStockThreshold ?? 5,
    input.isAvailable === false ? 0 : 1,
    input.isBestSeller ? 1 : 0,
    input.isNewArrival ? 1 : 0,
    input.isTrending ? 1 : 0,
    input.isSkincareEssential ? 1 : 0,
    input.isCustomerFavorite ? 1 : 0,
    input.isSpecialOffer ? 1 : 0,
    input.collection || 'velvet-rose',
    '[]',
    ts,
    ts
  );
  bumpCatalogVersion();
  return getProductById(input.id)!;
}

export function updateProduct(id: string, input: Omit<Product, 'reviews'> & { slug: string }): Product | null {
  const db = getDb();
  const existing = getProductById(id);
  if (!existing) return null;
  const ts = nowIso();
  db.prepare(`
    UPDATE products SET
      slug = ?, brand = ?, name_en = ?, name_ur = ?, subtitle_en = ?, subtitle_ur = ?,
      category = ?, parent_group = ?, skin_types_json = ?, all_skin_types_suitable = ?,
      price = ?, original_price = ?, rating = ?, review_count = ?, images_json = ?,
      description_en = ?, description_ur = ?, ingredients_en = ?, ingredients_ur = ?,
      how_to_use_en = ?, how_to_use_ur = ?, size = ?, shades_json = ?,
      stock = ?, low_stock_threshold = ?, is_available = ?,
      is_best_seller = ?, is_new_arrival = ?, is_trending = ?, is_skincare_essential = ?,
      is_customer_favorite = ?, is_special_offer = ?, collection = ?, updated_at = ?
    WHERE id = ?
  `).run(
    input.slug,
    input.brand,
    input.name.en,
    input.name.ur || input.name.en,
    input.subtitle.en || '',
    input.subtitle.ur || input.subtitle.en || '',
    input.category,
    input.parentGroup,
    JSON.stringify(input.skinTypes || []),
    input.allSkinTypesSuitable ? 1 : 0,
    input.price,
    input.originalPrice ?? null,
    input.rating ?? existing.rating,
    input.reviewCount ?? existing.reviewCount,
    JSON.stringify(input.images || []),
    input.description.en || '',
    input.description.ur || input.description.en || '',
    input.ingredients.en || '',
    input.ingredients.ur || input.ingredients.en || '',
    input.howToUse.en || '',
    input.howToUse.ur || input.howToUse.en || '',
    input.size || existing.size,
    JSON.stringify(input.shades || []),
    input.stock ?? existing.stock ?? 0,
    input.lowStockThreshold ?? existing.lowStockThreshold ?? 5,
    input.isAvailable === false ? 0 : 1,
    input.isBestSeller ? 1 : 0,
    input.isNewArrival ? 1 : 0,
    input.isTrending ? 1 : 0,
    input.isSkincareEssential ? 1 : 0,
    input.isCustomerFavorite ? 1 : 0,
    input.isSpecialOffer ? 1 : 0,
    input.collection || existing.collection,
    ts,
    id
  );
  bumpCatalogVersion();
  return getProductById(id);
}

export function updateProductStock(
  id: string,
  stock: number,
  lowStockThreshold?: number,
  isAvailable?: boolean
): Product | null {
  const db = getDb();
  const existing = getProductById(id);
  if (!existing) return null;
  db.prepare(`
    UPDATE products SET
      stock = ?, low_stock_threshold = ?, is_available = ?, updated_at = ?
    WHERE id = ?
  `).run(
    Math.max(0, Math.round(stock)),
    lowStockThreshold !== undefined ? Math.max(0, Math.round(lowStockThreshold)) : existing.lowStockThreshold ?? 5,
    isAvailable !== undefined ? (isAvailable ? 1 : 0) : existing.isAvailable === false ? 0 : 1,
    nowIso(),
    id
  );
  bumpCatalogVersion();
  return getProductById(id);
}

export function deleteProduct(id: string): boolean {
  const db = getDb();
  const res = db.prepare('DELETE FROM products WHERE id = ?').run(id);
  if (res.changes > 0) {
    bumpCatalogVersion();
    return true;
  }
  return false;
}

export function addReviewToProduct(
  productId: string,
  review: { author: LocalizedText; location: LocalizedText; rating: number; comment: LocalizedText; photo?: string }
): ReviewItem | null {
  const db = getDb();
  const product = getProductById(productId);
  if (!product) return null;
  const newRev: ReviewItem = {
    id: `rev-${Date.now()}-${crypto.randomBytes(2).toString('hex')}`,
    author: { en: review.author.en, ur: review.author.ur || review.author.en },
    location: { en: review.location.en || 'Client', ur: review.location.ur || review.location.en || 'صارف' },
    rating: review.rating,
    date: new Date().toISOString().split('T')[0],
    comment: { en: review.comment.en, ur: review.comment.ur || review.comment.en },
    verified: false,
    isSample: false,
    photo: review.photo,
  };
  const updated = [newRev, ...(product.reviews || [])].slice(0, 100);
  const newCount = (product.reviewCount || 0) + 1;
  db.prepare('UPDATE products SET reviews_json = ?, review_count = ?, updated_at = ? WHERE id = ?').run(
    JSON.stringify(updated),
    newCount,
    nowIso(),
    productId
  );
  bumpCatalogVersion();
  return newRev;
}

export function getAllCategories(options?: { onlyActive?: boolean }): CategoryRecord[] {
  const db = getDb();
  const sql = options?.onlyActive
    ? `SELECT c.*, (SELECT COUNT(*) FROM products p WHERE p.category = c.slug AND p.is_available = 1) AS product_count
       FROM categories c WHERE c.is_active = 1 ORDER BY c.sort_order ASC, c.name_en ASC`
    : `SELECT c.*, (SELECT COUNT(*) FROM products p WHERE p.category = c.slug) AS product_count
       FROM categories c ORDER BY c.sort_order ASC, c.name_en ASC`;
  const rows = db.prepare(sql).all() as Array<Record<string, unknown>>;
  return rows.map(rowToCategory);
}

export function getCategoryBySlug(slug: string): CategoryRecord | null {
  const db = getDb();
  const row = db
    .prepare(
      `SELECT c.*, (SELECT COUNT(*) FROM products p WHERE p.category = c.slug) AS product_count
       FROM categories c WHERE c.slug = ?`
    )
    .get(slug) as Record<string, unknown> | undefined;
  return row ? rowToCategory(row) : null;
}

export function createCategory(cat: Omit<CategoryRecord, 'productCount' | 'createdAt' | 'updatedAt'>): CategoryRecord {
  const db = getDb();
  const ts = nowIso();
  db.prepare(`
    INSERT INTO categories
    (slug, parent_group, name_en, name_ur, description_en, description_ur, image, sort_order, is_active, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    cat.slug,
    cat.parentGroup,
    cat.name.en,
    cat.name.ur || cat.name.en,
    cat.description.en || '',
    cat.description.ur || cat.description.en || '',
    cat.image || '',
    cat.sortOrder ?? 0,
    cat.isActive ? 1 : 0,
    ts,
    ts
  );
  bumpCatalogVersion();
  return getCategoryBySlug(cat.slug)!;
}

export function updateCategory(
  slug: string,
  patch: Partial<Omit<CategoryRecord, 'slug' | 'productCount' | 'createdAt' | 'updatedAt'>>
): CategoryRecord | null {
  const db = getDb();
  const existing = getCategoryBySlug(slug);
  if (!existing) return null;
  db.prepare(`
    UPDATE categories SET
      parent_group = ?, name_en = ?, name_ur = ?, description_en = ?, description_ur = ?,
      image = ?, sort_order = ?, is_active = ?, updated_at = ?
    WHERE slug = ?
  `).run(
    patch.parentGroup ?? existing.parentGroup,
    patch.name?.en ?? existing.name.en,
    patch.name?.ur ?? existing.name.ur,
    patch.description?.en ?? existing.description.en,
    patch.description?.ur ?? existing.description.ur,
    patch.image !== undefined ? patch.image : existing.image,
    patch.sortOrder ?? existing.sortOrder,
    patch.isActive !== undefined ? (patch.isActive ? 1 : 0) : existing.isActive ? 1 : 0,
    nowIso(),
    slug
  );
  bumpCatalogVersion();
  return getCategoryBySlug(slug);
}

export function deleteCategory(slug: string): boolean {
  const db = getDb();
  const res = db.prepare('DELETE FROM categories WHERE slug = ?').run(slug);
  if (res.changes > 0) {
    bumpCatalogVersion();
    return true;
  }
  return false;
}

export function getSiteContent(): SiteContentConfig {
  const db = getDb();
  const rows = db.prepare('SELECT key, value_json FROM site_content').all() as Array<{
    key: string;
    value_json: string;
  }>;
  const result: SiteContentConfig = { ...DEFAULT_SITE_CONTENT };
  for (const r of rows) {
    if (r.key === 'announcement') result.announcement = parseJson(r.value_json, DEFAULT_SITE_CONTENT.announcement);
    if (r.key === 'hero') result.hero = parseJson(r.value_json, DEFAULT_SITE_CONTENT.hero);
    if (r.key === 'promoBanners') result.promoBanners = parseJson(r.value_json, DEFAULT_SITE_CONTENT.promoBanners);
    if (r.key === 'featuredCollections') result.featuredCollections = parseJson(r.value_json, DEFAULT_SITE_CONTENT.featuredCollections);
    if (r.key === 'offers') result.offers = parseJson(r.value_json, DEFAULT_SITE_CONTENT.offers);
    if (r.key === 'contactInfo') result.contactInfo = parseJson(r.value_json, DEFAULT_SITE_CONTENT.contactInfo);
    if (r.key === 'storeSettings') result.storeSettings = parseJson(r.value_json, DEFAULT_SITE_CONTENT.storeSettings);
  }
  return result;
}

export function updateSiteContentSection(section: keyof SiteContentConfig, value: unknown): SiteContentConfig {
  const db = getDb();
  db.prepare('INSERT OR REPLACE INTO site_content (key, value_json, updated_at) VALUES (?, ?, ?)').run(
    section,
    JSON.stringify(value),
    nowIso()
  );
  bumpCatalogVersion();
  return getSiteContent();
}

function recalculateCustomerStats(db: DatabaseSync, customerId: string) {
  const stats = db
    .prepare(
      `SELECT COUNT(*) AS cnt,
              COALESCE(SUM(CASE WHEN status IN ('confirmed','processing','shipped','delivered') THEN total ELSE 0 END), 0) AS spent
       FROM orders WHERE customer_id = ? AND status != 'cancelled'`
    )
    .get(customerId) as { cnt: number; spent: number };
  db.prepare('UPDATE customers SET orders_count = ?, total_spent = ?, updated_at = ? WHERE id = ?').run(
    stats.cnt,
    stats.spent,
    nowIso(),
    customerId
  );
}

export function createCustomerOrder(input: {
  orderNumber: string;
  customer: {
    fullName: string;
    email?: string;
    phone: string;
    address: string;
    city: string;
    postalCode?: string;
    notes?: string;
  };
  paymentMethod: 'cod' | 'card' | 'bank';
  couponCode?: string;
  loyaltyDiscount: number;
  items: Array<{ productId: string; shadeId: string; quantity: number }>;
}): { order: ManagedOrderRecord } | { error: string; status: number } {
  const db = getDb();
  const content = getSiteContent();

  db.exec('BEGIN IMMEDIATE');
  try {
    const existingOrder = db
      .prepare('SELECT id FROM orders WHERE order_number = ?')
      .get(input.orderNumber) as { id: string } | undefined;
    if (existingOrder) {
      const ord = db.prepare('SELECT * FROM orders WHERE id = ?').get(existingOrder.id) as Record<string, unknown>;
      db.exec('COMMIT');
      return { order: rowToOrder(ord) };
    }

    const detailedItems: ManagedOrderItem[] = [];
    let subtotal = 0;

    for (const reqItem of input.items) {
      const prodRow = db.prepare('SELECT * FROM products WHERE id = ?').get(reqItem.productId) as
        | Record<string, unknown>
        | undefined;
      if (!prodRow) {
        db.exec('ROLLBACK');
        return { error: `Product not found: ${reqItem.productId}`, status: 400 };
      }
      const product = rowToProduct(prodRow);
      if (product.isAvailable === false) {
        db.exec('ROLLBACK');
        return { error: `"${product.name.en}" is currently unavailable.`, status: 400 };
      }
      const shade =
        product.shades.find((s) => s.id === reqItem.shadeId) ||
        product.shades.find((s) => s.code?.toLowerCase() === reqItem.shadeId.toLowerCase()) ||
        product.shades[0];

      const qty = Math.max(1, Math.min(99, reqItem.quantity));
      const nextStock = Math.max(0, (product.stock ?? 0) - qty);
      db.prepare('UPDATE products SET stock = ?, updated_at = ? WHERE id = ?').run(nextStock, nowIso(), product.id);

      subtotal += product.price * qty;
      detailedItems.push({
        productId: product.id,
        productName: product.name,
        slug: product.slug,
        shadeId: shade?.id || 'default',
        shadeName: shade?.name || { en: 'Signature', ur: 'اصل' },
        shadeCode: shade?.code,
        shadeHex: shade?.hex,
        image: shade?.image || product.images[0] || '',
        unitPrice: product.price,
        quantity: qty,
      });
    }

    const cleanCoupon = (input.couponCode || '').trim().toUpperCase();
    const activeOffer = content.offers.find((o) => o.isActive && o.code.toUpperCase() === cleanCoupon);
    const fallbackRate =
      cleanCoupon === 'NOORE15' || cleanCoupon === 'LUMIERE15'
        ? 0.15
        : cleanCoupon === 'GLOW20'
        ? 0.2
        : 0;
    const discountRate = activeOffer ? activeOffer.discountPercent / 100 : fallbackRate;
    const discount = Math.round(subtotal * discountRate);
    const afterPromo = Math.max(0, subtotal - discount);
    const loyaltyDiscount = Math.min(afterPromo, Math.max(0, Math.round(input.loyaltyDiscount || 0)));
    const afterDiscounts = Math.max(0, afterPromo - loyaltyDiscount);
    const shipping =
      afterDiscounts >= content.storeSettings.freeShippingThreshold ? 0 : content.storeSettings.shippingFee;
    const total = afterDiscounts + shipping;

    const ts = nowIso();
    const normalizedPhone = input.customer.phone.replace(/\s+/g, '');
    const normalizedEmail = (input.customer.email || '').trim().toLowerCase();

    let customerRow = (normalizedEmail
      ? db.prepare('SELECT * FROM customers WHERE LOWER(email) = ? LIMIT 1').get(normalizedEmail)
      : undefined) as Record<string, unknown> | undefined;
    if (!customerRow) {
      customerRow = db
        .prepare("SELECT * FROM customers WHERE REPLACE(phone, ' ', '') = ? LIMIT 1")
        .get(normalizedPhone) as Record<string, unknown> | undefined;
    }

    let customerId: string;
    if (customerRow) {
      customerId = String(customerRow.id);
      db.prepare(`
        UPDATE customers SET full_name = ?, email = ?, city = ?, address = ?, updated_at = ? WHERE id = ?
      `).run(
        input.customer.fullName,
        normalizedEmail || String(customerRow.email || ''),
        input.customer.city,
        input.customer.address,
        ts,
        customerId
      );
    } else {
      customerId = `cust-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`;
      db.prepare(`
        INSERT INTO customers (id, full_name, email, phone, city, address, notes, orders_count, total_spent, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, '', 0, 0, ?, ?)
      `).run(
        customerId,
        input.customer.fullName,
        normalizedEmail,
        input.customer.phone,
        input.customer.city,
        input.customer.address,
        ts,
        ts
      );
    }

    const orderId = `ord-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`;
    db.prepare(`
      INSERT INTO orders (
        id, order_number, customer_id, customer_name, customer_email, customer_phone,
        shipping_address, city, postal_code, notes, payment_method, payment_status,
        status, items_json, subtotal, discount, loyalty_discount, shipping, total,
        coupon_code, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      orderId,
      input.orderNumber,
      customerId,
      input.customer.fullName,
      normalizedEmail,
      input.customer.phone,
      input.customer.address,
      input.customer.city,
      input.customer.postalCode || '',
      input.customer.notes || '',
      input.paymentMethod,
      'pending',
      'awaiting_verification',
      JSON.stringify(detailedItems),
      subtotal,
      discount,
      loyaltyDiscount,
      shipping,
      total,
      activeOffer ? cleanCoupon : fallbackRate > 0 ? cleanCoupon : '',
      ts,
      ts
    );

    recalculateCustomerStats(db, customerId);
    bumpCatalogVersion();

    const createdRow = db.prepare('SELECT * FROM orders WHERE id = ?').get(orderId) as Record<string, unknown>;
    db.exec('COMMIT');
    return { order: rowToOrder(createdRow) };
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }
}

export function queryOrders(params: {
  search?: string;
  status?: string;
  page?: number;
  limit?: number;
}): { items: ManagedOrderRecord[]; total: number; page: number; limit: number } {
  const db = getDb();
  const where: string[] = [];
  const args: Array<string | number> = [];

  if (params.search?.trim()) {
    const q = `%${params.search.trim().toLowerCase()}%`;
    where.push('(LOWER(order_number) LIKE ? OR LOWER(customer_name) LIKE ? OR LOWER(customer_phone) LIKE ? OR LOWER(customer_email) LIKE ? OR LOWER(city) LIKE ?)');
    args.push(q, q, q, q, q);
  }
  if (params.status && params.status !== 'all') {
    where.push('status = ?');
    args.push(params.status);
  }
  const whereSql = where.length > 0 ? `WHERE ${where.join(' AND ')}` : '';
  const total = (db.prepare(`SELECT COUNT(*) AS cnt FROM orders ${whereSql}`).get(...args) as { cnt: number }).cnt;
  const limit = Math.max(1, Math.min(100, params.limit || 12));
  const page = Math.max(1, params.page || 1);
  const offset = (page - 1) * limit;

  const rows = db
    .prepare(`SELECT * FROM orders ${whereSql} ORDER BY created_at DESC LIMIT ? OFFSET ?`)
    .all(...args, limit, offset) as Array<Record<string, unknown>>;

  return { items: rows.map(rowToOrder), total, page, limit };
}

export function getOrderById(id: string): ManagedOrderRecord | null {
  const db = getDb();
  const row = db.prepare('SELECT * FROM orders WHERE id = ?').get(id) as Record<string, unknown> | undefined;
  return row ? rowToOrder(row) : null;
}

export function updateOrderStatus(
  id: string,
  status: ManagedOrderStatus,
  paymentStatus?: ManagedPaymentStatus,
  notes?: string
): ManagedOrderRecord | null {
  const db = getDb();
  const existing = getOrderById(id);
  if (!existing) return null;

  const nextPaymentStatus: ManagedPaymentStatus =
    paymentStatus ??
    (status === 'delivered'
      ? 'paid'
      : status === 'cancelled' && existing.paymentStatus === 'paid'
      ? 'refunded'
      : existing.paymentStatus);

  db.prepare('UPDATE orders SET status = ?, payment_status = ?, notes = ?, updated_at = ? WHERE id = ?').run(
    status,
    nextPaymentStatus,
    notes !== undefined ? notes : existing.notes,
    nowIso(),
    id
  );
  if (existing.customerId) {
    recalculateCustomerStats(db, existing.customerId);
  }
  return getOrderById(id);
}

export function deleteOrder(id: string): boolean {
  const db = getDb();
  const existing = getOrderById(id);
  if (!existing) return false;
  const res = db.prepare('DELETE FROM orders WHERE id = ?').run(id);
  if (res.changes > 0 && existing.customerId) {
    recalculateCustomerStats(db, existing.customerId);
  }
  return res.changes > 0;
}

export function queryCustomers(params: {
  search?: string;
  page?: number;
  limit?: number;
}): { items: CustomerRecord[]; total: number; page: number; limit: number } {
  const db = getDb();
  const where: string[] = [];
  const args: Array<string | number> = [];

  if (params.search?.trim()) {
    const q = `%${params.search.trim().toLowerCase()}%`;
    where.push('(LOWER(full_name) LIKE ? OR LOWER(email) LIKE ? OR LOWER(phone) LIKE ? OR LOWER(city) LIKE ?)');
    args.push(q, q, q, q);
  }
  const whereSql = where.length > 0 ? `WHERE ${where.join(' AND ')}` : '';
  const total = (db.prepare(`SELECT COUNT(*) AS cnt FROM customers ${whereSql}`).get(...args) as { cnt: number }).cnt;
  const limit = Math.max(1, Math.min(100, params.limit || 12));
  const page = Math.max(1, params.page || 1);
  const offset = (page - 1) * limit;

  const rows = db
    .prepare(`SELECT * FROM customers ${whereSql} ORDER BY updated_at DESC LIMIT ? OFFSET ?`)
    .all(...args, limit, offset) as Array<Record<string, unknown>>;

  return { items: rows.map(rowToCustomer), total, page, limit };
}

export function getCustomerWithOrders(id: string): { customer: CustomerRecord; orders: ManagedOrderRecord[] } | null {
  const db = getDb();
  const row = db.prepare('SELECT * FROM customers WHERE id = ?').get(id) as Record<string, unknown> | undefined;
  if (!row) return null;
  const orderRows = db
    .prepare('SELECT * FROM orders WHERE customer_id = ? ORDER BY created_at DESC')
    .all(id) as Array<Record<string, unknown>>;
  return {
    customer: rowToCustomer(row),
    orders: orderRows.map(rowToOrder),
  };
}

export function createCustomer(input: Omit<CustomerRecord, 'id' | 'ordersCount' | 'totalSpent' | 'createdAt' | 'updatedAt'>): CustomerRecord {
  const db = getDb();
  const ts = nowIso();
  const id = `cust-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`;
  db.prepare(`
    INSERT INTO customers (id, full_name, email, phone, city, address, notes, orders_count, total_spent, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, 0, 0, ?, ?)
  `).run(id, input.fullName, input.email.toLowerCase(), input.phone, input.city, input.address, input.notes, ts, ts);
  const row = db.prepare('SELECT * FROM customers WHERE id = ?').get(id) as Record<string, unknown>;
  return rowToCustomer(row);
}

export function updateCustomer(
  id: string,
  input: Omit<CustomerRecord, 'id' | 'ordersCount' | 'totalSpent' | 'createdAt' | 'updatedAt'>
): CustomerRecord | null {
  const db = getDb();
  const existing = db.prepare('SELECT id FROM customers WHERE id = ?').get(id);
  if (!existing) return null;
  db.prepare(`
    UPDATE customers SET full_name = ?, email = ?, phone = ?, city = ?, address = ?, notes = ?, updated_at = ?
    WHERE id = ?
  `).run(input.fullName, input.email.toLowerCase(), input.phone, input.city, input.address, input.notes, nowIso(), id);
  const row = db.prepare('SELECT * FROM customers WHERE id = ?').get(id) as Record<string, unknown>;
  return rowToCustomer(row);
}

export function deleteCustomer(id: string): boolean {
  const db = getDb();
  const res = db.prepare('DELETE FROM customers WHERE id = ?').run(id);
  return res.changes > 0;
}

export function logActivity(actorEmail: string, action: string, entityType: string, entityId: string, summary: string) {
  const db = getDb();
  db.prepare(`
    INSERT INTO activity_logs (actor_email, action, entity_type, entity_id, summary, created_at)
    VALUES (?, ?, ?, ?, ?, ?)
  `).run(actorEmail, action, entityType, entityId, summary.slice(0, 300), nowIso());
}

export function getActivities(limit = 30, offset = 0): { items: ActivityLogItem[]; total: number } {
  const db = getDb();
  const total = (db.prepare('SELECT COUNT(*) AS cnt FROM activity_logs').get() as { cnt: number }).cnt;
  const rows = db
    .prepare('SELECT * FROM activity_logs ORDER BY id DESC LIMIT ? OFFSET ?')
    .all(Math.max(1, Math.min(100, limit)), Math.max(0, offset)) as Array<Record<string, unknown>>;
  return {
    total,
    items: rows.map((r) => ({
      id: Number(r.id),
      actorEmail: String(r.actor_email),
      action: String(r.action),
      entityType: String(r.entity_type),
      entityId: String(r.entity_id || ''),
      summary: String(r.summary),
      createdAt: String(r.created_at),
    })),
  };
}

export function getOverviewMetrics() {
  const db = getDb();
  const productStats = db
    .prepare(`
      SELECT
        COUNT(*) AS totalProducts,
        SUM(CASE WHEN is_available = 1 THEN 1 ELSE 0 END) AS activeProducts,
        SUM(CASE WHEN stock <= 0 THEN 1 ELSE 0 END) AS outOfStockProducts,
        SUM(CASE WHEN stock > 0 AND stock <= low_stock_threshold THEN 1 ELSE 0 END) AS lowStockProducts
      FROM products
    `)
    .get() as {
    totalProducts: number;
    activeProducts: number;
    outOfStockProducts: number;
    lowStockProducts: number;
  };

  const categoryCount = (db.prepare('SELECT COUNT(*) AS cnt FROM categories').get() as { cnt: number }).cnt;
  const customerCount = (db.prepare('SELECT COUNT(*) AS cnt FROM customers').get() as { cnt: number }).cnt;

  const orderStats = db
    .prepare(`
      SELECT
        COUNT(*) AS totalOrders,
        SUM(CASE WHEN status IN ('pending', 'awaiting_verification') THEN 1 ELSE 0 END) AS pendingOrders,
        SUM(CASE WHEN status IN ('confirmed', 'processing', 'shipped', 'delivered') THEN 1 ELSE 0 END) AS confirmedOrders,
        SUM(CASE WHEN status = 'cancelled' THEN 1 ELSE 0 END) AS cancelledOrders,
        COALESCE(SUM(CASE WHEN status IN ('confirmed', 'processing', 'shipped', 'delivered') THEN total ELSE 0 END), 0) AS confirmedRevenue,
        COALESCE(SUM(CASE WHEN status IN ('pending', 'awaiting_verification') THEN total ELSE 0 END), 0) AS pendingOrderValue
      FROM orders
    `)
    .get() as {
    totalOrders: number;
    pendingOrders: number;
    confirmedOrders: number;
    cancelledOrders: number;
    confirmedRevenue: number;
    pendingOrderValue: number;
  };

  const recentOrdersRows = db
    .prepare('SELECT * FROM orders ORDER BY created_at DESC LIMIT 6')
    .all() as Array<Record<string, unknown>>;

  const lowStockRows = db
    .prepare('SELECT * FROM products WHERE stock <= low_stock_threshold ORDER BY stock ASC, updated_at DESC LIMIT 6')
    .all() as Array<Record<string, unknown>>;

  const recentActivities = getActivities(10, 0).items;

  return {
    totalProducts: Number(productStats.totalProducts || 0),
    activeProducts: Number(productStats.activeProducts || 0),
    outOfStockProducts: Number(productStats.outOfStockProducts || 0),
    lowStockProducts: Number(productStats.lowStockProducts || 0),
    totalCategories: categoryCount,
    totalOrders: Number(orderStats.totalOrders || 0),
    pendingOrders: Number(orderStats.pendingOrders || 0),
    confirmedOrders: Number(orderStats.confirmedOrders || 0),
    cancelledOrders: Number(orderStats.cancelledOrders || 0),
    totalCustomers: customerCount,
    hasReliableRevenue: Number(orderStats.confirmedOrders || 0) > 0,
    totalRevenue: Number(orderStats.confirmedRevenue || 0),
    pendingOrderValue: Number(orderStats.pendingOrderValue || 0),
    recentOrders: recentOrdersRows.map(rowToOrder),
    lowStockItems: lowStockRows.map(rowToProduct),
    recentActivities,
  };
}

export function saveUploadedMedia(meta: UploadedMediaItem) {
  const db = getDb();
  db.prepare(`
    INSERT INTO uploaded_media (id, filename, mime_type, size_bytes, url, created_at)
    VALUES (?, ?, ?, ?, ?, ?)
  `).run(meta.id, meta.filename, meta.mimeType, meta.sizeBytes, meta.url, meta.createdAt);
}

export function listUploadedMedia(): UploadedMediaItem[] {
  const db = getDb();
  const rows = db.prepare('SELECT * FROM uploaded_media ORDER BY created_at DESC LIMIT 100').all() as Array<
    Record<string, unknown>
  >;
  return rows.map((r) => ({
    id: String(r.id),
    filename: String(r.filename),
    mimeType: String(r.mime_type),
    sizeBytes: Number(r.size_bytes),
    url: String(r.url),
    createdAt: String(r.created_at),
  }));
}

export function deleteUploadedMedia(id: string): UploadedMediaItem | null {
  const db = getDb();
  const row = db.prepare('SELECT * FROM uploaded_media WHERE id = ?').get(id) as Record<string, unknown> | undefined;
  if (!row) return null;
  db.prepare('DELETE FROM uploaded_media WHERE id = ?').run(id);
  return {
    id: String(row.id),
    filename: String(row.filename),
    mimeType: String(row.mime_type),
    sizeBytes: Number(row.size_bytes),
    url: String(row.url),
    createdAt: String(row.created_at),
  };
}

// --- Admin Credentials & Sessions ---

export function getSavedAdminCredential(): { email: string; passwordHash: string } | null {
  const db = getDb();
  const row = db.prepare('SELECT email, password_hash FROM admin_credentials WHERE id = 1').get() as
    | { email: string; password_hash: string }
    | undefined;
  return row ? { email: row.email, passwordHash: row.password_hash } : null;
}

export function claimInitialAdminCredential(email: string, passwordHash: string): boolean {
  const db = getDb();
  const ts = nowIso();
  const res = db
    .prepare(
      'INSERT OR IGNORE INTO admin_credentials (id, email, password_hash, created_at, updated_at) VALUES (1, ?, ?, ?, ?)'
    )
    .run(email.trim().toLowerCase(), passwordHash, ts, ts);
  return res.changes > 0;
}

export function updateSavedAdminPassword(passwordHash: string): boolean {
  const db = getDb();
  const res = db
    .prepare('UPDATE admin_credentials SET password_hash = ?, updated_at = ? WHERE id = 1')
    .run(passwordHash, nowIso());
  return res.changes > 0;
}

export function createSessionRecord(params: {
  tokenHash: string;
  email: string;
  csrfToken: string;
  expiresAt: number;
}) {
  const db = getDb();
  const now = Date.now();
  db.prepare('DELETE FROM admin_sessions WHERE expires_at <= ?').run(now);
  db.prepare(`
    INSERT INTO admin_sessions (token_hash, email, csrf_token, created_at, expires_at, last_seen_at)
    VALUES (?, ?, ?, ?, ?, ?)
  `).run(params.tokenHash, params.email, params.csrfToken, now, params.expiresAt, now);
}

export function getSessionByTokenHash(tokenHash: string): {
  tokenHash: string;
  email: string;
  csrfToken: string;
  expiresAt: number;
} | null {
  const db = getDb();
  const row = db
    .prepare('SELECT token_hash, email, csrf_token, expires_at FROM admin_sessions WHERE token_hash = ?')
    .get(tokenHash) as
    | { token_hash: string; email: string; csrf_token: string; expires_at: number }
    | undefined;
  if (!row) return null;
  if (row.expires_at <= Date.now()) {
    db.prepare('DELETE FROM admin_sessions WHERE token_hash = ?').run(tokenHash);
    return null;
  }
  db.prepare('UPDATE admin_sessions SET last_seen_at = ? WHERE token_hash = ?').run(Date.now(), tokenHash);
  return {
    tokenHash: row.token_hash,
    email: row.email,
    csrfToken: row.csrf_token,
    expiresAt: row.expires_at,
  };
}

export function deleteSessionByTokenHash(tokenHash: string) {
  const db = getDb();
  db.prepare('DELETE FROM admin_sessions WHERE token_hash = ?').run(tokenHash);
}

export function countActiveSessions(): number {
  const db = getDb();
  db.prepare('DELETE FROM admin_sessions WHERE expires_at <= ?').run(Date.now());
  return (db.prepare('SELECT COUNT(*) AS cnt FROM admin_sessions').get() as { cnt: number }).cnt;
}

export function revokeOtherSessions(keepTokenHash: string): number {
  const db = getDb();
  const res = db.prepare('DELETE FROM admin_sessions WHERE token_hash != ?').run(keepTokenHash);
  return Number(res.changes);
}

// --- Login Rate Limiter (SQLite-persisted) ---

const MAX_LOGIN_ATTEMPTS = 5;
const LOGIN_WINDOW_MS = 15 * 60 * 1000;

export function checkLoginRateLimit(key: string): { allowed: boolean; retryAfterSec: number } {
  const db = getDb();
  const now = Date.now();
  const row = db.prepare('SELECT count, reset_at FROM login_attempts WHERE key = ?').get(key) as
    | { count: number; reset_at: number }
    | undefined;
  if (!row || row.reset_at <= now) {
    return { allowed: true, retryAfterSec: 0 };
  }
  if (row.count >= MAX_LOGIN_ATTEMPTS) {
    return { allowed: false, retryAfterSec: Math.max(1, Math.ceil((row.reset_at - now) / 1000)) };
  }
  return { allowed: true, retryAfterSec: 0 };
}

export function recordFailedLoginAttempt(key: string) {
  const db = getDb();
  const now = Date.now();
  const row = db.prepare('SELECT count, reset_at FROM login_attempts WHERE key = ?').get(key) as
    | { count: number; reset_at: number }
    | undefined;
  if (!row || row.reset_at <= now) {
    db.prepare('INSERT OR REPLACE INTO login_attempts (key, count, reset_at) VALUES (?, ?, ?)').run(
      key,
      1,
      now + LOGIN_WINDOW_MS
    );
  } else {
    db.prepare('UPDATE login_attempts SET count = count + 1 WHERE key = ?').run(key);
  }
}

export function clearLoginRateLimit(key: string) {
  const db = getDb();
  db.prepare('DELETE FROM login_attempts WHERE key = ?').run(key);
}
