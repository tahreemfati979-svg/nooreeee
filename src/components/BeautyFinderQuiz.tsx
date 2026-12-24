import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Check, RotateCcw, Sparkles } from 'lucide-react';
import { IMAGES } from '../data/products';
import { useCatalog } from '../context/CatalogContext';
import { useLanguage } from '../context/LanguageContext';
import { useStore } from '../context/StoreContext';
import { Product } from '../types';
import { getResponsiveSrcSet, getSmallImageUrl } from '../utils/imageUtils';

interface QuizOption {
  id: string;
  label: { en: string; ur: string };
  hint: { en: string; ur: string };
  image?: string;
  swatch?: string;
}

interface QuizStep {
  key: 'skinType' | 'concern' | 'look' | 'finish' | 'productFocus';
  title: { en: string; ur: string };
  subtitle: { en: string; ur: string };
  options: QuizOption[];
}

const QUIZ_STEPS: QuizStep[] = [
  {
    key: 'skinType',
    title: { en: 'What best describes your skin type?', ur: 'آپ کی جلد کی نوعیت کیا ہے؟' },
    subtitle: {
      en: 'Step 1 of 5 · Helps us match textures and botanical actives.',
      ur: 'مرحلہ ۱ از ۵ · درست ساخت اور اجزاء کے انتخاب کے لیے۔',
    },
    options: [
      {
        id: 'dry',
        label: { en: 'Dry & Dehydrated', ur: 'خشک اور نمی کی کمی' },
        hint: { en: 'Craves ceramides & rose oil cushion', ur: 'سیرامائیڈ اور گہری نمی درکار' },
        image: IMAGES.moisturizer,
      },
      {
        id: 'oily',
        label: { en: 'Oily & T-Zone Shine', ur: 'آئلی اور چمکدار ٹی زون' },
        hint: { en: 'Prefers weightless breathable fluids', ur: 'ہلکے اور غیر چکنے فارمولے' },
        image: IMAGES.roseClayMask,
      },
      {
        id: 'combination',
        label: { en: 'Combination & Balanced', ur: 'کمبینیشن اور متوازن' },
        hint: { en: 'Balanced pH mists & serum foundations', ur: 'متوازن ٹونر اور سیرم فاؤنڈیشن' },
        image: IMAGES.roseMistToner,
      },
      {
        id: 'sensitive',
        label: { en: 'Sensitive & Reactive', ur: 'حساس اور نازک جلد' },
        hint: { en: 'Oat milk, chamomile & centella calm', ur: 'اوٹ ملک، کیمومائل اور سینٹیلا' },
        image: IMAGES.silkCleanser,
      },
    ],
  },
  {
    key: 'concern',
    title: { en: 'What is your primary beauty goal?', ur: 'آپ کی بنیادی ترجیح کیا ہے؟' },
    subtitle: {
      en: 'Step 2 of 5 · Tailors active serums, sun care, or pigments.',
      ur: 'مرحلہ ۲ از ۵ · آپ کی ضرورت کے مطابق خاص فارمولوں کا انتخاب۔',
    },
    options: [
      {
        id: 'glow',
        label: { en: 'Lit-From-Within Glass Glow', ur: 'شیشے جیسی قدرتی دمک' },
        hint: { en: 'Vitamin C, saffron & pearl luminizers', ur: 'وٹامن سی، زعفران اور پرل گلو' },
        image: IMAGES.serum,
      },
      {
        id: 'hydration',
        label: { en: 'Plump Barrier Hydration', ur: 'بھرپور نمی اور نرم جلد' },
        hint: { en: '5× ceramides & hydrogel masks', ur: 'سیرامائیڈز اور ہائیڈروجیل ماسک' },
        image: IMAGES.sheetMask,
      },
      {
        id: 'even-tone',
        label: { en: 'Blurred Pores & UV Shield', ur: 'ہموار رنگت اور دھوپ سے تحفظ' },
        hint: { en: 'Zero-cast SPF & crease-proof concealer', ur: 'بغیر سفید نشان سن اسکرین اور کنسیلر' },
        image: IMAGES.sunscreen,
      },
      {
        id: 'longwear',
        label: { en: 'All-Day Rich Matte & Hold', ur: 'دیرپا رنگ اور مخملی میٹ' },
        hint: { en: 'Cashmere mattes & waterproof liner', ur: 'مخملی لپ اسٹک اور واٹر پروف آئی لائنر' },
        image: IMAGES.lipstick,
      },
    ],
  },
  {
    key: 'look',
    title: { en: 'Choose your signature beauty aesthetic', ur: 'اپنا پسندیدہ میک اپ انداز منتخب کریں' },
    subtitle: {
      en: 'Step 3 of 5 · Defines your palette & mood.',
      ur: 'مرحلہ ۳ از ۵ · آپ کے مزاج اور موقع کے مطابق۔',
    },
    options: [
      {
        id: 'natural',
        label: { en: 'Effortless Skin-First', ur: 'قدرتی اور سادہ نکھار' },
        hint: { en: 'Sheer tints, dewy serum & lip oil', ur: 'ہلکا ٹنٹ، سیرم اور لپ آئل' },
        image: IMAGES.heroCampaignPortrait,
      },
      {
        id: 'romantic',
        label: { en: 'Soft Rose & Editorial Velvet', ur: 'نرم گلابی اور مخملی انداز' },
        hint: { en: 'Petal blush, rosewood lips & mist', ur: 'پیٹل بلش، روز ووڈ لپ اسٹک' },
        image: IMAGES.nooreEditEditorial,
      },
      {
        id: 'glam',
        label: { en: '24K Champagne & Festive Glam', ur: 'شیمپین گولڈ اور تہوار گلیم' },
        hint: { en: 'Bridal gold foils & dramatic lashes', ur: 'برائیڈل گولڈ آئی شیڈو اور مسکارا' },
        image: IMAGES.eyeshadowChampagne,
      },
    ],
  },
  {
    key: 'finish',
    title: { en: 'Which finish do you love wearing most?', ur: 'آپ کو کس طرح کی فنش سب سے زیادہ پسند ہے؟' },
    subtitle: {
      en: 'Step 4 of 5 · Selects pigments and skin finish.',
      ur: 'مرحلہ ۴ از ۵ · میٹ، قدرتی یا چمکدار فنش کا انتخاب۔',
    },
    options: [
      {
        id: 'matte',
        label: { en: 'Velvet Matte', ur: 'ویلوٹ میٹ' },
        hint: { en: 'Blurred, cushioned, non-drying matte', ur: 'نرم اور دیرپا میٹ فنش' },
        swatch: '#9E343B',
      },
      {
        id: 'natural',
        label: { en: 'Second-Skin Natural', ur: 'قدرتی ریشمی فنش' },
        hint: { en: 'Breathable satin that feels weightless', ur: 'ہلکا ساٹن قدرتی احساس' },
        swatch: '#C99E7B',
      },
      {
        id: 'glowy',
        label: { en: 'Dewy Luminous Glow', ur: 'ڈیوئی چمکدار گلو' },
        hint: { en: 'Honey glass-skin radiance', ur: 'شیشے جیسی دمکتی چمک' },
        swatch: '#E4B8A4',
      },
    ],
  },
  {
    key: 'productFocus',
    title: { en: 'What are you shopping for today?', ur: 'آج آپ کیا تلاش کر رہی ہیں؟' },
    subtitle: {
      en: 'Step 5 of 5 · Curates your personalized Noore trio.',
      ur: 'مرحلہ ۵ از ۵ · آپ کے لیے خاص تین مصنوعات کا انتخاب۔',
    },
    options: [
      {
        id: 'skincare',
        label: { en: 'Botanical Skincare Ritual', ur: 'اسکن کیئر روٹین' },
        hint: { en: 'Cleansers, serums, creams & SPF', ur: 'کلینزر، سیرم، کریم اور سن اسکرین' },
        image: IMAGES.editorialRitual,
      },
      {
        id: 'lips-cheeks',
        label: { en: 'Lips & Cheeks Color', ur: 'لپ اسٹک اور بلش' },
        hint: { en: 'Matte lipsticks, lip oils & blush duos', ur: 'میٹ لپ اسٹک، لپ آئل اور بلش' },
        image: IMAGES.lipstick,
      },
      {
        id: 'face-eyes',
        label: { en: 'Complexion & Eye Artistry', ur: 'فیس اور آئی میک اپ' },
        hint: { en: 'Serum foundation, palettes & mascara', ur: 'فاؤنڈیشن، پیلیٹ اور مسکارا' },
        image: IMAGES.eyeshadow,
      },
      {
        id: 'masks-tools',
        label: { en: 'Masks, Mists & Beauty Tools', ur: 'ماسک، مسٹ اور بیوٹی ٹولز' },
        hint: { en: 'Hydrogel masks, rose mist & Gua Sha', ur: 'ہائیڈروجیل ماسک، روز مسٹ اور گوا شا' },
        image: IMAGES.sheetMask,
      },
    ],
  },
];

function scoreQuizMatch(
  product: Product,
  answers: Record<string, string>
): number {
  let score = product.isBestSeller ? 1 : 0;
  const focus = answers.productFocus;
  const finish = answers.finish;
  const concern = answers.concern;
  const skinType = answers.skinType;
  const look = answers.look;

  if (focus === 'skincare' && product.parentGroup === 'skincare') score += 5;
  if (
    focus === 'lips-cheeks' &&
    ['lipsticks', 'lip-gloss-tints', 'lip-care', 'blush-highlighters', 'bronzers-contour'].includes(
      product.category
    )
  )
    score += 5;
  if (
    focus === 'face-eyes' &&
    [
      'foundations',
      'concealers',
      'bb-cc-creams',
      'primers',
      'setting-powders-sprays',
      'eyeshadow-palettes',
      'mascaras',
      'eyeliners',
    ].includes(product.category)
  )
    score += 5;
  if (
    focus === 'masks-tools' &&
    ['sheet-masks', 'eye-care', 'toners', 'beauty-accessories'].includes(product.category)
  )
    score += 6;

  if (finish === 'matte' && product.shades.some((s) => s.finish === 'Matte')) score += 3;
  if (finish === 'natural' && product.shades.some((s) => s.finish === 'Satin')) score += 3;
  if (finish === 'glowy' && product.shades.some((s) => s.finish === 'Dewy' || s.finish === 'Luminous'))
    score += 3;

  if (concern === 'glow' && ['ln-ser-01', 'ln-ser-02', 'ln-blh-02', 'ln-fnd-01', 'ln-sun-01'].includes(product.id))
    score += 3;
  if (concern === 'hydration' && ['ln-ser-03', 'ln-moi-01', 'ln-msk-01', 'ln-lip-04', 'ln-skn-03'].includes(product.id))
    score += 3;
  if (concern === 'even-tone' && ['ln-sun-01', 'ln-ser-04', 'ln-fnd-01', 'ln-fnd-02', 'ln-skn-02'].includes(product.id))
    score += 3;
  if (concern === 'longwear' && ['ln-lip-01', 'ln-lip-05', 'ln-set-01', 'ln-mkp-03', 'ln-mkp-02'].includes(product.id))
    score += 3;

  if (skinType === 'dry' && product.skinTypes.includes('dry')) score += 3;
  if (skinType === 'sensitive' && product.skinTypes.includes('sensitive')) score += 3;
  if (skinType === 'oily' && product.skinTypes.includes('oily')) score += 3;
  if (skinType === 'combination' && product.skinTypes.includes('combination')) score += 3;

  if (look === 'glam' && ['ln-eye-03', 'ln-eye-01', 'ln-blh-02', 'ln-lip-05', 'ln-brz-01'].includes(product.id))
    score += 2;
  if (look === 'romantic' && ['ln-lip-01', 'ln-blh-01', 'ln-blh-03', 'ln-msk-01'].includes(product.id))
    score += 2;
  if (look === 'natural' && ['ln-lip-02', 'ln-bbc-01', 'ln-sun-01', 'ln-ser-01'].includes(product.id))
    score += 2;

  return score;
}

export const BeautyFinderQuiz: React.FC = () => {
  const { products } = useCatalog();
  const { language, t, formatPrice } = useLanguage();
  const { addToCart, openQuickView, showToast } = useStore();
  const [stepIdx, setStepIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [showResults, setShowResults] = useState(false);

  const currentStep = QUIZ_STEPS[stepIdx];
  const progressPct = showResults ? 100 : Math.round(((stepIdx + 1) / QUIZ_STEPS.length) * 100);

  const recommended = useMemo(() => {
    if (!showResults) return [];
    return [...products]
      .sort((a, b) => scoreQuizMatch(b, answers) - scoreQuizMatch(a, answers))
      .slice(0, 3);
  }, [answers, products, showResults]);

  const handleSelectOption = (optionId: string) => {
    const nextAnswers = { ...answers, [currentStep.key]: optionId };
    setAnswers(nextAnswers);
    if (stepIdx < QUIZ_STEPS.length - 1) {
      setStepIdx(stepIdx + 1);
    } else {
      setShowResults(true);
    }
  };

  const resetQuiz = () => {
    setAnswers({});
    setStepIdx(0);
    setShowResults(false);
  };

  return (
    <section
      id="beauty-quiz"
      className="max-w-[1440px] mx-auto px-3 sm:px-6 lg:px-8 scroll-mt-24"
    >
      <div className="rounded-2xl sm:rounded-3xl bg-white border border-[#D4CFC7] shadow-[0_20px_50px_-22px_rgba(22,18,20,0.12)] overflow-hidden">
        {/* Quiz Top Banner */}
        <div className="bg-gradient-to-r from-[#FAF7F2] via-[#F6ECF0]/70 to-[#FAF7F2] px-5 sm:px-8 lg:px-10 py-6 border-b border-[#D4CFC7] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <p className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-[#7A233E]">
              <Sparkles className="w-3.5 h-3.5 text-[#C9A45C]" />
              <span>{t.nav.beautyQuiz}</span>
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#161214]">
              {language === 'ur'
                ? 'اپنا بہترین بیوٹی میچ تلاش کریں'
                : 'Find Your Perfect Beauty Match'}
            </h2>
          </div>

          <div className="flex items-center gap-3 w-full sm:w-56">
            <div className="flex-1 h-2 rounded-full bg-[#EAE7E0] overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#7A233E] to-[#C9A45C] transition-all duration-300 ease-out"
                style={{ width: `${progressPct}%` }}
              />
            </div>
            <span className="text-xs font-bold text-[#7A233E] tabular-nums shrink-0">
              {progressPct}%
            </span>
          </div>
        </div>

        {/* Quiz Body */}
        <div className="p-5 sm:p-8 lg:p-10">
            {!showResults ? (
              <div key={currentStep.key} className="space-y-6 transition-opacity duration-200">
                <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
                  <div className="space-y-1">
                    <h3 className="font-display text-xl sm:text-2xl font-semibold text-[#161214]">
                      {currentStep.title[language]}
                    </h3>
                    <p className="text-xs sm:text-sm text-[#524B4E]">
                      {currentStep.subtitle[language]}
                    </p>
                  </div>
                  {stepIdx > 0 && (
                    <button
                      type="button"
                      onClick={() => setStepIdx((i) => Math.max(0, i - 1))}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#7A233E] hover:text-[#161214] self-start sm:self-auto cursor-pointer"
                    >
                      <ArrowLeft className="w-3.5 h-3.5 rtl:rotate-180" />
                      <span>{language === 'ur' ? 'پچھلا قدم' : 'Back'}</span>
                    </button>
                  )}
                </div>

                <div
                  className={`grid gap-3 sm:gap-4 ${
                    currentStep.options.length === 3
                      ? 'grid-cols-1 sm:grid-cols-3'
                      : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4'
                  }`}
                >
                  {currentStep.options.map((opt) => {
                    const selected = answers[currentStep.key] === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => handleSelectOption(opt.id)}
                        className={`group rounded-2xl border p-3.5 sm:p-4 text-start active:scale-[0.98] transition-all duration-200 flex flex-col justify-between gap-3 cursor-pointer ${
                          selected
                            ? 'border-[#7A233E] bg-[#F6ECF0]/70 ring-1 ring-[#7A233E]'
                            : 'border-[#D4CFC7] bg-[#FAF7F2] hover:border-[#7A233E]/60 hover:bg-white'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-3 w-full">
                          {opt.image ? (
                            <div className="w-14 h-14 rounded-xl overflow-hidden bg-[#F0EEE9] border border-[#D4CFC7] shrink-0">
                              <img
                                src={getSmallImageUrl(opt.image)}
                                width={56}
                                height={56}
                                alt=""
                                loading="lazy"
                                decoding="async"
                                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                              />
                            </div>
                          ) : (
                            <span
                              className="w-12 h-12 rounded-full border border-[#161214]/20 shadow-xs shrink-0"
                              style={{ backgroundColor: opt.swatch || '#E4B8A4' }}
                            />
                          )}
                          <span
                            className={`w-5 h-5 rounded-full border flex items-center justify-center shrink-0 transition-colors ${
                              selected
                                ? 'bg-[#7A233E] border-[#7A233E] text-white'
                                : 'border-[#B8B1A7] bg-white'
                            }`}
                          >
                            {selected && <Check className="w-3 h-3" />}
                          </span>
                        </div>

                        <div className="space-y-1">
                          <p className="font-display text-sm sm:text-base font-bold text-[#161214] group-hover:text-[#7A233E] transition-colors">
                            {opt.label[language]}
                          </p>
                          <p className="text-xs text-[#524B4E] leading-snug">
                            {opt.hint[language]}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : (
              <div key="results" className="space-y-6 transition-opacity duration-300">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="space-y-1">
                    <p className="text-xs font-bold uppercase tracking-wider text-[#7A233E]">
                      {language === 'ur' ? 'آپ کے لیے منتخب تجاویز' : 'Your Bespoke Edit'}
                    </p>
                    <h3 className="font-display text-xl sm:text-2xl font-semibold text-[#161214]">
                      {language === 'ur'
                        ? 'آپ کی جلد اور انداز کے مطابق بہترین مصنوعات'
                        : 'Personalized Formulas Matched to Your Profile'}
                    </h3>
                  </div>

                  <button
                    type="button"
                    onClick={resetQuiz}
                    className="inline-flex items-center gap-1.5 rounded-full border border-[#161214] px-4 py-2 text-xs font-semibold text-[#161214] hover:bg-[#F6ECF0] self-start sm:self-auto cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>{language === 'ur' ? 'دوبارہ کوئز دیں' : 'Retake Quiz'}</span>
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5">
                  {recommended.map((item) => (
                    <div
                      key={item.id}
                      className="rounded-2xl border border-[#D4CFC7] bg-[#FAF7F2] overflow-hidden flex flex-col justify-between"
                    >
                      <div>
                        <button
                          type="button"
                          onClick={() => openQuickView(item.id)}
                          className="w-full aspect-[4/3] bg-[#F0EEE9] overflow-hidden block cursor-pointer"
                        >
                          <img
                            src={item.images[0]}
                            srcSet={getResponsiveSrcSet(item.images[0])}
                            sizes="(max-width: 768px) 92vw, 32vw"
                            width={760}
                            height={568}
                            alt={item.name[language]}
                            loading="lazy"
                            decoding="async"
                            className="w-full h-full object-cover hover:scale-105 transition-transform duration-300"
                          />
                        </button>
                        <div className="p-4 space-y-1.5">
                          <span className="text-[11px] font-bold text-[#7A233E] uppercase tracking-wider">
                            {t.categories[item.category]}
                          </span>
                          <Link
                            to={`/product/${item.slug}`}
                            className="font-display text-base font-bold text-[#161214] hover:text-[#7A233E] block line-clamp-1"
                          >
                            {item.name[language]}
                          </Link>
                          <p className="text-xs text-[#524B4E] line-clamp-2">
                            {item.subtitle[language]}
                          </p>
                        </div>
                      </div>

                      <div className="px-4 pb-4 pt-2 border-t border-[#E0DCD3] flex items-center justify-between gap-2">
                        <span className="text-sm font-extrabold text-[#161214] tabular-nums">
                          {formatPrice(item.price)}
                        </span>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => openQuickView(item.id)}
                            className="rounded-full border border-[#C7C0B6] bg-white px-3 py-2 min-h-[40px] text-[11px] font-semibold text-[#161214] hover:border-[#7A233E] active:scale-[0.97] transition-all cursor-pointer"
                          >
                            {t.product.quickView}
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              addToCart(item.id, item.shades[0]?.id, 1, true);
                              showToast(`${item.name[language]} — ${t.product.addedToBag}`);
                            }}
                            className="rounded-full bg-[#161214] text-white px-3.5 py-2 min-h-[40px] text-[11px] font-bold hover:bg-[#7A233E] active:scale-[0.97] transition-all cursor-pointer inline-flex items-center gap-1"
                          >
                            <span>{t.product.addToBag}</span>
                            <ArrowRight className="w-3 h-3 rtl:rotate-180" />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
        </div>
      </div>
    </section>
  );
};
