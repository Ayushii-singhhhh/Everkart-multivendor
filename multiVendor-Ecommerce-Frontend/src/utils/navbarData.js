// src/utils/navbarData.js
/**
 * Navigation Ribbon Items & Mega-Menu Hover Data
 * Organized as a centralized dummy data file for easy backend / API replacement.
 */

export const CATEGORY_ITEMS = [
  { id: 'all', name: 'ALL', path: '/' },
  { id: 'jewellery', name: 'JEWELLERY', path: '/customer/categories?vertical=jewellery', hasMegaMenu: true },
  { id: 'perfumes', name: 'PERFUMES', path: '/customer/categories?vertical=perfumes', hasMegaMenu: true },
  { id: 'cosmetics', name: 'COSMETICS', path: '/customer/categories?vertical=cosmetics', hasMegaMenu: true },
  { id: 'makeup', name: 'MAKEUP', path: '/customer/categories?vertical=makeup', hasMegaMenu: true },
  { id: 'watches', name: 'WATCHES', path: '/customer/categories?vertical=watches', hasMegaMenu: true },
  { id: 'brands', name: 'BRANDS', path: '/customer/categories?vertical=brands', hasMegaMenu: true },
  { id: 'accessories', name: 'ACCESSORIES', path: '/customer/categories?vertical=accessories', hasMegaMenu: true },
  { id: 'sale', name: 'SALE', path: '/customer/categories?vertical=sale', isSale: true, hasMegaMenu: true },
];

export const MEGA_MENU_DATA = {
  men: {
    title: "Men's Luxury Vault & Grooming",
    viewAllText: "View All Men's Collection",
    viewAllLink: '/customer/categories?vertical=men',
    featured: [
      'Niche Men Perfumes',
      'Fine Horology & Watches',
      'Gold Cufflinks & Rings',
      'Italian Shaving & Grooming',
      'Full-Grain Leather Wallets',
      'Titanium Designer Sunglasses',
    ],
    discover: [
      'Tom Ford Oud Wood Private Blend',
      'Creed Aventus Millésime Royal',
      'Bleu De Chanel Grand Parfum',
      'Cartier Santos-Dumont Gold Cuffs',
      'David Yurman Streamline Ring',
      'Rolex Daytona Oystersteel',
      'Acqua Di Parma Shave Cream',
      'Montblanc Meisterstück Cufflinks',
      'Bottega Veneta Intrecciato Wallet',
    ],
    curated: [
      'Oud Wood Smoky Amber Extraction',
      'Aventus Royal Batch Flacon',
      'Santos-Dumont 18K Beveled Cuffs',
      'Cosmograph Daytona Black Dial',
      'David Yurman Black Diamond Signet',
      'Collezione Barbiere Pure Bristle Kit',
    ],
    topBrands: [
      'Tom Ford',
      'Creed',
      'Cartier',
      'Rolex',
      'David Yurman',
      'Acqua Di Parma',
      'Montblanc',
      'Roja Parfums',
      'Le Labo',
      'Chanel Men',
      'Bottega Veneta',
    ],
    promo: {
      tag: "THE GENTLEMEN'S VAULT",
      title: 'Tom Ford & Creed',
      subtitle: 'Iconic Smoky Ouds, Aventus & 18K Cufflinks',
      image: 'https://images.unsplash.com/photo-1547887537-6158d64c35b3?auto=format&fit=crop&w=600&q=80',
      cta: "Shop Men's Vault",
      link: '/customer/categories?vertical=men',
    },
  },

  women: {
    title: "Women's Haute Joaillerie & Beauty",
    viewAllText: "View All Women's Collection",
    viewAllLink: '/customer/categories?vertical=women',
    featured: [
      'Fine Jewellery & Gold Bangles',
      'Haute Parfumerie & Extrait',
      'Couture Makeup Keepsake Vaults',
      'Clinical Facial Creams & Serums',
      'Evening Clutches & Vanity Cases',
      'Silk Twill Scarves & Accessories',
    ],
    discover: [
      'Van Cleef Vintage Alhambra Clovers',
      'Cartier Love 18K Gold Bangle',
      'Baccarat Rouge 540 Extrait',
      'Dior Backstage Rosy Glow Blush',
      'La Mer Miracle Broth Face Cream',
      'Tiffany Soleste Diamond Halo Ring',
      'YSL Couture Mini Clutch Palette',
      'Charlotte Tilbury Magic Cream',
      'Rhode Peptide Glazing Fluid',
    ],
    curated: [
      'Alhambra 5-Motif Golden Clovers',
      'Love Bracelet 18K Yellow Gold',
      'Baccarat Rouge 540 Grand Sillage',
      'Dior Rouge Velvet Refillable Set',
      'Crème de la Mer 60ml Ultra-Rich',
      'Soleste Cushion Sapphire Halo Ring',
    ],
    topBrands: [
      'Cartier',
      'Van Cleef & Arpels',
      'Tiffany & Co.',
      'Maison Francis Kurkdjian',
      'Dior Beauty',
      'La Mer',
      'YSL Beauty',
      'Charlotte Tilbury',
      'Chanel',
      'Bulgari',
      'Rare Beauty',
    ],
    promo: {
      tag: 'HAUTE COUTURE FOR HER',
      title: 'Van Cleef & Dior',
      subtitle: 'Precious Mother-of-Pearl & Couture Lipsticks',
      image: 'https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?auto=format&fit=crop&w=600&q=80',
      cta: "Explore Women's",
      link: '/customer/categories?vertical=women',
    },
  },

  jewellery: {
    title: 'High & Fine Jewellery',
    viewAllText: 'View All Jewellery',
    viewAllLink: '/customer/categories?vertical=jewellery',
    featured: [
      '18K Gold Bracelets & Bangles',
      'Diamond Solitaire & Halo Rings',
      'Pendant & Choker Necklaces',
      'Drop & Stud Gemstone Earrings',
      'Pavé Diamond Serpenti Bands',
      'Men’s Solid Gold Cufflinks',
    ],
    discover: [
      'Cartier Love & Juste un Clou',
      'Van Cleef & Arpels Vintage Alhambra',
      'Tiffany & Co. Soleste Halo',
      'Bulgari Serpenti Viper Coil',
      'Boucheron Quatre Collections',
      'Harry Winston Emerald Cuts',
      'Messika Move Uno Diamond Cord',
      'Graff Butterfly Silhouette Studs',
    ],
    curated: [
      'Cartier Love 18K Yellow Gold Bangle',
      'Van Cleef Alhambra Mother-of-Pearl',
      'Tiffany Soleste Diamond Halo Ring',
      'Bulgari Serpenti Rose Gold Band',
      'Cartier Santos 18K Gold Cufflinks',
      'David Yurman Diamond Signet Ring',
    ],
    topBrands: [
      'Cartier',
      'Van Cleef & Arpels',
      'Tiffany & Co.',
      'Bulgari',
      'Boucheron',
      'Harry Winston',
      'Chopard',
      'Piaget',
      'David Yurman',
      'Messika',
      'Graff',
    ],
    promo: {
      tag: 'HAUTE JOAILLERIE',
      title: 'Cartier & Van Cleef',
      subtitle: 'Certified Masterpieces in 18K Gold & Diamonds',
      image: 'https://images.unsplash.com/photo-1611591475152-47eac9dc6ff4?auto=format&fit=crop&w=600&q=80',
      cta: 'Explore Jewellery',
      link: '/customer/categories?vertical=jewellery',
    },
  },

  perfumes: {
    title: 'Niche Fragrances & Haute Parfumerie',
    viewAllText: 'View All Perfumes',
    viewAllLink: '/customer/categories?vertical=perfumes',
    featured: [
      'Extrait de Parfum Connoisseur',
      'Eau de Parfum Grand Flacons',
      'Oud Wood & Amber Extractions',
      'Floral & Bulgarian Rose Blends',
      'Smoky Birch & White Ambergris',
      'Citrus & Neroli Fresh Elixirs',
    ],
    discover: [
      'Maison Francis Kurkdjian Baccarat 540',
      'Creed Aventus Millésime Royal',
      'Tom Ford Tobacco Vanille & Lost Cherry',
      'Tom Ford Oud Wood Private Blend',
      'Kilian Paris Angels Share Cognac',
      'Roja Parfums Elysium Cologne',
      'Byredo Gypsy Water & Bal d’Afrique',
      'Diptyque Philosykos Fig & Cypress',
      'Le Labo Santal 33 Smoky Cardamom',
    ],
    curated: [
      'Baccarat Rouge 540 Extrait de Parfum',
      'Creed Aventus Royal Batch Allocation',
      'Tom Ford Lost Cherry Eau de Parfum',
      'Tom Ford Oud Wood 100ml Flacon',
      'Kilian Angels Share French Oak Barrel',
      'Parfums de Marly Delina Exclusif',
    ],
    topBrands: [
      'Maison Francis Kurkdjian',
      'Creed',
      'Tom Ford',
      'Kilian Paris',
      'Roja Parfums',
      'Byredo',
      'Diptyque',
      'Le Labo',
      'Parfums de Marly',
      'Clive Christian',
      'Xerjoff',
    ],
    promo: {
      tag: 'GRASSE & PARIS DISTILLATION',
      title: 'Baccarat Rouge 540 & Aventus',
      subtitle: 'Cold-Pressed Rare Botanical Extraits',
      image: 'https://images.unsplash.com/photo-1541643600914-78b084683601?auto=format&fit=crop&w=600&q=80',
      cta: 'Explore Fragrances',
      link: '/customer/categories?vertical=perfumes',
    },
  },

  cosmetics: {
    title: 'Luxury Cosmetics & Clinical Skincare',
    viewAllText: 'View All Cosmetics',
    viewAllLink: '/customer/categories?vertical=cosmetics',
    featured: [
      'Miracle Face Creams & Balms',
      'Cell-Renewing Youth Serums',
      'Hydrating Treatment Essences',
      'Overnight Recovery Masks',
      'Peptide Eye Contour Concentrates',
      'Gentle Balancing Face Toners',
    ],
    discover: [
      'La Mer Crème de la Mer Ultra-Rich',
      'Estée Lauder Advanced Night Repair',
      'Charlotte Tilbury Magic Cream',
      'Rhode Skin Peptide Glazing Treatment',
      'Guerlain Orchidée Impériale Cream',
      'Augustinus Bader The Rich Cream',
      'SK-II Facial Treatment Pitera Essence',
      'Sisley Paris Black Rose Face Oil',
    ],
    curated: [
      'La Mer Moisturizing Cream 60ml',
      'Charlotte Tilbury Magic Cream & Serum',
      'Rhode Glazing Milk & Peptide Tint',
      'Estée Lauder Multi-Recovery Complex',
      'Sisley Paris Black Rose Precious Oil',
      'Chanel Sublimage L’Extrait High Concentrate',
    ],
    topBrands: [
      'La Mer',
      'Charlotte Tilbury',
      'Estée Lauder',
      'Chanel Skincare',
      'Dior Prestige',
      'Guerlain',
      'Augustinus Bader',
      'Rhode Skin',
      'Sisley Paris',
      'SK-II',
      'Biologique Recherche',
    ],
    promo: {
      tag: 'CLINICAL RADIANCE',
      title: 'La Mer & Charlotte Tilbury',
      subtitle: 'Legendary Miracle Broth & BioNymph Peptides',
      image: 'https://images.unsplash.com/photo-1596462502278-27bfdc403348?auto=format&fit=crop&w=600&q=80',
      cta: 'Explore Cosmetics',
      link: '/customer/categories?vertical=cosmetics',
    },
  },

  makeup: {
    title: 'Couture Women Makeup & Vaults',
    viewAllText: 'View All Makeup',
    viewAllLink: '/customer/categories?vertical=makeup',
    featured: [
      'Refillable Floral Lipsticks',
      'Couture Quads & Eyeshadow Palettes',
      'Dewy Liquid Blush & Silk Highlighter',
      'Luminous Foundation & Tint Fluids',
      'Universal Illuminating Powders',
      'Waterproof Precision Brow Liners',
    ],
    discover: [
      'Dior Rouge Couture Color Keepsake',
      'Dior Backstage Rosy Glow Blush',
      'YSL Couture Mini Clutch Palette',
      'Rare Beauty Soft Pinch Liquid Blush',
      'Fenty Beauty Gloss Bomb Universal',
      'Charlotte Tilbury Pillow Talk Quad',
      'Pat McGrath Labs Mothership Palettes',
      'Tom Ford Eye Color Quad Metallic',
    ],
    curated: [
      'Dior Rouge Couture Color Vault Box',
      'YSL Rouge Pur Couture Slim Velvet',
      'Rare Beauty Dewy Liquid Blush Set',
      'Charlotte Tilbury Pillow Talk Luxury Quad',
      'Fenty Diamond Bomb Baby Shimmer',
      'Huda Beauty Empowered Eyeshadow Case',
    ],
    topBrands: [
      'Dior Beauty',
      'YSL Beauty',
      'Rare Beauty',
      'Charlotte Tilbury',
      'Fenty Beauty',
      'Tom Ford Beauty',
      'Chanel Beauty',
      'Pat McGrath Labs',
      'NARS',
      'Huda Beauty',
      'MAC Cosmetics',
    ],
    promo: {
      tag: 'RUNWAY MAKEUP VAULTS',
      title: 'Dior & YSL Couture',
      subtitle: 'Ultra-Pigmented Lipsticks & Keepsake Cases',
      image: 'https://images.unsplash.com/photo-1586495777744-4413f21062fa?auto=format&fit=crop&w=600&q=80',
      cta: 'Shop Women Makeup',
      link: '/customer/categories?vertical=makeup',
    },
  },

  watches: {
    title: 'Haute Horology & Fine Timepieces',
    viewAllText: 'View All Watches',
    viewAllLink: '/customer/categories?vertical=watches',
    featured: [
      'Tourbillons & Grand Complications',
      'Oystersteel Racing Chronographs',
      'Perpetual Calendars & Moonphases',
      'Skeletonized Architectural Movements',
      'Diving & Professional Tool Watches',
      'Ultra-Thin Gold Dress Watches',
    ],
    discover: [
      'Rolex Cosmograph Daytona 116500LN',
      'Rolex Submariner Date Cerachrom',
      'Audemars Piguet Royal Oak 15500ST',
      'Patek Philippe Nautilus 5711/1A',
      'Vacheron Constantin Overseas Automatic',
      'Omega Speedmaster Professional Moonwatch',
      'Cartier Santos De Cartier Medium',
      'IWC Portugieser Chronograph',
    ],
    curated: [
      'Rolex Daytona Oystersteel Black Dial',
      'Audemars Piguet Royal Oak Tapisserie',
      'Patek Philippe Nautilus Blue Sunburst',
      'Cartier Santos 18K Yellow Gold Bezel',
      'Omega Speedmaster Master Chronometer',
      'Rolex GMT-Master II Jubilee Cerachrom',
    ],
    topBrands: [
      'Rolex',
      'Patek Philippe',
      'Audemars Piguet',
      'Vacheron Constantin',
      'Cartier Horology',
      'Omega',
      'IWC Schaffhausen',
      'Jaeger-LeCoultre',
      'A. Lange & Söhne',
      'Tudor',
      'Breitling',
    ],
    promo: {
      tag: 'CERTIFIED CHRONOMETERS',
      title: 'Rolex & Audemars Piguet',
      subtitle: 'Verified Oystersteel & Perpetual Movements',
      image: 'https://images.unsplash.com/photo-1522335789203-aabd1fc54bc9?auto=format&fit=crop&w=600&q=80',
      cta: 'Explore Horology',
      link: '/customer/categories?vertical=watches',
    },
  },

  brands: {
    title: 'Certified Luxury Ateliers & Houses',
    viewAllText: 'View All Ateliers',
    viewAllLink: '/customer/categories?vertical=brands',
    featured: [
      'Place Vendôme High Jewellery Maisons',
      'Grasse French Parfumerie Ateliers',
      'Genève Swiss Horology Manufactures',
      'Parisian Couture Beauty Houses',
      'Italian Fine Leather Craft Workshops',
      'Independent Botanical Extraction Labs',
    ],
    discover: [
      'Cartier Paris 1847',
      'Van Cleef & Arpels Place Vendôme',
      'Maison Francis Kurkdjian Paris',
      'House of Creed London 1760',
      'Manufacture Rolex Genève',
      'La Mer Bio-Fermentation Labs',
      'Christian Dior Couture Paris',
      'Yves Saint Laurent Beauté',
    ],
    curated: [
      'Cartier Heritage 18K Masterpieces',
      'Van Cleef Golden Clover Editions',
      'Baccarat 540 Certified Allocations',
      'Rolex Certified Pre-Owned Vault',
      'La Mer Cell-Renewing Miracle Broth',
      'Charlotte Tilbury Red Carpet Backstage',
    ],
    topBrands: [
      'Cartier',
      'Van Cleef & Arpels',
      'Tiffany & Co.',
      'Maison Francis Kurkdjian',
      'Creed',
      'Tom Ford',
      'Rolex',
      'La Mer',
      'Dior',
      'YSL',
      'Bulgari',
      'Byredo',
    ],
    promo: {
      tag: 'MAISON ALLOCATIONS',
      title: 'Place Vendôme & Paris',
      subtitle: 'Direct Allocations from Certified Luxury Ateliers',
      image: 'https://images.unsplash.com/photo-1611591475152-47eac9dc6ff4?auto=format&fit=crop&w=600&q=80',
      cta: 'View All Brands',
      link: '/customer/categories?vertical=brands',
    },
  },

  sale: {
    title: 'Private Archive & Member Allocations',
    viewAllText: 'View All Private Reductions',
    viewAllLink: '/customer/categories?vertical=sale',
    featured: [
      'Rare Fragrance Flacons (Up to 25% Off)',
      'Fine Jewellery Private Drops',
      'Couture Makeup Gift Sets & Duos',
      'Luxury Skincare Discovery Kits',
      'End-of-Season Horology Allocations',
      'Private Archival Collector Cases',
    ],
    discover: [
      'Tom Ford Private Blend (25% Off)',
      'Dior Rouge Couture Vault (30% Off)',
      'Creed Aventus Travel Flacon Bundles',
      'Charlotte Tilbury Glow Duos',
      'Acqua Di Parma Luxury Shave Kits',
      'Rare Beauty Soft Pinch Mini Sets',
      'Van Cleef Certified Archive Access',
      'Cartier Santos Accessories Archive',
    ],
    curated: [
      'Tom Ford Oud Wood 50ml Edition',
      'Dior Backstage Rosy Glow Set',
      'La Mer Miracle Broth Discovery Kit',
      'YSL Rouge Pur Couture Duo Box',
      'Creed Queen of Silk 75ml Flacon',
      'Cartier 18K Cufflinks Archive Piece',
    ],
    topBrands: [
      'Tom Ford',
      'Dior Beauty',
      'Creed',
      'YSL Beauty',
      'Charlotte Tilbury',
      'La Mer',
      'Acqua Di Parma',
      'Rare Beauty',
      'Cartier',
      'Kilian Paris',
    ],
    promo: {
      tag: 'PRIVATE ARCHIVE ALLOCATION',
      title: 'Exclusive Member Reductions',
      subtitle: 'Up to 30% Off End-of-Season Luxury Inventory',
      image: 'https://images.unsplash.com/photo-1541643600914-78b084683601?auto=format&fit=crop&w=600&q=80',
      cta: 'Access Vault',
      link: '/customer/categories?vertical=sale',
    },
  },

  accessories: {
    title: 'Designer Accessories & Fine Leather',
    viewAllText: 'View All Accessories',
    viewAllLink: '/customer/categories?vertical=accessories',
    featured: [
      'Fine Leather Handbags',
      'Designer Wallets & Cardholders',
      'Luxury Belts & 18K Buckles',
      'Titanium Sunglasses & Shades',
      'Silk Twill Square Scarves',
      'High Jewellery Accents',
    ],
    discover: [
      'Hermès Birkin 25 Gold Hardware',
      'Goyard Saint Louis PM Tote',
      'Cartier Panthère Sunglasses',
      'Bottega Veneta Intrecciato Wallet',
      'Chanel Quilted Vanity Case',
      'Dior Saddle Pouch Leather',
      'Chrome Hearts Leather Card Case',
      'Jacques Marie Mage Limited Shades',
    ],
    curated: [
      'Hermès Birkin Togo Leather 25',
      'Goyard Chevron Black/Tan Tote',
      'Cartier Gold Trim Aviator Shades',
      'Bottega Veneta Cassette Crossbody',
      'Chanel Classic Flap Wallet',
      'Dior Oblique Jacquard Strap',
    ],
    topBrands: [
      'Hermès',
      'Goyard',
      'Cartier',
      'Bottega Veneta',
      'Chanel',
      'Dior',
      'Gucci',
      'Prada',
      'Chrome Hearts',
      'Jacques Marie Mage',
    ],
    promo: {
      tag: 'FINE LEATHER VAULT',
      title: 'Hermès & Goyard Allocations',
      subtitle: 'Verified Authentic Haute Leathercraft',
      image: 'https://images.unsplash.com/photo-1548036328-c9fa89d128fa?auto=format&fit=crop&w=600&q=80',
      cta: 'Explore Accessories',
      link: '/customer/categories?vertical=accessories',
    },
  },
};

const API_ORIGIN = (
  import.meta.env.VITE_API_BASE_URL || 'https://vendor.starchainlabs.in/api/'
).replace(/\/api\/?$/, '');

/**
 * Guarantees a local static fallback image stored under /public/images
 * so mega-menu cards never render broken images when API media is missing or fails.
 */
export const getCategoryLocalFallbackImage = (categoryName = '') => {
  const n = String(categoryName).toLowerCase();
  if (n.includes('shoe') || n.includes('sneaker') || n.includes('footwear')) {
    return '/images/shoes/shoe-view-1.jpg';
  }
  if (n.includes('lipstick') || n.includes('makeup') || n.includes('lip')) {
    return '/images/luxury/cat_makeup.jpg';
  }
  if (n.includes('face') || n.includes('oil') || n.includes('skin') || n.includes('serum') || n.includes('cosmetic')) {
    return '/images/luxury/cat_skincare.jpg';
  }
  if (n.includes('perfume') || n.includes('fragrance') || n.includes('scent') || n.includes('candle')) {
    return '/images/luxury/cat_perfume.jpg';
  }
  if (n.includes('jewel') || n.includes('jwell') || n.includes('ring') || n.includes('watch')) {
    return '/images/products/golden_wrist.jpg';
  }
  if (n.includes('bag') || n.includes('accessor') || n.includes('leather')) {
    return '/images/luxury/cat_bags.jpg';
  }
  if (n.includes('saree') || n.includes('ethnic') || n.includes('festive')) {
    return '/images/luxury/feat_new3.jpg';
  }
  if (n.includes('dress') || n.includes('apparel') || n.includes('shirt') || n.includes('cloth') || n.includes('fashion')) {
    return '/images/luxury/feat_new2.jpg';
  }
  return '/images/luxury/hero_arch.jpg';
};

/**
 * Resolves a dynamic category image URL cleanly, normalizing relative server paths
 * and filtering invalid placeholders before falling back to local static media.
 */
export const resolveCategoryImageUrl = (category) => {
  if (!category || typeof category !== 'object') return getCategoryLocalFallbackImage('');

  const rawCandidates = [
    category.image,
    category.thumbnail,
    category.banner,
    category.img,
    category.icon,
    Array.isArray(category.images) ? category.images[0] : null,
  ];

  for (const candidate of rawCandidates) {
    let urlStr = '';
    if (typeof candidate === 'string') {
      urlStr = candidate.trim();
    } else if (candidate && typeof candidate === 'object') {
      urlStr = String(candidate.url || candidate.secure_url || candidate.src || candidate.path || '').trim();
    }

    if (!urlStr || ['null', 'undefined', '[object Object]', 'none', 'N/A'].includes(urlStr)) {
      continue;
    }

    if (/^(https?:|data:|blob:)/i.test(urlStr)) {
      return urlStr;
    }
    if (urlStr.startsWith('/images/')) {
      return urlStr;
    }
    const cleanPath = urlStr.replace(/^\/+/, '');
    return `${API_ORIGIN}/${cleanPath}`;
  }

  return getCategoryLocalFallbackImage(category.name || category.slug || '');
};

const STATIC_SUBCATEGORY_PRESETS = [
  {
    match: ['saree', 'ethnic'],
    items: [
      'Banarasi Silk Sarees',
      'Kanjeevaram Heritage',
      'Organza & Tissue Drapes',
      'Chanderi Handloom',
      'Bridal Zari Editions',
      'Festive Silk Classics',
    ],
  },
  {
    match: ['jwell', 'jewel'],
    items: MEGA_MENU_DATA.jewellery.featured,
  },
  {
    match: ['ring'],
    items: [
      'Diamond Solitaire Rings',
      '18K Gold Stacking Bands',
      'Cocktail & Statement Rings',
      'Gemstone Signet Rings',
      'Eternity Platinum Bands',
    ],
  },
  {
    match: ['lipstick', 'lip'],
    items: [
      'Matte Velvet Lipsticks',
      'High-Shine Lip Gloss',
      'Hydrating Satin Shades',
      'Peptide Lip Oils & Balms',
      'Couture Lip Kits & Vaults',
    ],
  },
  {
    match: ['face', 'oil', 'skin', 'serum', 'cosmetic'],
    items: MEGA_MENU_DATA.cosmetics.featured,
  },
  {
    match: ['candle'],
    items: [
      'Oud & Amber Soy Candles',
      'French Botanical Blends',
      'Hand-Poured Ceramic Vessels',
      'Luxury Home Diffusers',
      'Festive Candle Gift Sets',
    ],
  },
  {
    match: ['dress', 'apparel', 'cloth', 'shirt', 'fashion'],
    items: [
      'Silk Midi & Maxi Dresses',
      'Evening & Cocktail Edits',
      'Tailored Linen & Resort',
      'Designer Festive Silhouettes',
      'Runway Capsule Drops',
    ],
  },
  {
    match: ['sneaker', 'shoe', 'footwear'],
    items: [
      'Low-Top Atelier Sneakers',
      'Handcrafted Leather Trainers',
      'Minimalist Court Classics',
      'Limited Archive Drops',
      'Heritage Suede Runners',
    ],
  },
  {
    match: ['perfume', 'fragrance', 'scent'],
    items: MEGA_MENU_DATA.perfumes.featured,
  },
  {
    match: ['makeup'],
    items: MEGA_MENU_DATA.makeup.featured,
  },
  {
    match: ['watch', 'horology'],
    items: MEGA_MENU_DATA.watches.featured,
  },
  {
    match: ['bag', 'accessor', 'leather'],
    items: MEGA_MENU_DATA.accessories.featured,
  },
];

/**
 * Returns static curated subcategories when an API category returns an empty items list.
 */
export const getFallbackSubcategories = (categoryName = '') => {
  const n = String(categoryName).toLowerCase().trim();
  const matched = STATIC_SUBCATEGORY_PRESETS.find((preset) =>
    preset.match.some((kw) => n.includes(kw))
  );
  const labels = matched
    ? matched.items
    : [
        `Signature ${categoryName || 'Luxury'} Edits`,
        `Bestselling ${categoryName || 'Pieces'}`,
        'Limited Atelier Drops',
        'Curated Gift Sets',
        'New Season Arrivals',
      ];

  return labels.map((label, idx) => ({
    id: `static-sub-${n.replace(/[^a-z0-9]/g, '-') || 'cat'}-${idx}`,
    name: label,
    isStaticFallback: true,
  }));
};


