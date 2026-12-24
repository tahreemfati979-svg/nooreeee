import React, { useCallback, useEffect, useState } from 'react';
import { Edit2, Eye, Loader2, Plus, Search, Trash2, X } from 'lucide-react';
import type { CustomerRecord, ManagedOrderRecord } from '../../types';
import { adminFetch } from '../../utils/adminApi';
import {
  ConfirmDialog,
  EmptyState,
  ORDER_STATUS_META,
  PaginationBar,
  StatusBadge,
  formatDateTime,
  formatPkr,
} from './AdminShared';

interface CustomersPanelProps {
  currency: string;
  onNotify: (type: 'success' | 'error', msg: string) => void;
  onDataChange: () => void;
}

interface CustomerFormState {
  id?: string;
  fullName: string;
  email: string;
  phone: string;
  city: string;
  address: string;
  notes: string;
}

const emptyCustomer = (): CustomerFormState => ({
  fullName: '',
  email: '',
  phone: '',
  city: '',
  address: '',
  notes: '',
});

export const CustomersPanel: React.FC<CustomersPanelProps> = ({
  currency,
  onNotify,
  onDataChange,
}) => {
  const [items, setItems] = useState<CustomerRecord[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const limit = 10;

  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState<CustomerFormState>(emptyCustomer);
  const [saving, setSaving] = useState(false);

  const [detail, setDetail] = useState<{
    customer: CustomerRecord;
    orders: ManagedOrderRecord[];
  } | null>(null);
  const [loadingDetail, setLoadingDetail] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<CustomerRecord | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadCustomers = useCallback(async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams({
        page: String(page),
        limit: String(limit),
      });
      if (search.trim()) qs.set('search', search.trim());
      const res = await adminFetch<{ items: CustomerRecord[]; total: number }>(
        `/customers?${qs.toString()}`
      );
      setItems(res.items || []);
      setTotal(res.total || 0);
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Unable to load customers.');
    } finally {
      setLoading(false);
    }
  }, [onNotify, page, search]);

  useEffect(() => {
    const t = window.setTimeout(() => {
      void loadCustomers();
    }, 180);
    return () => window.clearTimeout(t);
  }, [loadCustomers]);

  const openProfile = async (id: string) => {
    setLoadingDetail(true);
    setDetail(null);
    try {
      const res = await adminFetch<{ customer: CustomerRecord; orders: ManagedOrderRecord[] }>(
        `/customers/${encodeURIComponent(id)}`
      );
      setDetail(res);
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Unable to load customer profile.');
    } finally {
      setLoadingDetail(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.fullName.trim() || !form.phone.trim()) {
      onNotify('error', 'Name and phone number are required.');
      return;
    }
    setSaving(true);
    try {
      const body = {
        fullName: form.fullName.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        city: form.city.trim(),
        address: form.address.trim(),
        notes: form.notes.trim(),
      };
      if (form.id) {
        await adminFetch(`/customers/${encodeURIComponent(form.id)}`, {
          method: 'PUT',
          body: JSON.stringify(body),
        });
        onNotify('success', `Updated customer "${body.fullName}".`);
      } else {
        await adminFetch('/customers', {
          method: 'POST',
          body: JSON.stringify(body),
        });
        onNotify('success', `Added customer "${body.fullName}".`);
      }
      setFormOpen(false);
      onDataChange();
      void loadCustomers();
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Unable to save customer.');
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await adminFetch(`/customers/${encodeURIComponent(deleteTarget.id)}`, { method: 'DELETE' });
      onNotify('success', `Removed "${deleteTarget.fullName}".`);
      setDeleteTarget(null);
      if (detail?.customer.id === deleteTarget.id) setDetail(null);
      onDataChange();
      void loadCustomers();
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Unable to delete customer.');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl font-semibold text-[#161214]">Customers</h2>
          <p className="text-xs text-[#524B4E] mt-0.5">
            View shopper profiles, contact info, confirmed spend, and complete order history.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setForm(emptyCustomer());
            setFormOpen(true);
          }}
          className="inline-flex items-center justify-center gap-2 rounded-full bg-[#161214] text-[#FAF7F2] px-5 py-2.5 text-xs font-semibold hover:bg-[#7A233E] cursor-pointer shrink-0"
        >
          <Plus className="w-4 h-4" />
          Add Customer
        </button>
      </div>

      <div className="bg-white border border-[#D4CFC7] rounded-2xl p-4">
        <div className="relative">
          <Search className="w-4 h-4 text-[#6B6366] absolute start-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search customers by name, phone, email, or city…"
            className="w-full rounded-xl border border-[#D4CFC7] bg-[#FAF7F2] ps-10 pe-3 py-2 text-xs focus:outline-none focus:border-[#7A233E] focus:bg-white"
          />
        </div>
      </div>

      <div className="bg-white border border-[#D4CFC7] rounded-2xl p-4 sm:p-5">
        {loading ? (
          <div className="py-14 flex items-center justify-center gap-2 text-xs text-[#524B4E]">
            <Loader2 className="w-4 h-4 animate-spin text-[#7A233E]" />
            Loading customers…
          </div>
        ) : items.length === 0 ? (
          <EmptyState
            title="No customer records yet"
            description="Customer profiles are automatically saved when shoppers check out, or you can add records manually."
          />
        ) : (
          <>
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#EAE7E0] text-[11px] font-bold uppercase tracking-wider text-[#6B6366]">
                    <th className="py-2.5 pe-4">Customer</th>
                    <th className="py-2.5 px-3">Phone</th>
                    <th className="py-2.5 px-3">City</th>
                    <th className="py-2.5 px-3">Orders</th>
                    <th className="py-2.5 px-3">Confirmed Spend</th>
                    <th className="py-2.5 ps-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EAE7E0] text-xs">
                  {items.map((c) => (
                    <tr key={c.id} className="hover:bg-[#FAF7F2]/70 transition-colors">
                      <td className="py-3 pe-4">
                        <p className="font-semibold text-[#161214]">{c.fullName}</p>
                        {c.email && <p className="text-[11px] text-[#6B6366]">{c.email}</p>}
                      </td>
                      <td className="py-3 px-3 text-[#524B4E] tabular-nums">{c.phone}</td>
                      <td className="py-3 px-3 text-[#524B4E]">{c.city || '—'}</td>
                      <td className="py-3 px-3 tabular-nums font-semibold text-[#161214]">{c.ordersCount}</td>
                      <td className="py-3 px-3 tabular-nums font-semibold text-[#7A233E]">
                        {formatPkr(c.totalSpent, currency)}
                      </td>
                      <td className="py-3 ps-3 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => openProfile(c.id)}
                            title="View order history"
                            className="p-2 rounded-lg text-[#524B4E] hover:bg-[#F4F3F0] hover:text-[#161214] cursor-pointer"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setForm({
                                id: c.id,
                                fullName: c.fullName,
                                email: c.email,
                                phone: c.phone,
                                city: c.city,
                                address: c.address,
                                notes: c.notes,
                              });
                              setFormOpen(true);
                            }}
                            title="Edit customer"
                            className="p-2 rounded-lg text-[#524B4E] hover:bg-[#F4F3F0] hover:text-[#7A233E] cursor-pointer"
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(c)}
                            title="Delete customer"
                            className="p-2 rounded-lg text-[#524B4E] hover:bg-[#FEE2E2] hover:text-[#991B1B] cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="md:hidden space-y-3">
              {items.map((c) => (
                <div key={c.id} className="rounded-xl border border-[#EAE7E0] p-3.5 space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-semibold text-sm text-[#161214]">{c.fullName}</p>
                      <p className="text-[11px] text-[#6B6366]">{c.phone} · {c.city || 'No city'}</p>
                    </div>
                    <span className="text-xs font-bold text-[#7A233E] tabular-nums">
                      {formatPkr(c.totalSpent, currency)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between pt-2 border-t border-[#F4F3F0]">
                    <span className="text-[11px] text-[#524B4E]">{c.ordersCount} order(s)</span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => openProfile(c.id)}
                        className="rounded-lg border border-[#D4CFC7] px-3 py-1 text-[11px] font-semibold cursor-pointer"
                      >
                        History
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setForm({
                            id: c.id,
                            fullName: c.fullName,
                            email: c.email,
                            phone: c.phone,
                            city: c.city,
                            address: c.address,
                            notes: c.notes,
                          });
                          setFormOpen(true);
                        }}
                        className="rounded-lg border border-[#D4CFC7] px-3 py-1 text-[11px] font-semibold cursor-pointer"
                      >
                        Edit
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

      {/* Add/Edit Customer Modal */}
      {formOpen && (
        <div className="fixed inset-0 z-[75] bg-[#161214]/55 backdrop-blur-[2px] flex items-center justify-center p-4">
          <form
            onSubmit={handleSave}
            className="w-full max-w-lg rounded-2xl bg-white border border-[#D4CFC7] shadow-2xl overflow-hidden"
          >
            <div className="flex items-center justify-between px-5 py-4 border-b border-[#EAE7E0]">
              <h3 className="font-display text-xl font-semibold text-[#161214]">
                {form.id ? 'Edit Customer' : 'Add Customer'}
              </h3>
              <button type="button" onClick={() => setFormOpen(false)} className="p-1.5 rounded-lg hover:bg-[#F4F3F0] cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-3.5 text-xs">
              <div className="space-y-1">
                <label className="font-semibold text-[#161214] block">Full Name *</label>
                <input required value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} className="w-full rounded-xl border border-[#C7C0B6] bg-[#FAF7F2] px-3 py-2" />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="font-semibold text-[#161214] block">Phone *</label>
                  <input required value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="w-full rounded-xl border border-[#C7C0B6] bg-[#FAF7F2] px-3 py-2" />
                </div>
                <div className="space-y-1">
                  <label className="font-semibold text-[#161214] block">Email</label>
                  <input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="w-full rounded-xl border border-[#C7C0B6] bg-[#FAF7F2] px-3 py-2" />
                </div>
              </div>
              <div className="space-y-1">
                <label className="font-semibold text-[#161214] block">City</label>
                <input value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} className="w-full rounded-xl border border-[#C7C0B6] bg-[#FAF7F2] px-3 py-2" />
              </div>
              <div className="space-y-1">
                <label className="font-semibold text-[#161214] block">Address</label>
                <input value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} className="w-full rounded-xl border border-[#C7C0B6] bg-[#FAF7F2] px-3 py-2" />
              </div>
              <div className="space-y-1">
                <label className="font-semibold text-[#161214] block">Notes</label>
                <textarea rows={2} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} className="w-full rounded-xl border border-[#C7C0B6] bg-[#FAF7F2] px-3 py-2" />
              </div>
            </div>
            <div className="px-5 py-4 border-t border-[#EAE7E0] bg-[#FAF7F2] flex justify-end gap-2">
              <button type="button" onClick={() => setFormOpen(false)} className="rounded-xl border border-[#D4CFC7] bg-white px-4 py-2 text-xs font-semibold cursor-pointer">
                Cancel
              </button>
              <button type="submit" disabled={saving} className="rounded-full bg-[#161214] text-white px-5 py-2 text-xs font-semibold hover:bg-[#7A233E] flex items-center gap-1.5 cursor-pointer">
                {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                Save Customer
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Customer Detail + Order History Modal */}
      {(loadingDetail || detail) && (
        <div className="fixed inset-0 z-[75] bg-[#161214]/55 backdrop-blur-[2px] flex items-center justify-center p-4">
          <div className="w-full max-w-xl max-h-[85vh] flex flex-col rounded-2xl bg-white border border-[#D4CFC7] shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b border-[#EAE7E0]">
              <h3 className="font-display text-xl font-semibold text-[#161214]">
                {detail ? detail.customer.fullName : 'Loading profile…'}
              </h3>
              <button type="button" onClick={() => setDetail(null)} className="p-1.5 rounded-lg hover:bg-[#F4F3F0] cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 overflow-y-auto flex-1 space-y-4 text-xs">
              {loadingDetail || !detail ? (
                <div className="py-10 flex items-center justify-center gap-2 text-[#524B4E]">
                  <Loader2 className="w-4 h-4 animate-spin text-[#7A233E]" />
                  Fetching order history…
                </div>
              ) : (
                <>
                  <div className="rounded-xl bg-[#FAF7F2] border border-[#EAE7E0] p-4 grid grid-cols-2 gap-3">
                    <div>
                      <p className="text-[10px] font-bold uppercase text-[#6B6366]">Contact</p>
                      <p className="font-semibold text-[#161214]">{detail.customer.phone}</p>
                      <p className="text-[#524B4E]">{detail.customer.email || '—'}</p>
                    </div>
                    <div>
                      <p className="text-[10px] font-bold uppercase text-[#6B6366]">Summary</p>
                      <p className="font-semibold text-[#161214]">{detail.customer.ordersCount} order(s)</p>
                      <p className="font-bold text-[#7A233E] tabular-nums">{formatPkr(detail.customer.totalSpent, currency)}</p>
                    </div>
                    <div className="col-span-2">
                      <p className="text-[10px] font-bold uppercase text-[#6B6366]">Address</p>
                      <p className="text-[#161214]">{detail.customer.address || '—'} {detail.customer.city}</p>
                    </div>
                  </div>
                  <div className="space-y-2">
                    <p className="font-bold text-[#161214]">Order History</p>
                    {detail.orders.length === 0 ? (
                      <p className="text-[#6B6366] italic">No orders linked to this customer yet.</p>
                    ) : (
                      <div className="space-y-2">
                        {detail.orders.map((ord) => {
                          const st = ORDER_STATUS_META[ord.status];
                          return (
                            <div key={ord.id} className="rounded-xl border border-[#EAE7E0] p-3 flex items-center justify-between gap-3">
                              <div>
                                <p className="font-mono font-semibold text-[#161214]">#{ord.orderNumber}</p>
                                <p className="text-[11px] text-[#6B6366]">{formatDateTime(ord.createdAt)}</p>
                              </div>
                              <div className="text-right space-y-1">
                                <p className="font-bold text-[#161214] tabular-nums">{formatPkr(ord.total, currency)}</p>
                                <StatusBadge label={st.label} className={st.className} />
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete customer?"
        description={`"${deleteTarget?.fullName || ''}" will be removed from customer profiles. Past orders are retained cleanly.`}
        busy={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
};
