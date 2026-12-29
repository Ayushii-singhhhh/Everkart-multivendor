import {
  find,
  findById,
  findOne,
  insert,
  updateById,
  generateObjectId,
} from '../db/store.js';
import { computeVariantPrice } from '../utils/helpers.js';

export function hydrateVariant(v) {
  if (!v) return null;
  const pricing = computeVariantPrice(v);
  return {
    ...v,
    mrp: pricing.mrp,
    sellingPrice: pricing.sellingPrice,
    price: pricing.sellingPrice,
    discountPercentage: pricing.discountPercentage,
  };
}

export function hydrateProduct(product) {
  if (!product) return null;
  const variants = find('variants', (v) => String(v.productId) === String(product._id)).map(
    hydrateVariant
  );
  const subCategory = product.subCategoryId ? findById('subcategories', product.subCategoryId) : null;
  const catId = product.categoryId || subCategory?.categoryId || subCategory?.category;
  const category = catId ? findById('categories', catId) : null;
  const vendor = product.vendorId ? findById('vendors', product.vendorId) : null;
  const reviews = find('reviews', (r) => String(r.productId) === String(product._id));
  const reviewCount = reviews.length;
  const avgRating =
    reviewCount > 0
      ? Number((reviews.reduce((s, r) => s + Number(r.rating || 0), 0) / reviewCount).toFixed(1))
      : Number(product.rating || 0);

  const prices = variants.map((v) => v.sellingPrice).filter((n) => !Number.isNaN(n));
  const minPrice = prices.length ? Math.min(...prices) : Number(product.price || 0);
  const maxPrice = prices.length ? Math.max(...prices) : Number(product.price || 0);

  return {
    ...product,
    categoryId: catId || product.categoryId || null,
    category: category ? { _id: category._id, name: category.name, slug: category.slug } : null,
    subCategory: subCategory
      ? { _id: subCategory._id, name: subCategory.name, slug: subCategory.slug }
      : null,
    vendor: vendor
      ? {
          _id: vendor._id,
          name: vendor.name,
          businessName: vendor.businessName || vendor.shopName || vendor.name,
          email: vendor.email,
        }
      : null,
    variants,
    defaultVariant: variants[0] || null,
    thumbnail: product.thumbnail || product.images?.[0] || variants[0]?.images?.[0] || '',
    type: product.type || product.gender || 'other',
    minPrice,
    maxPrice,
    price: minPrice,
    rating: avgRating,
    reviewCount,
  };
}

export function getOrCreateWallet(ownerType, ownerId) {
  let wallet = findOne(
    'wallets',
    (w) => w.ownerType === ownerType && String(w.ownerId) === String(ownerId)
  );
  if (!wallet) {
    wallet = insert('wallets', {
      ownerType,
      ownerId: String(ownerId),
      balance: 0,
      pendingBalance: 0,
      totalEarned: 0,
      totalWithdrawn: 0,
      currency: 'INR',
    });
  }
  return wallet;
}

export function creditWallet(ownerType, ownerId, amount, type = 'credit', note = '', meta = {}) {
  const num = Number(amount || 0);
  if (num <= 0) return getOrCreateWallet(ownerType, ownerId);
  const wallet = getOrCreateWallet(ownerType, ownerId);
  const updated = updateById('wallets', wallet._id, {
    balance: Number((wallet.balance + num).toFixed(2)),
    totalEarned: Number((wallet.totalEarned + num).toFixed(2)),
  });
  insert('walletEntries', {
    walletId: wallet._id,
    ownerType,
    ownerId: String(ownerId),
    type,
    direction: 'credit',
    amount: num,
    status: 'completed',
    note,
    ...meta,
  });
  return updated;
}

export function debitWallet(ownerType, ownerId, amount, type = 'withdrawal', note = '', meta = {}) {
  const num = Number(amount || 0);
  const wallet = getOrCreateWallet(ownerType, ownerId);
  if (num <= 0 || wallet.balance < num) {
    return null;
  }
  const updated = updateById('wallets', wallet._id, {
    balance: Number((wallet.balance - num).toFixed(2)),
    totalWithdrawn: Number((wallet.totalWithdrawn + num).toFixed(2)),
  });
  insert('walletEntries', {
    walletId: wallet._id,
    ownerType,
    ownerId: String(ownerId),
    type,
    direction: 'debit',
    amount: num,
    status: 'completed',
    note,
    ...meta,
  });
  return updated;
}

export function createNotification({
  recipientId,
  recipientRole,
  title,
  message,
  type = 'system',
  data = {},
}) {
  return insert('notifications', {
    recipientId: String(recipientId),
    recipientRole,
    title,
    message,
    type,
    data,
    isRead: false,
  });
}

export function validateCoupon(code, subtotal = 0) {
  if (!code) return { valid: false, discount: 0, message: 'Coupon code required' };
  const coupon = findOne(
    'coupons',
    (c) => String(c.code).toUpperCase() === String(code).trim().toUpperCase() && c.isActive !== false
  );
  if (!coupon) {
    return { valid: false, discount: 0, message: 'Invalid or expired coupon' };
  }
  if (coupon.expiresAt && new Date(coupon.expiresAt) < new Date()) {
    return { valid: false, discount: 0, message: 'Coupon has expired' };
  }
  const minOrder = Number(coupon.minOrderAmount || 0);
  if (subtotal < minOrder) {
    return {
      valid: false,
      discount: 0,
      message: `Minimum order amount of ₹${minOrder} required`,
    };
  }
  let discount = 0;
  if (coupon.discountType === 'flat' || coupon.discountType === 'fixed') {
    discount = Number(coupon.discountValue || coupon.amount || 0);
  } else {
    const pct = Number(coupon.discountValue || coupon.discountPercentage || 0);
    discount = Math.round((subtotal * pct) / 100);
    if (coupon.maxDiscount) {
      discount = Math.min(discount, Number(coupon.maxDiscount));
    }
  }
  discount = Math.min(discount, subtotal);
  return { valid: true, coupon, discount, message: 'Coupon applied' };
}

export function buildOrderCalculation({ userId, source = 'cart', variantId, quantity = 1, couponCode }) {
  let rawItems = [];
  if (source === 'direct') {
    const variant = findById('variants', variantId);
    if (!variant) return { error: 'Variant not found' };
    const product = findById('products', variant.productId);
    if (!product) return { error: 'Product not found' };
    rawItems = [{ variant, product, quantity: Math.max(1, Number(quantity || 1)) }];
  } else {
    const cartItems = find('carts', (c) => String(c.userId) === String(userId));
    if (!cartItems.length) return { error: 'Cart is empty' };
    for (const ci of cartItems) {
      const variant = findById('variants', ci.variantId);
      const product = variant ? findById('products', variant.productId) : findById('products', ci.productId);
      if (variant && product) {
        rawItems.push({ variant, product, quantity: Math.max(1, Number(ci.quantity || 1)), cartItemId: ci._id });
      }
    }
    if (!rawItems.length) return { error: 'No valid items in cart' };
  }

  let mrpTotal = 0;
  let subtotal = 0;
  const items = rawItems.map(({ variant, product, quantity: qty, cartItemId }) => {
    const pricing = computeVariantPrice(variant);
    const lineMrp = pricing.mrp * qty;
    const lineTotal = pricing.sellingPrice * qty;
    mrpTotal += lineMrp;
    subtotal += lineTotal;
    return {
      _id: generateObjectId(),
      cartItemId: cartItemId || null,
      productId: String(product._id),
      variantId: String(variant._id),
      vendorId: product.vendorId ? String(product.vendorId) : null,
      productName: product.name,
      brand: product.brand || '',
      variantLabel: `${variant.value || ''} ${variant.weightUnit || ''}`.trim() || variant.sku || 'Default',
      image: variant.images?.[0] || product.images?.[0] || null,
      mrp: pricing.mrp,
      price: pricing.sellingPrice,
      quantity: qty,
      total: lineTotal,
      status: 'pending',
      isLuxury: Boolean(product.isLuxury),
      commissionPercent: Number(product.commissionPercent || (product.isLuxury ? 15 : 10)),
    };
  });

  const settings = find('settings')[0] || {};
  const freeAbove = Number(settings.freeShippingAbove || 999);
  const shippingCharge = subtotal >= freeAbove ? 0 : Number(settings.shippingCharge || 0);

  let discount = 0;
  let appliedCoupon = null;
  if (couponCode) {
    const cRes = validateCoupon(couponCode, subtotal);
    if (cRes.valid) {
      discount = cRes.discount;
      appliedCoupon = cRes.coupon;
    }
  }

  const grandTotal = Math.max(0, subtotal - discount + shippingCharge);
  return {
    items,
    mrpTotal,
    productDiscount: Math.max(0, mrpTotal - subtotal),
    subtotal,
    couponDiscount: discount,
    appliedCoupon: appliedCoupon ? { _id: appliedCoupon._id, code: appliedCoupon.code, discount } : null,
    shippingCharge,
    grandTotal,
    totalAmount: grandTotal,
  };
}
