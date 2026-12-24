import React, { useCallback, useEffect, useState } from 'react';
import { Eye, Loader2, Search, Trash2, X } from 'lucide-react';
import type {
  ManagedOrderRecord,
  ManagedOrderStatus,
  ManagedPaymentStatus,
} from '../../types';
import { adminFetch } from '../../utils/adminApi';
import {
  ConfirmDialog,
  EmptyState,
  ORDER_STATUS_META,
  PAYMENT_STATUS_META,
  PaginationBar,
  StatusBadge,
  formatDateTime,
  formatPkr,
} from './AdminShared';

const STATUS_OPTIONS: ManagedOrderStatus[] = [
  'pending',
  'awaiting_verification',
  'confirmed',
  'processing',
  'shipped',
  'delivered',
  'cancelled',
];

const PAYMENT_OPTIONS: ManagedPaymentStatus[] = ['pending', 'paid', 'refunded'];

interface OrdersPanelProps {
  currency: string;
  onNotify: (type: 'success' | 'error', msg: string) => void;
  onDataChange: () => void;
}

export const OrdersPanel: React.FC<OrdersPanelProps> = ({
  currency,
  onNotify,
  onDataChange,
}) => {
  const [items, setItems] = useState<ManagedOrderRecord[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const limit = 10;

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [loading, setLoading] = useState(true);

  const [selected, setSelected] = useState<ManagedOrderRecord | null>(null);
  const [editStatus, setEditStatus] = useState<ManagedOrderStatus>('pending');
  const [editPayment, setEditPayment] = useState<ManagedPaymentStatus>('pending');
  const [editNotes, setEditNotes] = useState('');
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<ManagedOrderRecord | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadOrders = useCallback(async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams({
        page: String(page),
        limit: String(limit),
      });
      if (search.trim()) qs.set('search', search.trim());
      if (statusFilter !== 'all') qs.set('status', statusFilter);
      const res = await adminFetch<{ items: ManagedOrderRecord[]; total: number }>(
        `/orders?${qs.toString()}`
      );
      setItems(res.items || []);
      setTotal(res.total || 0);
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Unable to load orders.');
    } finally {
      setLoading(false);
    }
  }, [onNotify, page, search, statusFilter]);

  useEffect(() => {
    const t = window.setTimeout(() => {
      void loadOrders();
    }, 180);
    return () => window.clearTimeout(t);
  }, [loadOrders]);

  const openDetail = (order: ManagedOrderRecord) => {
    setSelected(order);
    setEditStatus(order.status);
    setEditPayment(order.paymentStatus);
    setEditNotes(order.notes || '');
  };

  const handleSaveOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected) return;
    setSaving(true);
    try {
      const res = await adminFetch<{ order: ManagedOrderRecord }>(
        `/orders/${encodeURIComponent(selected.id)}`,
        {
          method: 'PATCH',
          body: JSON.stringify({
            status: editStatus,
            paymentStatus: editPayment,
            notes: editNotes.trim(),
          }),
        }
      );
      setSelected(res.order);
      onNotify('success', `Order #${res.order.orderNumber} updated.`);
      onDataChange();
      void loadOrders();
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Unable to update order.');
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await adminFetch(`/orders/${encodeURIComponent(deleteTarget.id)}`, { method: 'DELETE' });
      onNotify('success', `Deleted order #${deleteTarget.orderNumber}.`);
      setDeleteTarget(null);
      if (selected?.id === deleteTarget.id) setSelected(null);
      onDataChange();
      void loadOrders();
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Unable to delete order.');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-5">
      <div>
        <h2 className="font-display text-2xl font-semibold text-[#161214]">Orders</h2>
        <p className="text-xs text-[#524B4E] mt-0.5">
          Track real customer checkout orders, confirm payments, and update fulfillment statuses.
        </p>
      </div>

      {/* Filters */}
      <div className="bg-white border border-[#D4CFC7] rounded-2xl p-4 grid grid-cols-1 sm:grid-cols-12 gap-3">
        <div className="sm:col-span-8 relative">
          <Search className="w-4 h-4 text-[#6B6366] absolute start-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search by order #, customer name, phone, email, or city…"
            className="w-full rounded-xl border border-[#D4CFC7] bg-[#FAF7F2] ps-10 pe-3 py-2 text-xs focus:outline-none focus:border-[#7A233E] focus:bg-white"
          />
        </div>
        <div className="sm:col-span-4">
          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            className="w-full rounded-xl border border-[#D4CFC7] bg-[#FAF7F2] px-3 py-2 text-xs font-medium"
          >
            <option value="all">All statuses</option>
            {STATUS_OPTIONS.map((s) => (
              <option key={s} value={s}>
                {ORDER_STATUS_META[s].label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="bg-white border border-[#D4CFC7] rounded-2xl p-4 sm:p-5">
        {loading ? (
          <div className="py-14 flex items-center justify-center gap-2 text-xs text-[#524B4E]">
            <Loader2 className="w-4 h-4 animate-spin text-[#7A233E]" />
            Loading orders…
          </div>
        ) : items.length === 0 ? (
          <EmptyState
            title="No orders yet"
            description="Orders placed through your website checkout appear here automatically with full shade and customer details."
          />
        ) : (
          <>
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#EAE7E0] text-[11px] font-bold uppercase tracking-wider text-[#6B6366]">
                    <th className="py-2.5 pe-4">Order</th>
                    <th className="py-2.5 px-3">Customer</th>
                    <th className="py-2.5 px-3">Items</th>
                    <th className="py-2.5 px-3">Total</th>
                    <th className="py-2.5 px-3">Status</th>
                    <th className="py-2.5 px-3">Payment</th>
                    <th className="py-2.5 ps-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EAE7E0] text-xs">
                  {items.map((ord) => {
                    const st = ORDER_STATUS_META[ord.status];
                    const pay = PAYMENT_STATUS_META[ord.paymentStatus];
                    const itemQty = ord.items.reduce((acc, i) => acc + i.quantity, 0);
                    return (
                      <tr key={ord.id} className="hover:bg-[#FAF7F2]/70 transition-colors">
                        <td className="py-3 pe-4">
                          <p className="font-mono font-semibold text-[#161214]">#{ord.orderNumber}</p>
                          <p className="text-[11px] text-[#6B6366]">{formatDateTime(ord.createdAt)}</p>
                        </td>
                        <td className="py-3 px-3">
                          <p className="font-semibold text-[#161214]">{ord.customerName}</p>
                          <p className="text-[11px] text-[#6B6366]">{ord.customerPhone} · {ord.city}</p>
                        </td>
                        <td className="py-3 px-3 tabular-nums text-[#524B4E]">{itemQty} item{itemQty === 1 ? '' : 's'}</td>
                        <td className="py-3 px-3 font-semibold text-[#161214] tabular-nums whitespace-nowrap">
                          {formatPkr(ord.total, currency)}
                        </td>
                        <td className="py-3 px-3">
                          <StatusBadge label={st.label} className={st.className} />
                        </td>
                        <td className="py-3 px-3">
                          <StatusBadge label={pay.label} className={pay.className} />
                        </td>
                        <td className="py-3 ps-3 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => openDetail(ord)}
                              title="View / Manage Order"
                              className="p-2 rounded-lg text-[#524B4E] hover:bg-[#F4F3F0] hover:text-[#7A233E] cursor-pointer"
                            >
                              <Eye className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeleteTarget(ord)}
                              title="Delete Order"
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

            <div className="md:hidden space-y-3">
              {items.map((ord) => {
                const st = ORDER_STATUS_META[ord.status];
                return (
                  <div key={ord.id} className="rounded-xl border border-[#EAE7E0] p-3.5 space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="font-mono text-xs font-bold text-[#161214]">#{ord.orderNumber}</p>
                        <p className="text-sm font-semibold text-[#161214]">{ord.customerName}</p>
                        <p className="text-[11px] text-[#6B6366]">{ord.city} · {formatDateTime(ord.createdAt)}</p>
                      </div>
                      <StatusBadge label={st.label} className={st.className} />
                    </div>
                    <div className="flex items-center justify-between pt-2 border-t border-[#F4F3F0]">
                      <span className="text-xs font-bold text-[#7A233E] tabular-nums">
                        {formatPkr(ord.total, currency)}
                      </span>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openDetail(ord)}
                          className="rounded-lg border border-[#D4CFC7] px-3 py-1.5 text-[11px] font-semibold cursor-pointer"
                        >
                          Manage
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(ord)}
                          className="rounded-lg border border-[#FCA5A5] px-2.5 py-1.5 text-[11px] font-semibold text-[#991B1B] cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            <PaginationBar page={page} limit={limit} total={total} onPageChange={setPage} />
          </>
        )}
      </div>

      {/* Order Detail Modal */}
      {selected && (
        <div className="fixed inset-0 z-[75] bg-[#161214]/55 backdrop-blur-[2px] flex items-center justify-center p-3 sm:p-5">
          <div className="w-full max-w-2xl max-h-[90vh] flex flex-col rounded-2xl bg-white border border-[#D4CFC7] shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b border-[#EAE7E0]">
              <div>
                <h3 className="font-display text-xl font-semibold text-[#161214]">
                  Order #{selected.orderNumber}
                </h3>
                <p className="text-[11px] text-[#6B6366]">{formatDateTime(selected.createdAt)}</p>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="p-1.5 rounded-lg hover:bg-[#F4F3F0] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 overflow-y-auto flex-1 space-y-5 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-[#FAF7F2] rounded-xl p-4 border border-[#EAE7E0]">
                <div className="space-y-1">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-[#6B6366]">Customer</p>
                  <p className="font-semibold text-[#161214] text-sm">{selected.customerName}</p>
                  <p className="text-[#524B4E]">{selected.customerPhone}</p>
                  {selected.customerEmail && <p className="text-[#524B4E]">{selected.customerEmail}</p>}
                </div>
                <div className="space-y-1">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-[#6B6366]">Shipping Address</p>
                  <p className="text-[#161214] leading-relaxed">{selected.shippingAddress}</p>
                  <p className="text-[#524B4E]">{selected.city} {selected.postalCode}</p>
                </div>
              </div>

              <div className="space-y-2.5">
                <p className="font-bold text-[#161214]">Ordered Items</p>
                <div className="divide-y divide-[#EAE7E0] border border-[#EAE7E0] rounded-xl overflow-hidden">
                  {selected.items.map((item, idx) => (
                    <div key={`${item.productId}-${idx}`} className="p-3 flex items-center gap-3 bg-white">
                      <img
                        src={item.image}
                        alt=""
                        className="w-12 h-12 rounded-lg object-cover border border-[#EAE7E0] shrink-0"
                      />
                      <div className="flex-1 min-w-0">
                        <p className="font-semibold text-[#161214] truncate">{item.productName.en}</p>
                        <div className="flex items-center gap-1.5 text-[11px] text-[#6B6366]">
                          {item.shadeHex && (
                            <span
                              className="w-2.5 h-2.5 rounded-full border border-[#161214]/20 inline-block"
                              style={{ backgroundColor: item.shadeHex }}
                            />
                          )}
                          <span>{item.shadeName.en}</span>
                          <span>· Qty {item.quantity}</span>
                        </div>
                      </div>
                      <p className="font-semibold text-[#161214] tabular-nums whitespace-nowrap">
                        {formatPkr(item.unitPrice * item.quantity, currency)}
                      </p>
                    </div>
                  ))}
                </div>
                <div className="space-y-1 pt-2 px-1 text-[#524B4E]">
                  <div className="flex justify-between">
                    <span>Subtotal</span>
                    <span className="tabular-nums">{formatPkr(selected.subtotal, currency)}</span>
                  </div>
                  {selected.discount > 0 && (
                    <div className="flex justify-between text-[#166534]">
                      <span>Coupon {selected.couponCode ? `(${selected.couponCode})` : ''}</span>
                      <span className="tabular-nums">-{formatPkr(selected.discount, currency)}</span>
                    </div>
                  )}
                  {selected.loyaltyDiscount > 0 && (
                    <div className="flex justify-between text-[#166534]">
                      <span>Loyalty Credit</span>
                      <span className="tabular-nums">-{formatPkr(selected.loyaltyDiscount, currency)}</span>
                    </div>
                  )}
                  <div className="flex justify-between">
                    <span>Shipping</span>
                    <span className="tabular-nums">
                      {selected.shipping === 0 ? 'Free' : formatPkr(selected.shipping, currency)}
                    </span>
                  </div>
                  <div className="flex justify-between text-sm font-bold text-[#161214] pt-2 border-t border-[#EAE7E0]">
                    <span>Total</span>
                    <span className="tabular-nums">{formatPkr(selected.total, currency)}</span>
                  </div>
                </div>
              </div>

              <form onSubmit={handleSaveOrder} className="space-y-3 border-t border-[#EAE7E0] pt-4">
                <p className="font-bold text-[#161214]">Update Order &amp; Payment Status</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="text-[11px] font-semibold text-[#524B4E] block">Order Status</label>
                    <select
                      value={editStatus}
                      onChange={(e) => setEditStatus(e.target.value as ManagedOrderStatus)}
                      className="w-full rounded-xl border border-[#C7C0B6] bg-[#FAF7F2] px-3 py-2 text-xs font-semibold"
                    >
                      {STATUS_OPTIONS.map((s) => (
                        <option key={s} value={s}>
                          {ORDER_STATUS_META[s].label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-1">
                    <label className="text-[11px] font-semibold text-[#524B4E] block">Payment Status</label>
                    <select
                      value={editPayment}
                      onChange={(e) => setEditPayment(e.target.value as ManagedPaymentStatus)}
                      className="w-full rounded-xl border border-[#C7C0B6] bg-[#FAF7F2] px-3 py-2 text-xs font-semibold"
                    >
                      {PAYMENT_OPTIONS.map((p) => (
                        <option key={p} value={p}>
                          {PAYMENT_STATUS_META[p].label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] font-semibold text-[#524B4E] block">Internal / Delivery Notes</label>
                  <textarea
                    rows={2}
                    value={editNotes}
                    onChange={(e) => setEditNotes(e.target.value)}
                    placeholder="Courier tracking ID, verification note, etc."
                    className="w-full rounded-xl border border-[#C7C0B6] bg-[#FAF7F2] px-3 py-2 text-xs"
                  />
                </div>
                <div className="flex items-center justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setSelected(null)}
                    className="rounded-xl border border-[#D4CFC7] px-4 py-2 text-xs font-semibold cursor-pointer"
                  >
                    Close
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="rounded-full bg-[#161214] text-white px-5 py-2 text-xs font-semibold hover:bg-[#7A233E] flex items-center gap-1.5 cursor-pointer"
                  >
                    {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                    Save Status
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete order?"
        description={`Order #${deleteTarget?.orderNumber || ''} will be permanently removed from order history.`}
        busy={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
};
