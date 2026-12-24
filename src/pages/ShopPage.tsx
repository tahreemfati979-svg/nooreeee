import React, { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search, SlidersHorizontal, Sparkles, Tag, X } from 'lucide-react';
import { useCatalog } from '../context/CatalogContext';
import { useLanguage } from '../context/LanguageContext';
import { useStore } from '../context/StoreContext';
import { LayeredProductGrid } from '../components/LayeredProductGrid';
import { ProductCard } from '../components/ProductCard';
import { ScrollWaveDivider } from '../components/ShapeOverlaysWave';
import { CategorySlug, Product, SkinTypeFilter } from '../types';

type SortMode = 'curated' | 'popular' | 'newest' | 'price-asc' | 'price-desc' | 'rating';
type ShadeFamilyFilter =
  | 'all'
  | 'rose-nude'
  | 'berry-crimson'
  | 'complexion'
  | 'gold-champagne'
  | 'matte'
  | 'dewy-luminous'
  | 'satin-shimmer';

const VALID_SORTS: SortMode[] = ['curated', 'popular', 'newest', 'price-asc', 'price-desc', 'rating'];
const VALID_SKIN_TYPES: SkinTypeFilter[] = ['all', 'dry', 'oily', 'sensitive', 'combination', 'normal'];
const VALID_SHADE_FAMILIES: ShadeFamilyFilter[] = [
  'all',
  'rose-nude',
  'berry-crimson',
  'complexion',
  'gold-champagne',
  'matte',
  'dewy-luminous',
  'satin-shimmer',
];

function parseMaxPriceParam(raw: string | null): number {
  if (!raw) return 4500;
  const parsed = Number(raw);
  if (!Number.isFinite(parsed)) return 4500;
  return Math.max(500, Math.min(4500, Math.round(parsed)));
}

function parseSortParam(raw: string | null): SortMode {
  return raw && (VALID_SORTS as string[]).includes(raw) ? (raw as SortMode) : 'curated';
}

function parseSkinTypeParam(raw: string | null): SkinTypeFilter {
  return raw && (VALID_SKIN_TYPES as string[]).includes(raw) ? (raw as SkinTypeFilter) : 'all';
}

function parseMinRatingParam(raw: string | null): number {
  if (!raw) return 0;
  const parsed = Number(raw);
  return parsed === 4.8 || parsed === 4.9 ? parsed : 0;
}

function parseShadeFamilyParam(raw: string | null): ShadeFamilyFilter {
  return raw && (VALID_SHADE_FAMILIES as string[]).includes(raw)
    ? (raw as ShadeFamilyFilter)
    : 'all';
}

const categoryGroups: Array<{
  id: 'all' | 'makeup' | 'skincare' | 'tools';
  title: { en: string; ur: string } | null;
  items: CategorySlug[];
}> = [
  { id: 'all', title: null, items: ['all'] },
  {
    id: 'makeup',
    title: { en: 'Makeup', ur: 'میک اپ' },
    items: [
      'makeup',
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
    ],
  },
  {
    id: 'skincare',
    title: { en: 'Skincare', ur: 'اسکن کیئر' },
    items: [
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
    ],
  },
  {
    id: 'tools',
    title: { en: 'Tools', ur: 'ٹولز' },
    items: ['beauty-accessories'],
  },
];

const allCategories: CategorySlug[] = categoryGroups.flatMap((g) => g.items);

function matchesShadeFamily(product: Product, family: ShadeFamilyFilter): boolean {
  if (family === 'all') return true;
  if (family === 'matte')
    return product.shades.some((s) => s.finish === 'Matte' || s.finish === 'Velvet');
  if (family === 'dewy-luminous')
    return product.shades.some(
      (s) => s.finish === 'Dewy' || s.finish === 'Luminous' || s.finish === 'Glossy'
    );
  if (family === 'satin-shimmer')
    return product.shades.some(
      (s) => s.finish === 'Satin' || s.finish === 'Shimmer' || s.finish === 'Creamy'
    );
  if (family === 'rose-nude') {
    return product.shades.some((s) =>
      /(rose|pink|petal|chai|nude|mauve|peony|apricot|blush|coral|peach|rosewood|dusty)/i.test(
        s.name.en
      )
    );
  }
  if (family === 'berry-crimson') {
    return product.shades.some((s) =>
      /(berry|plum|crimson|ruby|cherry|mulberry|fig|terracotta|wine|burgundy|classic red)/i.test(
        s.name.en
      )
    );
  }
  if (family === 'complexion') {
    return (
      ['foundations', 'concealers', 'bb-cc-creams', 'bronzers-contour', 'setting-powders-sprays'].includes(
        product.category
      ) ||
      product.shades.some((s) =>
        /(ivory|porcelain|beige|sand|honey|espresso|olive|caramel|mocha|amber|taupe|cocoa|brown|chocolate|cinnamon)/i.test(
          s.name.en
        )
      )
    );
  }
  if (family === 'gold-champagne') {
    return product.shades.some((s) =>
      /(champagne|gold|24k|emerald|sunlit|shimmer|glitter|clear)/i.test(s.name.en)
    );
  }
  return true;
}

export const ShopPage: React.FC = () => {
  const { products } = useCatalog();
  const { language, t, formatPrice } = useLanguage();
  const { recentlyViewed } = useStore();
  const [searchParams, setSearchParams] = useSearchParams();

  const BRANDS = useMemo(() => Array.from(new Set(products.map((p) => p.brand))).sort(), [products]);
  const PRODUCTS_BY_ID = useMemo(() => new Map(products.map((p) => [p.id, p])), [products]);

  const initialCategory = (searchParams.get('category') as CategorySlug) || 'all';
  const initialCollection = searchParams.get('collection') || '';
  const initialSkinType = parseSkinTypeParam(searchParams.get('skinType'));
  const initialBrand = searchParams.get('brand') || 'all';
  const initialRating = parseMinRatingParam(searchParams.get('rating'));
  const initialShadeFamily = parseShadeFamilyParam(searchParams.get('shadeFamily'));
  const initialQuery = searchParams.get('q') || '';
  const initialMaxPrice = parseMaxPriceParam(searchParams.get('maxPrice'));
  const initialSort = parseSortParam(searchParams.get('sort'));
  const initialBest = searchParams.get('bestSeller') === '1';
  const initialNew = searchParams.get('newArrival') === '1';
  const initialOffer = searchParams.get('offer') === '1';

  const [selectedCategory, setSelectedCategory] = useState<CategorySlug>(
    allCategories.includes(initialCategory) ? initialCategory : 'all'
  );
  const [selectedCollection, setSelectedCollection] = useState<string>(initialCollection);
  const [selectedSkinType, setSelectedSkinType] = useState<SkinTypeFilter>(initialSkinType);
  const [selectedBrand, setSelectedBrand] = useState<string>(
    BRANDS.includes(initialBrand) ? initialBrand : 'all'
  );
  const [minRating, setMinRating] = useState<number>(initialRating);
  const [shadeFamily, setShadeFamily] = useState<ShadeFamilyFilter>(initialShadeFamily);
  const [onlyBestSellers, setOnlyBestSellers] = useState<boolean>(initialBest);
  const [onlyNewArrivals, setOnlyNewArrivals] = useState<boolean>(initialNew);
  const [onlySpecialOffers, setOnlySpecialOffers] = useState<boolean>(initialOffer);
  const [searchQuery, setSearchQuery] = useState(initialQuery);
  const [maxPrice, setMaxPrice] = useState<number>(initialMaxPrice);
  const [sortBy, setSortBy] = useState<SortMode>(initialSort);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  useEffect(() => {
    const cat = (searchParams.get('category') as CategorySlug) || 'all';
    const col = searchParams.get('collection') || '';
    const st = parseSkinTypeParam(searchParams.get('skinType'));
    const br = searchParams.get('brand') || 'all';
    const rating = parseMinRatingParam(searchParams.get('rating'));
    const shade = parseShadeFamilyParam(searchParams.get('shadeFamily'));
    const q = searchParams.get('q') || '';
    const maxP = parseMaxPriceParam(searchParams.get('maxPrice'));
    const nextSort = parseSortParam(searchParams.get('sort'));
    const best = searchParams.get('bestSeller') === '1';
    const nw = searchParams.get('newArrival') === '1';
    const off = searchParams.get('offer') === '1';

    setSelectedCategory(allCategories.includes(cat) ? cat : 'all');
    setSelectedCollection(col);
    setSelectedSkinType(st);
    setSelectedBrand(BRANDS.includes(br) ? br : 'all');
    setMinRating(rating);
    setShadeFamily(shade);
    setSearchQuery(q);
    setMaxPrice(maxP);
    setSortBy(nextSort);
    setOnlyBestSellers(best);
    setOnlyNewArrivals(nw);
    setOnlySpecialOffers(off);
  }, [BRANDS, searchParams]);

  const updateFilterParams = (mutator: (next: URLSearchParams) => void) => {
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        mutator(next);
        return next;
      },
      { replace: true }
    );
  };

  const handleSelectCategory = (cat: CategorySlug) => {
    setSelectedCategory(cat);
    setSelectedCollection('');
    updateFilterParams((next) => {
      if (cat === 'all') {
        next.delete('category');
      } else {
        next.set('category', cat);
      }
      next.delete('collection');
    });
  };

  const handleSelectSkinType = (st: SkinTypeFilter) => {
    setSelectedSkinType(st);
    updateFilterParams((next) => {
      if (st === 'all') {
        next.delete('skinType');
      } else {
        next.set('skinType', st);
      }
    });
  };

  const handleSelectBrand = (brand: string) => {
    setSelectedBrand(brand);
    updateFilterParams((next) => {
      if (brand === 'all') {
        next.delete('brand');
      } else {
        next.set('brand', brand);
      }
    });
  };

  const handleSelectShadeFamily = (family: ShadeFamilyFilter) => {
    setShadeFamily(family);
    updateFilterParams((next) => {
      if (family === 'all') {
        next.delete('shadeFamily');
      } else {
        next.set('shadeFamily', family);
      }
    });
  };

  const handleSelectMinRating = (rating: number) => {
    setMinRating(rating);
    updateFilterParams((next) => {
      if (rating <= 0) {
        next.delete('rating');
      } else {
        next.set('rating', String(rating));
      }
    });
  };

  const handleSearchChange = (value: string) => {
    setSearchQuery(value);
    updateFilterParams((next) => {
      if (!value.trim()) {
        next.delete('q');
      } else {
        next.set('q', value);
      }
    });
  };

  const handleMaxPriceChange = (value: number) => {
    setMaxPrice(value);
    updateFilterParams((next) => {
      if (value >= 4500) {
        next.delete('maxPrice');
      } else {
        next.set('maxPrice', String(value));
      }
    });
  };

  const handleSortChange = (mode: SortMode) => {
    setSortBy(mode);
    updateFilterParams((next) => {
      if (mode === 'curated') {
        next.delete('sort');
      } else {
        next.set('sort', mode);
      }
    });
  };

  const handleToggleBestSellers = () => {
    const nextVal = !onlyBestSellers;
    setOnlyBestSellers(nextVal);
    updateFilterParams((next) => {
      if (nextVal) next.set('bestSeller', '1');
      else next.delete('bestSeller');
    });
  };

  const handleToggleNewArrivals = () => {
    const nextVal = !onlyNewArrivals;
    setOnlyNewArrivals(nextVal);
    updateFilterParams((next) => {
      if (nextVal) next.set('newArrival', '1');
      else next.delete('newArrival');
    });
  };

  const handleToggleSpecialOffers = () => {
    const nextVal = !onlySpecialOffers;
    setOnlySpecialOffers(nextVal);
    updateFilterParams((next) => {
      if (nextVal) next.set('offer', '1');
      else next.delete('offer');
    });
  };

  const resetAll = () => {
    setSelectedCategory('all');
    setSelectedCollection('');
    setSelectedSkinType('all');
    setSelectedBrand('all');
    setMinRating(0);
    setShadeFamily('all');
    setOnlyBestSellers(false);
    setOnlyNewArrivals(false);
    setOnlySpecialOffers(false);
    setSearchQuery('');
    setMaxPrice(4500);
    setSortBy('curated');
    setSearchParams({}, { replace: true });
  };

  const hasActiveFilters =
    selectedCategory !== 'all' ||
    Boolean(selectedCollection) ||
    selectedSkinType !== 'all' ||
    selectedBrand !== 'all' ||
    minRating > 0 ||
    shadeFamily !== 'all' ||
    onlyBestSellers ||
    onlyNewArrivals ||
    onlySpecialOffers ||
    Boolean(searchQuery) ||
    maxPrice < 4500;

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    const matched = products.filter((p) => {
      const matchesCat =
        selectedCategory === 'all' ||
        p.category === selectedCategory ||
        (selectedCategory === 'makeup' && p.parentGroup === 'makeup') ||
        (selectedCategory === 'skincare' && p.parentGroup === 'skincare');

      const matchesCol = !selectedCollection || p.collection === selectedCollection;
      const matchesSkin =
        selectedSkinType === 'all' ||
        p.allSkinTypesSuitable === true ||
        p.skinTypes.includes(selectedSkinType);
      const matchesBrand = selectedBrand === 'all' || p.brand === selectedBrand;
      const matchesRating = minRating === 0 || p.rating >= minRating;
      const matchesShade = matchesShadeFamily(p, shadeFamily);
      const matchesBest = !onlyBestSellers || Boolean(p.isBestSeller);
      const matchesNew = !onlyNewArrivals || Boolean(p.isNewArrival);
      const matchesOffer =
        !onlySpecialOffers || Boolean(p.isSpecialOffer || (p.originalPrice && p.originalPrice > p.price));
      const matchesPrice = maxPrice >= 4500 || p.price <= maxPrice;

      const matchesQuery =
        !q ||
        p.name.en.toLowerCase().includes(q) ||
        p.name.ur.includes(q) ||
        p.brand.toLowerCase().includes(q) ||
        p.subtitle.en.toLowerCase().includes(q) ||
        p.subtitle.ur.includes(q) ||
        p.description.en.toLowerCase().includes(q) ||
        p.ingredients.en.toLowerCase().includes(q) ||
        (t.categories[p.category] || p.category).toLowerCase().includes(q) ||
        p.skinTypes.some(
          (st) => st.includes(q) || t.skinTypes[st].toLowerCase().includes(q)
        ) ||
        (p.allSkinTypesSuitable && t.skinTypes.allSkinTypesBadge.toLowerCase().includes(q)) ||
        p.shades.some(
          (s) =>
            (s.code && s.code.toLowerCase().includes(q)) ||
            s.name.en.toLowerCase().includes(q) ||
            s.name.ur.includes(q) ||
            s.finish.toLowerCase().includes(q) ||
            s.finishLabel.en.toLowerCase().includes(q)
        );

      return (
        matchesCat &&
        matchesCol &&
        matchesSkin &&
        matchesBrand &&
        matchesRating &&
        matchesShade &&
        matchesBest &&
        matchesNew &&
        matchesOffer &&
        matchesPrice &&
        matchesQuery
      );
    });

    if (sortBy === 'curated') return matched;

    return [...matched].sort((a, b) => {
      if (sortBy === 'price-asc') return a.price - b.price;
      if (sortBy === 'price-desc') return b.price - a.price;
      if (sortBy === 'rating') return b.rating - a.rating || b.reviewCount - a.reviewCount;
      if (sortBy === 'newest') {
        return (b.isNewArrival ? 1 : 0) - (a.isNewArrival ? 1 : 0) || b.reviewCount - a.reviewCount;
      }
      return b.reviewCount - a.reviewCount;
    });
  }, [
    maxPrice,
    minRating,
    onlyBestSellers,
    onlyNewArrivals,
    onlySpecialOffers,
    products,
    searchQuery,
    selectedBrand,
    selectedCategory,
    selectedCollection,
    selectedSkinType,
    shadeFamily,
    sortBy,
    t.categories,
    t.skinTypes,
  ]);

  const recentProducts = useMemo(
    () =>
      recentlyViewed
        .map((id) => PRODUCTS_BY_ID.get(id))
        .filter((p): p is Product => Boolean(p))
        .slice(0, 4),
    [PRODUCTS_BY_ID, recentlyViewed]
  );

  const renderFilterPanel = (idPrefix: 'mobile' | 'desktop') => (
    <div className="space-y-4">
      {/* Row 1: Search + Price Slider + Reset */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-3 sm:gap-4 items-center">
        <div className="md:col-span-5 relative">
          <Search className="w-4 h-4 text-[#524B4E] absolute top-1/2 -translate-y-1/2 start-3.5 pointer-events-none" />
          <input
            type="text"
            aria-label={t.shop.searchLabel}
            value={searchQuery}
            onChange={(e) => handleSearchChange(e.target.value)}
            placeholder={t.shop.searchPlaceholder}
            className="w-full rounded-full border border-[#C7C0B6] bg-[#FAF7F2] ps-10 pe-9 py-2.5 text-base sm:text-xs text-[#161214] placeholder:text-[#524B4E] focus:outline-none focus:border-[#7A233E]"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => handleSearchChange('')}
              aria-label="Clear search"
              className="absolute top-1/2 -translate-y-1/2 end-2.5 p-1 text-[#524B4E] hover:text-[#161214] cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <div className="md:col-span-5 flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3">
          <div className="flex items-center justify-between sm:justify-start gap-2 text-xs whitespace-nowrap shrink-0">
            <span className="font-bold text-[#161214]">{t.shop.priceLabel}:</span>
            <span className="text-[#7A233E] font-bold tabular-nums">
              {t.shop.priceUpTo} {formatPrice(maxPrice)}
            </span>
          </div>
          <input
            type="range"
            aria-label={t.shop.priceLabel}
            min={500}
            max={4500}
            step={50}
            value={maxPrice}
            onChange={(e) => handleMaxPriceChange(Number(e.target.value))}
            className="w-full accent-[#7A233E] cursor-pointer"
          />
        </div>

        <div className="md:col-span-2 flex md:justify-end">
          <button
            type="button"
            onClick={resetAll}
            className="w-full md:w-auto rounded-full border border-[#161214] px-4 py-2 text-xs font-semibold text-[#161214] hover:bg-[#F6ECF0] transition-colors cursor-pointer whitespace-nowrap"
          >
            {t.shop.resetFilters}
          </button>
        </div>
      </div>

      {/* Row 2: Smart Attribute Controls (Skin Type, Brand, Rating, Shade Family, Highlights) */}
      <div className="pt-3 border-t border-[#E0DCD3] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3">
        <div>
          <label
            htmlFor={`${idPrefix}-filter-skin-type`}
            className="block text-[11px] font-bold text-[#7A233E] mb-1"
          >
            {t.shop.skinTypeLabel}
          </label>
          <select
            id={`${idPrefix}-filter-skin-type`}
            value={selectedSkinType}
            onChange={(e) => handleSelectSkinType(e.target.value as SkinTypeFilter)}
            className="w-full rounded-xl border border-[#C7C0B6] bg-[#FAF7F2] px-3 py-2 text-base sm:text-xs font-semibold text-[#161214] focus:outline-none focus:border-[#7A233E] cursor-pointer"
          >
            <option value="all">{t.skinTypes.all}</option>
            <option value="dry">{t.skinTypes.dry}</option>
            <option value="oily">{t.skinTypes.oily}</option>
            <option value="sensitive">{t.skinTypes.sensitive}</option>
            <option value="combination">{t.skinTypes.combination}</option>
            <option value="normal">{t.skinTypes.normal}</option>
          </select>
        </div>

        <div>
          <label
            htmlFor={`${idPrefix}-filter-brand`}
            className="block text-[11px] font-bold text-[#7A233E] mb-1"
          >
            {t.shop.brandLabel}
          </label>
          <select
            id={`${idPrefix}-filter-brand`}
            value={selectedBrand}
            onChange={(e) => handleSelectBrand(e.target.value)}
            className="w-full rounded-xl border border-[#C7C0B6] bg-[#FAF7F2] px-3 py-2 text-base sm:text-xs font-semibold text-[#161214] focus:outline-none focus:border-[#7A233E] cursor-pointer"
          >
            <option value="all">{t.shop.allBrands}</option>
            {BRANDS.map((brand) => (
              <option key={brand} value={brand}>
                {brand}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor={`${idPrefix}-filter-shade`}
            className="block text-[11px] font-bold text-[#7A233E] mb-1"
          >
            {t.shop.shadeFamilyLabel}
          </label>
          <select
            id={`${idPrefix}-filter-shade`}
            value={shadeFamily}
            onChange={(e) => handleSelectShadeFamily(e.target.value as ShadeFamilyFilter)}
            className="w-full rounded-xl border border-[#C7C0B6] bg-[#FAF7F2] px-3 py-2 text-base sm:text-xs font-semibold text-[#161214] focus:outline-none focus:border-[#7A233E] cursor-pointer"
          >
            <option value="all">{t.shop.allShades}</option>
            <option value="rose-nude">{language === 'ur' ? 'روز، نیوڈ اور پیچ' : 'Rose, Nude & Peach'}</option>
            <option value="berry-crimson">{language === 'ur' ? 'بیری، پلم اور روبی' : 'Berry, Plum & Crimson'}</option>
            <option value="complexion">{language === 'ur' ? 'کمپلیکشن شیڈز (آئیوری تا موکا)' : 'Complexion (Ivory to Espresso)'}</option>
            <option value="gold-champagne">{language === 'ur' ? 'شیمپین اور ۲۴ کے گولڈ' : 'Champagne & 24K Gold'}</option>
            <option value="matte">{language === 'ur' ? 'میٹ فنش' : 'Matte Finish'}</option>
            <option value="dewy-luminous">{language === 'ur' ? 'ڈیوئی اور گلو فنش' : 'Dewy & Luminous Glow'}</option>
            <option value="satin-shimmer">{language === 'ur' ? 'ساٹن اور شمر' : 'Satin & Shimmer'}</option>
          </select>
        </div>

        <div>
          <label
            htmlFor={`${idPrefix}-filter-rating`}
            className="block text-[11px] font-bold text-[#7A233E] mb-1"
          >
            {t.shop.ratingLabel}
          </label>
          <select
            id={`${idPrefix}-filter-rating`}
            value={String(minRating)}
            onChange={(e) => handleSelectMinRating(Number(e.target.value))}
            className="w-full rounded-xl border border-[#C7C0B6] bg-[#FAF7F2] px-3 py-2 text-base sm:text-xs font-semibold text-[#161214] focus:outline-none focus:border-[#7A233E] cursor-pointer"
          >
            <option value="0">{t.shop.allRatings}</option>
            <option value="4.9">4.9+ ★</option>
            <option value="4.8">4.8+ ★</option>
          </select>
        </div>
      </div>

      {/* Quick Curated Feature Toggles */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={handleToggleBestSellers}
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-semibold transition-colors cursor-pointer ${
            onlyBestSellers
              ? 'border-[#7A233E] bg-[#7A233E] text-white'
              : 'border-[#D4CFC7] bg-[#FAF7F2] text-[#161214] hover:border-[#7A233E]'
          }`}
        >
          <Sparkles className="w-3.5 h-3.5" />
          <span>{t.shop.bestsellersOnly}</span>
        </button>

        <button
          type="button"
          onClick={handleToggleNewArrivals}
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-semibold transition-colors cursor-pointer ${
            onlyNewArrivals
              ? 'border-[#7A233E] bg-[#7A233E] text-white'
              : 'border-[#D4CFC7] bg-[#FAF7F2] text-[#161214] hover:border-[#7A233E]'
          }`}
        >
          <span>{t.shop.newArrivalsOnly}</span>
        </button>

        <button
          type="button"
          onClick={handleToggleSpecialOffers}
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-semibold transition-colors cursor-pointer ${
            onlySpecialOffers
              ? 'border-[#7A233E] bg-[#7A233E] text-white'
              : 'border-[#D4CFC7] bg-[#FAF7F2] text-[#161214] hover:border-[#7A233E]'
          }`}
        >
          <Tag className="w-3.5 h-3.5" />
          <span>{t.shop.specialOffersOnly}</span>
        </button>
      </div>

      {/* Row 3: Organized Skincare, Makeup & Tools Category Navigation */}
      <div className="pt-3 border-t border-[#E0DCD3] space-y-2.5">
        {categoryGroups.map((group) => (
          <div key={group.id} className="flex flex-wrap items-center gap-1.5">
            {group.title && (
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#7A233E] me-1 min-w-[66px]">
                {group.title[language]}:
              </span>
            )}
            {group.items.map((cat) => {
              const active = selectedCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => handleSelectCategory(cat)}
                  className={`px-2.5 sm:px-3 py-1.5 rounded-lg text-[11px] sm:text-xs transition-colors cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-[#7A233E] text-white font-bold'
                      : 'bg-[#FAF7F2] text-[#161214] font-semibold hover:bg-[#F6ECF0]'
                  }`}
                >
                  {t.categories[cat]}
                </button>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );

  return (
    <div className="max-w-[1440px] mx-auto px-3 sm:px-6 lg:px-8 py-8 sm:py-14 space-y-6 sm:space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-[#D4CFC7]">
        <div className="space-y-2 max-w-2xl">
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#161214]">
            {t.shop.title}
          </h1>
          <p className="text-sm sm:text-base text-[#2F2A2C]">{t.shop.subtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 sm:gap-3 w-full md:w-auto">
          <button
            type="button"
            onClick={() => setMobileFiltersOpen((v) => !v)}
            aria-expanded={mobileFiltersOpen}
            className="lg:hidden inline-flex items-center gap-2 rounded-full border border-[#161214] bg-white px-4 py-2.5 text-xs font-semibold text-[#161214] cursor-pointer"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>{t.shop.filterToggle}</span>
          </button>

          <div className="flex items-center gap-2 ms-auto md:ms-0">
            <label htmlFor="shop-sort" className="text-xs font-medium text-[#2F2A2C] whitespace-nowrap">
              {t.shop.sortLabel}:
            </label>
            <select
              id="shop-sort"
              value={sortBy}
              onChange={(e) => handleSortChange(e.target.value as SortMode)}
              className="rounded-full border border-[#C7C0B6] bg-white px-3.5 sm:px-4 py-2 text-base sm:text-xs font-semibold text-[#161214] focus:outline-none focus:border-[#7A233E] cursor-pointer"
            >
              <option value="curated">{t.shop.sortCurated}</option>
              <option value="popular">{t.shop.sortPopular}</option>
              <option value="newest">{t.shop.sortNewest}</option>
              <option value="price-asc">{t.shop.sortPriceAsc}</option>
              <option value="price-desc">{t.shop.sortPriceDesc}</option>
              <option value="rating">{language === 'ur' ? 'بہترین درجہ بندی' : 'Highest Rated'}</option>
            </select>
          </div>
        </div>
      </div>

      {/* Mobile Collapsible Filters */}
      {mobileFiltersOpen && (
        <div className="lg:hidden rounded-2xl bg-white border border-[#D4CFC7] p-4 sm:p-5 relative">
          <button
            type="button"
            onClick={() => setMobileFiltersOpen(false)}
            aria-label="Close filters"
            className="mb-3 ms-auto flex items-center gap-1 text-xs font-semibold text-[#2F2A2C] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
          {renderFilterPanel('mobile')}
        </div>
      )}

      {/* Desktop Filter Container */}
      <div className="hidden lg:block rounded-2xl bg-white border border-[#D4CFC7] p-5">
        {renderFilterPanel('desktop')}
      </div>

      <ScrollWaveDivider className="rounded-2xl" />

      {/* Product Grid */}
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#2F2A2C]">
          <span>
            <strong className="text-[#161214] tabular-nums">{filteredProducts.length}</strong>{' '}
            {t.shop.resultsCount}
            {selectedSkinType !== 'all' ? ` · ${t.skinTypes[selectedSkinType]}` : ''}
            {selectedBrand !== 'all' ? ` · ${selectedBrand}` : ''}
            {selectedCollection ? ` · ${selectedCollection.replace('-', ' ')}` : ''}
          </span>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={resetAll}
              className="text-[#7A233E] font-semibold hover:text-[#161214] underline cursor-pointer"
            >
              {t.shop.resetFilters}
            </button>
          )}
        </div>

        {filteredProducts.length === 0 ? (
          <div className="rounded-3xl bg-white border border-[#D4CFC7] p-12 text-center space-y-3">
            <h2 className="font-display text-2xl font-semibold text-[#161214]">{t.shop.emptyTitle}</h2>
            <p className="text-sm text-[#2F2A2C] max-w-md mx-auto">{t.shop.emptyBody}</p>
            <div className="pt-2">
              <button
                type="button"
                onClick={resetAll}
                className="rounded-full bg-[#161214] text-white px-6 py-2.5 text-xs font-semibold cursor-pointer"
              >
                {t.shop.resetFilters}
              </button>
            </div>
          </div>
        ) : (
          <LayeredProductGrid
            products={filteredProducts}
            defaultInfiniteLoop={false}
            afterSectionId="shop-after-products"
          />
        )}
      </div>

      <div id="shop-after-products" className="scroll-mt-24" />

      {/* Recently Viewed Shelf */}
      {recentProducts.length > 0 && (
        <section className="pt-8 border-t border-[#D4CFC7] space-y-5">
          <div className="space-y-1">
            <h2 className="font-display text-2xl font-semibold text-[#161214]">
              {t.home.recentlyViewedHeading}
            </h2>
            <p className="text-xs sm:text-sm text-[#524B4E]">{t.home.recentlyViewedSub}</p>
          </div>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5">
            {recentProducts.map((item) => (
              <ProductCard key={item.id} product={item} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
