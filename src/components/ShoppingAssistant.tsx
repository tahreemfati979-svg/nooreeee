import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import {
  AlertCircle,
  Check,
  ChevronDown,
  ChevronUp,
  Droplets,
  ExternalLink,
  Heart,
  Layers,
  MessageCircle,
  Minus,
  Moon,
  PackageSearch,
  Palette,
  Plus,
  RotateCcw,
  Send,
  ShoppingBag,
  Sparkles,
  Sun,
  Tag,
  Trash2,
  X,
} from 'lucide-react';
import { useCatalog } from '../context/CatalogContext';
import { useLanguage } from '../context/LanguageContext';
import { useStore } from '../context/StoreContext';
import { getSmallImageUrl } from '../utils/imageUtils';
import { smoothScrollToTarget } from '../utils/smoothScroll';
import type { LocalizedText, SkinType } from '../types';

interface AssistantProductShade {
  id: string;
  code?: string;
  name: LocalizedText;
  hex: string;
  finish: string;
  finishLabel: LocalizedText;
  image?: string;
}

interface AssistantProductCard {
  id: string;
  slug: string;
  brand: string;
  name: LocalizedText;
  subtitle: LocalizedText;
  category: string;
  parentGroup: string;
  skinTypes: SkinType[];
  allSkinTypesSuitable?: boolean;
  price: number;
  originalPrice?: number;
  discountPct: number;
  rating: number;
  reviewCount: number;
  size: string;
  image: string;
  inStock: boolean;
  description: LocalizedText;
  ingredients: LocalizedText;
  howToUse: LocalizedText;
  defaultShadeId: string;
  defaultShadeCode?: string;
  defaultShadeName: LocalizedText;
  defaultShadeHex: string;
  defaultShadeFinish: string;
  shades: AssistantProductShade[];
  isAlternative?: boolean;
}

interface AssistantComparisonItem {
  id: string;
  slug: string;
  brand: string;
  name: LocalizedText;
  image: string;
  price: number;
  originalPrice?: number;
  discountPct: number;
  size: string;
  rating: number;
  reviewCount: number;
  category: string;
  skinTypes: SkinType[];
  allSkinTypesSuitable?: boolean;
  ingredients: LocalizedText;
  benefits: LocalizedText;
  finishes: string[];
  shades: AssistantProductShade[];
}

interface AssistantRoutineStep {
  stepNumber: number;
  period: 'morning' | 'night';
  roleLabel: LocalizedText;
  product: AssistantProductCard;
  whenAndHow: LocalizedText;
}

interface AssistantRoutinePlan {
  skinType: SkinType;
  concern?: string;
  timeOfDay: 'morning' | 'night' | 'both';
  morningSteps: AssistantRoutineStep[];
  nightSteps: AssistantRoutineStep[];
  totalPrice: number;
  sensitiveNote?: LocalizedText;
}

interface AssistantCartConfirmation {
  product: AssistantProductCard;
  shadeId: string;
  shadeName: LocalizedText;
  shadeCode?: string;
  shadeHex: string;
  quantity: number;
}

interface AssistantInteractivePrompt {
  type: 'skin_type' | 'skin_tone';
  productTypeContext?: string;
  shadeFamilyContext?: string;
}

type AssistantClientAction =
  | { type: 'navigate'; path: string; label: string }
  | {
      type: 'filter_shop';
      category?: string;
      skinType?: string;
      brand?: string;
      searchQuery?: string;
      maxPrice?: number;
      sortBy?: string;
      label: string;
    }
  | {
      type: 'add_to_cart';
      productId: string;
      shadeId?: string;
      quantity: number;
      openDrawer?: boolean;
      label: string;
    }
  | {
      type: 'update_cart';
      productId: string;
      shadeId?: string;
      quantity: number;
      label: string;
    }
  | { type: 'toggle_wishlist'; productId: string; label: string }
  | { type: 'apply_coupon'; code: string; label: string }
  | { type: 'open_cart_drawer'; label: string }
  | { type: 'set_language'; language: 'en' | 'ur'; label: string }
  | {
      type: 'human_support';
      whatsappUrl: string;
      displayPhone: string;
      ownerName: string;
      label: string;
    };

interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  products?: AssistantProductCard[];
  comparison?: AssistantComparisonItem[];
  routine?: AssistantRoutinePlan;
  confirmCart?: AssistantCartConfirmation;
  interactivePrompt?: AssistantInteractivePrompt;
  showBagWidget?: boolean;
  actionBadges?: string[];
  whatsappAction?: Extract<AssistantClientAction, { type: 'human_support' }>;
  isError?: boolean;
  retryPrompt?: string;
}

const SESSION_STORAGE_KEY = 'ln_assistant_session_v2';

const WELCOME_MESSAGE = {
  en: "Hi, beauty lover! ✨ Welcome to your personal beauty assistant. I'm here to help you find your perfect skincare routine, discover beautiful makeup shades, and choose products you'll love. How can I help you today?",
  ur: 'ہیلو، بیوٹی لور! ✨ آپ کے ذاتی بیوٹی اسسٹنٹ میں خوش آمدید۔ میں آپ کے لیے بہترین اسکن کیئر روٹین بنانے، خوبصورت میک اپ شیڈز تلاش کرنے اور آپ کی پسند کے مطابق پروڈکٹس چننے میں مدد کے لیے حاضر ہوں۔ آج میں آپ کی کیا مدد کر سکتی ہوں؟',
};

interface QuickActionDef {
  id: string;
  label: LocalizedText;
  prompt: LocalizedText;
  icon: 'skin' | 'skincare' | 'lipstick' | 'makeup' | 'bestseller' | 'routine' | 'track' | 'support';
}

const QUICK_ACTIONS: QuickActionDef[] = [
  {
    id: 'qa-skin-type',
    label: { en: 'Find My Skin Type', ur: 'جلد کی قسم پہچانیں' },
    prompt: {
      en: 'Help me find my skin type with quick questions.',
      ur: 'آسان سوالات کے ذریعے میری جلد کی قسم پہچاننے میں مدد کریں۔',
    },
    icon: 'skin',
  },
  {
    id: 'qa-skincare',
    label: { en: 'Recommend Skincare', ur: 'اسکن کیئر تجویز کریں' },
    prompt: {
      en: 'Recommend skincare essentials tailored to my skin.',
      ur: 'میری جلد کے مطابق بہترین اسکن کیئر پروڈکٹس تجویز کریں۔',
    },
    icon: 'skincare',
  },
  {
    id: 'qa-lip-shade',
    label: { en: 'Find My Lipstick Shade', ur: 'لپ اسٹک شیڈ تلاش کریں' },
    prompt: {
      en: 'Help me find my perfect lipstick shade based on my skin tone.',
      ur: 'میری جلد کی رنگت کے مطابق بہترین لپ اسٹک شیڈ تلاش کرنے میں مدد کریں۔',
    },
    icon: 'lipstick',
  },
  {
    id: 'qa-makeup',
    label: { en: 'Explore Makeup', ur: 'میک اپ دیکھیں' },
    prompt: {
      en: 'Show me popular makeup products in foundations, lip glosses, and blushes.',
      ur: 'فاؤنڈیشن، لپ گلوس اور بلش سمیت مقبول میک اپ پروڈکٹس دکھائیں۔',
    },
    icon: 'makeup',
  },
  {
    id: 'qa-bestsellers',
    label: { en: 'Bestselling Products', ur: 'سب سے زیادہ فروخت ہونے والی' },
    prompt: {
      en: 'Show me your top bestselling skincare and makeup products.',
      ur: 'سب سے زیادہ فروخت ہونے والی اسکن کیئر اور میک اپ پروڈکٹس دکھائیں۔',
    },
    icon: 'bestseller',
  },
  {
    id: 'qa-routine',
    label: { en: 'Skincare Routine', ur: 'اسکن کیئر روٹین' },
    prompt: {
      en: 'Build a personalized morning and night skincare routine for me.',
      ur: 'میرے لیے صبح اور رات کا ذاتی اسکن کیئر روٹین بنائیں۔',
    },
    icon: 'routine',
  },
  {
    id: 'qa-track',
    label: { en: 'Track My Order', ur: 'آرڈر ٹریک کریں' },
    prompt: {
      en: 'Help me track my order status.',
      ur: 'میرا آرڈر اسٹیٹس چیک کرنے میں مدد کریں۔',
    },
    icon: 'track',
  },
  {
    id: 'qa-support',
    label: { en: 'Talk to Support', ur: 'سپورٹ سے بات کریں' },
    prompt: {
      en: 'I would like to talk to customer support via WhatsApp.',
      ur: 'میں واٹس ایپ کسٹمر سپورٹ سے بات کرنا چاہتی ہوں۔',
    },
    icon: 'support',
  },
];

const STARTER_QUICK_REPLIES = {
  en: [
    'Meri skin bohat oily hai, moisturizer suggest karo',
    'Mujhe medium skin tone ke liye nude lipstick chahiye',
    'Compare Vitamin C and Niacinamide serums',
  ],
  ur: [
    'میری جلد خشک ہے، ہائیڈریٹنگ کریم بتائیں',
    '۲,۰۰۰ روپے کے اندر بہترین لپ اسٹک دکھائیں',
    'صبح اور رات کا اسکن کیئر روٹین بنائیں',
  ],
};

const SKIN_TYPE_CHOICES: Array<{ id: SkinType; label: LocalizedText }> = [
  { id: 'dry', label: { en: 'Dry Skin', ur: 'خشک جلد' } },
  { id: 'oily', label: { en: 'Oily Skin', ur: 'چکنی جلد' } },
  { id: 'sensitive', label: { en: 'Sensitive Skin', ur: 'حساس جلد' } },
  { id: 'combination', label: { en: 'Combination Skin', ur: 'ملی جلی جلد' } },
  { id: 'normal', label: { en: 'Normal Skin', ur: 'نارمل جلد' } },
];

const SKIN_TONE_CHOICES: Array<{
  id: 'fair' | 'medium' | 'warm' | 'deep';
  label: LocalizedText;
  swatch: string;
}> = [
  { id: 'fair', label: { en: 'Fair / Light', ur: 'ہلکی / فیئر' }, swatch: '#F4D9C6' },
  { id: 'medium', label: { en: 'Medium', ur: 'گندمی / میڈیم' }, swatch: '#D6A47E' },
  { id: 'warm', label: { en: 'Warm / Olive', ur: 'وارم / سنہری' }, swatch: '#C28557' },
  { id: 'deep', label: { en: 'Deep / Dark', ur: 'گہری / ڈارک' }, swatch: '#6A402E' },
];

const FALLBACK_SVG =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><rect width="120" height="120" fill="#F4F3F0"/><circle cx="60" cy="60" r="24" fill="#E8C57B" fill-opacity="0.35"/><text x="60" y="65" text-anchor="middle" font-family="serif" font-size="14" fill="#7A233E">noore</text></svg>'
  );

const AssistantAvatar: React.FC<{ size?: 'sm' | 'md' }> = ({ size = 'md' }) => {
  const dim = size === 'sm' ? 'w-7 h-7' : 'w-9 h-9';
  return (
    <span
      className={`${dim} rounded-full bg-gradient-to-br from-[#7A233E] via-[#5D1930] to-[#161214] border border-[#E8C57B]/75 flex items-center justify-center shrink-0 shadow-sm relative`}
      aria-hidden="true"
    >
      <Sparkles className={size === 'sm' ? 'w-3.5 h-3.5 text-[#E8C57B]' : 'w-4 h-4 text-[#E8C57B]'} />
    </span>
  );
};

function renderInlineTokens(text: string): React.ReactNode {
  const tokenRegex = /(\*\*[^*]+\*\*|~~[^~]+~~|\*[^*]+\*)/g;
  const parts = text.split(tokenRegex);
  return parts.map((seg, idx) => {
    if (seg.startsWith('**') && seg.endsWith('**') && seg.length > 4) {
      return (
        <strong key={idx} className="font-bold text-[#161214]">
          {seg.slice(2, -2)}
        </strong>
      );
    }
    if (seg.startsWith('~~') && seg.endsWith('~~') && seg.length > 4) {
      return (
        <span key={idx} className="line-through text-[#524B4E] text-[0.9em]">
          {seg.slice(2, -2)}
        </span>
      );
    }
    if (seg.startsWith('*') && seg.endsWith('*') && seg.length > 2) {
      return (
        <em key={idx} className="italic">
          {seg.slice(1, -1)}
        </em>
      );
    }
    return <React.Fragment key={idx}>{seg}</React.Fragment>;
  });
}

function renderFormattedText(text: string): React.ReactNode {
  const lines = text.split('\n');
  return lines.map((rawLine, lineIdx) => {
    const trimmed = rawLine.trimStart();
    const isBullet = trimmed.startsWith('- ') || trimmed.startsWith('* ');
    const content = isBullet ? trimmed.slice(2) : rawLine;
    return (
      <React.Fragment key={lineIdx}>
        {isBullet ? (
          <span className="inline-flex gap-1.5 items-start">
            <span className="text-[#7A233E] font-bold">•</span>
            <span>{renderInlineTokens(content)}</span>
          </span>
        ) : (
          renderInlineTokens(content)
        )}
        {lineIdx < lines.length - 1 && <br />}
      </React.Fragment>
    );
  });
}

function QuickActionIcon({ type }: { type: QuickActionDef['icon'] }) {
  switch (type) {
    case 'skin':
      return <Droplets className="w-3.5 h-3.5 text-[#7A233E] shrink-0" />;
    case 'skincare':
      return <Sparkles className="w-3.5 h-3.5 text-[#7A233E] shrink-0" />;
    case 'lipstick':
      return <Palette className="w-3.5 h-3.5 text-[#7A233E] shrink-0" />;
    case 'makeup':
      return <Layers className="w-3.5 h-3.5 text-[#7A233E] shrink-0" />;
    case 'bestseller':
      return <Tag className="w-3.5 h-3.5 text-[#7A233E] shrink-0" />;
    case 'routine':
      return <Sun className="w-3.5 h-3.5 text-[#7A233E] shrink-0" />;
    case 'track':
      return <PackageSearch className="w-3.5 h-3.5 text-[#7A233E] shrink-0" />;
    case 'support':
      return <MessageCircle className="w-3.5 h-3.5 text-[#15803D] shrink-0" />;
  }
}

interface ProductCardWidgetProps {
  card: AssistantProductCard;
  language: 'en' | 'ur';
  formatPrice: (n: number) => string;
  isWishlisted: boolean;
  onToggleWishlist: (productId: string) => void;
  onAddToCart: (card: AssistantProductCard, shade: AssistantProductShade, qty: number) => void;
  onViewProduct: (slug: string) => void;
  onCompareShadesStudio?: () => void;
}

const ProductCardWidget: React.FC<ProductCardWidgetProps> = ({
  card,
  language,
  formatPrice,
  isWishlisted,
  onToggleWishlist,
  onAddToCart,
  onViewProduct,
  onCompareShadesStudio,
}) => {
  const initialShade =
    card.shades.find((s) => s.id === card.defaultShadeId) ||
    card.shades[0] || {
      id: card.defaultShadeId,
      code: card.defaultShadeCode,
      name: card.defaultShadeName,
      hex: card.defaultShadeHex,
      finish: card.defaultShadeFinish,
      finishLabel: { en: card.defaultShadeFinish, ur: card.defaultShadeFinish },
      image: card.image,
    };

  const [selectedShade, setSelectedShade] = useState<AssistantProductShade>(initialShade);
  const [qty, setQty] = useState(1);
  const [showDetails, setShowDetails] = useState(false);
  const [justAdded, setJustAdded] = useState(false);
  const addedTimerRef = useRef<number | null>(null);

  useEffect(() => {
    const nextShade =
      card.shades.find((s) => s.id === card.defaultShadeId) ||
      card.shades[0] || {
        id: card.defaultShadeId,
        code: card.defaultShadeCode,
        name: card.defaultShadeName,
        hex: card.defaultShadeHex,
        finish: card.defaultShadeFinish,
        finishLabel: { en: card.defaultShadeFinish, ur: card.defaultShadeFinish },
        image: card.image,
      };
    setSelectedShade(nextShade);
    setQty(1);
    setJustAdded(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [card.id, card.defaultShadeId]);

  useEffect(() => {
    return () => {
      if (addedTimerRef.current !== null) {
        window.clearTimeout(addedTimerRef.current);
      }
    };
  }, []);

  const isLipItem = card.category === 'lipsticks' || card.category === 'lip-gloss-tints';
  const displayedImage = selectedShade.image || card.image;

  const handleAdd = () => {
    onAddToCart(card, selectedShade, qty);
    setJustAdded(true);
    if (addedTimerRef.current !== null) window.clearTimeout(addedTimerRef.current);
    addedTimerRef.current = window.setTimeout(() => {
      setJustAdded(false);
      addedTimerRef.current = null;
    }, 1800);
  };

  return (
    <div className="rounded-2xl bg-white border border-[#D4CFC7] p-3 shadow-xs space-y-2.5">
      {card.isAlternative && (
        <div className="inline-flex items-center gap-1 rounded-md bg-[#F6ECF0] px-2 py-0.5 text-[10px] font-bold text-[#7A233E]">
          <span>{language === 'ur' ? 'قریبی دستیاب متبادل' : 'Closest In-Stock Alternative'}</span>
        </div>
      )}

      <div className="flex gap-2.5 items-start">
        <img
          src={getSmallImageUrl(displayedImage)}
          width={72}
          height={72}
          alt={card.name[language]}
          loading="lazy"
          decoding="async"
          onError={(e) => {
            e.currentTarget.src = FALLBACK_SVG;
          }}
          className="w-16 h-16 sm:w-[72px] sm:h-[72px] rounded-xl object-cover bg-[#FAF7F2] border border-[#E0DCD3] shrink-0"
        />
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-1.5">
            <div className="min-w-0">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-[#7A233E]">
                {card.brand}
              </p>
              <h3 className="font-display text-xs sm:text-[13px] font-semibold text-[#161214] leading-snug line-clamp-2">
                {card.name[language]}
              </h3>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              {card.discountPct > 0 && (
                <span className="rounded-md bg-[#7A233E] text-white px-1.5 py-0.5 text-[10px] font-bold">
                  -{card.discountPct}%
                </span>
              )}
              <button
                type="button"
                onClick={() => onToggleWishlist(card.id)}
                aria-label={isWishlisted ? 'Remove from wishlist' : 'Save to wishlist'}
                className="p-1 rounded-full border border-[#E0DCD3] hover:border-[#7A233E] transition-colors cursor-pointer"
              >
                <Heart
                  className={`w-3.5 h-3.5 ${
                    isWishlisted ? 'fill-[#7A233E] text-[#7A233E]' : 'text-[#524B4E]'
                  }`}
                />
              </button>
            </div>
          </div>

          <p className="text-[11px] text-[#524B4E] line-clamp-2 mt-0.5 leading-snug">
            {card.subtitle[language]}
          </p>

          <div className="flex flex-wrap items-center justify-between gap-1 mt-1.5">
            <div className="flex items-baseline gap-1.5">
              <span className="text-xs sm:text-sm font-bold text-[#161214] tabular-nums">
                {formatPrice(card.price)}
              </span>
              {card.originalPrice && (
                <span className="text-[10px] text-[#524B4E] line-through tabular-nums">
                  {formatPrice(card.originalPrice)}
                </span>
              )}
            </div>
            <span className="text-[10px] font-semibold text-[#524B4E]">
              ★ {card.rating.toFixed(1)} · {card.size}
            </span>
          </div>
        </div>
      </div>

      {/* Interactive Shade Swatch Selector */}
      {card.shades.length > 0 && (
        <div className="rounded-xl bg-[#FAF7F2] border border-[#E5E0D8] p-2 space-y-1.5">
          <div className="flex items-center justify-between gap-2 text-[10px]">
            <span className="font-semibold text-[#161214] truncate">
              {selectedShade.code ? `${selectedShade.code} · ` : ''}
              {selectedShade.name[language]}
            </span>
            <span className="text-[#7A233E] font-medium shrink-0">
              {selectedShade.finishLabel[language]}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {card.shades.slice(0, 8).map((shade) => {
              const active = shade.id === selectedShade.id;
              return (
                <button
                  key={shade.id}
                  type="button"
                  title={`${shade.code ? shade.code + ' ' : ''}${shade.name[language]} (${shade.finish})`}
                  onClick={() => {
                    setSelectedShade(shade);
                    setJustAdded(false);
                  }}
                  className={`w-6 h-6 rounded-full border transition-all cursor-pointer shrink-0 ${
                    active
                      ? 'ring-2 ring-[#7A233E] ring-offset-1 border-[#161214] scale-105'
                      : 'border-[#161214]/25 hover:scale-105'
                  }`}
                  style={{ backgroundColor: shade.hex }}
                />
              );
            })}
            {card.shades.length > 8 && (
              <span className="text-[10px] font-semibold text-[#524B4E] px-1">
                +{card.shades.length - 8}
              </span>
            )}
          </div>
        </div>
      )}

      {/* Skin suitability + collapsible ingredients/how-to */}
      <div className="flex flex-wrap items-center justify-between gap-1.5">
        <div className="flex flex-wrap gap-1">
          {card.allSkinTypesSuitable ? (
            <span className="rounded-md bg-[#F6ECF0] px-1.5 py-0.5 text-[9px] font-semibold text-[#7A233E]">
              {language === 'ur' ? 'تمام اقسام کی جلد' : 'All Skin Types'}
            </span>
          ) : (
            card.skinTypes.slice(0, 3).map((st) => (
              <span
                key={st}
                className="rounded-md bg-[#F4F3F0] px-1.5 py-0.5 text-[9px] font-medium text-[#524B4E] capitalize"
              >
                {st}
              </span>
            ))
          )}
        </div>

        <button
          type="button"
          onClick={() => setShowDetails((prev) => !prev)}
          className="inline-flex items-center gap-0.5 text-[10px] font-semibold text-[#7A233E] hover:underline cursor-pointer"
        >
          <span>{language === 'ur' ? 'اجزاء و طریقہ' : 'Ingredients & Ritual'}</span>
          {showDetails ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
        </button>
      </div>

      {showDetails && (
        <div className="rounded-xl bg-[#FAF7F2] border border-[#E5E0D8] p-2 text-[10px] text-[#524B4E] space-y-1 leading-relaxed">
          <p>
            <strong className="text-[#161214]">
              {language === 'ur' ? 'اہم اجزاء: ' : 'Key Ingredients: '}
            </strong>
            {card.ingredients[language]}
          </p>
          <p>
            <strong className="text-[#161214]">
              {language === 'ur' ? 'استعمال: ' : 'How to use: '}
            </strong>
            {card.howToUse[language]}
          </p>
        </div>
      )}

      {/* Quantity + Action Buttons */}
      <div className="flex items-center gap-1.5 pt-0.5">
        <div className="inline-flex items-center rounded-xl border border-[#D4CFC7] bg-[#FAF7F2] shrink-0">
          <button
            type="button"
            onClick={() => setQty((q) => Math.max(1, q - 1))}
            aria-label="Decrease quantity"
            className="p-1.5 text-[#161214] hover:text-[#7A233E] cursor-pointer"
          >
            <Minus className="w-3 h-3" />
          </button>
          <span className="px-1.5 text-[11px] font-bold text-[#161214] tabular-nums">{qty}</span>
          <button
            type="button"
            onClick={() => setQty((q) => Math.min(10, q + 1))}
            aria-label="Increase quantity"
            className="p-1.5 text-[#161214] hover:text-[#7A233E] cursor-pointer"
          >
            <Plus className="w-3 h-3" />
          </button>
        </div>

        <button
          type="button"
          onClick={() => onViewProduct(card.slug)}
          className="inline-flex items-center justify-center gap-1 rounded-xl border border-[#161214] bg-white px-2.5 py-2 text-[11px] font-semibold text-[#161214] hover:bg-[#F6ECF0] transition-colors cursor-pointer shrink-0"
        >
          <span>{language === 'ur' ? 'دیکھیں' : 'View'}</span>
          <ExternalLink className="w-3 h-3" />
        </button>

        <button
          type="button"
          onClick={handleAdd}
          className={`flex-1 inline-flex items-center justify-center gap-1 rounded-xl px-2.5 py-2 text-[11px] font-semibold transition-colors cursor-pointer min-w-0 ${
            justAdded
              ? 'bg-[#15803D] text-white'
              : 'bg-[#7A233E] text-white hover:bg-[#5D1930]'
          }`}
        >
          {justAdded ? (
            <>
              <Check className="w-3 h-3 shrink-0" />
              <span className="truncate">{language === 'ur' ? 'شامل ہو گیا' : 'Added'}</span>
            </>
          ) : (
            <>
              <ShoppingBag className="w-3 h-3 shrink-0" />
              <span className="truncate">{language === 'ur' ? 'کارٹ میں ڈالیں' : 'Add to Cart'}</span>
            </>
          )}
        </button>
      </div>

      {isLipItem && onCompareShadesStudio && (
        <button
          type="button"
          onClick={onCompareShadesStudio}
          className="w-full rounded-xl border border-[#C9A45C]/60 bg-[#FAF7F2] py-1.5 px-2.5 text-[10px] font-semibold text-[#7A233E] hover:bg-[#F6ECF0] transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
        >
          <Palette className="w-3 h-3" />
          <span>
            {language === 'ur'
              ? '۳ جلد کی رنگتوں پر شیڈز کا موازنہ دیکھیں'
              : 'Compare Swatches Across Fair, Medium & Deep Skin Tones'}
          </span>
        </button>
      )}
    </div>
  );
};

export const ShoppingAssistant: React.FC<{ defaultOpen?: boolean }> = ({
  defaultOpen = false,
}) => {
  const { products: catalogProducts } = useCatalog();
  const { language, isRtl, setLanguage, formatPrice } = useLanguage();
  const {
    detailedCart,
    wishlist,
    toggleWishlist,
    isInWishlist,
    subtotal,
    discountAmount,
    loyaltyDiscountAmount,
    shippingCost,
    total,
    couponCode,
    loyalty,
    recentOrders,
    addToCart,
    removeFromCart,
    updateQuantity,
    applyCoupon,
    openCartDrawer,
    isCartDrawerOpen,
    isSearchOpen,
    showToast,
  } = useStore();

  const navigate = useNavigate();
  const location = useLocation();

  const [isOpen, setIsOpen] = useState(defaultOpen);
  const [isMinimized, setIsMinimized] = useState(false);
  const [showQuickMenu, setShowQuickMenu] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>(() => {
    try {
      const raw = sessionStorage.getItem(SESSION_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as ChatMessage[];
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // fallback
    }
    return [{ id: 'welcome-msg', role: 'model', text: WELCOME_MESSAGE[language] }];
  });
  const [quickReplies, setQuickReplies] = useState<string[]>(STARTER_QUICK_REPLIES[language]);
  const [inputValue, setInputValue] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [revealedMessageId, setRevealedMessageId] = useState<string | null>(null);
  const [revealedLength, setRevealedLength] = useState<number>(0);
  const [confirmStateMap, setConfirmStateMap] = useState<
    Record<string, { shadeId: string; quantity: number; confirmed?: boolean }>
  >({});

  const scrollEndRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const navScrollTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (navScrollTimerRef.current !== null) {
        window.clearTimeout(navScrollTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    try {
      sessionStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(messages.slice(-24)));
    } catch {
      // ignore storage limits
    }
  }, [messages]);

  useEffect(() => {
    setMessages((prev) => {
      if (prev.length === 1 && prev[0].id === 'welcome-msg' && prev[0].text !== WELCOME_MESSAGE[language]) {
        return [{ id: 'welcome-msg', role: 'model', text: WELCOME_MESSAGE[language] }];
      }
      return prev;
    });
    setQuickReplies(STARTER_QUICK_REPLIES[language]);
  }, [language]);

  useEffect(() => {
    if (!revealedMessageId) return;
    const targetMsg = messages.find((m) => m.id === revealedMessageId);
    if (!targetMsg) return;
    if (revealedLength >= targetMsg.text.length) {
      setRevealedMessageId(null);
      return;
    }
    const step = Math.max(5, Math.ceil(targetMsg.text.length / 24));
    const timer = window.setTimeout(() => {
      setRevealedLength((prev) => Math.min(targetMsg.text.length, prev + step));
    }, 16);
    return () => window.clearTimeout(timer);
  }, [messages, revealedLength, revealedMessageId]);

  useEffect(() => {
    if (!isOpen || isMinimized) return;
    scrollEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [isOpen, isMinimized, messages, isLoading, revealedLength]);

  useEffect(() => {
    if (!isOpen || isMinimized) return;
    const timer = window.setTimeout(() => {
      if (window.innerWidth >= 640) {
        inputRef.current?.focus();
      }
    }, 180);
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isOpen, isMinimized]);

  const executeClientActions = useCallback(
    (
      actions: AssistantClientAction[]
    ): { badges: string[]; whatsapp?: Extract<AssistantClientAction, { type: 'human_support' }> } => {
      const badges: string[] = [];
      let whatsapp: Extract<AssistantClientAction, { type: 'human_support' }> | undefined;

      for (const action of actions) {
        if (action.type === 'navigate') {
          if (action.path.startsWith('/#')) {
            const hashId = action.path.slice(2);
            navigate('/');
            if (navScrollTimerRef.current !== null) window.clearTimeout(navScrollTimerRef.current);
            navScrollTimerRef.current = window.setTimeout(() => {
              smoothScrollToTarget(`#${hashId}`);
              navScrollTimerRef.current = null;
            }, 120);
          } else {
            navigate(action.path);
          }
          badges.push(action.label);
        } else if (action.type === 'filter_shop') {
          const params = new URLSearchParams();
          if (action.category && action.category !== 'all') params.set('category', action.category);
          if (action.skinType && action.skinType !== 'all') params.set('skinType', action.skinType);
          if (action.brand) params.set('brand', action.brand);
          if (action.searchQuery) params.set('q', action.searchQuery);
          if (typeof action.maxPrice === 'number') params.set('maxPrice', String(action.maxPrice));
          if (action.sortBy) params.set('sort', action.sortBy);
          const qs = params.toString();
          navigate(qs ? `/shop?${qs}` : '/shop');
          badges.push(action.label);
        } else if (action.type === 'add_to_cart') {
          addToCart(action.productId, action.shadeId, action.quantity, Boolean(action.openDrawer));
          const prod = catalogProducts.find((p) => p.id === action.productId);
          showToast(
            language === 'ur'
              ? `${prod?.name.ur || action.label} بیگ میں شامل کر دیا گیا`
              : `${prod?.name.en || action.label} added to your bag`
          );
          badges.push(action.label);
        } else if (action.type === 'update_cart') {
          updateQuantity(action.productId, action.shadeId || '', action.quantity);
          badges.push(action.label);
        } else if (action.type === 'toggle_wishlist') {
          toggleWishlist(action.productId);
          badges.push(action.label);
        } else if (action.type === 'apply_coupon') {
          const applied = applyCoupon(action.code);
          if (applied) {
            showToast(
              language === 'ur'
                ? `کوڈ ${action.code} کامیابی سے لاگو ہو گیا`
                : `Promo code ${action.code} applied!`
            );
            badges.push(action.label);
          }
        } else if (action.type === 'open_cart_drawer') {
          setIsOpen(false);
          openCartDrawer();
          badges.push(action.label);
        } else if (action.type === 'set_language') {
          setLanguage(action.language);
          badges.push(action.label);
        } else if (action.type === 'human_support') {
          whatsapp = action;
        }
      }

      return { badges, whatsapp };
    },
    [
      addToCart,
      applyCoupon,
      language,
      navigate,
      openCartDrawer,
      setLanguage,
      showToast,
      toggleWishlist,
      updateQuantity,
    ]
  );

  const appStatePayload = useMemo(
    () => ({
      language,
      currentPath: `${location.pathname}${location.search}`,
      cart: detailedCart.map((entry) => ({
        productId: entry.product.id,
        productName: entry.product.name.en,
        shadeId: entry.shade.id,
        shadeName: entry.shade.name.en,
        quantity: entry.quantity,
        unitPrice: entry.product.price,
      })),
      subtotal,
      discountAmount,
      loyaltyDiscountAmount,
      shippingCost,
      total,
      couponCode,
      wishlistIds: wishlist,
      loyaltyEnrolled: loyalty.isEnrolled,
      loyaltyPoints: loyalty.points,
      recentOrders,
    }),
    [
      couponCode,
      detailedCart,
      discountAmount,
      language,
      location.pathname,
      location.search,
      loyalty.isEnrolled,
      loyalty.points,
      loyaltyDiscountAmount,
      recentOrders,
      shippingCost,
      subtotal,
      total,
      wishlist,
    ]
  );

  const sendMessage = useCallback(
    async (rawText: string) => {
      const trimmed = rawText.trim();
      if (!trimmed || isLoading) return;

      setShowQuickMenu(false);

      const userMsg: ChatMessage = {
        id: `usr-${Date.now()}`,
        role: 'user',
        text: trimmed,
      };

      const historyPayload = messages
        .filter((m) => m.id !== 'welcome-msg' && !m.isError)
        .slice(-10)
        .map((m) => ({ role: m.role, text: m.text }));

      setMessages((prev) => [...prev, userMsg]);
      setInputValue('');
      setIsLoading(true);

      try {
        const res = await fetch('/api/assistant/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            message: trimmed,
            history: historyPayload,
            appState: appStatePayload,
          }),
        });

        const data = (await res.json()) as {
          reply?: string;
          products?: AssistantProductCard[];
          comparison?: AssistantComparisonItem[];
          routine?: AssistantRoutinePlan;
          confirmCart?: AssistantCartConfirmation;
          interactivePrompt?: AssistantInteractivePrompt;
          showBagWidget?: boolean;
          actions?: AssistantClientAction[];
          quickReplies?: string[];
          error?: string;
        };

        if (!res.ok) {
          throw new Error(data.error || 'Unable to reach Noor assistant right now.');
        }

        const { badges, whatsapp } = executeClientActions(data.actions || []);
        const replyText = data.reply || 'Here is what I found for you!';
        const replyId = `ai-${Date.now()}`;

        const aiMsg: ChatMessage = {
          id: replyId,
          role: 'model',
          text: replyText,
          products: data.products || [],
          comparison: data.comparison,
          routine: data.routine,
          confirmCart: data.confirmCart,
          interactivePrompt: data.interactivePrompt,
          showBagWidget: data.showBagWidget,
          actionBadges: badges,
          whatsappAction: whatsapp,
        };

        if (data.confirmCart) {
          setConfirmStateMap((prev) => ({
            ...prev,
            [replyId]: {
              shadeId: data.confirmCart!.shadeId,
              quantity: data.confirmCart!.quantity,
              confirmed: false,
            },
          }));
        }

        setMessages((prev) => [...prev, aiMsg]);
        setRevealedMessageId(replyId);
        setRevealedLength(Math.min(24, replyText.length));
        if (Array.isArray(data.quickReplies) && data.quickReplies.length > 0) {
          setQuickReplies(data.quickReplies);
        }
      } catch (err: unknown) {
        const messageText =
          err instanceof Error
            ? err.message
            : 'Unable to reach the beauty assistant right now. Please try again.';
        setMessages((prev) => [
          ...prev,
          {
            id: `err-${Date.now()}`,
            role: 'model',
            text: messageText,
            isError: true,
            retryPrompt: trimmed,
          },
        ]);
      } finally {
        setIsLoading(false);
      }
    },
    [appStatePayload, executeClientActions, isLoading, messages]
  );

  const handleResetChat = () => {
    const fresh: ChatMessage[] = [
      { id: 'welcome-msg', role: 'model', text: WELCOME_MESSAGE[language] },
    ];
    setMessages(fresh);
    setQuickReplies(STARTER_QUICK_REPLIES[language]);
    setRevealedMessageId(null);
    setRevealedLength(0);
    setShowQuickMenu(false);
    try {
      sessionStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(fresh));
    } catch {
      // ignore
    }
  };

  const handleCardAddToCart = (
    card: AssistantProductCard,
    shade: AssistantProductShade,
    quantity: number
  ) => {
    addToCart(card.id, shade.id, quantity, false);
    showToast(
      language === 'ur'
        ? `${card.name.ur} (${shade.name.ur}) × ${quantity} بیگ میں شامل ہو گیا`
        : `${card.name.en} (${shade.name.en}) × ${quantity} added to your bag`
    );
  };

  const handleAddRoutineToCart = (routine: AssistantRoutinePlan) => {
    const seen = new Set<string>();
    let addedCount = 0;
    for (const step of [...routine.morningSteps, ...routine.nightSteps]) {
      if (!seen.has(step.product.id)) {
        seen.add(step.product.id);
        addToCart(step.product.id, step.product.defaultShadeId, 1, false);
        addedCount++;
      }
    }
    showToast(
      language === 'ur'
        ? `مکمل ${addedCount} پروڈکٹس پر مشتمل روٹین بیگ میں شامل کر دیا گیا`
        : `Added complete ${addedCount}-step skincare routine to your bag!`
    );
  };

  const handleNavigateTarget = (path: string) => {
    if (path.startsWith('/#')) {
      const hashId = path.slice(2);
      navigate('/');
      if (navScrollTimerRef.current !== null) window.clearTimeout(navScrollTimerRef.current);
      navScrollTimerRef.current = window.setTimeout(() => {
        smoothScrollToTarget(`#${hashId}`);
        navScrollTimerRef.current = null;
      }, 120);
    } else {
      navigate(path);
    }
    if (window.innerWidth < 640) {
      setIsMinimized(true);
    }
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void sendMessage(inputValue);
  };

  const shouldHideFloatingControls =
    (isOpen && !isMinimized) || isCartDrawerOpen || isSearchOpen;
  const isStarterOnly = messages.length === 1 && messages[0].id === 'welcome-msg';

  return (
    <>
      {/* Floating Concierge Launcher / Minimized Pill */}
      <AnimatePresence>
        {!shouldHideFloatingControls && (
          <motion.div
            initial={{ opacity: 0, y: 16, scale: 0.92 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.92 }}
            transition={{ duration: 0.24, ease: 'easeOut' }}
            className="fixed bottom-4 sm:bottom-6 right-3.5 sm:right-6 z-40"
          >
            <button
              type="button"
              onClick={() => {
                setIsOpen(true);
                setIsMinimized(false);
              }}
              aria-label={
                language === 'ur' ? 'نور بیوٹی اسسٹنٹ کھولیں' : 'Open Noor AI Beauty Consultant'
              }
              data-testid="assistant-launcher"
              className="group flex items-center gap-2.5 rounded-full bg-[#161214] text-white ps-2.5 pe-4 py-2 shadow-[0_16px_38px_rgba(22,18,20,0.34)] border border-[#E8C57B]/65 hover:bg-[#2E2528] hover:-translate-y-0.5 transition-all duration-200 cursor-pointer"
            >
              <span className="relative">
                <AssistantAvatar size="md" />
                <span className="absolute -top-0.5 -end-0.5 w-2.5 h-2.5 rounded-full bg-[#10B981] ring-2 ring-[#161214]" />
              </span>
              <div className="text-start leading-tight">
                <div className="flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-white">
                  <span>
                    {isMinimized
                      ? language === 'ur'
                        ? 'گفتگو جاری رکھیں'
                        : 'Resume Beauty Chat'
                      : language === 'ur'
                      ? 'نور بیوٹی اسسٹنٹ'
                      : 'Ask Noor · AI Beauty'}
                  </span>
                </div>
                <p className="text-[10px] sm:text-[11px] font-medium text-[#E8C57B] whitespace-nowrap">
                  {language === 'ur'
                    ? 'شیڈز، اسکن کیئر اور روٹین'
                    : 'Skin, Shades & Routine Guide'}
                </p>
              </div>
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Mobile Backdrop */}
      <AnimatePresence>
        {isOpen && !isMinimized && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 bg-[#161214]/40 backdrop-blur-[2px] z-40 sm:hidden"
            onClick={() => setIsMinimized(true)}
            aria-hidden="true"
          />
        )}
      </AnimatePresence>

      {/* Main Responsive Chat Window */}
      <AnimatePresence>
        {isOpen && !isMinimized && (
          <motion.section
            role="dialog"
            aria-modal="true"
            aria-label={language === 'ur' ? 'نور اے آئی بیوٹی اسسٹنٹ' : 'Noor AI Beauty Assistant'}
            dir={isRtl ? 'rtl' : 'ltr'}
            data-testid="assistant-window"
            initial={{ opacity: 0, y: 24, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.95 }}
            transition={{ type: 'spring', stiffness: 320, damping: 28 }}
            className="fixed z-50 inset-x-2.5 bottom-2.5 top-12 max-h-[calc(100dvh-3.75rem)] sm:inset-auto sm:bottom-6 sm:right-6 sm:w-[436px] sm:h-[min(670px,calc(100dvh-3rem))] bg-[#FAF7F2] rounded-3xl shadow-[0_24px_65px_rgba(22,18,20,0.36)] border border-[#D4CFC7] flex flex-col overflow-hidden"
          >
            {/* Header */}
            <header className="bg-[#161214] text-white px-4 py-3 flex items-center justify-between gap-2 shrink-0 border-b border-[#E8C57B]/35">
              <div className="flex items-center gap-2.5 min-w-0">
                <AssistantAvatar size="md" />
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <h2 className="font-display text-sm sm:text-base font-semibold text-white truncate">
                      {language === 'ur' ? 'نور · بیوٹی کنسلٹنٹ' : "Noor · noore'beauty"}
                    </h2>
                    <span className="w-2 h-2 rounded-full bg-[#10B981] shrink-0" />
                  </div>
                  <p className="text-[10px] sm:text-[11px] text-[#E8C57B] truncate">
                    {language === 'ur'
                      ? 'ورچوئل بیوٹی ایڈوائزر · EN / اردو / Roman Urdu'
                      : 'AI Beauty Consultant · EN / اردو / Roman Urdu'}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => setShowQuickMenu((v) => !v)}
                  aria-label={language === 'ur' ? 'فوری مینو' : 'Toggle quick actions'}
                  title={language === 'ur' ? 'فوری مدد' : 'Quick Actions'}
                  className={`px-2 py-1.5 rounded-full text-[10px] font-semibold transition-colors cursor-pointer ${
                    showQuickMenu
                      ? 'bg-[#7A233E] text-white'
                      : 'text-[#E8C57B] hover:bg-white/10'
                  }`}
                >
                  {language === 'ur' ? 'مینو' : 'Menu'}
                </button>
                <button
                  type="button"
                  onClick={handleResetChat}
                  aria-label={language === 'ur' ? 'نئی گفتگو' : 'New conversation'}
                  title={language === 'ur' ? 'نئی گفتگو' : 'New chat'}
                  className="p-2 rounded-full text-white/80 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setIsMinimized(true)}
                  aria-label={language === 'ur' ? 'کم از کم کریں' : 'Minimize assistant'}
                  title={language === 'ur' ? 'منیمائز کریں' : 'Minimize'}
                  className="p-2 rounded-full text-white/80 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setIsMinimized(false);
                    setIsOpen(false);
                  }}
                  aria-label={language === 'ur' ? 'چیٹ بند کریں' : 'Close assistant'}
                  title={language === 'ur' ? 'بند کریں' : 'Close'}
                  className="p-2 rounded-full text-white/80 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </header>

            {/* Optional Expandable 8-Button Quick Actions Drawer */}
            <AnimatePresence>
              {showQuickMenu && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  className="bg-white border-b border-[#D4CFC7] px-3 py-2.5 overflow-hidden shrink-0"
                >
                  <p className="text-[10px] font-bold uppercase tracking-wider text-[#7A233E] mb-2">
                    {language === 'ur' ? 'فوری بیوٹی سروسز' : 'Quick Beauty Services'}
                  </p>
                  <div className="grid grid-cols-2 gap-1.5">
                    {QUICK_ACTIONS.map((qa) => (
                      <button
                        key={qa.id}
                        type="button"
                        disabled={isLoading}
                        onClick={() => void sendMessage(qa.prompt[language])}
                        className="flex items-center gap-1.5 rounded-xl border border-[#E0DCD3] bg-[#FAF7F2] px-2.5 py-2 text-start text-[11px] font-semibold text-[#161214] hover:border-[#7A233E] hover:bg-[#F6ECF0] transition-colors cursor-pointer disabled:opacity-50"
                      >
                        <QuickActionIcon type={qa.icon} />
                        <span className="truncate">{qa.label[language]}</span>
                      </button>
                    ))}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Messages Viewport */}
            <div className="flex-1 overflow-y-auto px-3 sm:px-4 py-3.5 space-y-3.5">
              {messages.map((msg) => {
                const isUser = msg.role === 'user';
                const visibleText =
                  msg.id === revealedMessageId ? msg.text.slice(0, revealedLength) : msg.text;
                const confirmState = confirmStateMap[msg.id];

                return (
                  <div
                    key={msg.id}
                    className={`flex gap-2 ${isUser ? 'justify-end' : 'justify-start items-end'}`}
                  >
                    {!isUser && <AssistantAvatar size="sm" />}

                    <div className={`max-w-[89%] min-w-0 space-y-2 ${isUser ? 'items-end' : 'items-start'}`}>
                      {/* Error Card vs Text Bubble */}
                      {msg.isError ? (
                        <div className="rounded-2xl bg-white border border-[#B91C1C]/35 p-3 text-xs text-[#161214] shadow-xs space-y-2.5">
                          <div className="flex items-start gap-2 text-[#B91C1C]">
                            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                            <p className="font-medium leading-relaxed">{msg.text}</p>
                          </div>
                          <div className="flex flex-wrap items-center gap-2">
                            {msg.retryPrompt && (
                              <button
                                type="button"
                                onClick={() => void sendMessage(msg.retryPrompt!)}
                                className="rounded-lg bg-[#7A233E] text-white px-3 py-1.5 text-[11px] font-semibold hover:bg-[#5D1930] transition-colors cursor-pointer"
                              >
                                {language === 'ur' ? 'دوبارہ کوشش کریں' : 'Retry'}
                              </button>
                            )}
                            <a
                              href="https://wa.me/923322127629"
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 rounded-lg border border-[#161214] px-3 py-1.5 text-[11px] font-semibold text-[#161214] hover:bg-[#F6ECF0] transition-colors"
                            >
                              <MessageCircle className="w-3.5 h-3.5 text-[#15803D]" />
                              <span>WhatsApp Tahreem</span>
                            </a>
                          </div>
                        </div>
                      ) : (
                        <div
                          className={`px-3.5 py-2.5 rounded-2xl text-xs sm:text-[13px] leading-relaxed shadow-xs ${
                            isUser
                              ? 'bg-[#7A233E] text-white rounded-se-xs font-medium'
                              : 'bg-white text-[#161214] border border-[#D4CFC7] rounded-ss-xs'
                          }`}
                        >
                          {isUser ? msg.text : renderFormattedText(visibleText)}
                        </div>
                      )}

                      {/* All 8 Functional Quick Action Buttons shown cleanly on initial welcome */}
                      {msg.id === 'welcome-msg' && isStarterOnly && (
                        <div className="rounded-2xl bg-white border border-[#E0DCD3] p-2.5 shadow-xs space-y-2">
                          <p className="text-[10px] font-bold uppercase tracking-wider text-[#7A233E] px-0.5">
                            {language === 'ur'
                              ? 'کیسے شروع کریں؟ ایک آپشن منتخب کریں:'
                              : 'How can I assist you first?'}
                          </p>
                          <div className="grid grid-cols-2 gap-1.5">
                            {QUICK_ACTIONS.map((qa) => (
                              <button
                                key={qa.id}
                                type="button"
                                disabled={isLoading}
                                onClick={() => void sendMessage(qa.prompt[language])}
                                className="flex items-center gap-1.5 rounded-xl border border-[#E0DCD3] bg-[#FAF7F2] px-2.5 py-2 text-start text-[11px] font-semibold text-[#161214] hover:border-[#7A233E] hover:bg-[#F6ECF0] active:scale-[0.99] transition-all cursor-pointer disabled:opacity-50"
                              >
                                <QuickActionIcon type={qa.icon} />
                                <span className="truncate">{qa.label[language]}</span>
                              </button>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Executed Action Badges */}
                      {msg.actionBadges && msg.actionBadges.length > 0 && (
                        <div className="flex flex-wrap gap-1.5">
                          {msg.actionBadges.map((badge, bIdx) => (
                            <span
                              key={`${msg.id}-b-${bIdx}`}
                              className="inline-flex items-center gap-1 rounded-lg bg-[#F6ECF0] border border-[#7A233E]/25 px-2 py-0.5 text-[10px] font-bold text-[#7A233E]"
                            >
                              <Check className="w-2.5 h-2.5" />
                              <span>{badge}</span>
                            </span>
                          ))}
                        </div>
                      )}

                      {/* Interactive Skin Type / Skin Tone Assessment Prompt */}
                      {msg.interactivePrompt && (
                        <div className="rounded-2xl bg-white border border-[#C9A45C]/65 p-3 shadow-xs space-y-2">
                          <p className="text-[11px] font-bold text-[#161214]">
                            {msg.interactivePrompt.type === 'skin_type'
                              ? language === 'ur'
                                ? 'اپنی جلد کی قسم منتخب کریں:'
                                : 'Select your Skin Type:'
                              : language === 'ur'
                              ? 'اپنی جلد کی رنگت منتخب کریں (تاکہ صحیح شیڈ مل سکے):'
                              : 'Select your Skin Tone (so I match exact shades):'}
                          </p>

                          {msg.interactivePrompt.type === 'skin_type' ? (
                            <div className="flex flex-wrap gap-1.5">
                              {SKIN_TYPE_CHOICES.map((st) => (
                                <button
                                  key={st.id}
                                  type="button"
                                  disabled={isLoading}
                                  onClick={() =>
                                    void sendMessage(
                                      language === 'ur'
                                        ? `میری جلد ${st.label.ur} ہے، میرے لیے بہترین پروڈکٹس اور روٹین بتائیں۔`
                                        : `My skin type is ${st.label.en}. Please suggest suitable skincare products and a routine.`
                                    )
                                  }
                                  className="rounded-xl border border-[#D4CFC7] bg-[#FAF7F2] px-2.5 py-1.5 text-[11px] font-semibold text-[#161214] hover:border-[#7A233E] hover:bg-[#F6ECF0] transition-colors cursor-pointer"
                                >
                                  {st.label[language]}
                                </button>
                              ))}
                            </div>
                          ) : (
                            <div className="grid grid-cols-2 gap-1.5">
                              {SKIN_TONE_CHOICES.map((tone) => (
                                <button
                                  key={tone.id}
                                  type="button"
                                  disabled={isLoading}
                                  onClick={() =>
                                    void sendMessage(
                                      language === 'ur'
                                        ? `میری جلد کی رنگت ${tone.label.ur} ہے، میرے لیے بہترین ${
                                            msg.interactivePrompt?.productTypeContext || 'لپ اسٹک'
                                          } شیڈز دکھائیں۔`
                                        : `My skin tone is ${tone.label.en}. Show me the best ${
                                            msg.interactivePrompt?.shadeFamilyContext || ''
                                          } ${
                                            msg.interactivePrompt?.productTypeContext || 'lipstick'
                                          } shades for my complexion.`.replace(/\s+/g, ' ')
                                    )
                                  }
                                  className="flex items-center gap-2 rounded-xl border border-[#D4CFC7] bg-[#FAF7F2] px-2.5 py-2 text-start text-[11px] font-semibold text-[#161214] hover:border-[#7A233E] hover:bg-[#F6ECF0] transition-colors cursor-pointer"
                                >
                                  <span
                                    className="w-4 h-4 rounded-full border border-[#161214]/25 shrink-0"
                                    style={{ backgroundColor: tone.swatch }}
                                  />
                                  <span className="truncate">{tone.label[language]}</span>
                                </button>
                              ))}
                            </div>
                          )}
                        </div>
                      )}

                      {/* Explicit Confirm Before Add-to-Cart Card */}
                      {msg.confirmCart && confirmState && (
                        <div className="rounded-2xl bg-white border-2 border-[#7A233E]/40 p-3 shadow-xs space-y-2.5">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[10px] font-bold uppercase tracking-wider text-[#7A233E]">
                              {confirmState.confirmed
                                ? language === 'ur'
                                  ? 'بیگ میں شامل ہو گیا ✓'
                                  : 'Confirmed & Added to Bag ✓'
                                : language === 'ur'
                                ? 'براہ کرم شیڈ اور مقدار کی تصدیق کریں'
                                : 'Confirm Product, Shade & Quantity'}
                            </span>
                            <span className="text-xs font-bold text-[#161214] tabular-nums">
                              {formatPrice(msg.confirmCart.product.price * confirmState.quantity)}
                            </span>
                          </div>

                          <div className="flex items-center gap-2.5">
                            <img
                              src={
                                msg.confirmCart.product.shades.find(
                                  (s) => s.id === confirmState.shadeId
                                )?.image || msg.confirmCart.product.image
                              }
                              alt={msg.confirmCart.product.name[language]}
                              className="w-12 h-12 rounded-xl object-cover border border-[#E0DCD3] shrink-0"
                            />
                            <div className="min-w-0 flex-1">
                              <p className="font-display text-xs font-semibold text-[#161214] truncate">
                                {msg.confirmCart.product.name[language]}
                              </p>
                              <div className="flex items-center gap-1.5 mt-1 flex-wrap">
                                {msg.confirmCart.product.shades.slice(0, 6).map((sh) => (
                                  <button
                                    key={sh.id}
                                    type="button"
                                    disabled={confirmState.confirmed}
                                    onClick={() =>
                                      setConfirmStateMap((prev) => ({
                                        ...prev,
                                        [msg.id]: { ...prev[msg.id], shadeId: sh.id },
                                      }))
                                    }
                                    title={sh.name[language]}
                                    className={`w-5 h-5 rounded-full border cursor-pointer ${
                                      confirmState.shadeId === sh.id
                                        ? 'ring-2 ring-[#7A233E] border-[#161214]'
                                        : 'border-[#161214]/25'
                                    }`}
                                    style={{ backgroundColor: sh.hex }}
                                  />
                                ))}
                                <span className="text-[10px] font-semibold text-[#524B4E]">
                                  {
                                    (
                                      msg.confirmCart.product.shades.find(
                                        (s) => s.id === confirmState.shadeId
                                      )?.name || msg.confirmCart.shadeName
                                    )[language]
                                  }
                                </span>
                              </div>
                            </div>
                          </div>

                          {!confirmState.confirmed && (
                            <div className="flex items-center gap-2">
                              <div className="inline-flex items-center rounded-xl border border-[#D4CFC7] bg-[#FAF7F2]">
                                <button
                                  type="button"
                                  onClick={() =>
                                    setConfirmStateMap((prev) => ({
                                      ...prev,
                                      [msg.id]: {
                                        ...prev[msg.id],
                                        quantity: Math.max(1, prev[msg.id].quantity - 1),
                                      },
                                    }))
                                  }
                                  className="p-1.5 cursor-pointer"
                                >
                                  <Minus className="w-3 h-3" />
                                </button>
                                <span className="px-2 text-xs font-bold tabular-nums">
                                  {confirmState.quantity}
                                </span>
                                <button
                                  type="button"
                                  onClick={() =>
                                    setConfirmStateMap((prev) => ({
                                      ...prev,
                                      [msg.id]: {
                                        ...prev[msg.id],
                                        quantity: Math.min(10, prev[msg.id].quantity + 1),
                                      },
                                    }))
                                  }
                                  className="p-1.5 cursor-pointer"
                                >
                                  <Plus className="w-3 h-3" />
                                </button>
                              </div>
                              <button
                                type="button"
                                onClick={() => {
                                  const selected =
                                    msg.confirmCart!.product.shades.find(
                                      (s) => s.id === confirmState.shadeId
                                    ) || {
                                      id: msg.confirmCart!.shadeId,
                                      name: msg.confirmCart!.shadeName,
                                      hex: msg.confirmCart!.shadeHex,
                                      finish: 'Satin',
                                      finishLabel: { en: 'Satin', ur: 'ساٹن' },
                                    };
                                  handleCardAddToCart(
                                    msg.confirmCart!.product,
                                    selected,
                                    confirmState.quantity
                                  );
                                  setConfirmStateMap((prev) => ({
                                    ...prev,
                                    [msg.id]: { ...prev[msg.id], confirmed: true },
                                  }));
                                }}
                                className="flex-1 rounded-xl bg-[#7A233E] text-white py-2 px-3 text-[11px] font-semibold hover:bg-[#5D1930] transition-colors cursor-pointer"
                              >
                                {language === 'ur' ? 'تصدیق کریں اور بیگ میں ڈالیں' : 'Confirm & Add to Bag'}
                              </button>
                            </div>
                          )}
                        </div>
                      )}

                      {/* Side-by-Side Product Comparison Card */}
                      {msg.comparison && msg.comparison.length >= 2 && (
                        <div className="rounded-2xl bg-white border border-[#D4CFC7] p-3 shadow-xs space-y-2.5 overflow-x-auto">
                          <div className="flex items-center justify-between gap-2">
                            <p className="text-[10px] font-bold uppercase tracking-wider text-[#7A233E]">
                              {language === 'ur' ? 'پروڈکٹس کا موازنہ' : 'Side-by-Side Comparison'}
                            </p>
                          </div>
                          <div className="grid grid-cols-2 gap-2 min-w-0">
                            {msg.comparison.map((item) => (
                              <div
                                key={item.id}
                                className="rounded-xl bg-[#FAF7F2] border border-[#E0DCD3] p-2 space-y-1.5 text-[10px] min-w-0"
                              >
                                <img
                                  src={item.image}
                                  alt={item.name[language]}
                                  className="w-full h-20 object-cover rounded-lg border border-[#E0DCD3]"
                                />
                                <p className="font-display font-bold text-[11px] text-[#161214] line-clamp-2">
                                  {item.name[language]}
                                </p>
                                <p className="font-bold text-[#7A233E] tabular-nums">
                                  {formatPrice(item.price)} · {item.size}
                                </p>
                                <p className="text-[#524B4E] line-clamp-2">
                                  <strong className="text-[#161214]">
                                    {language === 'ur' ? 'فوائد: ' : 'Benefits: '}
                                  </strong>
                                  {item.benefits[language]}
                                </p>
                                <p className="text-[#524B4E] line-clamp-2">
                                  <strong className="text-[#161214]">
                                    {language === 'ur' ? 'اجزاء: ' : 'Key Actives: '}
                                  </strong>
                                  {item.ingredients[language]}
                                </p>
                                <p className="text-[#524B4E] capitalize">
                                  <strong className="text-[#161214]">
                                    {language === 'ur' ? 'جلد: ' : 'Skin: '}
                                  </strong>
                                  {item.allSkinTypesSuitable
                                    ? language === 'ur'
                                      ? 'تمام اقسام'
                                      : 'All Types'
                                    : item.skinTypes.join(', ')}
                                </p>
                                <div className="flex flex-wrap gap-1 pt-0.5">
                                  {item.shades.slice(0, 5).map((sh) => (
                                    <span
                                      key={sh.id}
                                      title={sh.name[language]}
                                      className="w-3.5 h-3.5 rounded-full border border-[#161214]/25"
                                      style={{ backgroundColor: sh.hex }}
                                    />
                                  ))}
                                </div>
                                <div className="flex gap-1 pt-1">
                                  <button
                                    type="button"
                                    onClick={() => handleNavigateTarget(`/product/${item.slug}`)}
                                    className="flex-1 rounded-lg border border-[#161214] bg-white py-1 text-[10px] font-semibold text-[#161214] cursor-pointer"
                                  >
                                    {language === 'ur' ? 'دیکھیں' : 'View'}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      addToCart(item.id, item.shades[0]?.id, 1, false);
                                      showToast(
                                        language === 'ur'
                                          ? `${item.name.ur} بیگ میں شامل ہو گیا`
                                          : `${item.name.en} added to your bag`
                                      );
                                    }}
                                    className="flex-1 rounded-lg bg-[#7A233E] py-1 text-[10px] font-semibold text-white cursor-pointer"
                                  >
                                    {language === 'ur' ? 'شامل کریں' : 'Add'}
                                  </button>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Personalized Morning & Night Skincare Routine Builder Card */}
                      {msg.routine && (
                        <div className="rounded-2xl bg-white border border-[#C9A45C]/65 p-3 shadow-xs space-y-3">
                          <div className="flex items-center justify-between gap-2">
                            <div>
                              <p className="text-[10px] font-bold uppercase tracking-wider text-[#7A233E]">
                                {language === 'ur'
                                  ? 'ذاتی اسکن کیئر روٹین'
                                  : `Personalized ${msg.routine.skinType.toUpperCase()} Routine`}
                              </p>
                              <p className="text-[11px] font-semibold text-[#161214]">
                                {language === 'ur'
                                  ? `مجموعی قیمت: ${formatPrice(msg.routine.totalPrice)}`
                                  : `Complete Kit Estimate: ${formatPrice(msg.routine.totalPrice)}`}
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() => handleAddRoutineToCart(msg.routine!)}
                              className="rounded-xl bg-[#7A233E] text-white px-2.5 py-1.5 text-[10px] font-semibold hover:bg-[#5D1930] transition-colors cursor-pointer shrink-0"
                            >
                              {language === 'ur' ? 'مکمل روٹین شامل کریں' : 'Add Full Routine'}
                            </button>
                          </div>

                          {msg.routine.morningSteps.length > 0 && (
                            <div className="space-y-1.5">
                              <p className="inline-flex items-center gap-1 text-[11px] font-bold text-[#161214]">
                                <Sun className="w-3.5 h-3.5 text-[#C9A45C]" />
                                <span>{language === 'ur' ? 'صبح کا روٹین' : 'Morning Routine'}</span>
                              </p>
                              {msg.routine.morningSteps.map((st) => (
                                <div
                                  key={`am-${st.stepNumber}-${st.product.id}`}
                                  className="flex gap-2 items-start rounded-xl bg-[#FAF7F2] border border-[#E0DCD3] p-2"
                                >
                                  <img
                                    src={st.product.image}
                                    alt={st.product.name[language]}
                                    className="w-11 h-11 rounded-lg object-cover shrink-0 border border-[#E0DCD3]"
                                  />
                                  <div className="min-w-0 flex-1">
                                    <p className="text-[10px] font-bold text-[#7A233E]">
                                      {st.roleLabel[language]}
                                    </p>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        handleNavigateTarget(`/product/${st.product.slug}`)
                                      }
                                      className="text-start font-display text-[11px] font-semibold text-[#161214] hover:text-[#7A233E] line-clamp-1 cursor-pointer"
                                    >
                                      {st.product.name[language]}
                                    </button>
                                    <p className="text-[10px] text-[#524B4E] line-clamp-2 mt-0.5">
                                      {st.whenAndHow[language]}
                                    </p>
                                    <p className="text-[10px] font-bold text-[#161214] mt-0.5 tabular-nums">
                                      {formatPrice(st.product.price)}
                                    </p>
                                  </div>
                                </div>
                              ))}
                            </div>
                          )}

                          {msg.routine.nightSteps.length > 0 && (
                            <div className="space-y-1.5">
                              <p className="inline-flex items-center gap-1 text-[11px] font-bold text-[#161214]">
                                <Moon className="w-3.5 h-3.5 text-[#7A233E]" />
                                <span>{language === 'ur' ? 'رات کا روٹین' : 'Night Routine'}</span>
                              </p>
                              {msg.routine.nightSteps.map((st) => (
                                <div
                                  key={`pm-${st.stepNumber}-${st.product.id}`}
                                  className="flex gap-2 items-start rounded-xl bg-[#FAF7F2] border border-[#E0DCD3] p-2"
                                >
                                  <img
                                    src={st.product.image}
                                    alt={st.product.name[language]}
                                    className="w-11 h-11 rounded-lg object-cover shrink-0 border border-[#E0DCD3]"
                                  />
                                  <div className="min-w-0 flex-1">
                                    <p className="text-[10px] font-bold text-[#7A233E]">
                                      {st.roleLabel[language]}
                                    </p>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        handleNavigateTarget(`/product/${st.product.slug}`)
                                      }
                                      className="text-start font-display text-[11px] font-semibold text-[#161214] hover:text-[#7A233E] line-clamp-1 cursor-pointer"
                                    >
                                      {st.product.name[language]}
                                    </button>
                                    <p className="text-[10px] text-[#524B4E] line-clamp-2 mt-0.5">
                                      {st.whenAndHow[language]}
                                    </p>
                                    <p className="text-[10px] font-bold text-[#161214] mt-0.5 tabular-nums">
                                      {formatPrice(st.product.price)}
                                    </p>
                                  </div>
                                </div>
                              ))}
                            </div>
                          )}

                          {msg.routine.sensitiveNote && (
                            <p className="text-[10px] text-[#7A233E] bg-[#F6ECF0] rounded-lg px-2.5 py-1.5 font-medium">
                              {msg.routine.sensitiveNote[language]}
                            </p>
                          )}
                        </div>
                      )}

                      {/* Live Interactive In-Chat Shopping Bag View */}
                      {msg.showBagWidget && (
                        <div className="rounded-2xl bg-white border border-[#D4CFC7] p-3 shadow-xs space-y-2.5">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[11px] font-bold text-[#161214]">
                              {language === 'ur' ? 'آپ کا لائیو شاپنگ بیگ' : 'Your Live Shopping Bag'}
                            </span>
                            <span className="text-xs font-bold text-[#7A233E] tabular-nums">
                              {formatPrice(total)}
                            </span>
                          </div>

                          {detailedCart.length === 0 ? (
                            <p className="text-[11px] text-[#524B4E]">
                              {language === 'ur'
                                ? 'آپ کا بیگ فی الحال خالی ہے۔'
                                : 'Your shopping bag is currently empty.'}
                            </p>
                          ) : (
                            <div className="space-y-2">
                              {detailedCart.map((entry) => (
                                <div
                                  key={`${entry.product.id}-${entry.shade.id}`}
                                  className="flex items-center gap-2 rounded-xl bg-[#FAF7F2] border border-[#E0DCD3] p-2"
                                >
                                  <img
                                    src={entry.shade.image || entry.product.images[0]}
                                    alt={entry.product.name[language]}
                                    className="w-10 h-10 rounded-lg object-cover shrink-0"
                                  />
                                  <div className="min-w-0 flex-1">
                                    <p className="text-[11px] font-semibold text-[#161214] truncate">
                                      {entry.product.name[language]}
                                    </p>
                                    <p className="text-[10px] text-[#524B4E] truncate">
                                      {entry.shade.name[language]} ·{' '}
                                      {formatPrice(entry.product.price)}
                                    </p>
                                  </div>
                                  <div className="flex items-center gap-1 shrink-0">
                                    <button
                                      type="button"
                                      onClick={() =>
                                        entry.quantity <= 1
                                          ? removeFromCart(entry.product.id, entry.shade.id)
                                          : updateQuantity(
                                              entry.product.id,
                                              entry.shade.id,
                                              entry.quantity - 1
                                            )
                                      }
                                      aria-label={
                                        entry.quantity <= 1
                                          ? language === 'ur'
                                            ? 'ہٹائیں'
                                            : 'Remove'
                                          : language === 'ur'
                                            ? 'تعداد کم کریں'
                                            : 'Decrease quantity'
                                      }
                                      className="p-1.5 rounded-md border border-[#D4CFC7] bg-white cursor-pointer"
                                    >
                                      {entry.quantity <= 1 ? (
                                        <Trash2 className="w-3 h-3 text-[#B91C1C]" />
                                      ) : (
                                        <Minus className="w-3 h-3" />
                                      )}
                                    </button>
                                    <span className="text-[11px] font-bold px-1 tabular-nums">
                                      {entry.quantity}
                                    </span>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        updateQuantity(
                                          entry.product.id,
                                          entry.shade.id,
                                          Math.min(99, entry.quantity + 1)
                                        )
                                      }
                                      aria-label={language === 'ur' ? 'تعداد بڑھائیں' : 'Increase quantity'}
                                      className="p-1 rounded-md border border-[#D4CFC7] bg-white cursor-pointer"
                                    >
                                      <Plus className="w-3 h-3" />
                                    </button>
                                  </div>
                                </div>
                              ))}

                              <div className="flex gap-1.5 pt-1">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setIsMinimized(true);
                                    openCartDrawer();
                                  }}
                                  className="flex-1 rounded-xl border border-[#161214] py-1.5 text-[11px] font-semibold text-[#161214] cursor-pointer"
                                >
                                  {language === 'ur' ? 'بیگ کھولیں' : 'Open Bag'}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleNavigateTarget('/checkout')}
                                  className="flex-1 rounded-xl bg-[#7A233E] text-white py-1.5 text-[11px] font-semibold cursor-pointer"
                                >
                                  {language === 'ur' ? 'چیک آؤٹ' : 'Checkout'}
                                </button>
                              </div>
                            </div>
                          )}
                        </div>
                      )}

                      {/* Rich Recommended Product Cards */}
                      {msg.products && msg.products.length > 0 && (
                        <div className="space-y-2.5 pt-0.5">
                          {msg.products.map((card) => (
                            <ProductCardWidget
                              key={`${msg.id}-${card.id}`}
                              card={card}
                              language={language}
                              formatPrice={formatPrice}
                              isWishlisted={isInWishlist(card.id)}
                              onToggleWishlist={(id) => {
                                const wasSaved = isInWishlist(id);
                                toggleWishlist(id);
                                showToast(
                                  wasSaved
                                    ? language === 'ur'
                                      ? 'پسندیدہ فہرست سے ہٹا دیا گیا'
                                      : 'Removed from wishlist'
                                    : language === 'ur'
                                    ? 'پسندیدہ فہرست میں محفوظ ہو گیا'
                                    : 'Saved to your wishlist'
                                );
                              }}
                              onAddToCart={handleCardAddToCart}
                              onViewProduct={(slug) => handleNavigateTarget(`/product/${slug}`)}
                              onCompareShadesStudio={() =>
                                handleNavigateTarget('/#find-your-perfect-lip-shade')
                              }
                            />
                          ))}
                        </div>
                      )}

                      {/* WhatsApp Concierge Support Card */}
                      {msg.whatsappAction && (
                        <a
                          href={msg.whatsappAction.whatsappUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-center justify-between gap-2 rounded-2xl bg-[#161214] text-white px-3.5 py-2.5 text-xs font-semibold border border-[#E8C57B]/60 hover:bg-[#2E2528] transition-colors shadow-xs"
                        >
                          <span className="flex items-center gap-2 min-w-0">
                            <MessageCircle className="w-4 h-4 text-[#25D366] shrink-0" />
                            <span className="truncate">
                              {language === 'ur'
                                ? `تحریم سے واٹس ایپ سپورٹ (${msg.whatsappAction.displayPhone})`
                                : `Chat on WhatsApp · ${msg.whatsappAction.ownerName} (${msg.whatsappAction.displayPhone})`}
                            </span>
                          </span>
                          <ExternalLink className="w-3.5 h-3.5 text-[#E8C57B] shrink-0" />
                        </a>
                      )}
                    </div>
                  </div>
                );
              })}

              {/* Typing Animation */}
              {isLoading && (
                <div className="flex gap-2 items-end">
                  <AssistantAvatar size="sm" />
                  <div className="px-3.5 py-2.5 rounded-2xl rounded-ss-xs bg-white border border-[#D4CFC7] shadow-xs flex items-center gap-2">
                    <span className="flex items-center gap-1">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#7A233E] animate-bounce [animation-delay:-0.25s]" />
                      <span className="w-1.5 h-1.5 rounded-full bg-[#7A233E] animate-bounce [animation-delay:-0.12s]" />
                      <span className="w-1.5 h-1.5 rounded-full bg-[#7A233E] animate-bounce" />
                    </span>
                    <span className="text-[11px] font-medium text-[#524B4E]">
                      {language === 'ur' ? 'نور سوچ رہی ہے…' : 'Noor is curating…'}
                    </span>
                  </div>
                </div>
              )}

              <div ref={scrollEndRef} />
            </div>

            {/* Bottom Suggestion Bar + Input Composer */}
            <div className="bg-white border-t border-[#D4CFC7] px-3 sm:px-3.5 pt-2.5 pb-3 space-y-2 shrink-0">
              {quickReplies.length > 0 && (
                <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 no-scrollbar">
                  {quickReplies.map((chip, idx) => (
                    <button
                      key={`${idx}-${chip}`}
                      type="button"
                      disabled={isLoading}
                      onClick={() => void sendMessage(chip)}
                      className="shrink-0 rounded-xl border border-[#C7C0B6] bg-[#FAF7F2] px-2.5 py-1.5 text-[11px] font-semibold text-[#161214] hover:border-[#7A233E] hover:bg-[#F6ECF0] hover:text-[#7A233E] transition-colors cursor-pointer disabled:opacity-50"
                    >
                      {chip}
                    </button>
                  ))}
                </div>
              )}

              <form onSubmit={handleFormSubmit} className="flex items-center gap-2">
                <input
                  ref={inputRef}
                  type="text"
                  maxLength={2000}
                  value={inputValue}
                  onChange={(e) => setInputValue(e.target.value)}
                  disabled={isLoading}
                  placeholder={
                    language === 'ur'
                      ? 'اردو، رومن اردو یا انگریزی میں سوال پوچھیں...'
                      : 'Ask in English, Urdu, or Roman Urdu...'
                  }
                  aria-label={language === 'ur' ? 'نور سے سوال لکھیں' : 'Message Noor assistant'}
                  className="flex-1 min-w-0 rounded-2xl border border-[#C7C0B6] bg-[#FAF7F2] px-3.5 py-2.5 text-base sm:text-xs text-[#161214] placeholder:text-[#524B4E] focus:outline-none focus:border-[#7A233E] disabled:opacity-60"
                />
                <button
                  type="submit"
                  disabled={isLoading || !inputValue.trim()}
                  aria-label={language === 'ur' ? 'پیغام بھیجیں' : 'Send message'}
                  className="w-10 h-10 rounded-2xl bg-[#7A233E] text-white flex items-center justify-center shrink-0 hover:bg-[#5D1930] transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
                >
                  <Send className={`w-4 h-4 ${isRtl ? '-scale-x-100' : ''}`} />
                </button>
              </form>
            </div>
          </motion.section>
        )}
      </AnimatePresence>
    </>
  );
};
