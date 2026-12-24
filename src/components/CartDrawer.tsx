import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { Minus, Plus, ShoppingBag, Sparkles, Trash2, Truck, X } from 'lucide-react';
import { useCatalog } from '../context/CatalogContext';
import { useLanguage } from '../context/LanguageContext';
import { useStore } from '../context/StoreContext';
import { getSmallImageUrl } from '../utils/imageUtils';

export const CartDrawer: React.FC = () => {
  const { products } = useCatalog();
  const { language, t, formatPrice } = useLanguage();
  const {
    detailedCart,
    cartCount,
    isCartDrawerOpen,
    closeCartDrawer,
    addToCart,
    updateQuantity,
    removeFromCart,
    subtotal,
    discountAmount,
    loyaltyDiscountAmount,
    activeLoyaltyReward,
    removeActiveLoyaltyReward,
    shippingCost,
    freeShippingThreshold,
    total,
    couponCode,
    applyCoupon,
    clearCoupon,
    showToast,
  } = useStore();

  const [couponInput, setCouponInput] = useState('');
  const [couponFeedback, setCouponFeedback] = useState<'ok' | 'err' | null>(null);
  const navigate = useNavigate();

  useEffect(() => {
    if (!isCartDrawerOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeCartDrawer();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [closeCartDrawer, isCartDrawerOpen]);

  const inCartProductIds = useMemo(
    () => new Set(detailedCart.map((item) => item.product.id)),
    [detailedCart]
  );

  const recommendedForDrawer = useMemo(() => {
    return products
      .filter((p) => !inCartProductIds.has(p.id) && (p.isBestSeller || p.isNewArrival))
      .slice(0, 3);
  }, [inCartProductIds, products]);

  const discountedSubtotal = Math.max(0, subtotal - discountAmount - loyaltyDiscountAmount);
  const remainingForFreeShipping = Math.max(0, freeShippingThreshold - discountedSubtotal);
  const shippingProgress =
    freeShippingThreshold === 0
      ? 100
      : Math.min(100, Math.round((discountedSubtotal / freeShippingThreshold) * 100));

  const handleApplyCoupon = (e: React.FormEvent) => {
    e.preventDefault();
    if (!couponInput.trim()) return;
    const valid = applyCoupon(couponInput);
    setCouponFeedback(valid ? 'ok' : 'err');
    if (valid) setCouponInput('');
  };

  const goTo = (path: string) => {
    closeCartDrawer();
    navigate(path);
  };

  return (
    <AnimatePresence>
      {isCartDrawerOpen && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label={t.cart.drawerTitle}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-50 flex justify-end"
        >
          <div
            className="fixed inset-0 bg-[#161214]/45 backdrop-blur-xs"
            onClick={closeCartDrawer}
          />
          <motion.aside
            initial={{ x: language === 'ur' ? '-100%' : '100%' }}
            animate={{ x: 0 }}
            exit={{ x: language === 'ur' ? '-100%' : '100%' }}
            transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
            className="relative w-full max-w-md bg-[#FAF7F2] h-full shadow-2xl flex flex-col z-10 border-s border-[#D4CFC7]"
          >
            {/* Header */}
            <div className="px-4 sm:px-6 py-4 bg-white border-b border-[#D4CFC7] flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <ShoppingBag className="w-5 h-5 text-[#7A233E]" />
                <h2 className="font-display text-lg sm:text-xl font-semibold text-[#161214]">
                  {t.cart.drawerTitle}
                </h2>
                {cartCount > 0 && (
                  <span
                    data-testid="cart-drawer-count"
                    className="inline-flex items-center justify-center min-w-[22px] h-[22px] px-1.5 rounded-full bg-[#F6ECF0] border border-[#D4CFC7] text-[11px] font-bold text-[#7A233E] tabular-nums"
                  >
                    {cartCount}
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={closeCartDrawer}
                aria-label="Close bag"
                className="p-2 rounded-full hover:bg-[#F6ECF0] text-[#161214] transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Free Shipping Progress Meter */}
            {detailedCart.length > 0 && (
              <div className="px-4 sm:px-6 py-3 bg-[#F6ECF0]/85 border-b border-[#D4CFC7] space-y-2">
                <div className="flex items-center gap-2 text-xs font-semibold text-[#161214]">
                  <Truck className="w-4 h-4 text-[#7A233E] shrink-0" />
                  <span>
                    {remainingForFreeShipping === 0
                      ? t.cart.freeShippingThreshold
                      : t.cart.awayFromFreeShipping.replace(
                          '{amount}',
                          formatPrice(remainingForFreeShipping)
                        )}
                  </span>
                </div>
                <div className="h-1.5 w-full rounded-full bg-white border border-[#D4CFC7]/60 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#7A233E] to-[#C9A45C] transition-all duration-300"
                    style={{ width: `${shippingProgress}%` }}
                  />
                </div>
              </div>
            )}

            {/* Body */}
            {detailedCart.length === 0 ? (
              <div className="flex-1 flex flex-col items-center justify-center p-6 sm:p-8 text-center">
                <div className="w-16 h-16 rounded-full bg-white border border-[#D4CFC7] flex items-center justify-center mb-4">
                  <ShoppingBag className="w-7 h-7 text-[#7A233E]" />
                </div>
                <h3 className="font-display text-xl font-semibold text-[#161214] mb-2">
                  {t.cart.emptyTitle}
                </h3>
                <p className="text-sm text-[#2F2A2C] mb-6 max-w-xs">{t.cart.emptyBody}</p>
                <button
                  type="button"
                  onClick={() => goTo('/shop')}
                  className="rounded-full bg-[#161214] text-white px-6 py-3 text-xs font-semibold hover:bg-[#2E2528] transition-colors cursor-pointer"
                >
                  {t.cart.continueShopping}
                </button>
              </div>
            ) : (
              <>
                <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-4 space-y-3.5">
                  {detailedCart.map(({ product, shade, quantity }) => (
                    <div
                      key={`${product.id}-${shade.id}`}
                      className="flex gap-3 sm:gap-4 p-3 sm:p-3.5 rounded-2xl bg-white border border-[#D4CFC7]"
                    >
                      <img
                        src={getSmallImageUrl(shade.image || product.images[0])}
                        width={80}
                        height={80}
                        alt={`${product.name[language]} — ${shade.name[language]}`}
                        loading="lazy"
                        decoding="async"
                        referrerPolicy="no-referrer"
                        onError={(e) => {
                          const fb = getSmallImageUrl(product.images[0]);
                          if (fb && e.currentTarget.src !== fb) e.currentTarget.src = fb;
                        }}
                        className="w-16 h-16 sm:w-20 sm:h-20 rounded-xl object-cover shrink-0 bg-[#F0EEE9]"
                      />
                      <div className="flex-1 min-w-0 flex flex-col justify-between">
                        <div>
                          <div className="flex items-start justify-between gap-2">
                            <button
                              type="button"
                              onClick={() =>
                                goTo(`/product/${product.slug}?shade=${encodeURIComponent(shade.id)}`)
                              }
                              className="text-start font-display text-sm font-semibold text-[#161214] hover:text-[#7A233E] line-clamp-2 cursor-pointer"
                            >
                              {product.name[language]}
                            </button>
                            <span className="text-sm font-bold text-[#161214] tabular-nums shrink-0">
                              {formatPrice(product.price * quantity)}
                            </span>
                          </div>
                          <div className="flex items-center gap-1.5 mt-1">
                            <span
                              className="w-3 h-3 rounded-full border border-[#161214]/35 shrink-0"
                              style={{ backgroundColor: shade.hex }}
                            />
                            <span className="text-xs font-bold text-[#161214] truncate">
                              {shade.code ? `${shade.code} · ` : ''}
                              {shade.name[language]}
                            </span>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-2 mt-3">
                          <div className="inline-flex items-center rounded-full border border-[#C7C0B6] bg-[#FAF7F2]">
                            <button
                              type="button"
                              onClick={() => updateQuantity(product.id, shade.id, quantity - 1)}
                              aria-label="Decrease quantity"
                              className="min-w-[32px] min-h-[32px] p-1.5 flex items-center justify-center text-[#161214] hover:text-[#7A233E] cursor-pointer"
                            >
                              <Minus className="w-3 h-3" />
                            </button>
                            <span className="px-2.5 text-xs font-bold tabular-nums text-[#161214]">
                              {quantity}
                            </span>
                            <button
                              type="button"
                              onClick={() => updateQuantity(product.id, shade.id, quantity + 1)}
                              aria-label="Increase quantity"
                              className="min-w-[32px] min-h-[32px] p-1.5 flex items-center justify-center text-[#161214] hover:text-[#7A233E] cursor-pointer"
                            >
                              <Plus className="w-3 h-3" />
                            </button>
                          </div>

                          <button
                            type="button"
                            data-testid={`drawer-remove-${product.id}-${shade.id}`}
                            onClick={(e) => {
                              e.stopPropagation();
                              removeFromCart(product.id, shade.id);
                              showToast(`${product.name[language]} — ${t.cart.remove}`);
                            }}
                            aria-label={`${t.cart.remove} ${product.name[language]}`}
                            className="inline-flex items-center gap-1 min-h-[34px] px-2.5 py-1 rounded-full border border-[#E5E0D8] bg-[#FAF7F2] text-xs font-semibold text-[#524B4E] hover:text-[#B91C1C] hover:border-[#B91C1C]/40 hover:bg-[#FEF2F2] transition-colors cursor-pointer shrink-0"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>{t.cart.remove}</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}

                  {/* Recommended Upsells Inside Drawer */}
                  {recommendedForDrawer.length > 0 && (
                    <div className="pt-3 border-t border-[#E0DCD3] space-y-2.5">
                      <p className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#7A233E]">
                        <Sparkles className="w-3.5 h-3.5 text-[#C9A45C]" />
                        <span>{t.cart.recommendedHeading}</span>
                      </p>
                      <div className="space-y-2">
                        {recommendedForDrawer.map((rec) => (
                          <div
                            key={rec.id}
                            className="flex items-center gap-3 p-2.5 rounded-xl bg-white border border-[#E0DCD3]"
                          >
                            <img
                              src={getSmallImageUrl(rec.images[0])}
                              width={44}
                              height={44}
                              alt={rec.name[language]}
                              loading="lazy"
                              decoding="async"
                              className="w-11 h-11 rounded-lg object-cover bg-[#F0EEE9] shrink-0"
                            />
                            <div className="flex-1 min-w-0">
                              <button
                                type="button"
                                onClick={() => goTo(`/product/${rec.slug}`)}
                                className="text-xs font-bold text-[#161214] hover:text-[#7A233E] truncate block w-full text-start cursor-pointer"
                              >
                                {rec.name[language]}
                              </button>
                              <span className="text-[11px] font-semibold text-[#524B4E] tabular-nums">
                                {formatPrice(rec.price)}
                              </span>
                            </div>
                            <button
                              type="button"
                              onClick={() => {
                                addToCart(rec.id, rec.shades[0]?.id, 1, true);
                                showToast(`${rec.name[language]} — ${t.product.addedToBag}`);
                              }}
                              className="rounded-full border border-[#161214] bg-[#FAF7F2] px-3 py-1 text-[11px] font-bold text-[#161214] hover:bg-[#161214] hover:text-white transition-colors shrink-0 cursor-pointer"
                            >
                              + {t.product.addToBag}
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                {/* Footer Totals & Coupon */}
                <div className="border-t border-[#D4CFC7] bg-white px-4 sm:px-6 py-4 space-y-3.5">
                  <form onSubmit={handleApplyCoupon} className="space-y-1.5">
                    <div className="flex gap-2">
                      <input
                        type="text"
                        aria-label={t.cart.couponPlaceholder}
                        value={couponInput}
                        onChange={(e) => {
                          setCouponInput(e.target.value);
                          setCouponFeedback(null);
                        }}
                        placeholder={t.cart.couponPlaceholder}
                        className="flex-1 min-w-0 rounded-full border border-[#C7C0B6] bg-[#FAF7F2] px-4 py-2 text-base sm:text-xs text-[#161214] placeholder:text-[#524B4E] focus:outline-none focus:border-[#7A233E]"
                      />
                      <button
                        type="submit"
                        className="rounded-full border border-[#161214] px-4 py-2 text-xs font-semibold text-[#161214] hover:bg-[#F6ECF0] transition-colors cursor-pointer whitespace-nowrap shrink-0"
                      >
                        {t.cart.applyCoupon}
                      </button>
                    </div>
                    {couponCode && (
                      <div className="flex items-center justify-between text-xs text-[#2F2A2C]">
                        <span>
                          {t.cart.couponApplied}: <strong className="text-[#161214]">{couponCode}</strong>
                        </span>
                        <button
                          type="button"
                          onClick={clearCoupon}
                          className="text-[#B91C1C] font-semibold underline cursor-pointer"
                        >
                          {t.cart.remove}
                        </button>
                      </div>
                    )}
                    {couponFeedback === 'err' && (
                      <p className="text-xs font-medium text-[#B91C1C]">{t.cart.couponInvalid}</p>
                    )}
                  </form>

                  <div className="space-y-1.5 text-sm">
                    <div className="flex justify-between text-[#2F2A2C]">
                      <span>{t.cart.subtotal}</span>
                      <span className="tabular-nums font-medium">{formatPrice(subtotal)}</span>
                    </div>
                    {discountAmount > 0 && (
                      <div className="flex justify-between text-[#7A233E] font-medium">
                        <span>{t.cart.discount}</span>
                        <span className="tabular-nums">-{formatPrice(discountAmount)}</span>
                      </div>
                    )}
                    {loyaltyDiscountAmount > 0 && activeLoyaltyReward && (
                      <div className="flex items-center justify-between text-[#7A233E] font-medium">
                        <span className="flex items-center gap-2">
                          <span>{t.loyalty.activeRewardLabel}</span>
                          <button
                            type="button"
                            onClick={removeActiveLoyaltyReward}
                            className="text-[11px] text-[#B91C1C] underline cursor-pointer"
                          >
                            {t.cart.remove}
                          </button>
                        </span>
                        <span className="tabular-nums">-{formatPrice(loyaltyDiscountAmount)}</span>
                      </div>
                    )}
                    <div className="flex justify-between text-[#2F2A2C]">
                      <span>{t.cart.shipping}</span>
                      <span className="tabular-nums font-medium">
                        {shippingCost === 0 ? t.cart.freeShipping : formatPrice(shippingCost)}
                      </span>
                    </div>
                    <div className="flex justify-between text-base font-bold text-[#161214] pt-2 border-t border-[#D4CFC7]">
                      <span>{t.cart.total}</span>
                      <span className="tabular-nums">{formatPrice(total)}</span>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 min-[360px]:grid-cols-2 gap-2.5 pt-1">
                    <button
                      type="button"
                      onClick={() => goTo('/cart')}
                      className="rounded-full border border-[#161214] py-3 px-3 text-xs font-semibold text-[#161214] hover:bg-[#F6ECF0] transition-colors cursor-pointer"
                    >
                      {t.cart.viewFullCart}
                    </button>
                    <button
                      type="button"
                      onClick={() => goTo('/checkout')}
                      className="rounded-full bg-[#161214] text-white py-3 px-3 text-xs font-semibold hover:bg-[#7A233E] transition-colors cursor-pointer"
                    >
                      {t.cart.checkoutCta}
                    </button>
                  </div>
                </div>
              </>
            )}
          </motion.aside>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
