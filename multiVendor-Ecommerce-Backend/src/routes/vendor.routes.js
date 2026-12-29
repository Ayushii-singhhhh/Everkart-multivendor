import { Router } from 'express';
import bcrypt from 'bcryptjs';
import {
  find,
  findById,
  findOne,
  insert,
  updateById,
  deleteById,
  generateObjectId,
} from '../db/store.js';
import {
  ok,
  fail,
  assertValidId,
  paginate,
  sanitizeUser,
  buildFileUrl,
  buildFilesUrls,
  parseJsonField,
  parseBool,
} from '../utils/helpers.js';
import { authVendor, signToken } from '../middlewares/auth.middleware.js';
import { parseUpload } from '../middlewares/upload.middleware.js';
import {
  hydrateProduct,
  hydrateVariant,
  getOrCreateWallet,
  debitWallet,
} from '../services/domain.service.js';

const router = Router();

// ==================== AUTH & PROFILE ====================
router.post('/register', async (req, res) => {
  const { name, email, phone, password, businessName, shopName } = req.body || {};
  if (!name || !email || !password) {
    return fail(res, 'name, email and password are required', 400);
  }
  const existing = findOne('vendors', (v) => v.email.toLowerCase() === String(email).toLowerCase());
  if (existing) return fail(res, 'Email already registered', 409);

  const hashedPassword = await bcrypt.hash(String(password), 10);
  const vendor = insert('vendors', {
    name,
    businessName: businessName || shopName || name,
    email: String(email).toLowerCase(),
    phone: phone || '',
    password: hashedPassword,
    role: 'vendor',
    kycStatus: 'not_submitted',
    status: 'active',
  });
  getOrCreateWallet('vendor', vendor._id);
  const token = signToken({ id: vendor._id, role: 'vendor', email: vendor.email });
  return ok(res, { vendor: sanitizeUser(vendor), token }, 'Vendor registered successfully', 201);
});

router.post('/login', async (req, res) => {
  const { email, phone, password } = req.body || {};
  if ((!email && !phone) || !password) {
    return fail(res, 'email/phone and password are required', 400);
  }
  const vendor = findOne(
    'vendors',
    (v) =>
      (email && v.email.toLowerCase() === String(email).toLowerCase()) ||
      (phone && v.phone === String(phone))
  );
  if (!vendor) return fail(res, 'Invalid credentials', 401);
  const match = await bcrypt.compare(String(password), vendor.password);
  if (!match) return fail(res, 'Invalid credentials', 401);

  const token = signToken({ id: vendor._id, role: 'vendor', email: vendor.email });
  return ok(res, { vendor: sanitizeUser(vendor), token }, 'Login successful');
});

router.post('/forgot-password', (req, res) => {
  const { email } = req.body || {};
  if (!email) return fail(res, 'Email is required', 400);
  const vendor = findOne('vendors', (v) => v.email.toLowerCase() === String(email).toLowerCase());
  if (!vendor) return fail(res, 'Vendor not found', 404);
  const otp = String(Math.floor(100000 + Math.random() * 900000));
  insert('otps', {
    targetType: 'vendor',
    targetId: vendor._id,
    email: vendor.email,
    otp,
    expiresAt: new Date(Date.now() + 15 * 60 * 1000).toISOString(),
  });
  return ok(res, { otp, email: vendor.email }, 'OTP sent');
});

router.post('/reset-password', async (req, res) => {
  const { email, otp, newPassword } = req.body || {};
  if (!email || !otp || !newPassword) {
    return fail(res, 'email, otp and newPassword are required', 400);
  }
  const vendor = findOne('vendors', (v) => v.email.toLowerCase() === String(email).toLowerCase());
  if (!vendor) return fail(res, 'Vendor not found', 404);
  const record = findOne(
    'otps',
    (o) => o.targetType === 'vendor' && String(o.targetId) === String(vendor._id) && o.otp === String(otp)
  );
  if (!record || new Date(record.expiresAt) < new Date()) {
    return fail(res, 'Invalid or expired OTP', 400);
  }
  const hashedPassword = await bcrypt.hash(String(newPassword), 10);
  updateById('vendors', vendor._id, { password: hashedPassword });
  deleteById('otps', record._id);
  return ok(res, null, 'Password reset successful');
});

router.get('/my-profile', authVendor, (req, res) => {
  const vendor = findById('vendors', req.auth.id);
  return ok(res, sanitizeUser(vendor), 'Vendor profile fetched');
});

router.patch('/update-my-profile', authVendor, parseUpload, (req, res) => {
  const updates = { ...req.body };
  delete updates.password;
  delete updates.role;
  const imgFile = req.filesByField?.profileImage?.[0] || req.filesByField?.logo?.[0] || req.filesByField?.image?.[0];
  if (imgFile) updates.profileImage = buildFileUrl(req, imgFile);
  const updated = updateById('vendors', req.auth.id, updates);
  return ok(res, sanitizeUser(updated), 'Vendor profile updated');
});

router.get('/kyc', authVendor, (req, res) => {
  const vendor = findById('vendors', req.auth.id);
  return ok(
    res,
    { kycStatus: vendor.kycStatus || 'not_submitted', kyc: vendor.kyc || null },
    'Vendor KYC fetched'
  );
});

export function handleVendorKycSubmit(req, res) {
  const vendor = findById('vendors', req.auth.id);
  const docs = {};
  for (const [k, files] of Object.entries(req.filesByField || {})) {
    docs[k] = files.length === 1 ? buildFileUrl(req, files[0]) : buildFilesUrls(req, files);
  }
  const kycData = {
    ...(vendor.kyc || {}),
    ...(req.body || {}),
    ...docs,
    submittedAt: new Date().toISOString(),
  };
  const updated = updateById('vendors', req.auth.id, {
    kyc: kycData,
    kycStatus: 'pending',
  });
  return ok(res, sanitizeUser(updated), 'Vendor KYC submitted');
}

router.post('/kyc', authVendor, parseUpload, handleVendorKycSubmit);

// ==================== CATEGORIES ====================
router.get('/categories', authVendor, (_req, res) => {
  const cats = find('categories', (c) => c.isActive !== false);
  return ok(res, cats, 'Categories fetched');
});

router.get('/categories-subcategories/:categoryId', authVendor, (req, res) => {
  if (!assertValidId(res, req.params.categoryId, 'category ID')) return;
  const subs = find(
    'subcategories',
    (s) => String(s.categoryId || s.category) === String(req.params.categoryId)
  );
  return ok(res, subs, 'Subcategories fetched');
});

// ==================== PRODUCTS & VARIANTS ====================
router.get('/products', authVendor, (req, res) => {
  let list = find('products', (p) => String(p.vendorId) === req.auth.id);
  if (req.query.status) {
    list = list.filter((p) => p.status === req.query.status);
  }
  const { items, pagination } = paginate(list.map(hydrateProduct), req.query);
  return ok(res, items, 'Vendor products fetched', 200, { pagination });
});

router.get('/products/:id', authVendor, (req, res) => {
  if (!assertValidId(res, req.params.id, 'product ID')) return;
  const prod = findById('products', req.params.id);
  if (!prod || String(prod.vendorId) !== req.auth.id) return fail(res, 'Product not found', 404);
  return ok(res, hydrateProduct(prod), 'Product fetched');
});

router.post('/products', authVendor, parseUpload, (req, res) => {
  const body = req.body || {};
  const images = buildFilesUrls(req, req.filesByField?.images || []);
  const sub = body.subCategoryId ? findById('subcategories', body.subCategoryId) : null;
  const categoryId = body.categoryId || sub?.categoryId || sub?.category || null;

  const product = insert('products', {
    vendorId: req.auth.id,
    name: body.name || 'Untitled Product',
    brand: body.brand || '',
    shortDescription: body.shortDescription || '',
    description: body.description || '',
    categoryId,
    subCategoryId: body.subCategoryId || null,
    gst: Number(body.gst || 0),
    priceIncludesGst: parseBool(body.priceIncludesGst, true),
    discountPercentage: Number(body.discountPercentage || 0),
    isFeatured: parseBool(body.isFeatured, false),
    isLuxury: parseBool(body.isLuxury, false),
    luxuryStatus: 'none',
    gender: body.gender || 'other',
    keyFeatures: parseJsonField(body.keyFeatures, []),
    specifications: parseJsonField(body.specifications, []),
    images,
    status: body.status || 'draft',
    isActive: true,
    soldCount: 0,
  });

  const variantsInput = parseJsonField(body.variants, []);
  if (Array.isArray(variantsInput)) {
    variantsInput.forEach((v, idx) => {
      const vImages = buildFilesUrls(req, req.filesByField?.[`variantImages_${idx}`] || []);
      insert('variants', {
        productId: product._id,
        value: v.value || '',
        weightUnit: v.weightUnit || '',
        attributes: v.attributes || {},
        mrp: Number(v.mrp || 0),
        discountType: v.discountType || 'percentage',
        discountValue: Number(v.discountValue || 0),
        stock: Number(v.stock || 0),
        images: vImages.length ? vImages : v.images || [],
        sku: v.sku || `SKU-${Date.now()}-${idx}`,
      });
    });
  }

  return ok(res, hydrateProduct(product), 'Product created', 201);
});

router.patch('/products/:id', authVendor, parseUpload, (req, res) => {
  if (!assertValidId(res, req.params.id, 'product ID')) return;
  const prod = findById('products', req.params.id);
  if (!prod || String(prod.vendorId) !== req.auth.id) return fail(res, 'Product not found', 404);
  const body = { ...(req.body || {}) };
  if (body.keyFeatures) body.keyFeatures = parseJsonField(body.keyFeatures, prod.keyFeatures);
  if (body.specifications) body.specifications = parseJsonField(body.specifications, prod.specifications);
  const newImgs = buildFilesUrls(req, req.filesByField?.images || []);
  if (newImgs.length) body.images = [...(prod.images || []), ...newImgs];
  const updated = updateById('products', prod._id, body);
  return ok(res, hydrateProduct(updated), 'Product updated');
});

router.patch('/products/:id/submit', authVendor, (req, res) => {
  if (!assertValidId(res, req.params.id, 'product ID')) return;
  const prod = findById('products', req.params.id);
  if (!prod || String(prod.vendorId) !== req.auth.id) return fail(res, 'Product not found', 404);
  const updated = updateById('products', prod._id, { status: 'pending' });
  return ok(res, hydrateProduct(updated), 'Product submitted for approval');
});

router.delete('/products/:id', authVendor, (req, res) => {
  if (!assertValidId(res, req.params.id, 'product ID')) return;
  const prod = findById('products', req.params.id);
  if (!prod || String(prod.vendorId) !== req.auth.id) return fail(res, 'Product not found', 404);
  deleteById('products', prod._id);
  return ok(res, null, 'Product deleted');
});

router.post('/products/:id/luxury-request', authVendor, (req, res) => {
  if (!assertValidId(res, req.params.id, 'product ID')) return;
  const prod = findById('products', req.params.id);
  if (!prod || String(prod.vendorId) !== req.auth.id) return fail(res, 'Product not found', 404);
  const updated = updateById('products', prod._id, {
    luxuryStatus: 'pending',
    luxuryRequestedAt: new Date().toISOString(),
  });
  return ok(res, hydrateProduct(updated), 'Luxury listing requested');
});

router.delete('/products/:id/luxury-request', authVendor, (req, res) => {
  if (!assertValidId(res, req.params.id, 'product ID')) return;
  const prod = findById('products', req.params.id);
  if (!prod || String(prod.vendorId) !== req.auth.id) return fail(res, 'Product not found', 404);
  const updated = updateById('products', prod._id, { luxuryStatus: 'none' });
  return ok(res, hydrateProduct(updated), 'Luxury request withdrawn');
});

// Variants
router.get('/products/:productId/variants', authVendor, (req, res) => {
  if (!assertValidId(res, req.params.productId, 'product ID')) return;
  const variants = find('variants', (v) => String(v.productId) === req.params.productId).map(
    hydrateVariant
  );
  return ok(res, variants, 'Variants fetched');
});

router.post('/products/:productId/variants', authVendor, parseUpload, (req, res) => {
  if (!assertValidId(res, req.params.productId, 'product ID')) return;
  const prod = findById('products', req.params.productId);
  if (!prod || String(prod.vendorId) !== req.auth.id) return fail(res, 'Product not found', 404);
  const body = req.body || {};
  const images = buildFilesUrls(req, req.filesByField?.images || []);
  const variant = insert('variants', {
    productId: prod._id,
    value: body.value || '',
    weightUnit: body.weightUnit || '',
    attributes: parseJsonField(body.attributes, {}),
    mrp: Number(body.mrp || 0),
    discountType: body.discountType || 'percentage',
    discountValue: Number(body.discountValue || 0),
    stock: Number(body.stock || 0),
    images,
    sku: body.sku || `SKU-${Date.now()}`,
  });
  return ok(res, hydrateVariant(variant), 'Variant added', 201);
});

router.get('/variants/:id', authVendor, (req, res) => {
  if (!assertValidId(res, req.params.id, 'variant ID')) return;
  const v = findById('variants', req.params.id);
  if (!v) return fail(res, 'Variant not found', 404);
  return ok(res, hydrateVariant(v), 'Variant fetched');
});

router.patch('/variants/:id', authVendor, parseUpload, (req, res) => {
  if (!assertValidId(res, req.params.id, 'variant ID')) return;
  const v = findById('variants', req.params.id);
  if (!v) return fail(res, 'Variant not found', 404);
  const body = { ...(req.body || {}) };
  if (body.attributes) body.attributes = parseJsonField(body.attributes, v.attributes);
  const newImgs = buildFilesUrls(req, req.filesByField?.images || []);
  if (newImgs.length) body.images = [...(v.images || []), ...newImgs];
  if (body.mrp !== undefined) body.mrp = Number(body.mrp);
  if (body.stock !== undefined) body.stock = Number(body.stock);
  if (body.discountValue !== undefined) body.discountValue = Number(body.discountValue);
  const updated = updateById('variants', v._id, body);
  return ok(res, hydrateVariant(updated), 'Variant updated');
});

router.delete('/variants/:id', authVendor, (req, res) => {
  if (!assertValidId(res, req.params.id, 'variant ID')) return;
  const v = findById('variants', req.params.id);
  if (!v) return fail(res, 'Variant not found', 404);
  deleteById('variants', v._id);
  return ok(res, null, 'Variant deleted');
});

// ==================== ORDERS & FULFILLMENT ====================
router.get('/orders', authVendor, (req, res) => {
  const subs = find('subOrders', (s) => String(s.vendorId) === req.auth.id);
  const { items, pagination } = paginate(subs, req.query);
  return ok(res, items, 'Vendor orders fetched', 200, { pagination });
});

router.get('/orders/:id', authVendor, (req, res) => {
  if (!assertValidId(res, req.params.id, 'order ID')) return;
  const sub = findOne(
    'subOrders',
    (s) => (String(s._id) === req.params.id || String(s.orderId) === req.params.id) && String(s.vendorId) === req.auth.id
  );
  if (!sub) return fail(res, 'Order not found', 404);
  return ok(res, sub, 'Vendor order fetched');
});

router.patch('/orders/:id/items/:itemId/status', authVendor, (req, res) => {
  if (!assertValidId(res, req.params.id, 'order ID')) return;
  const { status } = req.body || {};
  const sub = findOne(
    'subOrders',
    (s) => (String(s._id) === req.params.id || String(s.orderId) === req.params.id) && String(s.vendorId) === req.auth.id
  );
  if (!sub) return fail(res, 'Order not found', 404);
  const items = sub.items.map((it) =>
    String(it._id) === String(req.params.itemId) ? { ...it, status } : it
  );
  const updated = updateById('subOrders', sub._id, { items, status });
  const parentOrder = findById('orders', sub.orderId);
  if (parentOrder) {
    const pItems = parentOrder.items.map((it) =>
      String(it._id) === String(req.params.itemId) ? { ...it, status } : it
    );
    updateById('orders', parentOrder._id, { items: pItems });
  }
  return ok(res, updated, 'Order item status updated');
});

router.patch('/orders/:id/send-to-admin', authVendor, (req, res) => {
  if (!assertValidId(res, req.params.id, 'order ID')) return;
  const vo = findOne(
    'vendorOrders',
    (v) => (String(v._id) === req.params.id || String(v.orderId) === req.params.id) && String(v.vendorId) === req.auth.id
  );
  if (!vo) return fail(res, 'Vendor order not found', 404);
  const updated = updateById('vendorOrders', vo._id, {
    warehouseStatus: 'sent_to_admin',
    status: 'dispatched_to_warehouse',
    ...(req.body || {}),
  });
  return ok(res, updated, 'Marked sent to admin warehouse');
});

router.patch('/orders/:id/already-in-warehouse', authVendor, (req, res) => {
  if (!assertValidId(res, req.params.id, 'order ID')) return;
  const vo = findOne(
    'vendorOrders',
    (v) => (String(v._id) === req.params.id || String(v.orderId) === req.params.id) && String(v.vendorId) === req.auth.id
  );
  if (!vo) return fail(res, 'Vendor order not found', 404);
  const updated = updateById('vendorOrders', vo._id, {
    warehouseStatus: 'in_warehouse',
    status: 'in_warehouse',
  });
  return ok(res, updated, 'Marked already in warehouse');
});

// ==================== VENDOR-ORDERS TRACKING ====================
router.get('/vendor-orders', authVendor, (req, res) => {
  const list = find('vendorOrders', (v) => String(v.vendorId) === req.auth.id);
  const { items, pagination } = paginate(list, req.query);
  return ok(res, items, 'Vendor tracking orders fetched', 200, { pagination });
});

router.get('/vendor-orders/:id', authVendor, (req, res) => {
  if (!assertValidId(res, req.params.id, 'vendor order ID')) return;
  const vo = findById('vendorOrders', req.params.id);
  if (!vo || String(vo.vendorId) !== req.auth.id) return fail(res, 'Vendor order not found', 404);
  return ok(res, vo, 'Vendor order fetched');
});

router.patch('/vendor-orders/:id/status', authVendor, (req, res) => {
  if (!assertValidId(res, req.params.id, 'vendor order ID')) return;
  const vo = findById('vendorOrders', req.params.id);
  if (!vo || String(vo.vendorId) !== req.auth.id) return fail(res, 'Vendor order not found', 404);
  const updated = updateById('vendorOrders', vo._id, { status: req.body?.status || vo.status });
  return ok(res, updated, 'Vendor order status updated');
});

router.patch('/vendor-orders/:id/tracking', authVendor, (req, res) => {
  if (!assertValidId(res, req.params.id, 'vendor order ID')) return;
  const vo = findById('vendorOrders', req.params.id);
  if (!vo || String(vo.vendorId) !== req.auth.id) return fail(res, 'Vendor order not found', 404);
  const { courier, trackingId, trackingUrl } = req.body || {};
  const updated = updateById('vendorOrders', vo._id, { courier, trackingId, trackingUrl });
  return ok(res, updated, 'Vendor order tracking updated');
});

router.post('/vendor-orders/:id/events', authVendor, (req, res) => {
  if (!assertValidId(res, req.params.id, 'vendor order ID')) return;
  const vo = findById('vendorOrders', req.params.id);
  if (!vo || String(vo.vendorId) !== req.auth.id) return fail(res, 'Vendor order not found', 404);
  const { label, location = '', note = '' } = req.body || {};
  const events = [
    ...(vo.events || []),
    { _id: generateObjectId(), label: label || 'Update', location, note, createdAt: new Date().toISOString() },
  ];
  const updated = updateById('vendorOrders', vo._id, { events });
  return ok(res, updated, 'Event added');
});

// ==================== WALLET, PAYOUTS, STATS, COUPONS ====================
router.get('/wallet', authVendor, (req, res) => {
  const wallet = getOrCreateWallet('vendor', req.auth.id);
  const history = find('walletEntries', (e) => e.ownerType === 'vendor' && String(e.ownerId) === req.auth.id);
  return ok(res, { ...wallet, history }, 'Vendor wallet fetched');
});

router.post('/wallet/withdraw', authVendor, (req, res) => {
  const { amount, bankDetails, upiId } = req.body || {};
  const num = Number(amount || 0);
  if (num <= 0) return fail(res, 'Valid amount is required', 400);
  const debited = debitWallet('vendor', req.auth.id, num, 'withdrawal', 'Vendor withdrawal request');
  if (!debited) return fail(res, 'Insufficient wallet balance', 400);
  const w = insert('withdrawals', {
    ownerType: 'vendor',
    ownerId: req.auth.id,
    amount: num,
    bankDetails: bankDetails || null,
    upiId: upiId || null,
    status: 'pending',
  });
  return ok(res, w, 'Withdrawal requested', 201);
});

router.get('/payouts', authVendor, (req, res) => {
  const payouts = find('payouts', (p) => p.ownerType === 'vendor' && String(p.ownerId) === req.auth.id);
  const withdrawals = find('withdrawals', (w) => w.ownerType === 'vendor' && String(w.ownerId) === req.auth.id);
  return ok(res, { payouts, withdrawals }, 'Vendor payouts fetched');
});

router.get('/dashboard/stats', authVendor, (req, res) => {
  const products = find('products', (p) => String(p.vendorId) === req.auth.id);
  const orders = find('subOrders', (s) => String(s.vendorId) === req.auth.id);
  const wallet = getOrCreateWallet('vendor', req.auth.id);
  const revenue = orders.reduce((s, o) => s + Number(o.totalAmount || 0), 0);
  return ok(
    res,
    {
      totalProducts: products.length,
      approvedProducts: products.filter((p) => p.status === 'approved').length,
      pendingProducts: products.filter((p) => p.status === 'pending').length,
      totalOrders: orders.length,
      pendingOrders: orders.filter((o) => o.status === 'pending').length,
      totalRevenue: revenue,
      walletBalance: wallet.balance,
    },
    'Vendor dashboard stats fetched'
  );
});

router.get('/sales-analytics', authVendor, (req, res) => {
  const orders = find('subOrders', (s) => String(s.vendorId) === req.auth.id);
  const totalRevenue = orders.reduce((s, o) => s + Number(o.totalAmount || 0), 0);
  return ok(
    res,
    {
      totalOrders: orders.length,
      totalRevenue,
      averageOrderValue: orders.length ? Math.round(totalRevenue / orders.length) : 0,
      series: [],
    },
    'Vendor sales analytics fetched'
  );
});

router.get('/coupons', authVendor, (req, res) => {
  const list = find('coupons', (c) => String(c.vendorId) === req.auth.id || !c.vendorId);
  return ok(res, list, 'Vendor coupons fetched');
});

router.post('/coupons', authVendor, (req, res) => {
  const { code, discountType = 'percentage', discountValue = 10, minOrderAmount = 0 } = req.body || {};
  if (!code) return fail(res, 'Coupon code is required', 400);
  const coupon = insert('coupons', {
    ...req.body,
    code: String(code).toUpperCase(),
    discountType,
    discountValue: Number(discountValue),
    minOrderAmount: Number(minOrderAmount),
    vendorId: req.auth.id,
    isActive: true,
  });
  return ok(res, coupon, 'Coupon created', 201);
});

router.post('/coupons/:id/share', authVendor, (req, res) => {
  if (!assertValidId(res, req.params.id, 'coupon ID')) return;
  const coupon = findById('coupons', req.params.id);
  if (!coupon) return fail(res, 'Coupon not found', 404);
  return ok(res, { shared: true, coupon }, 'Coupon shared');
});

// ==================== INFLUENCERS & TENDERS ====================
router.get('/hire-influencers', authVendor, (req, res) => {
  const list = find('influencers', (i) => i.status !== 'blocked').map(sanitizeUser);
  const { items, pagination } = paginate(list, req.query);
  return ok(res, items, 'Influencers fetched', 200, { pagination });
});

router.get('/influencer-sales', authVendor, (req, res) => {
  const list = find('influencerSales', (s) => String(s.vendorId) === req.auth.id);
  return ok(res, list, 'Influencer sales fetched');
});

router.post('/hire-by-admin', authVendor, (req, res) => {
  const request = insert('tenders', {
    vendorId: req.auth.id,
    type: 'hire_by_admin',
    ...(req.body || {}),
    status: 'pending_admin',
  });
  return ok(res, request, 'Hire-by-admin request submitted', 201);
});

router.post('/tenders', authVendor, (req, res) => {
  const tender = insert('tenders', {
    vendorId: req.auth.id,
    ...(req.body || {}),
    status: 'pending',
  });
  return ok(res, tender, 'Tender created', 201);
});

router.get('/tenders', authVendor, (req, res) => {
  const list = find('tenders', (t) => String(t.vendorId) === req.auth.id);
  const { items, pagination } = paginate(list, req.query);
  return ok(res, items, 'Tenders fetched', 200, { pagination });
});

router.get('/tenders/:id', authVendor, (req, res) => {
  if (!assertValidId(res, req.params.id, 'tender ID')) return;
  const t = findById('tenders', req.params.id);
  if (!t || String(t.vendorId) !== req.auth.id) return fail(res, 'Tender not found', 404);
  return ok(res, t, 'Tender fetched');
});

router.patch('/tenders/:id/review', authVendor, (req, res) => {
  if (!assertValidId(res, req.params.id, 'tender ID')) return;
  const t = findById('tenders', req.params.id);
  if (!t || String(t.vendorId) !== req.auth.id) return fail(res, 'Tender not found', 404);
  const { action = 'approved', note = '' } = req.body || {};
  const updated = updateById('tenders', t._id, {
    status: action === 'approved' ? 'completed' : 'revision_requested',
    reviewNote: note,
  });
  return ok(res, updated, 'Tender reviewed');
});

router.patch('/tenders/:id/cancel', authVendor, (req, res) => {
  if (!assertValidId(res, req.params.id, 'tender ID')) return;
  const t = findById('tenders', req.params.id);
  if (!t || String(t.vendorId) !== req.auth.id) return fail(res, 'Tender not found', 404);
  const updated = updateById('tenders', t._id, { status: 'cancelled' });
  return ok(res, updated, 'Tender cancelled');
});

export default router;
