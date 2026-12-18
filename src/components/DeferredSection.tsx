import React, { Suspense, useEffect, useRef, useState } from 'react';
import { scheduleScrollTriggerRefresh } from '../utils/smoothScroll';

interface DeferredSectionProps {
  /** Optional anchor ID placed on the placeholder until the real section mounts */
  anchorId?: string;
  /** Minimum height reserved before and during lazy chunk load to prevent CLS */
  minHeight?: number | string;
  /** IntersectionObserver margin before entering viewport */
  rootMargin?: string;
  className?: string;
  children: React.ReactNode;
}

export const REVEAL_DEFERRED_EVENT = 'noore:reveal-deferred';

export function revealDeferredSections(targetId?: string): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(
    new CustomEvent(REVEAL_DEFERRED_EVENT, {
      detail: { targetId, revealAll: true },
    })
  );
}

/**
 * Defers heavy below-the-fold chunks only during the initial first-paint frame,
 * mounting promptly on scroll proximity, anchor jumps, or post-paint idle so users
 * never encounter blank unmounted gaps when scrolling quickly up or down.
 */
export const DeferredSection: React.FC<DeferredSectionProps> = ({
  anchorId,
  minHeight = 320,
  rootMargin = '900px 0px',
  className = '',
  children,
}) => {
  const [mounted, setMounted] = useState<boolean>(() => {
    if (typeof window === 'undefined') return true;
    return Boolean(window.location.hash);
  });
  const hostRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (mounted) {
      scheduleScrollTriggerRefresh();
      return;
    }

    const handleReveal = (event: Event) => {
      const detail = (event as CustomEvent<{ targetId?: string; revealAll?: boolean }>).detail;
      if (!detail || detail.revealAll || (anchorId && detail.targetId === anchorId)) {
        setMounted(true);
      }
    };

    window.addEventListener(REVEAL_DEFERRED_EVENT, handleReveal);

    let observer: IntersectionObserver | null = null;
    const el = hostRef.current;
    if (el && 'IntersectionObserver' in window) {
      observer = new IntersectionObserver(
        (entries) => {
          if (entries.some((entry) => entry.isIntersecting)) {
            setMounted(true);
            observer?.disconnect();
          }
        },
        { rootMargin }
      );
      observer.observe(el);
    }

    // Mount smoothly after initial LCP paint completes so fast scrollbar jumps never hit blank boxes
    let idleId: number | null = null;
    let fallbackTimer: ReturnType<typeof setTimeout> | null = null;
    const mountSafely = () => setMounted(true);

    if ('requestIdleCallback' in window) {
      idleId = window.requestIdleCallback(mountSafely, { timeout: 650 });
    } else {
      fallbackTimer = setTimeout(mountSafely, 450);
    }

    return () => {
      window.removeEventListener(REVEAL_DEFERRED_EVENT, handleReveal);
      observer?.disconnect();
      if (idleId !== null && 'cancelIdleCallback' in window) {
        window.cancelIdleCallback(idleId);
      }
      if (fallbackTimer !== null) {
        clearTimeout(fallbackTimer);
      }
    };
  }, [anchorId, mounted, rootMargin]);

  if (!mounted) {
    return (
      <div
        ref={hostRef}
        id={anchorId}
        style={{ minHeight }}
        className={`scroll-mt-24 ${className}`}
      />
    );
  }

  return (
    <div ref={hostRef} className={className}>
      <Suspense fallback={<div style={{ minHeight }} aria-hidden="true" />}>
        {children}
      </Suspense>
    </div>
  );
};
