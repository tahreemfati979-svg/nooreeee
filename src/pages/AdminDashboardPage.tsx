import React, { Suspense, lazy, useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  Boxes,
  ExternalLink,
  FolderKanban,
  LayoutDashboard,
  LayoutTemplate,
  Loader2,
  LogOut,
  Menu,
  Package,
  Settings,
  ShoppingBag,
  Users,
  X,
} from 'lucide-react';
import { useCatalog } from '../context/CatalogContext';
import type {
  ActivityLogItem,
  CategoryRecord,
  ManagedOrderRecord,
  Product,
  SiteContentConfig,
} from '../types';
import {
  adminFetch,
  clearAdminSessionCache,
  fetchAdminSession,
  getCachedAdminSession,
  setUnauthorizedHandler,
} from '../utils/adminApi';
import {
  AdminToast,
  ORDER_STATUS_META,
  StatusBadge,
  formatDateTime,
  formatPkr,
} from '../components/admin/AdminShared';

const ProductsPanel = lazy(() =>
  import('../components/admin/ProductsPanel').then((m) => ({ default: m.ProductsPanel }))
);
const CategoriesPanel = lazy(() =>
  import('../components/admin/CategoriesPanel').then((m) => ({ default: m.CategoriesPanel }))
);
const OrdersPanel = lazy(() =>
  import('../components/admin/OrdersPanel').then((m) => ({ default: m.OrdersPanel }))
);
const CustomersPanel = lazy(() =>
  import('../components/admin/CustomersPanel').then((m) => ({ default: m.CustomersPanel }))
);
const InventoryPanel = lazy(() =>
  import('../components/admin/InventoryPanel').then((m) => ({ default: m.InventoryPanel }))
);
const ContentPanel = lazy(() =>
  import('../components/admin/ContentPanel').then((m) => ({ default: m.ContentPanel }))
);
const SettingsPanel = lazy(() =>
  import('../components/admin/SettingsPanel').then((m) => ({ default: m.SettingsPanel }))
);

type AdminSection =
  | 'overview'
  | 'products'
  | 'categories'
  | 'orders'
  | 'customers'
  | 'inventory'
  | 'content'
  | 'settings';

interface OverviewData {
  totalProducts: number;
  activeProducts: number;
  outOfStockProducts: number;
  lowStockProducts: number;
  totalCategories: number;
  totalOrders: number;
  pendingOrders: number;
  confirmedOrders: number;
  cancelledOrders: number;
  totalCustomers: number;
  hasReliableRevenue: boolean;
  totalRevenue: number;
  pendingOrderValue: number;
  recentOrders: ManagedOrderRecord[];
  lowStockItems: Product[];
  recentActivities: ActivityLogItem[];
}

export const AdminDashboardPage: React.FC = () => {
  const navigate = useNavigate();
  const { notifyCatalogUpdated, siteContent: initialSiteContent } = useCatalog();

  const initialCachedSession = getCachedAdminSession();
  const hasCachedAuth = Boolean(initialCachedSession?.authenticated && initialCachedSession.user);

  const [authChecking, setAuthChecking] = useState(!hasCachedAuth);
  const [adminEmail, setAdminEmail] = useState(initialCachedSession?.user?.email || '');
  const [envConfigured, setEnvConfigured] = useState(Boolean(initialCachedSession?.envConfigured));

  const [section, setSection] = useState<AdminSection>('overview');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const [overview, setOverview] = useState<OverviewData | null>(null);
  const [categories, setCategories] = useState<CategoryRecord[]>([]);
  const [siteContent, setSiteContent] = useState<SiteContentConfig>(initialSiteContent);
  const [loadingOverview, setLoadingOverview] = useState(true);

  const showNotify = useCallback((type: 'success' | 'error', message: string) => {
    setToast({ type, message });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 3500);
    return () => window.clearTimeout(t);
  }, [toast]);

  // Register global 401 redirect handler
  useEffect(() => {
    setUnauthorizedHandler(() => {
      navigate('/admin/login', { replace: true });
    });
    return () => setUnauthorizedHandler(null);
  }, [navigate]);

  const loadOverview = useCallback(async () => {
    setLoadingOverview(true);
    try {
      const res = await adminFetch<OverviewData>('/overview');
      setOverview(res);
    } catch (err) {
      showNotify('error', err instanceof Error ? err.message : 'Unable to load dashboard metrics.');
    } finally {
      setLoadingOverview(false);
    }
  }, [showNotify]);

  const loadCategories = useCallback(async () => {
    try {
      const res = await adminFetch<{ items: CategoryRecord[] }>('/categories');
      setCategories(res.items || []);
    } catch {
      // ignore transient error
    }
  }, []);

  const loadContent = useCallback(async () => {
    try {
      const res = await adminFetch<{ siteContent: SiteContentConfig }>('/content');
      if (res.siteContent) setSiteContent(res.siteContent);
    } catch {
      // ignore transient error
    }
  }, []);

  // Verify session and load initial dashboard data in parallel
  useEffect(() => {
    let active = true;
    const cached = getCachedAdminSession();
    if (cached?.authenticated && cached.user) {
      setAdminEmail(cached.user.email);
      setEnvConfigured(Boolean(cached.envConfigured));
      setAuthChecking(false);
      void loadOverview();
      void loadCategories();
      void loadContent();
      return () => {
        active = false;
      };
    }

    fetchAdminSession()
      .then((session) => {
        if (!active) return;
        if (!session.authenticated || !session.user) {
          navigate('/admin/login', { replace: true });
          return;
        }
        setAdminEmail(session.user.email);
        setEnvConfigured(Boolean(session.envConfigured));
        setAuthChecking(false);
        void loadOverview();
        void loadCategories();
        void loadContent();
      })
      .catch(() => {
        if (!active) return;
        navigate('/admin/login', { replace: true });
      });
    return () => {
      active = false;
    };
  }, [loadCategories, loadContent, loadOverview, navigate]);

  const handleCatalogChange = useCallback(() => {
    notifyCatalogUpdated();
    void loadOverview();
  }, [loadOverview, notifyCatalogUpdated]);

  const handleLogout = async () => {
    try {
      await adminFetch('/auth/logout', { method: 'POST' }, { skipAuthRedirect: true });
    } catch {
      // clear client state regardless
    }
    clearAdminSessionCache();
    navigate('/admin/login', { replace: true });
  };

  if (authChecking) {
    return (
      <div className="min-h-screen bg-[#FAF7F2] flex items-center justify-center p-4">
        <div className="flex items-center gap-3 text-sm font-medium text-[#524B4E]">
          <Loader2 className="w-5 h-5 animate-spin text-[#7A233E]" />
          <span>Verifying admin session…</span>
        </div>
      </div>
    );
  }

  const currency = siteContent.storeSettings?.currency || 'PKR';

  const navItems: Array<{ id: AdminSection; label: string; icon: React.ComponentType<{ className?: string }> }> = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'products', label: 'Products', icon: Package },
    { id: 'categories', label: 'Categories', icon: FolderKanban },
    { id: 'orders', label: 'Orders', icon: ShoppingBag },
    { id: 'customers', label: 'Customers', icon: Users },
    { id: 'inventory', label: 'Inventory', icon: Boxes },
    { id: 'content', label: 'Website Content', icon: LayoutTemplate },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  const renderSidebarContent = () => (
    <div className="flex flex-col h-full">
      <div className="px-5 py-5 border-b border-[#EAE7E0]">
        <p className="font-display text-xl font-semibold text-[#161214] tracking-tight">
          noore&apos;beauty
        </p>
        <p className="text-[10px] font-bold uppercase tracking-widest text-[#7A233E] mt-0.5">
          Admin Console
        </p>
      </div>

      <nav className="flex-1 p-3 space-y-1 overflow-y-auto" aria-label="Admin navigation">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = section === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setSection(item.id);
                setMobileMenuOpen(false);
                if (item.id === 'overview') void loadOverview();
              }}
              className={`w-full flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-xs font-semibold transition-colors cursor-pointer ${
                active
                  ? 'bg-[#161214] text-[#FAF7F2]'
                  : 'text-[#524B4E] hover:bg-[#F6ECF0] hover:text-[#7A233E]'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      <div className="p-3 border-t border-[#EAE7E0] space-y-1.5">
        <div className="px-3 py-1.5">
          <p className="text-[11px] font-semibold text-[#161214] truncate">{adminEmail}</p>
          <a
            href="/"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-[11px] text-[#7A233E] hover:underline mt-0.5"
          >
            <span>View storefront</span>
            <ExternalLink className="w-3 h-3" />
          </a>
        </div>
        <button
          type="button"
          onClick={handleLogout}
          className="w-full flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-xs font-semibold text-[#991B1B] hover:bg-[#FEE2E2] transition-colors cursor-pointer"
        >
          <LogOut className="w-4 h-4 shrink-0" />
          <span>Logout</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#FAF7F2] text-[#161214] flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 bg-white border-e border-[#D4CFC7] sticky top-0 h-screen">
        {renderSidebarContent()}
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-[70] lg:hidden flex">
          <div
            className="fixed inset-0 bg-[#161214]/45 backdrop-blur-[1px]"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative w-64 max-w-[82vw] h-full bg-white shadow-2xl z-10 flex flex-col">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              aria-label="Close navigation"
              className="absolute top-4 end-3 p-1.5 rounded-lg hover:bg-[#F4F3F0] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
            {renderSidebarContent()}
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Mobile/Desktop Bar */}
        <header className="sticky top-0 z-30 bg-[#FAF7F2]/95 backdrop-blur border-b border-[#EAE7E0] px-4 sm:px-7 py-3.5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open menu"
              className="lg:hidden p-2 -ms-2 rounded-xl border border-[#D4CFC7] bg-white text-[#161214] cursor-pointer"
            >
              <Menu className="w-4 h-4" />
            </button>
            <div className="min-w-0">
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#7A233E]">
                {navItems.find((n) => n.id === section)?.label}
              </p>
              <h1 className="font-display text-lg sm:text-xl font-semibold text-[#161214] truncate">
                noore&apos;beauty Dashboard
              </h1>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <a
              href="/"
              target="_blank"
              rel="noopener noreferrer"
              className="hidden sm:inline-flex items-center gap-1.5 rounded-full border border-[#D4CFC7] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#161214] hover:border-[#7A233E]"
            >
              <span>Live Store</span>
              <ExternalLink className="w-3 h-3" />
            </a>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 rounded-full bg-white border border-[#D4CFC7] px-3.5 py-1.5 text-xs font-semibold text-[#991B1B] hover:bg-[#FEE2E2] hover:border-[#FCA5A5] cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Logout</span>
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-7 max-w-[1360px] w-full mx-auto space-y-6">
          {section === 'overview' && (
            <div className="space-y-6">
              {loadingOverview && !overview ? (
                <div className="py-20 flex items-center justify-center gap-2 text-xs text-[#524B4E]">
                  <Loader2 className="w-4 h-4 animate-spin text-[#7A233E]" />
                  Loading overview…
                </div>
              ) : overview ? (
                <>
                  {/* KPI Grid */}
                  <div className="grid grid-cols-2 xl:grid-cols-4 gap-3.5 sm:gap-5">
                    <div className="bg-white border border-[#D4CFC7] rounded-2xl p-4 sm:p-5 space-y-1.5">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-[#6B6366]">
                        Total Products
                      </p>
                      <p className="font-display text-2xl sm:text-3xl font-semibold text-[#161214] tabular-nums">
                        {overview.totalProducts}
                      </p>
                      <p className="text-[11px] text-[#524B4E]">
                        {overview.activeProducts} live · {overview.totalCategories} categories
                      </p>
                    </div>

                    <div className="bg-white border border-[#D4CFC7] rounded-2xl p-4 sm:p-5 space-y-1.5">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-[#6B6366]">
                        Total Orders
                      </p>
                      <p className="font-display text-2xl sm:text-3xl font-semibold text-[#161214] tabular-nums">
                        {overview.totalOrders}
                      </p>
                      <p className="text-[11px] text-[#524B4E]">
                        {overview.pendingOrders} awaiting · {overview.confirmedOrders} confirmed
                      </p>
                    </div>

                    <div className="bg-white border border-[#D4CFC7] rounded-2xl p-4 sm:p-5 space-y-1.5">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-[#6B6366]">
                        Customers
                      </p>
                      <p className="font-display text-2xl sm:text-3xl font-semibold text-[#161214] tabular-nums">
                        {overview.totalCustomers}
                      </p>
                      <p className="text-[11px] text-[#524B4E]">
                        Saved shopper profiles
                      </p>
                    </div>

                    <div className="bg-white border border-[#D4CFC7] rounded-2xl p-4 sm:p-5 space-y-1.5">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-[#7A233E]">
                        Confirmed Revenue
                      </p>
                      <p className="font-display text-2xl sm:text-3xl font-semibold text-[#7A233E] tabular-nums">
                        {overview.hasReliableRevenue
                          ? formatPkr(overview.totalRevenue, currency)
                          : formatPkr(0, currency)}
                      </p>
                      <p className="text-[11px] text-[#524B4E]">
                        {overview.pendingOrderValue > 0
                          ? `${formatPkr(overview.pendingOrderValue, currency)} pending review`
                          : 'No confirmed orders yet'}
                      </p>
                    </div>
                  </div>

                  {/* Low stock banner */}
                  {(overview.outOfStockProducts > 0 || overview.lowStockProducts > 0) && (
                    <div className="rounded-2xl border border-[#F59E0B]/40 bg-[#FFFBEB] px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                      <div className="flex items-center gap-2.5 text-[#92400E] font-medium">
                        <AlertTriangle className="w-4 h-4 shrink-0" />
                        <span>
                          Inventory attention needed: <strong>{overview.outOfStockProducts}</strong> out of stock,{' '}
                          <strong>{overview.lowStockProducts}</strong> running low.
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setSection('inventory')}
                        className="text-xs font-bold text-[#92400E] underline cursor-pointer self-start sm:self-auto"
                      >
                        Manage Inventory
                      </button>
                    </div>
                  )}

                  {/* Lower Grid */}
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                    {/* Recent Orders */}
                    <div className="lg:col-span-7 bg-white border border-[#D4CFC7] rounded-2xl p-5 space-y-4">
                      <div className="flex items-center justify-between">
                        <h2 className="font-display text-lg font-semibold text-[#161214]">Recent Orders</h2>
                        <button
                          type="button"
                          onClick={() => setSection('orders')}
                          className="text-xs font-semibold text-[#7A233E] hover:underline cursor-pointer"
                        >
                          View all
                        </button>
                      </div>
                      {overview.recentOrders.length === 0 ? (
                        <p className="text-xs text-[#6B6366] py-6 text-center">
                          No orders placed yet. Checkout orders appear here in real time.
                        </p>
                      ) : (
                        <div className="divide-y divide-[#EAE7E0] text-xs">
                          {overview.recentOrders.map((ord) => {
                            const st = ORDER_STATUS_META[ord.status];
                            return (
                              <div key={ord.id} className="py-3 flex items-center justify-between gap-3">
                                <div className="min-w-0">
                                  <p className="font-mono font-semibold text-[#161214]">
                                    #{ord.orderNumber} · {ord.customerName}
                                  </p>
                                  <p className="text-[11px] text-[#6B6366]">
                                    {ord.city} · {formatDateTime(ord.createdAt)}
                                  </p>
                                </div>
                                <div className="text-right shrink-0 space-y-1">
                                  <p className="font-semibold text-[#161214] tabular-nums">
                                    {formatPkr(ord.total, currency)}
                                  </p>
                                  <StatusBadge label={st.label} className={st.className} />
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>

                    {/* Recent Activity */}
                    <div className="lg:col-span-5 bg-white border border-[#D4CFC7] rounded-2xl p-5 space-y-4">
                      <h2 className="font-display text-lg font-semibold text-[#161214]">Recent Activity</h2>
                      {overview.recentActivities.length === 0 ? (
                        <p className="text-xs text-[#6B6366] py-6 text-center">No recent admin activity yet.</p>
                      ) : (
                        <ul className="space-y-3 text-xs">
                          {overview.recentActivities.map((act) => (
                            <li key={act.id} className="border-s-2 border-[#E8C57B] ps-3 py-0.5">
                              <p className="text-[#161214] font-medium leading-snug">{act.summary}</p>
                              <p className="text-[11px] text-[#6B6366] mt-0.5">
                                {act.actorEmail} · {formatDateTime(act.createdAt)}
                              </p>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  </div>
                </>
              ) : null}
            </div>
          )}

          <Suspense
            fallback={
              <div className="py-16 flex items-center justify-center gap-2 text-xs text-[#524B4E]">
                <Loader2 className="w-4 h-4 animate-spin text-[#7A233E]" />
                <span>Loading section…</span>
              </div>
            }
          >
            {section === 'products' && (
              <ProductsPanel
                categories={categories}
                currency={currency}
                onNotify={showNotify}
                onCatalogChange={handleCatalogChange}
              />
            )}

            {section === 'categories' && (
              <CategoriesPanel
                categories={categories}
                onReload={loadCategories}
                onNotify={showNotify}
                onCatalogChange={handleCatalogChange}
              />
            )}

            {section === 'orders' && (
              <OrdersPanel
                currency={currency}
                onNotify={showNotify}
                onDataChange={() => void loadOverview()}
              />
            )}

            {section === 'customers' && (
              <CustomersPanel
                currency={currency}
                onNotify={showNotify}
                onDataChange={() => void loadOverview()}
              />
            )}

            {section === 'inventory' && (
              <InventoryPanel onNotify={showNotify} onCatalogChange={handleCatalogChange} />
            )}

            {section === 'content' && (
              <ContentPanel
                siteContent={siteContent}
                onUpdated={setSiteContent}
                onNotify={showNotify}
                onCatalogChange={handleCatalogChange}
              />
            )}

            {section === 'settings' && (
              <SettingsPanel
                siteContent={siteContent}
                adminEmail={adminEmail}
                envConfigured={envConfigured}
                onUpdated={setSiteContent}
                onNotify={showNotify}
                onCatalogChange={handleCatalogChange}
              />
            )}
          </Suspense>
        </main>
      </div>

      <AdminToast toast={toast} onDismiss={() => setToast(null)} />
    </div>
  );
};
