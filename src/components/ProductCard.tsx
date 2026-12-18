import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, Eye, Heart, ShoppingBag, Sparkles, Star } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { useStore } from '../context/StoreContext';
import { Product } from '../types';
import { getResponsiveSrcSet, getSmallImageUrl } from '../utils/imageUtils';

interface ProductCardProps {
  product: Product;
}

export const ProductCard: React.FC<ProductCardProps> = ({ product }) => {
  const { language, t, formatPrice } = useLanguage();
  const { addToCart, toggleWishlist, isInWishlist, openQuickView, showToast } = useStore();

  const [selectedShadeId, setSelectedShadeId] = useState(product.shades[0]?.id || '');
  const [fallbackToDefault, setFallbackToDefault] = useState(false);
  const [imgError, setImgError] = useState(false);
  const [justAdded, setJustAdded] = useState(false);
  const addedTimerRef = useRef<number | null>(null);

  useEffect(() => {
    setSelectedShadeId(product.shades[0]?.id || '');
    setFallbackToDefault(false);
    setImgError(false);
    setJustAdded(false);
  }, [product.id]);

  useEffect(() => {
    return () => {
      if (addedTimerRef.current !== null) {
        window.clearTimeout(addedTimerRef.current);
      }
    };
  }, []);

  const wishlisted = isInWishlist(product.id);
  const activeShade = product.shades.find((s) => s.id === selectedShadeId) || product.shades[0];
  const displayImage = fallbackToDefault
    ? product.images[0]
    : activeShade?.image || product.images[0];
  const productUrl = activeShade?.id
    ? `/product/${product.slug}?shade=${encodeURIComponent(activeShade.id)}`
    : `/product/${product.slug}`;
  const hasShadeImages = product.shades.some((s) => Boolean(s.image));
  const discountPct = product.originalPrice
    ? Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100)
    : 0;

  const badgeText =
    discountPct > 0
      ? `-${discountPct}%`
      : product.isBestSeller
      ? t.nav.bestSellers
      : product.isNewArrival
      ? t.nav.newArrivals
      : null;

  const handleAdd = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    addToCart(product.id, activeShade?.id, 1, true);
    setJustAdded(true);
    showToast(`${product.name[language]} — ${t.product.addedToBag}`);
    if (addedTimerRef.current !== null) {
      window.clearTimeout(addedTimerRef.current);
    }
    addedTimerRef.current = window.setTimeout(() => {
      setJustAdded(false);
      addedTimerRef.current = null;
    }, 1400);
  };

  const handleWishlist = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    toggleWishlist(product.id);
  };

  const handleQuickView = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    openQuickView(product.id, activeShade?.id);
  };

  const handleSelectShade = (e: React.MouseEvent, shadeId: string) => {
    e.preventDefault();
    e.stopPropagation();
    setSelectedShadeId(shadeId);
    setFallbackToDefault(false);
    setImgError(false);
    setJustAdded(false);
  };

  return (
    <article className="group w-full max-w-full min-w-0 flex flex-col rounded-2xl bg-white border border-[#D4CFC7] overflow-hidden transition-all duration-300 hover:-translate-y-0.5 hover:border-[#C9A45C]/80 hover:shadow-[0_20px_40px_-16px_rgba(22,18,20,0.16)]">
      {/* Product Image Area (4:3 uniform aspect) */}
      <div className="relative aspect-[4/3] w-full bg-[#F0EEE9] overflow-hidden">
        <Link to={productUrl} className="block w-full h-full">
          {!imgError && displayImage ? (
            <img
              src={displayImage}
              srcSet={getResponsiveSrcSet(displayImage)}
              sizes="(max-width: 640px) 46vw, (max-width: 1024px) 46vw, 340px"
              width={760}
              height={568}
              alt={`${product.name[language]}${activeShade ? ` — ${activeShade.name[language]}` : ''}`}
              loading="lazy"
              decoding="async"
              referrerPolicy="no-referrer"
              onError={(e) => {
                e.currentTarget.srcset = '';
                if (!fallbackToDefault && product.images[0] && displayImage !== product.images[0]) {
                  setFallbackToDefault(true);
                } else {
                  setImgError(true);
                }
              }}
              className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.04]"
            />
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center bg-gradient-to-br from-[#F6ECF0] to-[#EAE7E0]">
              <Sparkles className="w-7 h-7 text-[#7A233E] mb-2" />
              <span className="font-display text-sm text-[#161214]">{product.name[language]}</span>
            </div>
          )}
        </Link>

        {/* Single high-contrast status tag */}
        {badgeText && (
          <span className="pointer-events-none absolute top-2 sm:top-3 start-2 sm:start-3 text-[10px] sm:text-[11px] font-bold text-[#7A233E] bg-white/95 border border-[#D4CFC7] px-2 sm:px-2.5 py-0.5 sm:py-1 rounded-md shadow-xs">
            {badgeText}
          </span>
        )}

        {/* Top-End Action Buttons: Wishlist & Quick View */}
        <div className="absolute top-2 sm:top-3 end-2 sm:end-3 flex flex-col gap-1.5 z-10">
          <button
            type="button"
            onClick={handleWishlist}
            aria-label={wishlisted ? t.product.savedInWishlist : t.product.addToWishlist}
            className="w-9 h-9 rounded-full bg-white/95 border border-[#D4CFC7] flex items-center justify-center text-[#161214] hover:bg-[#F6ECF0] active:scale-90 transition-all cursor-pointer shadow-xs"
          >
            <Heart
              className={`w-4 h-4 transition-colors ${
                wishlisted ? 'fill-[#B91C1C] text-[#B91C1C]' : 'text-[#161214]'
              }`}
            />
          </button>

          <button
            type="button"
            onClick={handleQuickView}
            aria-label={t.product.quickView}
            title={t.product.quickView}
            className="w-9 h-9 rounded-full bg-white/95 border border-[#D4CFC7] flex items-center justify-center text-[#161214] hover:bg-[#FAF7F2] hover:border-[#7A233E] active:scale-90 transition-all sm:opacity-0 sm:group-hover:opacity-100 focus:opacity-100 cursor-pointer shadow-xs"
          >
            <Eye className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Card Body */}
      <div className="p-2.5 min-[375px]:p-3.5 sm:p-5 flex-1 flex flex-col justify-between gap-2.5 sm:gap-4">
        <div className="space-y-1.5 sm:space-y-2">
          {/* Brand & Rating */}
          <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5 text-[10px] min-[375px]:text-[11px] sm:text-xs font-bold">
            <span className="truncate text-[#7A233E] max-w-[65%] uppercase tracking-wider">
              {product.brand}
            </span>
            <span className="inline-flex items-center gap-0.5 sm:gap-1 shrink-0 tabular-nums text-[#161214]">
              <Star className="w-3 h-3 sm:w-3.5 sm:h-3.5 fill-[#C9A45C] text-[#C9A45C]" />
              <span className="font-bold">{product.rating.toFixed(1)}</span>
              <span className="font-semibold text-[#2F2A2C]">({product.reviewCount})</span>
            </span>
          </div>

          <Link to={productUrl} className="block">
            <h3 className="font-display text-[13px] min-[375px]:text-[15px] sm:text-lg font-bold text-[#161214] leading-snug group-hover:text-[#7A233E] transition-colors line-clamp-2">
              {product.name[language]}
            </h3>
          </Link>

          <p className="text-[11px] min-[375px]:text-xs sm:text-[13px] font-medium text-[#2F2A2C] line-clamp-2 leading-snug">
            {product.subtitle[language]}
          </p>

          {/* Skin Type Suitability & Size */}
          <p className="text-[10px] sm:text-[11px] font-semibold text-[#5E463F] truncate">
            {product.allSkinTypesSuitable
              ? t.skinTypes.allSkinTypesBadge
              : product.skinTypes
                  .slice(0, 3)
                  .map((st) => t.skinTypes[st])
                  .join(' · ')}{' '}
            · {product.size}
          </p>

          {/* Shade Swatches */}
          {product.shades.length > 0 && (
            <div className="pt-1 space-y-1.5 sm:space-y-2">
              <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap">
                {product.shades.map((shade) => {
                  const active = shade.id === activeShade?.id;
                  const useCircleSwatch =
                    product.category === 'lipsticks' ||
                    product.category === 'lip-gloss-tints' ||
                    !hasShadeImages ||
                    !shade.image;

                  if (!useCircleSwatch && shade.image) {
                    return (
                      <button
                        key={shade.id}
                        type="button"
                        onClick={(e) => handleSelectShade(e, shade.id)}
                        title={shade.code ? `${shade.code} · ${shade.name[language]}` : shade.name[language]}
                        aria-label={shade.code ? `${shade.code} ${shade.name[language]}` : shade.name[language]}
                        aria-pressed={active}
                        className={`relative w-6 h-6 min-[375px]:w-7 min-[375px]:h-7 sm:w-9 sm:h-9 rounded-lg sm:rounded-xl overflow-hidden border transition-all cursor-pointer shrink-0 ${
                          active
                            ? 'border-[#7A233E] ring-2 ring-[#7A233E]/60 ring-offset-1 ring-offset-white scale-105'
                            : 'border-[#D4CFC7] opacity-85 hover:opacity-100 hover:scale-105'
                        }`}
                      >
                        <img
                          src={getSmallImageUrl(shade.image)}
                          width={36}
                          height={36}
                          alt={shade.name[language]}
                          loading="lazy"
                          decoding="async"
                          className="w-full h-full object-cover"
                        />
                        <span
                          className="absolute inset-x-0 bottom-0 h-1 sm:h-1.5"
                          style={{ backgroundColor: shade.hex }}
                        />
                      </button>
                    );
                  }
                  return (
                    <button
                      key={shade.id}
                      type="button"
                      onClick={(e) => handleSelectShade(e, shade.id)}
                      title={shade.code ? `${shade.code} · ${shade.name[language]}` : shade.name[language]}
                      aria-label={shade.code ? `${shade.code} ${shade.name[language]}` : shade.name[language]}
                      aria-pressed={active}
                      className={`w-7 h-7 sm:w-8 sm:h-8 rounded-full p-0.5 transition-all cursor-pointer shrink-0 ${
                        active
                          ? 'ring-2 ring-[#7A233E] ring-offset-2 ring-offset-white scale-105'
                          : 'hover:scale-110'
                      }`}
                    >
                      <span
                        className="block w-full h-full rounded-full border border-[#161214]/30 shadow-inner"
                        style={{ backgroundColor: shade.hex }}
                      />
                    </button>
                  );
                })}
              </div>
              {activeShade && (
                <p className="text-[11px] sm:text-xs font-bold text-[#161214] truncate flex items-center gap-1.5 sm:gap-2">
                  <span
                    className="inline-block w-2.5 h-2.5 sm:w-3 sm:h-3 rounded-full border border-[#161214]/40 shrink-0"
                    style={{ backgroundColor: activeShade.hex }}
                  />
                  <span className="truncate">
                    {activeShade.code ? `${activeShade.code} · ` : ''}
                    {activeShade.name[language]} · {activeShade.finishLabel[language]}
                  </span>
                </p>
              )}
            </div>
          )}
        </div>

        {/* Bottom Price + Add to Bag Row */}
        <div className="pt-2.5 sm:pt-3 border-t border-[#EAE7E0] flex flex-col min-[440px]:flex-row min-[440px]:items-center justify-between gap-2 sm:gap-3">
          <div className="flex flex-wrap items-baseline gap-1 sm:gap-2 tabular-nums">
            <span className="text-sm sm:text-lg font-extrabold text-[#161214]">
              {formatPrice(product.price)}
            </span>
            {product.originalPrice && (
              <span className="text-[11px] sm:text-xs font-bold text-[#524B4E] line-through">
                {formatPrice(product.originalPrice)}
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={handleAdd}
            className={`w-full min-[440px]:w-auto inline-flex items-center justify-center gap-1.5 rounded-full px-3 sm:px-4 py-2 min-h-[40px] text-[11px] sm:text-xs font-bold active:scale-[0.97] transition-all duration-150 whitespace-nowrap shrink-0 cursor-pointer ${
              justAdded
                ? 'bg-[#7A233E] text-white'
                : 'bg-[#161214] text-white hover:bg-[#7A233E]'
            }`}
          >
            {justAdded ? (
              <>
                <Check className="w-3.5 h-3.5" />
                <span>{t.product.addedToBag}</span>
              </>
            ) : (
              <>
                <ShoppingBag className="w-3.5 h-3.5" />
                <span>{t.product.addToBag}</span>
              </>
            )}
          </button>
        </div>
      </div>
    </article>
  );
};
