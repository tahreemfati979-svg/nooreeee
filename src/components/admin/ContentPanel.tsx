import React, { useEffect, useState } from 'react';
import { Loader2, Plus, Save, Trash2 } from 'lucide-react';
import type { SiteContentConfig } from '../../types';
import { adminFetch } from '../../utils/adminApi';
import { AdminImageField } from './AdminShared';

type ContentTab =
  | 'announcement'
  | 'hero'
  | 'promoBanners'
  | 'featuredCollections'
  | 'offers'
  | 'contactInfo';

interface ContentPanelProps {
  siteContent: SiteContentConfig;
  onUpdated: (next: SiteContentConfig) => void;
  onNotify: (type: 'success' | 'error', msg: string) => void;
  onCatalogChange: () => void;
}

export const ContentPanel: React.FC<ContentPanelProps> = ({
  siteContent,
  onUpdated,
  onNotify,
  onCatalogChange,
}) => {
  const [tab, setTab] = useState<ContentTab>('announcement');
  const [draft, setDraft] = useState<SiteContentConfig>(siteContent);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setDraft(siteContent);
  }, [siteContent]);

  const saveSection = async (section: ContentTab) => {
    setSaving(true);
    try {
      const res = await adminFetch<{ siteContent: SiteContentConfig }>(
        `/content/${section}`,
        {
          method: 'PUT',
          body: JSON.stringify(draft[section]),
        }
      );
      onUpdated(res.siteContent);
      onCatalogChange();
      onNotify('success', 'Website content saved and synced live.');
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Unable to save content.');
    } finally {
      setSaving(false);
    }
  };

  const tabs: Array<{ id: ContentTab; label: string }> = [
    { id: 'announcement', label: 'Announcement Bar' },
    { id: 'hero', label: 'Hero Banner' },
    { id: 'promoBanners', label: 'Promo Banners' },
    { id: 'featuredCollections', label: 'Collections' },
    { id: 'offers', label: 'Offers & Coupons' },
    { id: 'contactInfo', label: 'Contact Info' },
  ];

  return (
    <div className="space-y-5">
      <div>
        <h2 className="font-display text-2xl font-semibold text-[#161214]">Website Content</h2>
        <p className="text-xs text-[#524B4E] mt-0.5">
          Edit announcements, banners, featured collections, active coupon codes, and concierge contact details.
        </p>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`rounded-xl border px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer ${
              tab === t.id
                ? 'bg-[#161214] text-[#FAF7F2] border-[#161214]'
                : 'bg-white text-[#524B4E] border-[#D4CFC7] hover:border-[#7A233E]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="bg-white border border-[#D4CFC7] rounded-2xl p-5 sm:p-6 space-y-5 text-xs">
        {tab === 'announcement' && (
          <div className="space-y-4">
            <label className="inline-flex items-center gap-2 font-semibold text-[#161214] cursor-pointer">
              <input
                type="checkbox"
                checked={draft.announcement.enabled}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    announcement: { ...draft.announcement, enabled: e.target.checked },
                  })
                }
                className="accent-[#7A233E]"
              />
              Show announcement bar across storefront pages
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="font-semibold text-[#161214] block">Message (EN)</label>
                <input
                  value={draft.announcement.text.en}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      announcement: {
                        ...draft.announcement,
                        text: { ...draft.announcement.text, en: e.target.value },
                      },
                    })
                  }
                  className="w-full rounded-xl border border-[#C7C0B6] bg-[#FAF7F2] px-3 py-2"
                />
              </div>
              <div className="space-y-1">
                <label className="font-semibold text-[#161214] block">Message (UR)</label>
                <input
                  dir="rtl"
                  value={draft.announcement.text.ur}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      announcement: {
                        ...draft.announcement,
                        text: { ...draft.announcement.text, ur: e.target.value },
                      },
                    })
                  }
                  className="w-full rounded-xl border border-[#C7C0B6] bg-[#FAF7F2] px-3 py-2"
                />
              </div>
            </div>
            <div className="space-y-1 max-w-sm">
              <label className="font-semibold text-[#161214] block">Link Path</label>
              <input
                value={draft.announcement.link}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    announcement: { ...draft.announcement, link: e.target.value },
                  })
                }
                className="w-full rounded-xl border border-[#C7C0B6] bg-[#FAF7F2] px-3 py-2"
              />
            </div>
          </div>
        )}

        {tab === 'hero' && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="font-semibold text-[#161214] block">Kicker (EN)</label>
                <input
                  value={draft.hero.kicker.en}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      hero: { ...draft.hero, kicker: { ...draft.hero.kicker, en: e.target.value } },
                    })
                  }
                  className="w-full rounded-xl border border-[#C7C0B6] bg-[#FAF7F2] px-3 py-2"
                />
              </div>
              <div className="space-y-1">
                <label className="font-semibold text-[#161214] block">CTA Label (EN)</label>
                <input
                  value={draft.hero.ctaLabel.en}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      hero: { ...draft.hero, ctaLabel: { ...draft.hero.ctaLabel, en: e.target.value } },
                    })
                  }
                  className="w-full rounded-xl border border-[#C7C0B6] bg-[#FAF7F2] px-3 py-2"
                />
              </div>
            </div>
            <div className="space-y-1">
              <label className="font-semibold text-[#161214] block">Headline (EN)</label>
              <input
                value={draft.hero.title.en}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    hero: { ...draft.hero, title: { ...draft.hero.title, en: e.target.value } },
                  })
                }
                className="w-full rounded-xl border border-[#C7C0B6] bg-[#FAF7F2] px-3 py-2"
              />
            </div>
            <div className="space-y-1">
              <label className="font-semibold text-[#161214] block">Subtitle (EN)</label>
              <textarea
                rows={2}
                value={draft.hero.subtitle.en}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    hero: { ...draft.hero, subtitle: { ...draft.hero.subtitle, en: e.target.value } },
                  })
                }
                className="w-full rounded-xl border border-[#C7C0B6] bg-[#FAF7F2] px-3 py-2"
              />
            </div>
            <div className="space-y-1 max-w-sm">
              <label className="font-semibold text-[#161214] block">CTA Link</label>
              <input
                value={draft.hero.ctaLink}
                onChange={(e) => setDraft({ ...draft, hero: { ...draft.hero, ctaLink: e.target.value } })}
                className="w-full rounded-xl border border-[#C7C0B6] bg-[#FAF7F2] px-3 py-2"
              />
            </div>
            <AdminImageField
              label="Hero Banner Image"
              value={draft.hero.image}
              onChange={(url) => setDraft({ ...draft, hero: { ...draft.hero, image: url } })}
              onNotify={onNotify}
            />
          </div>
        )}

        {tab === 'promoBanners' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <p className="font-bold text-[#161214]">Promotional Banners</p>
              <button
                type="button"
                onClick={() =>
                  setDraft({
                    ...draft,
                    promoBanners: [
                      ...draft.promoBanners,
                      {
                        id: `promo-${Date.now().toString(36)}`,
                        kicker: { en: 'Seasonal Edit', ur: 'سیزنل کلیکشن' },
                        title: { en: 'New Radiance Campaign', ur: 'نئی کلیکشن' },
                        subtitle: { en: '', ur: '' },
                        ctaLabel: { en: 'Shop Now', ur: 'ابھی خریدیں' },
                        ctaLink: '/shop',
                        image: '',
                        isActive: true,
                      },
                    ],
                  })
                }
                className="inline-flex items-center gap-1 rounded-lg border border-[#7A233E]/30 bg-[#F6ECF0] px-3 py-1.5 font-semibold text-[#7A233E] cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> Add Banner
              </button>
            </div>
            {draft.promoBanners.map((b, idx) => (
              <div key={b.id} className="rounded-xl border border-[#EAE7E0] bg-[#FAF7F2] p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <label className="inline-flex items-center gap-2 font-semibold text-[#161214] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={b.isActive}
                      onChange={(e) => {
                        const next = [...draft.promoBanners];
                        next[idx] = { ...b, isActive: e.target.checked };
                        setDraft({ ...draft, promoBanners: next });
                      }}
                      className="accent-[#7A233E]"
                    />
                    Active
                  </label>
                  <button
                    type="button"
                    onClick={() =>
                      setDraft({
                        ...draft,
                        promoBanners: draft.promoBanners.filter((_, i) => i !== idx),
                      })
                    }
                    className="p-1.5 rounded-lg text-[#991B1B] hover:bg-[#FEE2E2] cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    placeholder="Title (EN)"
                    value={b.title.en}
                    onChange={(e) => {
                      const next = [...draft.promoBanners];
                      next[idx] = { ...b, title: { ...b.title, en: e.target.value } };
                      setDraft({ ...draft, promoBanners: next });
                    }}
                    className="rounded-xl border border-[#C7C0B6] bg-white px-3 py-2"
                  />
                  <input
                    placeholder="CTA Link (/shop)"
                    value={b.ctaLink}
                    onChange={(e) => {
                      const next = [...draft.promoBanners];
                      next[idx] = { ...b, ctaLink: e.target.value };
                      setDraft({ ...draft, promoBanners: next });
                    }}
                    className="rounded-xl border border-[#C7C0B6] bg-white px-3 py-2"
                  />
                </div>
                <AdminImageField
                  label="Banner Image"
                  value={b.image}
                  onChange={(url) => {
                    const next = [...draft.promoBanners];
                    next[idx] = { ...b, image: url };
                    setDraft({ ...draft, promoBanners: next });
                  }}
                  onNotify={onNotify}
                />
              </div>
            ))}
          </div>
        )}

        {tab === 'featuredCollections' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <p className="font-bold text-[#161214]">Featured Collections</p>
              <button
                type="button"
                onClick={() =>
                  setDraft({
                    ...draft,
                    featuredCollections: [
                      ...draft.featuredCollections,
                      {
                        id: `col-${Date.now().toString(36)}`,
                        title: { en: 'New Collection', ur: 'نئی کلیکشن' },
                        subtitle: { en: '', ur: '' },
                        image: '',
                        ctaLink: '/shop',
                        isActive: true,
                      },
                    ],
                  })
                }
                className="inline-flex items-center gap-1 rounded-lg border border-[#7A233E]/30 bg-[#F6ECF0] px-3 py-1.5 font-semibold text-[#7A233E] cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> Add Collection
              </button>
            </div>
            {draft.featuredCollections.map((c, idx) => (
              <div key={c.id} className="rounded-xl border border-[#EAE7E0] bg-[#FAF7F2] p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <label className="inline-flex items-center gap-2 font-semibold text-[#161214] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={c.isActive}
                      onChange={(e) => {
                        const next = [...draft.featuredCollections];
                        next[idx] = { ...c, isActive: e.target.checked };
                        setDraft({ ...draft, featuredCollections: next });
                      }}
                      className="accent-[#7A233E]"
                    />
                    Active
                  </label>
                  <button
                    type="button"
                    onClick={() =>
                      setDraft({
                        ...draft,
                        featuredCollections: draft.featuredCollections.filter((_, i) => i !== idx),
                      })
                    }
                    className="p-1.5 rounded-lg text-[#991B1B] hover:bg-[#FEE2E2] cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    placeholder="Collection Title (EN)"
                    value={c.title.en}
                    onChange={(e) => {
                      const next = [...draft.featuredCollections];
                      next[idx] = { ...c, title: { ...c.title, en: e.target.value } };
                      setDraft({ ...draft, featuredCollections: next });
                    }}
                    className="rounded-xl border border-[#C7C0B6] bg-white px-3 py-2"
                  />
                  <input
                    placeholder="Link (/shop?category=...)"
                    value={c.ctaLink}
                    onChange={(e) => {
                      const next = [...draft.featuredCollections];
                      next[idx] = { ...c, ctaLink: e.target.value };
                      setDraft({ ...draft, featuredCollections: next });
                    }}
                    className="rounded-xl border border-[#C7C0B6] bg-white px-3 py-2"
                  />
                </div>
                <AdminImageField
                  label="Collection Cover Image"
                  value={c.image}
                  onChange={(url) => {
                    const next = [...draft.featuredCollections];
                    next[idx] = { ...c, image: url };
                    setDraft({ ...draft, featuredCollections: next });
                  }}
                  onNotify={onNotify}
                />
              </div>
            ))}
          </div>
        )}

        {tab === 'offers' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="font-bold text-[#161214]">Promotional Offers &amp; Coupons</p>
                <p className="text-[11px] text-[#6B6366]">
                  Active codes apply immediately in the customer Cart Drawer and Checkout page.
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  setDraft({
                    ...draft,
                    offers: [
                      ...draft.offers,
                      {
                        id: `offer-${Date.now().toString(36)}`,
                        code: 'SAVE10',
                        discountPercent: 10,
                        label: { en: '10% Off Offer', ur: '۱۰٪ رعایت' },
                        description: { en: '', ur: '' },
                        isActive: true,
                      },
                    ],
                  })
                }
                className="inline-flex items-center gap-1 rounded-lg border border-[#7A233E]/30 bg-[#F6ECF0] px-3 py-1.5 font-semibold text-[#7A233E] cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> Add Coupon
              </button>
            </div>
            {draft.offers.map((offer, idx) => (
              <div key={offer.id} className="rounded-xl border border-[#EAE7E0] bg-[#FAF7F2] p-4 space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center">
                  <div className="sm:col-span-3 space-y-1">
                    <label className="text-[11px] font-semibold text-[#524B4E] block">Code</label>
                    <input
                      value={offer.code}
                      onChange={(e) => {
                        const next = [...draft.offers];
                        next[idx] = { ...offer, code: e.target.value.toUpperCase() };
                        setDraft({ ...draft, offers: next });
                      }}
                      className="w-full rounded-lg border border-[#C7C0B6] bg-white px-2.5 py-1.5 font-mono font-bold uppercase"
                    />
                  </div>
                  <div className="sm:col-span-2 space-y-1">
                    <label className="text-[11px] font-semibold text-[#524B4E] block">Discount %</label>
                    <input
                      type="number"
                      min="1"
                      max="90"
                      value={offer.discountPercent}
                      onChange={(e) => {
                        const next = [...draft.offers];
                        next[idx] = { ...offer, discountPercent: Number(e.target.value) || 0 };
                        setDraft({ ...draft, offers: next });
                      }}
                      className="w-full rounded-lg border border-[#C7C0B6] bg-white px-2.5 py-1.5 tabular-nums"
                    />
                  </div>
                  <div className="sm:col-span-4 space-y-1">
                    <label className="text-[11px] font-semibold text-[#524B4E] block">Label (EN)</label>
                    <input
                      value={offer.label.en}
                      onChange={(e) => {
                        const next = [...draft.offers];
                        next[idx] = { ...offer, label: { ...offer.label, en: e.target.value } };
                        setDraft({ ...draft, offers: next });
                      }}
                      className="w-full rounded-lg border border-[#C7C0B6] bg-white px-2.5 py-1.5"
                    />
                  </div>
                  <div className="sm:col-span-2 pt-4">
                    <label className="inline-flex items-center gap-1.5 font-semibold text-[#161214] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={offer.isActive}
                        onChange={(e) => {
                          const next = [...draft.offers];
                          next[idx] = { ...offer, isActive: e.target.checked };
                          setDraft({ ...draft, offers: next });
                        }}
                        className="accent-[#7A233E]"
                      />
                      Active
                    </label>
                  </div>
                  <div className="sm:col-span-1 pt-4 flex justify-end">
                    <button
                      type="button"
                      onClick={() =>
                        setDraft({ ...draft, offers: draft.offers.filter((_, i) => i !== idx) })
                      }
                      className="p-1.5 rounded-lg text-[#991B1B] hover:bg-[#FEE2E2] cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {tab === 'contactInfo' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="font-semibold text-[#161214] block">Store Name (EN)</label>
              <input
                value={draft.contactInfo.storeName.en}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    contactInfo: {
                      ...draft.contactInfo,
                      storeName: { ...draft.contactInfo.storeName, en: e.target.value },
                    },
                  })
                }
                className="w-full rounded-xl border border-[#C7C0B6] bg-[#FAF7F2] px-3 py-2"
              />
            </div>
            <div className="space-y-1">
              <label className="font-semibold text-[#161214] block">Owner / Concierge Name (EN)</label>
              <input
                value={draft.contactInfo.ownerName.en}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    contactInfo: {
                      ...draft.contactInfo,
                      ownerName: { ...draft.contactInfo.ownerName, en: e.target.value },
                    },
                  })
                }
                className="w-full rounded-xl border border-[#C7C0B6] bg-[#FAF7F2] px-3 py-2"
              />
            </div>
            <div className="space-y-1">
              <label className="font-semibold text-[#161214] block">WhatsApp Digits (no + or spaces)</label>
              <input
                value={draft.contactInfo.whatsappPhone}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    contactInfo: {
                      ...draft.contactInfo,
                      whatsappPhone: e.target.value.replace(/\D/g, ''),
                    },
                  })
                }
                className="w-full rounded-xl border border-[#C7C0B6] bg-[#FAF7F2] px-3 py-2 font-mono"
              />
            </div>
            <div className="space-y-1">
              <label className="font-semibold text-[#161214] block">Display Phone</label>
              <input
                value={draft.contactInfo.displayPhone}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    contactInfo: { ...draft.contactInfo, displayPhone: e.target.value },
                  })
                }
                className="w-full rounded-xl border border-[#C7C0B6] bg-[#FAF7F2] px-3 py-2"
              />
            </div>
            <div className="space-y-1">
              <label className="font-semibold text-[#161214] block">Support Email</label>
              <input
                type="email"
                value={draft.contactInfo.email}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    contactInfo: { ...draft.contactInfo, email: e.target.value },
                  })
                }
                className="w-full rounded-xl border border-[#C7C0B6] bg-[#FAF7F2] px-3 py-2"
              />
            </div>
            <div className="space-y-1">
              <label className="font-semibold text-[#161214] block">Address / Delivery Region (EN)</label>
              <input
                value={draft.contactInfo.address.en}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    contactInfo: {
                      ...draft.contactInfo,
                      address: { ...draft.contactInfo.address, en: e.target.value },
                    },
                  })
                }
                className="w-full rounded-xl border border-[#C7C0B6] bg-[#FAF7F2] px-3 py-2"
              />
            </div>
            <div className="space-y-1 sm:col-span-2">
              <label className="font-semibold text-[#161214] block">Support Hours (EN)</label>
              <input
                value={draft.contactInfo.hours.en}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    contactInfo: {
                      ...draft.contactInfo,
                      hours: { ...draft.contactInfo.hours, en: e.target.value },
                    },
                  })
                }
                className="w-full rounded-xl border border-[#C7C0B6] bg-[#FAF7F2] px-3 py-2"
              />
            </div>
          </div>
        )}

        <div className="flex justify-end pt-4 border-t border-[#EAE7E0]">
          <button
            type="button"
            disabled={saving}
            onClick={() => saveSection(tab)}
            className="inline-flex items-center gap-2 rounded-full bg-[#161214] text-white px-6 py-2.5 text-xs font-semibold hover:bg-[#7A233E] disabled:opacity-60 cursor-pointer"
          >
            {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
            Save {tabs.find((t) => t.id === tab)?.label}
          </button>
        </div>
      </div>
    </div>
  );
};
