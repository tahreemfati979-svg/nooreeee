import React, { useState } from 'react';
import { Edit2, Loader2, Plus, Trash2, X } from 'lucide-react';
import type { CategoryRecord } from '../../types';
import { adminFetch } from '../../utils/adminApi';
import { AdminImageField, ConfirmDialog, EmptyState, StatusBadge } from './AdminShared';

interface CategoriesPanelProps {
  categories: CategoryRecord[];
  onReload: () => Promise<void>;
  onNotify: (type: 'success' | 'error', msg: string) => void;
  onCatalogChange: () => void;
}

interface CategoryFormState {
  isEdit: boolean;
  slug: string;
  parentGroup: 'makeup' | 'skincare' | 'beauty-accessories';
  nameEn: string;
  nameUr: string;
  descriptionEn: string;
  descriptionUr: string;
  image: string;
  sortOrder: string;
  isActive: boolean;
}

function emptyCategory(): CategoryFormState {
  return {
    isEdit: false,
    slug: '',
    parentGroup: 'skincare',
    nameEn: '',
    nameUr: '',
    descriptionEn: '',
    descriptionUr: '',
    image: '',
    sortOrder: '10',
    isActive: true,
  };
}

export const CategoriesPanel: React.FC<CategoriesPanelProps> = ({
  categories,
  onReload,
  onNotify,
  onCatalogChange,
}) => {
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<CategoryFormState>(() => emptyCategory());
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<CategoryRecord | null>(null);
  const [deleting, setDeleting] = useState(false);

  const openCreate = () => {
    setForm(emptyCategory());
    setModalOpen(true);
  };

  const openEdit = (cat: CategoryRecord) => {
    setForm({
      isEdit: true,
      slug: cat.slug,
      parentGroup: cat.parentGroup,
      nameEn: cat.name.en,
      nameUr: cat.name.ur || '',
      descriptionEn: cat.description.en || '',
      descriptionUr: cat.description.ur || '',
      image: cat.image || '',
      sortOrder: String(cat.sortOrder ?? 0),
      isActive: cat.isActive !== false,
    });
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanSlug = form.slug
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9\s-]/g, '')
      .replace(/\s+/g, '-')
      .replace(/-+/g, '-');

    if (!form.nameEn.trim() || (!form.isEdit && !cleanSlug)) {
      onNotify('error', 'Category name and slug are required.');
      return;
    }

    setSaving(true);
    try {
      const body = {
        ...(form.isEdit ? {} : { slug: cleanSlug }),
        parentGroup: form.parentGroup,
        name: { en: form.nameEn.trim(), ur: form.nameUr.trim() || form.nameEn.trim() },
        description: {
          en: form.descriptionEn.trim(),
          ur: form.descriptionUr.trim() || form.descriptionEn.trim(),
        },
        image: form.image.trim(),
        sortOrder: Math.max(0, Math.round(Number(form.sortOrder) || 0)),
        isActive: form.isActive,
      };
      if (form.isEdit) {
        await adminFetch(`/categories/${encodeURIComponent(form.slug)}`, {
          method: 'PUT',
          body: JSON.stringify(body),
        });
        onNotify('success', `Updated category "${form.nameEn.trim()}".`);
      } else {
        await adminFetch('/categories', {
          method: 'POST',
          body: JSON.stringify(body),
        });
        onNotify('success', `Created category "${form.nameEn.trim()}".`);
      }
      setModalOpen(false);
      await onReload();
      onCatalogChange();
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Unable to save category.');
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await adminFetch(`/categories/${encodeURIComponent(deleteTarget.slug)}`, {
        method: 'DELETE',
      });
      onNotify('success', `Deleted category "${deleteTarget.name.en}".`);
      setDeleteTarget(null);
      await onReload();
      onCatalogChange();
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Unable to delete category.');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl font-semibold text-[#161214]">Categories</h2>
          <p className="text-xs text-[#524B4E] mt-0.5">
            Organize skincare, makeup, and beauty tool collections with sort order and visibility.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center justify-center gap-2 rounded-full bg-[#161214] text-[#FAF7F2] px-5 py-2.5 text-xs font-semibold hover:bg-[#7A233E] transition-colors cursor-pointer shrink-0"
        >
          <Plus className="w-4 h-4" />
          Add Category
        </button>
      </div>

      <div className="bg-white border border-[#D4CFC7] rounded-2xl p-4 sm:p-5">
        {categories.length === 0 ? (
          <EmptyState
            title="No categories found"
            description="Create a product category to organize your storefront catalog."
          />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {categories.map((cat) => (
              <div
                key={cat.slug}
                className="rounded-xl border border-[#EAE7E0] bg-[#FAF7F2]/60 p-3.5 flex flex-col justify-between gap-3"
              >
                <div className="flex items-start gap-3">
                  <div className="w-12 h-12 rounded-lg overflow-hidden border border-[#D4CFC7] bg-white shrink-0">
                    {cat.image ? (
                      <img src={cat.image} alt="" className="w-full h-full object-cover" />
                    ) : null}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold text-sm text-[#161214] truncate">{cat.name.en}</p>
                    <p className="text-[11px] text-[#6B6366] font-mono truncate">{cat.slug}</p>
                    <p className="text-[11px] text-[#524B4E] mt-0.5 capitalize">
                      {cat.parentGroup} · {cat.productCount ?? 0} product{(cat.productCount ?? 0) === 1 ? '' : 's'}
                    </p>
                  </div>
                </div>
                <div className="flex items-center justify-between pt-2 border-t border-[#EAE7E0]">
                  <StatusBadge
                    label={cat.isActive ? 'Active' : 'Hidden'}
                    className={
                      cat.isActive
                        ? 'bg-[#DCFCE7] text-[#166534] border-[#16A34A]/25'
                        : 'bg-[#F4F3F0] text-[#524B4E] border-[#D4CFC7]'
                    }
                  />
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => openEdit(cat)}
                      className="p-1.5 rounded-lg text-[#524B4E] hover:bg-white hover:text-[#7A233E] cursor-pointer"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(cat)}
                      className="p-1.5 rounded-lg text-[#524B4E] hover:bg-[#FEE2E2] hover:text-[#991B1B] cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-[75] bg-[#161214]/55 backdrop-blur-[2px] flex items-center justify-center p-4">
          <form
            onSubmit={handleSave}
            className="w-full max-w-xl rounded-2xl bg-white border border-[#D4CFC7] shadow-2xl overflow-hidden"
          >
            <div className="flex items-center justify-between px-5 py-4 border-b border-[#EAE7E0]">
              <h3 className="font-display text-xl font-semibold text-[#161214]">
                {form.isEdit ? 'Edit Category' : 'Add Category'}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1.5 rounded-lg hover:bg-[#F4F3F0] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-4 max-h-[75vh] overflow-y-auto">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-[#161214] block">Name (EN) *</label>
                  <input
                    required
                    value={form.nameEn}
                    onChange={(e) => {
                      const val = e.target.value;
                      setForm((prev) => ({
                        ...prev,
                        nameEn: val,
                        slug: prev.isEdit
                          ? prev.slug
                          : val.toLowerCase().replace(/[^a-z0-9\s-]/g, '').trim().replace(/\s+/g, '-'),
                      }));
                    }}
                    className="w-full rounded-xl border border-[#C7C0B6] bg-[#FAF7F2] px-3 py-2 text-xs"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-[#161214] block">Name (UR)</label>
                  <input
                    dir="rtl"
                    value={form.nameUr}
                    onChange={(e) => setForm({ ...form, nameUr: e.target.value })}
                    className="w-full rounded-xl border border-[#C7C0B6] bg-[#FAF7F2] px-3 py-2 text-xs"
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-[#161214] block">Slug *</label>
                  <input
                    required
                    disabled={form.isEdit}
                    value={form.slug}
                    onChange={(e) => setForm({ ...form, slug: e.target.value })}
                    className="w-full rounded-xl border border-[#C7C0B6] bg-[#FAF7F2] px-3 py-2 text-xs font-mono disabled:opacity-60"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-[#161214] block">Group</label>
                  <select
                    value={form.parentGroup}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        parentGroup: e.target.value as CategoryFormState['parentGroup'],
                      })
                    }
                    className="w-full rounded-xl border border-[#C7C0B6] bg-[#FAF7F2] px-3 py-2 text-xs"
                  >
                    <option value="skincare">Skincare</option>
                    <option value="makeup">Makeup</option>
                    <option value="beauty-accessories">Beauty Accessories</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-[#161214] block">Sort Order</label>
                  <input
                    type="number"
                    min="0"
                    value={form.sortOrder}
                    onChange={(e) => setForm({ ...form, sortOrder: e.target.value })}
                    className="w-full rounded-xl border border-[#C7C0B6] bg-[#FAF7F2] px-3 py-2 text-xs tabular-nums"
                  />
                </div>
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-[#161214] block">Description (EN)</label>
                <textarea
                  rows={2}
                  value={form.descriptionEn}
                  onChange={(e) => setForm({ ...form, descriptionEn: e.target.value })}
                  className="w-full rounded-xl border border-[#C7C0B6] bg-[#FAF7F2] px-3 py-2 text-xs"
                />
              </div>
              <AdminImageField
                label="Category Image"
                value={form.image}
                onChange={(url) => setForm({ ...form, image: url })}
                onNotify={onNotify}
              />
              <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#161214] cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.isActive}
                  onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
                  className="accent-[#7A233E]"
                />
                Active &amp; visible on storefront
              </label>
            </div>
            <div className="px-5 py-4 border-t border-[#EAE7E0] bg-[#FAF7F2] flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-xl border border-[#D4CFC7] bg-white px-4 py-2 text-xs font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="rounded-full bg-[#161214] text-white px-5 py-2 text-xs font-semibold hover:bg-[#7A233E] flex items-center gap-1.5 cursor-pointer"
              >
                {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                Save Category
              </button>
            </div>
          </form>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete category?"
        description={`"${deleteTarget?.name.en || ''}" will be permanently removed. Categories with assigned products cannot be deleted until reassigned.`}
        busy={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
};
