import React, { useEffect } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ShieldCheck, Truck, FileText, X } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { LegalDocType, useStore } from '../context/StoreContext';

export const LegalModal: React.FC = () => {
  const { language } = useLanguage();
  const { legalDoc, openLegalDoc, closeLegalDoc } = useStore();

  useEffect(() => {
    if (!legalDoc) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeLegalDoc();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener('keydown', onKey);
    };
  }, [closeLegalDoc, legalDoc]);

  const docs: Record<
    LegalDocType,
    {
      title: { en: string; ur: string };
      icon: React.ReactNode;
      sections: Array<{ heading: { en: string; ur: string }; body: { en: string; ur: string } }>;
    }
  > = {
    shipping: {
      title: { en: 'Shipping & Returns Policy', ur: 'ترسیل اور واپسی کی پالیسی' },
      icon: <Truck className="w-5 h-5 text-[#7A233E]" />,
      sections: [
        {
          heading: { en: 'Nationwide Delivery & Free Shipping', ur: 'ملک بھر میں ڈیلیوری اور مفت ترسیل' },
          body: {
            en: 'Complimentary standard shipping unlocks automatically on orders over PKR 3,500 (PKR 2,000 for Rose Gold Club members, and free on all orders for Royal Noor members). Orders dispatch within 24–48 business hours with Cash on Delivery available nationwide.',
            ur: '۳,۵۰۰ روپے سے زائد کے تمام آرڈرز پر مفت ڈیلیوری دستیاب ہے۔ پارسل ۲۴ سے ۴۸ گھنٹوں میں روانہ کر دیا جاتا ہے اور کیش آن ڈیلیوری کی سہولت موجود ہے۔',
          },
        },
        {
          heading: { en: 'Luxury Gift Wrapping', ur: 'شاہانہ گفٹ پیکنگ' },
          body: {
            en: 'Every parcel is packed in our signature cream keepsake box, pleated ivory tissue, and champagne ribbon at no extra charge.',
            ur: 'ہر آرڈر بغیر کسی اضافی فیس کے ہمارے خاص کریم گفٹ باکس، ریشمی ٹشو اور شیمپین ربن میں پیک کیا جاتا ہے۔',
          },
        },
        {
          heading: { en: '14-Day Return & Damaged Parcel Guarantee', ur: '۱۴ دن واپسی اور خراب پارسل کی گارنٹی' },
          body: {
            en: 'Unopened, sealed items in original packaging may be exchanged or returned within 14 days of delivery. Should any item arrive damaged, send a photo via WhatsApp within 48 hours for an immediate zero-cost replacement.',
            ur: 'نہ کھلی ہوئی مصنوعات ترسیل کے ۱۴ دن کے اندر تبدیل یا واپس کی جا سکتی ہیں۔ خراب پارسل کی صورت میں ۴۸ گھنٹوں میں واٹس ایپ پر اطلاع دینے پر فوری مفت متبادل بھیجا جاتا ہے۔',
          },
        },
      ],
    },
    privacy: {
      title: { en: 'Privacy Policy', ur: 'پرائیویسی پالیسی' },
      icon: <ShieldCheck className="w-5 h-5 text-[#7A233E]" />,
      sections: [
        {
          heading: { en: 'Client Data & Browser Storage', ur: 'صارف کا ڈیٹا اور محفوظ براؤزر اسٹوریج' },
          body: {
            en: 'Your shopping bag, wishlist, recently viewed rituals, language preference, and Noore Glow Club pass remain stored securely on your device. We never collect payment card numbers through this storefront.',
            ur: 'آپ کا شاپنگ بیگ، پسندیدہ فہرست اور زبان کا انتخاب آپ کے اپنے آلے پر محفوظ رہتا ہے۔ ہم اس ویب سائٹ پر ادائیگی کے کارڈ کی تفصیلات محفوظ نہیں کرتے۔',
          },
        },
        {
          heading: { en: 'WhatsApp Order Concierge', ur: 'واٹس ایپ آرڈر کنسیرج' },
          body: {
            en: 'Shipping details entered at checkout are formatted strictly into your personal WhatsApp order message and are used solely to coordinate delivery with our team.',
            ur: 'چیک آؤٹ پر درج کردہ پتہ صرف آپ کے واٹس ایپ آرڈر پیغام اور پارسل کی ترسیل کے لیے استعمال ہوتا ہے۔',
          },
        },
      ],
    },
    terms: {
      title: { en: 'Terms & Conditions', ur: 'شرائط و ضوابط' },
      icon: <FileText className="w-5 h-5 text-[#7A233E]" />,
      sections: [
        {
          heading: { en: 'Order Confirmation via WhatsApp', ur: 'واٹس ایپ کے ذریعے آرڈر کی تصدیق' },
          body: {
            en: 'Orders placed on WhatsApp enter awaiting verification until our boutique concierge confirms stock availability and dispatches tracking details.',
            ur: 'واٹس ایپ پر بھیجے گئے آرڈرز ہماری ٹیم کی دستی تصدیق کے بعد حتمی شمار ہوتے ہیں۔',
          },
        },
        {
          heading: { en: 'Promotional Codes & Loyalty Credits', ur: 'رعایتی کوڈز اور نور پوائنٹس' },
          body: {
            en: 'Eligible codes (NOORE15, GLOW20) and Noore Glow Club vouchers apply directly to product subtotals prior to dispatch.',
            ur: 'رعایتی کوڈز اور نور کلب واؤچرز آرڈر کی کل رقم پر چیک آؤٹ سے پہلے لاگو ہوتے ہیں۔',
          },
        },
      ],
    },
  };

  const activeDoc = legalDoc ? docs[legalDoc] : null;

  return (
    <AnimatePresence>
      {legalDoc && activeDoc && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label={activeDoc.title[language]}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6"
        >
          <div
            className="fixed inset-0 bg-[#161214]/55 backdrop-blur-xs"
            onClick={closeLegalDoc}
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 10 }}
            transition={{ duration: 0.22 }}
            className="relative z-10 w-full max-w-2xl max-h-[86vh] overflow-y-auto rounded-2xl sm:rounded-3xl bg-white border border-[#D4CFC7] shadow-2xl"
          >
            <div className="sticky top-0 bg-white/95 backdrop-blur-xs px-5 sm:px-7 py-4 border-b border-[#EAE7E0] flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                {activeDoc.icon}
                <h2 className="font-display text-lg sm:text-xl font-bold text-[#161214]">
                  {activeDoc.title[language]}
                </h2>
              </div>
              <button
                type="button"
                onClick={closeLegalDoc}
                aria-label="Close"
                className="p-2 rounded-full hover:bg-[#F6ECF0] text-[#161214] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Doc Tabs */}
            <div className="px-5 sm:px-7 pt-4 flex flex-wrap gap-2">
              {(['shipping', 'privacy', 'terms'] as const).map((tabKey) => (
                <button
                  key={tabKey}
                  type="button"
                  onClick={() => openLegalDoc(tabKey)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
                    legalDoc === tabKey
                      ? 'bg-[#7A233E] text-white'
                      : 'bg-[#F4F3F0] text-[#161214] hover:bg-[#F6ECF0]'
                  }`}
                >
                  {docs[tabKey].title[language]}
                </button>
              ))}
            </div>

            <div className="p-5 sm:p-7 space-y-5">
              {activeDoc.sections.map((sec, idx) => (
                <div
                  key={idx}
                  className="p-4 rounded-2xl bg-[#FAF7F2] border border-[#EAE7E0] space-y-1.5"
                >
                  <h3 className="font-display text-base font-bold text-[#161214]">
                    {sec.heading[language]}
                  </h3>
                  <p className="text-xs sm:text-sm text-[#2F2A2C] leading-relaxed">
                    {sec.body[language]}
                  </p>
                </div>
              ))}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
