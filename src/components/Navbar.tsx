import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Heart, Menu, Search, ShieldCheck, ShoppingBag, X } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { useStore } from '../context/StoreContext';
import { smoothScrollToTarget } from '../utils/smoothScroll';
import { getCachedAdminSession } from '../utils/adminApi';
import { LanguageSwitcher } from './LanguageSwitcher';

const prefetchAdminRoute = () => {
  void import('../pages/AdminLoginPage');
};

export const Navbar: React.FC = () => {
  const { language, t } = useLanguage();
  const { cartCount, wishlist, openCartDrawer, openSearch } = useStore();
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const navigate = useNavigate();
  const { pathname } = useLocation();

  const isHomePage = pathname === '/';
  const isHomeHeroTop = isHomePage && !scrolled;

  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 28);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (!menuOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [menuOpen]);

  const handleDrawerNavigate = (to: string) => {
    setMenuOpen(false);
    if (to.startsWith('/#')) {
      const targetId = `#${to.slice(2)}`;
      if (pathname === '/') {
        smoothScrollToTarget(targetId, 'top 84px');
        return;
      }
      navigate('/');
      setTimeout(() => {
        smoothScrollToTarget(targetId, 'top 84px');
      }, 180);
      return;
    }
    navigate(to);
  };

  const iconBtnClass = isHomeHeroTop
    ? 'relative min-w-[44px] min-h-[44px] p-2 rounded-full text-[#FAF7F2] hover:text-[#E8C57B] hover:bg-white/10 active:scale-95 active:bg-white/15 transition-all duration-200 flex items-center justify-center cursor-pointer focus-visible:outline-2 focus-visible:outline-[#E8C57B]'
    : 'relative min-w-[44px] min-h-[44px] p-2 rounded-full text-[#161214] hover:text-[#7A233E] hover:bg-[#F6ECF0] active:scale-95 active:bg-[#F6ECF0] transition-all duration-200 flex items-center justify-center cursor-pointer focus-visible:outline-2 focus-visible:outline-[#7A233E]';

  return (
    <header
      className={`fixed top-0 inset-x-0 z-40 transition-all duration-300 ${
        isHomeHeroTop
          ? 'bg-transparent pt-2 sm:pt-4'
          : 'glass-compact shadow-[0_10px_30px_-14px_rgba(22,18,20,0.12)]'
      }`}
    >
      <div
        className={`max-w-[1440px] mx-auto flex items-center justify-between gap-3 transition-all duration-300 ${
          isHomeHeroTop
            ? 'px-4 sm:px-10 lg:px-14 h-[52px] sm:h-16'
            : 'px-3.5 sm:px-8 lg:px-12 h-[54px] sm:h-16'
        }`}
      >
        {/* Top-Left: Existing Brand Logo */}
        <Link
          to="/"
          className={`font-display text-lg min-[375px]:text-xl sm:text-2xl font-semibold whitespace-nowrap shrink-0 tracking-tight transition-colors duration-300 py-1 focus-visible:outline-2 ${
            isHomeHeroTop
              ? 'text-[#FAF7F2] hover:text-[#E8C57B] drop-shadow-[0_1px_10px_rgba(22,18,20,0.65)] focus-visible:outline-[#E8C57B]'
              : 'text-[#161214] hover:text-[#7A233E] focus-visible:outline-[#7A233E]'
          }`}
        >
          {t.brandName}
        </Link>

        {/* Top-Right: Admin Panel, Search Icon, Bag Icon with Live Count, Hamburger Menu */}
        <div className="flex items-center gap-0.5 sm:gap-1.5 shrink-0">
          <Link
            to={getCachedAdminSession()?.authenticated ? '/admin' : '/admin/login'}
            onMouseEnter={prefetchAdminRoute}
            onFocus={prefetchAdminRoute}
            onTouchStart={prefetchAdminRoute}
            aria-label={language === 'ur' ? 'ایڈمن پینل' : 'Admin Panel'}
            title={language === 'ur' ? 'ایڈمن پینل' : 'Admin Panel'}
            className={`min-h-[40px] sm:min-h-[38px] px-2.5 sm:px-3.5 py-1.5 rounded-full text-xs font-semibold flex items-center gap-1.5 transition-all duration-200 whitespace-nowrap shrink-0 focus-visible:outline-2 ${
              isHomeHeroTop
                ? 'border border-white/35 bg-white/10 text-[#FAF7F2] hover:bg-white/20 hover:border-[#E8C57B] hover:text-[#E8C57B] backdrop-blur-xs focus-visible:outline-[#E8C57B]'
                : 'border border-[#D4CFC7] bg-white/85 text-[#161214] hover:border-[#7A233E] hover:bg-[#F6ECF0] hover:text-[#7A233E] focus-visible:outline-[#7A233E]'
            }`}
          >
            <ShieldCheck className="w-[16px] h-[16px] stroke-[1.9] shrink-0" />
            <span className="hidden sm:inline">
              {language === 'ur' ? 'ایڈمن پینل' : 'Admin Panel'}
            </span>
          </Link>

          <button
            type="button"
            onClick={openSearch}
            aria-label={t.nav.searchButton}
            className={iconBtnClass}
          >
            <Search className="w-[19px] h-[19px] sm:w-5 sm:h-5 stroke-[1.75]" />
          </button>

          <button
            type="button"
            onClick={openCartDrawer}
            aria-label={`${t.nav.bag} (${cartCount})`}
            className={iconBtnClass}
          >
            <ShoppingBag className="w-[19px] h-[19px] sm:w-5 sm:h-5 stroke-[1.75]" />
            {cartCount > 0 && (
              <span
                className={`absolute top-1 end-1 min-w-[17px] h-[17px] px-1 rounded-full text-[10px] font-bold flex items-center justify-center tabular-nums transition-colors ${
                  isHomeHeroTop
                    ? 'bg-[#E8C57B] text-[#161214]'
                    : 'bg-[#7A233E] text-white'
                }`}
              >
                {cartCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setMenuOpen(true)}
            aria-label="Open navigation menu"
            aria-expanded={menuOpen}
            className={iconBtnClass}
          >
            <Menu className="w-[21px] h-[21px] sm:w-[22px] sm:h-[22px] stroke-[1.75]" />
          </button>
        </div>
      </div>

      {/* Slide-Over Atelier Navigation Drawer (Desktop, Tablet & Mobile) */}
      {menuOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Site Navigation"
          className="fixed inset-0 z-50 flex justify-end"
        >
          <div
            className="fixed inset-0 bg-[#161214]/45 backdrop-blur-xs transition-opacity"
            onClick={() => setMenuOpen(false)}
          />
          <div className="relative w-80 sm:w-96 max-w-[88vw] bg-[#FAF7F2] h-full shadow-2xl flex flex-col justify-between p-6 z-10 border-s border-[#D4CFC7] overflow-y-auto">
            <div>
              <div className="flex items-center justify-between pb-5 border-b border-[#D4CFC7]">
                <span className="font-display text-2xl font-semibold text-[#161214]">
                  {t.brandName}
                </span>
                <button
                  type="button"
                  onClick={() => setMenuOpen(false)}
                  aria-label="Close navigation menu"
                  className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-full hover:bg-[#F6ECF0] text-[#161214] transition-colors cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <nav aria-label="Atelier Menu" className="mt-5 flex flex-col gap-1">
                {[
                  { to: '/', label: t.nav.home },
                  { to: '/shop', label: t.nav.shop },
                  { to: '/shop?category=makeup', label: `· ${t.categories.makeup}` },
                  { to: '/shop?category=skincare', label: `· ${t.categories.skincare}` },
                  { to: '/shop?sort=newest', label: t.nav.newArrivals },
                  { to: '/shop?sort=popular', label: t.nav.bestSellers },
                  { to: '/#beauty-quiz', label: t.nav.beautyQuiz },
                  { to: '/#noore-edit', label: t.nav.beautyEdit },
                  { to: '/about', label: `${t.hero.navCards.journalTitle} · ${t.nav.about}` },
                  { to: '/loyalty', label: `${t.hero.navCards.profileTitle} · ${t.nav.loyalty}` },
                  { to: '/contact', label: t.nav.contact },
                ].map((item) => {
                  const isActive = pathname === item.to;
                  return (
                    <button
                      key={item.to}
                      type="button"
                      onClick={() => handleDrawerNavigate(item.to)}
                      className={`text-start py-2.5 px-3.5 rounded-xl text-sm font-semibold transition-colors cursor-pointer ${
                        isActive
                          ? 'bg-[#F6ECF0] text-[#7A233E]'
                          : 'text-[#161214] hover:bg-[#F6ECF0] hover:text-[#7A233E]'
                      }`}
                    >
                      {item.label}
                    </button>
                  );
                })}

                <div className="my-2 border-t border-[#E0DCD3]" />

                <button
                  type="button"
                  onClick={() => handleDrawerNavigate('/wishlist')}
                  className="text-start py-2.5 px-3.5 rounded-xl text-sm font-semibold text-[#161214] hover:bg-[#F6ECF0] hover:text-[#7A233E] flex items-center justify-between transition-colors cursor-pointer"
                >
                  <span className="inline-flex items-center gap-2">
                    <Heart className="w-4 h-4 text-[#7A233E]" />
                    <span>{t.nav.wishlist}</span>
                  </span>
                  <span className="text-xs text-[#524B4E] tabular-nums">({wishlist.length})</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    openCartDrawer();
                  }}
                  className="text-start py-2.5 px-3.5 rounded-xl text-sm font-semibold text-[#161214] hover:bg-[#F6ECF0] hover:text-[#7A233E] flex items-center justify-between transition-colors cursor-pointer"
                >
                  <span className="inline-flex items-center gap-2">
                    <ShoppingBag className="w-4 h-4 text-[#7A233E]" />
                    <span>{t.nav.bag}</span>
                  </span>
                  <span className="text-xs text-[#524B4E] tabular-nums">({cartCount})</span>
                </button>

                <button
                  type="button"
                  onMouseEnter={prefetchAdminRoute}
                  onFocus={prefetchAdminRoute}
                  onClick={() =>
                    handleDrawerNavigate(
                      getCachedAdminSession()?.authenticated ? '/admin' : '/admin/login'
                    )
                  }
                  className="mt-1 text-start py-2.5 px-3.5 rounded-xl text-sm font-semibold text-[#161214] border border-[#D4CFC7] bg-white hover:bg-[#F6ECF0] hover:border-[#7A233E] hover:text-[#7A233E] flex items-center gap-2 transition-colors cursor-pointer"
                >
                  <ShieldCheck className="w-4 h-4 text-[#7A233E]" />
                  <span>{language === 'ur' ? 'ایڈمن پینل' : 'Admin Panel'}</span>
                </button>
              </nav>
            </div>

            <div className="pt-5 mt-6 border-t border-[#D4CFC7] space-y-3">
              <div className="flex items-center justify-between gap-3">
                <LanguageSwitcher compact />
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    openSearch();
                  }}
                  className="inline-flex items-center gap-2 text-xs font-semibold text-[#161214] px-4 py-2 rounded-full border border-[#B8B1A7] bg-white hover:bg-[#F6ECF0] hover:border-[#7A233E] transition-colors cursor-pointer"
                >
                  <Search className="w-3.5 h-3.5" />
                  <span>{t.nav.searchButton}</span>
                </button>
              </div>
              <p className="text-[11px] text-[#524B4E] leading-relaxed">
                {language === 'ur'
                  ? '۳,۵۰۰ روپے سے زائد پر مفت ڈیلیوری · کوڈ: NOORE15'
                  : 'Complimentary shipping over PKR 3,500 · Code: NOORE15'}
              </p>
            </div>
          </div>
        </div>
      )}
    </header>
  );
};
