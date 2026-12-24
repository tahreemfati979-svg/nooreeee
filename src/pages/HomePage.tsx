import React, { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Check, Gift, Sparkles, Star } from 'lucide-react';
import { IMAGES } from '../data/products';
import { useCatalog } from '../context/CatalogContext';
import { useLanguage } from '../context/LanguageContext';
import { useStore } from '../context/StoreContext';
import { DeferredSection } from '../components/DeferredSection';
import { ProductCard } from '../components/ProductCard';
import { SkinType } from '../types';
import { useSplitTextReveal } from '../utils/useSplitTextReveal';
import { registerScrollTriggerInstance, smoothScrollToTarget } from '../utils/smoothScroll';

import { getResponsiveSrcSet, getSmallImageUrl } from '../utils/imageUtils';
import heroGlowImg from '../assets/images/hero_skincare_model_glow_1796208078109.webp';
import heroGlowImgSm from '../assets/images/hero_skincare_model_glow_1796208078109-sm.webp';

const LayeredProductGrid = lazy(() =>
  import('../components/LayeredProductGrid').then((m) => ({ default: m.LayeredProductGrid }))
);
const ScrollWaveDivider = lazy(() =>
  import('../components/ShapeOverlaysWave').then((m) => ({ default: m.ScrollWaveDivider }))
);
const BeautyFinderQuiz = lazy(() =>
  import('../components/BeautyFinderQuiz').then((m) => ({ default: m.BeautyFinderQuiz }))
);
const BrandCampaignVideo = lazy(() =>
  import('../components/BrandCampaignVideo').then((m) => ({ default: m.BrandCampaignVideo }))
);
const LipShadeStudio = lazy(() =>
  import('../components/LipShadeStudio').then((m) => ({ default: m.LipShadeStudio }))
);

type CuratedTab = 'best' | 'new' | 'trending' | 'skincare' | 'favorites' | 'offers';
type HeroSplitMode = 'chars' | 'words' | 'lines';

interface ScrollCapsuleTrackProps {
  idSuffix: string;
  knobRef: React.RefObject<SVGRectElement | null>;
  className?: string;
}

const ScrollCapsuleTrack: React.FC<ScrollCapsuleTrackProps> = ({
  idSuffix,
  knobRef,
  className = 'w-14 h-[19px] sm:w-[72px] sm:h-6 shrink-0',
}) => {
  const trackGradId = `noore-track-${idSuffix}`;
  const knobGradId = `noore-knob-${idSuffix}`;
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 186 62"
      aria-hidden="true"
      className={className}
    >
      <defs>
        <linearGradient id={trackGradId} x1="47" y1="-80" x2="0" y2="99" gradientUnits="userSpaceOnUse">
          <stop offset="0.2" stopColor="#7A233E" stopOpacity="0.28" />
          <stop offset="1" stopColor="#E8C57B" stopOpacity="0.55" />
        </linearGradient>
        <linearGradient id={knobGradId} x1="17" y1="30" x2="42" y2="80" gradientUnits="userSpaceOnUse">
          <stop offset="0.15" stopColor="#7A233E" />
          <stop offset="1" stopColor="#E8C57B" />
        </linearGradient>
      </defs>
      <rect fill={`url(#${trackGradId})`} width="186" height="62" rx="31" />
      <rect ref={knobRef} fill={`url(#${knobGradId})`} width="93" height="62" rx="31" />
    </svg>
  );
};

const HERO_MEDIA = {
  modelGlow: heroGlowImg,
  modelGlowSm: heroGlowImgSm,
  shopCard: '/src/assets/images/nav_card_shop_bottle_1796208078562.webp',
  routineCard: '/src/assets/images/nav_card_routine_cream_1796208078718.webp',
  journalCard: '/src/assets/images/nav_card_journal_linen_1796208080366.webp',
  profileCard: '/src/assets/images/nav_card_profile_vessel_1796208080199.webp',
};

const SKIN_TYPE_TABS: SkinType[] = ['dry', 'oily', 'sensitive', 'combination', 'normal'];

const SKIN_TYPE_PICKS: Record<SkinType, string[]> = {
  dry: ['ln-ser-03', 'ln-moi-01', 'ln-fnd-01', 'ln-lip-04'],
  oily: ['ln-ser-04', 'ln-skn-02', 'ln-fnd-03', 'ln-set-01'],
  sensitive: ['ln-skn-04', 'ln-ton-02', 'ln-msk-03', 'ln-sun-02'],
  combination: ['ln-exf-01', 'ln-moi-02', 'ln-bbc-01', 'ln-skn-03'],
  normal: ['ln-ser-01', 'ln-sun-01', 'ln-blh-01', 'ln-lip-01'],
};

const ROUTINE_STEPS = [
  {
    step: '01',
    id: 'ln-rem-01',
    label: { en: 'Melt & Cleanse', ur: 'صفائی اور کلینزنگ' },
  },
  {
    step: '02',
    id: 'ln-ser-02',
    label: { en: 'Treat & Brighten', ur: 'سیرم اور نکھار' },
  },
  {
    step: '03',
    id: 'ln-sun-02',
    label: { en: 'Hydrate & Protect', ur: 'نمی اور تحفظ' },
  },
  {
    step: '04',
    id: 'ln-mkp-03',
    label: { en: 'Color & Set', ur: 'میک اپ اور سیٹنگ' },
  },
];

const testimonials = [
  {
    name: { en: 'Zainab Mansoor', ur: 'زینب منصور' },
    role: { en: 'Editorial Stylist · Lahore (Sample Review)', ur: 'ایڈیٹوریل اسٹائلسٹ · لاہور (نمونہ رائے)' },
    quote: {
      en: 'Switching to Noore Silk Veil Serum Foundation ended my midday dry patches—my skin still looks dewy and fresh after ten hours on set.',
      ur: 'نور سلک ویل سیرم فاؤنڈیشن کے استعمال کے بعد دن کے درمیان جلد کی خشکی ختم ہو گئی، اور دس گھنٹے بعد بھی چہرہ تروتازہ رہتا ہے۔',
    },
  },
  {
    name: { en: 'Amna Rehman', ur: 'آمنہ رحمان' },
    role: { en: 'Architect · Islamabad (Sample Review)', ur: 'آرکیٹیکٹ · اسلام آباد (نمونہ رائے)' },
    quote: {
      en: 'Aura Hyaluronic 2% + B5 under Noore Ceramide Cream calmed my dry skin within days while creating a cushiony canvas beneath SPF.',
      ur: 'اورا ہائیلورونک سیرم اور نور سیرامائیڈ کریم نے چند دنوں میں میری خشک جلد کو نرم اور قدرتی چمکدار بنا دیا۔',
    },
  },
  {
    name: { en: 'Claire Beaumont', ur: 'کلیئر بیومونٹ' },
    role: { en: 'Beauty Editor · Paris (Sample Review)', ur: 'بیوٹی ایڈیٹر · پیرس (نمونہ رائے)' },
    quote: {
      en: 'Noore Velvet Rose Matte Lipstick wears like a cushiony cashmere balm yet photographs with crisp runway pigment.',
      ur: 'نور ویلوٹ روز میٹ لپ اسٹک لگاتے وقت نرم بام جیسی محسوس ہوتی ہے لیکن رنگ انتہائی واضح اور دیرپا ہے۔',
    },
  },
];

export const HomePage: React.FC = () => {
  const { products } = useCatalog();
  const { language, t } = useLanguage();
  const { loyalty, claimLoyaltyBonus, showToast, recentlyViewed } = useStore();
  const [activeTab, setActiveTab] = useState<CuratedTab>('best');
  const [selectedSkinType, setSelectedSkinType] = useState<SkinType>('dry');
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [newsletterStatus, setNewsletterStatus] = useState<'idle' | 'ok' | 'err'>('idle');
  const [heroSplitMode, setHeroSplitMode] = useState<HeroSplitMode>('chars');
  const pageRef = useRef<HTMLDivElement | null>(null);
  const heroBgRef = useRef<HTMLImageElement | null>(null);
  const heroSectionRef = useRef<HTMLElement | null>(null);
  const heroHeadingRef = useRef<HTMLHeadingElement | null>(null);
  const heroSplitRef = useRef<{
    chars: Element[];
    words: Element[];
    lines: Element[];
    revert: () => void;
  } | null>(null);
  const heroAnimRef = useRef<{ revert: () => void } | null>(null);
  const heroKnobRef = useRef<SVGRectElement | null>(null);
  const categoriesKnobRef = useRef<SVGRectElement | null>(null);
  const bestsellersHeaderRef = useRef<HTMLDivElement | null>(null);
  const bestsellersKnobRef = useRef<SVGRectElement | null>(null);

  useSplitTextReveal(pageRef, [language]);

  const playHeroHeadingAnimation = useCallback(
    async (mode: HeroSplitMode) => {
      setHeroSplitMode(mode);

      const prefersReduced =
        typeof window !== 'undefined' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (prefersReduced || !heroHeadingRef.current) return;

      const [{ default: gsap }, { SplitText }] = await Promise.all([
        import('gsap'),
        import('gsap/SplitText'),
      ]);
      gsap.registerPlugin(SplitText);

      if (!heroHeadingRef.current) return;

      if (!heroSplitRef.current) {
        heroSplitRef.current = SplitText.create(heroHeadingRef.current, {
          type: language === 'ur' ? 'words,lines' : 'chars,words,lines',
        });
      }

      const split = heroSplitRef.current;
      heroAnimRef.current?.revert();

      if (mode === 'chars') {
        const targets = language === 'ur' ? split.words : split.chars;
        heroAnimRef.current = gsap.from(targets, {
          x: language === 'ur' ? -150 : 150,
          opacity: 0,
          duration: 0.7,
          ease: 'power4',
          stagger: 0.04,
          clearProps: 'transform,opacity',
        });
      } else if (mode === 'words') {
        heroAnimRef.current = gsap.from(split.words, {
          y: -100,
          opacity: 0,
          rotation: 'random(-80, 80)',
          duration: 0.7,
          ease: 'back',
          stagger: 0.15,
          clearProps: 'transform,opacity',
        });
      } else {
        heroAnimRef.current = gsap.from(split.lines, {
          rotationX: -100,
          transformOrigin: '50% 50% -160px',
          opacity: 0,
          duration: 0.8,
          ease: 'power3',
          stagger: 0.25,
          clearProps: 'transform,opacity',
        });
      }
    },
    [language]
  );

  // Clean up any user-triggered SplitText instance on language change or unmount
  useEffect(() => {
    let lastWidth = typeof window !== 'undefined' ? window.innerWidth : 0;
    const handleResize = () => {
      if (window.innerWidth === lastWidth) return;
      lastWidth = window.innerWidth;
      heroAnimRef.current?.revert();
      heroAnimRef.current = null;
      heroSplitRef.current?.revert();
      heroSplitRef.current = null;
    };
    window.addEventListener('resize', handleResize);
    return () => {
      window.removeEventListener('resize', handleResize);
      heroAnimRef.current?.revert();
      heroAnimRef.current = null;
      heroSplitRef.current?.revert();
      heroSplitRef.current = null;
    };
  }, [language]);

  // Attach subtle hero parallax lazily only on tablet/desktop viewports after first paint
  useEffect(() => {
    if (typeof window === 'undefined' || window.innerWidth < 768) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    let cancelled = false;
    let revertCtx: (() => void) | undefined;

    const timer = window.setTimeout(async () => {
      if (cancelled) return;
      const bg = heroBgRef.current;
      const heroSection = heroSectionRef.current;
      if (!bg || !heroSection) return;

      const [{ default: gsap }, { ScrollTrigger }] = await Promise.all([
        import('gsap'),
        import('gsap/ScrollTrigger'),
      ]);
      if (cancelled) return;
      gsap.registerPlugin(ScrollTrigger);
      registerScrollTriggerInstance(ScrollTrigger);

      const ctx = gsap.context(() => {
        gsap.to(bg, {
          yPercent: 3.5,
          ease: 'none',
          force3D: true,
          scrollTrigger: {
            trigger: heroSection,
            start: 'top top',
            end: 'bottom top',
            scrub: true,
          },
        });
        if (heroKnobRef.current) {
          gsap.to(heroKnobRef.current, {
            duration: 1,
            x: 93,
            ease: 'expo.inOut',
            scrollTrigger: {
              trigger: heroSection,
              start: 'top bottom',
              end: 'bottom 40%',
              toggleActions: 'play reverse play reverse',
            },
          });
        }
      });
      revertCtx = () => ctx.revert();
    }, 350);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      revertCtx?.();
    };
  }, [language]);

  const curatedProducts = useMemo(() => {
    if (activeTab === 'best') return products.filter((p) => p.isBestSeller).slice(0, 8);
    if (activeTab === 'new') return products.filter((p) => p.isNewArrival).slice(0, 8);
    if (activeTab === 'trending')
      return products.filter((p) => p.isTrending && p.parentGroup === 'makeup').slice(0, 8);
    if (activeTab === 'skincare')
      return products.filter((p) => p.isSkincareEssential).slice(0, 8);
    if (activeTab === 'favorites')
      return products.filter((p) => p.isCustomerFavorite).slice(0, 8);
    return products
      .filter((p) => p.isSpecialOffer || (p.originalPrice && p.originalPrice > p.price))
      .slice(0, 8);
  }, [activeTab, products]);

  const curatedHeadingCopy = useMemo(() => {
    if (activeTab === 'trending')
      return { heading: t.home.trendingMakeupHeading, sub: t.home.trendingMakeupSub };
    if (activeTab === 'skincare')
      return { heading: t.home.skincareEssentialsHeading, sub: t.home.skincareEssentialsSub };
    if (activeTab === 'favorites')
      return { heading: t.home.customerFavoritesHeading, sub: t.home.customerFavoritesSub };
    if (activeTab === 'offers')
      return { heading: t.home.specialOffersHeading, sub: t.home.specialOffersSub };
    return { heading: t.home.curatedHeading, sub: t.home.curatedSub };
  }, [activeTab, t.home]);

  const skinTypeProducts = useMemo(() => {
    const preferred = SKIN_TYPE_PICKS[selectedSkinType]
      .map((id) => products.find((p) => p.id === id))
      .filter((p): p is (typeof products)[number] => Boolean(p));
    if (preferred.length >= 4) return preferred.slice(0, 4);
    return products
      .filter((p) => p.allSkinTypesSuitable || p.skinTypes.includes(selectedSkinType))
      .slice(0, 4);
  }, [products, selectedSkinType]);

  const routineProducts = useMemo(
    () =>
      ROUTINE_STEPS.map((step) => {
        const prod = products.find((p) => p.id === step.id);
        return prod ? { ...step, product: prod } : null;
      }).filter((x): x is { step: string; id: string; label: { en: string; ur: string }; product: (typeof products)[number] } => Boolean(x)),
    [products]
  );

  const recentProducts = useMemo(
    () =>
      recentlyViewed
        .map((id) => products.find((p) => p.id === id))
        .filter((p): p is (typeof products)[number] => Boolean(p))
        .slice(0, 4),
    [products, recentlyViewed]
  );

  const shopByCategoryCards = [
    { to: '/shop?category=makeup', label: t.categories.makeup, image: IMAGES.heroVanity },
    { to: '/shop?category=skincare', label: t.categories.skincare, image: IMAGES.editorialRitual },
    { to: '/shop?category=lipsticks', label: t.categories.lipsticks, image: IMAGES.lipstick },
    { to: '/shop?category=foundations', label: t.categories.foundations, image: IMAGES.foundation },
    { to: '/shop?category=face-serums', label: t.categories['face-serums'], image: IMAGES.serum },
    { to: '/shop?category=cleansers', label: t.categories.cleansers, image: IMAGES.silkCleanser },
    { to: '/shop?category=eyeshadow-palettes', label: t.categories['eyeshadow-palettes'], image: IMAGES.eyeshadow },
    { to: '/shop?category=sunscreens', label: t.categories.sunscreens, image: IMAGES.sunscreen },
  ];

  const handleNewsletter = (e: React.FormEvent) => {
    e.preventDefault();
    const valid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(newsletterEmail.trim());
    if (!valid) {
      setNewsletterStatus('err');
      return;
    }
    setNewsletterStatus('ok');
    setNewsletterEmail('');
    if (loyalty.isEnrolled && claimLoyaltyBonus('newsletter')) {
      showToast(`${t.loyalty.kicker} · +75 ${t.loyalty.pointsUnit}`);
    }
  };

  const scrollToSection = (id: string) => {
    smoothScrollToTarget(`#${id}`, 'top 84px');
  };

  const heroNavCards = [
    {
      key: 'shop',
      title: t.hero.navCards.shopTitle,
      desc: t.hero.navCards.shopDesc,
      image: HERO_MEDIA.shopCard,
      to: '/shop',
      onClick: undefined,
    },
    {
      key: 'routine',
      title: t.hero.navCards.routineTitle,
      desc: t.hero.navCards.routineDesc,
      image: HERO_MEDIA.routineCard,
      to: undefined,
      onClick: () => scrollToSection('beauty-quiz'),
    },
    {
      key: 'journal',
      title: t.hero.navCards.journalTitle,
      desc: t.hero.navCards.journalDesc,
      image: HERO_MEDIA.journalCard,
      to: '/about',
      onClick: undefined,
    },
    {
      key: 'profile',
      title: t.hero.navCards.profileTitle,
      desc: t.hero.navCards.profileDesc,
      image: HERO_MEDIA.profileCard,
      to: '/loyalty',
      onClick: undefined,
    },
  ];

  const activeSkinInfo = t.skinTypes.descriptions[selectedSkinType];

  return (
    <div key={language} ref={pageRef} className="space-y-11 sm:space-y-18 lg:space-y-24 pb-12 sm:pb-20 bg-[#FAF7F2]">
      {/* 1. Editorial Full-Width Hero with Integrated 4 Navigation Cards */}
      <section className="px-2 pt-2 sm:px-4 sm:pt-3.5 lg:px-5 lg:pt-4 bg-[#FAF7F2]">
        <div
          ref={heroSectionRef as React.RefObject<HTMLDivElement>}
          className="relative rounded-2xl sm:rounded-[28px] overflow-hidden border border-[#D4CFC7]/80 shadow-[0_24px_60px_-20px_rgba(22,18,20,0.3)] bg-[#161214] sm:min-h-[660px] lg:min-h-[min(860px,calc(100svh-2rem))] flex flex-col justify-between"
        >
          {/* Glowing Skincare Model Portrait */}
          <div className="relative h-[196px] min-[390px]:h-[214px] sm:h-auto sm:absolute sm:inset-0 overflow-hidden pointer-events-none shrink-0">
            <div className="w-full h-full rtl:-scale-x-100">
              <picture className="block w-full h-full">
                <source media="(max-width: 640px)" srcSet={HERO_MEDIA.modelGlowSm} type="image/webp" />
                <img
                  ref={heroBgRef}
                  src={HERO_MEDIA.modelGlow}
                  width={1280}
                  height={714}
                  alt={`${t.brandName} — Radiant Botanical Skincare`}
                  loading="eager"
                  decoding="sync"
                  fetchPriority="high"
                  className="w-full h-full object-cover object-[76%_18%] sm:object-[74%_24%] md:object-right scale-[1.02]"
                />
              </picture>
            </div>
            <div className="hidden sm:block absolute inset-0 bg-gradient-to-r from-[#161214]/92 via-[#161214]/54 to-[#161214]/15 rtl:bg-gradient-to-l" />
            <div className="absolute inset-0 bg-gradient-to-t from-[#161214] via-[#161214]/25 to-[#161214]/55 sm:from-[#161214]/75 sm:via-transparent sm:to-[#161214]/35" />

            {/* Subtle ScrollTrigger Capsule Indicator on Hero Image */}
            <div className="absolute top-3.5 end-3.5 sm:top-6 sm:end-6 z-10 hidden sm:flex items-center gap-2 rounded-full bg-[#161214]/75 backdrop-blur-xs border border-[#E8C57B]/35 px-2.5 py-1.5">
              <ScrollCapsuleTrack
                idSuffix="hero"
                knobRef={heroKnobRef}
                className="w-12 h-4 shrink-0"
              />
            </div>
          </div>

          {/* Left-Side Hero Typography & CTA */}
          <div className="relative z-10 max-w-[1440px] w-full mx-auto -mt-8 sm:mt-0 px-4 sm:px-10 lg:px-14 pt-0 sm:pt-28 pb-4 sm:pb-8 flex-1 flex flex-col justify-center">
            <div className="max-w-xl space-y-2.5 sm:space-y-6">
              <p className="text-[10.5px] min-[375px]:text-[11px] sm:text-xs font-semibold tracking-[0.18em] sm:tracking-[0.2em] uppercase text-[#E8C57B]">
                {t.hero.kicker}
              </p>

              <h1
                ref={heroHeadingRef}
                className="hero-split-heading font-display text-[32px] min-[375px]:text-[36px] min-[420px]:text-[40px] sm:text-6xl lg:text-[66px] font-medium text-[#FAF7F2] leading-[1.08] tracking-tight text-balance"
              >
                {t.hero.titleLine1}{' '}
                <span className="italic text-[#E8C57B]">{t.hero.titleAccent}</span>
              </h1>

              {/* Interactive SplitText Controls (#chars, #words, #lines) */}
              <div
                className="flex flex-wrap items-center gap-2 pt-0.5"
                role="group"
                aria-label={language === 'ur' ? 'ہیرو ہیڈنگ اینیمیشن' : 'Hero heading animation style'}
              >
                {(
                  [
                    { id: 'chars', labelEn: 'Characters', labelUr: 'حروف' },
                    { id: 'words', labelEn: 'Words', labelUr: 'الفاظ' },
                    { id: 'lines', labelEn: 'Lines', labelUr: 'سطور' },
                  ] as const
                ).map((item) => {
                  const isActive = heroSplitMode === item.id;
                  return (
                    <button
                      key={item.id}
                      id={item.id}
                      type="button"
                      onClick={() => void playHeroHeadingAnimation(item.id)}
                      aria-pressed={isActive}
                      className={`rounded-lg px-3 py-1.5 min-h-[34px] text-[11px] font-semibold tracking-[0.08em] uppercase border transition-all cursor-pointer ${
                        isActive
                          ? 'bg-[#E8C57B] text-[#161214] border-[#E8C57B] shadow-sm'
                          : 'bg-[#161214]/65 text-[#FAF7F2]/85 border-[#FAF7F2]/25 hover:border-[#E8C57B]/75 hover:text-[#E8C57B]'
                      }`}
                    >
                      {language === 'ur' ? item.labelUr : item.labelEn}
                    </button>
                  );
                })}
              </div>

              <p className="text-[13.5px] min-[375px]:text-sm sm:text-base lg:text-lg text-[#FAF7F2]/88 leading-relaxed max-w-md">
                {t.hero.subtitle}
              </p>

              <div className="pt-1 sm:pt-2 flex flex-col min-[420px]:flex-row flex-wrap items-stretch min-[420px]:items-center gap-2.5 sm:gap-4">
                <Link
                  to="/shop"
                  className="inline-flex items-center justify-center gap-2.5 rounded-xl bg-[#FAF7F2] text-[#161214] px-6 sm:px-7 py-3 min-h-[48px] text-xs font-bold tracking-[0.15em] uppercase hover:bg-[#E8C57B] active:scale-[0.98] active:bg-[#E8C57B] hover:-translate-y-0.5 transition-all duration-200 shadow-lg whitespace-nowrap"
                >
                  <span>{t.hero.exploreCollection}</span>
                  <ArrowRight className="w-4 h-4 rtl:rotate-180" />
                </Link>

                <button
                  type="button"
                  onClick={() => scrollToSection('shop-by-skin-type')}
                  className="inline-flex items-center justify-center min-[420px]:justify-start gap-1.5 min-h-[44px] px-2 text-xs font-semibold tracking-[0.12em] uppercase text-[#FAF7F2]/90 hover:text-[#E8C57B] active:text-[#E8C57B] transition-colors cursor-pointer whitespace-nowrap"
                >
                  <span>{t.skinTypes.title}</span>
                </button>
              </div>
            </div>
          </div>

          {/* Four Aesthetic Navigation Cards */}
          <div className="relative z-10 max-w-[1440px] w-full mx-auto px-3 sm:px-10 lg:px-14 pb-3.5 sm:pb-6 lg:pb-7">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 min-[390px]:gap-2.5 sm:gap-4">
              {heroNavCards.map((card) => {
                const inner = (
                  <>
                    <div className="absolute inset-0 rtl:-scale-x-100">
                      <img
                        src={getSmallImageUrl(card.image)}
                        width={360}
                        height={268}
                        alt={card.title}
                        loading="eager"
                        decoding="async"
                        fetchPriority="low"
                        className="w-full h-full object-cover object-left transition-transform duration-700 ease-out group-hover:scale-105 group-active:scale-105"
                      />
                    </div>
                    <div className="absolute inset-0 bg-gradient-to-r from-transparent via-[#FAF7F2]/65 to-[#FAF7F2]/98 sm:via-[#FAF7F2]/55 sm:to-[#FAF7F2]/95 rtl:bg-gradient-to-l transition-opacity duration-300 group-hover:opacity-95" />
                    <div className="relative z-10 h-full flex flex-col justify-center ps-[39%] min-[390px]:ps-[43%] sm:ps-[46%] pe-2 min-[390px]:pe-3 sm:pe-4 text-start">
                      <span className="text-[11px] min-[390px]:text-xs sm:text-[13px] font-bold tracking-[0.14em] sm:tracking-[0.16em] uppercase text-[#161214] group-hover:text-[#7A233E] transition-colors">
                        {card.title}
                      </span>
                      <span className="text-[10px] min-[375px]:text-[11px] sm:text-xs text-[#2F2A2C] leading-tight sm:leading-snug mt-0.5 line-clamp-2">
                        {card.desc}
                      </span>
                    </div>
                  </>
                );

                const cardClass =
                  'group relative block w-full h-[80px] min-[375px]:h-[84px] sm:h-[112px] lg:h-[120px] rounded-xl sm:rounded-2xl overflow-hidden border border-[#D4CFC7]/85 bg-[#F0EEE9] shadow-[0_14px_34px_-14px_rgba(22,18,20,0.45)] hover:border-[#E8C57B] hover:-translate-y-1 active:scale-[0.97] active:border-[#E8C57B] transition-all duration-200 cursor-pointer';

                return (
                  <div key={card.key}>
                    {card.to ? (
                      <Link to={card.to} className={cardClass}>
                        {inner}
                      </Link>
                    ) : (
                      <button type="button" onClick={card.onClick} className={cardClass}>
                        {inner}
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      <DeferredSection minHeight={96} rootMargin="0px 0px">
        <ScrollWaveDivider />
      </DeferredSection>

      {/* Atelier Brand Campaign Film */}
      <DeferredSection anchorId="atelier-campaign-film" minHeight={580} rootMargin="0px 0px">
        <BrandCampaignVideo />
      </DeferredSection>

      {/* 2. Shop By Category (8 Image-Based Cards covering Skincare + Makeup) */}
      <DeferredSection anchorId="shop-by-category" minHeight={480} rootMargin="140px 0px">
        <section
          id="shop-by-category"
          className="max-w-[1440px] mx-auto px-3 sm:px-6 lg:px-8 space-y-6 sm:space-y-8 scroll-mt-24"
        >
        <div className="space-y-2 text-center max-w-2xl mx-auto">
          <div className="flex justify-center">
            <ScrollCapsuleTrack idSuffix="categories" knobRef={categoriesKnobRef} />
          </div>
          <h2 className="split font-display text-2xl sm:text-4xl font-semibold text-[#161214]">
            {t.home.categoriesHeading}
          </h2>
          <p className="split text-sm sm:text-base text-[#2F2A2C]">{t.home.categoriesSub}</p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-5">
          {shopByCategoryCards.map((cat) => (
            <div key={cat.label} className="category-scroll-card">
              <Link
                to={cat.to}
                className="group relative block aspect-[4/3] rounded-2xl overflow-hidden border border-[#D4CFC7] bg-[#F0EEE9] shadow-xs hover:border-[#C9A45C] hover:-translate-y-0.5 active:scale-[0.98] transition-all duration-200"
              >
                <img
                  src={cat.image}
                  srcSet={getResponsiveSrcSet(cat.image)}
                  sizes="(max-width: 640px) 46vw, 24vw"
                  width={760}
                  height={568}
                  alt={cat.label}
                  loading="lazy"
                  decoding="async"
                  className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#161214]/75 via-[#161214]/20 to-transparent transition-opacity duration-300" />
                <div className="absolute inset-x-0 bottom-0 p-3 sm:p-4 flex items-center justify-between gap-2">
                  <span className="font-display text-sm sm:text-base font-semibold text-white line-clamp-1">
                    {cat.label}
                  </span>
                  <ArrowRight className="w-4 h-4 text-[#E8C57B] shrink-0 transition-transform duration-300 group-hover:translate-x-1 rtl:rotate-180 rtl:group-hover:-translate-x-1" />
                </div>
              </Link>
            </div>
          ))}
        </div>
        </section>
      </DeferredSection>

      {/* 3. Dedicated Interactive "Shop By Skin Type" Section */}
      <DeferredSection anchorId="shop-by-skin-type" minHeight={640} rootMargin="160px 0px">
        <section
          id="shop-by-skin-type"
          className="w-full max-w-[1440px] mx-auto px-3 sm:px-6 lg:px-8 space-y-6 sm:space-y-8 scroll-mt-24"
        >
        <div className="w-full max-w-full min-w-0 rounded-2xl sm:rounded-3xl bg-white border border-[#D4CFC7] p-3.5 sm:p-8 lg:p-10 space-y-5 sm:space-y-7 shadow-xs">
          <div className="flex flex-col gap-5 border-b border-[#EAE7E0] pb-5 sm:pb-6 w-full max-w-full min-w-0">
            <div className="space-y-1.5 max-w-2xl min-w-0">
              <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#7A233E]">
                {t.skinTypes.kicker}
              </p>
              <h2 className="split font-display text-2xl sm:text-4xl font-semibold text-[#161214]">
                {t.skinTypes.title}
              </h2>
              <p className="text-sm sm:text-base text-[#2F2A2C]">{t.skinTypes.subtitle}</p>
            </div>

            <div
              role="group"
              aria-label={t.skinTypes.title}
              className="grid grid-cols-2 md:grid-cols-5 gap-2.5 sm:gap-3 w-full max-w-full min-w-0"
            >
              {SKIN_TYPE_TABS.map((skin, idx) => {
                const active = selectedSkinType === skin;
                const isLastOdd = idx === SKIN_TYPE_TABS.length - 1;
                return (
                  <button
                    key={skin}
                    type="button"
                    onClick={() => setSelectedSkinType(skin)}
                    aria-pressed={active}
                    className={`w-full max-w-full min-w-0 flex items-center justify-center text-center px-3 py-3 sm:px-4 sm:py-3.5 min-h-[48px] rounded-xl text-xs sm:text-[13px] font-bold leading-snug whitespace-normal break-words border transition-all active:scale-[0.98] cursor-pointer ${
                      isLastOdd ? 'col-span-2 md:col-span-1' : ''
                    } ${
                      active
                        ? 'bg-[#7A233E] text-white border-[#7A233E] shadow-xs'
                        : 'bg-[#FAF7F2] text-[#161214] border-[#D4CFC7] hover:border-[#7A233E]'
                    }`}
                  >
                    {t.skinTypes[skin]}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Skin-Type Guidance Banner */}
          <div className="w-full max-w-full min-w-0 rounded-2xl bg-[#FAF7F2] border border-[#D4CFC7] p-4 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="space-y-1.5 max-w-2xl min-w-0 flex-1">
              <h3 className="font-display text-lg sm:text-xl font-semibold text-[#161214] break-words">
                {activeSkinInfo.headline}
              </h3>
              <p className="text-xs sm:text-sm text-[#2F2A2C] leading-relaxed">
                {activeSkinInfo.guidance}
              </p>
              <p className="text-[11px] font-bold text-[#7A233E] break-words">
                {language === 'ur' ? 'اہم اجزاء:' : 'Key Actives:'} {activeSkinInfo.actives}
              </p>
            </div>

            <Link
              to={`/shop?skinType=${selectedSkinType}`}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-full bg-[#161214] text-white px-5 py-3 min-h-[44px] text-xs font-semibold hover:bg-[#7A233E] active:scale-[0.98] transition-all text-center whitespace-normal sm:whitespace-nowrap shrink-0"
            >
              <span>{t.skinTypes.shopSkinTypeCta}</span>
              <ArrowRight className="w-3.5 h-3.5 shrink-0 rtl:rotate-180" />
            </Link>
          </div>

          {/* 4 Recommended Products Matched to Selected Skin Type */}
          <div className="w-full max-w-full min-w-0 grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5">
            {skinTypeProducts.map((item) => (
              <ProductCard key={`skin-${selectedSkinType}-${item.id}`} product={item} />
            ))}
          </div>
        </div>
        </section>
      </DeferredSection>

      {/* 4. Multi-Collection Product Showcase (Bestsellers, New Arrivals, Trending Makeup, Skincare Essentials, Customer Favorites, Special Offers) */}
      <DeferredSection anchorId="best-selling-section" minHeight={720} rootMargin="160px 0px">
        <section
          id="best-selling-section"
          className="max-w-[1440px] mx-auto px-3 sm:px-6 lg:px-8 space-y-6 sm:space-y-8 scroll-mt-24"
        >
        <div className="flex flex-col gap-4 sm:gap-5">
          <div
            ref={bestsellersHeaderRef}
            className="flex flex-col md:flex-row md:items-end justify-between gap-3"
          >
            <div className="space-y-1.5 sm:space-y-2 max-w-xl">
              <div className="flex items-center gap-2.5">
                <ScrollCapsuleTrack idSuffix="bestsellers" knobRef={bestsellersKnobRef} />
                <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#7A233E]">
                  {language === 'ur' ? 'نور کی منتخب مصنوعات' : "noore'beauty Curated"}
                </span>
              </div>
              <h2 className="font-display text-2xl sm:text-4xl font-semibold text-[#161214] text-balance">
                {curatedHeadingCopy.heading}
              </h2>
              <p className="text-sm sm:text-base text-[#2F2A2C]">{curatedHeadingCopy.sub}</p>
            </div>
            <Link
              to="/shop"
              className="hidden md:inline-flex items-center gap-2 text-xs font-bold text-[#7A233E] hover:text-[#161214] whitespace-nowrap"
            >
              <span>{t.home.viewAllShop}</span>
              <ArrowRight className="w-3.5 h-3.5 rtl:rotate-180" />
            </Link>
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            {(
              [
                { id: 'best', label: t.home.curatedTabBest },
                { id: 'new', label: t.home.curatedTabNew },
                { id: 'trending', label: language === 'ur' ? 'ٹرینڈنگ میک اپ' : 'Trending Makeup' },
                { id: 'skincare', label: language === 'ur' ? 'اسکن کیئر ضروریات' : 'Skincare Essentials' },
                { id: 'favorites', label: language === 'ur' ? 'صارفین کی پسند' : 'Customer Favorites' },
                { id: 'offers', label: language === 'ur' ? 'خصوصی آفرز' : 'Special Offers' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`bestseller-tab-pill px-3.5 sm:px-4 py-2 min-h-[42px] rounded-xl text-xs font-semibold transition-all active:scale-[0.97] whitespace-nowrap cursor-pointer ${
                  activeTab === tab.id
                    ? 'bg-[#161214] text-white'
                    : 'bg-white border border-[#D4CFC7] text-[#2F2A2C] hover:border-[#7A233E] hover:text-[#161214]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <Suspense fallback={<div className="min-h-[340px]" />}>
          <LayeredProductGrid
            products={curatedProducts}
            defaultInfiniteLoop={false}
            afterSectionId="home-after-curated"
          />
        </Suspense>

        <div id="home-after-curated" className="flex justify-center pt-2 scroll-mt-24">
          <Link
            to="/shop"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-full border border-[#161214] bg-white px-7 py-3 min-h-[46px] text-xs font-semibold text-[#161214] hover:bg-[#F6ECF0] active:scale-[0.98] transition-all"
          >
            <span>{t.home.viewAllShop}</span>
            <ArrowRight className="w-4 h-4 rtl:rotate-180" />
          </Link>
        </div>
        </section>
      </DeferredSection>

      <DeferredSection anchorId="find-your-perfect-lip-shade" minHeight={680} rootMargin="160px 0px">
        <div className="space-y-11 sm:space-y-18 lg:space-y-24">
          <ScrollWaveDivider flip />
          {/* 5. Find Your Perfect Lip Shade — 3-Skin-Tone Swatch Studio */}
          <LipShadeStudio />
        </div>
      </DeferredSection>

      {/* 6. Complete Your Routine (4 Distinct Step Cards) */}
      <DeferredSection anchorId="complete-routine" minHeight={480} rootMargin="160px 0px">
        <section className="max-w-[1440px] mx-auto px-3 sm:px-6 lg:px-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div className="space-y-1.5 max-w-xl">
            <h2 className="split font-display text-2xl sm:text-4xl font-semibold text-[#161214]">
              {t.home.completeRoutineHeading}
            </h2>
            <p className="split text-sm sm:text-base text-[#2F2A2C]">{t.home.completeRoutineSub}</p>
          </div>
          <Link
            to="/shop?category=skincare"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-[#7A233E] hover:text-[#161214] whitespace-nowrap"
          >
            <span>{t.categories.skincare}</span>
            <ArrowRight className="w-3.5 h-3.5 rtl:rotate-180" />
          </Link>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5">
          {routineProducts.map((item) => (
            <div key={item.id} className="space-y-2 flex flex-col">
              <div className="flex items-center justify-between px-1 text-[11px] font-bold text-[#7A233E] uppercase tracking-wider">
                <span>Step {item.step}</span>
                <span>{item.label[language]}</span>
              </div>
              <div className="flex-1 flex flex-col">
                <ProductCard product={item.product} />
              </div>
            </div>
          ))}
        </div>
        </section>
      </DeferredSection>

      {/* 6. The Noore Edit — Editorial Luxury Lookbook */}
      <DeferredSection anchorId="noore-edit" minHeight={640} rootMargin="160px 0px">
        <section
          id="noore-edit"
          className="max-w-[1440px] mx-auto px-3 sm:px-6 lg:px-8 space-y-7 scroll-mt-24"
        >
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-5">
          <div className="space-y-2 max-w-xl">
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#7A233E]">
              {t.home.nooreEditKicker}
            </p>
            <h2 className="split font-display text-3xl sm:text-4xl font-semibold text-[#161214]">
              {t.home.nooreEditTitle}
            </h2>
            <p className="split text-sm sm:text-base text-[#2F2A2C]">{t.home.nooreEditSub}</p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Link
              to="/shop"
              className="rounded-full bg-[#161214] text-white px-6 py-3 text-xs font-semibold hover:bg-[#7A233E] transition-colors whitespace-nowrap"
            >
              {t.home.nooreEditExplore}
            </Link>
            <button
              type="button"
              onClick={() => scrollToSection('beauty-quiz')}
              className="rounded-full border border-[#161214] bg-white text-[#161214] px-6 py-3 text-xs font-semibold hover:bg-[#F6ECF0] transition-colors whitespace-nowrap cursor-pointer"
            >
              {t.home.nooreEditDiscoverLook}
            </button>
          </div>
        </div>

        {/* Asymmetrical Multi-Size Editorial Grid */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 sm:gap-5">
          <Link
            to="/shop?category=lipsticks"
            className="md:col-span-5 md:row-span-2 group relative rounded-2xl sm:rounded-3xl overflow-hidden border border-[#D4CFC7] min-h-[300px] sm:min-h-[420px]"
          >
            <img
              src={IMAGES.nooreEditEditorial}
              srcSet={getResponsiveSrcSet(IMAGES.nooreEditEditorial)}
              sizes="(max-width: 768px) 94vw, 42vw"
              width={760}
              height={1018}
              alt="Lip & Satin Texture Study"
              loading="lazy"
              decoding="async"
              className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#161214]/70 via-transparent to-transparent" />
            <div className="absolute bottom-5 start-5 end-5 text-white space-y-1">
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#E8C57B]">
                {t.collections.velvetRoseTitle}
              </p>
              <p className="font-display text-xl font-semibold">
                {language === 'ur' ? 'مخملی ہونٹ اور سنہری دمک' : 'Satin Lip Combinations & Texture'}
              </p>
            </div>
          </Link>

          <Link
            to="/shop?category=bronzers-contour"
            className="md:col-span-4 group relative aspect-[4/3] md:aspect-auto md:min-h-[210px] rounded-2xl sm:rounded-3xl overflow-hidden border border-[#D4CFC7]"
          >
            <img
              src={IMAGES.bronzerContour}
              srcSet={getResponsiveSrcSet(IMAGES.bronzerContour)}
              sizes="(max-width: 768px) 94vw, 32vw"
              width={760}
              height={568}
              alt="Sculpting Bronzers & Contour"
              loading="lazy"
              decoding="async"
              className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#161214]/65 via-transparent to-transparent" />
            <div className="absolute bottom-4 start-4 end-4 text-white">
              <p className="font-display text-lg font-semibold">
                {t.categories['bronzers-contour']}
              </p>
            </div>
          </Link>

          <Link
            to="/shop?category=setting-powders-sprays"
            className="md:col-span-3 group relative aspect-[4/3] md:aspect-auto md:min-h-[210px] rounded-2xl sm:rounded-3xl overflow-hidden border border-[#D4CFC7]"
          >
            <img
              src={IMAGES.settingPowder}
              srcSet={getResponsiveSrcSet(IMAGES.settingPowder)}
              sizes="(max-width: 768px) 94vw, 25vw"
              width={760}
              height={568}
              alt="Velvet Setting Powder"
              loading="lazy"
              decoding="async"
              className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#161214]/65 via-transparent to-transparent" />
            <div className="absolute bottom-4 start-4 end-4 text-white">
              <p className="font-display text-lg font-semibold">
                {t.categories['setting-powders-sprays']}
              </p>
            </div>
          </Link>

          <Link
            to="/shop?category=eyeshadow-palettes"
            className="md:col-span-3 group relative aspect-[4/3] md:aspect-auto md:min-h-[210px] rounded-2xl sm:rounded-3xl overflow-hidden border border-[#D4CFC7]"
          >
            <img
              src={IMAGES.eyeshadowChampagne}
              srcSet={getResponsiveSrcSet(IMAGES.eyeshadowChampagne)}
              sizes="(max-width: 768px) 94vw, 25vw"
              width={760}
              height={568}
              alt="Seasonal Glam"
              loading="lazy"
              decoding="async"
              className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#161214]/65 via-transparent to-transparent" />
            <div className="absolute bottom-4 start-4 end-4 text-white">
              <p className="font-display text-lg font-semibold">
                {language === 'ur' ? '۲۴ کے شیمپین گلیم' : '24K Bridal Glamour'}
              </p>
            </div>
          </Link>

          <Link
            to="/shop?category=makeup-removers"
            className="md:col-span-4 group relative aspect-[4/3] md:aspect-auto md:min-h-[210px] rounded-2xl sm:rounded-3xl overflow-hidden border border-[#D4CFC7]"
          >
            <img
              src={IMAGES.cleansingOil}
              srcSet={getResponsiveSrcSet(IMAGES.cleansingOil)}
              sizes="(max-width: 768px) 94vw, 32vw"
              width={760}
              height={568}
              alt="Rose & Camellia Cleansing Oil"
              loading="lazy"
              decoding="async"
              className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#161214]/65 via-transparent to-transparent" />
            <div className="absolute bottom-4 start-4 end-4 text-white">
              <p className="font-display text-lg font-semibold">
                {t.categories['makeup-removers']}
              </p>
            </div>
          </Link>
        </div>
        </section>
      </DeferredSection>

      {/* 7. Interactive 5-Step Beauty Finder Quiz */}
      <DeferredSection anchorId="beauty-quiz" minHeight={480} rootMargin="160px 0px">
        <BeautyFinderQuiz />
      </DeferredSection>

      {/* 8. The Noore Experience — Luxury Packaging Showcase */}
      <DeferredSection anchorId="noore-experience" minHeight={420} rootMargin="160px 0px">
        <section className="max-w-[1440px] mx-auto px-3 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-0 rounded-2xl sm:rounded-3xl bg-white border border-[#D4CFC7] overflow-hidden shadow-xs">
          <div className="lg:col-span-7 min-h-[260px] sm:min-h-[380px] bg-[#F0EEE9] overflow-hidden group">
            <img
              src={IMAGES.packagingLuxury}
              srcSet={getResponsiveSrcSet(IMAGES.packagingLuxury, true)}
              sizes="(max-width: 1024px) 95vw, 58vw"
              width={1280}
              height={714}
              alt={t.home.packagingTitle}
              loading="lazy"
              decoding="async"
              className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-[1.03]"
            />
          </div>
          <div className="lg:col-span-5 p-6 sm:p-10 lg:p-12 flex flex-col justify-center space-y-5 bg-gradient-to-br from-white via-[#FAF7F2] to-[#F6ECF0]/55">
            <p className="inline-flex items-center gap-2 text-xs font-bold text-[#7A233E] uppercase tracking-wider">
              <Gift className="w-4 h-4 text-[#C9A45C]" />
              <span>{t.home.packagingKicker}</span>
            </p>
            <h2 className="split font-display text-2xl sm:text-4xl font-semibold text-[#161214] text-balance">
              {t.home.packagingTitle}
            </h2>
            <p className="split text-sm sm:text-base text-[#2F2A2C] leading-relaxed">
              {t.home.packagingSub}
            </p>
            <ul className="space-y-2 text-xs font-semibold text-[#5E463F]">
              <li className="flex items-center gap-2">
                <Check className="w-4 h-4 text-[#7A233E]" />
                <span>
                  {language === 'ur'
                    ? 'کریم گفٹ باکسز اور شیمپین ساٹن ربن'
                    : 'Rigid cream gift boxes & satin champagne ribbons'}
                </span>
              </li>
              <li className="flex items-center gap-2">
                <Check className="w-4 h-4 text-[#7A233E]" />
                <span>
                  {language === 'ur'
                    ? 'خوشنما ٹشو پیپر اور ہاتھ سے لکھا شکریہ کارڈ'
                    : 'Pleated ivory tissue, keepsake bag & waxed thank-you card'}
                </span>
              </li>
            </ul>
            <div className="pt-1">
              <Link
                to="/shop"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-full bg-[#161214] text-white px-6 py-3 min-h-[46px] text-xs font-semibold hover:bg-[#7A233E] active:scale-[0.98] transition-all"
              >
                <span>{t.hero.shopNow}</span>
                <ArrowRight className="w-4 h-4 rtl:rotate-180" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Conditionally Rendered Recently Viewed Section */}
      {recentProducts.length > 0 && (
        <section className="max-w-[1440px] mx-auto px-3 sm:px-6 lg:px-8 space-y-6">
          <div className="space-y-1">
            <h2 className="split font-display text-2xl sm:text-3xl font-semibold text-[#161214]">
              {t.home.recentlyViewedHeading}
            </h2>
            <p className="text-sm text-[#2F2A2C]">{t.home.recentlyViewedSub}</p>
          </div>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5">
            {recentProducts.map((item) => (
              <ProductCard key={item.id} product={item} />
            ))}
          </div>
        </section>
      )}

      <DeferredSection minHeight={96} rootMargin="120px 0px">
        <ScrollWaveDivider />
      </DeferredSection>

      {/* 9. Signature Collections + Sample Testimonials + Newsletter */}
      <section className="max-w-[1440px] mx-auto px-3 sm:px-6 lg:px-8 space-y-12 sm:space-y-14">
        <div className="space-y-6">
          <div className="space-y-1.5">
            <h2 className="split font-display text-2xl sm:text-3xl font-semibold text-[#161214]">
              {t.home.collectionsHeading}
            </h2>
            <p className="split text-sm text-[#2F2A2C]">{t.home.collectionsSub}</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6">
            {[
              {
                key: 'velvet-rose',
                title: t.collections.velvetRoseTitle,
                desc: t.collections.velvetRoseDesc,
                image: IMAGES.coutureLipstick,
              },
              {
                key: 'golden-nectar',
                title: t.collections.goldenNectarTitle,
                desc: t.collections.goldenNectarDesc,
                image: IMAGES.radianceSerum,
              },
              {
                key: 'silk-atelier',
                title: t.collections.silkAtelierTitle,
                desc: t.collections.silkAtelierDesc,
                image: IMAGES.matteFoundation,
              },
            ].map((col) => (
              <Link
                key={col.key}
                to={`/shop?collection=${col.key}`}
                className="group rounded-2xl bg-white border border-[#D4CFC7] overflow-hidden flex flex-col hover:-translate-y-0.5 hover:border-[#7A233E] transition-all"
              >
                <div className="aspect-[4/3] bg-[#F0EEE9] overflow-hidden">
                  <img
                    src={col.image}
                    srcSet={getResponsiveSrcSet(col.image)}
                    sizes="(max-width: 640px) 94vw, (max-width: 1024px) 47vw, 31vw"
                    width={760}
                    height={568}
                    alt={col.title}
                    loading="lazy"
                    decoding="async"
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                </div>
                <div className="p-5 sm:p-6 flex-1 flex flex-col justify-between space-y-3">
                  <div className="space-y-2">
                    <h3 className="font-display text-xl font-semibold text-[#161214]">{col.title}</h3>
                    <p className="text-xs sm:text-sm text-[#2F2A2C] leading-relaxed">{col.desc}</p>
                  </div>
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#7A233E] group-hover:text-[#161214] pt-1">
                    <span>{t.collections.discover}</span>
                    <ArrowRight className="w-3.5 h-3.5 rtl:rotate-180" />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </div>

        {/* Testimonials */}
        <div className="space-y-6">
          <div className="space-y-1.5">
            <h2 className="split font-display text-2xl sm:text-3xl font-semibold text-[#161214]">
              {t.home.testimonialsHeading}
            </h2>
            <p className="split text-sm text-[#2F2A2C]">{t.home.testimonialsSub}</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5 sm:gap-6">
            {testimonials.map((item, idx) => (
              <blockquote
                key={idx}
                className="rounded-2xl bg-white border border-[#D4CFC7] p-5 sm:p-7 flex flex-col justify-between space-y-5"
              >
                <div className="space-y-3">
                  <div role="img" className="flex items-center gap-1" aria-label="5 out of 5 stars">
                    {Array.from({ length: 5 }).map((_, starIdx) => (
                      <Star key={starIdx} className="w-3.5 h-3.5 fill-[#C9A45C] text-[#C9A45C]" />
                    ))}
                  </div>
                  <p className="split text-sm text-[#161214] leading-relaxed">“{item.quote[language]}”</p>
                </div>
                <footer className="pt-3 border-t border-[#E0DCD3]">
                  <p className="text-sm font-semibold text-[#161214]">{item.name[language]}</p>
                  <p className="text-xs text-[#524B4E]">{item.role[language]}</p>
                </footer>
              </blockquote>
            ))}
          </div>
        </div>

        {/* Beauty Club Newsletter */}
        <div className="relative rounded-2xl sm:rounded-3xl overflow-hidden border border-[#D4CFC7] shadow-sm">
          <img
            src={IMAGES.newsletterSilk}
            srcSet={getResponsiveSrcSet(IMAGES.newsletterSilk, true)}
            sizes="(max-width: 640px) 94vw, 1280px"
            width={1280}
            height={714}
            alt=""
            aria-hidden="true"
            loading="lazy"
            decoding="async"
            className="absolute inset-0 w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-[#FAF7F2]/80 backdrop-blur-[2px]" />

          <div className="relative z-10 px-6 sm:px-10 lg:px-14 py-10 sm:py-14 text-center max-w-2xl mx-auto space-y-5">
            <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.16em] text-[#7A233E]">
              <Sparkles className="w-3.5 h-3.5 text-[#C9A45C]" />
              <span>{t.home.newsletterKicker}</span>
            </p>
            <h2 className="split font-display text-2xl sm:text-4xl font-semibold text-[#161214]">
              {t.home.newsletterHeading}
            </h2>
            <p className="split text-sm text-[#2F2A2C] leading-relaxed">{t.home.newsletterSub}</p>

            <form
              onSubmit={handleNewsletter}
              className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 max-w-md mx-auto pt-1"
            >
              <label htmlFor="home-newsletter-email" className="sr-only">
                {t.home.newsletterPlaceholder}
              </label>
              <input
                id="home-newsletter-email"
                type="email"
                value={newsletterEmail}
                onChange={(e) => {
                  setNewsletterEmail(e.target.value);
                  if (newsletterStatus !== 'idle') setNewsletterStatus('idle');
                }}
                placeholder={t.home.newsletterPlaceholder}
                aria-label={t.home.newsletterPlaceholder}
                className="flex-1 min-w-0 min-h-[46px] rounded-full border border-[#C7C0B6] bg-white px-5 py-3 text-base sm:text-sm text-[#161214] placeholder:text-[#524B4E] focus:outline-none focus:border-[#7A233E]"
              />
              <button
                type="submit"
                className="min-h-[46px] rounded-full bg-[#161214] text-white px-7 py-3 text-xs font-semibold hover:bg-[#7A233E] active:scale-[0.98] transition-all whitespace-nowrap cursor-pointer shadow-sm"
              >
                {t.home.newsletterCta}
              </button>
            </form>

            {newsletterStatus === 'ok' && (
              <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#7A233E]">
                <Check className="w-4 h-4" />
                <span>{t.home.newsletterSuccess}</span>
              </p>
            )}
            {newsletterStatus === 'err' && (
              <p className="text-xs font-medium text-[#B91C1C]">{t.home.newsletterError}</p>
            )}
          </div>
        </div>
      </section>
      </DeferredSection>
    </div>
  );
};
