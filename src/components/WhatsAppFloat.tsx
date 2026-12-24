import React from 'react';
import { MessageCircle } from 'lucide-react';
import { useCatalog } from '../context/CatalogContext';
import { useLanguage } from '../context/LanguageContext';
import { useStore } from '../context/StoreContext';
import { buildWhatsAppClickToChatUrl } from '../config/whatsapp';

export const WhatsAppFloat: React.FC = () => {
  const { siteContent } = useCatalog();
  const { language } = useLanguage();
  const { isCartDrawerOpen, isSearchOpen, quickViewProductId, legalDoc } = useStore();

  // Hide cleanly when modals or drawers take focus
  if (isCartDrawerOpen || isSearchOpen || quickViewProductId || legalDoc) {
    return null;
  }

  const defaultGreeting =
    language === 'ur'
      ? "السلام علیکم! مجھے نورِ بیوٹی کی مصنوعات یا شیڈ کے انتخاب میں رہنمائی درکار ہے۔"
      : "Hi! I'm browsing noore'beauty and would love help choosing the right products or shades.";

  const href = buildWhatsAppClickToChatUrl(
    defaultGreeting,
    siteContent.contactInfo?.whatsappPhone || undefined
  );

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={language === 'ur' ? 'واٹس ایپ کسٹمر سپورٹ' : 'Chat with Noore WhatsApp Support'}
      data-testid="whatsapp-support-float"
      className="fixed bottom-4 left-3.5 sm:bottom-6 sm:left-6 z-40 inline-flex items-center gap-2 rounded-full bg-[#161214] text-white border border-[#E8C57B]/50 p-2.5 sm:px-4 sm:py-2.5 shadow-[0_12px_30px_-8px_rgba(22,18,20,0.4)] hover:bg-[#1E5B3E] hover:border-[#25D366]/70 hover:-translate-y-0.5 transition-all"
    >
      <span className="w-7 h-7 sm:w-6 sm:h-6 rounded-full bg-[#25D366] text-[#161214] flex items-center justify-center shrink-0">
        <MessageCircle className="w-4 h-4 fill-current" />
      </span>
      <span className="hidden md:inline text-xs font-semibold whitespace-nowrap">
        {language === 'ur' ? 'واٹس ایپ سپورٹ' : 'WhatsApp Concierge'}
      </span>
    </a>
  );
};
