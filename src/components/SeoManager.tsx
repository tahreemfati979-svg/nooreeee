import React, { useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { useCatalog } from '../context/CatalogContext';
import { useLanguage } from '../context/LanguageContext';

interface RouteMeta {
  title: string;
  description: string;
  image?: string;
  type?: 'website' | 'product';
  robots?: string;
}

const DEFAULT_IMAGE = '/src/assets/images/hero_skincare_model_glow_1796208078109.webp';

function upsertMeta(attr: 'name' | 'property', key: string, content: string) {
  let tag = document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`);
  if (!tag) {
    tag = document.createElement('meta');
    tag.setAttribute(attr, key);
    document.head.appendChild(tag);
  }
  tag.setAttribute('content', content);
}

function upsertLink(rel: string, href: string) {
  let link = document.head.querySelector<HTMLLinkElement>(`link[rel="${rel}"]`);
  if (!link) {
    link = document.createElement('link');
    link.setAttribute('rel', rel);
    document.head.appendChild(link);
  }
  link.setAttribute('href', href);
}

export const SeoManager: React.FC = () => {
  const { products } = useCatalog();
  const { pathname } = useLocation();
  const { language, t } = useLanguage();
  const isFirstMountRef = useRef(true);

  useEffect(() => {
    const syncHead = () => {
    const origin = window.location.origin;
    const canonicalUrl = `${origin}${pathname}`;

    let meta: RouteMeta = {
      title: "noore'beauty — Luxury Cosmetics & Botanical Skincare",
      description:
        "Shop luxury cosmetics and botanical skincare at noore'beauty. Discover velvet lipsticks, hydrating serums, foundations, and glowing beauty rituals.",
      image: DEFAULT_IMAGE,
      type: 'website',
      robots: 'index, follow',
    };

    const jsonLdBlocks: Record<string, unknown>[] = [
      {
        '@context': 'https://schema.org',
        '@type': 'Store',
        name: "noore'beauty",
        url: origin,
        image: `${origin}${DEFAULT_IMAGE}`,
        description: meta.description,
        priceRange: 'PKR 850 - PKR 4,500',
        address: {
          '@type': 'PostalAddress',
          addressLocality: 'Lahore',
          addressCountry: 'PK',
        },
        contactPoint: {
          '@type': 'ContactPoint',
          email: 'concierge@noorebeauty.com',
          contactType: 'customer service',
        },
      },
      {
        '@context': 'https://schema.org',
        '@type': 'WebSite',
        name: "noore'beauty",
        url: origin,
        potentialAction: {
          '@type': 'SearchAction',
          target: `${origin}/shop?q={search_term_string}`,
          'query-input': 'required name=search_term_string',
        },
      },
    ];

    if (pathname === '/admin' || pathname.startsWith('/admin/')) {
      meta = {
        title: "Admin Dashboard — noore'beauty",
        description: "Secure store management console for noore'beauty.",
        image: DEFAULT_IMAGE,
        type: 'website',
        robots: 'noindex, nofollow',
      };
    } else if (pathname === '/shop') {
      meta = {
        title: "Shop Skincare & Makeup — noore'beauty Collection",
        description:
          "Browse 56 curated skincare serums, sunscreens, foundations, lipsticks, and lip glosses tailored by skin type at noore'beauty.",
        image: '/src/assets/images/hero_cosmetics_vanity_1794916496255.webp',
        type: 'website',
        robots: 'index, follow',
      };
      jsonLdBlocks.push({
        '@context': 'https://schema.org',
        '@type': 'CollectionPage',
        name: meta.title,
        description: meta.description,
        url: canonicalUrl,
      });
    } else if (pathname.startsWith('/product/')) {
      const slug = pathname.replace('/product/', '').split('/')[0];
      const product = products.find((p) => p.slug === slug);
      if (product) {
        const rawTitle = `${product.name[language]} — noore'beauty`;
        const shortTitle =
          rawTitle.length > 60 ? `${product.name[language].slice(0, 44)} — noore'beauty` : rawTitle;
        const rawDesc = `${product.subtitle[language]}. ${product.description[language]}`;
        const clampedDesc =
          rawDesc.length > 158 ? `${rawDesc.slice(0, 155).trim()}...` : rawDesc;

        meta = {
          title: shortTitle,
          description: clampedDesc,
          image: product.images[0] || DEFAULT_IMAGE,
          type: 'product',
          robots: 'index, follow',
        };

        jsonLdBlocks.push({
          '@context': 'https://schema.org',
          '@type': 'Product',
          name: product.name[language],
          image: product.images.map((img) => `${origin}${img}`),
          description: product.description[language],
          sku: product.id,
          brand: {
            '@type': 'Brand',
            name: product.brand,
          },
          offers: {
            '@type': 'Offer',
            url: canonicalUrl,
            priceCurrency: 'PKR',
            price: String(product.price),
            availability: 'https://schema.org/InStock',
          },
          aggregateRating: {
            '@type': 'AggregateRating',
            ratingValue: String(product.rating),
            reviewCount: String(product.reviewCount),
          },
        });
      }
    } else if (pathname === '/about') {
      meta = {
        title: "Our Botanical Story — noore'beauty Atelier",
        description:
          "Discover noore'beauty's botanical craftsmanship, dermatologically tested formulations, and commitment to radiant, barrier-first beauty rituals.",
        image: '/src/assets/images/editorial_skincare_ritual_1794916496764.webp',
      };
    } else if (pathname === '/contact') {
      meta = {
        title: "Client Concierge & FAQs — noore'beauty",
        description:
          "Connect with noore'beauty beauty advisors via WhatsApp or email. Read answers about shipping across Pakistan, shade matching, and returns.",
      };
      jsonLdBlocks.push({
        '@context': 'https://schema.org',
        '@type': 'FAQPage',
        mainEntity: t.contact.faqs.map((faq) => ({
          '@type': 'Question',
          name: faq.q,
          acceptedAnswer: {
            '@type': 'Answer',
            text: faq.a,
          },
        })),
      });
    } else if (pathname === '/loyalty') {
      meta = {
        title: "Noore Glow Club Rewards — noore'beauty Loyalty",
        description:
          "Join the Noore Glow Club to earn points on every skincare and makeup ritual, unlock complimentary gifts, and redeem VIP beauty rewards.",
      };
    } else if (pathname === '/wishlist') {
      meta = {
        title: "Your Saved Beauty Wishlist — noore'beauty",
        description:
          "View, organize, and move your saved botanical skincare serums, velvet lipsticks, and luxury makeup favorites into your bag.",
        robots: 'noindex, follow',
      };
    } else if (pathname === '/cart') {
      meta = {
        title: "Shopping Bag — noore'beauty Boutique",
        description:
          "Review your curated noore'beauty cosmetics and skincare bag, apply promo codes like NOORE15, and proceed to seamless checkout.",
        robots: 'noindex, nofollow',
      };
    } else if (pathname === '/checkout') {
      meta = {
        title: "Secure Checkout — noore'beauty Boutique",
        description:
          "Complete your noore'beauty order with fast nationwide delivery across Pakistan and instant WhatsApp order concierge confirmation.",
        robots: 'noindex, nofollow',
      };
    }

    const fullImageUrl = meta.image?.startsWith('http')
      ? meta.image
      : `${origin}${meta.image || DEFAULT_IMAGE}`;

    document.title = meta.title;
    upsertMeta('name', 'description', meta.description);
    upsertMeta('name', 'robots', meta.robots || 'index, follow');
    upsertLink('canonical', canonicalUrl);

    upsertMeta('property', 'og:type', meta.type === 'product' ? 'product' : 'website');
    upsertMeta('property', 'og:site_name', "noore'beauty");
    upsertMeta('property', 'og:title', meta.title);
    upsertMeta('property', 'og:description', meta.description);
    upsertMeta('property', 'og:url', canonicalUrl);
    upsertMeta('property', 'og:image', fullImageUrl);

    upsertMeta('name', 'twitter:card', 'summary_large_image');
    upsertMeta('name', 'twitter:title', meta.title);
    upsertMeta('name', 'twitter:description', meta.description);
    upsertMeta('name', 'twitter:image', fullImageUrl);

    let ldScript = document.head.querySelector<HTMLScriptElement>(
      'script[data-noore-jsonld="true"]'
    );
    if (!ldScript) {
      ldScript = document.createElement('script');
      ldScript.type = 'application/ld+json';
      ldScript.setAttribute('data-noore-jsonld', 'true');
      document.head.appendChild(ldScript);
    }
    ldScript.textContent = JSON.stringify(
      jsonLdBlocks.length === 1 ? jsonLdBlocks[0] : jsonLdBlocks
    );
    };

    if (isFirstMountRef.current && pathname === '/') {
      isFirstMountRef.current = false;
      const timer = window.setTimeout(syncHead, 220);
      return () => window.clearTimeout(timer);
    }

    isFirstMountRef.current = false;
    syncHead();
    return undefined;
  }, [language, pathname, products, t.contact.faqs]);

  return null;
};
