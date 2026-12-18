import { RefObject, useEffect } from 'react';

/**
 * Runs editorial GSAP SplitText line reveals lazily as sections enter the viewport
 * on tablet/desktop viewports (>= 768px), reverting split wrappers cleanly on completion
 * so text never remains clipped, shifted, or hidden across fast scrolling or resizes.
 */
export function useSplitTextReveal(
  containerRef: RefObject<HTMLElement | null>,
  deps: unknown[] = []
) {
  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (window.innerWidth < 768) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const root = containerRef.current;
    if (!root || !('IntersectionObserver' in window)) return;

    let cancelled = false;
    const splits: Array<{ revert: () => void }> = [];
    const animations: Array<{ kill: () => void }> = [];
    const observed = new WeakSet<HTMLElement>();

    const animateElement = async (el: HTMLElement) => {
      if (cancelled || el.dataset.splitDone === 'true') return;
      el.dataset.splitDone = 'true';

      try {
        const [{ default: gsap }, { SplitText }] = await Promise.all([
          import('gsap'),
          import('gsap/SplitText'),
        ]);
        if (cancelled) {
          el.style.opacity = '1';
          return;
        }
        gsap.registerPlugin(SplitText);
        gsap.set(el, { opacity: 1, visibility: 'visible' });

        let splitInstance: { revert: () => void; lines: Element[] } | null = null;
        splitInstance = SplitText.create(el, {
          type: 'words,lines',
          linesClass: 'line',
          autoSplit: false,
          mask: 'lines',
          onSplit: (self) => {
            const tween = gsap.from(self.lines, {
              duration: 0.55,
              yPercent: 60,
              opacity: 0,
              stagger: 0.08,
              ease: 'expo.out',
              clearProps: 'transform,opacity',
              onComplete: () => {
                try {
                  splitInstance?.revert();
                } catch {
                  // Ignore if node already unmounted
                }
                el.style.opacity = '1';
                el.style.visibility = 'visible';
              },
            });
            animations.push(tween);
            return tween;
          },
        });
        splits.push(splitInstance);
      } catch {
        el.style.opacity = '1';
        el.style.visibility = 'visible';
      }
    };

    const intersectionObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const target = entry.target as HTMLElement;
            intersectionObserver.unobserve(target);
            void animateElement(target);
          }
        });
      },
      { threshold: 0.08, rootMargin: '0px 0px -10px 0px' }
    );

    const observeSplits = () => {
      if (cancelled) return;
      root.querySelectorAll<HTMLElement>('.split').forEach((el) => {
        if (!observed.has(el)) {
          observed.add(el);
          intersectionObserver.observe(el);
        }
      });
    };

    let mutationObserver: MutationObserver | null = null;
    const startTimer = window.setTimeout(() => {
      if (cancelled) return;
      const run = () => {
        observeSplits();
        if ('MutationObserver' in window) {
          mutationObserver = new MutationObserver(observeSplits);
          mutationObserver.observe(root, { childList: true, subtree: true });
        }
      };

      if (document.fonts && document.fonts.status === 'loaded') {
        run();
      } else if (document.fonts && document.fonts.ready) {
        document.fonts.ready.then(run);
      } else {
        run();
      }
    }, 200);

    return () => {
      cancelled = true;
      window.clearTimeout(startTimer);
      mutationObserver?.disconnect();
      intersectionObserver.disconnect();
      animations.forEach((anim) => anim.kill());
      splits.forEach((sp) => {
        try {
          sp.revert();
        } catch {
          // Ignore revert errors if node already unmounted
        }
      });
      root.querySelectorAll<HTMLElement>('.split').forEach((el) => {
        el.style.opacity = '1';
        el.style.visibility = 'visible';
      });
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
}
