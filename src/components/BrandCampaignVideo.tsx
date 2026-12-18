import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { IMAGES } from '../data/products';
import { getResponsiveSrcSet, getSmallImageUrl } from '../utils/imageUtils';
import { registerScrollTriggerInstance } from '../utils/smoothScroll';

const CAMPAIGN_VIDEO_SRC = '/assets/aistudio/Noore_Beauty_cosmetics_advertise__d442e21e_4a111645.mp4';

const FILM_CHAPTERS = [
  {
    en: 'Velvet Berry Lip Color',
    ur: 'مخملی بیری لپ اسٹک',
  },
  {
    en: '24K Botanical Glow Serum',
    ur: 'سنہری نباتاتی گلو سیرم',
  },
  {
    en: 'Luminous Silk Finish',
    ur: 'قدرتی ریشمی نکھار',
  },
];

export const BrandCampaignVideo: React.FC = () => {
  const { language, isRtl } = useLanguage();
  const sectionRef = useRef<HTMLElement | null>(null);
  const frameRef = useRef<HTMLDivElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const progressBarRef = useRef<HTMLDivElement | null>(null);
  const isVisibleRef = useRef(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [shouldLoadVideo, setShouldLoadVideo] = useState(false);
  const [isReady, setIsReady] = useState(false);
  const [hasError, setHasError] = useState(false);

  const safePlay = useCallback(async () => {
    const video = videoRef.current;
    if (!video || hasError) return;
    try {
      await video.play();
      setIsPlaying(true);
    } catch {
      setIsPlaying(false);
    }
  }, [hasError]);

  // Smooth compositor-only progress bar synced via rAF only while playing
  useEffect(() => {
    const video = videoRef.current;
    const bar = progressBarRef.current;
    if (!video || !bar || !isPlaying) return;

    let rafId = 0;
    const updateProgress = () => {
      if (video.duration && Number.isFinite(video.duration)) {
        const ratio = Math.min(1, Math.max(0, video.currentTime / video.duration));
        bar.style.transform = `scaleX(${ratio})`;
      }
      rafId = window.requestAnimationFrame(updateProgress);
    };

    rafId = window.requestAnimationFrame(updateProgress);
    return () => window.cancelAnimationFrame(rafId);
  }, [isPlaying]);

  // Smooth viewport playback via IntersectionObserver + optional GSAP entrance on desktop
  useEffect(() => {
    const section = sectionRef.current;
    const frame = frameRef.current;
    const video = videoRef.current;
    if (!section || !frame || !video) return;

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      video.pause();
      setIsPlaying(false);
      return;
    }

    const observer =
      'IntersectionObserver' in window
        ? new IntersectionObserver(
            (entries) => {
              const visible = entries.some((entry) => entry.isIntersecting);
              isVisibleRef.current = visible;
              if (visible) {
                setShouldLoadVideo(true);
                if (video.src) {
                  void safePlay();
                }
              } else {
                video.pause();
                setIsPlaying(false);
              }
            },
            { threshold: 0.35, rootMargin: '0px' }
          )
        : null;

    if (observer) {
      observer.observe(frame);
    } else {
      isVisibleRef.current = true;
      setShouldLoadVideo(true);
    }

    let cancelled = false;
    let revertCtx: (() => void) | undefined;

    if (window.innerWidth >= 768) {
      void Promise.all([import('gsap'), import('gsap/ScrollTrigger')]).then(
        ([{ default: gsap }, { ScrollTrigger }]) => {
          if (cancelled) return;
          gsap.registerPlugin(ScrollTrigger);
          registerScrollTriggerInstance(ScrollTrigger);
          const ctx = gsap.context(() => {
            gsap.fromTo(
              frame,
              { opacity: 0.85, y: 18 },
              {
                opacity: 1,
                y: 0,
                duration: 0.7,
                ease: 'power3.out',
                immediateRender: false,
                force3D: true,
                clearProps: 'transform,opacity',
                scrollTrigger: {
                  trigger: section,
                  start: 'top 90%',
                  once: true,
                },
              }
            );
          }, section);
          revertCtx = () => ctx.revert();
        }
      );
    }

    return () => {
      cancelled = true;
      observer?.disconnect();
      revertCtx?.();
    };
  }, [safePlay]);

  return (
    <section
      ref={sectionRef}
      id="atelier-campaign-film"
      aria-label={language === 'ur' ? 'نور بیوٹی مہم فلم' : "noore'beauty Campaign Film"}
      className="max-w-[1440px] mx-auto px-3 sm:px-6 lg:px-8 scroll-mt-24"
    >
      <div
        ref={frameRef}
        className="grid grid-cols-1 lg:grid-cols-12 items-stretch rounded-2xl sm:rounded-[28px] bg-white border border-[#D4CFC7] overflow-hidden shadow-[0_24px_60px_-24px_rgba(22,18,20,0.16)]"
      >
        {/* Exact 16:9 Cinema Frame across mobile, tablet & desktop with zero aspect cropping */}
        <div className="lg:col-span-8 relative aspect-video bg-[#161214] overflow-hidden">
          {!hasError ? (
            <video
              ref={videoRef}
              src={shouldLoadVideo ? CAMPAIGN_VIDEO_SRC : undefined}
              poster={getSmallImageUrl(IMAGES.packagingLuxury)}
              autoPlay={shouldLoadVideo}
              muted
              loop
              playsInline
              preload={shouldLoadVideo ? 'metadata' : 'none'}
              onLoadedData={() => setIsReady(true)}
              onCanPlay={() => {
                setIsReady(true);
                if (isVisibleRef.current && videoRef.current?.paused) {
                  void safePlay();
                }
              }}
              onPlay={() => setIsPlaying(true)}
              onPause={() => setIsPlaying(false)}
              onError={() => setHasError(true)}
              aria-label={
                language === 'ur'
                  ? 'نور بیوٹی لگژری میک اپ اور اسکن کیئر اشتہاری ویڈیو'
                  : 'Noore Beauty luxury lipstick, gloss, and golden serum campaign film'
              }
              className={`w-full h-full object-cover transition-opacity duration-500 transform-gpu ${
                isReady ? 'opacity-100' : 'opacity-85'
              }`}
            />
          ) : (
            <img
              src={IMAGES.packagingLuxury}
              srcSet={getResponsiveSrcSet(IMAGES.packagingLuxury, true)}
              sizes="(max-width: 1024px) 95vw, 66vw"
              width={1280}
              height={714}
              loading="lazy"
              decoding="async"
              alt={language === 'ur' ? 'نور بیوٹی مجموعہ' : 'Noore Beauty Collection'}
              className="w-full h-full object-cover"
            />
          )}

          {/* Compositor-only Playback Progress Track */}
          <div className="absolute inset-x-0 bottom-0 h-[3px] bg-white/15 pointer-events-none">
            <div
              ref={progressBarRef}
              style={{
                transform: 'scaleX(0)',
                transformOrigin: isRtl ? 'right center' : 'left center',
              }}
              className="w-full h-full bg-gradient-to-r from-[#E8C57B] to-[#7A233E] will-change-transform"
            />
          </div>
        </div>

        {/* Editorial Companion Panel */}
        <div className="lg:col-span-4 p-5 sm:p-8 lg:p-10 flex flex-col justify-between gap-6 bg-gradient-to-br from-white via-[#FAF7F2] to-[#F6ECF0]/50">
          <div className="space-y-4">
            <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#7A233E]">
              {language === 'ur' ? 'نور بیوٹی · جدید نفاست' : "noore'beauty · Editorial Film"}
            </p>

            <h2 className="font-display text-2xl sm:text-3xl lg:text-[34px] font-semibold text-[#161214] leading-[1.15] text-balance">
              {language === 'ur' ? (
                <>
                  آپ کی خوبصورتی، <span className="italic text-[#7A233E]">آپ کی چمک۔</span>
                </>
              ) : (
                <>
                  Your Beauty, <span className="italic text-[#7A233E]">Your Glow.</span>
                </>
              )}
            </h2>

            <p className="text-sm text-[#2F2A2C] leading-relaxed">
              {language === 'ur'
                ? 'مخملی لپ اسٹک، چمکدار ہونٹ گلاس اور سنہری نباتاتی سیرمز کا حسین امتزاج جو ہر جلد کے قدرتی نکھار کو ابھارتا ہے۔'
                : 'Experience satin velvet lip color, luminous shimmer glosses, and cold-pressed botanical serums crafted for effortless everyday radiance.'}
            </p>

            <div className="pt-2 border-t border-[#E0DCD3] space-y-2.5 text-xs font-medium text-[#2F2A2C]">
              {FILM_CHAPTERS.map((chapter, idx) => (
                <div key={chapter.en} className="flex items-center gap-2.5">
                  <span className="font-bold text-[#7A233E] tabular-nums">
                    {String(idx + 1).padStart(2, '0')}
                  </span>
                  <span aria-hidden="true" className="text-[#C9A45C]">
                    ·
                  </span>
                  <span>{chapter[language]}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="flex flex-col sm:flex-row lg:flex-col xl:flex-row items-stretch sm:items-center lg:items-stretch xl:items-center gap-3 pt-2">
            <Link
              to="/shop"
              className="inline-flex items-center justify-center gap-2 rounded-full bg-[#161214] text-white px-6 py-3 min-h-[46px] text-xs font-semibold hover:bg-[#7A233E] active:scale-[0.98] transition-all whitespace-nowrap"
            >
              <span>{language === 'ur' ? 'مجموعہ دیکھیں' : 'Shop the Campaign'}</span>
              <ArrowRight className="w-4 h-4 rtl:rotate-180" />
            </Link>
            <Link
              to="/shop?category=lipsticks"
              className="inline-flex items-center justify-center rounded-full border border-[#161214] bg-white px-5 py-3 min-h-[46px] text-xs font-semibold text-[#161214] hover:bg-[#F6ECF0] active:scale-[0.98] transition-all whitespace-nowrap"
            >
              {language === 'ur' ? 'لپ شیڈز دیکھیں' : 'Velvet Lip Shades'}
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
};
