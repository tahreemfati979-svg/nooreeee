import React, { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { useLanguage } from '../context/LanguageContext';
import { useStore } from '../context/StoreContext';
import { registerScrollTriggerInstance } from '../utils/smoothScroll';

export const ScrollIndicator: React.FC = () => {
  const { language } = useLanguage();
  const { pathname } = useLocation();
  const { isCartDrawerOpen, isSearchOpen, quickViewProductId, legalDoc } = useStore();
  const [isSmUp, setIsSmUp] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 640 : false
  );

  const containerRef = useRef<HTMLDivElement | null>(null);
  const windmillRef = useRef<SVGSVGElement | null>(null);
  const arrowRef = useRef<SVGSVGElement | null>(null);
  const textRef = useRef<HTMLSpanElement | null>(null);

  const anyOverlayOpen =
    isCartDrawerOpen || isSearchOpen || Boolean(quickViewProductId) || Boolean(legalDoc);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const mq = window.matchMedia('(min-width: 640px)');
    const sync = () => setIsSmUp(mq.matches);
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  useEffect(() => {
    if (!isSmUp) return;

    const scope = containerRef.current;
    const windmill = windmillRef.current;
    const arrow = arrowRef.current;
    const label = textRef.current;
    if (!scope || !windmill || !arrow || !label) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    let cancelled = false;
    let revertCtx: (() => void) | undefined;

    const timer = window.setTimeout(async () => {
      if (cancelled) return;
      const [{ default: gsap }, { ScrollTrigger }] = await Promise.all([
        import('gsap'),
        import('gsap/ScrollTrigger'),
      ]);
      if (cancelled) return;
      gsap.registerPlugin(ScrollTrigger);
      registerScrollTriggerInstance(ScrollTrigger);

      const triggerEl = document.getElementById('smooth-content') || document.documentElement;
      let inZone = false;
      let prevDirection = 1;

      const ctx = gsap.context(() => {
        gsap
          .timeline({
            scrollTrigger: {
              trigger: triggerEl,
              start: 'top top',
              end: 'bottom bottom',
              scrub: true,
              invalidateOnRefresh: true,
              onEnter: () => {
                inZone = true;
              },
              onLeave: () => {
                inZone = false;
              },
              onEnterBack: () => {
                inZone = true;
              },
              onLeaveBack: () => {
                inZone = false;
              },
              onUpdate: (self) => {
                if (textRef.current) {
                  const formatted = self.progress.toFixed(2);
                  textRef.current.textContent =
                    language === 'ur' ? `اسکرول ${formatted}` : `progress ${formatted}`;
                }
                inZone = self.progress > 0 && self.progress < 1;
                if (self.direction !== prevDirection && arrowRef.current) {
                  gsap.to(arrowRef.current, {
                    rotation: self.direction === 1 ? 0 : -180,
                    duration: 0.2,
                  });
                  prevDirection = self.direction;
                }
              },
            },
          })
          .to(windmill, {
            rotation: 360,
            ease: 'none',
            duration: 4,
          });

        ScrollTrigger.create({
          start: 0,
          end: 'max',
          onUpdate: (self) => {
            if (self.direction !== prevDirection && !inZone && arrowRef.current) {
              gsap.to(arrowRef.current, {
                rotation: self.direction === 1 ? 0 : -180,
                duration: 0.2,
              });
              prevDirection = self.direction;
            }
          },
        });
      }, scope);

      revertCtx = () => ctx.revert();
    }, 300);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      revertCtx?.();
    };
  }, [isSmUp, language, pathname]);

  if (!isSmUp) {
    return null;
  }

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className={`pointer-events-none fixed bottom-5 lg:bottom-6 left-1/2 -translate-x-1/2 z-30 hidden sm:inline-flex items-center gap-3 rounded-full bg-[#161214]/92 backdrop-blur-md border border-[#E8C57B]/45 px-3.5 py-2 shadow-[0_14px_34px_-8px_rgba(22,18,20,0.45)] transition-opacity duration-200 ${
        anyOverlayOpen ? 'opacity-0' : 'opacity-100'
      }`}
    >
      {/* Rotating Floral Pinwheel / Windmill Indicator */}
      <svg
        ref={windmillRef}
        id="windmill"
        xmlns="http://www.w3.org/2000/svg"
        fill="none"
        viewBox="0 0 248 248"
        className="w-5 h-5 shrink-0"
        aria-hidden="true"
      >
        <defs>
          <linearGradient
            id="noore-windmill-grad-a"
            x1="218"
            x2="-47.283"
            y1="258"
            y2="153.706"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0.25" stopColor="#E8C57B" />
            <stop offset="0.85" stopColor="#7A233E" />
          </linearGradient>
          <linearGradient
            id="noore-windmill-grad-b"
            x1="-21.183"
            x2="223.712"
            y1="-7.807"
            y2="329.472"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0.2" stopColor="#FAF7F2" stopOpacity="0.9" />
            <stop offset="0.85" stopColor="#C9A45C" />
          </linearGradient>
        </defs>
        <path
          fill="url(#noore-windmill-grad-a)"
          d="M152.266 123.716h94.275c.802 0 1.459.656 1.459 1.459v121.067c0 .81-.664 1.474-1.474 1.466-67.274-.78-121.669-55.137-122.522-122.387v121.22c0 .803-.657 1.459-1.46 1.459H1.474c-.81 0-1.474-.664-1.467-1.474C.795 178.721 56 124.008 123.996 124H1.459C.657 124 0 123.344 0 122.541V1.474C0 .664.664 0 1.474.008c67.274.78 121.669 55.137 122.522 122.387V1.46c0-.803.657-1.46 1.46-1.46h121.07c.81 0 1.474.664 1.467 1.474-.679 58.224-41.486 106.801-96.055 119.367-1.686.386-1.401 2.875.336 2.875h-.008Z"
        />
        <path
          fill="url(#noore-windmill-grad-b)"
          fillOpacity="0.55"
          className="mix-blend-screen"
          d="M152.266 123.716h94.275c.802 0 1.459.656 1.459 1.459v121.067c0 .81-.664 1.474-1.474 1.466-67.274-.78-121.669-55.137-122.522-122.387v121.22c0 .803-.657 1.459-1.46 1.459H1.474c-.81 0-1.474-.664-1.467-1.474C.795 178.721 56 124.008 123.996 124H1.459C.657 124 0 123.344 0 122.541V1.474C0 .664.664 0 1.474.008c67.274.78 121.669 55.137 122.522 122.387V1.46c0-.803.657-1.46 1.46-1.46h121.07c.81 0 1.474.664 1.467 1.474-.679 58.224-41.486 106.801-96.055 119.367-1.686.386-1.401 2.875.336 2.875h-.008Z"
        />
      </svg>

      {/* Progress Readout */}
      <span
        ref={textRef}
        id="scroll-indicator-text"
        className="text-[11px] font-semibold tracking-[0.12em] uppercase text-[#FAF7F2] tabular-nums min-w-[106px] text-center whitespace-nowrap"
      >
        {language === 'ur' ? 'اسکرول 0.00' : 'progress 0.00'}
      </span>

      {/* Scroll Direction Arrow */}
      <svg
        ref={arrowRef}
        id="arrow"
        xmlns="http://www.w3.org/2000/svg"
        fill="none"
        viewBox="0 0 10 11"
        className="w-2.5 h-3 shrink-0"
        aria-hidden="true"
      >
        <path
          fill="#E8C57B"
          d="M4.055 0v7.71l-3-3L0 5.79l4.805 4.804 4.804-4.805-1.054-1.078-3 3V0h-1.5Z"
        />
      </svg>
    </div>
  );
};
