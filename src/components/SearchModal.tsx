import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowRight, Search, Sparkles, X } from 'lucide-react';
import { useCatalog } from '../context/CatalogContext';
import { useLanguage } from '../context/LanguageContext';
import { useStore } from '../context/StoreContext';
import { getSmallImageUrl } from '../utils/imageUtils';

export const SearchModal: React.FC = () => {
  const { products } = useCatalog();
  const { language, t, formatPrice } = useLanguage();
  const { isSearchOpen, closeSearch } = useStore();
  const [query, setQuery] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    if (!isSearchOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeSearch();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [closeSearch, isSearchOpen]);

  const matches = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return products.slice(0, 6);
    return products.filter(
      (p) =>
        p.name.en.toLowerCase().includes(q) ||
        p.name.ur.includes(q) ||
        p.brand.toLowerCase().includes(q) ||
        p.subtitle.en.toLowerCase().includes(q) ||
        p.subtitle.ur.includes(q) ||
        p.ingredients.en.toLowerCase().includes(q) ||
        (t.categories[p.category] || p.category).toLowerCase().includes(q) ||
        p.skinTypes.some(
          (st) =>
            st.includes(q) ||
            t.skinTypes[st].toLowerCase().includes(q)
        ) ||
        (p.allSkinTypesSuitable && t.skinTypes.allSkinTypesBadge.toLowerCase().includes(q)) ||
        p.shades.some(
          (s) =>
            (s.code && s.code.toLowerCase().includes(q)) ||
            s.name.en.toLowerCase().includes(q) ||
            s.name.ur.includes(q) ||
            s.finish.toLowerCase().includes(q)
        )
    );
  }, [products, query, t.categories, t.skinTypes]);

  const handleSelect = (path: string) => {
    closeSearch();
    setQuery('');
    navigate(path);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    handleSelect(`/shop?q=${encodeURIComponent(query.trim())}`);
  };

  const quickTags = [
    { label: t.skinTypes.dry, q: 'dry' },
    { label: t.skinTypes.oily, q: 'oily' },
    { label: t.skinTypes.sensitive, q: 'sensitive' },
    { label: t.categories.lipsticks, q: 'lipstick' },
    { label: t.categories['face-serums'], q: 'serum' },
    { label: t.categories.sunscreens, q: 'spf' },
  ];

  return (
    <AnimatePresence>
      {isSearchOpen && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label={t.nav.searchButton}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-50 flex items-start justify-center pt-12 sm:pt-20 px-3 sm:px-4"
        >
          <div
            className="fixed inset-0 bg-[#161214]/50 backdrop-blur-xs"
            onClick={closeSearch}
          />
          <motion.div
            initial={{ opacity: 0, y: -12, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10, scale: 0.98 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className="relative z-10 w-full max-w-2xl rounded-2xl sm:rounded-3xl bg-white border border-[#D4CFC7] shadow-2xl overflow-hidden"
          >
            <form
              onSubmit={handleSubmit}
              className="flex items-center gap-2.5 sm:gap-3 px-4 sm:px-6 py-3.5 sm:py-4 border-b border-[#D4CFC7]"
            >
              <Search className="w-5 h-5 text-[#7A233E] shrink-0" />
              <input
                type="text"
                autoFocus
                aria-label={t.nav.searchPlaceholder}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t.nav.searchPlaceholder}
                className="flex-1 min-w-0 bg-transparent text-base text-[#161214] placeholder:text-[#524B4E] focus:outline-none"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  className="text-xs font-semibold text-[#7A233E] hover:underline cursor-pointer"
                >
                  {language === 'ur' ? 'صاف کریں' : 'Clear'}
                </button>
              )}
              <button
                type="button"
                onClick={closeSearch}
                aria-label="Close search"
                className="p-2 rounded-full hover:bg-[#F6ECF0] text-[#161214] cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </form>

            {/* Quick Suggestion Shortcuts */}
            <div className="px-4 sm:px-6 py-2.5 bg-[#FAF7F2] border-b border-[#EAE7E0] flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#7A233E]">
                <Sparkles className="w-3 h-3" />
                <span>{language === 'ur' ? 'فوری تلاش:' : 'Popular:'}</span>
              </span>
              {quickTags.map((tag) => (
                <button
                  key={tag.q}
                  type="button"
                  onClick={() => setQuery(tag.q)}
                  className="px-2.5 py-1 rounded-full bg-white border border-[#D4CFC7] text-[11px] font-semibold text-[#161214] hover:border-[#7A233E] hover:text-[#7A233E] transition-colors cursor-pointer"
                >
                  {tag.label}
                </button>
              ))}
            </div>

            <div className="p-3.5 sm:p-5 max-h-[60vh] overflow-y-auto space-y-2">
              {matches.length === 0 ? (
                <p className="text-sm text-[#2F2A2C] text-center py-8">{t.shop.emptyTitle}</p>
              ) : (
                matches.map((product) => (
                  <button
                    key={product.id}
                    type="button"
                    onClick={() => handleSelect(`/product/${product.slug}`)}
                    className="w-full flex items-center gap-3 sm:gap-4 p-2.5 rounded-2xl hover:bg-[#F6ECF0] transition-colors text-start cursor-pointer"
                  >
                    <img
                      src={getSmallImageUrl(product.images[0])}
                      width={56}
                      height={56}
                      alt={product.name[language]}
                      loading="lazy"
                      decoding="async"
                      className="w-12 h-12 sm:w-14 sm:h-14 rounded-xl object-cover bg-[#F0EEE9] shrink-0"
                    />
                    <div className="flex-1 min-w-0">
                      <p className="font-display text-sm font-bold text-[#161214] truncate">
                        {product.name[language]}
                      </p>
                      <p className="text-xs font-bold text-[#161214] truncate">
                        {t.categories[product.category]} · {formatPrice(product.price)}
                      </p>
                    </div>
                    <ArrowRight className="w-4 h-4 text-[#7A233E] rtl:rotate-180 shrink-0" />
                  </button>
                ))
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
