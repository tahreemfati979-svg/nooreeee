import React, { useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ImagePlus,
  Loader2,
  Trash2,
  X,
} from 'lucide-react';
import type { ManagedOrderStatus, ManagedPaymentStatus, UploadedMediaItem } from '../../types';
import { adminFetch, uploadAdminImage } from '../../utils/adminApi';

export function formatPkr(amount: number, currency = 'PKR'): string {
  const safe = Number.isFinite(amount) ? Math.round(amount) : 0;
  return `${currency} ${safe.toLocaleString('en-US')}`;
}

export function formatDateTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export const ORDER_STATUS_META: Record<
  ManagedOrderStatus,
  { label: string; className: string }
> = {
  pending: {
    label: 'Pending',
    className: 'bg-[#FEF3C7] text-[#92400E] border-[#F59E0B]/30',
  },
  awaiting_verification: {
    label: 'Awaiting Verification',
    className: 'bg-[#F6ECF0] text-[#7A233E] border-[#7A233E]/25',
  },
  confirmed: {
    label: 'Confirmed',
    className: 'bg-[#E0F2FE] text-[#075985] border-[#0284C7]/25',
  },
  processing: {
    label: 'Processing',
    className: 'bg-[#EDE9FE] text-[#5B21B6] border-[#7C3AED]/25',
  },
  shipped: {
    label: 'Shipped',
    className: 'bg-[#DCFCE7] text-[#166534] border-[#16A34A]/25',
  },
  delivered: {
    label: 'Delivered',
    className: 'bg-[#166534]/12 text-[#14532D] border-[#15803D]/35',
  },
  cancelled: {
    label: 'Cancelled',
    className: 'bg-[#FEE2E2] text-[#991B1B] border-[#DC2626]/25',
  },
};

export const PAYMENT_STATUS_META: Record<
  ManagedPaymentStatus,
  { label: string; className: string }
> = {
  pending: {
    label: 'Unpaid',
    className: 'bg-[#F4F3F0] text-[#524B4E] border-[#D4CFC7]',
  },
  paid: {
    label: 'Paid',
    className: 'bg-[#DCFCE7] text-[#166534] border-[#16A34A]/25',
  },
  refunded: {
    label: 'Refunded',
    className: 'bg-[#FEE2E2] text-[#991B1B] border-[#DC2626]/25',
  },
};

export const StatusBadge: React.FC<{
  label: string;
  className: string;
}> = ({ label, className }) => (
  <span
    className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-semibold whitespace-nowrap ${className}`}
  >
    {label}
  </span>
);

export const AdminToast: React.FC<{
  toast: { type: 'success' | 'error'; message: string } | null;
  onDismiss: () => void;
}> = ({ toast, onDismiss }) => {
  if (!toast) return null;
  const isErr = toast.type === 'error';
  return (
    <div
      role="status"
      aria-live="polite"
      className={`fixed bottom-5 right-5 z-[90] flex items-center gap-2.5 rounded-2xl border px-4 py-3 text-xs font-semibold shadow-xl max-w-sm ${
        isErr
          ? 'bg-[#991B1B] text-white border-[#FCA5A5]/40'
          : 'bg-[#161214] text-[#FAF7F2] border-[#E8C57B]/45'
      }`}
    >
      {isErr ? (
        <AlertTriangle className="w-4 h-4 shrink-0 text-[#FCA5A5]" />
      ) : (
        <CheckCircle2 className="w-4 h-4 shrink-0 text-[#E8C57B]" />
      )}
      <span className="leading-snug">{toast.message}</span>
      <button
        type="button"
        onClick={onDismiss}
        aria-label="Dismiss notification"
        className="ms-1 p-0.5 opacity-80 hover:opacity-100 cursor-pointer"
      >
        <X className="w-3.5 h-3.5" />
      </button>
    </div>
  );
};

export const ConfirmDialog: React.FC<{
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  busy?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}> = ({ open, title, description, confirmLabel = 'Delete', busy, onConfirm, onCancel }) => {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[80] bg-[#161214]/55 backdrop-blur-[2px] flex items-center justify-center p-4">
      <div
        role="dialog"
        aria-modal="true"
        className="w-full max-w-md rounded-2xl bg-white border border-[#D4CFC7] p-6 space-y-4 shadow-2xl"
      >
        <div className="flex items-start gap-3">
          <div className="w-9 h-9 rounded-xl bg-[#FEE2E2] text-[#991B1B] flex items-center justify-center shrink-0">
            <AlertTriangle className="w-4.5 h-4.5" />
          </div>
          <div className="space-y-1">
            <h3 className="font-display text-lg font-semibold text-[#161214]">{title}</h3>
            <p className="text-xs sm:text-sm text-[#524B4E] leading-relaxed">{description}</p>
          </div>
        </div>
        <div className="flex items-center justify-end gap-2.5 pt-2">
          <button
            type="button"
            disabled={busy}
            onClick={onCancel}
            className="rounded-xl border border-[#D4CFC7] bg-white px-4 py-2 text-xs font-semibold text-[#161214] hover:bg-[#F4F3F0] transition-colors cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={onConfirm}
            className="rounded-xl bg-[#991B1B] px-4 py-2 text-xs font-semibold text-white hover:bg-[#7F1D1D] disabled:opacity-60 transition-colors flex items-center gap-1.5 cursor-pointer"
          >
            {busy && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
            <span>{confirmLabel}</span>
          </button>
        </div>
      </div>
    </div>
  );
};

export const PaginationBar: React.FC<{
  page: number;
  limit: number;
  total: number;
  onPageChange: (nextPage: number) => void;
}> = ({ page, limit, total, onPageChange }) => {
  const totalPages = Math.max(1, Math.ceil(total / limit));
  if (total <= limit && page === 1) return null;
  const start = total === 0 ? 0 : (page - 1) * limit + 1;
  const end = Math.min(total, page * limit);
  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-4 border-t border-[#EAE7E0] text-xs text-[#524B4E]">
      <span className="tabular-nums">
        Showing <strong className="text-[#161214]">{start}–{end}</strong> of{' '}
        <strong className="text-[#161214]">{total}</strong>
      </span>
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
          className="inline-flex items-center gap-1 rounded-lg border border-[#D4CFC7] bg-white px-3 py-1.5 font-semibold text-[#161214] disabled:opacity-40 hover:bg-[#F4F3F0] cursor-pointer"
        >
          <ChevronLeft className="w-3.5 h-3.5" />
          Prev
        </button>
        <span className="px-2.5 font-semibold text-[#161214] tabular-nums">
          {page} / {totalPages}
        </span>
        <button
          type="button"
          disabled={page >= totalPages}
          onClick={() => onPageChange(page + 1)}
          className="inline-flex items-center gap-1 rounded-lg border border-[#D4CFC7] bg-white px-3 py-1.5 font-semibold text-[#161214] disabled:opacity-40 hover:bg-[#F4F3F0] cursor-pointer"
        >
          Next
          <ChevronRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
};

export const EmptyState: React.FC<{
  title: string;
  description: string;
  action?: React.ReactNode;
}> = ({ title, description, action }) => (
  <div className="rounded-2xl border border-dashed border-[#D4CFC7] bg-[#FAF7F2] px-6 py-12 text-center space-y-2.5">
    <p className="font-display text-lg font-medium text-[#161214]">{title}</p>
    <p className="text-xs sm:text-sm text-[#524B4E] max-w-md mx-auto">{description}</p>
    {action && <div className="pt-2">{action}</div>}
  </div>
);

export const AdminImageField: React.FC<{
  label: string;
  value: string;
  onChange: (url: string) => void;
  onNotify: (type: 'success' | 'error', msg: string) => void;
}> = ({ label, value, onChange, onNotify }) => {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [uploading, setUploading] = useState(false);
  const [libraryOpen, setLibraryOpen] = useState(false);
  const [media, setMedia] = useState<UploadedMediaItem[]>([]);
  const [loadingLibrary, setLoadingLibrary] = useState(false);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploading(true);
    try {
      const res = await uploadAdminImage(file);
      onChange(res.media.url);
      onNotify('success', 'Image uploaded and ready.');
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Upload failed.');
    } finally {
      setUploading(false);
    }
  };

  const openLibrary = async () => {
    setLibraryOpen(true);
    setLoadingLibrary(true);
    try {
      const res = await adminFetch<{ items: UploadedMediaItem[] }>('/media');
      setMedia(res.items || []);
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Unable to load media library.');
    } finally {
      setLoadingLibrary(false);
    }
  };

  const handleDeleteMedia = async (id: string) => {
    try {
      await adminFetch(`/media/${encodeURIComponent(id)}`, { method: 'DELETE' });
      setMedia((prev) => prev.filter((m) => m.id !== id));
      onNotify('success', 'Image removed from media library.');
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Could not delete image.');
    }
  };

  return (
    <div className="space-y-1.5">
      <label className="text-xs font-semibold text-[#161214] block">{label}</label>
      <div className="flex items-start gap-2.5">
        <div className="w-14 h-14 rounded-xl border border-[#D4CFC7] bg-[#FAF7F2] overflow-hidden shrink-0 flex items-center justify-center">
          {value ? (
            <img src={value} alt="" className="w-full h-full object-cover" />
          ) : (
            <ImagePlus className="w-5 h-5 text-[#9B9295]" />
          )}
        </div>
        <div className="flex-1 min-w-0 space-y-2">
          <input
            type="text"
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder="/uploads/... or https://..."
            className="w-full rounded-xl border border-[#C7C0B6] bg-[#FAF7F2] px-3 py-2 text-xs text-[#161214] focus:outline-none focus:border-[#7A233E] focus:bg-white"
          />
          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={inputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp,image/gif"
              onChange={handleFileChange}
              className="hidden"
            />
            <button
              type="button"
              disabled={uploading}
              onClick={() => inputRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#D4CFC7] bg-white px-2.5 py-1.5 text-[11px] font-semibold text-[#161214] hover:border-[#7A233E] cursor-pointer"
            >
              {uploading ? <Loader2 className="w-3 h-3 animate-spin" /> : <ImagePlus className="w-3 h-3" />}
              <span>{uploading ? 'Uploading…' : 'Upload Image'}</span>
            </button>
            <button
              type="button"
              onClick={openLibrary}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#D4CFC7] bg-white px-2.5 py-1.5 text-[11px] font-semibold text-[#524B4E] hover:text-[#161214] cursor-pointer"
            >
              Media Library
            </button>
            {value && (
              <button
                type="button"
                onClick={() => onChange('')}
                className="text-[11px] font-semibold text-[#991B1B] hover:underline cursor-pointer"
              >
                Clear
              </button>
            )}
          </div>
        </div>
      </div>

      {libraryOpen && (
        <div className="fixed inset-0 z-[85] bg-[#161214]/55 backdrop-blur-[2px] flex items-center justify-center p-4">
          <div className="w-full max-w-2xl max-h-[82vh] flex flex-col rounded-2xl bg-white border border-[#D4CFC7] shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b border-[#EAE7E0]">
              <h4 className="font-display text-lg font-semibold text-[#161214]">Uploaded Media Library</h4>
              <button
                type="button"
                onClick={() => setLibraryOpen(false)}
                className="p-1.5 rounded-lg hover:bg-[#F4F3F0] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 overflow-y-auto flex-1">
              {loadingLibrary ? (
                <div className="py-10 flex items-center justify-center gap-2 text-xs text-[#524B4E]">
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Loading uploads…
                </div>
              ) : media.length === 0 ? (
                <p className="py-10 text-center text-xs text-[#524B4E]">
                  No uploaded images yet. Use Upload Image to add product or banner photos.
                </p>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {media.map((m) => (
                    <div
                      key={m.id}
                      className="group relative rounded-xl border border-[#D4CFC7] overflow-hidden bg-[#FAF7F2]"
                    >
                      <button
                        type="button"
                        onClick={() => {
                          onChange(m.url);
                          setLibraryOpen(false);
                        }}
                        className="w-full aspect-square block cursor-pointer"
                      >
                        <img src={m.url} alt={m.filename} className="w-full h-full object-cover" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteMedia(m.id)}
                        title="Delete file"
                        className="absolute top-1.5 right-1.5 p-1.5 rounded-lg bg-[#161214]/75 text-white hover:bg-[#991B1B] opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
