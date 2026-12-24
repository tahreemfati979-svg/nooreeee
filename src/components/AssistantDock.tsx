import React, { lazy, Suspense, useState } from 'react';
import { Sparkles } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { useStore } from '../context/StoreContext';

const LazyShoppingAssistant = lazy(() =>
  import('./ShoppingAssistant').then((m) => ({ default: m.ShoppingAssistant }))
);

export const AssistantDock: React.FC = () => {
  const { language } = useLanguage();
  const { isCartDrawerOpen, isSearchOpen, quickViewProductId, legalDoc } = useStore();
  const [activated, setActivated] = useState(false);
  const [openedByUser, setOpenedByUser] = useState(false);

  const preloadChunk = () => {
    void import('./ShoppingAssistant');
  };

  if (activated) {
    return (
      <Suspense fallback={null}>
        <LazyShoppingAssistant defaultOpen={openedByUser} />
      </Suspense>
    );
  }

  if (isCartDrawerOpen || isSearchOpen || Boolean(quickViewProductId) || Boolean(legalDoc)) {
    return null;
  }

  return (
    <div className="fixed bottom-4 sm:bottom-6 right-3.5 sm:right-6 z-40">
      <button
        type="button"
        onMouseEnter={preloadChunk}
        onFocus={preloadChunk}
        onTouchStart={preloadChunk}
        onClick={() => {
          setOpenedByUser(true);
          setActivated(true);
        }}
        data-testid="assistant-launcher"
        className="group flex items-center gap-2 sm:gap-2.5 rounded-full bg-[#161214] text-white ps-2 pe-3.5 sm:ps-2.5 sm:pe-4 py-1.5 sm:py-2 shadow-[0_16px_38px_rgba(22,18,20,0.34)] border border-[#E8C57B]/65 hover:bg-[#2E2528] hover:-translate-y-0.5 transition-all duration-200 cursor-pointer"
      >
        <span className="relative">
          <span className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-gradient-to-br from-[#7A233E] via-[#9E3554] to-[#E8C57B] p-[1.5px] shadow-sm inline-flex items-center justify-center shrink-0">
            <span className="w-full h-full rounded-full bg-[#161214] flex items-center justify-center">
              <Sparkles className="w-4 h-4 text-[#E8C57B]" />
            </span>
          </span>
          <span className="absolute -top-0.5 -end-0.5 w-2.5 h-2.5 rounded-full bg-[#10B981] ring-2 ring-[#161214]" />
        </span>
        <div className="text-start leading-tight">
          <div className="flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-white whitespace-nowrap">
            <span>{language === 'ur' ? 'نور بیوٹی اسسٹنٹ' : 'Ask Noor · AI Beauty'}</span>
          </div>
          <p className="hidden min-[390px]:block text-[10px] sm:text-[11px] font-medium text-[#E8C57B] whitespace-nowrap">
            {language === 'ur' ? 'شیڈز، اسکن کیئر اور روٹین' : 'Skin, Shades & Routine Guide'}
          </p>
        </div>
      </button>
    </div>
  );
};
