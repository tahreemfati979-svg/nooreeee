import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Check, Heart, ShoppingBag, Sparkles, Star } from 'lucide-react';
import { IMAGES } from '../data/products';
import { useCatalog } from '../context/CatalogContext';
import { useLanguage } from '../context/LanguageContext';
import { useStore } from '../context/StoreContext';
import { FinishType, Product, ShadeOption } from '../types';
import { getResponsiveSrcSet, getSmallImageUrl } from '../utils/imageUtils';

type LipStudioFilter = 'all' | 'lipsticks' | 'lip-gloss-tints';

interface ShadeEntry {
  key: string;
  product: Product;
  shade: ShadeOption;
}

type SkinToneKey = 'fair' | 'medium' | 'deep';

const SKIN_TONE_CONFIG: Array<{
  key: SkinToneKey;
  bgGradient: string;
  skinBaseHex: string;
  borderHex: string;
  badgeTextHex: string;
}> = [
  {
    key: 'fair',
    bgGradient: 'linear-gradient(180deg, #F8E5DA 0%, #F1D3C2 55%, #E8C4B0 100%)',
    skinBaseHex: '#F0D2C1',
    borderHex: '#E1C1AE',
    badgeTextHex: '#5E463F',
  },
  {
    key: 'medium',
    bgGradient: 'linear-gradient(180deg, #DDA884 0%, #CF956F 55%, #C0835D 100%)',
    skinBaseHex: '#CF956F',
    borderHex: '#B67D59',
    badgeTextHex: '#422B1E',
  },
  {
    key: 'deep',
    bgGradient: 'linear-gradient(180deg, #7B4A37 0%, #653928 55%, #512C1E 100%)',
    skinBaseHex: '#633827',
    borderHex: '#482518',
    badgeTextHex: '#FAF7F2',
  },
];

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean;
  const num = parseInt(full, 16);
  if (Number.isNaN(num)) return [180, 90, 100];
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

function mixHex(hexA: string, hexB: string, weightA: number): string {
  const [r1, g1, b1] = hexToRgb(hexA);
  const [r2, g2, b2] = hexToRgb(hexB);
  const w = Math.max(0, Math.min(1, weightA));
  const r = Math.round(r1 * w + r2 * (1 - w));
  const g = Math.round(g1 * w + g2 * (1 - w));
  const b = Math.round(b1 * w + b2 * (1 - w));
  return `rgb(${r}, ${g}, ${b})`;
}

/**
 * Calibrate pigment opacity & undertone interplay against Fair, Medium, and Deep complexions
 */
function getToneAdjustedSwatchColor(
  shadeHex: string,
  skinBaseHex: string,
  skinKey: SkinToneKey,
  finish: FinishType,
  shadeId: string
): string {
  const isClear = shadeId.includes('clear-gloss');
  const isGlitter = shadeId.includes('glitter-gloss');

  if (isClear) {
    return mixHex('#FFFFFF', skinBaseHex, 0.16);
  }
  if (isGlitter) {
    return mixHex('#F4E7EE', skinBaseHex, 0.34);
  }

  const isGlossy = finish === 'Glossy' || finish === 'Dewy' || finish === 'Shimmer' || finish === 'Luminous';
  // Glosses let more natural skin warmth filter through; velvet/matte retain dense pigment
  const pigmentWeight = isGlossy
    ? skinKey === 'fair'
      ? 0.72
      : skinKey === 'medium'
      ? 0.68
      : 0.62
    : skinKey === 'fair'
    ? 0.94
    : skinKey === 'medium'
    ? 0.9
    : 0.85;

  return mixHex(shadeHex, skinBaseHex, pigmentWeight);
}

function getSwatchTextureStyle(finish: FinishType, color: string, shadeId: string): React.CSSProperties {
  const isGloss = finish === 'Glossy' || finish === 'Dewy';
  const isShimmer = finish === 'Shimmer' || finish === 'Luminous' || shadeId.includes('glitter');
  const isCreamSatin = finish === 'Creamy' || finish === 'Satin';

  if (isShimmer) {
    return {
      background: `
        radial-gradient(circle at 22% 38%, rgba(255,255,255,0.85) 0 1.2px, transparent 1.6px),
        radial-gradient(circle at 46% 62%, rgba(255,244,224,0.9) 0 1.4px, transparent 1.8px),
        radial-gradient(circle at 68% 34%, rgba(255,255,255,0.92) 0 1.3px, transparent 1.7px),
        radial-gradient(circle at 82% 58%, rgba(255,240,232,0.85) 0 1.1px, transparent 1.5px),
        linear-gradient(180deg, rgba(255,255,255,0.52) 0%, rgba(255,255,255,0.08) 38%, rgba(0,0,0,0.08) 100%),
        ${color}
      `,
      boxShadow: 'inset 0 2px 3px rgba(255,255,255,0.65), 0 2px 5px rgba(22,18,20,0.16)',
    };
  }

  if (isGloss) {
    return {
      background: `
        linear-gradient(180deg, rgba(255,255,255,0.68) 0%, rgba(255,255,255,0.16) 28%, rgba(255,255,255,0) 56%, rgba(255,255,255,0.22) 86%, rgba(0,0,0,0.1) 100%),
        ${color}
      `,
      boxShadow: 'inset 0 2px 4px rgba(255,255,255,0.72), 0 3px 6px rgba(22,18,20,0.16)',
    };
  }

  if (isCreamSatin) {
    return {
      background: `
        linear-gradient(180deg, rgba(255,255,255,0.34) 0%, rgba(255,255,255,0.08) 45%, rgba(0,0,0,0.12) 100%),
        ${color}
      `,
      boxShadow: 'inset 0 1px 2px rgba(255,255,255,0.42), 0 1.5px 4px rgba(22,18,20,0.14)',
    };
  }

  // Velvet / Matte rich opaque texture
  return {
    background: `
      linear-gradient(180deg, rgba(255,255,255,0.12) 0%, rgba(0,0,0,0.06) 60%, rgba(0,0,0,0.16) 100%),
      ${color}
    `,
    boxShadow: '0 1px 3px rgba(22,18,20,0.15)',
  };
}

export const LipShadeStudio: React.FC = () => {
  const { products } = useCatalog();
  const { language, t, formatPrice } = useLanguage();
  const { addToCart, toggleWishlist, isInWishlist, showToast } = useStore();

  const [categoryFilter, setCategoryFilter] = useState<LipStudioFilter>('all');
  const [justAdded, setJustAdded] = useState(false);
  const addedTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (addedTimerRef.current !== null) window.clearTimeout(addedTimerRef.current);
    };
  }, []);

  // Build ordered list of all lipsticks & lip glosses with unique shade keys
  const allEntries = useMemo<ShadeEntry[]>(() => {
    const lipProducts = products.filter(
      (p) => p.category === 'lipsticks' || p.category === 'lip-gloss-tints'
    );
    const list: ShadeEntry[] = [];
    for (const product of lipProducts) {
      for (const shade of product.shades) {
        list.push({
          key: `${product.id}__${shade.id}`,
          product,
          shade,
        });
      }
    }
    return list;
  }, [products]);

  const filteredEntries = useMemo(() => {
    if (categoryFilter === 'all') return allEntries;
    return allEntries.filter((e) => e.product.category === categoryFilter);
  }, [allEntries, categoryFilter]);

  const [selectedKey, setSelectedKey] = useState<string>(() => {
    const defaultEntry =
      allEntries.find((e) => e.shade.id === 'nude-pink-np101') || allEntries[0];
    return defaultEntry?.key || '';
  });

  const activeEntry = useMemo(() => {
    return (
      filteredEntries.find((e) => e.key === selectedKey) ||
      filteredEntries[0] ||
      allEntries[0]
    );
  }, [allEntries, filteredEntries, selectedKey]);

  // 5 neighboring shades (centering around active shade) shown stacked on all 3 skin tones
  const comparisonWindow = useMemo(() => {
    if (filteredEntries.length <= 5) return filteredEntries;
    const idx = Math.max(
      0,
      filteredEntries.findIndex((e) => e.key === activeEntry?.key)
    );
    const start = Math.max(0, Math.min(filteredEntries.length - 5, idx - 2));
    return filteredEntries.slice(start, start + 5);
  }, [activeEntry?.key, filteredEntries]);

  if (!activeEntry) return null;

  const { product: activeProduct, shade: activeShade } = activeEntry;
  const wishlisted = isInWishlist(activeProduct.id);
  const productImage = activeShade.image || activeProduct.images[0];
  const discountPct = activeProduct.originalPrice
    ? Math.round(((activeProduct.originalPrice - activeProduct.price) / activeProduct.originalPrice) * 100)
    : 0;

  const handleSelectEntry = (entryKey: string) => {
    setSelectedKey(entryKey);
    setJustAdded(false);
  };

  const handleFilterChange = (nextFilter: LipStudioFilter) => {
    setCategoryFilter(nextFilter);
    setJustAdded(false);
    const nextList =
      nextFilter === 'all'
        ? allEntries
        : allEntries.filter((e) => e.product.category === nextFilter);
    if (nextList.length > 0 && !nextList.some((e) => e.key === selectedKey)) {
      setSelectedKey(nextList[0].key);
    }
  };

  const handleAddActiveToBag = () => {
    addToCart(activeProduct.id, activeShade.id, 1, true);
    setJustAdded(true);
    showToast(`${activeProduct.name[language]} (${activeShade.name[language]}) — ${t.product.addedToBag}`);
    if (addedTimerRef.current !== null) window.clearTimeout(addedTimerRef.current);
    addedTimerRef.current = window.setTimeout(() => {
      setJustAdded(false);
      addedTimerRef.current = null;
    }, 1400);
  };

  return (
    <section
      id="find-your-perfect-lip-shade"
      className="w-full max-w-[1440px] mx-auto px-3 sm:px-6 lg:px-8 space-y-6 sm:space-y-8 scroll-mt-24"
    >
      <div className="w-full max-w-full min-w-0 rounded-2xl sm:rounded-3xl bg-white border border-[#D4CFC7] p-4 sm:p-8 lg:p-10 space-y-6 sm:space-y-8 shadow-xs">
        {/* Header + Filter Switch + Studio Reference Thumbnail */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5 border-b border-[#EAE7E0] pb-6 w-full max-w-full min-w-0">
          <div className="space-y-2 max-w-2xl min-w-0">
            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#7A233E]">
              {t.lipStudio.kicker}
            </p>
            <h2 className="split font-display text-2xl sm:text-4xl font-semibold text-[#161214]">
              {t.lipStudio.title}
            </h2>
            <p className="text-sm sm:text-base text-[#2F2A2C] leading-relaxed">
              {t.lipStudio.subtitle}
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 shrink-0 min-w-0">
            <div
              role="group"
              aria-label={t.lipStudio.title}
              className="grid grid-cols-3 sm:inline-flex items-center gap-1.5 bg-[#FAF7F2] border border-[#D4CFC7] p-1 rounded-xl"
            >
              {(
                [
                  { id: 'all', label: t.lipStudio.allTab },
                  { id: 'lipsticks', label: t.lipStudio.lipsticksTab },
                  { id: 'lip-gloss-tints', label: t.lipStudio.glossesTab },
                ] as const
              ).map((tab) => {
                const active = categoryFilter === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => handleFilterChange(tab.id)}
                    aria-pressed={active}
                    className={`px-3 sm:px-4 py-2 min-h-[40px] rounded-lg text-xs font-bold text-center whitespace-nowrap transition-all cursor-pointer ${
                      active
                        ? 'bg-[#7A233E] text-white shadow-xs'
                        : 'text-[#161214] hover:bg-[#F0EEE9]'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Circular Interactive Shade Selector Strip */}
        <div className="w-full max-w-full min-w-0 rounded-2xl bg-[#FAF7F2] border border-[#D4CFC7] p-4 sm:p-5 space-y-3.5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <p className="text-xs font-bold text-[#161214] flex flex-wrap items-center gap-2">
              <span className="text-[#7A233E] uppercase tracking-wider">
                {t.lipStudio.selectedShadeLabel}:
              </span>
              <span
                className="inline-block w-3.5 h-3.5 rounded-full border border-[#161214]/30 shrink-0"
                style={{ backgroundColor: activeShade.hex }}
              />
              <span>
                {activeShade.code ? `${activeShade.code} · ` : ''}
                {activeShade.name[language]}
              </span>
              <span className="text-[#5E463F] font-semibold">
                ({activeShade.finishLabel[language]})
              </span>
            </p>
            <p className="text-[11px] font-medium text-[#524B4E]">
              {filteredEntries.length} {language === 'ur' ? 'دستیاب شیڈز' : 'shades available'}
            </p>
          </div>

          {/* All Circular Color Swatches */}
          <div
            role="group"
            aria-label={t.product.selectShade}
            className="flex flex-wrap items-center gap-2 sm:gap-2.5"
          >
            {filteredEntries.map((entry) => {
              const isSelected = entry.key === activeEntry.key;
              const isGloss =
                entry.product.category === 'lip-gloss-tints' ||
                entry.shade.finish === 'Glossy' ||
                entry.shade.finish === 'Shimmer' ||
                entry.shade.finish === 'Luminous';
              return (
                <button
                  key={entry.key}
                  type="button"
                  onClick={() => handleSelectEntry(entry.key)}
                  title={`${entry.shade.code ? `${entry.shade.code} · ` : ''}${entry.shade.name[language]} (${entry.shade.finishLabel[language]})`}
                  aria-label={`${entry.shade.code || ''} ${entry.shade.name[language]}`}
                  aria-pressed={isSelected}
                  className={`relative w-9 h-9 rounded-full p-0.5 transition-all cursor-pointer shrink-0 ${
                    isSelected
                      ? 'ring-2 ring-[#7A233E] ring-offset-2 ring-offset-[#FAF7F2] scale-110'
                      : 'hover:scale-110 opacity-90 hover:opacity-100'
                  }`}
                >
                  <span
                    className="block w-full h-full rounded-full border border-[#161214]/25 shadow-inner relative overflow-hidden"
                    style={{ backgroundColor: entry.shade.hex }}
                  >
                    {isGloss && (
                      <span className="absolute inset-x-1 top-1 h-2 rounded-full bg-white/55 pointer-events-none" />
                    )}
                  </span>
                </button>
              );
            })}
          </div>

          <p className="text-[11px] text-[#524B4E] leading-relaxed">
            {t.lipStudio.compareHelper}
          </p>
        </div>

        {/* Main Studio Grid: 3-Skin-Tone Swatch Comparison (Left/Top 8 cols) + Live Paired Product Card (Right 4 cols) */}
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start w-full max-w-full min-w-0">
          {/* 3 Skin Tone Comparison Columns (Swipeable on mobile, 3-up side-by-side on md+) */}
          <div className="xl:col-span-8 space-y-3 w-full max-w-full min-w-0">
            <div className="flex md:grid md:grid-cols-3 gap-3.5 sm:gap-4 overflow-x-auto md:overflow-visible snap-x snap-mandatory pb-2 md:pb-0 w-full max-w-full min-w-0">
              {SKIN_TONE_CONFIG.map((tone) => {
                const activeToneColor = getToneAdjustedSwatchColor(
                  activeShade.hex,
                  tone.skinBaseHex,
                  tone.key,
                  activeShade.finish,
                  activeShade.id
                );
                const activeLipStyle = getSwatchTextureStyle(
                  activeShade.finish,
                  activeToneColor,
                  activeShade.id
                );

                return (
                  <div
                    key={tone.key}
                    className="shrink-0 w-[82vw] max-w-[300px] md:w-full md:max-w-full min-w-0 snap-center rounded-2xl border border-[#D4CFC7] bg-[#FAF7F2] overflow-hidden flex flex-col justify-between"
                  >
                    {/* Tone Header */}
                    <div className="px-4 py-3 border-b border-[#EAE7E0] bg-white">
                      <p className="font-display text-sm sm:text-base font-bold text-[#161214] text-center">
                        {t.lipStudio.skinTones[tone.key]}
                      </p>
                      <p className="text-[10px] sm:text-[11px] text-[#524B4E] text-center line-clamp-1 mt-0.5">
                        {t.lipStudio.toneNotes[tone.key]}
                      </p>
                    </div>

                    {/* Forearm Skin Canvas with Stacked Swatch Bars */}
                    <div
                      className="relative px-4 py-5 flex-1 flex flex-col items-center justify-center gap-2.5"
                      style={{
                        background: tone.bgGradient,
                      }}
                    >
                      {/* Subtle skin light reflection */}
                      <div
                        className="pointer-events-none absolute inset-y-0 left-1/4 w-1/3 opacity-25"
                        style={{
                          background:
                            'linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.5) 50%, transparent 100%)',
                        }}
                      />

                      {comparisonWindow.map((entry) => {
                        const isCurrent = entry.key === activeEntry.key;
                        const barColor = getToneAdjustedSwatchColor(
                          entry.shade.hex,
                          tone.skinBaseHex,
                          tone.key,
                          entry.shade.finish,
                          entry.shade.id
                        );
                        const barStyle = getSwatchTextureStyle(
                          entry.shade.finish,
                          barColor,
                          entry.shade.id
                        );

                        return (
                          <button
                            key={`${tone.key}-${entry.key}`}
                            type="button"
                            onClick={() => handleSelectEntry(entry.key)}
                            aria-pressed={isCurrent}
                            className={`relative z-10 w-full max-w-[200px] text-center group/swatch cursor-pointer transition-transform ${
                              isCurrent ? 'scale-[1.03]' : 'hover:scale-[1.02]'
                            }`}
                          >
                            {/* Realistic Lipstick / Lip Gloss Stroke */}
                            <div
                              className={`h-8 sm:h-9 w-full rounded-[14px] transition-all ${
                                isCurrent
                                  ? 'ring-2 ring-white/90 shadow-md'
                                  : 'opacity-90 group-hover/swatch:opacity-100'
                              }`}
                              style={barStyle}
                            />
                            {/* Shade Name Underneath Swatch */}
                            <span
                              className={`mt-1 inline-block px-2 py-0.5 rounded-md text-[10px] sm:text-[11px] font-bold tracking-tight transition-colors ${
                                isCurrent
                                  ? 'bg-[#161214] text-white'
                                  : tone.key === 'deep'
                                  ? 'bg-[#161214]/45 text-white'
                                  : 'bg-white/75 text-[#161214]'
                              }`}
                            >
                              {entry.shade.name[language]}
                            </span>
                          </button>
                        );
                      })}
                    </div>

                    {/* Active Shade Close-Up Realistic Lip Swatch Preview + Code Footer */}
                    <div className="px-4 py-3.5 bg-white border-t border-[#EAE7E0] flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-[#161214] truncate">
                          {activeShade.name[language]}
                        </p>
                        <p className="text-[11px] font-semibold text-[#7A233E] truncate">
                          {activeShade.code ? `${t.lipStudio.shadeCodeLabel}: ${activeShade.code} · ` : ''}
                          {activeShade.finishLabel[language]}
                        </p>
                      </div>

                      {/* Tactile Sculpted Lip Swatch Pill */}
                      <div
                        className="w-12 h-7 rounded-full shrink-0 border border-[#161214]/15"
                        style={activeLipStyle}
                        title={`${activeShade.name[language]} on ${t.lipStudio.skinTones[tone.key]}`}
                      />
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Real Studio Photography Reference Callout */}
            <div className="rounded-2xl bg-[#FAF7F2] border border-[#D4CFC7] p-3 sm:p-4 flex flex-col sm:flex-row items-center gap-3 sm:gap-4">
              <div className="w-full sm:w-28 aspect-[4/3] rounded-xl overflow-hidden bg-[#F0EEE9] border border-[#D4CFC7] shrink-0">
                <img
                  src={getSmallImageUrl(IMAGES.threeSkinTonesSwatch)}
                  width={360}
                  height={268}
                  alt={t.lipStudio.referenceCaption}
                  loading="lazy"
                  decoding="async"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="space-y-1 text-center sm:text-start min-w-0 flex-1">
                <p className="text-xs font-bold text-[#161214]">
                  {t.lipStudio.referenceCaption}
                </p>
                <p className="text-[11px] text-[#524B4E] leading-relaxed">
                  {language === 'ur'
                    ? 'میٹ، ویلوٹ، کریمی، ساٹن، شمر، گلیٹر اور پیپٹائڈ پلمپنگ گلوس کے تمام شیڈز ہلکی، گندمی اور گہری رنگتوں پر قدرتی روشنی کے مطابق آزمائے گئے ہیں۔'
                    : 'Every Matte, Velvet, Creamy, Satin, Glossy, Shimmer, Glitter, and Plumping shade is calibrated for authentic payoff across Fair, Medium, and Deep complexions.'}
                </p>
              </div>
            </div>
          </div>

          {/* Right 4 Columns: Live Paired Lipstick / Lip Gloss Product Card */}
          <div className="xl:col-span-4 rounded-2xl bg-[#FAF7F2] border border-[#D4CFC7] p-4 sm:p-6 space-y-4 w-full max-w-full min-w-0">
            <div className="flex items-center justify-between gap-2 text-[11px] font-bold">
              <span className="uppercase tracking-[0.14em] text-[#7A233E]">
                {t.lipStudio.featuredProductLabel}
              </span>
              <span className="inline-flex items-center gap-1 tabular-nums text-[#161214]">
                <Star className="w-3.5 h-3.5 fill-[#C9A45C] text-[#C9A45C]" />
                <span>{activeProduct.rating.toFixed(1)}</span>
                <span className="text-[#524B4E]">({activeProduct.reviewCount})</span>
              </span>
            </div>

            {/* Live Product Photo Updating With Selected Shade */}
            <Link
              to={`/product/${activeProduct.slug}?shade=${encodeURIComponent(activeShade.id)}`}
              className="block relative aspect-[4/3] w-full rounded-xl overflow-hidden bg-white border border-[#D4CFC7]"
            >
              <img
                src={productImage}
                srcSet={getResponsiveSrcSet(productImage)}
                sizes="(max-width: 1280px) 90vw, 400px"
                width={760}
                height={568}
                alt={`${activeProduct.name[language]} — ${activeShade.name[language]}`}
                loading="lazy"
                decoding="async"
                referrerPolicy="no-referrer"
                onError={(e) => {
                  if (activeProduct.images[0] && e.currentTarget.src !== activeProduct.images[0]) {
                    e.currentTarget.srcset = '';
                    e.currentTarget.src = activeProduct.images[0];
                  }
                }}
                className="w-full h-full object-cover transition-transform duration-500 hover:scale-105"
              />
              {discountPct > 0 && (
                <span className="absolute top-2.5 start-2.5 rounded-md bg-white/95 border border-[#D4CFC7] px-2 py-0.5 text-[11px] font-bold text-[#7A233E]">
                  -{discountPct}%
                </span>
              )}
              {!productImage && (
                <div className="w-full h-full flex items-center justify-center bg-[#F6ECF0]">
                  <Sparkles className="w-6 h-6 text-[#7A233E]" />
                </div>
              )}
            </Link>

            <div className="space-y-2">
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#7A233E]">
                {activeProduct.brand} · {t.categories[activeProduct.category]}
              </p>
              <Link
                to={`/product/${activeProduct.slug}?shade=${encodeURIComponent(activeShade.id)}`}
                className="block"
              >
                <h3 className="font-display text-xl font-bold text-[#161214] hover:text-[#7A233E] transition-colors leading-snug">
                  {activeProduct.name[language]}
                </h3>
              </Link>
              <p className="text-xs text-[#2F2A2C] leading-relaxed line-clamp-2">
                {activeProduct.description[language]}
              </p>
            </div>

            {/* Selected Shade + Product's Quick Circular Swatches */}
            <div className="pt-3 border-t border-[#E0DCD3] space-y-2.5">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-bold text-[#161214] truncate">
                  {activeShade.code ? `${activeShade.code} · ` : ''}
                  {activeShade.name[language]}
                </span>
                <span className="font-semibold text-[#7A233E] shrink-0">
                  {activeShade.finishLabel[language]}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {activeProduct.shades.map((s) => {
                  const key = `${activeProduct.id}__${s.id}`;
                  const active = s.id === activeShade.id;
                  return (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => handleSelectEntry(key)}
                      title={s.code ? `${s.code} · ${s.name[language]}` : s.name[language]}
                      aria-label={s.code ? `${s.code} ${s.name[language]}` : s.name[language]}
                      aria-pressed={active}
                      className={`w-8 h-8 rounded-full p-0.5 transition-all cursor-pointer ${
                        active
                          ? 'ring-2 ring-[#7A233E] ring-offset-2 ring-offset-[#FAF7F2] scale-110'
                          : 'hover:scale-110'
                      }`}
                    >
                      <span
                        className="block w-full h-full rounded-full border border-[#161214]/25"
                        style={{ backgroundColor: s.hex }}
                      />
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Price & Action Buttons */}
            <div className="pt-3 border-t border-[#E0DCD3] space-y-3">
              <div className="flex items-baseline justify-between gap-2 tabular-nums">
                <div className="flex items-baseline gap-2">
                  <span className="text-xl font-extrabold text-[#161214]">
                    {formatPrice(activeProduct.price)}
                  </span>
                  {activeProduct.originalPrice && (
                    <span className="text-xs font-bold text-[#524B4E] line-through">
                      {formatPrice(activeProduct.originalPrice)}
                    </span>
                  )}
                </div>
                <span className="text-[11px] font-semibold text-[#5E463F]">
                  {activeProduct.size}
                </span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleAddActiveToBag}
                  className={`flex-1 inline-flex items-center justify-center gap-2 rounded-full px-4 py-3 min-h-[44px] text-xs font-bold text-white transition-all active:scale-[0.98] cursor-pointer ${
                    justAdded ? 'bg-[#7A233E]' : 'bg-[#161214] hover:bg-[#7A233E]'
                  }`}
                >
                  {justAdded ? <Check className="w-4 h-4" /> : <ShoppingBag className="w-4 h-4" />}
                  <span>{justAdded ? t.product.addedToBag : t.product.addToBag}</span>
                </button>

                <button
                  type="button"
                  onClick={() => toggleWishlist(activeProduct.id)}
                  aria-label={wishlisted ? t.product.savedInWishlist : t.product.addToWishlist}
                  className={`p-3 min-w-[44px] min-h-[44px] rounded-full border flex items-center justify-center transition-colors cursor-pointer ${
                    wishlisted
                      ? 'border-[#B91C1C] bg-[#FEF2F2] text-[#B91C1C]'
                      : 'border-[#C7C0B6] bg-white text-[#161214] hover:bg-[#F6ECF0]'
                  }`}
                >
                  <Heart className={`w-4 h-4 ${wishlisted ? 'fill-[#B91C1C]' : ''}`} />
                </button>
              </div>

              <Link
                to={`/product/${activeProduct.slug}?shade=${encodeURIComponent(activeShade.id)}`}
                className="inline-flex items-center justify-center gap-1.5 w-full text-xs font-bold text-[#7A233E] hover:text-[#161214] pt-1 transition-colors"
              >
                <span>{t.lipStudio.viewProduct}</span>
                <ArrowRight className="w-3.5 h-3.5 rtl:rotate-180" />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
