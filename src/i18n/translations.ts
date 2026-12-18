import { CategorySlug } from '../types';

export interface TranslationDictionary {
  brandName: string;
  promoBanner: string;
  nav: {
    home: string;
    shop: string;
    collections: string;
    loyalty: string;
    about: string;
    contact: string;
    wishlist: string;
    bag: string;
    searchPlaceholder: string;
    searchButton: string;
    newArrivals: string;
    bestSellers: string;
    beautyEdit: string;
    beautyQuiz: string;
    lipProducts: string;
    faceCategory: string;
    eyesCategory: string;
  };
  hero: {
    kicker: string;
    titleLine1: string;
    titleAccent: string;
    subtitle: string;
    shopNow: string;
    exploreCollection: string;
    discoverBeauty: string;
    badgeCruelty: string;
    badgeBotanical: string;
    badgeDelivery: string;
    navCards: {
      shopTitle: string;
      shopDesc: string;
      routineTitle: string;
      routineDesc: string;
      journalTitle: string;
      journalDesc: string;
      profileTitle: string;
      profileDesc: string;
    };
  };
  home: {
    curatedTabBest: string;
    curatedTabNew: string;
    curatedTabTrending: string;
    curatedHeading: string;
    curatedSub: string;
    viewAllShop: string;
    categoriesHeading: string;
    categoriesSub: string;
    editorialKicker: string;
    editorialHeading: string;
    editorialBody: string;
    editorialCta: string;
    nooreEditKicker: string;
    nooreEditTitle: string;
    nooreEditSub: string;
    nooreEditExplore: string;
    nooreEditDiscoverLook: string;
    packagingKicker: string;
    packagingTitle: string;
    packagingSub: string;
    recentHeading?: string;
    trendingMakeupHeading: string;
    trendingMakeupSub: string;
    skincareEssentialsHeading: string;
    skincareEssentialsSub: string;
    customerFavoritesHeading: string;
    customerFavoritesSub: string;
    specialOffersHeading: string;
    specialOffersSub: string;
    completeRoutineHeading: string;
    completeRoutineSub: string;
    recentlyViewedHeading: string;
    recentlyViewedSub: string;
    offerKicker: string;
    offerHeading: string;
    offerBody: string;
    offerCodeLabel: string;
    offerCta: string;
    collectionsHeading: string;
    collectionsSub: string;
    testimonialsHeading: string;
    testimonialsSub: string;
    newsletterKicker: string;
    newsletterHeading: string;
    newsletterSub: string;
    newsletterPlaceholder: string;
    newsletterCta: string;
    newsletterSuccess: string;
    newsletterError: string;
  };
  skinTypes: {
    kicker: string;
    title: string;
    subtitle: string;
    all: string;
    dry: string;
    oily: string;
    sensitive: string;
    combination: string;
    normal: string;
    allSkinTypesBadge: string;
    suitableForPrefix: string;
    shopSkinTypeCta: string;
    descriptions: Record<'dry' | 'oily' | 'sensitive' | 'combination' | 'normal', { headline: string; guidance: string; actives: string }>;
  };
  collections: {
    velvetRoseTitle: string;
    velvetRoseDesc: string;
    goldenNectarTitle: string;
    goldenNectarDesc: string;
    silkAtelierTitle: string;
    silkAtelierDesc: string;
    discover: string;
  };
  categories: Record<CategorySlug, string>;
  shop: {
    title: string;
    subtitle: string;
    searchLabel: string;
    searchPlaceholder: string;
    categoryLabel: string;
    skinTypeLabel: string;
    brandLabel: string;
    allBrands: string;
    ratingLabel: string;
    allRatings: string;
    shadeFamilyLabel: string;
    allShades: string;
    bestsellersOnly: string;
    newArrivalsOnly: string;
    specialOffersOnly: string;
    priceLabel: string;
    priceUpTo: string;
    sortLabel: string;
    sortCurated: string;
    sortPopular: string;
    sortNewest: string;
    sortPriceAsc: string;
    sortPriceDesc: string;
    resetFilters: string;
    resultsCount: string;
    emptyTitle: string;
    emptyBody: string;
    filterToggle: string;
  };
  product: {
    addToBag: string;
    addedToBag: string;
    addToWishlist: string;
    savedInWishlist: string;
    quickView: string;
    viewFullDetails: string;
    selectShade: string;
    shadeCode: string;
    availableFinishes: string;
    finish: string;
    quantity: string;
    inStock: string;
    freeShippingNote: string;
    skinSuitability: string;
    descriptionTab: string;
    ingredientsTab: string;
    ritualTab: string;
    reviewsHeading: string;
    sampleReviewBadge: string;
    communityReviewBadge: string;
    uploadPhotoLabel: string;
    uploadPhotoHint: string;
    writeReview: string;
    yourName: string;
    yourLocation: string;
    yourRating: string;
    yourReview: string;
    submitReview: string;
    reviewSuccess: string;
    relatedHeading: string;
    youMayAlsoLove: string;
    completeYourLook: string;
    frequentlyBoughtTogether: string;
    addCompletePair: string;
    verifiedBuyer: string;
    reviewsCountLabel: string;
    savePercent: string;
    backToShop: string;
  };
  lipStudio: {
    kicker: string;
    title: string;
    subtitle: string;
    allTab: string;
    lipsticksTab: string;
    glossesTab: string;
    skinTones: {
      fair: string;
      medium: string;
      deep: string;
    };
    toneNotes: {
      fair: string;
      medium: string;
      deep: string;
    };
    selectedShadeLabel: string;
    shadeCodeLabel: string;
    finishLabel: string;
    compareHelper: string;
    featuredProductLabel: string;
    viewProduct: string;
    referenceCaption: string;
  };
  cart: {
    title: string;
    drawerTitle: string;
    emptyTitle: string;
    emptyBody: string;
    continueShopping: string;
    subtotal: string;
    discount: string;
    shipping: string;
    freeShipping: string;
    freeShippingThreshold: string;
    awayFromFreeShipping: string;
    recommendedHeading: string;
    total: string;
    couponPlaceholder: string;
    applyCoupon: string;
    couponApplied: string;
    couponInvalid: string;
    couponHint: string;
    remove: string;
    checkoutCta: string;
    viewFullCart: string;
  };
  checkout: {
    title: string;
    subtitle: string;
    customerSection: string;
    shippingSection: string;
    notesSection: string;
    summarySection: string;
    fullName: string;
    email: string;
    optionalLabel: string;
    phone: string;
    address: string;
    city: string;
    postalCode: string;
    country: string;
    notes: string;
    notesPlaceholder: string;
    orderOnWhatsapp: string;
    whatsappHelperNote: string;
    whatsappSecurityNote: string;
    whatsappPreviewToggle: string;
    whatsappPendingBadge: string;
    whatsappPendingTitle: string;
    whatsappPendingSubtitle: string;
    whatsappReturnedBanner: string;
    whatsappCartPreservedNote: string;
    reopenWhatsapp: string;
    copyWhatsappMessage: string;
    copiedToast: string;
    editOrderDetails: string;
    confirmSentCta: string;
    confirmSentHint: string;
    sentPendingVerificationTitle: string;
    sentPendingVerificationSubtitle: string;
    awaitingStoreVerificationBadge: string;
    pendingVerificationStatus: string;
    validationRequired: string;
    validationFullName: string;
    validationEmail: string;
    validationPhone: string;
    validationAddress: string;
    validationCity: string;
    orderNumberLabel: string;
    deliverToLabel: string;
    notesSummaryLabel: string;
    returnHome: string;
    continueShopping: string;
  };
  about: {
    kicker: string;
    title: string;
    subtitle: string;
    storyTitle: string;
    storyP1: string;
    storyP2: string;
    missionTitle: string;
    missionBody: string;
    visionTitle: string;
    visionBody: string;
    philosophyTitle: string;
    philosophyBody: string;
    qualityTitle: string;
    qualityBody: string;
    valuesTitle: string;
    values: Array<{ title: string; desc: string }>;
  };
  contact: {
    kicker: string;
    title: string;
    subtitle: string;
    formTitle: string;
    nameLabel: string;
    emailLabel: string;
    subjectLabel: string;
    messageLabel: string;
    sendCta: string;
    sentSuccess: string;
    infoTitle: string;
    emailTitle: string;
    phoneTitle: string;
    addressTitle: string;
    addressValue: string;
    hoursTitle: string;
    hoursValue: string;
    faqTitle: string;
    faqs: Array<{ q: string; a: string }>;
  };
  wishlist: {
    title: string;
    subtitle: string;
    emptyTitle: string;
    emptyBody: string;
    moveToBag: string;
  };
  footer: {
    tagline: string;
    shopColumn: string;
    maisonColumn: string;
    careColumn: string;
    copyright: string;
    privacy: string;
    shippingReturns: string;
    terms: string;
  };
  loyalty: {
    kicker: string;
    title: string;
    subtitle: string;
    joinTitle: string;
    joinSubtitle: string;
    nameLabel: string;
    emailLabel: string;
    joinCta: string;
    welcomeGiftNote: string;
    validationError: string;
    memberCardLabel: string;
    availablePoints: string;
    lifetimePoints: string;
    pointsUnit: string;
    nextTierProgress: string;
    topTierReached: string;
    tiersHeading: string;
    tiersSub: string;
    tierNames: {
      pearl: string;
      'rose-gold': string;
      'royal-noor': string;
    };
    tierPerks: {
      pearl: string[];
      'rose-gold': string[];
      'royal-noor': string[];
    };
    multiplierLabel: string;
    rewardsHeading: string;
    rewardsSub: string;
    redeemCta: string;
    appliedLabel: string;
    removeRewardCta: string;
    needMorePoints: string;
    joinFirstNote: string;
    redeemedToast: string;
    earnHeading: string;
    earnSub: string;
    earnWays: Array<{ title: string; points: string; desc: string }>;
    claimWishlistBonus: string;
    wishlistNeedItem: string;
    bonusClaimed: string;
    historyHeading: string;
    historyEmpty: string;
    cartPanelTitle: string;
    pointsWillEarn: string;
    activeRewardLabel: string;
    joinForWelcome: string;
    pointsEarnedOrderLabel: string;
    productEarnNote: string;
  };
}

export const enTranslations: TranslationDictionary = {
  brandName: "noore'beauty",
  promoBanner: 'Complimentary silk pouch & shipping on orders over PKR 3,500 · Use code NOORE15 for 15% off',
  nav: {
    home: 'Home',
    shop: 'Shop',
    collections: 'Collections',
    loyalty: 'Noore Club',
    about: 'About',
    contact: 'Contact',
    wishlist: 'Wishlist',
    bag: 'Bag',
    searchPlaceholder: 'Search lipsticks, serums, moisturizers, palettes...',
    searchButton: 'Search',
    newArrivals: 'New Arrivals',
    bestSellers: 'Best Sellers',
    beautyEdit: 'The Noore Edit',
    beautyQuiz: 'Beauty Finder',
    lipProducts: 'Lip Products',
    faceCategory: 'Face',
    eyesCategory: 'Eyes',
  },
  hero: {
    kicker: 'Maison de Beauté · Botanical Couture',
    titleLine1: 'Your Glow,',
    titleAccent: 'Your Grace.',
    subtitle:
      'Skincare-infused pigments, luminous botanical serums, and barrier-repair essentials crafted in warm champagne finishes for effortless radiance.',
    shopNow: 'Discover Collection',
    exploreCollection: 'Discover Collection',
    discoverBeauty: 'Your Daily Ritual',
    badgeCruelty: 'Cruelty-Free & Vegan',
    badgeBotanical: 'Cold-Pressed Botanicals',
    badgeDelivery: 'Cash on Delivery Available',
    navCards: {
      shopTitle: 'SHOP',
      shopDesc: 'Curated essentials',
      routineTitle: 'ROUTINE',
      routineDesc: 'Your daily ritual',
      journalTitle: 'JOURNAL',
      journalDesc: 'Beauty tips & stories',
      profileTitle: 'PROFILE',
      profileDesc: 'Account & orders',
    },
  },
  home: {
    curatedTabBest: 'Best Sellers',
    curatedTabNew: 'New Arrivals',
    curatedTabTrending: 'Trending',
    curatedHeading: 'Curated Vanity Icons',
    curatedSub: 'Signature formulas crafted for luminous daily rituals and lasting comfort.',
    viewAllShop: 'View Full Catalog',
    categoriesHeading: 'Shop by Category',
    categoriesSub: 'Explore luxury color, botanical skincare, sheet masks, and artisanal beauty tools.',
    editorialKicker: 'The Botanical Alchemy',
    editorialHeading: 'Skincare-infused pigments that breathe with your skin',
    editorialBody:
      "Every noore'beauty formula replaces heavy silicones with cold-pressed damask rose oil, squalane, and micronized mineral pearls for a second-skin finish.",
    editorialCta: 'Read Our Story',
    nooreEditKicker: 'Editorial Lookbook',
    nooreEditTitle: 'The Noore Edit',
    nooreEditSub: 'Discover your beauty, one detail at a time.',
    nooreEditExplore: 'Explore the Edit',
    nooreEditDiscoverLook: 'Discover Your Look',
    packagingKicker: 'The Noore Experience',
    packagingTitle: 'Beauty, Wrapped in Elegance.',
    packagingSub:
      'Every parcel arrives cocooned in embossed cream keepsake boxes, pleated silk tissue, satin champagne ribbons, and a personalized thank-you note.',
    trendingMakeupHeading: 'Trending Makeup Drops',
    trendingMakeupSub: 'Liquid blushes, crease-proof concealers, velvet lip tints, and sculpted bronzers.',
    skincareEssentialsHeading: 'Skincare Essentials',
    skincareEssentialsSub: 'Dermatologist-aligned cleansers, barrier serums, sunscreens, and gentle toners.',
    customerFavoritesHeading: 'Customer Favorites',
    customerFavoritesSub: 'Most-reviewed icons trusted across everyday routines.',
    specialOffersHeading: 'Atelier Special Offers',
    specialOffersSub: 'Limited seasonal savings across our full skincare and makeup wardrobe.',
    completeRoutineHeading: 'Complete Your Routine',
    completeRoutineSub: 'Layered ritual steps from first cleanse to final setting veil.',
    recentlyViewedHeading: 'Recently Viewed Rituals',
    recentlyViewedSub: 'Pick up right where you left off across your latest explorations.',
    offerKicker: 'Seasonal Atelier Privilege',
    offerHeading: 'Receive 15% off your first luminous ritual',
    offerBody:
      'Curate your personal vanity wardrobe across makeup and botanical skincare, delivered with complimentary Cash on Delivery support.',
    offerCodeLabel: 'Code: NOORE15',
    offerCta: 'Shop With Offer',
    collectionsHeading: 'Signature Collections',
    collectionsSub: 'Three distinct expressions of modern, refined beauty.',
    testimonialsHeading: 'Voices From the Vanity',
    testimonialsSub: "Sample client impressions celebrating noore'beauty textures and daily rituals.",
    newsletterKicker: 'The Beauty Club',
    newsletterHeading: 'A Little Beauty in Your Inbox.',
    newsletterSub:
      'Join the Beauty Club for exclusive offers, early access to limited shade drops, skincare wisdom, and new seasonal launches.',
    newsletterPlaceholder: 'Enter your email address',
    newsletterCta: 'Join the Club',
    newsletterSuccess: 'Welcome to the Beauty Club. Your invitation is confirmed.',
    newsletterError: 'Please enter a valid email address.',
  },
  skinTypes: {
    kicker: 'Targeted Formulations',
    title: 'Shop By Skin Type',
    subtitle: 'Select your skin profile for clinically thoughtful actives, balanced textures, and matched makeup finishes.',
    all: 'All Skin Types',
    dry: 'Dry Skin',
    oily: 'Oily Skin',
    sensitive: 'Sensitive Skin',
    combination: 'Combination Skin',
    normal: 'Normal Skin',
    allSkinTypesBadge: 'All Skin Types',
    suitableForPrefix: 'Ideal for',
    shopSkinTypeCta: 'Explore Full Skin Type Edit',
    descriptions: {
      dry: {
        headline: 'Deep Barrier Cushion & Dewy Pigments',
        guidance: 'Layer humectants like Hyaluronic Acid 2% + B5 under 5x Ceramide creams and serum-rich foundations to lock in all-day softness without flaking.',
        actives: 'Ceramides, Hyaluronic Acid, Squalane, Camellia Oil',
      },
      oily: {
        headline: 'Pore-Refining Balance & Oil-Free Hold',
        guidance: 'Clarify excess sebum gently using amino acid washes, 10% Niacinamide + Zinc serums, oil-free gel moisturizers, and velvet matte foundations.',
        actives: 'Niacinamide 10%, Zinc PCA, Pink Kaolin Clay, PHA',
      },
      sensitive: {
        headline: 'Alcohol-Free, Fragrance-Gentle Calm',
        guidance: 'Soothe reactive redness with colloidal oat milk cleansers, Centella Asiatica recovery masks, chamomile hydrosols, and non-irritating mineral protection.',
        actives: 'Centella Asiatica, Colloidal Oat, Chamomile, Panthenol',
      },
      combination: {
        headline: 'Zoned Equilibrium & Weightless Hydration',
        guidance: 'Balance an oily T-zone alongside comfortable cheeks with micro-fine prep mists, 5% PHA gentle exfoliators, translucent setting powders, and satin BB creams.',
        actives: 'Rice Enzyme, PHA, Rosewater, Niacinamide',
      },
      normal: {
        headline: 'Everyday Luminosity & Antioxidant Shield',
        guidance: 'Maintain skin resilience and bright clarity with stabilized Vitamin C serums, broad-spectrum SPF 50+, and breathable mineral color.',
        actives: 'Vitamin C, Saffron Extract, Peptides, Vitamin E',
      },
    },
  },
  collections: {
    velvetRoseTitle: 'Noore Velvet Rose',
    velvetRoseDesc: 'Cushion-soft matte lipsticks, petal cream blushes, and rose-amber eye palettes.',
    goldenNectarTitle: 'Noore Golden Radiance',
    goldenNectarDesc: 'Restorative facial elixirs, barrier-repair creams, and invisible glow sunscreens.',
    silkAtelierTitle: 'Noore Silk Complexion',
    silkAtelierDesc: 'Breathable serum foundations, sculpted mascaras, and artisanal vegan brushes.',
    discover: 'Discover',
  },
  categories: {
    all: 'All Products',
    makeup: 'All Makeup',
    skincare: 'All Skincare',
    cleansers: 'Face Cleansers & Washes',
    moisturizers: 'Moisturizers & Creams',
    sunscreens: 'Sunscreens (SPF 30–50)',
    'face-serums': 'Vitamin C, HA & Niacinamide Serums',
    exfoliators: 'Gentle Exfoliators',
    toners: 'Face Toners',
    'eye-care': 'Eye Creams & Patches',
    'lip-care': 'Lip Care & Balms',
    'sheet-masks': 'Face & Clay Masks',
    'makeup-removers': 'Makeup Removers & Cleansing Oils',
    foundations: 'Foundations',
    concealers: 'Concealers',
    'bb-cc-creams': 'BB & CC Creams',
    lipsticks: 'Lipsticks',
    'lip-gloss-tints': 'Lip Glosses & Tints',
    'blush-highlighters': 'Blushes & Highlighters',
    'bronzers-contour': 'Bronzers & Contour',
    mascaras: 'Mascaras',
    eyeliners: 'Eyeliners',
    'eyeshadow-palettes': 'Eyeshadow Palettes',
    'setting-powders-sprays': 'Setting Powders & Sprays',
    primers: 'Makeup Primers',
    'beauty-accessories': 'Brushes, Sponges & Tools',
  },
  shop: {
    title: 'The Beauty Atelier',
    subtitle: 'Explore international-grade skincare, complexion pigments, lip color, and artistry tools tailored to every skin type.',
    searchLabel: 'Search Catalog',
    searchPlaceholder: 'Search by product, brand, skin type, shade, or ingredient...',
    categoryLabel: 'Category',
    skinTypeLabel: 'Skin Type',
    brandLabel: 'Brand',
    allBrands: 'All Brands',
    ratingLabel: 'Rating',
    allRatings: 'Any Rating',
    shadeFamilyLabel: 'Shade / Finish',
    allShades: 'All Shades',
    bestsellersOnly: 'Bestsellers',
    newArrivalsOnly: 'New Arrivals',
    specialOffersOnly: 'Special Offers',
    priceLabel: 'Max Price',
    priceUpTo: 'Up to',
    sortLabel: 'Sort by',
    sortCurated: 'Curated Collection',
    sortPopular: 'Most Popular',
    sortNewest: 'Newest Arrivals',
    sortPriceAsc: 'Price: Low to High',
    sortPriceDesc: 'Price: High to Low',
    resetFilters: 'Reset Filters',
    resultsCount: 'products curated',
    emptyTitle: 'No products match your selection',
    emptyBody: 'Try widening your price range, skin type, or clearing filters.',
    filterToggle: 'Filters',
  },
  product: {
    addToBag: 'Add to Bag',
    addedToBag: 'Added to Bag',
    addToWishlist: 'Save to Wishlist',
    savedInWishlist: 'Saved in Wishlist',
    quickView: 'Quick View',
    viewFullDetails: 'View Full Details',
    selectShade: 'Select Shade',
    shadeCode: 'Shade Code',
    availableFinishes: 'Available Finishes',
    finish: 'Finish',
    quantity: 'Quantity',
    inStock: 'In Stock · Ready to Ship',
    freeShippingNote: 'Free express shipping over PKR 3,500 · Cash on Delivery eligible',
    skinSuitability: 'Skin Suitability',
    descriptionTab: 'Description',
    ingredientsTab: 'Ingredients',
    ritualTab: 'Application Ritual',
    reviewsHeading: 'Customer Impressions',
    sampleReviewBadge: 'Sample Demo Review',
    communityReviewBadge: 'Community Review',
    uploadPhotoLabel: 'Add Look Photo (Optional)',
    uploadPhotoHint: 'Upload a swatch or ritual photo preview',
    writeReview: 'Write a Review',
    yourName: 'Your Name',
    yourLocation: 'City / Country',
    yourRating: 'Rating',
    yourReview: 'Your Impressions',
    submitReview: 'Publish Review',
    reviewSuccess: 'Thank you. Your review has been published.',
    relatedHeading: 'You May Also Love',
    youMayAlsoLove: 'You May Also Love',
    completeYourLook: 'Complete Your Look',
    frequentlyBoughtTogether: 'Frequently Bought Together',
    addCompletePair: 'Add Complete Set to Bag',
    verifiedBuyer: 'Sample Review',
    reviewsCountLabel: 'reviews',
    savePercent: 'Save',
    backToShop: 'Back to Shop',
  },
  lipStudio: {
    kicker: 'Shade Comparison Atelier',
    title: 'Find Your Perfect Lip Shade',
    subtitle: 'Compare realistic matte, velvet, creamy, satin, and high-shine lip gloss swatches side by side across Fair, Medium, and Deep skin tones before adding to bag.',
    allTab: 'All Lip Shades',
    lipsticksTab: 'Lipsticks',
    glossesTab: 'Lip Glosses',
    skinTones: {
      fair: 'Fair / Light Skin Tone',
      medium: 'Medium / Warm Skin Tone',
      deep: 'Deep / Dark Skin Tone',
    },
    toneNotes: {
      fair: 'True-to-bullet clarity with soft cool-neutral luminosity',
      medium: 'Balanced golden warmth enhancing rose, coral, and terracotta pigments',
      deep: 'Rich espresso contrast revealing deep plush satin & cocoa depth',
    },
    selectedShadeLabel: 'Selected Shade',
    shadeCodeLabel: 'Code',
    finishLabel: 'Finish',
    compareHelper: 'Tap any circular shade or forearm swatch across Fair, Medium, or Deep skin tones to preview the exact color payoff and paired product.',
    featuredProductLabel: 'Paired Lip Essential',
    viewProduct: 'View Product',
    referenceCaption: 'Natural Studio Swatch Reference · Real texture & lighting across complexions',
  },
  cart: {
    title: 'Your Shopping Bag',
    drawerTitle: 'Shopping Bag',
    emptyTitle: 'Your beauty bag is currently empty',
    emptyBody: 'Discover velvet lipsticks, golden botanical serums, and luminous complexion essentials.',
    continueShopping: 'Explore Catalog',
    subtotal: 'Subtotal',
    discount: 'Privilege Discount',
    shipping: 'Shipping',
    freeShipping: 'Complimentary',
    freeShippingThreshold: 'Complimentary shipping unlocked',
    awayFromFreeShipping: "You're only {amount} away from free delivery!",
    recommendedHeading: 'Recommended For Your Bag',
    total: 'Total',
    couponPlaceholder: 'Enter code (e.g. NOORE15)',
    applyCoupon: 'Apply',
    couponApplied: 'Privilege code applied',
    couponInvalid: 'Invalid code. Try NOORE15 or GLOW20.',
    couponHint: 'Available codes: NOORE15 (15% off) or GLOW20 (20% off)',
    remove: 'Remove',
    checkoutCta: 'Proceed to Checkout',
    viewFullCart: 'View Full Bag',
  },
  checkout: {
    title: 'Atelier Checkout via WhatsApp',
    subtitle: 'Complete your shipping details below and send your pre-filled order directly to our concierge on WhatsApp.',
    customerSection: '1. Client Information',
    shippingSection: '2. Delivery Address',
    notesSection: '3. Additional Order Notes',
    summarySection: 'Order Summary',
    fullName: 'Full Name',
    email: 'Email Address',
    optionalLabel: 'Optional',
    phone: 'Phone Number',
    address: 'Complete Delivery Address',
    city: 'City',
    postalCode: 'Postal Code',
    country: 'Country',
    notes: 'Additional Order Notes',
    notesPlaceholder: 'Delivery landmark, preferred time, or complimentary gift note...',
    orderOnWhatsapp: 'Place Order on WhatsApp',
    whatsappHelperNote: 'Clicking opens WhatsApp with your complete order message ready — simply tap Send.',
    whatsappSecurityNote: 'No sensitive payment details are ever included in your WhatsApp order message.',
    whatsappPreviewToggle: 'Preview WhatsApp Message',
    whatsappPendingBadge: 'Status: Pending WhatsApp Send',
    whatsappPendingTitle: 'Your order details are ready! Please send the WhatsApp message to complete your order.',
    whatsappPendingSubtitle:
      'Your order will NOT be marked as confirmed until your WhatsApp message is received and manually verified by our team.',
    whatsappReturnedBanner:
      'Welcome back! Once you have pressed Send in WhatsApp, confirm below to clear your shopping bag. Need to resend? Open WhatsApp again below.',
    whatsappCartPreservedNote:
      'Your shopping bag is preserved while you send the message and will only clear after you confirm below.',
    reopenWhatsapp: 'Open WhatsApp Again',
    copyWhatsappMessage: 'Copy Order Message',
    copiedToast: 'Order message copied to clipboard',
    editOrderDetails: 'Edit Order Details',
    confirmSentCta: 'I Have Sent the WhatsApp Message',
    confirmSentHint: 'Click only after sending the message in WhatsApp to clear your bag and avoid duplicate submissions.',
    sentPendingVerificationTitle: 'WhatsApp Message Submitted — Awaiting Store Verification',
    sentPendingVerificationSubtitle:
      'Thank you! Your shopping bag has been cleared and your order reference has been logged as pending verification until our team reviews your WhatsApp message.',
    awaitingStoreVerificationBadge: 'Status: Awaiting Manual Verification',
    pendingVerificationStatus: 'Pending Verification',
    validationRequired: 'Please complete all required checkout fields before continuing to WhatsApp.',
    validationFullName: 'Please enter your full name.',
    validationEmail: 'Please enter a valid email address or leave it blank.',
    validationPhone: 'Please enter a valid phone number (minimum 7 digits).',
    validationAddress: 'Please enter your complete shipping address.',
    validationCity: 'Please enter your city.',
    orderNumberLabel: 'Order ID',
    deliverToLabel: 'Deliver To',
    notesSummaryLabel: 'Order Notes',
    returnHome: 'Return to Boutique',
    continueShopping: 'Continue Shopping',
  },
  about: {
    kicker: 'Our Heritage & Craft',
    title: 'Beauty formulated with quiet reverence for skin',
    subtitle:
      "Founded at the intersection of Parisian color artistry and botanical skincare alchemy, noore'beauty crafts modern heirlooms for everyday radiance.",
    storyTitle: 'The Brand Story',
    storyP1:
      "noore'beauty began with a simple conviction: luminous color should never compromise skin health. Disappointed by heavy pigments that masked natural texture, our founders spent three years collaborating with botanical chemists to suspend mineral color inside cold-pressed rosehip, sea buckthorn, and hyaluronic nectar.",
    storyP2:
      'Each compact, glass dropper, and sculpted gold lipstick bullet is designed as an intimate object of calm—inviting you to slow down and savor five mindful minutes at your vanity.',
    missionTitle: 'Our Mission',
    missionBody:
      'To elevate daily beauty routines through clean, dermatologically tested formulations that nourish the skin barrier while delivering effortless editorial color.',
    visionTitle: 'Our Vision',
    visionBody:
      'A global beauty house celebrated across cultures—honoring diverse undertones, bilingual accessibility, and transparent botanical sourcing.',
    philosophyTitle: 'Beauty Philosophy',
    philosophyBody:
      'We believe radiance is never painted on; it is awakened. Our textures melt at skin temperature, letting freckles, glow, and natural vitality shine through.',
    qualityTitle: 'Ingredients & Purity Standards',
    qualityBody:
      '100% cruelty-free, paraben-free, and sulfate-free. Every batch undergoes stability testing and sources fair-trade damask rose, niacinamide, and biomimetic peptides.',
    valuesTitle: 'Pillars of the Maison',
    values: [
      {
        title: 'Botanical Integrity',
        desc: 'Cold-pressed plant actives preserve antioxidant potency without synthetic fillers.',
      },
      {
        title: 'Universal Undertones',
        desc: 'Shades calibrated across warm olive, golden beige, deep espresso, and fair neutral tones.',
      },
      {
        title: 'Refined Sustainability',
        desc: 'Recyclable frosted glass flacons and FSC-certified cream paper packaging.',
      },
    ],
  },
  contact: {
    kicker: 'Client Concierge',
    title: 'We are here to assist your ritual',
    subtitle: 'Questions about shade matching, sensitive skin ingredients, or your parcel? Reach our concierge team.',
    formTitle: 'Send a Private Note',
    nameLabel: 'Your Name',
    emailLabel: 'Email Address',
    subjectLabel: 'Subject',
    messageLabel: 'How may we help?',
    sendCta: 'Send Message',
    sentSuccess: 'Thank you. Our concierge will respond within 24 hours.',
    infoTitle: 'Atelier Directory',
    emailTitle: 'Concierge Email',
    phoneTitle: 'Telephone & WhatsApp',
    addressTitle: 'Flagship Salon',
    addressValue: '42 Clifton Pavilion, Gulberg III, Lahore & Rue Saint-Honoré Studio',
    hoursTitle: 'Atelier Hours',
    hoursValue: 'Monday – Saturday · 10:00 AM – 8:00 PM',
    faqTitle: 'Frequently Asked Questions',
    faqs: [
      {
        q: 'Do you offer Cash on Delivery (COD)?',
        a: 'Yes. Cash on Delivery is available nationwide with complimentary gift wrapping and sealed freshness guarantees.',
      },
      {
        q: "Are noore'beauty products suitable for sensitive skin?",
        a: 'All skincare and complexion formulas are dermatologist-tested, ultra-gentle, and free from parabens, drying alcohols, and mineral oils.',
      },
      {
        q: 'How can I find my exact foundation shade?',
        a: 'Each foundation page includes warm, neutral, and cool undertone descriptions. You may also contact our concierge for complimentary shade matching.',
      },
      {
        q: 'What is your return and exchange policy?',
        a: 'Unopened items may be exchanged or returned within 14 days of delivery. Damaged parcels are replaced immediately at zero cost.',
      },
    ],
  },
  wishlist: {
    title: 'Your Saved Wishlist',
    subtitle: 'Curated favorites saved for your next vanity ritual.',
    emptyTitle: 'Your wishlist has no saved items yet',
    emptyBody: 'Tap the heart icon on any lipstick, serum, or palette to save it here.',
    moveToBag: 'Move to Bag',
  },
  footer: {
    tagline: 'Botanical skincare and couture color crafted for quiet daily luxury.',
    shopColumn: 'Boutique',
    maisonColumn: 'The Maison',
    careColumn: 'Client Care',
    copyright: "© 2026 noore'beauty. All rights reserved.",
    privacy: 'Privacy Policy',
    shippingReturns: 'Shipping & Returns',
    terms: 'Terms & Conditions',
  },
  loyalty: {
    kicker: 'The Noore Glow Club',
    title: 'Every ritual earns quiet rewards',
    subtitle:
      'Collect Noor Points on every purchase, verified review, and saved favorite—redeemable immediately for boutique credits and complimentary shipping.',
    joinTitle: 'Activate Your Noore Club Pass',
    joinSubtitle: 'Join in seconds and receive +200 Welcome Noor Points immediately toward your first reward.',
    nameLabel: 'Your Full Name',
    emailLabel: 'Email Address',
    joinCta: 'Join & Claim +200 Points',
    welcomeGiftNote: 'Instant +200 pts welcome gift · No fees, ever',
    validationError: 'Please enter your name and a valid email address.',
    memberCardLabel: 'Digital Member Pass',
    availablePoints: 'Available Noor Points',
    lifetimePoints: 'Lifetime Points',
    pointsUnit: 'pts',
    nextTierProgress: 'points to next tier',
    topTierReached: 'Highest Atelier Tier Unlocked',
    tiersHeading: 'Membership Tiers',
    tiersSub: 'Your lifetime Noor Points unlock elevated earning multipliers and lower free-shipping thresholds.',
    tierNames: {
      pearl: 'Pearl Member',
      'rose-gold': 'Rose Gold Member',
      'royal-noor': 'Royal Noor Member',
    },
    tierPerks: {
      pearl: ['1× Noor Points on all orders', 'PKR 200 instant reward at 200 pts', 'Free shipping over PKR 3,500'],
      'rose-gold': ['1.5× Noor Points multiplier', 'Free shipping over PKR 2,000', 'Early access to new shade drops'],
      'royal-noor': ['2× Noor Points multiplier', 'Always-free nationwide delivery', 'Priority atelier gift wrapping'],
    },
    multiplierLabel: 'Earn Rate',
    rewardsHeading: 'Redeem Your Noor Points',
    rewardsSub: 'Apply a boutique credit directly to your shopping bag or checkout total.',
    redeemCta: 'Redeem Reward',
    appliedLabel: 'Applied to Bag',
    removeRewardCta: 'Remove & Refund Points',
    needMorePoints: 'more pts needed',
    joinFirstNote: 'Enroll above to unlock rewards',
    redeemedToast: 'Loyalty reward applied to your bag',
    earnHeading: 'Ways to Earn Noor Points',
    earnSub: 'Build your balance effortlessly with everyday beauty rituals.',
    earnWays: [
      {
        title: 'Boutique Orders',
        points: '1 pt / PKR 20',
        desc: 'Automatic points on every completed order, multiplied up to 2× by your tier.',
      },
      {
        title: 'Welcome Privilege',
        points: '+200 pts',
        desc: 'Credited immediately upon activating your complimentary Noore Glow Club pass.',
      },
      {
        title: 'Verified Reviews',
        points: '+50 pts',
        desc: 'Share your honest impressions on any product page after trying a shade or serum.',
      },
      {
        title: 'Curated Wishlist',
        points: '+75 pts',
        desc: 'Save your favorite essentials to your wishlist and claim a one-time styling bonus.',
      },
    ],
    claimWishlistBonus: 'Claim +75 Wishlist Bonus',
    wishlistNeedItem: 'Save an item in Shop first',
    bonusClaimed: 'Claimed',
    historyHeading: 'Points Activity Ledger',
    historyEmpty: 'Your earned and redeemed points will appear here.',
    cartPanelTitle: 'Noore Glow Club Reward',
    pointsWillEarn: 'This order earns',
    activeRewardLabel: 'Loyalty Credit',
    joinForWelcome: 'Join Noore Club (+200 pts welcome gift)',
    pointsEarnedOrderLabel: 'Noor Points Earned',
    productEarnNote: 'Noore Club members earn',
  },
};

