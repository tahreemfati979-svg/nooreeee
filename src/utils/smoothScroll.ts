import { revealDeferredSections } from '../components/DeferredSection';

interface RefreshableScrollTrigger {
  refresh: (safe?: boolean) => void;
}

let activeScrollTrigger: RefreshableScrollTrigger | null = null;
let refreshRafId = 0;

export function registerScrollTriggerInstance(st: RefreshableScrollTrigger): void {
  activeScrollTrigger = st;
}

/**
 * Schedules a single coalesced ScrollTrigger.refresh() on the next animation frame
 * when ScrollTrigger has already been loaded, without eagerly importing GSAP on mobile.
 */
export function scheduleScrollTriggerRefresh(): void {
  if (typeof window === 'undefined' || !activeScrollTrigger) return;
  if (refreshRafId) window.cancelAnimationFrame(refreshRafId);

  refreshRafId = window.requestAnimationFrame(() => {
    refreshRafId = 0;
    try {
      activeScrollTrigger?.refresh();
    } catch {
      // Ignore refresh errors during teardown
    }
  });
}

export function smoothScrollToTarget(
  target: string | HTMLElement | number,
  _position = 'top 84px'
): void {
  if (typeof window === 'undefined') return;

  const targetId =
    typeof target === 'string' && target.startsWith('#') ? target.slice(1) : undefined;
  revealDeferredSections(targetId);

  const headerOffset = 84;

  const performScroll = () => {
    if (typeof target === 'number') {
      window.scrollTo({ top: Math.max(0, target), behavior: 'smooth' });
      return;
    }

    const el =
      typeof target === 'string' ? document.querySelector<HTMLElement>(target) : target;
    if (!el) return;

    const top = Math.max(0, el.getBoundingClientRect().top + window.scrollY - headerOffset);
    window.scrollTo({ top, behavior: 'smooth' });
  };

  // Allow one frame + microtick so any deferred sections mount before resolving target position
  window.requestAnimationFrame(() => {
    window.setTimeout(performScroll, 32);
  });
}
