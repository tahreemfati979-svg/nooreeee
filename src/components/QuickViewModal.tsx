import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowRight, Check, Heart, Minus, Plus, ShoppingBag, Star, X } from 'lucide-react';
import { useCatalog } from '../context/CatalogContext';
import { useLanguage } from '../context/LanguageContext';
import { useStore } from '../context/StoreContext';
import { getResponsiveSrcSet, getSmallImageUrl } from '../utils/imageUtils';

export const QuickViewModal: React.FC = () => {
  const { products } = useCatalog();
  const { language, t, formatPrice } = useLanguage();
  const {
    quickViewProductId,
    quickViewInitialShadeId,
    closeQuickView,
    addToCart,
    toggleWishlist,
    isInWishlist,
    showToast,
  } = useStore();

  const product = quickViewProductId ? products.find((p) => p.id === quickViewProductId) || null : null;

  const [selectedShadeId, setSelectedShadeId] = useState('');
  const [activeImageUrl, setActiveImageUrl] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [justAdded, setJustAdded] = useState(false);
  const closeTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (closeTimerRef.current !== null) window.clearTimeout(closeTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (!product) return;
    const initialShade =
      (quickViewInitialShadeId
        ? product.shades.find((s) => s.id === quickViewInitialShadeId)
        : undefined) || product.shades[0];
    setSelectedShadeId(initialShade?.id || '');
    setActiveImageUrl(initialShade?.image || product.images[0] || '');
    setQuantity(1);
    setJustAdded(false);
  }, [product, quickViewInitialShadeId]);

  useEffect(() => {
    if (!product) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeQuickView();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [closeQuickView, product]);

  const activeShade = product
    ? product.shades.find((s) => s.id === selectedShadeId) || product.shades[0]
    : undefined;
  const galleryImages = product
    ? Array.from(
        new Set([
          ...product.shades.map((s) => s.image).filter((x): x is string => Boolean(x)),
          ...product.images,
        ])
      )
    : [];
  const currentImg = activeImageUrl || activeShade?.image || galleryImages[0] || '';
  const wishlisted = product ? isInWishlist(product.id) : false;
  const discountPct =
    product && product.originalPrice
      ? Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100)
      : 0;

  const handleAdd = () => {
    if (!product) return;
    addToCart(product.id, activeShade?.id, quantity, true);
    setJustAdded(true);
    showToast(`${product.name[language]} — ${t.product.addedToBag}`);
    if (closeTimerRef.current !== null) window.clearTimeout(closeTimerRef.current);
    closeTimerRef.current = window.setTimeout(() => {
      closeTimerRef.current = null;
      closeQuickView();
    }, 350);
  };

  return (
    <AnimatePresence>
      {product && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label={product.name[language]}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.22 }}
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 overflow-y-auto"
        >
          <div
            className="fixed inset-0 bg-[#161214]/55 backdrop-blur-xs"
            onClick={closeQuickView}
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 14 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: 10 }}
            transition={{ duration: 0.26, ease: [0.16, 1, 0.3, 1] }}
            className="relative z-10 w-full max-w-3xl max-h-[90vh] overflow-y-auto rounded-2xl sm:rounded-3xl bg-[#FAF7F2] border border-[#D4CFC7] shadow-2xl grid grid-cols-1 md:grid-cols-12"
          >
            <button
              type="button"
              onClick={closeQuickView}
              aria-label="Close quick view"
              className="absolute top-3 end-3 z-20 w-9 h-9 rounded-full bg-white/95 border border-[#D4CFC7] flex items-center justify-center text-[#161214] hover:bg-[#F6ECF0] transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            {/* Left Gallery */}
            <div className="md:col-span-6 p-4 sm:p-5 bg-[#F0EEE9]/70 flex flex-col justify-between gap-3">
              <div className="relative aspect-[4/3] rounded-2xl overflow-hidden bg-[#EAE7E0] border border-[#D4CFC7]">
                <img
                  src={currentImg}
                  srcSet={getResponsiveSrcSet(currentImg)}
                  sizes="(max-width: 768px) 92vw, 380px"
                  width={760}
                  height={568}
                  alt={`${product.name[language]}${activeShade ? ` — ${activeShade.name[language]}` : ''}`}
                  referrerPolicy="no-referrer"
                  onError={(e) => {
                    e.currentTarget.srcset = '';
                    if (product.images[0] && currentImg !== product.images[0]) {
                      setActiveImageUrl(product.images[0]);
                    }
                  }}
                  className="w-full h-full object-cover"
                />
                {discountPct > 0 && (
                  <span className="absolute top-3 start-3 rounded-md bg-white/95 border border-[#D4CFC7] px-2.5 py-1 text-[11px] font-bold text-[#7A233E]">
                    -{discountPct}%
                  </span>
                )}
              </div>

              {galleryImages.length > 1 && (
                <div className="grid grid-cols-4 sm:grid-cols-6 gap-2">
                  {galleryImages.map((img, i) => {
                    const matchingShade = product.shades.find((s) => s.image === img);
                    return (
                      <button
                        key={img}
                        type="button"
                        onClick={() => {
                          setActiveImageUrl(img);
                          if (matchingShade) setSelectedShadeId(matchingShade.id);
                          setJustAdded(false);
                        }}
                        title={matchingShade ? matchingShade.name[language] : `${product.name[language]} ${i + 1}`}
                        className={`aspect-[4/3] rounded-xl overflow-hidden border cursor-pointer bg-white transition-all ${
                          currentImg === img
                            ? 'border-[#7A233E] ring-2 ring-[#7A233E]/40'
                            : 'border-[#D4CFC7] opacity-80 hover:opacity-100'
                        }`}
                      >
                        <img
                          src={getSmallImageUrl(img)}
                          width={160}
                          height={120}
                          alt={matchingShade ? matchingShade.name[language] : `${product.name[language]} ${i + 1}`}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Right Info */}
            <div className="md:col-span-6 p-5 sm:p-7 flex flex-col justify-between gap-4 bg-white">
              <div className="space-y-3 pe-6">
                <div className="flex flex-wrap items-center gap-2 text-xs font-bold">
                  <span className="text-[#7A233E] uppercase tracking-wider">
                    {product.brand}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="text-[#524B4E]">{t.categories[product.category]}</span>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-1 tabular-nums text-[#161214]">
                    <Star className="w-3.5 h-3.5 fill-[#C9A45C] text-[#C9A45C]" />
                    <span>{product.rating.toFixed(1)}</span>
                    <span className="font-medium text-[#524B4E]">({product.reviewCount})</span>
                  </span>
                </div>

                <h2 className="font-display text-xl sm:text-2xl font-bold text-[#161214] leading-snug">
                  {product.name[language]}
                </h2>

                <p className="text-xs sm:text-sm text-[#2F2A2C] leading-relaxed">
                  {product.subtitle[language]}
                </p>

                <p className="text-xs font-semibold text-[#5E463F]">
                  {t.product.skinSuitability}:{' '}
                  <span className="text-[#161214]">
                    {product.allSkinTypesSuitable
                      ? t.skinTypes.allSkinTypesBadge
                      : product.skinTypes.map((st) => t.skinTypes[st]).join(' · ')}
                  </span>
                </p>

                <div className="flex items-baseline gap-2.5 pt-1 tabular-nums">
                  <span className="text-xl font-extrabold text-[#161214]">
                    {formatPrice(product.price)}
                  </span>
                  {product.originalPrice && (
                    <span className="text-sm text-[#524B4E] line-through">
                      {formatPrice(product.originalPrice)}
                    </span>
                  )}
                </div>

                {/* Shade Picker */}
                {product.shades.length > 0 && (
                  <div className="pt-3 border-t border-[#EAE7E0] space-y-2.5">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-bold text-[#161214] truncate">
                        {activeShade?.code ? `${activeShade.code} · ` : ''}
                        {activeShade?.name[language]}
                      </span>
                      <span className="font-semibold text-[#7A233E] shrink-0">
                        {activeShade?.finishLabel[language]}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-2.5">
                      {product.shades.map((shade) => {
                        const active = shade.id === activeShade?.id;
                        return (
                          <button
                            key={shade.id}
                            type="button"
                            onClick={() => {
                              setSelectedShadeId(shade.id);
                              setActiveImageUrl(shade.image || product.images[0] || '');
                              setJustAdded(false);
                            }}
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
                              className="block w-full h-full rounded-full border border-[#161214]/25"
                              style={{ backgroundColor: shade.hex }}
                            />
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                <p className="text-xs text-[#524B4E] leading-relaxed line-clamp-3 pt-1">
                  {product.description[language]}
                </p>
              </div>

              {/* Controls */}
              <div className="pt-3 border-t border-[#EAE7E0] space-y-3">
                <div className="flex items-center gap-2.5">
                  <div className="inline-flex items-center rounded-full border border-[#C7C0B6] bg-[#FAF7F2]">
                    <button
                      type="button"
                      onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                      aria-label="Decrease quantity"
                      className="p-2 text-[#161214] hover:text-[#7A233E] cursor-pointer"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <span className="px-2.5 text-xs font-bold tabular-nums">{quantity}</span>
                    <button
                      type="button"
                      onClick={() => setQuantity((q) => Math.min(99, q + 1))}
                      aria-label="Increase quantity"
                      className="p-2 text-[#161214] hover:text-[#7A233E] cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={handleAdd}
                    className={`flex-1 inline-flex items-center justify-center gap-2 rounded-full px-5 py-3 text-xs font-bold text-white transition-colors cursor-pointer ${
                      justAdded ? 'bg-[#7A233E]' : 'bg-[#161214] hover:bg-[#2E2528]'
                    }`}
                  >
                    {justAdded ? <Check className="w-4 h-4" /> : <ShoppingBag className="w-4 h-4" />}
                    <span>{justAdded ? t.product.addedToBag : t.product.addToBag}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => toggleWishlist(product.id)}
                    aria-label={wishlisted ? t.product.savedInWishlist : t.product.addToWishlist}
                    className={`p-3 rounded-full border transition-colors cursor-pointer ${
                      wishlisted
                        ? 'border-[#B91C1C] bg-[#FEF2F2] text-[#B91C1C]'
                        : 'border-[#C7C0B6] bg-[#FAF7F2] text-[#161214] hover:bg-[#F6ECF0]'
                    }`}
                  >
                    <Heart className={`w-4 h-4 ${wishlisted ? 'fill-[#B91C1C]' : ''}`} />
                  </button>
                </div>

                <Link
                  to={
                    activeShade?.id
                      ? `/product/${product.slug}?shade=${encodeURIComponent(activeShade.id)}`
                      : `/product/${product.slug}`
                  }
                  onClick={closeQuickView}
                  className="inline-flex items-center justify-center gap-1.5 w-full text-xs font-semibold text-[#7A233E] hover:text-[#161214] pt-1 transition-colors"
                >
                  <span>{t.product.viewFullDetails}</span>
                  <ArrowRight className="w-3.5 h-3.5 rtl:rotate-180" />
                </Link>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
