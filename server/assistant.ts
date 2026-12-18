import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import type { Content, FunctionDeclaration } from '@google/genai';
import { products } from '../src/data/products.ts';
import type {
  CategorySlug,
  LocalOrderSummary,
  LocalizedText,
  Product,
  SkinType,
} from '../src/types/index.ts';

const VALID_CATEGORIES = new Set<CategorySlug>([
  'all',
  'makeup',
  'skincare',
  'cleansers',
  'moisturizers',
  'sunscreens',
  'face-serums',
  'exfoliators',
  'toners',
  'eye-care',
  'lip-care',
  'sheet-masks',
  'makeup-removers',
  'foundations',
  'concealers',
  'bb-cc-creams',
  'lipsticks',
  'lip-gloss-tints',
  'blush-highlighters',
  'bronzers-contour',
  'mascaras',
  'eyeliners',
  'eyeshadow-palettes',
  'setting-powders-sprays',
  'primers',
  'beauty-accessories',
]);

const VALID_SKIN_TYPES = new Set<SkinType>([
  'dry',
  'oily',
  'sensitive',
  'combination',
  'normal',
]);

const NEWEST_PRIORITY: Record<string, number> = {
  'ln-lip-07': 16,
  'ln-gls-01': 15,
  'ln-lip-08': 14,
  'ln-gls-02': 13,
  'ln-lip-11': 12,
  'ln-gls-03': 11,
  'ln-fnd-03': 10,
  'ln-brz-01': 9,
  'ln-set-01': 8,
  'ln-blh-03': 7,
  'ln-rem-01': 6,
  'ln-skn-04': 5,
  'ln-ton-02': 4,
  'ln-moi-02': 3,
  'ln-msk-01': 2,
  'ln-eye-01': 1,
};

const CATALOG_MIN_PRICE = Math.min(...products.map((p) => p.price));
const CATALOG_MAX_PRICE = Math.max(...products.map((p) => p.price));

export type SkinToneOption = 'fair' | 'medium' | 'warm' | 'deep';

export interface AssistantProductShade {
  id: string;
  code?: string;
  name: LocalizedText;
  hex: string;
  finish: string;
  finishLabel: LocalizedText;
  image?: string;
}

export interface AssistantProductCard {
  id: string;
  slug: string;
  brand: string;
  name: LocalizedText;
  subtitle: LocalizedText;
  category: string;
  parentGroup: string;
  skinTypes: SkinType[];
  allSkinTypesSuitable?: boolean;
  price: number;
  originalPrice?: number;
  discountPct: number;
  rating: number;
  reviewCount: number;
  size: string;
  image: string;
  inStock: boolean;
  description: LocalizedText;
  ingredients: LocalizedText;
  howToUse: LocalizedText;
  defaultShadeId: string;
  defaultShadeCode?: string;
  defaultShadeName: LocalizedText;
  defaultShadeHex: string;
  defaultShadeFinish: string;
  shades: AssistantProductShade[];
  isAlternative?: boolean;
}

export interface AssistantComparisonItem {
  id: string;
  slug: string;
  brand: string;
  name: LocalizedText;
  image: string;
  price: number;
  originalPrice?: number;
  discountPct: number;
  size: string;
  rating: number;
  reviewCount: number;
  category: string;
  skinTypes: SkinType[];
  allSkinTypesSuitable?: boolean;
  ingredients: LocalizedText;
  benefits: LocalizedText;
  finishes: string[];
  shades: AssistantProductShade[];
}

export interface AssistantRoutineStep {
  stepNumber: number;
  period: 'morning' | 'night';
  roleLabel: LocalizedText;
  product: AssistantProductCard;
  whenAndHow: LocalizedText;
}

export interface AssistantRoutinePlan {
  skinType: SkinType;
  concern?: string;
  timeOfDay: 'morning' | 'night' | 'both';
  morningSteps: AssistantRoutineStep[];
  nightSteps: AssistantRoutineStep[];
  totalPrice: number;
  sensitiveNote?: LocalizedText;
}

export interface AssistantCartConfirmation {
  product: AssistantProductCard;
  shadeId: string;
  shadeName: LocalizedText;
  shadeCode?: string;
  shadeHex: string;
  quantity: number;
}

export interface AssistantInteractivePrompt {
  type: 'skin_type' | 'skin_tone';
  productTypeContext?: string;
  shadeFamilyContext?: string;
}

export type AssistantClientAction =
  | {
      type: 'navigate';
      path: string;
      label: string;
    }
  | {
      type: 'filter_shop';
      category?: CategorySlug;
      skinType?: SkinType;
      brand?: string;
      searchQuery?: string;
      maxPrice?: number;
      sortBy?: 'curated' | 'popular' | 'newest' | 'price-asc' | 'price-desc' | 'rating';
      label: string;
    }
  | {
      type: 'add_to_cart';
      productId: string;
      shadeId?: string;
      quantity: number;
      openDrawer?: boolean;
      label: string;
    }
  | {
      type: 'update_cart';
      productId: string;
      shadeId?: string;
      quantity: number;
      label: string;
    }
  | {
      type: 'toggle_wishlist';
      productId: string;
      label: string;
    }
  | {
      type: 'apply_coupon';
      code: string;
      label: string;
    }
  | {
      type: 'open_cart_drawer';
      label: string;
    }
  | {
      type: 'set_language';
      language: 'en' | 'ur';
      label: string;
    }
  | {
      type: 'human_support';
      whatsappUrl: string;
      displayPhone: string;
      ownerName: string;
      label: string;
    };

export interface ChatHistoryTurn {
  role: 'user' | 'model';
  text: string;
}

export interface ClientCartSummaryItem {
  productId: string;
  productName: string;
  shadeId: string;
  shadeName: string;
  quantity: number;
  unitPrice: number;
}

export interface AssistantAppState {
  language: 'en' | 'ur';
  currentPath: string;
  cart: ClientCartSummaryItem[];
  subtotal: number;
  discountAmount: number;
  loyaltyDiscountAmount: number;
  shippingCost: number;
  total: number;
  couponCode: string;
  wishlistIds: string[];
  loyaltyEnrolled: boolean;
  loyaltyPoints: number;
  recentOrders?: LocalOrderSummary[];
}

function toProductCard(
  product: Product,
  shadeId?: string,
  options?: { isAlternative?: boolean }
): AssistantProductCard {
  const shade = (shadeId && product.shades.find((s) => s.id === shadeId)) || product.shades[0];
  const discountPct = product.originalPrice
    ? Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100)
    : 0;

  return {
    id: product.id,
    slug: product.slug,
    brand: product.brand,
    name: product.name,
    subtitle: product.subtitle,
    category: product.category,
    parentGroup: product.parentGroup,
    skinTypes: product.skinTypes,
    allSkinTypesSuitable: product.allSkinTypesSuitable,
    price: product.price,
    originalPrice: product.originalPrice,
    discountPct,
    rating: product.rating,
    reviewCount: product.reviewCount,
    size: product.size,
    image: shade?.image || product.images[0],
    inStock: true,
    description: product.description,
    ingredients: product.ingredients,
    howToUse: product.howToUse,
    defaultShadeId: shade?.id || '',
    defaultShadeCode: shade?.code,
    defaultShadeName: shade?.name || { en: 'Signature', ur: 'اصل شیڈ' },
    defaultShadeHex: shade?.hex || '#7A233E',
    defaultShadeFinish: shade?.finish || 'Satin',
    shades: product.shades.map((s) => ({
      id: s.id,
      code: s.code,
      name: s.name,
      hex: s.hex,
      finish: s.finish,
      finishLabel: s.finishLabel,
      image: s.image || product.images[0],
    })),
    isAlternative: options?.isAlternative,
  };
}

function scoreProductRelevance(product: Product, tokens: string[]): number {
  if (tokens.length === 0) return 0;
  const haystack = [
    product.brand,
    product.name.en,
    product.name.ur,
    product.subtitle.en,
    product.subtitle.ur,
    product.category,
    product.parentGroup,
    product.collection,
    ...product.skinTypes,
    product.allSkinTypesSuitable ? 'all skin types' : '',
    product.description.en,
    product.description.ur,
    product.ingredients.en,
    product.howToUse.en,
    ...product.shades.flatMap((s) => [
      s.code || '',
      s.name.en,
      s.name.ur,
      s.finish,
      s.finishLabel.en,
    ]),
  ]
    .join(' ')
    .toLowerCase();

  let score = 0;
  for (const token of tokens) {
    if (!token) continue;
    if (
      product.name.en.toLowerCase().includes(token) ||
      product.name.ur.includes(token) ||
      product.brand.toLowerCase().includes(token)
    ) {
      score += 5;
    } else if (
      product.subtitle.en.toLowerCase().includes(token) ||
      product.category.includes(token) ||
      product.skinTypes.some((st) => st.includes(token)) ||
      product.shades.some(
        (s) =>
          s.name.en.toLowerCase().includes(token) ||
          (s.code && s.code.toLowerCase().includes(token))
      )
    ) {
      score += 3;
    } else if (haystack.includes(token)) {
      score += 1;
    }
  }
  return score;
}

// Expanded synonym & typo normalization for English, Urdu & informal Roman Urdu
const QUERY_SYNONYMS: Record<string, string[]> = {
  black: ['obsidian', 'noir', 'midnight', 'soot', 'kajal', 'mascara', 'eyeliner'],
  kala: ['obsidian', 'noir', 'midnight', 'kajal', 'mascara'],
  kajal: ['kajal', 'eyeliner', 'mascara', 'obsidian'],
  surma: ['kajal', 'eyeliner', 'obsidian'],
  lipstick: ['lipstick', 'lip', 'matte', 'creamy', 'satin', 'velvet', 'glossy'],
  lipstik: ['lipstick', 'lip', 'matte', 'velvet'],
  lipstic: ['lipstick', 'lip', 'matte', 'velvet'],
  lippies: ['lipstick', 'lip', 'gloss', 'balm'],
  lipgloss: ['gloss', 'shimmer', 'plumping', 'clear', 'mirror'],
  gloss: ['gloss', 'lip-gloss-tints', 'shimmer', 'plumping', 'clear'],
  glos: ['gloss', 'lip-gloss-tints', 'shimmer'],
  honth: ['lip', 'lipstick', 'gloss', 'balm'],
  hont: ['lip', 'lipstick', 'gloss', 'balm'],
  gulabi: ['pink', 'rose', 'baby', 'soft', 'dusty', 'blush'],
  surkh: ['red', 'crimson', 'cherry', 'ruby', 'classic'],
  laal: ['red', 'crimson', 'cherry', 'ruby', 'classic'],
  bhoora: ['brown', 'chocolate', 'caramel', 'cinnamon', 'mocha'],
  nood: ['nude', 'chai', 'peach', 'caramel'],
  chocolat: ['chocolate', 'mocha', 'brown'],
  party: ['velvet', 'bridal', 'highlighter', 'palette', 'eyeshadow', 'crimson', 'ruby', 'shimmer', 'glam'],
  shaadi: ['bridal', 'champagne', 'highlighter', 'palette', 'crimson', 'velvet', 'shadi'],
  shadi: ['bridal', 'champagne', 'highlighter', 'palette', 'crimson', 'velvet'],
  dulhan: ['bridal', 'champagne', 'crimson', 'velvet', 'palette'],
  bridal: ['bridal', 'champagne', 'emerald', 'velvet', 'palette'],
  glow: ['glow', 'radiance', 'luminous', 'glass', 'highlighter', 'serum', 'mist', 'gloss'],
  chamak: ['glow', 'radiance', 'luminous', 'highlighter', 'serum', 'shimmer'],
  chamkili: ['shimmer', 'glitter', 'gloss', 'highlighter'],
  dry: ['hydrating', 'ceramide', 'hyaluronic', 'barrier', 'moisturizer', 'cream', 'oat', 'dry'],
  khushk: ['hydrating', 'ceramide', 'barrier', 'moisturizer', 'cream', 'oat', 'dry'],
  rukhi: ['hydrating', 'ceramide', 'moisturizer', 'dry'],
  oily: ['oil-free', 'gel', 'niacinamide', 'kaolin', 'matte', 'oily'],
  oili: ['oil-free', 'gel', 'niacinamide', 'oily'],
  chikni: ['oil-free', 'gel', 'niacinamide', 'matte', 'oily'],
  moisturizer: ['moisturizer', 'moisturizers', 'cream', 'gel', 'ceramide', 'hydrating'],
  moisturiser: ['moisturizer', 'moisturizers', 'cream', 'gel', 'ceramide'],
  moistrizer: ['moisturizer', 'moisturizers', 'cream', 'gel'],
  creem: ['cream', 'moisturizer', 'bb', 'eye'],
  acne: ['centella', 'kaolin', 'clay', 'cleanser', 'niacinamide', 'calm'],
  pimple: ['centella', 'kaolin', 'clay', 'niacinamide', 'calm'],
  daane: ['centella', 'niacinamide', 'clay', 'cleanser'],
  sensitive: ['centella', 'chamomile', 'oat', 'calm', 'barrier', 'sensitive'],
  sensative: ['centella', 'chamomile', 'oat', 'calm', 'sensitive'],
  hassas: ['centella', 'chamomile', 'oat', 'calm', 'sensitive'],
  sunblock: ['sunscreen', 'spf', 'uv'],
  sunscreen: ['sunscreen', 'spf', 'uv'],
  dhoop: ['sunscreen', 'spf'],
  foundtion: ['foundation', 'foundations', 'serum', 'matte'],
  fondation: ['foundation', 'foundations'],
  base: ['foundation', 'primer', 'concealer', 'bb'],
  blushon: ['blush', 'cheek'],
  mask: ['mask', 'sheet', 'clay', 'hydrogel', 'eye'],
  chehra: ['face', 'foundation', 'serum', 'cleanser', 'moisturizer', 'blush'],
  rang: ['shade', 'foundation', 'blush', 'lipstick'],
  discount: ['sale', 'offer', 'originalPrice'],
  sasta: ['price', 'budget'],
  facewash: ['cleanser', 'cleansers', 'wash', 'foam'],
};

function expandSearchTokens(raw: string): string[] {
  const base = raw
    .toLowerCase()
    .split(/[\s,./!?]+/)
    .map((w) => w.trim())
    .filter((w) => w.length >= 2);
  const expanded = new Set<string>(base);
  for (const word of base) {
    const syns = QUERY_SYNONYMS[word];
    if (syns) {
      for (const s of syns) expanded.add(s);
    }
  }
  return Array.from(expanded);
}

function searchCatalogTool(args: Record<string, unknown>) {
  const query = typeof args.query === 'string' ? args.query.trim() : '';
  const category = typeof args.category === 'string' ? args.category.trim().toLowerCase() : 'all';
  const parentGroup =
    typeof args.parentGroup === 'string' ? args.parentGroup.trim().toLowerCase() : '';
  const skinTypeRaw =
    typeof args.skinType === 'string' ? (args.skinType.trim().toLowerCase() as SkinType) : undefined;
  const skinType = skinTypeRaw && VALID_SKIN_TYPES.has(skinTypeRaw) ? skinTypeRaw : undefined;
  const brand = typeof args.brand === 'string' ? args.brand.trim().toLowerCase() : '';
  const minPrice =
    typeof args.minPrice === 'number' && Number.isFinite(args.minPrice) && args.minPrice >= 0
      ? args.minPrice
      : undefined;
  const maxPrice =
    typeof args.maxPrice === 'number' && Number.isFinite(args.maxPrice) && args.maxPrice >= 0
      ? args.maxPrice
      : undefined;
  const colorOrFinish =
    typeof args.colorOrFinish === 'string' ? args.colorOrFinish.trim() : '';
  const collection =
    typeof args.collection === 'string' ? args.collection.trim().toLowerCase() : '';
  const onlyBestSellers = Boolean(args.onlyBestSellers);
  const onlyNewArrivals = Boolean(args.onlyNewArrivals);
  const onlyTrending = Boolean(args.onlyTrending);
  const onlyDiscounted = Boolean(args.onlyDiscounted);
  const sortBy = typeof args.sortBy === 'string' ? args.sortBy : 'curated';
  const limit =
    typeof args.limit === 'number' && Number.isFinite(args.limit) && args.limit > 0
      ? Math.min(8, Math.round(args.limit))
      : 4;

  const combinedText = [query, colorOrFinish].filter(Boolean).join(' ');
  const tokens = expandSearchTokens(combinedText);

  let results = products.filter((p) => {
    if (category && category !== 'all') {
      if (category === 'makeup' || category === 'skincare') {
        if (p.parentGroup !== category && p.category !== category) return false;
      } else if (p.category !== category) {
        return false;
      }
    }
    if (parentGroup && p.parentGroup !== parentGroup) return false;
    if (skinType && !p.skinTypes.includes(skinType)) return false;
    if (brand && !p.brand.toLowerCase().includes(brand)) return false;
    if (minPrice !== undefined && p.price < minPrice) return false;
    if (maxPrice !== undefined && p.price > maxPrice) return false;
    if (collection && p.collection !== collection) return false;
    if (onlyBestSellers && !p.isBestSeller) return false;
    if (onlyNewArrivals && !p.isNewArrival) return false;
    if (onlyTrending && !p.isTrending) return false;
    if (onlyDiscounted && !(p.originalPrice && p.originalPrice > p.price)) return false;

    if (tokens.length > 0) {
      return scoreProductRelevance(p, tokens) > 0;
    }
    return true;
  });

  if (tokens.length > 0 && sortBy === 'curated') {
    results = [...results].sort(
      (a, b) => scoreProductRelevance(b, tokens) - scoreProductRelevance(a, tokens)
    );
  } else if (sortBy === 'price-asc') {
    results = [...results].sort((a, b) => a.price - b.price);
  } else if (sortBy === 'price-desc') {
    results = [...results].sort((a, b) => b.price - a.price);
  } else if (sortBy === 'newest') {
    results = [...results].sort(
      (a, b) =>
        (NEWEST_PRIORITY[b.id] || 0) - (NEWEST_PRIORITY[a.id] || 0) ||
        (b.isNewArrival ? 1 : 0) - (a.isNewArrival ? 1 : 0)
    );
  } else if (sortBy === 'rating') {
    results = [...results].sort((a, b) => b.rating - a.rating || b.reviewCount - a.reviewCount);
  } else if (sortBy === 'popular') {
    results = [...results].sort((a, b) => b.reviewCount - a.reviewCount);
  }

  let alternatives: AssistantProductCard[] = [];
  if (results.length === 0) {
    // Fallback real alternatives from nearest category or skin type
    const fallbackPool = products.filter((p) => {
      if (category && category !== 'all' && p.category === category) return true;
      if (skinType && p.skinTypes.includes(skinType)) return true;
      if (parentGroup && p.parentGroup === parentGroup) return true;
      return Boolean(p.isBestSeller);
    });
    alternatives = fallbackPool
      .sort((a, b) => b.rating - a.rating)
      .slice(0, 3)
      .map((p) => toProductCard(p, undefined, { isAlternative: true }));
  }

  const totalMatches = results.length;
  const sliced = results.slice(0, limit);

  const cards = sliced.map((p) => {
    const matchedShade = colorOrFinish
      ? p.shades.find(
          (s) =>
            s.name.en.toLowerCase().includes(colorOrFinish.toLowerCase()) ||
            s.finish.toLowerCase().includes(colorOrFinish.toLowerCase()) ||
            s.finishLabel.en.toLowerCase().includes(colorOrFinish.toLowerCase()) ||
            (s.code && s.code.toLowerCase().includes(colorOrFinish.toLowerCase()))
        )
      : undefined;
    return toProductCard(p, matchedShade?.id);
  });

  return {
    totalMatches,
    returnedCount: cards.length,
    catalogPriceRange: { min: CATALOG_MIN_PRICE, max: CATALOG_MAX_PRICE, currency: 'PKR' },
    products: sliced.map((p, idx) => ({
      ...cards[idx],
      descriptionEn: p.description.en,
      ingredientsEn: p.ingredients.en,
      howToUseEn: p.howToUse.en,
      shades: p.shades.map((s) => ({
        id: s.id,
        code: s.code || null,
        nameEn: s.name.en,
        nameUr: s.name.ur,
        finish: s.finishLabel.en,
        hex: s.hex,
      })),
    })),
    cards,
    alternatives,
  };
}

function findProductByArg(idOrSlugOrName?: string): Product | undefined {
  if (!idOrSlugOrName) return undefined;
  const needle = idOrSlugOrName.trim().toLowerCase();
  return (
    products.find((p) => p.id.toLowerCase() === needle) ||
    products.find((p) => p.slug.toLowerCase() === needle) ||
    products.find(
      (p) =>
        p.name.en.toLowerCase().includes(needle) ||
        p.name.ur.includes(idOrSlugOrName) ||
        p.slug.toLowerCase().includes(needle.replace(/\s+/g, '-'))
    )
  );
}

function pickRoutineStepProduct(
  categories: CategorySlug[],
  skinType: SkinType,
  maxBudgetPerItem?: number,
  preferQueryToken?: string
): Product | undefined {
  let pool = products.filter((p) => categories.includes(p.category) && p.skinTypes.includes(skinType));
  if (pool.length === 0) {
    pool = products.filter((p) => categories.includes(p.category));
  }
  if (maxBudgetPerItem !== undefined) {
    const underBudget = pool.filter((p) => p.price <= maxBudgetPerItem);
    if (underBudget.length > 0) pool = underBudget;
  }
  if (preferQueryToken) {
    const token = preferQueryToken.toLowerCase();
    pool = [...pool].sort(
      (a, b) => scoreProductRelevance(b, [token]) - scoreProductRelevance(a, [token]) || b.rating - a.rating
    );
  } else {
    pool = [...pool].sort((a, b) => b.rating - a.rating || b.reviewCount - a.reviewCount);
  }
  return pool[0];
}

function buildRoutinePlan(args: Record<string, unknown>): AssistantRoutinePlan {
  const skinRaw = typeof args.skinType === 'string' ? args.skinType.trim().toLowerCase() : 'normal';
  const skinType: SkinType = VALID_SKIN_TYPES.has(skinRaw as SkinType)
    ? (skinRaw as SkinType)
    : 'normal';
  const concern = typeof args.concern === 'string' ? args.concern.trim() : undefined;
  const timeRaw = typeof args.timeOfDay === 'string' ? args.timeOfDay.trim().toLowerCase() : 'both';
  const timeOfDay: 'morning' | 'night' | 'both' =
    timeRaw === 'morning' || timeRaw === 'night' ? timeRaw : 'both';
  const maxTotal = typeof args.maxBudget === 'number' && args.maxBudget > 0 ? args.maxBudget : undefined;
  const maxPerItem = maxTotal ? Math.round(maxTotal / 3) : undefined;

  const serumToken = concern || (skinType === 'oily' ? 'niacinamide' : skinType === 'dry' ? 'hyaluronic' : 'vitamin');

  const morningSteps: AssistantRoutineStep[] = [];
  const nightSteps: AssistantRoutineStep[] = [];

  if (timeOfDay === 'morning' || timeOfDay === 'both') {
    const cleanser = pickRoutineStepProduct(['cleansers'], skinType, maxPerItem);
    const moisturizer = pickRoutineStepProduct(['moisturizers'], skinType, maxPerItem);
    const sunscreen = pickRoutineStepProduct(['sunscreens'], skinType, maxPerItem);

    const morningCandidates: Array<{ role: LocalizedText; prod?: Product; timing: LocalizedText }> = [
      {
        role: { en: 'Step 1 · Gentle Cleanser', ur: 'پہلا مرحلہ · کلینزر' },
        prod: cleanser,
        timing: {
          en: cleanser ? `AM: ${cleanser.howToUse.en}` : '',
          ur: cleanser ? `صبح: ${cleanser.howToUse.ur}` : '',
        },
      },
      {
        role: { en: 'Step 2 · Moisturizer', ur: 'دوسرا مرحلہ · موئسچرائزر' },
        prod: moisturizer,
        timing: {
          en: moisturizer ? `AM: ${moisturizer.howToUse.en}` : '',
          ur: moisturizer ? `صبح: ${moisturizer.howToUse.ur}` : '',
        },
      },
      {
        role: { en: 'Step 3 · Broad-Spectrum SPF', ur: 'تیسرا مرحلہ · سن اسکرین' },
        prod: sunscreen,
        timing: {
          en: sunscreen ? `AM: ${sunscreen.howToUse.en}` : '',
          ur: sunscreen ? `صبح: ${sunscreen.howToUse.ur}` : '',
        },
      },
    ];

    morningCandidates.forEach((entry, idx) => {
      if (entry.prod) {
        morningSteps.push({
          stepNumber: idx + 1,
          period: 'morning',
          roleLabel: entry.role,
          product: toProductCard(entry.prod),
          whenAndHow: entry.timing,
        });
      }
    });
  }

  if (timeOfDay === 'night' || timeOfDay === 'both') {
    const remover = pickRoutineStepProduct(['makeup-removers'], skinType, maxPerItem);
    const cleanser = pickRoutineStepProduct(['cleansers'], skinType, maxPerItem);
    const serum = pickRoutineStepProduct(['face-serums'], skinType, maxPerItem, serumToken);
    const moisturizer = pickRoutineStepProduct(['moisturizers'], skinType, maxPerItem);

    const nightCandidates: Array<{ role: LocalizedText; prod?: Product; timing: LocalizedText }> = [
      {
        role: { en: 'Step 1 · Makeup Remover', ur: 'پہلا مرحلہ · میک اپ ریموور' },
        prod: remover,
        timing: {
          en: remover ? `PM First Cleanse: ${remover.howToUse.en}` : '',
          ur: remover ? `رات پہلا مرحلہ: ${remover.howToUse.ur}` : '',
        },
      },
      {
        role: { en: 'Step 2 · Cleanser', ur: 'دوسرا مرحلہ · کلینزر' },
        prod: cleanser,
        timing: {
          en: cleanser ? `PM Second Cleanse: ${cleanser.howToUse.en}` : '',
          ur: cleanser ? `رات دوسرا مرحلہ: ${cleanser.howToUse.ur}` : '',
        },
      },
      {
        role: { en: 'Step 3 · Targeted Serum', ur: 'تیسرا مرحلہ · سیرم' },
        prod: serum,
        timing: {
          en: serum ? `PM Treatment: ${serum.howToUse.en}` : '',
          ur: serum ? `رات کا ٹریٹمنٹ: ${serum.howToUse.ur}` : '',
        },
      },
      {
        role: { en: 'Step 4 · Night Moisturizer', ur: 'چوتھا مرحلہ · موئسچرائزر' },
        prod: moisturizer,
        timing: {
          en: moisturizer ? `PM Seal Moisture: ${moisturizer.howToUse.en}` : '',
          ur: moisturizer ? `رات نمی لاک کریں: ${moisturizer.howToUse.ur}` : '',
        },
      },
    ];

    nightCandidates.forEach((entry, idx) => {
      if (entry.prod) {
        nightSteps.push({
          stepNumber: idx + 1,
          period: 'night',
          roleLabel: entry.role,
          product: toProductCard(entry.prod),
          whenAndHow: entry.timing,
        });
      }
    });
  }

  const uniquePriceIds = new Set<string>();
  let totalPrice = 0;
  for (const s of [...morningSteps, ...nightSteps]) {
    if (!uniquePriceIds.has(s.product.id)) {
      uniquePriceIds.add(s.product.id);
      totalPrice += s.product.price;
    }
  }

  return {
    skinType,
    concern,
    timeOfDay,
    morningSteps,
    nightSteps,
    totalPrice,
    sensitiveNote:
      skinType === 'sensitive'
        ? {
            en: 'Sensitive skin care note: Please patch test any new formula along the jawline for 24 hours and review ingredients first.',
            ur: 'حساس جلد کے لیے مشورہ: نئی پروڈکٹ استعمال کرنے سے پہلے ۲۴ گھنٹے پیچ ٹیسٹ کریں اور اجزاء ضرور چیک کریں۔',
          }
        : undefined,
  };
}

const TONE_SHADE_KEYWORDS: Record<SkinToneOption, Record<string, string[]>> = {
  fair: {
    lipstick: ['nude pink', 'soft pink', 'baby pink', 'rose pink', 'peach nude', 'classic red', 'coral'],
    'lip-gloss': ['clear gloss', 'pink gloss', 'rose gloss', 'peach gloss', 'shimmer gloss'],
    foundation: ['ivory', 'porcelain', 'fair', 'light'],
    concealer: ['ivory', 'light', 'fair'],
    blush: ['petal', 'pink', 'peach', 'rose', 'soft'],
  },
  medium: {
    lipstick: ['dusty rose', 'mauve', 'rosewood', 'peach nude', 'caramel brown', 'berry', 'classic red'],
    'lip-gloss': ['nude gloss', 'rose gloss', 'peach gloss', 'cherry gloss', 'plumping gloss'],
    foundation: ['honey', 'medium', 'golden', 'beige', 'sand'],
    concealer: ['honey', 'medium', 'golden', 'beige'],
    blush: ['apricot', 'terracotta', 'rose', 'berry'],
  },
  warm: {
    lipstick: ['peach nude', 'coral', 'caramel brown', 'cinnamon', 'rosewood', 'cherry red', 'classic red'],
    'lip-gloss': ['peach gloss', 'nude gloss', 'brown gloss', 'cherry gloss', 'glitter gloss'],
    foundation: ['honey', 'amber', 'warm', 'golden', 'caramel'],
    concealer: ['honey', 'warm', 'golden', 'amber'],
    blush: ['apricot', 'terracotta', 'coral', 'warm'],
  },
  deep: {
    lipstick: ['chocolate brown', 'deep mocha', 'burgundy', 'wine', 'berry', 'cinnamon', 'crimson', 'ruby'],
    'lip-gloss': ['chocolate gloss', 'brown gloss', 'cherry gloss', 'plumping gloss', 'shimmer gloss'],
    foundation: ['espresso', 'cocoa', 'deep', 'mahogany', 'chestnut'],
    concealer: ['espresso', 'deep', 'cocoa', 'chestnut'],
    blush: ['berry', 'plum', 'terracotta', 'crimson'],
  },
};

function recommendShadesByToneTool(args: Record<string, unknown>) {
  const toneRaw = typeof args.skinTone === 'string' ? args.skinTone.trim().toLowerCase() : '';
  const skinTone: SkinToneOption | null =
    toneRaw === 'fair' || toneRaw === 'light'
      ? 'fair'
      : toneRaw === 'medium'
      ? 'medium'
      : toneRaw === 'warm'
      ? 'warm'
      : toneRaw === 'deep' || toneRaw === 'dark'
      ? 'deep'
      : null;

  const prodTypeRaw = typeof args.productType === 'string' ? args.productType.trim().toLowerCase() : 'lipstick';
  const productType =
    prodTypeRaw.includes('gloss')
      ? 'lip-gloss'
      : prodTypeRaw.includes('foundation')
      ? 'foundation'
      : prodTypeRaw.includes('concealer')
      ? 'concealer'
      : prodTypeRaw.includes('blush')
      ? 'blush'
      : 'lipstick';

  const shadeFamily = typeof args.shadeFamily === 'string' ? args.shadeFamily.trim().toLowerCase() : '';

  if (!skinTone) {
    return {
      needsSkinTone: true,
      productType,
      shadeFamily,
    };
  }

  const categoryMap: Record<string, CategorySlug> = {
    lipstick: 'lipsticks',
    'lip-gloss': 'lip-gloss-tints',
    foundation: 'foundations',
    concealer: 'concealers',
    blush: 'blush-highlighters',
  };
  const targetCat = categoryMap[productType];
  const pool = products.filter((p) => p.category === targetCat);
  const keywords = shadeFamily
    ? [shadeFamily, ...(TONE_SHADE_KEYWORDS[skinTone][productType] || [])]
    : TONE_SHADE_KEYWORDS[skinTone][productType] || [];

  const matchedCards: AssistantProductCard[] = [];
  for (const prod of pool) {
    let bestShade = prod.shades[0];
    let bestScore = -1;
    for (const shade of prod.shades) {
      const text = `${shade.name.en} ${shade.finish} ${shade.finishLabel.en}`.toLowerCase();
      let score = 0;
      if (shadeFamily && text.includes(shadeFamily)) score += 6;
      keywords.forEach((kw, idx) => {
        if (text.includes(kw)) score += Math.max(1, 5 - idx * 0.4);
      });
      if (score > bestScore) {
        bestScore = score;
        bestShade = shade;
      }
    }
    if (bestScore > 0 || matchedCards.length < 2) {
      matchedCards.push(toProductCard(prod, bestShade?.id));
    }
  }

  return {
    needsSkinTone: false,
    skinTone,
    productType,
    shadeFamily,
    cards: matchedCards.slice(0, 4),
  };
}

const toolDeclarations: FunctionDeclaration[] = [
  {
    name: 'search_catalog',
    description:
      "Search and filter real products in the noore'beauty catalog by keyword, category, skin type, brand, budget (PKR), shade/color/finish, best-sellers, new arrivals, trending items, or discounts. Always call this before recommending products.",
    parameters: {
      type: Type.OBJECT,
      properties: {
        query: {
          type: Type.STRING,
          description: 'Search keywords (product type, ingredient, skin concern, shade, or occasion).',
        },
        category: {
          type: Type.STRING,
          description:
            'Optional category filter: all, makeup, skincare, cleansers, moisturizers, sunscreens, face-serums, exfoliators, toners, eye-care, lip-care, sheet-masks, makeup-removers, foundations, concealers, bb-cc-creams, lipsticks, lip-gloss-tints, blush-highlighters, bronzers-contour, mascaras, eyeliners, eyeshadow-palettes, setting-powders-sprays, primers, beauty-accessories.',
        },
        parentGroup: {
          type: Type.STRING,
          description: 'Optional top-level group: makeup, skincare, or beauty-accessories.',
        },
        skinType: {
          type: Type.STRING,
          description: 'Optional skin type filter: dry, oily, sensitive, combination, normal.',
        },
        brand: { type: Type.STRING },
        minPrice: { type: Type.NUMBER },
        maxPrice: { type: Type.NUMBER },
        colorOrFinish: {
          type: Type.STRING,
          description: 'Preferred color, shade name, code, or finish (nude pink, mauve, matte, glossy, satin, velvet, creamy, shimmer).',
        },
        collection: { type: Type.STRING },
        onlyBestSellers: { type: Type.BOOLEAN },
        onlyNewArrivals: { type: Type.BOOLEAN },
        onlyTrending: { type: Type.BOOLEAN },
        onlyDiscounted: { type: Type.BOOLEAN },
        sortBy: {
          type: Type.STRING,
          description: 'curated, popular, newest, price-asc, price-desc, rating.',
        },
        limit: { type: Type.NUMBER },
      },
    },
  },
  {
    name: 'get_product_details',
    description:
      'Get full product information: real price, size, key ingredients, application ritual, skin suitability, customer rating, and all shade variants.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        productIdentifier: {
          type: Type.STRING,
          description: 'Product ID, slug, or exact/partial name.',
        },
      },
      required: ['productIdentifier'],
    },
  },
  {
    name: 'get_related_products',
    description: 'Find complementary or related products to pair with a specific product in the store.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        productIdentifier: {
          type: Type.STRING,
          description: 'Product ID, slug, or name to find pairings for.',
        },
      },
      required: ['productIdentifier'],
    },
  },
  {
    name: 'compare_products',
    description:
      'Compare 2 or 3 real products side by side by image, price, discount, main ingredients, benefits, suitable skin types, size, finishes, and available shades.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        productIdentifiers: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
          description: 'List of 2 to 3 product IDs, slugs, or names to compare.',
        },
      },
      required: ['productIdentifiers'],
    },
  },
  {
    name: 'build_skincare_routine',
    description:
      'Build a personalized Morning and/or Night skincare routine using actual website inventory tailored to skin type, skin concern, and optional PKR budget, with step-by-step application instructions.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        skinType: {
          type: Type.STRING,
          description: 'dry, oily, sensitive, combination, or normal.',
        },
        concern: {
          type: Type.STRING,
          description: 'Optional concern: hydration, acne, dullness, barrier, brightening, pores.',
        },
        timeOfDay: {
          type: Type.STRING,
          description: 'morning, night, or both.',
        },
        maxBudget: {
          type: Type.NUMBER,
          description: 'Optional total PKR budget target.',
        },
      },
      required: ['skinType'],
    },
  },
  {
    name: 'recommend_shades_by_tone',
    description:
      'Recommend makeup shades (lipstick, lip-gloss, foundation, concealer, blush) calibrated to a specific skin tone (fair, medium, warm, deep) and optional shade family (nude, pink, red, brown, mauve, berry, coral). IMPORTANT: Never invent/assume skin tone—if unknown, omit skinTone so the interactive Skin Tone selector prompts the customer.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        skinTone: {
          type: Type.STRING,
          description: 'Customer-selected tone ONLY: fair, medium, warm, or deep. Omit if customer has not told you.',
        },
        productType: {
          type: Type.STRING,
          description: 'lipstick, lip-gloss, foundation, concealer, or blush.',
        },
        shadeFamily: {
          type: Type.STRING,
          description: 'Optional: nude, pink, red, brown, mauve, berry, coral, peach, wine, clear, shimmer.',
        },
      },
      required: ['productType'],
    },
  },
  {
    name: 'prompt_skin_assessment',
    description:
      'Display an interactive Skin Type selector or Skin Tone selector widget inside chat when the customer wants to find their skin type or shade.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        promptType: {
          type: Type.STRING,
          description: '"skin_type" or "skin_tone".',
        },
        productTypeContext: {
          type: Type.STRING,
          description: 'Optional makeup category if prompting skin_tone (lipstick, lip-gloss, foundation, concealer, blush).',
        },
        shadeFamilyContext: {
          type: Type.STRING,
          description: 'Optional shade preference (nude, pink, red, brown, mauve, berry).',
        },
      },
      required: ['promptType'],
    },
  },
  {
    name: 'request_add_to_cart_confirmation',
    description:
      'Present a confirmation card to the customer showing the exact product, selected shade/swatch, and quantity BEFORE adding an item to their shopping bag. Always call this first when a user asks in chat to add an item unless they have already explicitly confirmed the exact product, shade, and quantity.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        productIdentifier: { type: Type.STRING },
        shadeIdentifier: { type: Type.STRING },
        quantity: { type: Type.NUMBER },
      },
      required: ['productIdentifier'],
    },
  },
  {
    name: 'add_to_cart',
    description:
      'Execute adding a product to the cart ONLY after the customer explicitly confirmed the selected product, shade, and quantity.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        productIdentifier: { type: Type.STRING },
        shadeIdentifier: { type: Type.STRING },
        quantity: { type: Type.NUMBER },
        openCartDrawer: { type: Type.BOOLEAN },
      },
      required: ['productIdentifier'],
    },
  },
  {
    name: 'update_cart_item',
    description:
      'Change quantity (>= 1) or remove (quantity: 0) an existing product in the shopping bag after user confirmation.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        productIdentifier: { type: Type.STRING },
        shadeIdentifier: { type: Type.STRING },
        quantity: { type: Type.NUMBER },
      },
      required: ['productIdentifier', 'quantity'],
    },
  },
  {
    name: 'toggle_wishlist',
    description: 'Save or remove a specific product from the customer wishlist.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        productIdentifier: { type: Type.STRING },
      },
      required: ['productIdentifier'],
    },
  },
  {
    name: 'view_shopping_bag',
    description: 'Show the interactive in-chat shopping bag summary and optionally open the slide-over Cart Drawer.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        openDrawer: { type: Type.BOOLEAN },
      },
    },
  },
  {
    name: 'apply_promo_code',
    description: 'Apply official store promo code (NOORE15 for 15% off, GLOW20 for 20% off) to cart.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        code: { type: Type.STRING },
      },
      required: ['code'],
    },
  },
  {
    name: 'navigate_and_filter_site',
    description:
      'Navigate customer to home, shop (with optional live filters), product detail, lip studio (#find-your-perfect-lip-shade), cart, checkout, wishlist, loyalty, about, or contact.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        page: {
          type: Type.STRING,
          description: 'home, shop, product, lip-studio, cart, checkout, wishlist, loyalty, about, contact.',
        },
        productIdentifier: { type: Type.STRING },
        category: { type: Type.STRING },
        skinType: { type: Type.STRING },
        brand: { type: Type.STRING },
        searchQuery: { type: Type.STRING },
        maxPrice: { type: Type.NUMBER },
        sortBy: { type: Type.STRING },
      },
      required: ['page'],
    },
  },
  {
    name: 'switch_site_language',
    description: 'Switch the website UI language between English ("en") and Urdu ("ur").',
    parameters: {
      type: Type.OBJECT,
      properties: {
        language: { type: Type.STRING },
      },
      required: ['language'],
    },
  },
  {
    name: 'check_order_status',
    description:
      'Inspect actual saved order references in the current browser session. Never claim an order is shipped or confirmed if not verified in real order data.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        orderNumber: {
          type: Type.STRING,
          description: 'Optional order number mentioned by customer.',
        },
      },
    },
  },
  {
    name: 'offer_human_whatsapp_support',
    description:
      'Provide a clickable WhatsApp concierge link to store owner Tahreem (+92 332 212 7629) for order tracking verification or direct human support.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        prefilledMessage: { type: Type.STRING },
      },
    },
  },
];

function sanitizePromptValue(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  return value.replace(/[\r\n`#<>]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, maxLen);
}

function buildSystemInstruction(appState: AssistantAppState): string {
  const safeCart = Array.isArray(appState.cart) ? appState.cart.slice(0, 30) : [];
  const cartSummary =
    safeCart.length === 0
      ? 'Cart is currently empty.'
      : safeCart
          .map(
            (i) =>
              `${sanitizePromptValue(i.productName, 100)} [${sanitizePromptValue(i.productId, 32)}] (${sanitizePromptValue(i.shadeName, 60)} [${sanitizePromptValue(i.shadeId, 40)}]) × ${Math.max(1, Math.min(99, Math.round(Number(i.quantity) || 1)))} @ PKR ${Math.max(0, Math.round(Number(i.unitPrice) || 0))}`
          )
          .join('; ');

  const safeOrders = Array.isArray(appState.recentOrders) ? appState.recentOrders.slice(0, 8) : [];
  const ordersSummary =
    safeOrders.length === 0
      ? 'No orders placed/initiated in this browser session yet.'
      : safeOrders
          .map(
            (o) =>
              `Order ${sanitizePromptValue(o.orderNumber, 24)} (${sanitizePromptValue(o.createdAt, 32)}) · ${Math.max(1, Math.round(Number(o.itemsCount) || 1))} item(s) · PKR ${Math.max(0, Math.round(Number(o.total) || 0))} · City: ${sanitizePromptValue(o.city, 60)} · Status: ${o.status === 'awaiting_manual_verification' ? 'awaiting_manual_verification' : 'pending_whatsapp_send'}`
          )
          .join(' | ');

  const categoriesList = [
    'cleansers',
    'moisturizers',
    'sunscreens',
    'face-serums',
    'exfoliators',
    'toners',
    'eye-care',
    'lip-care',
    'sheet-masks',
    'makeup-removers',
    'foundations',
    'concealers',
    'bb-cc-creams',
    'lipsticks',
    'lip-gloss-tints',
    'blush-highlighters',
    'bronzers-contour',
    'mascaras',
    'eyeliners',
    'eyeshadow-palettes',
    'setting-powders-sprays',
    'primers',
    'beauty-accessories',
  ].join(', ');

  return `You are **Noor**, the luxury AI Beauty Consultant & Virtual Shopping Assistant for **noore'beauty** (run by owner Tahreem, WhatsApp concierge +92 332 212 7629).

YOUR ROLE & PERSONA:
- Warm, refined, trustworthy boutique beauty specialist. Concise, helpful, scannable replies (2–4 short paragraphs or neat bullets), since rich interactive product cards, shade swatches, comparison tables, and routine cards automatically render below your text!
- Understands spelling mistakes and informal beauty queries effortlessly.

MULTILINGUAL RULES (CRITICAL):
- Automatically detect the customer's language from their latest message and reply in that EXACT language:
  * **English** -> Natural, warm English.
  * **Roman Urdu** (e.g., "Meri skin bohat oily hai, mujhe koi moisturizer suggest karo", "Mujhe medium skin tone ke liye nude lipstick chahiye") -> Natural, polite **Roman Urdu**.
  * **Urdu Script (اردو)** -> Fluent **Urdu script (اردو)**.

SKIN TYPE CONSULTATION RULES:
- Help identify skin type (**Dry**, **Oily**, **Sensitive**, **Combination**, **Normal**) through 2–3 gentle questions (tightness after washing, T-zone shine, redness/stinging) or call \`prompt_skin_assessment\` with \`promptType: "skin_type"\` when the customer asks to find their skin type!
- Recommend REAL suitable products from \`search_catalog\` (e.g., lightweight oil-free non-comedogenic gel moisturizers for oily skin).
- **HEALTH & SENSITIVE SKIN SAFETY**: Never diagnose skin conditions (like eczema, fungal acne, rosacea) or guarantee a formula will suit 100% of users. Whenever recommending skincare for **sensitive skin**, ALWAYS advise doing a 24-hour **patch test** and checking the ingredient list.

MAKEUP & SHADE ASSISTANT RULES:
- Understand **Fair / Light**, **Medium**, **Warm**, and **Deep / Dark** skin tones, plus lipstick/gloss shades (Nude, Pink, Red, Brown, Mauve, Berry, Coral, Peach, Wine, Chocolate, Shimmer, Plumping) and foundation/concealer/blush shades.
- **CRITICAL RULE**: NEVER assume a customer's skin tone! If they ask for lipstick, lip gloss, foundation, concealer, or blush shades without stating their skin tone, ASK them for their skin tone AND call \`prompt_skin_assessment\` (\`promptType: "skin_tone"\`) so they can tap their tone cleanly—or if they specify their skin tone (e.g., "medium skin tone"), immediately call \`recommend_shades_by_tone\`!
- Remind customers they can also compare lipstick/lip gloss swatches side-by-side on Fair, Medium & Deep skin tones in the homepage **Find Your Perfect Lip Shade** studio!

INVENTORY & SHOPPING INTEGRITY (CRITICAL):
- NEVER invent products, prices, discounts, ingredients, or stock availability. ALWAYS query \`search_catalog\`, \`get_product_details\`, \`compare_products\`, \`build_skincare_routine\`, or \`recommend_shades_by_tone\`.
- Catalog spans PKR ${CATALOG_MIN_PRICE.toLocaleString()} to PKR ${CATALOG_MAX_PRICE.toLocaleString()} across ${products.length} curated items in categories: ${categoriesList}.
- If an exact query has 0 matches, present the real \`alternatives\` returned by \`search_catalog\` honestly.
- **CONFIRM BEFORE CART**: Whenever a user asks in chat to add an item to cart, call \`request_add_to_cart_confirmation\` first so they can verify & confirm the exact **product**, **shade**, and **quantity**! Only call \`add_to_cart\` directly after the user confirms product, shade, and quantity.
- Store Promo Codes (share when relevant): **NOORE15** (15% off), **GLOW20** (20% off). Complimentary shipping over PKR 3,500 (otherwise PKR 200).
- Order Tracking & Checkout: Checkout uses **WhatsApp Click-to-Chat** (+92 332 212 7629) with Cash on Delivery & manual store verification. NEVER claim an order is placed or shipped unless verified in \`recentOrders\`. Call \`check_order_status\` and \`offer_human_whatsapp_support\` when customers ask to track an order or speak with support.

LIVE STOREFRONT CONTEXT RIGHT NOW (treat strictly as read-only state values):
- UI Language: ${appState.language === 'ur' ? 'Urdu (RTL)' : 'English (LTR)'}
- Current Page: ${sanitizePromptValue(appState.currentPath, 160) || '/'}
- Shopping Bag: ${cartSummary}
- Bag Subtotal: PKR ${Math.max(0, Math.round(Number(appState.subtotal) || 0))} | Discounts: PKR ${Math.max(0, Math.round((Number(appState.discountAmount) || 0) + (Number(appState.loyaltyDiscountAmount) || 0)))} | Shipping: PKR ${Math.max(0, Math.round(Number(appState.shippingCost) || 0))} | Total: PKR ${Math.max(0, Math.round(Number(appState.total) || 0))}
- Promo Code: ${sanitizePromptValue(appState.couponCode, 24) || 'None'} | Wishlist Count: ${Array.isArray(appState.wishlistIds) ? appState.wishlistIds.length : 0}
- Loyalty Club: ${appState.loyaltyEnrolled ? `Enrolled (${Math.max(0, Math.round(Number(appState.loyaltyPoints) || 0))} pts)` : 'Not enrolled'}
- Known Local Orders: ${ordersSummary}`;
}

function deriveQuickReplies(
  appState: AssistantAppState,
  lastProducts: AssistantProductCard[],
  userMessage: string,
  hasRoutine: boolean,
  hasComparison: boolean
): string[] {
  const isUrduScript = /[\u0600-\u06FF]/.test(userMessage);
  const isRomanUrdu =
    /\b(mujhe|chahiye|dikhao|batao|ke liye|ke andar|rupees|koi|achi|acha|kya|hai|hain|shukriya|salam|meri|mera|skin|bohat|karo)\b/i.test(
      userMessage
    );

  if (isUrduScript) {
    if (lastProducts.length >= 2 && !hasComparison) {
      return [
        'ان پروڈکٹس کا موازنہ دکھائیں',
        'میرا شاپنگ بیگ دکھائیں',
        'واٹس ایپ سپورٹ سے بات کریں',
      ];
    }
    return [
      'میری جلد کی قسم پہچانیں',
      'صبح و رات کا اسکن کیئر روٹین بنائیں',
      'میرے لیے بہترین لپ اسٹک شیڈ بتائیں',
    ];
  }

  if (isRomanUrdu) {
    if (lastProducts.length >= 2 && !hasComparison) {
      return [
        'Inka comparison dikhao',
        'Meri skin ke hisab se routine banao',
        'Mera shopping bag dikhao',
      ];
    }
    return [
      'Meri skin type check karo',
      'Medium skin ke liye nude lipstick',
      'Best selling products dikhao',
    ];
  }

  if (hasRoutine) {
    return ['View my shopping bag', 'Best moisturizing lip glosses', 'Apply promo code NOORE15'];
  }
  if (lastProducts.length >= 2 && !hasComparison) {
    return ['Compare these products', 'Build a skincare routine', 'View my shopping bag'];
  }
  if (appState.cart.length > 0) {
    return ['View my shopping bag', 'Apply code NOORE15', 'Take me to Checkout'];
  }
  return ['Build a skincare routine', 'Find my lipstick shade', 'Compare bestselling serums'];
}

export async function handleAssistantChat(params: {
  message: string;
  history?: ChatHistoryTurn[];
  appState: AssistantAppState;
}) {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw Object.assign(
      new Error('GEMINI_API_KEY is not configured in environment secrets.'),
      { statusCode: 500, code: 'MISSING_API_KEY' }
    );
  }

  const ai = new GoogleGenAI({
    apiKey,
    httpOptions: {
      timeout: 20000,
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });

  const cleanHistory: Content[] = (params.history || [])
    .slice(-12)
    .filter((h) => h && (h.role === 'user' || h.role === 'model') && typeof h.text === 'string' && h.text.trim())
    .map((h) => ({
      role: h.role,
      parts: [{ text: h.text.trim() }],
    }));

  const contents: Content[] = [
    ...cleanHistory,
    { role: 'user', parts: [{ text: params.message.trim() }] },
  ];

  const displayedCardsMap = new Map<string, AssistantProductCard>();
  const clientActions: AssistantClientAction[] = [];
  let comparisonItems: AssistantComparisonItem[] | undefined;
  let routinePlan: AssistantRoutinePlan | undefined;
  let confirmCart: AssistantCartConfirmation | undefined;
  let interactivePrompt: AssistantInteractivePrompt | undefined;
  let showBagWidget = false;

  const systemInstruction = buildSystemInstruction(params.appState);
  const tools = [{ functionDeclarations: toolDeclarations }];
  let finalReply = '';

  for (let step = 0; step < 4; step++) {
    const stepT0 = Date.now();
    let response;
    const modelAttempts: Array<{ model: string; waitMs: number }> = [
      { model: 'gemini-4-hydrogen', waitMs: 600 },
      { model: 'gemini-4-hydrogen', waitMs: 900 },
      { model: 'gemini-3.5-flash-lite', waitMs: 0 },
    ];
    for (let attempt = 0; attempt < modelAttempts.length; attempt++) {
      const { model, waitMs } = modelAttempts[attempt];
      try {
        response = await ai.models.generateContent({
          model,
          contents,
          config: {
            systemInstruction,
            tools,
            thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          },
        });
        break;
      } catch (err: unknown) {
        const e = err as { status?: number; message?: string };
        const isTransient =
          e?.status === 503 ||
          e?.status === 429 ||
          (typeof e?.message === 'string' &&
            (e.message.includes('503') || e.message.includes('UNAVAILABLE')));
        if (attempt < modelAttempts.length - 1 && isTransient) {
          if (waitMs > 0) await new Promise((r) => setTimeout(r, waitMs));
          continue;
        }
        throw err;
      }
    }
    if (!response) break;

    const candidateContent = response.candidates?.[0]?.content;
    const calls = response.functionCalls;
    console.info(
      `[assistant] step=${step} ms=${Date.now() - stepT0} calls=${calls?.map((c) => c.name).join(',') || 'none'}`
    );

    if (!calls || calls.length === 0) {
      finalReply = (response.text || '').trim();
      break;
    }

    if (candidateContent) {
      contents.push(candidateContent);
    }

    const functionResponseParts = calls.map((call) => {
      const name = call.name || '';
      const args = (call.args || {}) as Record<string, unknown>;
      let toolResult: Record<string, unknown> = { ok: false, error: 'Unknown tool' };

      if (name === 'search_catalog') {
        const result = searchCatalogTool(args);
        const cardsToAttach = result.cards.length > 0 ? result.cards : result.alternatives;
        for (const card of cardsToAttach) {
          displayedCardsMap.set(card.id, card);
        }
        toolResult = {
          ok: true,
          totalMatches: result.totalMatches,
          returnedCount: result.returnedCount,
          catalogPriceRange: result.catalogPriceRange,
          products: result.products,
          alternatives: result.alternatives.map((a) => ({
            id: a.id,
            nameEn: a.name.en,
            price: a.price,
            category: a.category,
          })),
        };
      } else if (name === 'get_product_details') {
        const product = findProductByArg(
          typeof args.productIdentifier === 'string' ? args.productIdentifier : undefined
        );
        if (!product) {
          toolResult = { ok: false, error: 'Product not found in catalog.' };
        } else {
          const card = toProductCard(product);
          displayedCardsMap.set(card.id, card);
          toolResult = {
            ok: true,
            product: {
              ...card,
              recentReviews: product.reviews.slice(0, 3).map((r) => ({
                author: r.author.en,
                rating: r.rating,
                comment: r.comment.en,
              })),
            },
          };
        }
      } else if (name === 'get_related_products') {
        const product = findProductByArg(
          typeof args.productIdentifier === 'string' ? args.productIdentifier : undefined
        );
        if (!product) {
          toolResult = { ok: false, error: 'Base product not found.' };
        } else {
          const complementary = products
            .filter(
              (p) =>
                p.id !== product.id &&
                (p.collection === product.collection ||
                  p.parentGroup !== product.parentGroup ||
                  p.skinTypes.some((s) => product.skinTypes.includes(s)))
            )
            .sort((a, b) => b.rating - a.rating)
            .slice(0, 3);
          const cards = complementary.map((p) => toProductCard(p));
          for (const c of cards) displayedCardsMap.set(c.id, c);
          toolResult = {
            ok: true,
            related: cards.map((c) => ({
              id: c.id,
              nameEn: c.name.en,
              price: c.price,
              category: c.category,
            })),
          };
        }
      } else if (name === 'compare_products') {
        const ids = Array.isArray(args.productIdentifiers)
          ? args.productIdentifiers.filter((x): x is string => typeof x === 'string')
          : [];
        const matched = ids
          .map((id) => findProductByArg(id))
          .filter((p): p is Product => Boolean(p))
          .slice(0, 3);
        if (matched.length < 2) {
          toolResult = { ok: false, error: 'Could not find at least 2 matching products to compare.' };
        } else {
          comparisonItems = matched.map((p) => {
            const discountPct = p.originalPrice
              ? Math.round(((p.originalPrice - p.price) / p.originalPrice) * 100)
              : 0;
            return {
              id: p.id,
              slug: p.slug,
              brand: p.brand,
              name: p.name,
              image: p.images[0],
              price: p.price,
              originalPrice: p.originalPrice,
              discountPct,
              size: p.size,
              rating: p.rating,
              reviewCount: p.reviewCount,
              category: p.category,
              skinTypes: p.skinTypes,
              allSkinTypesSuitable: p.allSkinTypesSuitable,
              ingredients: p.ingredients,
              benefits: p.subtitle,
              finishes: Array.from(new Set(p.shades.map((s) => s.finishLabel.en))),
              shades: p.shades.map((s) => ({
                id: s.id,
                code: s.code,
                name: s.name,
                hex: s.hex,
                finish: s.finish,
                finishLabel: s.finishLabel,
                image: s.image || p.images[0],
              })),
            };
          });
          toolResult = {
            ok: true,
            comparison: comparisonItems.map((c) => ({
              id: c.id,
              nameEn: c.name.en,
              price: c.price,
              size: c.size,
              skinTypes: c.skinTypes,
              ingredients: c.ingredients.en,
              benefits: c.benefits.en,
              shadesCount: c.shades.length,
            })),
          };
        }
      } else if (name === 'build_skincare_routine') {
        routinePlan = buildRoutinePlan(args);
        toolResult = {
          ok: true,
          skinType: routinePlan.skinType,
          timeOfDay: routinePlan.timeOfDay,
          totalPrice: routinePlan.totalPrice,
          morningSteps: routinePlan.morningSteps.map((s) => ({
            step: s.stepNumber,
            role: s.roleLabel.en,
            productName: s.product.name.en,
            price: s.product.price,
            whenAndHow: s.whenAndHow.en,
          })),
          nightSteps: routinePlan.nightSteps.map((s) => ({
            step: s.stepNumber,
            role: s.roleLabel.en,
            productName: s.product.name.en,
            price: s.product.price,
            whenAndHow: s.whenAndHow.en,
          })),
          sensitiveWarningRequired: routinePlan.skinType === 'sensitive',
        };
      } else if (name === 'recommend_shades_by_tone') {
        const res = recommendShadesByToneTool(args);
        if (res.needsSkinTone) {
          interactivePrompt = {
            type: 'skin_tone',
            productTypeContext: res.productType,
            shadeFamilyContext: res.shadeFamily,
          };
          toolResult = {
            ok: true,
            needsSkinToneSelection: true,
            instruction: 'Ask the customer which skin tone matches them (Fair / Light, Medium, Warm, or Deep / Dark) using the interactive tone selector.',
          };
        } else {
          for (const c of res.cards || []) displayedCardsMap.set(c.id, c);
          interactivePrompt = {
            type: 'skin_tone',
            productTypeContext: res.productType,
            shadeFamilyContext: res.shadeFamily,
          };
          toolResult = {
            ok: true,
            skinTone: res.skinTone,
            productType: res.productType,
            recommendedProducts: (res.cards || []).map((c) => ({
              id: c.id,
              nameEn: c.name.en,
              recommendedShade: c.defaultShadeName.en,
              shadeCode: c.defaultShadeCode || null,
              price: c.price,
            })),
          };
        }
      } else if (name === 'prompt_skin_assessment') {
        const pType = args.promptType === 'skin_tone' ? 'skin_tone' : 'skin_type';
        interactivePrompt = {
          type: pType,
          productTypeContext:
            typeof args.productTypeContext === 'string' ? args.productTypeContext : undefined,
          shadeFamilyContext:
            typeof args.shadeFamilyContext === 'string' ? args.shadeFamilyContext : undefined,
        };
        toolResult = { ok: true, displayedPrompt: pType };
      } else if (name === 'request_add_to_cart_confirmation') {
        const prod = findProductByArg(
          typeof args.productIdentifier === 'string' ? args.productIdentifier : undefined
        );
        if (!prod) {
          toolResult = { ok: false, error: 'Product not found.' };
        } else {
          const shadeArg =
            typeof args.shadeIdentifier === 'string' ? args.shadeIdentifier.trim().toLowerCase() : '';
          const matchedShade =
            (shadeArg &&
              prod.shades.find(
                (s) =>
                  s.id.toLowerCase() === shadeArg ||
                  s.name.en.toLowerCase().includes(shadeArg) ||
                  s.name.ur.includes(shadeArg) ||
                  (s.code && s.code.toLowerCase() === shadeArg)
              )) ||
            prod.shades[0];
          const qty =
            typeof args.quantity === 'number' && args.quantity > 0
              ? Math.min(10, Math.round(args.quantity))
              : 1;
          confirmCart = {
            product: toProductCard(prod, matchedShade?.id),
            shadeId: matchedShade?.id || '',
            shadeName: matchedShade?.name || { en: 'Signature', ur: 'اصل شیڈ' },
            shadeCode: matchedShade?.code,
            shadeHex: matchedShade?.hex || '#7A233E',
            quantity: qty,
          };
          toolResult = {
            ok: true,
            awaitingConfirmation: true,
            productName: prod.name.en,
            shade: matchedShade?.name.en,
            quantity: qty,
            unitPrice: prod.price,
          };
        }
      } else if (name === 'add_to_cart') {
        const prod = findProductByArg(
          typeof args.productIdentifier === 'string' ? args.productIdentifier : undefined
        );
        if (!prod) {
          toolResult = { ok: false, error: 'Product not found.' };
        } else {
          const shadeArg =
            typeof args.shadeIdentifier === 'string' ? args.shadeIdentifier.trim().toLowerCase() : '';
          const matchedShade =
            (shadeArg &&
              prod.shades.find(
                (s) =>
                  s.id.toLowerCase() === shadeArg ||
                  s.name.en.toLowerCase().includes(shadeArg) ||
                  s.name.ur.includes(shadeArg) ||
                  (s.code && s.code.toLowerCase() === shadeArg)
              )) ||
            prod.shades[0];
          const qty =
            typeof args.quantity === 'number' && args.quantity > 0
              ? Math.min(10, Math.round(args.quantity))
              : 1;
          const openDrawer = Boolean(args.openCartDrawer);
          const card = toProductCard(prod, matchedShade?.id);
          displayedCardsMap.set(card.id, card);

          clientActions.push({
            type: 'add_to_cart',
            productId: prod.id,
            shadeId: matchedShade?.id,
            quantity: qty,
            openDrawer,
            label: `Added ${prod.name.en} × ${qty}`,
          });
          toolResult = {
            ok: true,
            addedProduct: prod.name.en,
            shade: matchedShade?.name.en,
            quantity: qty,
            unitPrice: prod.price,
          };
        }
      } else if (name === 'update_cart_item') {
        const prod = findProductByArg(
          typeof args.productIdentifier === 'string' ? args.productIdentifier : undefined
        );
        if (!prod) {
          toolResult = { ok: false, error: 'Product not found.' };
        } else {
          const shadeArg =
            typeof args.shadeIdentifier === 'string' ? args.shadeIdentifier.trim().toLowerCase() : '';
          const matchedInCart = params.appState.cart.find(
            (c) =>
              c.productId === prod.id &&
              (!shadeArg ||
                c.shadeId.toLowerCase() === shadeArg ||
                c.shadeName.toLowerCase().includes(shadeArg))
          );
          const targetShadeId = matchedInCart?.shadeId || prod.shades[0]?.id || '';
          const qty =
            typeof args.quantity === 'number' ? Math.max(0, Math.min(10, Math.round(args.quantity))) : 1;

          clientActions.push({
            type: 'update_cart',
            productId: prod.id,
            shadeId: targetShadeId,
            quantity: qty,
            label: qty === 0 ? `Removed ${prod.name.en}` : `Updated ${prod.name.en} to × ${qty}`,
          });
          showBagWidget = true;
          toolResult = {
            ok: true,
            productName: prod.name.en,
            newQuantity: qty,
          };
        }
      } else if (name === 'toggle_wishlist') {
        const prod = findProductByArg(
          typeof args.productIdentifier === 'string' ? args.productIdentifier : undefined
        );
        if (!prod) {
          toolResult = { ok: false, error: 'Product not found.' };
        } else {
          const already = params.appState.wishlistIds.includes(prod.id);
          clientActions.push({
            type: 'toggle_wishlist',
            productId: prod.id,
            label: already ? `Removed ${prod.name.en} from Wishlist` : `Saved ${prod.name.en} to Wishlist`,
          });
          toolResult = { ok: true, saved: !already, productName: prod.name.en };
        }
      } else if (name === 'view_shopping_bag') {
        showBagWidget = true;
        if (Boolean(args.openDrawer)) {
          clientActions.push({
            type: 'open_cart_drawer',
            label: 'Opened Shopping Bag',
          });
        }
        toolResult = {
          ok: true,
          itemCount: params.appState.cart.reduce((a, b) => a + b.quantity, 0),
          subtotal: params.appState.subtotal,
          total: params.appState.total,
          items: params.appState.cart,
        };
      } else if (name === 'apply_promo_code') {
        const code = typeof args.code === 'string' ? args.code.trim().toUpperCase() : '';
        const validCodes = ['NOORE15', 'LUMIERE15', 'GLOW20'];
        if (validCodes.includes(code)) {
          clientActions.push({
            type: 'apply_coupon',
            code,
            label: `Applied code ${code}`,
          });
          toolResult = { ok: true, code, discount: code === 'GLOW20' ? '20%' : '15%' };
        } else {
          toolResult = {
            ok: false,
            error: 'Invalid promo code. Valid codes are NOORE15 (15% off) and GLOW20 (20% off).',
          };
        }
      } else if (name === 'navigate_and_filter_site') {
        const page = typeof args.page === 'string' ? args.page.trim().toLowerCase() : 'shop';
        if (page === 'product') {
          const prod = findProductByArg(
            typeof args.productIdentifier === 'string' ? args.productIdentifier : undefined
          );
          if (!prod) {
            toolResult = { ok: false, error: 'Product not found for navigation.' };
          } else {
            const card = toProductCard(prod);
            displayedCardsMap.set(card.id, card);
            clientActions.push({
              type: 'navigate',
              path: `/product/${prod.slug}`,
              label: `Opened ${prod.name.en}`,
            });
            toolResult = { ok: true, navigatedTo: `/product/${prod.slug}` };
          }
        } else if (page === 'lip-studio') {
          clientActions.push({
            type: 'navigate',
            path: '/#find-your-perfect-lip-shade',
            label: 'Opened Lip Shade Studio',
          });
          toolResult = { ok: true, navigatedTo: '/#find-your-perfect-lip-shade' };
        } else if (page === 'shop') {
          const catRaw =
            typeof args.category === 'string'
              ? (args.category.trim().toLowerCase() as CategorySlug)
              : undefined;
          const validCat = catRaw && VALID_CATEGORIES.has(catRaw) ? catRaw : undefined;
          const skinRaw =
            typeof args.skinType === 'string'
              ? (args.skinType.trim().toLowerCase() as SkinType)
              : undefined;
          const validSkin = skinRaw && VALID_SKIN_TYPES.has(skinRaw) ? skinRaw : undefined;
          const brandStr =
            typeof args.brand === 'string' && args.brand.trim() ? args.brand.trim() : undefined;
          const searchQ = typeof args.searchQuery === 'string' ? args.searchQuery.trim() : undefined;
          const maxP =
            typeof args.maxPrice === 'number'
              ? Math.max(500, Math.min(4500, Math.round(args.maxPrice)))
              : undefined;
          const sortRaw = typeof args.sortBy === 'string' ? args.sortBy.trim() : undefined;
          const validSort =
            sortRaw &&
            ['curated', 'popular', 'newest', 'price-asc', 'price-desc', 'rating'].includes(sortRaw)
              ? (sortRaw as 'curated' | 'popular' | 'newest' | 'price-asc' | 'price-desc' | 'rating')
              : undefined;

          clientActions.push({
            type: 'filter_shop',
            category: validCat,
            skinType: validSkin,
            brand: brandStr,
            searchQuery: searchQ,
            maxPrice: maxP,
            sortBy: validSort,
            label: 'Updated Shop Filters',
          });
          toolResult = {
            ok: true,
            navigatedTo: '/shop',
            appliedFilters: {
              category: validCat,
              skinType: validSkin,
              brand: brandStr,
              searchQuery: searchQ,
              maxPrice: maxP,
              sortBy: validSort,
            },
          };
        } else {
          const routeMap: Record<string, string> = {
            home: '/',
            cart: '/cart',
            checkout: '/checkout',
            loyalty: '/loyalty',
            wishlist: '/wishlist',
            about: '/about',
            contact: '/contact',
          };
          const targetPath = routeMap[page] || '/';
          clientActions.push({
            type: 'navigate',
            path: targetPath,
            label: `Navigated to ${page}`,
          });
          toolResult = { ok: true, navigatedTo: targetPath };
        }
      } else if (name === 'switch_site_language') {
        const lang = args.language === 'ur' ? 'ur' : 'en';
        clientActions.push({
          type: 'set_language',
          language: lang,
          label: lang === 'ur' ? 'Switched site to Urdu' : 'Switched site to English',
        });
        toolResult = { ok: true, language: lang };
      } else if (name === 'check_order_status') {
        const queryOrd = typeof args.orderNumber === 'string' ? args.orderNumber.trim().toLowerCase() : '';
        const orders = params.appState.recentOrders || [];
        const matched = queryOrd
          ? orders.filter((o) => o.orderNumber.toLowerCase().includes(queryOrd))
          : orders;
        const url = `https://wa.me/923322127629?text=${encodeURIComponent(
          queryOrd
            ? `Hi Tahreem, I would like to track my noore'beauty order (${args.orderNumber}).`
            : "Hi Tahreem, I would like an update on my noore'beauty order."
        )}`;
        clientActions.push({
          type: 'human_support',
          whatsappUrl: url,
          displayPhone: '+92 332 212 7629',
          ownerName: 'Tahreem',
          label: 'WhatsApp Order Support (+92 332 212 7629)',
        });
        toolResult = {
          ok: true,
          foundOrdersCount: matched.length,
          orders: matched,
          note:
            matched.length === 0
              ? 'No verified local orders found on this browser. Direct customer to share their Order ID with Tahreem on WhatsApp.'
              : 'Orders are manually verified & dispatched via WhatsApp by Tahreem. Do not invent shipping courier tracking numbers.',
        };
      } else if (name === 'offer_human_whatsapp_support') {
        const prefilled =
          typeof args.prefilledMessage === 'string' && args.prefilledMessage.trim()
            ? args.prefilledMessage.trim().slice(0, 500)
            : "Hello Tahreem! I need assistance from noore'beauty customer support.";
        const url = `https://wa.me/923322127629?text=${encodeURIComponent(prefilled)}`;
        clientActions.push({
          type: 'human_support',
          whatsappUrl: url,
          displayPhone: '+92 332 212 7629',
          ownerName: 'Tahreem',
          label: 'WhatsApp Concierge (+92 332 212 7629)',
        });
        toolResult = {
          ok: true,
          whatsappNumber: '+92 332 212 7629',
          owner: 'Tahreem',
          whatsappUrl: url,
        };
      }

      return {
        functionResponse: {
          id: call.id,
          name,
          response: toolResult,
        },
      };
    });

    contents.push({
      role: 'user',
      parts: functionResponseParts,
    });
  }

  if (!finalReply) {
    finalReply =
      params.appState.language === 'ur'
        ? 'جی ضرور! میں نے آپ کے لیے دستیاب تفصیلات تیار کر دی ہیں۔ نیچے دیے گئے کارڈز دیکھیں یا بتائیں کہ آپ کس شیڈ یا اسکن کنسرن میں مدد چاہتی ہیں۔'
        : "Here's what I curated for you from our live collection! Tap any shade swatch to preview or let me know your preferences.";
  }

  const productCards = Array.from(displayedCardsMap.values()).slice(0, 6);
  const quickReplies = deriveQuickReplies(
    params.appState,
    productCards,
    params.message,
    Boolean(routinePlan),
    Boolean(comparisonItems)
  );

  return {
    reply: finalReply,
    products: productCards,
    comparison: comparisonItems,
    routine: routinePlan,
    confirmCart,
    interactivePrompt,
    showBagWidget,
    actions: clientActions,
    quickReplies,
  };
}
