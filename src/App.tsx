import React, { Component, ErrorInfo, lazy, ReactNode, Suspense, useEffect, useRef, useState } from 'react';
import { BrowserRouter, Route, Routes, useLocation } from 'react-router-dom';
import { CatalogProvider, useCatalog } from './context/CatalogContext';
import { LanguageProvider, useLanguage } from './context/LanguageContext';
import { StoreProvider, useStore } from './context/StoreContext';
import { Navbar } from './components/Navbar';
import { SeoManager } from './components/SeoManager';
import { AssistantDock } from './components/AssistantDock';
import { WhatsAppFloat } from './components/WhatsAppFloat';
import { ScrollIndicator } from './components/ScrollIndicator';
import { scheduleScrollTriggerRefresh } from './utils/smoothScroll';
import { HomePage } from './pages/HomePage';

const Footer = lazy(() =>
  import('./components/Footer').then((m) => ({ default: m.Footer }))
);

// Lazy-load secondary routes to keep initial homepage bundle lean
const ShopPage = lazy(() => import('./pages/ShopPage').then((m) => ({ default: m.ShopPage })));
const ProductDetailPage = lazy(() =>
  import('./pages/ProductDetailPage').then((m) => ({ default: m.ProductDetailPage }))
);
const CartPage = lazy(() => import('./pages/CartPage').then((m) => ({ default: m.CartPage })));
const CheckoutPage = lazy(() =>
  import('./pages/CheckoutPage').then((m) => ({ default: m.CheckoutPage }))
);
const AboutPage = lazy(() => import('./pages/AboutPage').then((m) => ({ default: m.AboutPage })));
const ContactPage = lazy(() =>
  import('./pages/ContactPage').then((m) => ({ default: m.ContactPage }))
);
const WishlistPage = lazy(() =>
  import('./pages/WishlistPage').then((m) => ({ default: m.WishlistPage }))
);
const LoyaltyPage = lazy(() =>
  import('./pages/LoyaltyPage').then((m) => ({ default: m.LoyaltyPage }))
);
const AdminLoginPage = lazy(() =>
  import('./pages/AdminLoginPage').then((m) => ({ default: m.AdminLoginPage }))
);
const AdminDashboardPage = lazy(() =>
  import('./pages/AdminDashboardPage').then((m) => ({ default: m.AdminDashboardPage }))
);

// Lazy-load modals & drawers only once opened by user interaction
const CartDrawer = lazy(() =>
  import('./components/CartDrawer').then((m) => ({ default: m.CartDrawer }))
);
const SearchModal = lazy(() =>
  import('./components/SearchModal').then((m) => ({ default: m.SearchModal }))
);
const QuickViewModal = lazy(() =>
  import('./components/QuickViewModal').then((m) => ({ default: m.QuickViewModal }))
);
const LegalModal = lazy(() =>
  import('./components/LegalModal').then((m) => ({ default: m.LegalModal }))
);

interface ErrorBoundaryState {
  hasError: boolean;
}

class RouteErrorBoundary extends Component<{ children: ReactNode }, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Page render error:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="max-w-xl mx-auto px-6 py-20 text-center space-y-4">
          <h1 className="font-display text-2xl font-semibold text-[#161214]">
            Something went wrong loading this view
          </h1>
          <p className="text-sm text-[#2F2A2C]">
            Please refresh the page to restore your shopping session.
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="rounded-full bg-[#161214] text-white px-6 py-2.5 text-xs font-semibold hover:bg-[#2E2528] transition-colors cursor-pointer"
          >
            Reload Page
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

const PageLoaderFallback: React.FC = () => (
  <div className="max-w-[1440px] mx-auto px-4 sm:px-8 py-14 space-y-6 animate-pulse min-h-[85vh]">
    <div className="h-8 w-56 rounded-xl bg-[#EAE7E0]" />
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
      {Array.from({ length: 4 }).map((_, i) => (
        <div key={i} className="aspect-[4/5] rounded-2xl bg-[#EAE7E0]" />
      ))}
    </div>
  </div>
);

const ScrollToTop: React.FC = () => {
  const { pathname } = useLocation();
  const isFirstMount = useRef(true);

  useEffect(() => {
    if (isFirstMount.current) {
      isFirstMount.current = false;
      return;
    }

    window.scrollTo({ top: 0, behavior: 'auto' });
    scheduleScrollTriggerRefresh();
  }, [pathname]);
  return null;
};

const ToastBanner: React.FC = () => {
  const { toast } = useStore();
  if (!toast) return null;
  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed top-20 sm:top-auto sm:bottom-5 inset-x-4 sm:inset-x-auto sm:left-5 sm:max-w-sm z-[60] rounded-2xl sm:rounded-full bg-[#161214] text-white px-5 py-3 text-xs font-semibold shadow-xl border border-[#E8C57B]/45 text-center sm:text-start break-words"
    >
      {toast}
    </div>
  );
};

const DeferredOverlays: React.FC = () => {
  const { isCartDrawerOpen, isSearchOpen, quickViewProductId, legalDoc } = useStore();
  const [mountCart, setMountCart] = useState(false);
  const [mountSearch, setMountSearch] = useState(false);
  const [mountQuickView, setMountQuickView] = useState(false);
  const [mountLegal, setMountLegal] = useState(false);

  useEffect(() => {
    if (isCartDrawerOpen) setMountCart(true);
  }, [isCartDrawerOpen]);

  useEffect(() => {
    if (isSearchOpen) setMountSearch(true);
  }, [isSearchOpen]);

  useEffect(() => {
    if (quickViewProductId) setMountQuickView(true);
  }, [quickViewProductId]);

  useEffect(() => {
    if (legalDoc) setMountLegal(true);
  }, [legalDoc]);

  return (
    <Suspense fallback={null}>
      {mountCart && <CartDrawer />}
      {mountSearch && <SearchModal />}
      {mountQuickView && <QuickViewModal />}
      {mountLegal && <LegalModal />}
    </Suspense>
  );
};

const AnnouncementTicker: React.FC = () => {
  const { siteContent } = useCatalog();
  const { language } = useLanguage();
  const { pathname } = useLocation();
  if (pathname === '/' || !siteContent.announcement?.enabled) return null;
  const text = siteContent.announcement.text[language] || siteContent.announcement.text.en;
  if (!text) return null;
  return (
    <div className="bg-[#7A233E] text-[#FAF7F2] text-[11px] font-medium text-center px-4 py-1.5 tracking-wide">
      {text}
    </div>
  );
};

const AppShell: React.FC = () => {
  const { pathname } = useLocation();
  const isAdminRoute = pathname === '/admin' || pathname.startsWith('/admin/');
  const isHome = pathname === '/';
  const contentRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (isAdminRoute) return;
    const el = contentRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    let lastHeight = Math.round(el.getBoundingClientRect().height);
    const ro = new ResizeObserver(() => {
      const nextHeight = Math.round(el.getBoundingClientRect().height);
      if (Math.abs(nextHeight - lastHeight) > 8) {
        lastHeight = nextHeight;
        scheduleScrollTriggerRefresh();
      }
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [isAdminRoute]);

  if (isAdminRoute) {
    return (
      <div className="min-h-screen bg-[#FAF7F2] text-[#161214]">
        <RouteErrorBoundary>
          <Suspense fallback={<PageLoaderFallback />}>
            <Routes>
              <Route path="/admin/login" element={<AdminLoginPage />} />
              <Route path="/admin/*" element={<AdminDashboardPage />} />
              <Route path="/admin" element={<AdminDashboardPage />} />
            </Routes>
          </Suspense>
        </RouteErrorBoundary>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FAF7F2] text-[#161214]">
      <Navbar />
      <div id="smooth-wrapper">
        <div
          ref={contentRef}
          id="smooth-content"
          className="min-h-screen flex flex-col bg-[#FAF7F2] text-[#161214]"
        >
          <main className={`flex-1 ${isHome ? '' : 'pt-[54px] sm:pt-16'}`}>
            <AnnouncementTicker />
            <RouteErrorBoundary>
              <Suspense fallback={<PageLoaderFallback />}>
                <Routes>
                  <Route path="/" element={<HomePage />} />
                  <Route path="/shop" element={<ShopPage />} />
                  <Route path="/product/:slug" element={<ProductDetailPage />} />
                  <Route path="/cart" element={<CartPage />} />
                  <Route path="/checkout" element={<CheckoutPage />} />
                  <Route path="/about" element={<AboutPage />} />
                  <Route path="/contact" element={<ContactPage />} />
                  <Route path="/wishlist" element={<WishlistPage />} />
                  <Route path="/loyalty" element={<LoyaltyPage />} />
                  <Route path="*" element={<HomePage />} />
                </Routes>
              </Suspense>
            </RouteErrorBoundary>
          </main>
          <Suspense fallback={<div className="min-h-[320px] bg-[#161214]" aria-hidden="true" />}>
            <Footer />
          </Suspense>
        </div>
      </div>
      <DeferredOverlays />
      <WhatsAppFloat />
      <ScrollIndicator />
      <AssistantDock />
      <ToastBanner />
    </div>
  );
};

export default function App() {
  return (
    <LanguageProvider>
      <CatalogProvider>
        <StoreProvider>
          <BrowserRouter>
            <SeoManager />
            <ScrollToTop />
            <AppShell />
          </BrowserRouter>
        </StoreProvider>
      </CatalogProvider>
    </LanguageProvider>
  );
}
