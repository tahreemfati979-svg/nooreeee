import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, Instagram, Mail, MessageCircle } from 'lucide-react';
import { useCatalog } from '../context/CatalogContext';
import { useLanguage } from '../context/LanguageContext';
import { useStore } from '../context/StoreContext';
import { WHATSAPP_CONFIG, buildWhatsAppClickToChatUrl } from '../config/whatsapp';

export const Footer: React.FC = () => {
  const { siteContent } = useCatalog();
  const { language, t } = useLanguage();
  const { openLegalDoc, loyalty, claimLoyaltyBonus, showToast } = useStore();
  const [footerEmail, setFooterEmail] = useState('');
  const [footerSubStatus, setFooterSubStatus] = useState<'idle' | 'ok' | 'err'>('idle');
  const contactPhone = siteContent.contactInfo?.whatsappPhone || WHATSAPP_CONFIG.businessPhone;
  const contactDisplayPhone = siteContent.contactInfo?.displayPhone || WHATSAPP_CONFIG.displayPhone;
  const contactEmail = siteContent.contactInfo?.email || 'concierge@noorebeauty.com';

  const handleFooterNewsletter = (e: React.FormEvent) => {
    e.preventDefault();
    const valid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(footerEmail.trim());
    if (!valid) {
      setFooterSubStatus('err');
      return;
    }
    setFooterSubStatus('ok');
    setFooterEmail('');
    if (loyalty.isEnrolled && claimLoyaltyBonus('newsletter')) {
      showToast(`${t.loyalty.kicker} · +75 ${t.loyalty.pointsUnit}`);
    }
  };

  const whatsappGreeting =
    language === 'ur'
      ? 'السلام علیکم! مجھے نورِ بیوٹی کے بارے میں معلومات درکار ہیں۔'
      : "Hi! I'd love assistance with a noore'beauty product or order.";

  return (
    <footer className="bg-[#161214] text-white border-t border-[#D4CFC7]/20">
      <div className="max-w-[1440px] mx-auto px-3 min-[375px]:px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
        <div className="grid grid-cols-1 min-[480px]:grid-cols-2 lg:grid-cols-12 gap-8 sm:gap-10">
          {/* Brand Column + Compact Newsletter */}
          <div className="lg:col-span-4 space-y-5">
            <div className="space-y-2.5">
              <Link to="/" className="font-display text-2xl font-semibold text-white block">
                {t.brandName}
              </Link>
              <p className="text-sm text-[#E5E2DC] leading-relaxed max-w-sm">
                {t.footer.tagline}
              </p>
            </div>

            {/* Footer Compact Newsletter */}
            <form onSubmit={handleFooterNewsletter} className="space-y-2 max-w-xs">
              <label htmlFor="footer-email" className="text-xs font-bold text-[#E8C57B] uppercase tracking-wider block">
                {t.home.newsletterKicker}
              </label>
              <div className="flex gap-2">
                <input
                  id="footer-email"
                  type="email"
                  value={footerEmail}
                  onChange={(e) => {
                    setFooterEmail(e.target.value);
                    if (footerSubStatus !== 'idle') setFooterSubStatus('idle');
                  }}
                  placeholder={t.home.newsletterPlaceholder}
                  className="flex-1 min-w-0 rounded-full border border-white/25 bg-white/10 px-4 py-2 text-xs text-white placeholder:text-white/60 focus:outline-none focus:border-[#E8C57B]"
                />
                <button
                  type="submit"
                  className="rounded-full bg-[#E8C57B] text-[#161214] px-4 py-2 text-xs font-bold hover:bg-[#F5E1B2] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {footerSubStatus === 'ok' ? <Check className="w-4 h-4" /> : t.home.newsletterCta}
                </button>
              </div>
              {footerSubStatus === 'ok' && (
                <p className="text-[11px] text-[#E8C57B]">{t.home.newsletterSuccess}</p>
              )}
              {footerSubStatus === 'err' && (
                <p className="text-[11px] text-[#FCA5A5]">{t.home.newsletterError}</p>
              )}
            </form>

            {/* Social / Contact Quick Icons */}
            <div className="flex items-center gap-3 pt-1">
              <a
                href={buildWhatsAppClickToChatUrl(whatsappGreeting, contactPhone)}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="WhatsApp Concierge"
                className="w-9 h-9 rounded-full border border-white/20 flex items-center justify-center text-[#E5E2DC] hover:border-[#25D366] hover:text-[#25D366] transition-colors"
              >
                <MessageCircle className="w-4 h-4" />
              </a>
              <a
                href={`mailto:${contactEmail}`}
                aria-label="Email Concierge"
                className="w-9 h-9 rounded-full border border-white/20 flex items-center justify-center text-[#E5E2DC] hover:border-[#E8C57B] hover:text-[#E8C57B] transition-colors"
              >
                <Mail className="w-4 h-4" />
              </a>
              <Link
                to="/shop"
                aria-label="Explore Lookbook"
                className="w-9 h-9 rounded-full border border-white/20 flex items-center justify-center text-[#E5E2DC] hover:border-[#E8C57B] hover:text-[#E8C57B] transition-colors"
              >
                <Instagram className="w-4 h-4" />
              </Link>
            </div>
          </div>

          {/* Boutique Categories */}
          <div className="lg:col-span-3 space-y-3">
            <h2 className="text-xs font-bold text-[#E8C57B] uppercase tracking-wider">
              {t.footer.shopColumn}
            </h2>
            <ul className="space-y-2 text-sm text-[#E5E2DC]">
              <li>
                <Link to="/shop?category=makeup" className="hover:text-white transition-colors inline-block py-0.5">
                  {t.categories.makeup}
                </Link>
              </li>
              <li>
                <Link to="/shop?category=skincare" className="hover:text-white transition-colors inline-block py-0.5">
                  {t.categories.skincare}
                </Link>
              </li>
              <li>
                <Link to="/shop?category=face-serums" className="hover:text-white transition-colors inline-block py-0.5">
                  {t.categories['face-serums']}
                </Link>
              </li>
              <li>
                <Link to="/shop?category=lipsticks" className="hover:text-white transition-colors inline-block py-0.5">
                  {t.categories.lipsticks}
                </Link>
              </li>
              <li>
                <Link to="/shop?category=foundations" className="hover:text-white transition-colors inline-block py-0.5">
                  {t.categories.foundations}
                </Link>
              </li>
              <li>
                <Link to="/shop?category=eyeshadow-palettes" className="hover:text-white transition-colors inline-block py-0.5">
                  {t.categories['eyeshadow-palettes']}
                </Link>
              </li>
            </ul>
          </div>

          {/* Maison Links */}
          <div className="lg:col-span-2 space-y-3">
            <h2 className="text-xs font-bold text-[#E8C57B] uppercase tracking-wider">
              {t.footer.maisonColumn}
            </h2>
            <ul className="space-y-2 text-sm text-[#E5E2DC]">
              <li>
                <Link to="/about" className="hover:text-white transition-colors inline-block py-0.5">
                  {t.nav.about}
                </Link>
              </li>
              <li>
                <Link to="/shop?sort=popular" className="hover:text-white transition-colors inline-block py-0.5">
                  {t.nav.bestSellers}
                </Link>
              </li>
              <li>
                <Link to="/shop?sort=newest" className="hover:text-white transition-colors inline-block py-0.5">
                  {t.nav.newArrivals}
                </Link>
              </li>
              <li>
                <Link to="/loyalty" className="hover:text-white transition-colors inline-block py-0.5">
                  {t.nav.loyalty}
                </Link>
              </li>
              <li>
                <Link to="/contact" className="hover:text-white transition-colors inline-block py-0.5">
                  {t.nav.contact}
                </Link>
              </li>
            </ul>
          </div>

          {/* Client Care & Policies */}
          <div className="lg:col-span-3 space-y-3">
            <h2 className="text-xs font-bold text-[#E8C57B] uppercase tracking-wider">
              {t.footer.careColumn}
            </h2>
            <ul className="space-y-2 text-sm text-[#E5E2DC]">
              <li>
                <Link to="/cart" className="hover:text-white transition-colors inline-block py-0.5">
                  {t.nav.bag}
                </Link>
              </li>
              <li>
                <Link to="/wishlist" className="hover:text-white transition-colors inline-block py-0.5">
                  {t.nav.wishlist}
                </Link>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => openLegalDoc('shipping')}
                  className="hover:text-white transition-colors inline-block py-0.5 cursor-pointer text-start"
                >
                  {t.footer.shippingReturns}
                </button>
              </li>
              <li>
                <a
                  href={buildWhatsAppClickToChatUrl(whatsappGreeting, contactPhone)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-[#25D366] transition-colors inline-block py-0.5 tabular-nums"
                >
                  WhatsApp: {contactDisplayPhone}
                </a>
              </li>
              <li className="text-[#E8C57B] pt-1 font-medium break-words">{contactEmail}</li>
            </ul>
          </div>
        </div>

        <div className="mt-10 sm:mt-12 pt-6 border-t border-white/15 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#D6D2CB] text-center sm:text-start">
          <p>{t.footer.copyright}</p>
          <div className="flex flex-wrap items-center justify-center gap-6">
            <button
              type="button"
              onClick={() => openLegalDoc('shipping')}
              className="hover:text-white transition-colors cursor-pointer"
            >
              {t.footer.shippingReturns}
            </button>
            <button
              type="button"
              onClick={() => openLegalDoc('privacy')}
              className="hover:text-white transition-colors cursor-pointer"
            >
              {t.footer.privacy}
            </button>
            <button
              type="button"
              onClick={() => openLegalDoc('terms')}
              className="hover:text-white transition-colors cursor-pointer"
            >
              {t.footer.terms}
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
};
