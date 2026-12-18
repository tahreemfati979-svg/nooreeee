import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowDown, ChevronDown, Repeat } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { Product } from '../types';
import { registerScrollTriggerInstance, smoothScrollToTarget } from '../utils/smoothScroll';
import { ProductCard } from './ProductCard';

gsap.registerPlugin(ScrollTrigger);
registerScrollTriggerInstance(ScrollTrigger);

interface LayeredProductGridProps {
  products: Product[];
  gridClassName?: string;
  defaultInfiniteLoop?: boolean;
  showLoopControls?: boolean;
  afterSectionId?: string;
}

function getColsCount(): number {
  if (typeof window === 'undefined') return 4;
  return window.innerWidth >= 1024 ? 4 : 2;
}

function isTabletOrDesktop(): boolean {
  if (typeof window === 'undefined') return true;
  return window.innerWidth >= 768;
}

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

const PANEL_SURFACES = [
  'bg-[#FAF7F2]',
  'bg-white',
  'bg-[#F6ECF0]',
  'bg-[#F3ECE4]',
];

/**
 * Renders products in side-by-side responsive rows (`2` per row on mobile/tablet, `4` per row
 * on desktop) in natural non-overlapping document flow with subtle ScrollTrigger elevation
 * that keeps every product row at full visibility across upward and downward scrolling.
 */
export const LayeredProductGrid: React.FC<LayeredProductGridProps> = ({
  products,
  gridClassName = 'grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-5 lg:gap-6',
  defaultInfiniteLoop = false,
  showLoopControls = true,
  afterSectionId,
}) => {
  const { language } = useLanguage();
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [cols, setCols] = useState<number>(getColsCount);
  const [allowMotion, setAllowMotion] = useState<boolean>(isTabletOrDesktop);
  const [loopEnabled, setLoopEnabled] = useState<boolean>(defaultInfiniteLoop);

  useEffect(() => {
    setLoopEnabled(defaultInfiniteLoop);
  }, [defaultInfiniteLoop]);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const mqDesktop = window.matchMedia('(min-width: 1024px)');
    const mqTablet = window.matchMedia('(min-width: 768px)');
    const syncCols = () => setCols(mqDesktop.matches ? 4 : 2);
    const syncMotion = () => setAllowMotion(mqTablet.matches);
    syncCols();
    syncMotion();
    mqDesktop.addEventListener('change', syncCols);
    mqTablet.addEventListener('change', syncMotion);
    return () => {
      mqDesktop.removeEventListener('change', syncCols);
      mqTablet.removeEventListener('change', syncMotion);
    };
  }, []);

  const productPanels = useMemo(() => {
    const chunks: Product[][] = [];
    for (let i = 0; i < products.length; i += cols) {
      chunks.push(products.slice(i, i + cols));
    }
    return chunks;
  }, [cols, products]);

  const canAnimateLayers =
    allowMotion && productPanels.length > 1 && !prefersReducedMotion();
  const loopActive = canAnimateLayers && loopEnabled;

  // Append a live React-managed copy of panel[0] at the end only when infinite looping is explicitly enabled
  const renderedPanels = useMemo(() => {
    const list = productPanels.map((rowProducts, idx) => ({
      rowProducts,
      panelNumber: idx + 1,
      isLoopCopy: false,
      key: `panel-${idx}-${rowProducts.map((p) => p.id).join('-')}`,
    }));
    if (loopActive && productPanels[0]) {
      list.push({
        rowProducts: productPanels[0],
        panelNumber: 1,
        isLoopCopy: true,
        key: `panel-loop-copy-${productPanels[0].map((p) => p.id).join('-')}`,
      });
    }
    return list;
  }, [loopActive, productPanels]);

  const panelsKey = useMemo(
    () => `${cols}:${loopActive ? 'loop' : 'linear'}:${products.map((p) => p.id).join(',')}`,
    [cols, loopActive, products]
  );

  const jumpPastProducts = () => {
    if (afterSectionId) {
      const target = document.getElementById(afterSectionId);
      if (target) {
        smoothScrollToTarget(target, 'top 96px');
        return;
      }
    }
    const container = containerRef.current;
    if (container) {
      const bottomY = container.getBoundingClientRect().bottom + window.scrollY + 24;
      smoothScrollToTarget(bottomY);
    }
  };

  useLayoutEffect(() => {
    const container = containerRef.current;
    if (!container || !canAnimateLayers) {
      return;
    }

    let cleanupScrollListener: (() => void) | null = null;

    const ctx = gsap.context(() => {
      const panels = gsap.utils.toArray<HTMLElement>('.product-layered-panel', container);
      if (panels.length <= 1) return;

      // Guarantee every panel stays at full opacity & crisp geometry (no overlapping pin layers)
      panels.forEach((panel) => {
        gsap.set(panel, { opacity: 1, scale: 1, clearProps: 'transform,opacity' });
        gsap.fromTo(
          panel,
          { y: 18 },
          {
            y: 0,
            duration: 0.45,
            ease: 'power2.out',
            immediateRender: false,
            clearProps: 'transform',
            scrollTrigger: {
              trigger: panel,
              start: 'top 94%',
              once: true,
              invalidateOnRefresh: true,
            },
          }
        );
      });

      // Optional user-toggled down-scroll wrap back to panel 1 without sticky pin conflicts
      if (loopActive) {
        const lastPanel = panels[panels.length - 1];
        let lastY = window.scrollY;
        let isWrapping = false;

        const wrapTrigger = ScrollTrigger.create({
          trigger: container,
          start: 'top 96px',
          endTrigger: lastPanel,
          end: 'top 96px',
          invalidateOnRefresh: true,
        });

        const onScroll = () => {
          const currentY = window.scrollY;
          const scrollingDown = currentY > lastY;
          lastY = currentY;
          if (isWrapping || !scrollingDown) return;

          const startScroll = wrapTrigger.start;
          const endScroll = wrapTrigger.end;
          if (!Number.isFinite(startScroll) || !Number.isFinite(endScroll) || endScroll <= startScroll + 40) {
            return;
          }

          if (currentY >= endScroll - 2 && currentY <= endScroll + 160) {
            isWrapping = true;
            window.scrollTo({ top: Math.max(0, startScroll + 2), behavior: 'auto' });
            window.requestAnimationFrame(() => {
              lastY = window.scrollY;
              isWrapping = false;
            });
          }
        };

        window.addEventListener('scroll', onScroll, { passive: true });
        cleanupScrollListener = () => window.removeEventListener('scroll', onScroll);
      }

      window.requestAnimationFrame(() => {
        ScrollTrigger.refresh();
      });
    }, container);

    return () => {
      if (cleanupScrollListener) cleanupScrollListener();
      ctx.revert();
    };
  }, [canAnimateLayers, loopActive, panelsKey, productPanels.length]);

  return (
    <div className="relative z-10 space-y-3">
      {showLoopControls && canAnimateLayers && (
        <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-xs">
          <div className="flex items-center gap-2 text-[#524B4E] font-medium">
            <span>
              {language === 'ur'
                ? `${productPanels.length} پرتوں والی قطاریں`
                : `${productPanels.length} curated product rows`}
            </span>
            <span aria-hidden="true">·</span>
            <span>
              {language === 'ur'
                ? 'نیچے سکرول کریں'
                : 'Scroll naturally to browse'}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setLoopEnabled((v) => !v)}
              aria-pressed={loopEnabled}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 min-h-[40px] text-xs font-semibold transition-all active:scale-[0.97] cursor-pointer whitespace-nowrap ${
                loopEnabled
                  ? 'border-[#7A233E] bg-[#F6ECF0] text-[#7A233E]'
                  : 'border-[#C7C0B6] bg-white text-[#161214] hover:bg-[#F6ECF0]'
              }`}
            >
              <Repeat className="w-3.5 h-3.5" />
              <span>
                {language === 'ur'
                  ? loopEnabled
                    ? 'مسلسل لوپ: آن'
                    : 'مسلسل لوپ: آف'
                  : loopEnabled
                  ? 'Infinite Loop: On'
                  : 'Infinite Loop: Off'}
              </span>
            </button>

            {loopActive && (
              <button
                type="button"
                onClick={jumpPastProducts}
                className="inline-flex items-center gap-1 rounded-lg border border-[#161214] bg-white px-3 py-2 min-h-[40px] text-xs font-semibold text-[#161214] hover:bg-[#F6ECF0] active:scale-[0.97] transition-all cursor-pointer whitespace-nowrap"
              >
                <span>{language === 'ur' ? 'آگے بڑھیں' : 'Skip Past'}</span>
                <ArrowDown className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      )}

      <div
        ref={containerRef}
        data-testid="layered-product-grid"
        className="relative space-y-4 sm:space-y-5"
      >
        {renderedPanels.map(({ rowProducts, panelNumber, isLoopCopy, key }, rowIdx) => {
          const surfaceClass = PANEL_SURFACES[(panelNumber - 1) % PANEL_SURFACES.length];
          const formattedIdx = String(panelNumber).padStart(2, '0');
          const formattedTotal = String(productPanels.length).padStart(2, '0');

          return (
            <div key={key} className="relative">
              <section
                data-testid="product-layered-panel"
                aria-label={
                  isLoopCopy
                    ? `Products row ${formattedIdx} (loop restart)`
                    : `Products row ${formattedIdx}`
                }
                className={`product-layered-panel relative ${surfaceClass} border border-[#D4CFC7] rounded-2xl sm:rounded-3xl px-2.5 sm:px-5 lg:px-6 pt-3 pb-5 sm:pt-4 sm:pb-6 shadow-[0_14px_34px_-22px_rgba(22,18,20,0.16)]`}
              >
                <div className="flex items-center justify-between gap-2 pb-2.5 sm:pb-3 text-[11px] sm:text-xs font-bold text-[#7A233E]">
                  <span className="tabular-nums tracking-wide">
                    {formattedIdx} / {formattedTotal}
                    {isLoopCopy
                      ? language === 'ur'
                        ? ' · دوبارہ آغاز'
                        : ' · Seamless Loop'
                      : ''}
                  </span>

                  {rowIdx === 0 && canAnimateLayers && (
                    <span className="inline-flex items-center gap-1 text-[#524B4E] font-semibold">
                      <span>{language === 'ur' ? 'سکرول کریں' : 'Scroll down'}</span>
                      <ChevronDown className="w-4 h-4 text-[#7A233E]" />
                    </span>
                  )}
                </div>

                <div className={`grid ${gridClassName}`}>
                  {rowProducts.map((product) => (
                    <ProductCard key={`${key}-${product.id}`} product={product} />
                  ))}
                </div>
              </section>
            </div>
          );
        })}
      </div>
    </div>
  );
};
