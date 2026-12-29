import bcrypt from 'bcryptjs';
import { find, insert, generateObjectId } from './store.js';
import { getOrCreateWallet } from '../services/domain.service.js';

export async function ensureSeeded() {
  const existingAdmins = find('admins');
  if (existingAdmins.length > 0) return;

  console.log('Seeding initial database...');

  const adminPass = await bcrypt.hash('Admin@123', 10);
  const userPass = await bcrypt.hash('Password@123', 10);

  // 1. Admin & SubAdmin
  insert('admins', {
    _id: '660000000000000000000101',
    name: 'Super Admin',
    email: 'admin@vendora.com',
    phone: '9876543210',
    password: adminPass,
    role: 'admin',
    status: 'active',
  });

  insert('subadmins', {
    _id: '660000000000000000000102',
    name: 'Operations SubAdmin',
    email: 'subadmin@vendora.com',
    phone: '9876543211',
    password: adminPass,
    role: 'subadmin',
    permissions: ['influencers', 'orders'],
    status: 'active',
  });

  // 2. Demo Vendor
  const vendor = insert('vendors', {
    _id: '660000000000000000000201',
    name: 'Maison Royale',
    businessName: 'Maison Royale Atelier',
    email: 'vendor@vendora.com',
    phone: '9876543212',
    password: userPass,
    role: 'vendor',
    kycStatus: 'approved',
    status: 'active',
  });
  getOrCreateWallet('vendor', vendor._id);

  // 3. Demo Customer
  const customer = insert('users', {
    _id: '660000000000000000000301',
    name: 'Aarav Sharma',
    email: 'customer@vendora.com',
    phone: '9876543213',
    password: userPass,
    role: 'user',
    referralCode: 'USR00001',
    kycStatus: 'approved',
    status: 'active',
  });
  getOrCreateWallet('user', customer._id);

  // 4. Demo Influencer
  const influencer = insert('influencers', {
    _id: '660000000000000000000401',
    name: 'Ananya Verma',
    email: 'influencer@vendora.com',
    phone: '9876543214',
    password: userPass,
    handle: '@ananyaluxury',
    niche: 'Luxury Fashion & Watches',
    country: 'India',
    state: 'Maharashtra',
    city: 'Mumbai',
    chargePerReel: 5000,
    referralCode: 'INF00001',
    role: 'influencer',
    kycStatus: 'approved',
    status: 'active',
  });
  getOrCreateWallet('influencer', influencer._id);

  // 5. Categories & Subcategories
  const catWatches = insert('categories', {
    _id: '660000000000000000000501',
    name: 'Luxury Watches',
    slug: 'luxury-watches',
    description: 'Swiss & heritage timepieces',
    image: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=600',
    isActive: true,
    isHome: true,
  });

  const catFashion = insert('categories', {
    _id: '660000000000000000000502',
    name: 'Designer Apparel',
    slug: 'designer-apparel',
    description: 'Curated classic and couture fashion',
    image: 'https://images.unsplash.com/photo-1445205170230-053b83016050?w=600',
    isActive: true,
    isHome: true,
  });

  const subWatches = insert('subcategories', {
    _id: '660000000000000000000601',
    name: 'Chronographs',
    slug: 'chronographs',
    categoryId: catWatches._id,
    category: catWatches._id,
    description: 'Precision chronograph watches',
    image: 'https://images.unsplash.com/photo-1522312346375-d1a52e2b99b3?w=600',
    isActive: true,
  });

  const subApparel = insert('subcategories', {
    _id: '660000000000000000000602',
    name: 'Evening Wear',
    slug: 'evening-wear',
    categoryId: catFashion._id,
    category: catFashion._id,
    description: 'Tailored evening attire',
    image: 'https://images.unsplash.com/photo-1539533018447-63fcce2678e3?w=600',
    isActive: true,
  });

  // 5b. 8 More Categories (Total 10 Categories for Shop by Category & Navbar)
  const extraCategories = [
    {
      _id: '660000000000000000000503',
      name: 'Fashion',
      slug: 'fashion',
      description: 'Seasonal apparel & everyday wardrobe',
      image: 'https://images.unsplash.com/photo-1490481651871-ab68de25d43d?w=800',
    },
    {
      _id: '660000000000000000000504',
      name: 'Electronics',
      slug: 'electronics',
      description: 'Audio, wearables & smart tech',
      image: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=800',
    },
    {
      _id: '660000000000000000000505',
      name: 'Beauty',
      slug: 'beauty',
      description: 'Skincare, cosmetics & self-care',
      image: 'https://images.unsplash.com/photo-1596462502278-27bfdc403348?w=800',
    },
    {
      _id: '660000000000000000000506',
      name: 'Home & Living',
      slug: 'home-living',
      description: 'Lighting, decor & modern living',
      image: 'https://images.unsplash.com/photo-1513694203232-719a280e022f?w=800',
    },
    {
      _id: '660000000000000000000507',
      name: 'Footwear',
      slug: 'footwear',
      description: 'Sneakers, loafers & artisanal shoes',
      image: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=800',
    },
    {
      _id: '660000000000000000000508',
      name: 'Bags & Luggage',
      slug: 'bags-luggage',
      description: 'Totes, crossbodies & travel gear',
      image: 'https://images.unsplash.com/photo-1584917865442-de89df76afd3?w=800',
    },
    {
      _id: '660000000000000000000509',
      name: 'Jewellery',
      slug: 'jewellery',
      description: 'Fine rings, bracelets & necklaces',
      image: 'https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?w=800',
    },
    {
      _id: '660000000000000000000510',
      name: 'Fragrances',
      slug: 'fragrances',
      description: 'Signature eau de parfum & colognes',
      image: 'https://images.unsplash.com/photo-1594035910387-fea47794261f?w=800',
    },
    {
      _id: '660000000000000000000511',
      name: 'Fitness & Sports',
      slug: 'fitness-sports',
      description: 'Activewear, gear & wellness essentials',
      image: 'https://images.unsplash.com/photo-1517836357463-d25dfeac3438?w=800',
    },
    {
      _id: '660000000000000000000512',
      name: 'Kids & Baby',
      slug: 'kids-baby',
      description: 'Playful apparel, toys & nursery picks',
      image: 'https://images.unsplash.com/photo-1515488042361-ee00e0ddd4e4?w=800',
    },
    {
      _id: '660000000000000000000513',
      name: 'Books & Stationery',
      slug: 'books-stationery',
      description: 'Curated reads, journals & desk tools',
      image: 'https://images.unsplash.com/photo-1512820790803-83ca734da794?w=800',
    },
    {
      _id: '660000000000000000000514',
      name: 'Eyewear',
      slug: 'eyewear',
      description: 'Polarized sunglasses & optical frames',
      image: 'https://images.unsplash.com/photo-1572635196237-14b3f281503f?w=800',
    },
  ];

  extraCategories.forEach((c, idx) => {
    insert('categories', {
      ...c,
      isActive: true,
      isHome: true,
    });
    insert('subcategories', {
      _id: `6600000000000000000006${String(10 + idx).padStart(2, '0')}`,
      name: `${c.name} Essentials`,
      slug: `${c.slug}-essentials`,
      categoryId: c._id,
      category: c._id,
      description: c.description,
      image: c.image,
      isActive: true,
    });
  });

  // 6. Products & Variants (Classic + Luxury)
  const p1 = insert('products', {
    _id: '660000000000000000000701',
    vendorId: vendor._id,
    name: 'Chronomaster Heritage Automatic',
    brand: 'Maison Royale',
    shortDescription: 'Sapphire crystal Swiss automatic chronograph',
    description: 'Crafted with 316L brushed steel and sapphire glass.',
    categoryId: catWatches._id,
    subCategoryId: subWatches._id,
    isFeatured: true,
    isLuxury: true,
    luxuryStatus: 'approved',
    gender: 'male',
    images: ['https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=800'],
    status: 'approved',
    isActive: true,
    soldCount: 42,
  });

  insert('variants', {
    _id: '660000000000000000000801',
    productId: p1._id,
    value: '42mm Steel',
    weightUnit: 'mm',
    attributes: { color: 'Silver', strap: 'Stainless Steel' },
    mrp: 45000,
    discountType: 'percentage',
    discountValue: 10,
    stock: 15,
    images: ['https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=800'],
    sku: 'MR-CHR-42',
  });

  const p2 = insert('products', {
    _id: '660000000000000000000702',
    vendorId: vendor._id,
    name: 'Cashmere Tailored Overcoat',
    brand: 'Atelier Noir',
    shortDescription: 'Classic double-breasted wool-cashmere coat',
    description: 'Everyday classic luxury outerwear.',
    categoryId: catFashion._id,
    subCategoryId: subApparel._id,
    isFeatured: true,
    isLuxury: false,
    luxuryStatus: 'none',
    gender: 'female',
    images: ['https://images.unsplash.com/photo-1539533018447-63fcce2678e3?w=800'],
    status: 'approved',
    isActive: true,
    soldCount: 28,
  });

  insert('variants', {
    _id: '660000000000000000000802',
    productId: p2._id,
    value: 'M',
    weightUnit: 'size',
    attributes: { color: 'Camel', size: 'M' },
    mrp: 12000,
    discountType: 'percentage',
    discountValue: 15,
    stock: 25,
    images: ['https://images.unsplash.com/photo-1539533018447-63fcce2678e3?w=800'],
    sku: 'AN-COAT-M',
  });

  const p3 = insert('products', {
    _id: '660000000000000000000703',
    vendorId: vendor._id,
    name: 'Classic Leather Chronograph',
    brand: 'Everkart Studio',
    shortDescription: 'Everyday stainless steel & Italian leather watch',
    description: 'Versatile classic timepiece for daily wear.',
    categoryId: catWatches._id,
    subCategoryId: subWatches._id,
    isFeatured: true,
    isLuxury: false,
    luxuryStatus: 'none',
    gender: 'male',
    type: 'male',
    images: ['https://images.unsplash.com/photo-1522312346375-d1a52e2b99b3?w=800'],
    status: 'approved',
    isActive: true,
    soldCount: 35,
  });

  insert('variants', {
    _id: '660000000000000000000803',
    productId: p3._id,
    value: '40mm',
    weightUnit: 'mm',
    attributes: { color: 'Brown', strap: 'Leather' },
    mrp: 8500,
    discountType: 'percentage',
    discountValue: 20,
    stock: 30,
    images: ['https://images.unsplash.com/photo-1522312346375-d1a52e2b99b3?w=800'],
    sku: 'EK-WCH-40',
  });

  const p4 = insert('products', {
    _id: '660000000000000000000704',
    vendorId: vendor._id,
    name: 'Minimalist Unisex Weekender Tote',
    brand: 'Everkart Essentials',
    shortDescription: 'Water-resistant canvas & leather trim tote',
    description: 'Designed for everyday travel and work.',
    categoryId: catFashion._id,
    subCategoryId: subApparel._id,
    isFeatured: true,
    isLuxury: false,
    luxuryStatus: 'none',
    gender: 'other',
    type: 'other',
    images: ['https://images.unsplash.com/photo-1548036328-c9fa89d128fa?w=800'],
    status: 'approved',
    isActive: true,
    soldCount: 51,
  });

  insert('variants', {
    _id: '660000000000000000000804',
    productId: p4._id,
    value: 'Standard',
    weightUnit: 'unit',
    attributes: { color: 'Navy' },
    mrp: 4999,
    discountType: 'percentage',
    discountValue: 10,
    stock: 40,
    images: ['https://images.unsplash.com/photo-1548036328-c9fa89d128fa?w=800'],
    sku: 'EK-TOTE-01',
  });

  // 6b. 10 Additional Classic Featured Products
  const extraFeatured = [
    {
      _id: '660000000000000000000705',
      name: 'Merino Wool Crewneck Sweater',
      brand: 'Everkart Studio',
      shortDescription: 'Fine-knit breathable merino pullover',
      categoryId: catFashion._id,
      subCategoryId: subApparel._id,
      gender: 'male',
      mrp: 4499,
      discountValue: 15,
      image: 'https://images.unsplash.com/photo-1620799140408-edc6dcb6d633?w=800',
      sku: 'EK-SW-05',
    },
    {
      _id: '660000000000000000000706',
      name: 'Silk Pleated Midi Dress',
      brand: 'Atelier Noir',
      shortDescription: 'Fluid silhouette satin-finish midi dress',
      categoryId: catFashion._id,
      subCategoryId: subApparel._id,
      gender: 'female',
      mrp: 6999,
      discountValue: 20,
      image: 'https://images.unsplash.com/photo-1595777457583-95e059d581b8?w=800',
      sku: 'EK-DR-06',
    },
    {
      _id: '660000000000000000000707',
      name: 'Wireless Noise-Cancelling Headphones',
      brand: 'SoundCore Pro',
      shortDescription: '40-hour battery studio wireless headphones',
      categoryId: catWatches._id,
      subCategoryId: subWatches._id,
      gender: 'other',
      mrp: 11999,
      discountValue: 25,
      image: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=800',
      sku: 'EK-HP-07',
    },
    {
      _id: '660000000000000000000708',
      name: 'Polarized Aviator Sunglasses',
      brand: 'Optica Milan',
      shortDescription: 'Lightweight titanium frame UV400 lenses',
      categoryId: catFashion._id,
      subCategoryId: subApparel._id,
      gender: 'other',
      mrp: 3499,
      discountValue: 10,
      image: 'https://images.unsplash.com/photo-1572635196237-14b3f281503f?w=800',
      sku: 'EK-SG-08',
    },
    {
      _id: '660000000000000000000709',
      name: 'Urban Running Sneakers',
      brand: 'StrideLab',
      shortDescription: 'Cushioned knit upper everyday trainers',
      categoryId: catFashion._id,
      subCategoryId: subApparel._id,
      gender: 'male',
      mrp: 5999,
      discountValue: 18,
      image: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=800',
      sku: 'EK-SN-09',
    },
    {
      _id: '660000000000000000000710',
      name: 'Botanical Glow Facial Serum',
      brand: 'Lumiere Botanics',
      shortDescription: 'Vitamin C + hyaluronic brightening serum',
      categoryId: catFashion._id,
      subCategoryId: subApparel._id,
      gender: 'female',
      mrp: 2299,
      discountValue: 15,
      image: 'https://images.unsplash.com/photo-1620916566398-39f1143ab7be?w=800',
      sku: 'EK-SR-10',
    },
    {
      _id: '660000000000000000000711',
      name: 'Minimalist Ceramic Table Lamp',
      brand: 'Nordic Home',
      shortDescription: 'Warm ambient linen-shade bedside lamp',
      categoryId: catFashion._id,
      subCategoryId: subApparel._id,
      gender: 'other',
      mrp: 3999,
      discountValue: 12,
      image: 'https://images.unsplash.com/photo-1507473885765-e6ed057f782c?w=800',
      sku: 'EK-LP-11',
    },
    {
      _id: '660000000000000000000712',
      name: 'Artisan Leather Crossbody Bag',
      brand: 'Maison Royale',
      shortDescription: 'Full-grain pebbled leather everyday sling',
      categoryId: catFashion._id,
      subCategoryId: subApparel._id,
      gender: 'female',
      mrp: 7499,
      discountValue: 20,
      image: 'https://images.unsplash.com/photo-1584917865442-de89df76afd3?w=800',
      sku: 'EK-BG-12',
    },
    {
      _id: '660000000000000000000713',
      name: 'Smart Fitness Watch Series 5',
      brand: 'PulseTech',
      shortDescription: 'AMOLED display with heart-rate & GPS',
      categoryId: catWatches._id,
      subCategoryId: subWatches._id,
      gender: 'other',
      mrp: 8999,
      discountValue: 22,
      image: 'https://images.unsplash.com/photo-1579586337278-3befd40fd17a?w=800',
      sku: 'EK-SW-13',
    },
    {
      _id: '660000000000000000000714',
      name: 'Amber & Cedarwood Eau de Parfum',
      brand: 'Scent Atelier',
      shortDescription: 'Long-lasting woody amber signature scent',
      categoryId: catFashion._id,
      subCategoryId: subApparel._id,
      gender: 'male',
      mrp: 4599,
      discountValue: 15,
      image: 'https://images.unsplash.com/photo-1594035910387-fea47794261f?w=800',
      sku: 'EK-PF-14',
    },
  ];

  extraFeatured.forEach((item, idx) => {
    const prod = insert('products', {
      _id: item._id,
      vendorId: vendor._id,
      name: item.name,
      brand: item.brand,
      shortDescription: item.shortDescription,
      description: item.shortDescription,
      categoryId: item.categoryId,
      subCategoryId: item.subCategoryId,
      isFeatured: true,
      isLuxury: false,
      luxuryStatus: 'none',
      gender: item.gender,
      type: item.gender,
      images: [item.image],
      status: 'approved',
      isActive: true,
      soldCount: 20 + idx * 5,
    });
    insert('variants', {
      _id: `6600000000000000000008${String(10 + idx).padStart(2, '0')}`,
      productId: prod._id,
      value: 'Standard',
      weightUnit: 'unit',
      attributes: {},
      mrp: item.mrp,
      discountType: 'percentage',
      discountValue: item.discountValue,
      stock: 30,
      images: [item.image],
      sku: item.sku,
    });
  });

  // 6c. 2 High-Quality Products per Category (for all remaining categories 503-514)
  const categoryCatalogProducts = [
    // Fashion (503 / 610)
    {
      name: 'Tailored Linen Resort Shirt',
      brand: 'Everkart Studio',
      shortDescription: 'Breathable European flax linen button-down shirt',
      categoryId: '660000000000000000000503',
      subCategoryId: '660000000000000000000610',
      gender: 'male',
      mrp: 3299,
      discountValue: 15,
      image: 'https://images.unsplash.com/photo-1596755094514-f87e34085b2c?auto=format&fit=crop&w=900&q=85',
    },
    {
      name: 'Pleated Satin Wrap Blouse',
      brand: 'Atelier Noir',
      shortDescription: 'Fluid drape satin blouse for work & evening',
      categoryId: '660000000000000000000503',
      subCategoryId: '660000000000000000000610',
      gender: 'female',
      mrp: 3899,
      discountValue: 18,
      image: 'https://images.unsplash.com/photo-1485968579580-b6d095142e6e?auto=format&fit=crop&w=900&q=85',
    },
    // Electronics (504 / 611)
    {
      name: 'Studio ANC Wireless Headphones',
      brand: 'SoundCore Pro',
      shortDescription: 'Active noise cancellation with 45-hour battery',
      categoryId: '660000000000000000000504',
      subCategoryId: '660000000000000000000611',
      gender: 'other',
      mrp: 12999,
      discountValue: 20,
      image: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=900&q=85',
    },
    {
      name: 'Compact Mechanical Keyboard',
      brand: 'KeyCraft',
      shortDescription: 'Wireless aluminum 75% tactile mechanical keyboard',
      categoryId: '660000000000000000000504',
      subCategoryId: '660000000000000000000611',
      gender: 'other',
      mrp: 7999,
      discountValue: 15,
      image: 'https://images.unsplash.com/photo-1587829741301-dc798b83add3?auto=format&fit=crop&w=900&q=85',
    },
    // Beauty (505 / 612)
    {
      name: 'Velvet Matte Lip & Cheek Set',
      brand: 'Lumiere Botanics',
      shortDescription: 'Hydrating long-wear pigments in rosewood & berry',
      categoryId: '660000000000000000000505',
      subCategoryId: '660000000000000000000612',
      gender: 'female',
      mrp: 2499,
      discountValue: 12,
      image: 'https://images.unsplash.com/photo-1596462502278-27bfdc403348?auto=format&fit=crop&w=900&q=85',
    },
    {
      name: 'Niacinamide Radiance Face Serum',
      brand: 'PureDerm',
      shortDescription: '10% Niacinamide + Zinc pore-refining daily serum',
      categoryId: '660000000000000000000505',
      subCategoryId: '660000000000000000000612',
      gender: 'other',
      mrp: 1899,
      discountValue: 10,
      image: 'https://images.unsplash.com/photo-1620916566398-39f1143ab7be?auto=format&fit=crop&w=900&q=85',
    },
    // Home & Living (506 / 613)
    {
      name: 'Nordic Ceramic Table Lamp',
      brand: 'Nordic Home',
      shortDescription: 'Matte ceramic base with warm linen diffuser shade',
      categoryId: '660000000000000000000506',
      subCategoryId: '660000000000000000000613',
      gender: 'other',
      mrp: 4299,
      discountValue: 15,
      image: 'https://images.unsplash.com/photo-1507473885765-e6ed057f782c?auto=format&fit=crop&w=900&q=85',
    },
    {
      name: 'Handwoven Cotton Throw Blanket',
      brand: 'Loom & Hearth',
      shortDescription: 'Soft organic cotton textured sofa throw',
      categoryId: '660000000000000000000506',
      subCategoryId: '660000000000000000000613',
      gender: 'other',
      mrp: 2999,
      discountValue: 20,
      image: 'https://images.unsplash.com/photo-1513694203232-719a280e022f?auto=format&fit=crop&w=900&q=85',
    },
    // Footwear (507 / 614)
    {
      name: 'AeroKnit Performance Sneakers',
      brand: 'StrideLab',
      shortDescription: 'Lightweight responsive foam everyday trainers',
      categoryId: '660000000000000000000507',
      subCategoryId: '660000000000000000000614',
      gender: 'male',
      mrp: 6499,
      discountValue: 20,
      image: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=900&q=85',
    },
    {
      name: 'Classic White Court Sneakers',
      brand: 'Veloce',
      shortDescription: 'Full-grain leather minimalist low-top sneakers',
      categoryId: '660000000000000000000507',
      subCategoryId: '660000000000000000000614',
      gender: 'female',
      mrp: 5499,
      discountValue: 15,
      image: 'https://images.unsplash.com/photo-1560769629-975ec94e6a86?auto=format&fit=crop&w=900&q=85',
    },
    // Bags & Luggage (508 / 615)
    {
      name: 'Structured Leather Crossbody Bag',
      brand: 'Maison Royale',
      shortDescription: 'Pebbled calfskin crossbody with gold-tone clasp',
      categoryId: '660000000000000000000508',
      subCategoryId: '660000000000000000000615',
      gender: 'female',
      mrp: 7999,
      discountValue: 18,
      image: 'https://images.unsplash.com/photo-1584917865442-de89df76afd3?auto=format&fit=crop&w=900&q=85',
    },
    {
      name: 'Canvas & Leather Travel Duffel',
      brand: 'Everkart Essentials',
      shortDescription: 'Cabin-sized weekender duffel with laptop sleeve',
      categoryId: '660000000000000000000508',
      subCategoryId: '660000000000000000000615',
      gender: 'male',
      mrp: 6999,
      discountValue: 15,
      image: 'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?auto=format&fit=crop&w=900&q=85',
    },
    // Jewellery (509 / 616)
    {
      name: '18k Vermeil Pendant Necklace',
      brand: 'Aurelia Fine',
      shortDescription: 'Delicate gold-vermeil chain with minimalist pendant',
      categoryId: '660000000000000000000509',
      subCategoryId: '660000000000000000000616',
      gender: 'female',
      mrp: 5299,
      discountValue: 12,
      image: 'https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?auto=format&fit=crop&w=900&q=85',
    },
    {
      name: 'Sterling Silver Signet Ring',
      brand: 'Aurelia Fine',
      shortDescription: '925 sterling silver brushed-finish band ring',
      categoryId: '660000000000000000000509',
      subCategoryId: '660000000000000000000616',
      gender: 'male',
      mrp: 3999,
      discountValue: 10,
      image: 'https://images.unsplash.com/photo-1605100804763-247f67b3557e?auto=format&fit=crop&w=900&q=85',
    },
    // Fragrances (510 / 617)
    {
      name: 'Noir Oud Eau de Parfum 100ml',
      brand: 'Scent Atelier',
      shortDescription: 'Smoky oud, saffron & warm sandalwood blend',
      categoryId: '660000000000000000000510',
      subCategoryId: '660000000000000000000617',
      gender: 'male',
      mrp: 5499,
      discountValue: 15,
      image: 'https://images.unsplash.com/photo-1594035910387-fea47794261f?auto=format&fit=crop&w=900&q=85',
    },
    {
      name: 'Rose & Bergamot Mist 75ml',
      brand: 'Scent Atelier',
      shortDescription: 'Fresh Damask rose with sparkling Italian bergamot',
      categoryId: '660000000000000000000510',
      subCategoryId: '660000000000000000000617',
      gender: 'female',
      mrp: 4299,
      discountValue: 15,
      image: 'https://images.unsplash.com/photo-1541643600914-78b084683601?auto=format&fit=crop&w=900&q=85',
    },
    // Fitness & Sports (511 / 618)
    {
      name: 'Pro Grip Non-Slip Yoga Mat',
      brand: 'ApexFit',
      shortDescription: '6mm natural rubber alignment mat with carry strap',
      categoryId: '660000000000000000000511',
      subCategoryId: '660000000000000000000618',
      gender: 'other',
      mrp: 2799,
      discountValue: 15,
      image: 'https://images.unsplash.com/photo-1517836357463-d25dfeac3438?auto=format&fit=crop&w=900&q=85',
    },
    {
      name: 'Insulated Stainless Gym Flask',
      brand: 'ApexFit',
      shortDescription: 'Double-wall 1L bottle keeps drinks cold 24 hours',
      categoryId: '660000000000000000000511',
      subCategoryId: '660000000000000000000618',
      gender: 'other',
      mrp: 1499,
      discountValue: 10,
      image: 'https://images.unsplash.com/photo-1534438327276-14e5300c3a48?auto=format&fit=crop&w=900&q=85',
    },
    // Kids & Baby (512 / 619)
    {
      name: 'Organic Cotton Baby Romper Set',
      brand: 'LittleCloud',
      shortDescription: 'Ultra-soft GOTS certified organic cotton 3-pack',
      categoryId: '660000000000000000000512',
      subCategoryId: '660000000000000000000619',
      gender: 'other',
      mrp: 1999,
      discountValue: 15,
      image: 'https://images.unsplash.com/photo-1515488042361-ee00e0ddd4e4?auto=format&fit=crop&w=900&q=85',
    },
    {
      name: 'Wooden Montessori Activity Kit',
      brand: 'LittleCloud',
      shortDescription: 'Non-toxic beechwood learning blocks & sorter',
      categoryId: '660000000000000000000512',
      subCategoryId: '660000000000000000000619',
      gender: 'other',
      mrp: 2499,
      discountValue: 12,
      image: 'https://images.unsplash.com/photo-1596461404969-9ae70f2830c1?auto=format&fit=crop&w=900&q=85',
    },
    // Books & Stationery (513 / 620)
    {
      name: 'Hardcover Linen Dot-Grid Journal',
      brand: 'PaperCraft',
      shortDescription: '120gsm fountain-pen friendly ivory paper notebook',
      categoryId: '660000000000000000000513',
      subCategoryId: '660000000000000000000620',
      gender: 'other',
      mrp: 899,
      discountValue: 10,
      image: 'https://images.unsplash.com/photo-1512820790803-83ca734da794?auto=format&fit=crop&w=900&q=85',
    },
    {
      name: 'Brass & Matte Desk Pen Set',
      brand: 'PaperCraft',
      shortDescription: 'Weighted precision rollerball pen with gift case',
      categoryId: '660000000000000000000513',
      subCategoryId: '660000000000000000000620',
      gender: 'other',
      mrp: 1599,
      discountValue: 15,
      image: 'https://images.unsplash.com/photo-1455390582262-044cdead277a?auto=format&fit=crop&w=900&q=85',
    },
    // Eyewear (514 / 621)
    {
      name: 'Classic Tortoise Polarized Shades',
      brand: 'Optica Milan',
      shortDescription: 'Acetate frame with anti-glare polarized lenses',
      categoryId: '660000000000000000000514',
      subCategoryId: '660000000000000000000621',
      gender: 'other',
      mrp: 3699,
      discountValue: 15,
      image: 'https://images.unsplash.com/photo-1572635196237-14b3f281503f?auto=format&fit=crop&w=900&q=85',
    },
    {
      name: 'Blue-Light Titanium Opticals',
      brand: 'Optica Milan',
      shortDescription: 'Featherweight titanium frame for screen comfort',
      categoryId: '660000000000000000000514',
      subCategoryId: '660000000000000000000621',
      gender: 'other',
      mrp: 4199,
      discountValue: 10,
      image: 'https://images.unsplash.com/photo-1511499767150-a48a237f0083?auto=format&fit=crop&w=900&q=85',
    },
  ];

  categoryCatalogProducts.forEach((item, idx) => {
    const prod = insert('products', {
      _id: `6600000000000000000007${String(20 + idx).padStart(2, '0')}`,
      vendorId: vendor._id,
      name: item.name,
      brand: item.brand,
      shortDescription: item.shortDescription,
      description: item.shortDescription,
      categoryId: item.categoryId,
      subCategoryId: item.subCategoryId,
      isFeatured: idx % 3 === 0,
      isLuxury: false,
      luxuryStatus: 'none',
      gender: item.gender,
      type: item.gender,
      images: [item.image],
      status: 'approved',
      isActive: true,
      soldCount: 15 + idx * 3,
    });
    insert('variants', {
      _id: `6600000000000000000008${String(20 + idx).padStart(2, '0')}`,
      productId: prod._id,
      value: 'Standard',
      weightUnit: 'unit',
      attributes: {},
      mrp: item.mrp,
      discountType: 'percentage',
      discountValue: item.discountValue,
      stock: 25,
      images: [item.image],
      sku: `EK-CAT-${20 + idx}`,
    });
  });

  // 7. Banners, Luxury Ads & Coupons
  insert('banners', {
    _id: '660000000000000000000901',
    title: 'Classic Season Edit',
    subtitle: 'Up to 30% off curated essentials',
    type: 'classic',
    image: 'https://images.unsplash.com/photo-1441986300917-64674bd600d8?w=1200',
    sortOrder: 1,
    isActive: true,
  });

  insert('banners', {
    _id: '660000000000000000000902',
    title: 'The Luxury Vault',
    subtitle: 'Haute Horlogerie & Atelier Pieces',
    type: 'luxury',
    image: 'https://images.unsplash.com/photo-1547996160-81dfa63595aa?w=1200',
    sortOrder: 1,
    isActive: true,
  });

  insert('luxuryAds', {
    _id: '660000000000000000000951',
    title: 'Atelier Heritage Showcase',
    mediaType: 'image',
    mediaUrl: 'https://images.unsplash.com/photo-1509941943102-10c232535736?w=1200',
    isActive: true,
  });

  insert('coupons', {
    _id: generateObjectId(),
    code: 'WELCOME10',
    discountType: 'percentage',
    discountValue: 10,
    minOrderAmount: 500,
    maxDiscount: 2000,
    isActive: true,
  });

  console.log('Seed completed.');
}

// Allow running directly via `npm run seed`
if (process.argv[1] && process.argv[1].endsWith('seed.js')) {
  ensureSeeded().then(() => process.exit(0));
}
