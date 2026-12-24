import React, { useCallback, useEffect, useState } from 'react';
import {
  Edit2,
  Eye,
  EyeOff,
  Loader2,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import type {
  CategoryRecord,
  FinishType,
  Product,
  ShadeOption,
  SkinType,
} from '../../types';
import { adminFetch } from '../../utils/adminApi';
import {
  AdminImageField,
  ConfirmDialog,
  EmptyState,
  PaginationBar,
  StatusBadge,
  formatPkr,
} from './AdminShared';

const SKIN_TYPES: SkinType[] = ['dry', 'oily', 'sensitive', 'combination', 'normal'];
const FINISH_TYPES: FinishType[] = [
  'Matte',
  'Creamy',
  'Satin',
  'Glossy',
  'Velvet',
  'Dewy',
  'Shimmer',
  'Luminous',
];

interface ProductsPanelProps {
  categories: CategoryRecord[];
  currency: string;
  onNotify: (type: 'success' | 'error', msg: string) => void;
  onCatalogChange: () => void;
}

interface ProductFormState {
  id?: string;
  slug: string;
  brand: string;
  nameEn: string;
  nameUr: string;
  subtitleEn: string;
  subtitleUr: string;
  category: string;
  parentGroup: 'makeup' | 'skincare' | 'beauty-accessories';
  collection: 'velvet-rose' | 'golden-nectar' | 'silk-atelier';
  price: string;
  originalPrice: string;
  stock: string;
  lowStockThreshold: string;
  size: string;
  isAvailable: boolean;
  allSkinTypesSuitable: boolean;
  skinTypes: SkinType[];
  descriptionEn: string;
  descriptionUr: string;
  ingredientsEn: string;
  ingredientsUr: string;
  howToUseEn: string;
  howToUseUr: string;
  images: string[];
  shades: ShadeOption[];
  isBestSeller: boolean;
  isNewArrival: boolean;
  isTrending: boolean;
  isSkincareEssential: boolean;
  isCustomerFavorite: boolean;
  isSpecialOffer: boolean;
}

function emptyForm(defaultCategory = 'lipsticks'): ProductFormState {
  return {
    slug: '',
    brand: "noore'beauty",
    nameEn: '',
    nameUr: '',
    subtitleEn: '',
    subtitleUr: '',
    category: defaultCategory,
    parentGroup: 'makeup',
    collection: 'velvet-rose',
    price: '',
    originalPrice: '',
    stock: '20',
    lowStockThreshold: '5',
    size: '3.5g',
    isAvailable: true,
    allSkinTypesSuitable: true,
    skinTypes: ['normal'],
    descriptionEn: '',
    descriptionUr: '',
    ingredientsEn: '',
    ingredientsUr: '',
    howToUseEn: '',
    howToUseUr: '',
    images: [''],
    shades: [],
    isBestSeller: false,
    isNewArrival: true,
    isTrending: false,
    isSkincareEssential: false,
    isCustomerFavorite: false,
    isSpecialOffer: false,
  };
}

function productToForm(p: Product): ProductFormState {
  return {
    id: p.id,
    slug: p.slug,
    brand: p.brand,
    nameEn: p.name.en,
    nameUr: p.name.ur || '',
    subtitleEn: p.subtitle.en || '',
    subtitleUr: p.subtitle.ur || '',
    category: p.category,
    parentGroup: p.parentGroup,
    collection: p.collection || 'velvet-rose',
    price: String(p.price),
    originalPrice: p.originalPrice !== undefined ? String(p.originalPrice) : '',
    stock: String(p.stock ?? 0),
    lowStockThreshold: String(p.lowStockThreshold ?? 5),
    size: p.size || '30ml',
    isAvailable: p.isAvailable !== false,
    allSkinTypesSuitable: Boolean(p.allSkinTypesSuitable),
    skinTypes: p.skinTypes?.length ? [...p.skinTypes] : ['normal'],
    descriptionEn: p.description.en || '',
    descriptionUr: p.description.ur || '',
    ingredientsEn: p.ingredients.en || '',
    ingredientsUr: p.ingredients.ur || '',
    howToUseEn: p.howToUse.en || '',
    howToUseUr: p.howToUse.ur || '',
    images: p.images?.length ? [...p.images] : [''],
    shades: p.shades ? p.shades.map((s) => ({ ...s, name: { ...s.name }, finishLabel: { ...s.finishLabel } })) : [],
    isBestSeller: Boolean(p.isBestSeller),
    isNewArrival: Boolean(p.isNewArrival),
    isTrending: Boolean(p.isTrending),
    isSkincareEssential: Boolean(p.isSkincareEssential),
    isCustomerFavorite: Boolean(p.isCustomerFavorite),
    isSpecialOffer: Boolean(p.isSpecialOffer),
  };
}

export const ProductsPanel: React.FC<ProductsPanelProps> = ({
  categories,
  currency,
  onNotify,
  onCatalogChange,
}) => {
  const [items, setItems] = useState<Product[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const limit = 10;

  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [availabilityFilter, setAvailabilityFilter] = useState<'all' | 'available' | 'hidden'>('all');
  const [loading, setLoading] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<ProductFormState>(() => emptyForm());
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Product | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadProducts = useCallback(async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams({
        page: String(page),
        limit: String(limit),
        availability: availabilityFilter,
      });
      if (search.trim()) qs.set('search', search.trim());
      if (categoryFilter !== 'all') qs.set('category', categoryFilter);
      const res = await adminFetch<{ items: Product[]; total: number }>(`/products?${qs.toString()}`);
      setItems(res.items || []);
      setTotal(res.total || 0);
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Unable to load products.');
    } finally {
      setLoading(false);
    }
  }, [availabilityFilter, categoryFilter, onNotify, page, search]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadProducts();
    }, 180);
    return () => window.clearTimeout(timer);
  }, [loadProducts]);

  const openCreate = () => {
    setForm(emptyForm(categories[0]?.slug || 'lipsticks'));
    setModalOpen(true);
  };

  const openEdit = (product: Product) => {
    setForm(productToForm(product));
    setModalOpen(true);
  };

  const handleToggleAvailability = async (product: Product) => {
    try {
      const next = product.isAvailable === false;
      await adminFetch(`/products/${encodeURIComponent(product.id)}/stock`, {
        method: 'PATCH',
        body: JSON.stringify({
          stock: product.stock ?? 0,
          lowStockThreshold: product.lowStockThreshold ?? 5,
          isAvailable: next,
        }),
      });
      onNotify('success', `${product.name.en} is now ${next ? 'visible' : 'hidden'} on storefront.`);
      onCatalogChange();
      void loadProducts();
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Could not update availability.');
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.nameEn.trim()) {
      onNotify('error', 'Product name (English) is required.');
      return;
    }
    const priceNum = Number(form.price);
    if (!Number.isFinite(priceNum) || priceNum < 0) {
      onNotify('error', 'Please enter a valid price.');
      return;
    }
    const cleanImages = form.images.map((u) => u.trim()).filter(Boolean);
    const cleanShades = form.shades
      .filter((s) => s.name.en.trim())
      .map((s, idx) => ({
        ...s,
        id: s.id.trim() || `shade-${idx + 1}`,
        name: { en: s.name.en.trim(), ur: s.name.ur.trim() || s.name.en.trim() },
        hex: /^#[0-9a-fA-F]{3,8}$/.test(s.hex.trim()) ? s.hex.trim() : '#7A233E',
        finishLabel: {
          en: s.finishLabel?.en?.trim() || `${s.finish} Finish`,
          ur: s.finishLabel?.ur?.trim() || s.finish,
        },
        image: s.image?.trim() || undefined,
      }));

    const payload = {
      slug: form.slug.trim() || undefined,
      brand: form.brand.trim() || "noore'beauty",
      name: { en: form.nameEn.trim(), ur: form.nameUr.trim() || form.nameEn.trim() },
      subtitle: { en: form.subtitleEn.trim(), ur: form.subtitleUr.trim() || form.subtitleEn.trim() },
      category: form.category,
      parentGroup: form.parentGroup,
      collection: form.collection,
      price: priceNum,
      originalPrice: form.originalPrice.trim() ? Number(form.originalPrice) : null,
      stock: Math.max(0, Math.round(Number(form.stock) || 0)),
      lowStockThreshold: Math.max(0, Math.round(Number(form.lowStockThreshold) || 5)),
      size: form.size.trim() || '30ml',
      isAvailable: form.isAvailable,
      allSkinTypesSuitable: form.allSkinTypesSuitable,
      skinTypes: form.skinTypes.length > 0 ? form.skinTypes : ['normal'],
      description: {
        en: form.descriptionEn.trim(),
        ur: form.descriptionUr.trim() || form.descriptionEn.trim(),
      },
      ingredients: {
        en: form.ingredientsEn.trim(),
        ur: form.ingredientsUr.trim() || form.ingredientsEn.trim(),
      },
      howToUse: {
        en: form.howToUseEn.trim(),
        ur: form.howToUseUr.trim() || form.howToUseEn.trim(),
      },
      images: cleanImages,
      shades: cleanShades,
      isBestSeller: form.isBestSeller,
      isNewArrival: form.isNewArrival,
      isTrending: form.isTrending,
      isSkincareEssential: form.isSkincareEssential,
      isCustomerFavorite: form.isCustomerFavorite,
      isSpecialOffer: form.isSpecialOffer,
    };

    setSaving(true);
    try {
      if (form.id) {
        await adminFetch(`/products/${encodeURIComponent(form.id)}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
        onNotify('success', `Updated "${payload.name.en}".`);
      } else {
        await adminFetch('/products', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        onNotify('success', `Created "${payload.name.en}".`);
      }
      setModalOpen(false);
      onCatalogChange();
      void loadProducts();
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Unable to save product.');
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await adminFetch(`/products/${encodeURIComponent(deleteTarget.id)}`, { method: 'DELETE' });
      onNotify('success', `Deleted "${deleteTarget.name.en}".`);
      setDeleteTarget(null);
      onCatalogChange();
      void loadProducts();
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Unable to delete product.');
    } finally {
      setDeleting(false);
    }
  };

  const addShadeRow = () => {
    setForm((prev) => ({
      ...prev,
      shades: [
        ...prev.shades,
        {
          id: `sh-${Date.now().toString(36)}`,
          code: `0${prev.shades.length + 1}`,
          name: { en: '', ur: '' },
          hex: '#7A233E',
          finish: 'Velvet',
          finishLabel: { en: 'Velvet Finish', ur: 'مخملی فنش' },
          image: '',
        },
      ],
    }));
  };

  const toggleSkinType = (st: SkinType) => {
    setForm((prev) => ({
      ...prev,
      skinTypes: prev.skinTypes.includes(st)
        ? prev.skinTypes.filter((x) => x !== st)
        : [...prev.skinTypes, st],
    }));
  };

  return (
    <div className="space-y-5">
      {/* Header & Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl font-semibold text-[#161214]">Products</h2>
          <p className="text-xs text-[#524B4E] mt-0.5">
            Create, edit, price, upload images, and manage shades synced directly to the live store.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center justify-center gap-2 rounded-full bg-[#161214] text-[#FAF7F2] px-5 py-2.5 text-xs font-semibold hover:bg-[#7A233E] transition-colors cursor-pointer shrink-0"
        >
          <Plus className="w-4 h-4" />
          Add Product
        </button>
      </div>

      {/* Filters */}
      <div className="bg-white border border-[#D4CFC7] rounded-2xl p-4 grid grid-cols-1 sm:grid-cols-12 gap-3">
        <div className="sm:col-span-6 relative">
          <Search className="w-4 h-4 text-[#6B6366] absolute start-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search by product name, brand, or slug…"
            className="w-full rounded-xl border border-[#D4CFC7] bg-[#FAF7F2] ps-10 pe-3 py-2 text-xs text-[#161214] focus:outline-none focus:border-[#7A233E] focus:bg-white"
          />
        </div>
        <div className="sm:col-span-3">
          <select
            value={categoryFilter}
            onChange={(e) => {
              setCategoryFilter(e.target.value);
              setPage(1);
            }}
            className="w-full rounded-xl border border-[#D4CFC7] bg-[#FAF7F2] px-3 py-2 text-xs font-medium text-[#161214] focus:outline-none focus:border-[#7A233E]"
          >
            <option value="all">All categories</option>
            {categories.map((c) => (
              <option key={c.slug} value={c.slug}>
                {c.name.en}
              </option>
            ))}
          </select>
        </div>
        <div className="sm:col-span-3">
          <select
            value={availabilityFilter}
            onChange={(e) => {
              setAvailabilityFilter(e.target.value as 'all' | 'available' | 'hidden');
              setPage(1);
            }}
            className="w-full rounded-xl border border-[#D4CFC7] bg-[#FAF7F2] px-3 py-2 text-xs font-medium text-[#161214] focus:outline-none focus:border-[#7A233E]"
          >
            <option value="all">All visibility</option>
            <option value="available">Visible on store</option>
            <option value="hidden">Hidden drafts</option>
          </select>
        </div>
      </div>

      {/* Table Card */}
      <div className="bg-white border border-[#D4CFC7] rounded-2xl p-4 sm:p-5">
        {loading ? (
          <div className="py-14 flex items-center justify-center gap-2 text-xs text-[#524B4E]">
            <Loader2 className="w-4 h-4 animate-spin text-[#7A233E]" />
            Loading catalog…
          </div>
        ) : items.length === 0 ? (
          <EmptyState
            title="No matching products"
            description="Adjust your filters or add a new product to the catalog."
            action={
              <button
                type="button"
                onClick={openCreate}
                className="rounded-full bg-[#161214] text-white px-4 py-2 text-xs font-semibold hover:bg-[#7A233E] cursor-pointer"
              >
                Add first product
              </button>
            }
          />
        ) : (
          <>
            {/* Desktop Table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#EAE7E0] text-[11px] font-bold uppercase tracking-wider text-[#6B6366]">
                    <th className="py-2.5 pe-4">Product</th>
                    <th className="py-2.5 px-3">Category</th>
                    <th className="py-2.5 px-3">Price</th>
                    <th className="py-2.5 px-3">Stock</th>
                    <th className="py-2.5 px-3">Status</th>
                    <th className="py-2.5 ps-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EAE7E0] text-xs">
                  {items.map((p) => {
                    const low = (p.stock ?? 0) > 0 && (p.stock ?? 0) <= (p.lowStockThreshold ?? 5);
                    const out = (p.stock ?? 0) <= 0;
                    return (
                      <tr key={p.id} className="hover:bg-[#FAF7F2]/70 transition-colors">
                        <td className="py-3 pe-4">
                          <div className="flex items-center gap-3 min-w-[220px]">
                            <img
                              src={p.shades?.[0]?.image || p.images?.[0] || ''}
                              alt=""
                              className="w-11 h-11 rounded-lg object-cover border border-[#EAE7E0] bg-[#FAF7F2] shrink-0"
                            />
                            <div className="min-w-0">
                              <p className="font-semibold text-[#161214] truncate">{p.name.en}</p>
                              <p className="text-[11px] text-[#6B6366] truncate">
                                {p.brand} · {p.shades?.length || 0} shade{(p.shades?.length || 0) === 1 ? '' : 's'}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="py-3 px-3 text-[#524B4E] whitespace-nowrap">{p.category}</td>
                        <td className="py-3 px-3 whitespace-nowrap tabular-nums">
                          <span className="font-semibold text-[#161214]">{formatPkr(p.price, currency)}</span>
                          {p.originalPrice && p.originalPrice > p.price && (
                            <span className="block text-[10px] text-[#8A8285] line-through">
                              {formatPkr(p.originalPrice, currency)}
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-3 whitespace-nowrap">
                          <StatusBadge
                            label={`${p.stock ?? 0} in stock`}
                            className={
                              out
                                ? 'bg-[#FEE2E2] text-[#991B1B] border-[#DC2626]/25'
                                : low
                                ? 'bg-[#FEF3C7] text-[#92400E] border-[#F59E0B]/30'
                                : 'bg-[#DCFCE7] text-[#166534] border-[#16A34A]/25'
                            }
                          />
                        </td>
                        <td className="py-3 px-3 whitespace-nowrap">
                          <StatusBadge
                            label={p.isAvailable === false ? 'Hidden' : 'Visible'}
                            className={
                              p.isAvailable === false
                                ? 'bg-[#F4F3F0] text-[#524B4E] border-[#D4CFC7]'
                                : 'bg-[#F6ECF0] text-[#7A233E] border-[#7A233E]/25'
                            }
                          />
                        </td>
                        <td className="py-3 ps-3 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => handleToggleAvailability(p)}
                              title={p.isAvailable === false ? 'Show on store' : 'Hide from store'}
                              className="p-2 rounded-lg text-[#524B4E] hover:bg-[#F4F3F0] hover:text-[#161214] cursor-pointer"
                            >
                              {p.isAvailable === false ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
                            </button>
                            <button
                              type="button"
                              onClick={() => openEdit(p)}
                              title="Edit product"
                              className="p-2 rounded-lg text-[#524B4E] hover:bg-[#F4F3F0] hover:text-[#7A233E] cursor-pointer"
                            >
                              <Edit2 className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeleteTarget(p)}
                              title="Delete product"
                              className="p-2 rounded-lg text-[#524B4E] hover:bg-[#FEE2E2] hover:text-[#991B1B] cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile Cards */}
            <div className="md:hidden space-y-3">
              {items.map((p) => (
                <div key={p.id} className="rounded-xl border border-[#EAE7E0] p-3.5 space-y-3">
                  <div className="flex items-start gap-3">
                    <img
                      src={p.shades?.[0]?.image || p.images?.[0] || ''}
                      alt=""
                      className="w-14 h-14 rounded-lg object-cover border border-[#EAE7E0] shrink-0"
                    />
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-sm text-[#161214] truncate">{p.name.en}</p>
                      <p className="text-[11px] text-[#6B6366]">{p.category} · {p.shades?.length || 0} shades</p>
                      <p className="text-xs font-bold text-[#7A233E] mt-0.5 tabular-nums">
                        {formatPkr(p.price, currency)} · {p.stock ?? 0} in stock
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center justify-between pt-2 border-t border-[#F4F3F0]">
                    <StatusBadge
                      label={p.isAvailable === false ? 'Hidden' : 'Visible'}
                      className={
                        p.isAvailable === false
                          ? 'bg-[#F4F3F0] text-[#524B4E] border-[#D4CFC7]'
                          : 'bg-[#F6ECF0] text-[#7A233E] border-[#7A233E]/25'
                      }
                    />
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => openEdit(p)}
                        className="rounded-lg border border-[#D4CFC7] px-3 py-1.5 text-[11px] font-semibold text-[#161214] cursor-pointer"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(p)}
                        className="rounded-lg border border-[#FCA5A5] px-3 py-1.5 text-[11px] font-semibold text-[#991B1B] cursor-pointer"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <PaginationBar page={page} limit={limit} total={total} onPageChange={setPage} />
          </>
        )}
      </div>

      {/* Add/Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-[75] bg-[#161214]/55 backdrop-blur-[2px] flex items-center justify-center p-3 sm:p-5">
          <form
            onSubmit={handleSave}
            className="w-full max-w-4xl max-h-[90vh] flex flex-col rounded-2xl bg-white border border-[#D4CFC7] shadow-2xl overflow-hidden"
          >
            <div className="flex items-center justify-between px-5 sm:px-6 py-4 border-b border-[#EAE7E0] shrink-0">
              <div>
                <h3 className="font-display text-xl font-semibold text-[#161214]">
                  {form.id ? 'Edit Product' : 'Add New Product'}
                </h3>
                <p className="text-[11px] text-[#6B6366]">
                  Changes sync immediately to the live customer storefront.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-2 rounded-lg hover:bg-[#F4F3F0] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 sm:p-6 overflow-y-auto flex-1 space-y-6">
              {/* Basic Info */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-[#161214] block">Product Name (EN) *</label>
                  <input
                    required
                    value={form.nameEn}
                    onChange={(e) => setForm({ ...form, nameEn: e.target.value })}
                    className="w-full rounded-xl border border-[#C7C0B6] bg-[#FAF7F2] px-3 py-2 text-xs focus:outline-none focus:border-[#7A233E] focus:bg-white"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-[#161214] block">Product Name (UR)</label>
                  <input
                    dir="rtl"
                    value={form.nameUr}
                    onChange={(e) => setForm({ ...form, nameUr: e.target.value })}
                    className="w-full rounded-xl border border-[#C7C0B6] bg-[#FAF7F2] px-3 py-2 text-xs focus:outline-none focus:border-[#7A233E] focus:bg-white"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-[#161214] block">Subtitle (EN)</label>
                  <input
                    value={form.subtitleEn}
                    onChange={(e) => setForm({ ...form, subtitleEn: e.target.value })}
                    className="w-full rounded-xl border border-[#C7C0B6] bg-[#FAF7F2] px-3 py-2 text-xs focus:outline-none focus:border-[#7A233E] focus:bg-white"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-[#161214] block">Brand</label>
                  <input
                    value={form.brand}
                    onChange={(e) => setForm({ ...form, brand: e.target.value })}
                    className="w-full rounded-xl border border-[#C7C0B6] bg-[#FAF7F2] px-3 py-2 text-xs focus:outline-none focus:border-[#7A233E] focus:bg-white"
                  />
                </div>
              </div>

              {/* Classification & Pricing */}
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-[#161214] block">Category</label>
                  <select
                    value={form.category}
                    onChange={(e) => {
                      const slug = e.target.value;
                      const cat = categories.find((c) => c.slug === slug);
                      setForm({
                        ...form,
                        category: slug,
                        parentGroup: cat?.parentGroup || form.parentGroup,
                      });
                    }}
                    className="w-full rounded-xl border border-[#C7C0B6] bg-[#FAF7F2] px-3 py-2 text-xs focus:outline-none focus:border-[#7A233E]"
                  >
                    {categories.map((c) => (
                      <option key={c.slug} value={c.slug}>
                        {c.name.en}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-[#161214] block">Parent Group</label>
                  <select
                    value={form.parentGroup}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        parentGroup: e.target.value as ProductFormState['parentGroup'],
                      })
                    }
                    className="w-full rounded-xl border border-[#C7C0B6] bg-[#FAF7F2] px-3 py-2 text-xs focus:outline-none focus:border-[#7A233E]"
                  >
                    <option value="makeup">Makeup</option>
                    <option value="skincare">Skincare</option>
                    <option value="beauty-accessories">Beauty Accessories</option>
                  </select>
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-[#161214] block">Price ({currency}) *</label>
                  <input
                    required
                    type="number"
                    min="0"
                    step="1"
                    value={form.price}
                    onChange={(e) => setForm({ ...form, price: e.target.value })}
                    className="w-full rounded-xl border border-[#C7C0B6] bg-[#FAF7F2] px-3 py-2 text-xs tabular-nums focus:outline-none focus:border-[#7A233E] focus:bg-white"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-[#161214] block">Original / Compare Price</label>
                  <input
                    type="number"
                    min="0"
                    step="1"
                    placeholder="Optional"
                    value={form.originalPrice}
                    onChange={(e) => setForm({ ...form, originalPrice: e.target.value })}
                    className="w-full rounded-xl border border-[#C7C0B6] bg-[#FAF7F2] px-3 py-2 text-xs tabular-nums focus:outline-none focus:border-[#7A233E] focus:bg-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-[#161214] block">Stock Quantity</label>
                  <input
                    type="number"
                    min="0"
                    value={form.stock}
                    onChange={(e) => setForm({ ...form, stock: e.target.value })}
                    className="w-full rounded-xl border border-[#C7C0B6] bg-[#FAF7F2] px-3 py-2 text-xs tabular-nums focus:outline-none focus:border-[#7A233E]"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-[#161214] block">Low Stock Alert</label>
                  <input
                    type="number"
                    min="0"
                    value={form.lowStockThreshold}
                    onChange={(e) => setForm({ ...form, lowStockThreshold: e.target.value })}
                    className="w-full rounded-xl border border-[#C7C0B6] bg-[#FAF7F2] px-3 py-2 text-xs tabular-nums focus:outline-none focus:border-[#7A233E]"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-[#161214] block">Size / Volume</label>
                  <input
                    value={form.size}
                    onChange={(e) => setForm({ ...form, size: e.target.value })}
                    placeholder="3.5g / 30ml"
                    className="w-full rounded-xl border border-[#C7C0B6] bg-[#FAF7F2] px-3 py-2 text-xs focus:outline-none focus:border-[#7A233E]"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-[#161214] block">Collection</label>
                  <select
                    value={form.collection}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        collection: e.target.value as ProductFormState['collection'],
                      })
                    }
                    className="w-full rounded-xl border border-[#C7C0B6] bg-[#FAF7F2] px-3 py-2 text-xs focus:outline-none focus:border-[#7A233E]"
                  >
                    <option value="velvet-rose">Velvet Rose</option>
                    <option value="golden-nectar">Golden Nectar</option>
                    <option value="silk-atelier">Silk Atelier</option>
                  </select>
                </div>
              </div>

              {/* Flags */}
              <div className="space-y-2">
                <p className="text-xs font-bold text-[#161214]">Visibility &amp; Merchandising</p>
                <div className="flex flex-wrap gap-2">
                  {[
                    { key: 'isAvailable', label: 'Visible on store' },
                    { key: 'isBestSeller', label: 'Best Seller' },
                    { key: 'isNewArrival', label: 'New Arrival' },
                    { key: 'isTrending', label: 'Trending' },
                    { key: 'isSkincareEssential', label: 'Skincare Essential' },
                    { key: 'isCustomerFavorite', label: 'Customer Favorite' },
                    { key: 'isSpecialOffer', label: 'Special Offer' },
                    { key: 'allSkinTypesSuitable', label: 'All Skin Types' },
                  ].map((flag) => {
                    const checked = Boolean(form[flag.key as keyof ProductFormState]);
                    return (
                      <label
                        key={flag.key}
                        className={`inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 text-xs font-medium cursor-pointer transition-colors ${
                          checked
                            ? 'bg-[#F6ECF0] border-[#7A233E]/40 text-[#7A233E]'
                            : 'bg-[#FAF7F2] border-[#D4CFC7] text-[#524B4E]'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={(e) =>
                            setForm({ ...form, [flag.key]: e.target.checked } as ProductFormState)
                          }
                          className="accent-[#7A233E]"
                        />
                        {flag.label}
                      </label>
                    );
                  })}
                </div>
              </div>

              {/* Skin types */}
              <div className="space-y-2">
                <p className="text-xs font-bold text-[#161214]">Suitable Skin Types</p>
                <div className="flex flex-wrap gap-2">
                  {SKIN_TYPES.map((st) => {
                    const active = form.skinTypes.includes(st);
                    return (
                      <button
                        key={st}
                        type="button"
                        onClick={() => toggleSkinType(st)}
                        className={`rounded-lg border px-3 py-1 text-xs font-semibold capitalize cursor-pointer ${
                          active
                            ? 'bg-[#161214] text-white border-[#161214]'
                            : 'bg-white text-[#524B4E] border-[#D4CFC7]'
                        }`}
                      >
                        {st}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Descriptions */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-[#161214] block">Description (EN)</label>
                  <textarea
                    rows={3}
                    value={form.descriptionEn}
                    onChange={(e) => setForm({ ...form, descriptionEn: e.target.value })}
                    className="w-full rounded-xl border border-[#C7C0B6] bg-[#FAF7F2] px-3 py-2 text-xs focus:outline-none focus:border-[#7A233E] focus:bg-white"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-[#161214] block">Ingredients (EN)</label>
                  <textarea
                    rows={3}
                    value={form.ingredientsEn}
                    onChange={(e) => setForm({ ...form, ingredientsEn: e.target.value })}
                    className="w-full rounded-xl border border-[#C7C0B6] bg-[#FAF7F2] px-3 py-2 text-xs focus:outline-none focus:border-[#7A233E] focus:bg-white"
                  />
                </div>
              </div>

              {/* Images */}
              <div className="space-y-3 border-t border-[#EAE7E0] pt-5">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-bold text-[#161214]">Product Images</p>
                  <button
                    type="button"
                    onClick={() => setForm({ ...form, images: [...form.images, ''] })}
                    className="text-xs font-semibold text-[#7A233E] hover:underline cursor-pointer"
                  >
                    + Add image slot
                  </button>
                </div>
                <div className="space-y-3">
                  {form.images.map((url, idx) => (
                    <div key={idx} className="flex items-end gap-2">
                      <div className="flex-1 min-w-0">
                        <AdminImageField
                          label={idx === 0 ? 'Primary Image' : `Gallery Image ${idx + 1}`}
                          value={url}
                          onChange={(nextUrl) => {
                            const updated = [...form.images];
                            updated[idx] = nextUrl;
                            setForm({ ...form, images: updated });
                          }}
                          onNotify={onNotify}
                        />
                      </div>
                      {form.images.length > 1 && (
                        <button
                          type="button"
                          onClick={() =>
                            setForm({ ...form, images: form.images.filter((_, i) => i !== idx) })
                          }
                          className="p-2 mb-1 rounded-lg border border-[#D4CFC7] text-[#991B1B] hover:bg-[#FEE2E2] cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {/* Shades / Variants */}
              <div className="space-y-3 border-t border-[#EAE7E0] pt-5">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs font-bold text-[#161214]">Shades &amp; Variants</p>
                    <p className="text-[11px] text-[#6B6366]">
                      Each shade maps directly to its own swatch color and product image.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={addShadeRow}
                    className="inline-flex items-center gap-1 rounded-lg border border-[#7A233E]/40 bg-[#F6ECF0] px-3 py-1.5 text-xs font-semibold text-[#7A233E] cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Add Shade
                  </button>
                </div>

                {form.shades.length === 0 ? (
                  <p className="text-xs text-[#6B6366] italic">No variants added yet. Product will use its primary image.</p>
                ) : (
                  <div className="space-y-3">
                    {form.shades.map((shade, idx) => (
                      <div
                        key={shade.id || idx}
                        className="rounded-xl border border-[#D4CFC7] bg-[#FAF7F2] p-3.5 space-y-3"
                      >
                        <div className="grid grid-cols-2 sm:grid-cols-12 gap-2.5 items-end">
                          <div className="col-span-2 sm:col-span-4 space-y-1">
                            <label className="text-[11px] font-semibold text-[#524B4E] block">Shade Name (EN)</label>
                            <input
                              value={shade.name.en}
                              onChange={(e) => {
                                const next = [...form.shades];
                                next[idx] = { ...shade, name: { ...shade.name, en: e.target.value } };
                                setForm({ ...form, shades: next });
                              }}
                              placeholder="Velvet Rose"
                              className="w-full rounded-lg border border-[#C7C0B6] bg-white px-2.5 py-1.5 text-xs"
                            />
                          </div>
                          <div className="col-span-1 sm:col-span-2 space-y-1">
                            <label className="text-[11px] font-semibold text-[#524B4E] block">Code</label>
                            <input
                              value={shade.code || ''}
                              onChange={(e) => {
                                const next = [...form.shades];
                                next[idx] = { ...shade, code: e.target.value };
                                setForm({ ...form, shades: next });
                              }}
                              placeholder="01"
                              className="w-full rounded-lg border border-[#C7C0B6] bg-white px-2.5 py-1.5 text-xs"
                            />
                          </div>
                          <div className="col-span-1 sm:col-span-2 space-y-1">
                            <label className="text-[11px] font-semibold text-[#524B4E] block">Color</label>
                            <div className="flex items-center gap-1.5">
                              <input
                                type="color"
                                value={/^#[0-9a-fA-F]{6}$/.test(shade.hex) ? shade.hex : '#7A233E'}
                                onChange={(e) => {
                                  const next = [...form.shades];
                                  next[idx] = { ...shade, hex: e.target.value };
                                  setForm({ ...form, shades: next });
                                }}
                                className="w-8 h-8 rounded border border-[#C7C0B6] cursor-pointer shrink-0"
                              />
                              <input
                                value={shade.hex}
                                onChange={(e) => {
                                  const next = [...form.shades];
                                  next[idx] = { ...shade, hex: e.target.value };
                                  setForm({ ...form, shades: next });
                                }}
                                className="w-full rounded-lg border border-[#C7C0B6] bg-white px-1.5 py-1.5 text-[11px] font-mono"
                              />
                            </div>
                          </div>
                          <div className="col-span-1 sm:col-span-3 space-y-1">
                            <label className="text-[11px] font-semibold text-[#524B4E] block">Finish</label>
                            <select
                              value={shade.finish}
                              onChange={(e) => {
                                const finish = e.target.value as FinishType;
                                const next = [...form.shades];
                                next[idx] = {
                                  ...shade,
                                  finish,
                                  finishLabel: { en: `${finish} Finish`, ur: finish },
                                };
                                setForm({ ...form, shades: next });
                              }}
                              className="w-full rounded-lg border border-[#C7C0B6] bg-white px-2.5 py-1.5 text-xs"
                            >
                              {FINISH_TYPES.map((f) => (
                                <option key={f} value={f}>
                                  {f}
                                </option>
                              ))}
                            </select>
                          </div>
                          <div className="col-span-1 flex justify-end">
                            <button
                              type="button"
                              onClick={() =>
                                setForm({
                                  ...form,
                                  shades: form.shades.filter((_, i) => i !== idx),
                                })
                              }
                              className="p-2 rounded-lg text-[#991B1B] hover:bg-[#FEE2E2] cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                        <AdminImageField
                          label="Dedicated Shade Image"
                          value={shade.image || ''}
                          onChange={(nextUrl) => {
                            const next = [...form.shades];
                            next[idx] = { ...shade, image: nextUrl };
                            setForm({ ...form, shades: next });
                          }}
                          onNotify={onNotify}
                        />
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="px-5 sm:px-6 py-4 border-t border-[#EAE7E0] bg-[#FAF7F2] flex items-center justify-end gap-2.5 shrink-0">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-xl border border-[#D4CFC7] bg-white px-4 py-2 text-xs font-semibold text-[#161214] hover:bg-[#F4F3F0] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="rounded-full bg-[#161214] text-white px-6 py-2.5 text-xs font-semibold hover:bg-[#7A233E] disabled:opacity-60 flex items-center gap-2 cursor-pointer"
              >
                {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>{form.id ? 'Save Changes' : 'Create Product'}</span>
              </button>
            </div>
          </form>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete product?"
        description={`"${deleteTarget?.name.en || ''}" will be permanently removed from the database and storefront.`}
        busy={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
};
