import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Camera, Check, Heart, Minus, Plus, ShoppingBag, Sparkles, Star } from 'lucide-react';
import { useCatalog } from '../context/CatalogContext';
import { useLanguage } from '../context/LanguageContext';
import { useStore } from '../context/StoreContext';
import { ProductCard } from '../components/ProductCard';
import { ScrollWaveDivider } from '../components/ShapeOverlaysWave';
import { getResponsiveSrcSet, getSmallImageUrl } from '../utils/imageUtils';

type DetailTab = 'description' | 'ingredients' | 'ritual';

export const ProductDetailPage: React.FC = () => {
  const { products } = useCatalog();
  const { slug } = useParams<{ slug: string }>();
  const [searchParams, setSearchParams] = useSearchParams();
  const { language, t, formatPrice } = useLanguage();
  const {
    addToCart,
    toggleWishlist,
    isInWishlist,
    getProductReviews,
    addProductReview,
    calculateOrderPoints,
    loyalty,
    recordProductView,
    recentlyViewed,
    showToast,
  } = useStore();

  const product = useMemo(
    () => products.find((p) => p.slug === slug) || null,
    [products, slug]
  );

  const requestedShadeParam = searchParams.get('shade') || '';

  const [selectedShadeId, setSelectedShadeId] = useState(product?.shades[0]?.id || '');
  const [activeImageUrl, setActiveImageUrl] = useState(
    product?.shades[0]?.image || product?.images[0] || ''
  );
  const [quantity, setQuantity] = useState(1);
  const [activeTab, setActiveTab] = useState<DetailTab>('description');
  const [justAdded, setJustAdded] = useState(false);

  // Review form state
  const [reviewName, setReviewName] = useState('');
  const [reviewLocation, setReviewLocation] = useState('');
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [reviewPhoto, setReviewPhoto] = useState<string | undefined>(undefined);
  const [reviewSubmitted, setReviewSubmitted] = useState(false);
  const addedTimerRef = useRef<number | null>(null);
  const reviewTimerRef = useRef<number | null>(null);
  const lastSelfShadeUpdateRef = useRef<string | null>(null);

  useEffect(() => {
    return () => {
      if (addedTimerRef.current !== null) window.clearTimeout(addedTimerRef.current);
      if (reviewTimerRef.current !== null) window.clearTimeout(reviewTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (!product) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    const lowerParam = requestedShadeParam.trim().toLowerCase();
    const matchedShade = lowerParam
      ? product.shades.find(
          (s) =>
            s.id.toLowerCase() === lowerParam ||
            (s.code && s.code.toLowerCase() === lowerParam) ||
            s.name.en.toLowerCase() === lowerParam
        )
      : undefined;
    const initialShade = matchedShade || product.shades[0];
    lastSelfShadeUpdateRef.current = null;
    setSelectedShadeId(initialShade?.id || '');
    setActiveImageUrl(initialShade?.image || product.images[0] || '');
    setQuantity(1);
    setJustAdded(false);
    setActiveTab('description');
    recordProductView(product.id);
    window.scrollTo({ top: 0, behavior: 'smooth' });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [product?.id, recordProductView]);

  useEffect(() => {
    if (!product || !requestedShadeParam) return;
    const lowerParam = requestedShadeParam.trim().toLowerCase();
    const matchedShade = product.shades.find(
      (s) =>
        s.id.toLowerCase() === lowerParam ||
        (s.code && s.code.toLowerCase() === lowerParam) ||
        s.name.en.toLowerCase() === lowerParam
    );
    if (!matchedShade) return;
    if (lastSelfShadeUpdateRef.current === matchedShade.id) {
      lastSelfShadeUpdateRef.current = null;
      return;
    }
    setSelectedShadeId((prev) => (prev === matchedShade.id ? prev : matchedShade.id));
    setActiveImageUrl(matchedShade.image || product.images[0] || '');
    setJustAdded(false);
  }, [product, requestedShadeParam]);

  const handleSelectShade = useCallback(
    (shadeId: string, shadeImage?: string) => {
      if (!product) return;
      const targetShade = product.shades.find((s) => s.id === shadeId);
      const resolvedShadeId = targetShade?.id || shadeId;
      const resolvedImage = shadeImage || targetShade?.image || product.images[0] || '';
      lastSelfShadeUpdateRef.current = resolvedShadeId;
      setSelectedShadeId(resolvedShadeId);
      setActiveImageUrl(resolvedImage);
      setJustAdded(false);
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          next.set('shade', resolvedShadeId);
          return next;
        },
        { replace: true }
      );
    },
    [product, setSearchParams]
  );

  const activeShade = product
    ? product.shades.find((s) => s.id === selectedShadeId) || product.shades[0]
    : undefined;
  const galleryImages = useMemo(() => {
    if (!product) return [];
    return Array.from(
      new Set([
        ...product.shades.map((s) => s.image).filter((x): x is string => Boolean(x)),
        ...product.images,
      ])
    );
  }, [product]);
  const hasShadeImages = Boolean(product?.shades.some((s) => Boolean(s.image)));
  const wishlisted = product ? isInWishlist(product.id) : false;
  const reviews = product ? getProductReviews(product.id) : [];

  // Rating breakdown percentages derived cleanly from baseline + submitted reviews
  const totalReviewCount = product
    ? product.reviewCount + (reviews.length - product.reviews.length)
    : 0;
  const ratingBars = [5, 4, 3, 2, 1].map((stars) => {
    const matching = reviews.filter((r) => r.rating === stars).length;
    const baseWeight =
      stars === 5 ? 82 : stars === 4 ? 14 : stars === 3 ? 4 : 0;
    const pct =
      reviews.length > 0
        ? Math.round(((matching / reviews.length) * 40 + baseWeight * 0.6))
        : baseWeight;
    return { stars, pct: Math.min(100, pct) };
  });

  // Companion bundle recommendation ("Frequently Bought Together")
  const bundleCompanion = useMemo(() => {
    if (!product) return null;
    return (
      products.find(
        (p) =>
          p.id !== product.id &&
          p.parentGroup !== product.parentGroup &&
          (p.isBestSeller || p.isNewArrival)
      ) || products.find((p) => p.id !== product.id) || null
    );
  }, [product, products]);

  // Complementary Complete Your Look (distinct from companion & main item)
  const completeLookProducts = useMemo(() => {
    if (!product) return [];
    return products
      .filter(
        (p) =>
          p.id !== product.id &&
          p.id !== bundleCompanion?.id &&
          p.parentGroup !== product.parentGroup
      )
      .slice(0, 2);
  }, [bundleCompanion?.id, product, products]);

  // You May Also Love (same group / collection, excluding already-displayed ones)
  const youMayAlsoLove = useMemo(() => {
    if (!product) return [];
    const exclude = new Set([
      product.id,
      ...(bundleCompanion ? [bundleCompanion.id] : []),
      ...completeLookProducts.map((p) => p.id),
    ]);
    return products
      .filter(
        (p) =>
          !exclude.has(p.id) &&
          (p.parentGroup === product.parentGroup || p.collection === product.collection)
      )
      .slice(0, 4);
  }, [bundleCompanion, completeLookProducts, product, products]);

  const recentlyViewedOthers = useMemo(() => {
    if (!product) return [];
    return recentlyViewed
      .filter((id) => id !== product.id)
      .map((id) => products.find((p) => p.id === id))
      .filter((p): p is (typeof products)[number] => Boolean(p))
      .slice(0, 4);
  }, [product, products, recentlyViewed]);

  if (!product) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 sm:py-24">
        <div className="rounded-3xl bg-white border border-[#D4CFC7] p-8 sm:p-12 text-center space-y-4">
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#161214]">
            {language === 'ur' ? 'پروڈکٹ دستیاب نہیں ہے' : 'Product not found'}
          </h1>
          <p className="text-sm text-[#2F2A2C]">
            {language === 'ur'
              ? 'معذرت، آپ جس پروڈکٹ کو تلاش کر رہے ہیں وہ دستیاب نہیں ہے یا منتقل کر دی گئی ہے۔'
              : 'Sorry, the beauty item you are looking for is unavailable or has moved.'}
          </p>
          <div className="pt-2">
            <Link
              to="/shop"
              className="inline-flex items-center gap-2 rounded-full bg-[#161214] text-white px-7 py-3 text-xs font-semibold hover:bg-[#7A233E] transition-colors"
            >
              <ArrowLeft className="w-4 h-4 rtl:rotate-180" />
              <span>{t.product.backToShop}</span>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const handleAddToBag = () => {
    addToCart(product.id, activeShade?.id, quantity, true);
    setJustAdded(true);
    showToast(`${product.name[language]} — ${t.product.addedToBag}`);
    if (addedTimerRef.current !== null) window.clearTimeout(addedTimerRef.current);
    addedTimerRef.current = window.setTimeout(() => {
      setJustAdded(false);
      addedTimerRef.current = null;
    }, 1600);
  };

  const handleAddBundle = () => {
    if (!bundleCompanion) return;
    addToCart(product.id, activeShade?.id, 1, false);
    addToCart(bundleCompanion.id, bundleCompanion.shades[0]?.id, 1, true);
    showToast(`${product.name[language]} + ${bundleCompanion.name[language]}`);
  };

  const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
    if (!allowedTypes.includes(file.type)) {
      showToast(
        language === 'ur'
          ? 'صرف JPG، PNG، WebP یا GIF تصویر اپ لوڈ کریں۔'
          : 'Please select a JPG, PNG, WebP, or GIF image.'
      );
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      showToast(
        language === 'ur'
          ? 'تصویر کا سائز ۲ ایم بی سے کم ہونا ضروری ہے۔'
          : 'Image must be smaller than 2 MB.'
      );
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setReviewPhoto(reader.result);
      }
    };
    reader.onerror = () => {
      showToast(
        language === 'ur'
          ? 'تصویر پڑھنے میں مسئلہ پیش آیا۔'
          : 'Unable to read the selected image file.'
      );
    };
    reader.readAsDataURL(file);
  };

  const handleReviewSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewName.trim() || !reviewComment.trim()) return;
    addProductReview(product.id, {
      author: { en: reviewName.trim(), ur: reviewName.trim() },
      location: { en: reviewLocation.trim() || 'Client', ur: reviewLocation.trim() || 'صارف' },
      rating: reviewRating,
      comment: { en: reviewComment.trim(), ur: reviewComment.trim() },
      photo: reviewPhoto,
    });
    setReviewName('');
    setReviewLocation('');
    setReviewRating(5);
    setReviewComment('');
    setReviewPhoto(undefined);
    setReviewSubmitted(true);
    if (loyalty.isEnrolled) {
      showToast(`${t.loyalty.kicker} · +50 ${t.loyalty.pointsUnit}`);
    }
    if (reviewTimerRef.current !== null) window.clearTimeout(reviewTimerRef.current);
    reviewTimerRef.current = window.setTimeout(() => {
      setReviewSubmitted(false);
      reviewTimerRef.current = null;
    }, 4000);
  };

  const discountPct = product.originalPrice
    ? Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100)
    : 0;

  return (
    <div className="max-w-[1440px] mx-auto px-3 sm:px-6 lg:px-8 py-6 sm:py-12 space-y-12 sm:space-y-16">
      {/* Breadcrumb */}
      <div>
        <Link
          to="/shop"
          className="inline-flex items-center gap-2 text-xs font-semibold text-[#2F2A2C] hover:text-[#7A233E] transition-colors"
        >
          <ArrowLeft className="w-4 h-4 rtl:rotate-180" />
          <span>{t.product.backToShop}</span>
        </Link>
      </div>

      {/* Contiguous Purchase Module */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-7 lg:gap-14 items-start">
        {/* Sticky Image Gallery Left */}
        <div className="lg:col-span-6 space-y-3.5 sm:space-y-4 lg:sticky lg:top-24">
          <div className="aspect-[4/3] rounded-2xl sm:rounded-3xl overflow-hidden bg-white border border-[#D4CFC7]">
            <img
              src={activeImageUrl || galleryImages[0] || product.images[0]}
              srcSet={getResponsiveSrcSet(activeImageUrl || galleryImages[0] || product.images[0])}
              sizes="(max-width: 1024px) 94vw, 48vw"
              width={760}
              height={568}
              alt={`${product.name[language]}${activeShade ? ` — ${activeShade.name[language]}` : ''}`}
              decoding="async"
              fetchPriority="high"
              referrerPolicy="no-referrer"
              onError={(e) => {
                e.currentTarget.srcset = '';
                if (product.images[0] && activeImageUrl !== product.images[0]) {
                  setActiveImageUrl(product.images[0]);
                }
              }}
              className="w-full h-full object-cover"
            />
          </div>

          {galleryImages.length > 1 && (
            <div className="grid grid-cols-4 sm:grid-cols-6 gap-2 sm:gap-2.5">
              {galleryImages.map((img, idx) => {
                const matchingShade = product.shades.find((s) => s.image === img);
                const isSelected = activeImageUrl === img;
                return (
                  <button
                    key={img}
                    type="button"
                    onClick={() => {
                      if (matchingShade) {
                        handleSelectShade(matchingShade.id, img);
                      } else {
                        setActiveImageUrl(img);
                      }
                    }}
                    title={matchingShade ? matchingShade.name[language] : `${product.name[language]} ${idx + 1}`}
                    className={`aspect-[4/3] rounded-xl overflow-hidden border transition-all cursor-pointer bg-white ${
                      isSelected
                        ? 'border-[#7A233E] ring-2 ring-[#7A233E]/40'
                        : 'border-[#D4CFC7] opacity-85 hover:opacity-100'
                    }`}
                  >
                    <img
                      src={getSmallImageUrl(img)}
                      width={120}
                      height={90}
                      alt={matchingShade ? matchingShade.name[language] : `${product.name[language]} ${idx + 1}`}
                      loading="lazy"
                      decoding="async"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Purchase Details Right */}
        <div className="lg:col-span-6 rounded-2xl sm:rounded-3xl bg-white border border-[#D4CFC7] p-5 sm:p-8 space-y-5 sm:space-y-6">
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2 text-xs font-bold text-[#161214]">
              <span className="text-[#7A233E] uppercase tracking-wider">{product.brand}</span>
              <span aria-hidden="true">·</span>
              <span>{t.categories[product.category]}</span>
              <span aria-hidden="true">·</span>
              <span>{product.size}</span>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1 tabular-nums text-[#161214]">
                <Star className="w-3.5 h-3.5 fill-[#C9A45C] text-[#C9A45C]" />
                <span className="font-bold">{product.rating.toFixed(1)}</span>
                <span className="font-semibold text-[#2F2A2C]">
                  ({totalReviewCount} {t.product.reviewsCountLabel})
                </span>
              </span>
            </div>

            <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#161214]">
              {product.name[language]}
            </h1>

            <p className="text-sm sm:text-base font-medium text-[#2F2A2C]">{product.subtitle[language]}</p>

            <p className="text-xs font-semibold text-[#5E463F]">
              {t.product.skinSuitability}:{' '}
              <span className="font-bold text-[#7A233E]">
                {product.allSkinTypesSuitable
                  ? t.skinTypes.allSkinTypesBadge
                  : product.skinTypes.map((st) => t.skinTypes[st]).join(' · ')}
              </span>
            </p>

            <div className="flex items-baseline gap-3 pt-1 tabular-nums">
              <span className="text-2xl font-bold text-[#161214]">
                {formatPrice(product.price)}
              </span>
              {product.originalPrice && (
                <>
                  <span className="text-base text-[#524B4E] line-through">
                    {formatPrice(product.originalPrice)}
                  </span>
                  <span className="text-xs font-bold text-[#7A233E]">
                    {t.product.savePercent} {discountPct}%
                  </span>
                </>
              )}
            </div>
          </div>

          {/* Shade Selector */}
          {product.shades.length > 0 && (
            <div className="pt-4 border-t border-[#D4CFC7] space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-bold text-[#161214]">
                  {t.product.selectShade}:{' '}
                  <span className="font-bold text-[#161214]">
                    {activeShade?.code ? `${activeShade.code} · ` : ''}
                    {activeShade?.name[language]}
                  </span>
                </span>
                <span className="font-bold text-[#7A233E]">
                  {t.product.finish}: {activeShade?.finishLabel[language]}
                </span>
              </div>

              {/* Touch-friendly Circular Color Swatch Strip */}
              <div className="flex flex-wrap items-center gap-2.5">
                {product.shades.map((shade) => {
                  const active = shade.id === activeShade?.id;
                  return (
                      <button
                        key={`dot-${shade.id}`}
                        type="button"
                        onClick={() => handleSelectShade(shade.id, shade.image)}
                        title={shade.code ? `${shade.code} · ${shade.name[language]}` : shade.name[language]}
                        aria-label={shade.code ? `${shade.code} ${shade.name[language]}` : shade.name[language]}
                        aria-pressed={active}
                        className={`w-9 h-9 rounded-full p-0.5 transition-all cursor-pointer ${
                          active
                            ? 'ring-2 ring-[#7A233E] ring-offset-2 ring-offset-white scale-110'
                            : 'hover:scale-110'
                        }`}
                      >
                        <span
                          className="block w-full h-full rounded-full border border-[#161214]/25 shadow-inner"
                          style={{ backgroundColor: shade.hex }}
                        />
                      </button>
                    );
                  })}
                </div>

                <p className="text-[11px] font-semibold text-[#5E463F]">
                  {t.product.availableFinishes}:{' '}
                  <span className="text-[#161214]">
                    {Array.from(new Set(product.shades.map((s) => s.finishLabel[language]))).join(' · ')}
                  </span>
                </p>

                {hasShadeImages && (
                  <div className="grid grid-cols-1 min-[360px]:grid-cols-2 sm:grid-cols-3 gap-2.5">
                    {product.shades.map((shade) => {
                      const active = shade.id === activeShade?.id;
                      return (
                        <button
                          key={shade.id}
                          type="button"
                          onClick={() => handleSelectShade(shade.id, shade.image)}
                        aria-pressed={active}
                        className={`flex items-center gap-2.5 p-2 rounded-2xl border text-start transition-all cursor-pointer ${
                          active
                            ? 'border-[#7A233E] bg-[#F6ECF0] ring-1 ring-[#7A233E]'
                            : 'border-[#D4CFC7] bg-[#FAF7F2] hover:border-[#7A233E]/60'
                        }`}
                      >
                        <div className="relative w-10 h-10 sm:w-11 sm:h-11 rounded-xl overflow-hidden shrink-0 bg-[#F0EEE9] border border-[#161214]/20">
                          <img
                            src={getSmallImageUrl(shade.image || product.images[0])}
                            alt={shade.name[language]}
                            loading="lazy"
                            decoding="async"
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover"
                          />
                          <span
                            className="absolute inset-x-0 bottom-0 h-1.5"
                            style={{ backgroundColor: shade.hex }}
                          />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-bold text-[#161214] truncate">
                            {shade.code ? `${shade.code} · ` : ''}
                            {shade.name[language]}
                          </p>
                          <p className="text-[11px] font-semibold text-[#2F2A2C] truncate">
                            {shade.finishLabel[language]}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* Quantity + Add to Bag + Wishlist */}
          <div className="pt-4 border-t border-[#D4CFC7] space-y-4">
            <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
              <div className="order-1 inline-flex items-center rounded-full border border-[#C7C0B6] bg-[#FAF7F2] px-2 py-1">
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  aria-label="Decrease quantity"
                  className="p-2 text-[#161214] hover:text-[#7A233E] cursor-pointer"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <span className="px-3.5 sm:px-4 text-sm font-bold tabular-nums text-[#161214]">
                  {quantity}
                </span>
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.min(99, q + 1))}
                  aria-label="Increase quantity"
                  className="p-2 text-[#161214] hover:text-[#7A233E] cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>

              <button
                type="button"
                onClick={handleAddToBag}
                className={`order-3 sm:order-2 w-full sm:w-auto sm:flex-1 min-w-0 inline-flex items-center justify-center gap-2 rounded-full px-6 sm:px-7 py-3.5 text-xs font-semibold transition-all cursor-pointer ${
                  justAdded
                    ? 'bg-[#7A233E] text-white'
                    : 'bg-[#161214] text-white hover:bg-[#7A233E]'
                }`}
              >
                {justAdded ? (
                  <>
                    <Check className="w-4 h-4" />
                    <span>{t.product.addedToBag}</span>
                  </>
                ) : (
                  <>
                    <ShoppingBag className="w-4 h-4" />
                    <span>{t.product.addToBag}</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => toggleWishlist(product.id)}
                aria-label={wishlisted ? t.product.savedInWishlist : t.product.addToWishlist}
                className={`order-2 sm:order-3 ms-auto sm:ms-0 p-3.5 rounded-full border transition-colors cursor-pointer ${
                  wishlisted
                    ? 'border-[#B91C1C] bg-[#FEF2F2] text-[#B91C1C]'
                    : 'border-[#C7C0B6] bg-[#FAF7F2] text-[#161214] hover:bg-[#F6ECF0]'
                }`}
              >
                <Heart className={`w-4 h-4 ${wishlisted ? 'fill-[#B91C1C]' : ''}`} />
              </button>
            </div>

            <div className="text-xs font-semibold text-[#161214] space-y-1">
              <p className="font-bold text-[#161214]">{t.product.inStock}</p>
              <p className="font-semibold text-[#2F2A2C]">{t.product.freeShippingNote}</p>
              <p>
                <Link to="/loyalty" className="text-[#7A233E] font-bold hover:text-[#161214] underline">
                  {t.loyalty.productEarnNote} +{calculateOrderPoints(product.price * quantity)}{' '}
                  {t.loyalty.pointsUnit}
                </Link>
              </p>
            </div>
          </div>

          {/* Description / Ingredients / Ritual Tabs */}
          <div className="pt-4 border-t border-[#D4CFC7] space-y-4">
            <div className="flex items-center gap-4 sm:gap-6 border-b border-[#D4CFC7] overflow-x-auto">
              {(
                [
                  { id: 'description', label: t.product.descriptionTab },
                  { id: 'ingredients', label: t.product.ingredientsTab },
                  { id: 'ritual', label: t.product.ritualTab },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`pb-3 text-xs font-bold transition-colors border-b-2 -mb-px cursor-pointer whitespace-nowrap ${
                    activeTab === tab.id
                      ? 'border-[#7A233E] text-[#7A233E]'
                      : 'border-transparent text-[#524B4E] hover:text-[#161214]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="text-sm text-[#2F2A2C] leading-relaxed min-h-[84px]">
              {activeTab === 'description' && <p>{product.description[language]}</p>}
              {activeTab === 'ingredients' && <p>{product.ingredients[language]}</p>}
              {activeTab === 'ritual' && <p>{product.howToUse[language]}</p>}
            </div>
          </div>

          {/* Frequently Bought Together Mini-Card */}
          {bundleCompanion && (
            <div className="pt-4 border-t border-[#D4CFC7] space-y-3">
              <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#7A233E]">
                <Sparkles className="w-3.5 h-3.5 text-[#C9A45C]" />
                <span>{t.product.frequentlyBoughtTogether}</span>
              </p>
              <div className="p-3.5 rounded-2xl bg-[#FAF7F2] border border-[#D4CFC7] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <img
                    src={getSmallImageUrl(bundleCompanion.images[0])}
                    alt={bundleCompanion.name[language]}
                    loading="lazy"
                    referrerPolicy="no-referrer"
                    className="w-12 h-12 rounded-xl object-cover bg-white shrink-0 border border-[#D4CFC7]"
                  />
                  <div className="min-w-0">
                    <Link
                      to={`/product/${bundleCompanion.slug}`}
                      className="text-xs font-bold text-[#161214] hover:text-[#7A233E] truncate block"
                    >
                      + {bundleCompanion.name[language]}
                    </Link>
                    <span className="text-xs font-bold text-[#7A233E] tabular-nums">
                      {formatPrice(product.price + bundleCompanion.price)}
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleAddBundle}
                  className="rounded-full bg-[#161214] text-white px-4 py-2 text-[11px] font-bold hover:bg-[#7A233E] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {t.product.addCompletePair}
                </button>
              </div>
            </div>
          )}
        </div>
      </section>

      <ScrollWaveDivider className="rounded-2xl" />

      {/* Customer Reviews Section with Breakdown Bar & Transparent Sample Labeling */}
      <section className="pt-8 border-t border-[#D4CFC7] grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        <div className="lg:col-span-7 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#161214]">
              {t.product.reviewsHeading}
            </h2>
            <div className="flex items-center gap-2 tabular-nums">
              <span className="font-display text-2xl font-bold text-[#161214]">
                {product.rating.toFixed(1)}
              </span>
              <div className="flex items-center gap-0.5">
                {Array.from({ length: 5 }).map((_, i) => (
                  <Star key={i} className="w-4 h-4 fill-[#C9A45C] text-[#C9A45C]" />
                ))}
              </div>
              <span className="text-xs text-[#524B4E]">({totalReviewCount})</span>
            </div>
          </div>

          {/* Rating Summary Breakdown Bar */}
          <div className="rounded-2xl bg-white border border-[#D4CFC7] p-4 sm:p-5 space-y-2">
            {ratingBars.map((bar) => (
              <div key={bar.stars} className="flex items-center gap-3 text-xs tabular-nums">
                <span className="w-8 font-bold text-[#161214]">{bar.stars} ★</span>
                <div className="flex-1 h-2 rounded-full bg-[#FAF7F2] border border-[#EAE7E0] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[#C9A45C]"
                    style={{ width: `${bar.pct}%` }}
                  />
                </div>
                <span className="w-9 text-end text-[#524B4E]">{bar.pct}%</span>
              </div>
            ))}
          </div>

          {reviews.length === 0 ? (
            <p className="text-sm text-[#2F2A2C] rounded-2xl bg-white border border-[#D4CFC7] p-6">
              {language === 'ur'
                ? 'اس پروڈکٹ پر ابھی کوئی تبصرہ نہیں ہے۔ پہلا تبصرہ لکھیں!'
                : 'Be the first to share your ritual experience with this formula.'}
            </p>
          ) : (
            <div className="space-y-4">
              {reviews.map((rev) => (
                <div
                  key={rev.id}
                  className="rounded-2xl bg-white border border-[#D4CFC7] p-5 sm:p-6 space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-1">
                      {Array.from({ length: rev.rating }).map((_, idx) => (
                        <Star
                          key={idx}
                          className="w-3.5 h-3.5 fill-[#C9A45C] text-[#C9A45C]"
                        />
                      ))}
                    </div>
                    <div className="flex items-center gap-2 text-xs text-[#524B4E]">
                      <span className="px-2 py-0.5 rounded-md bg-[#FAF7F2] border border-[#E0DCD3] text-[10px] font-bold text-[#5E463F]">
                        {rev.isSample ? t.product.sampleReviewBadge : t.product.communityReviewBadge}
                      </span>
                      <span className="tabular-nums">{rev.date}</span>
                    </div>
                  </div>
                  <p className="text-sm text-[#161214] leading-relaxed">{rev.comment[language]}</p>
                  {rev.photo && (
                    <img
                      src={rev.photo}
                      alt={rev.author[language]}
                      className="w-24 h-24 rounded-xl object-cover border border-[#D4CFC7]"
                    />
                  )}
                  <p className="text-xs text-[#2F2A2C]">
                    <strong className="text-[#161214]">{rev.author[language]}</strong> ·{' '}
                    {rev.location[language]}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Write a Review Form */}
        <form
          onSubmit={handleReviewSubmit}
          className="lg:col-span-5 rounded-2xl sm:rounded-3xl bg-white border border-[#D4CFC7] p-5 sm:p-8 space-y-4"
        >
          <h3 className="font-display text-xl font-semibold text-[#161214]">
            {t.product.writeReview}
          </h3>

          <div className="space-y-1.5">
            <label htmlFor="review-name" className="text-xs font-bold text-[#161214] block">
              {t.product.yourName}
            </label>
            <input
              id="review-name"
              type="text"
              required
              maxLength={80}
              value={reviewName}
              onChange={(e) => setReviewName(e.target.value)}
              className="w-full rounded-xl border border-[#C7C0B6] bg-[#FAF7F2] px-4 py-2.5 text-base sm:text-sm text-[#161214] focus:outline-none focus:border-[#7A233E]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label htmlFor="review-location" className="text-xs font-bold text-[#161214] block">
                {t.product.yourLocation}
              </label>
              <input
                id="review-location"
                type="text"
                maxLength={80}
                value={reviewLocation}
                onChange={(e) => setReviewLocation(e.target.value)}
                className="w-full rounded-xl border border-[#C7C0B6] bg-[#FAF7F2] px-4 py-2.5 text-base sm:text-sm text-[#161214] focus:outline-none focus:border-[#7A233E]"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="review-rating" className="text-xs font-bold text-[#161214] block">
                {t.product.yourRating}
              </label>
              <select
                id="review-rating"
                value={reviewRating}
                onChange={(e) => setReviewRating(Number(e.target.value))}
                className="w-full rounded-xl border border-[#C7C0B6] bg-[#FAF7F2] px-4 py-2.5 text-base sm:text-sm text-[#161214] focus:outline-none focus:border-[#7A233E]"
              >
                <option value={5}>5 ★</option>
                <option value={4}>4 ★</option>
                <option value={3}>3 ★</option>
              </select>
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="review-comment" className="text-xs font-bold text-[#161214] block">
              {t.product.yourReview}
            </label>
            <textarea
              id="review-comment"
              rows={3}
              required
              maxLength={800}
              value={reviewComment}
              onChange={(e) => setReviewComment(e.target.value)}
              className="w-full rounded-xl border border-[#C7C0B6] bg-[#FAF7F2] px-4 py-2.5 text-base sm:text-sm text-[#161214] focus:outline-none focus:border-[#7A233E]"
            />
          </div>

          {/* Optional Look Photo Preview Upload */}
          <div className="space-y-2">
            <label className="text-xs font-bold text-[#161214] block">
              {t.product.uploadPhotoLabel}
            </label>
            <label className="flex items-center gap-2.5 rounded-xl border border-dashed border-[#C7C0B6] bg-[#FAF7F2] px-4 py-2.5 text-xs font-medium text-[#524B4E] hover:border-[#7A233E] cursor-pointer">
              <Camera className="w-4 h-4 text-[#7A233E] shrink-0" />
              <span className="truncate">{t.product.uploadPhotoHint}</span>
              <input type="file" accept="image/jpeg,image/png,image/webp,image/gif" onChange={handlePhotoChange} className="sr-only" />
            </label>
            {reviewPhoto && (
              <div className="flex items-center gap-3">
                <img
                  src={reviewPhoto}
                  alt="Preview"
                  className="w-14 h-14 rounded-lg object-cover border border-[#D4CFC7]"
                />
                <button
                  type="button"
                  onClick={() => setReviewPhoto(undefined)}
                  className="text-xs text-[#B91C1C] underline cursor-pointer"
                >
                  {t.cart.remove}
                </button>
              </div>
            )}
          </div>

          <button
            type="submit"
            className="w-full rounded-full bg-[#161214] text-white py-3 text-xs font-semibold hover:bg-[#7A233E] transition-colors cursor-pointer"
          >
            {t.product.submitReview}
          </button>

          {reviewSubmitted && (
            <p className="text-xs font-semibold text-[#7A233E] text-center">{t.product.reviewSuccess}</p>
          )}
        </form>
      </section>

      <ScrollWaveDivider flip className="rounded-2xl" />

      {/* Complete Your Look Section */}
      {completeLookProducts.length > 0 && (
        <section className="space-y-5">
          <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#161214]">
            {t.product.completeYourLook}
          </h2>
          <div className="grid grid-cols-2 gap-3 sm:gap-5 max-w-3xl">
            {completeLookProducts.map((comp) => (
              <ProductCard key={comp.id} product={comp} />
            ))}
          </div>
        </section>
      )}

      {/* You May Also Love */}
      {youMayAlsoLove.length > 0 && (
        <section className="pt-8 border-t border-[#D4CFC7] space-y-6">
          <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#161214]">
            {t.product.youMayAlsoLove}
          </h2>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5 lg:gap-6">
            {youMayAlsoLove.map((rel) => (
              <ProductCard key={rel.id} product={rel} />
            ))}
          </div>
        </section>
      )}

      {/* Recently Viewed Shelf */}
      {recentlyViewedOthers.length > 0 && (
        <section className="pt-8 border-t border-[#D4CFC7] space-y-6">
          <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#161214]">
            {t.home.recentlyViewedHeading}
          </h2>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5 lg:gap-6">
            {recentlyViewedOthers.map((rv) => (
              <ProductCard key={rv.id} product={rv} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
