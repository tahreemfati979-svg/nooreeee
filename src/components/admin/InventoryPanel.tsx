import React, { useCallback, useEffect, useState } from 'react';
import { Loader2, Minus, Plus, Search } from 'lucide-react';
import type { Product } from '../../types';
import { adminFetch } from '../../utils/adminApi';
import { EmptyState, PaginationBar, StatusBadge } from './AdminShared';

interface InventoryPanelProps {
  onNotify: (type: 'success' | 'error', msg: string) => void;
  onCatalogChange: () => void;
}

export const InventoryPanel: React.FC<InventoryPanelProps> = ({
  onNotify,
  onCatalogChange,
}) => {
  const [items, setItems] = useState<Product[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const limit = 12;

  const [stockFilter, setStockFilter] = useState<'all' | 'low' | 'out' | 'in'>('all');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [draftStock, setDraftStock] = useState<Record<string, string>>({});

  const loadInventory = useCallback(async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams({
        page: String(page),
        limit: String(limit),
        stock: stockFilter,
      });
      if (search.trim()) qs.set('search', search.trim());
      const res = await adminFetch<{ items: Product[]; total: number }>(`/products?${qs.toString()}`);
      const list = res.items || [];
      setItems(list);
      setTotal(res.total || 0);
      const map: Record<string, string> = {};
      for (const p of list) map[p.id] = String(p.stock ?? 0);
      setDraftStock(map);
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Unable to load inventory.');
    } finally {
      setLoading(false);
    }
  }, [onNotify, page, search, stockFilter]);

  useEffect(() => {
    const t = window.setTimeout(() => {
      void loadInventory();
    }, 180);
    return () => window.clearTimeout(t);
  }, [loadInventory]);

  const updateStock = async (product: Product, nextStock: number, nextAvailable?: boolean) => {
    const clamped = Math.max(0, Math.round(nextStock));
    setSavingId(product.id);
    try {
      const res = await adminFetch<{ product: Product }>(
        `/products/${encodeURIComponent(product.id)}/stock`,
        {
          method: 'PATCH',
          body: JSON.stringify({
            stock: clamped,
            lowStockThreshold: product.lowStockThreshold ?? 5,
            isAvailable: nextAvailable !== undefined ? nextAvailable : product.isAvailable !== false,
          }),
        }
      );
      setItems((prev) => prev.map((p) => (p.id === product.id ? res.product : p)));
      setDraftStock((prev) => ({ ...prev, [product.id]: String(res.product.stock ?? 0) }));
      onNotify('success', `Saved stock for "${product.name.en}" (${res.product.stock}).`);
      onCatalogChange();
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Could not update stock.');
    } finally {
      setSavingId(null);
    }
  };

  return (
    <div className="space-y-5">
      <div>
        <h2 className="font-display text-2xl font-semibold text-[#161214]">Inventory</h2>
        <p className="text-xs text-[#524B4E] mt-0.5">
          Monitor low-stock alerts, adjust unit counts in real time, and control storefront availability.
        </p>
      </div>

      <div className="bg-white border border-[#D4CFC7] rounded-2xl p-4 flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[#6B6366] absolute start-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Filter inventory by product name or category…"
            className="w-full rounded-xl border border-[#D4CFC7] bg-[#FAF7F2] ps-10 pe-3 py-2 text-xs focus:outline-none focus:border-[#7A233E] focus:bg-white"
          />
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          {[
            { id: 'all', label: 'All' },
            { id: 'low', label: 'Low Stock' },
            { id: 'out', label: 'Out of Stock' },
            { id: 'in', label: 'Healthy' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setStockFilter(tab.id as typeof stockFilter);
                setPage(1);
              }}
              className={`rounded-xl px-3 py-2 text-xs font-semibold border transition-colors cursor-pointer ${
                stockFilter === tab.id
                  ? 'bg-[#161214] text-white border-[#161214]'
                  : 'bg-[#FAF7F2] text-[#524B4E] border-[#D4CFC7] hover:border-[#7A233E]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      <div className="bg-white border border-[#D4CFC7] rounded-2xl p-4 sm:p-5">
        {loading ? (
          <div className="py-14 flex items-center justify-center gap-2 text-xs text-[#524B4E]">
            <Loader2 className="w-4 h-4 animate-spin text-[#7A233E]" />
            Loading inventory…
          </div>
        ) : items.length === 0 ? (
          <EmptyState
            title="No items in this stock view"
            description="Every matching product looks healthy under the selected filter."
          />
        ) : (
          <>
            <div className="space-y-2.5">
              {items.map((p) => {
                const stock = p.stock ?? 0;
                const threshold = p.lowStockThreshold ?? 5;
                const isOut = stock <= 0;
                const isLow = stock > 0 && stock <= threshold;
                const busy = savingId === p.id;
                return (
                  <div
                    key={p.id}
                    className="rounded-xl border border-[#EAE7E0] p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <img
                        src={p.shades?.[0]?.image || p.images?.[0] || ''}
                        alt=""
                        className="w-11 h-11 rounded-lg object-cover border border-[#EAE7E0] shrink-0"
                      />
                      <div className="min-w-0">
                        <p className="font-semibold text-xs sm:text-sm text-[#161214] truncate">{p.name.en}</p>
                        <div className="flex flex-wrap items-center gap-1.5 mt-0.5">
                          <StatusBadge
                            label={isOut ? 'Out of stock' : isLow ? 'Low stock' : 'In stock'}
                            className={
                              isOut
                                ? 'bg-[#FEE2E2] text-[#991B1B] border-[#DC2626]/25'
                                : isLow
                                ? 'bg-[#FEF3C7] text-[#92400E] border-[#F59E0B]/30'
                                : 'bg-[#DCFCE7] text-[#166534] border-[#16A34A]/25'
                            }
                          />
                          <span className="text-[11px] text-[#6B6366]">Alert ≤ {threshold}</span>
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <div className="inline-flex items-center rounded-xl border border-[#D4CFC7] bg-[#FAF7F2] overflow-hidden">
                        <button
                          type="button"
                          disabled={busy || stock <= 0}
                          onClick={() => updateStock(p, stock - 1)}
                          className="p-2 hover:bg-white disabled:opacity-40 cursor-pointer"
                          aria-label="Decrease stock"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <input
                          type="number"
                          min="0"
                          value={draftStock[p.id] ?? String(stock)}
                          onChange={(e) =>
                            setDraftStock((prev) => ({ ...prev, [p.id]: e.target.value }))
                          }
                          onBlur={() => {
                            const parsed = Number(draftStock[p.id]);
                            if (Number.isFinite(parsed) && parsed !== stock) {
                              void updateStock(p, parsed);
                            }
                          }}
                          className="w-14 bg-white text-center text-xs font-bold tabular-nums py-1.5 focus:outline-none"
                        />
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => updateStock(p, stock + 1)}
                          className="p-2 hover:bg-white disabled:opacity-40 cursor-pointer"
                          aria-label="Increase stock"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => updateStock(p, stock + 5)}
                        className="rounded-lg border border-[#D4CFC7] bg-white px-2.5 py-1.5 text-[11px] font-semibold hover:border-[#7A233E] cursor-pointer"
                      >
                        +5
                      </button>

                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => updateStock(p, stock, p.isAvailable === false)}
                        className={`rounded-lg border px-3 py-1.5 text-[11px] font-semibold cursor-pointer ${
                          p.isAvailable === false
                            ? 'bg-[#F4F3F0] border-[#D4CFC7] text-[#524B4E]'
                            : 'bg-[#F6ECF0] border-[#7A233E]/30 text-[#7A233E]'
                        }`}
                      >
                        {p.isAvailable === false ? 'Hidden' : 'Live'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            <PaginationBar page={page} limit={limit} total={total} onPageChange={setPage} />
          </>
        )}
      </div>
    </div>
  );
};
