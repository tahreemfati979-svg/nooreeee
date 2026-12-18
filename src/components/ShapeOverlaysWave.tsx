import React, { useEffect, useId, useRef, useState } from 'react';
import { registerScrollTriggerInstance } from '../utils/smoothScroll';

const NUM_POINTS = 10;
const DELAY_POINTS_MAX = 0.3;
const DELAY_PER_PATH = 0.25;
const WAVE_DURATION = 0.9;

/**
 * Generates a cubic-bezier organic wave path across a 0..100 viewBox.
 * When anchorBottom is false, fills from top edge (y=0) to the wave line.
 * When anchorBottom is true, fills from bottom edge (y=100) to the wave line.
 */
function buildWavePath(points: number[], anchorBottom: boolean): string {
  let d = `M 0 ${points[0].toFixed(2)} C`;
  for (let j = 0; j < NUM_POINTS - 1; j++) {
    const p = ((j + 1) / (NUM_POINTS - 1)) * 100;
    const cp = p - (100 / (NUM_POINTS - 1)) / 2;
    d += ` ${cp.toFixed(2)} ${points[j].toFixed(2)} ${cp.toFixed(2)} ${points[j + 1].toFixed(2)} ${p.toFixed(2)} ${points[j + 1].toFixed(2)}`;
  }
  d += anchorBottom ? ' V 100 H 0' : ' V 0 H 0';
  return d;
}

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

interface WaveCurtainProps {
  /** Re-triggers the fluid shape-overlay reveal whenever this key changes (e.g. route path) */
  triggerKey: string;
  /** Duration in seconds for each point tween */
  duration?: number;
}

/**
 * Full-viewport GSAP SVG Shape Overlays curtain reveal (forked from Blake Bowen / GSAP gradients).
 * Sweeps gracefully across the front page on load and between route transitions while staying
 * non-blocking (`pointer-events-none`).
 */
export const WaveCurtainOverlay: React.FC<WaveCurtainProps> = ({
  triggerKey,
  duration = WAVE_DURATION,
}) => {
  const uid = useId().replace(/:/g, '');
  const grad1Id = `shape-grad1-${uid}`;
  const grad2Id = `shape-grad2-${uid}`;

  const pathRefs = useRef<Array<SVGPathElement | null>>([null, null]);
  const [visible, setVisible] = useState(() => !prefersReducedMotion());

  useEffect(() => {
    if (prefersReducedMotion()) {
      setVisible(false);
      return;
    }

    setVisible(true);
    const numPaths = 2;
    const allPoints: number[][] = Array.from({ length: numPaths }, () =>
      Array.from({ length: NUM_POINTS }, () => 100)
    );
    const pointsDelay: number[] = Array.from(
      { length: NUM_POINTS },
      () => Math.random() * DELAY_POINTS_MAX
    );

    const renderPaths = () => {
      for (let i = 0; i < numPaths; i++) {
        const el = pathRefs.current[i];
        if (!el) continue;
        el.setAttribute('d', buildWavePath(allPoints[i], false));
      }
    };

    renderPaths();

    let cancelled = false;
    let tl: { kill: () => void } | null = null;

    void import('gsap').then(({ default: gsap }) => {
      if (cancelled) return;
      const timeline = gsap.timeline({
        onUpdate: renderPaths,
        onComplete: () => {
          setVisible(false);
        },
        defaults: {
          ease: 'power2.inOut',
          duration,
        },
      });

      for (let i = 0; i < numPaths; i++) {
        const points = allPoints[i];
        const pathDelay = DELAY_PER_PATH * (numPaths - i - 1);
        for (let j = 0; j < NUM_POINTS; j++) {
          timeline.to(
            points,
            {
              [j]: 0,
            },
            pointsDelay[j] + pathDelay
          );
        }
      }
      tl = timeline;
    });

    return () => {
      cancelled = true;
      tl?.kill();
    };
  }, [duration, triggerKey]);

  if (!visible) return null;

  return (
    <svg
      aria-hidden="true"
      data-testid="shape-overlays-curtain"
      className="shape-overlays fixed inset-0 w-full h-full pointer-events-none z-50"
      viewBox="0 0 100 100"
      preserveAspectRatio="none"
    >
      <defs>
        <linearGradient id={grad1Id} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#ff8709" />
          <stop offset="100%" stopColor="#f7bdf8" />
        </linearGradient>
        <linearGradient id={grad2Id} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#ffd9b0" />
          <stop offset="100%" stopColor="#ff8709" />
        </linearGradient>
      </defs>
      <path
        ref={(el) => {
          pathRefs.current[0] = el;
        }}
        className="shape-overlays__path"
        fill={`url(#${grad2Id})`}
      />
      <path
        ref={(el) => {
          pathRefs.current[1] = el;
        }}
        className="shape-overlays__path"
        fill={`url(#${grad1Id})`}
      />
    </svg>
  );
};

interface ScrollWaveDividerProps {
  flip?: boolean;
  className?: string;
}

/**
 * Scroll-driven & click-interactive GSAP SVG wave divider placed between sections on the front
 * page and across storefront pages. Morphs its 10-point layered gradient curves while scrolling down.
 */
export const ScrollWaveDivider: React.FC<ScrollWaveDividerProps> = ({
  flip = false,
  className = '',
}) => {
  const uid = useId().replace(/:/g, '');
  const grad1Id = `scroll-grad1-${uid}`;
  const grad2Id = `scroll-grad2-${uid}`;

  const containerRef = useRef<HTMLDivElement | null>(null);
  const pathRefs = useRef<Array<SVGPathElement | null>>([null, null]);
  const triggerToggleRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const numPaths = 2;
    const allPoints: number[][] = [
      Array.from({ length: NUM_POINTS }, (_, j) => 52 + Math.sin(j * 0.85) * 14),
      Array.from({ length: NUM_POINTS }, (_, j) => 38 + Math.cos(j * 0.85) * 12),
    ];
    let phase = false;

    const renderWave = () => {
      for (let i = 0; i < numPaths; i++) {
        const el = pathRefs.current[i];
        if (!el) continue;
        el.setAttribute('d', buildWavePath(allPoints[i], false));
      }
    };

    renderWave();

    if (prefersReducedMotion()) {
      return;
    }

    let cancelled = false;
    let st: { kill: () => void } | null = null;
    let tl: { kill: () => void; isActive: () => boolean; progress: (v: number) => { clear: () => void }; to: (...args: unknown[]) => void } | null = null;
    let observer: IntersectionObserver | null = null;

    const initWave = async () => {
      if (tl || cancelled) return;
      const [{ default: gsap }, { ScrollTrigger }] = await Promise.all([
        import('gsap'),
        import('gsap/ScrollTrigger'),
      ]);
      if (cancelled || tl) return;
      gsap.registerPlugin(ScrollTrigger);
      registerScrollTriggerInstance(ScrollTrigger);

      const timeline = gsap.timeline({
        onUpdate: renderWave,
        defaults: {
          ease: 'power2.inOut',
          duration: WAVE_DURATION,
        },
      });
      tl = timeline as unknown as typeof tl;

      const animateWave = (nextPhase: boolean) => {
        if (timeline.isActive()) return;
        phase = nextPhase;
        timeline.progress(0).clear();

        const pointsDelay = Array.from(
          { length: NUM_POINTS },
          () => Math.random() * DELAY_POINTS_MAX
        );

        for (let i = 0; i < numPaths; i++) {
          const points = allPoints[i];
          const pathDelay = DELAY_PER_PATH * (phase ? i : numPaths - i - 1);

          for (let j = 0; j < NUM_POINTS; j++) {
            points[j] = phase ? 98 : 4;
            const crest = phase
              ? (i === 0 ? 58 : 38) + Math.sin(j * 0.9 + i) * 18
              : (i === 0 ? 48 : 30) + Math.cos(j * 0.9 + i) * 16;

            timeline.to(
              points,
              {
                [j]: Math.max(12, Math.min(88, crest)),
              },
              pointsDelay[j] + pathDelay
            );
          }
        }
      };

      triggerToggleRef.current = () => {
        animateWave(!phase);
      };

      st = ScrollTrigger.create({
        trigger: container,
        start: 'top 92%',
        end: 'bottom 10%',
        onEnter: () => animateWave(true),
        onEnterBack: () => animateWave(false),
      });
    };

    if (window.innerWidth >= 768 && 'IntersectionObserver' in window) {
      observer = new IntersectionObserver(
        (entries) => {
          if (entries.some((entry) => entry.isIntersecting)) {
            void initWave();
            observer?.disconnect();
          }
        },
        { rootMargin: '60px 0px' }
      );
      observer.observe(container);
    } else {
      triggerToggleRef.current = () => {
        void initWave().then(() => {
          triggerToggleRef.current?.();
        });
      };
    }

    return () => {
      cancelled = true;
      observer?.disconnect();
      st?.kill();
      tl?.kill();
      triggerToggleRef.current = null;
    };
  }, []);

  return (
    <div
      ref={containerRef}
      onClick={() => triggerToggleRef.current?.()}
      role="presentation"
      data-testid="scroll-wave-divider"
      className={`w-full h-14 sm:h-20 lg:h-24 overflow-hidden select-none cursor-pointer ${
        flip ? 'scale-y-[-1]' : ''
      } ${className}`}
    >
      <svg
        className="w-full h-full block"
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={grad1Id} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#ff8709" />
            <stop offset="100%" stopColor="#f7bdf8" />
          </linearGradient>
          <linearGradient id={grad2Id} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#ffd9b0" />
            <stop offset="100%" stopColor="#ff8709" />
          </linearGradient>
        </defs>
        <path
          ref={(el) => {
            pathRefs.current[0] = el;
          }}
          className="shape-overlays__path"
          fill={`url(#${grad2Id})`}
        />
        <path
          ref={(el) => {
            pathRefs.current[1] = el;
          }}
          className="shape-overlays__path"
          fill={`url(#${grad1Id})`}
        />
      </svg>
    </div>
  );
};
