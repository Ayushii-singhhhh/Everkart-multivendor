import { Router } from 'express';
import bcrypt from 'bcryptjs';
import {
  find,
  findById,
  findOne,
  insert,
  updateById,
  deleteById,
  replaceCollection,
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
import { authAdmin, authStaff, signToken } from '../middlewares/auth.middleware.js';
import { parseUpload } from '../middlewares/upload.middleware.js';
import {
  hydrateProduct,
  hydrateVariant,
  creditWallet,
} from '../services/domain.service.js';

const router = Router();

// ==================== 01 - ADMIN AUTH & PROFILE ====================
router.post('/register', async (req, res) => {
  const { name, email, phone, password } = req.body || {};
  if (!name || !email || !password) {
    return fail(res, 'name, email and password are required', 400);
  }
  const existing = findOne('admins', (a) => a.email.toLowerCase() === String(email).toLowerCase());
  if (existing) return fail(res, 'Admin email already exists', 409);
  const hashedPassword = await bcrypt.hash(String(password), 10);
  const admin = insert('admins', {
    name,
    email: String(email).toLowerCase(),
    phone: phone || '',
    password: hashedPassword,
    role: 'admin',
    status: 'active',
  });
  const token = signToken({ id: admin._id, role: 'admin', email: admin.email });
  return ok(res, { admin: sanitizeUser(admin), token }, 'Admin registered', 201);
});

router.post('/login', async (req, res) => {
  const { email, password } = req.body || {};
  if (!email || !password) return fail(res, 'email and password are required', 400);
  const admin = findOne('admins', (a) => a.email.toLowerCase() === String(email).toLowerCase());
  if (!admin) return fail(res, 'Invalid credentials', 401);
  const match = await bcrypt.compare(String(password), admin.password);
  if (!match) return fail(res, 'Invalid credentials', 401);
  const token = signToken({ id: admin._id, role: 'admin', email: admin.email });
  return ok(res, { admin: sanitizeUser(admin), token }, 'Admin login successful');
});

router.get('/my-profile', authAdmin, (req, res) => {
  const admin = findById('admins', req.auth.id);
  return ok(res, sanitizeUser(admin), 'Admin profile fetched');
});

router.patch('/update-my-profile', authAdmin, parseUpload, (req, res) => {
  const updates = { ...(req.body || {}) };
  delete updates.password;
  delete updates.role;
  const imgFile = req.filesByField?.profileImage?.[0] || req.filesByField?.image?.[0];
  if (imgFile) updates.profileImage = buildFileUrl(req, imgFile);
  const updated = updateById('admins', req.auth.id, updates);
  return ok(res, sanitizeUser(updated), 'Admin profile updated');
});

router.patch('/change-password', authAdmin, async (req, res) => {
  const { currentPassword, newPassword } = req.body || {};
  if (!currentPassword || !newPassword) {
    return fail(res, 'currentPassword and newPassword are required', 400);
  }
  const admin = findById('admins', req.auth.id);
  const match = await bcrypt.compare(String(currentPassword), admin.password);
  if (!match) return fail(res, 'Current password is incorrect', 400);
  const hashedPassword = await bcrypt.hash(String(newPassword), 10);
  updateById('admins', admin._id, { password: hashedPassword });
  return ok(res, null, 'Password changed successfully');
});

// ==================== 02 - BANNERS ====================
router.get('/banners', authAdmin, (_req, res) => {
  return ok(res, find('banners'), 'Banners fetched');
});

router.get('/banners/:id', authAdmin, (req, res) => {
  if (!assertValidId(res, req.params.id, 'banner ID')) return;
  const b = findById('banners', req.params.id);
  if (!b) return fail(res, 'Banner not found', 404);
  return ok(res, b, 'Banner fetched');
});

router.post('/banners', authAdmin, parseUpload, (req, res) => {
  const body = req.body || {};
  const img = req.filesByField?.image?.[0];
  const banner = insert('banners', {
    title: body.title || '',
    subtitle: body.subtitle || '',
    type: body.type || 'classic',
    link: body.link || '',
    image: img ? buildFileUrl(req, img) : body.image || '',
    sortOrder: Number(body.sortOrder || 0),
    isActive: parseBool(body.isActive, true),
  });
  return ok(res, banner, 'Banner created', 201);
});

router.patch('/banners/:id', authAdmin, parseUpload, (req, res) => {
  if (!assertValidId(res, req.params.id, 'banner ID')) return;
  const b = findById('banners', req.params.id);
  if (!b) return fail(res, 'Banner not found', 404);
  const updates = { ...(req.body || {}) };
  const img = req.filesByField?.image?.[0];
  if (img) updates.image = buildFileUrl(req, img);
  if (updates.isActive !== undefined) updates.isActive = parseBool(updates.isActive, b.isActive);
  const updated = updateById('banners', b._id, updates);
  return ok(res, updated, 'Banner updated');
});

router.delete('/banners/:id', authAdmin, (req, res) => {
  if (!assertValidId(res, req.params.id, 'banner ID')) return;
  const removed = deleteById('banners', req.params.id);
  if (!removed) return fail(res, 'Banner not found', 404);
  return ok(res, null, 'Banner deleted');
});

// ==================== 03 - CATEGORIES & SUBCATEGORIES ====================
router.get('/categories/home', authAdmin, (_req, res) => {
  const list = find('categories', (c) => c.isHome);
  return ok(res, list, 'Home categories fetched');
});

router.post('/categories/home/add', authAdmin, (req, res) => {
  const { categoryId } = req.body || {};
  if (!assertValidId(res, categoryId, 'category ID')) return;
  const cat = updateById('categories', categoryId, { isHome: true });
  if (!cat) return fail(res, 'Category not found', 404);
  return ok(res, cat, 'Added to home categories');
});

router.delete('/categories/home/:id', authAdmin, (req, res) => {
  if (!assertValidId(res, req.params.id, 'category ID')) return;
  const cat = updateById('categories', req.params.id, { isHome: false });
  if (!cat) return fail(res, 'Category not found', 404);
  return ok(res, cat, 'Removed from home categories');
});

router.get('/categories/:id/subcategories', authAdmin, (req, res) => {
  if (!assertValidId(res, req.params.id, 'category ID')) return;
  const subs = find(
    'subcategories',
    (s) => String(s.categoryId || s.category) === String(req.params.id)
  );
  return ok(res, subs, 'Subcategories fetched');
});

router.get('/categories', authAdmin, (_req, res) => {
  return ok(res, find('categories'), 'Categories fetched');
});

router.get('/categories/:id', authAdmin, (req, res) => {
  if (!assertValidId(res, req.params.id, 'category ID')) return;
  const cat = findById('categories', req.params.id);
  if (!cat) return fail(res, 'Category not found', 404);
  return ok(res, cat, 'Category fetched');
});

router.post('/categories', authAdmin, parseUpload, (req, res) => {
  const body = req.body || {};
  if (!body.name) return fail(res, 'Category name is required', 400);
  const img = req.filesByField?.image?.[0];
  const cat = insert('categories', {
    name: body.name,
    slug: String(body.name).toLowerCase().replace(/[^a-z0-9]+/g, '-'),
    description: body.description || '',
    image: img ? buildFileUrl(req, img) : body.image || '',
    isActive: parseBool(body.isActive, true),
    isHome: parseBool(body.isHome, false),
  });
  return ok(res, cat, 'Category created', 201);
});

router.patch('/categories/:id', authAdmin, parseUpload, (req, res) => {
  if (!assertValidId(res, req.params.id, 'category ID')) return;
  const cat = findById('categories', req.params.id);
  if (!cat) return fail(res, 'Category not found', 404);
  const updates = { ...(req.body || {}) };
  const img = req.filesByField?.image?.[0];
  if (img) updates.image = buildFileUrl(req, img);
  if (updates.isActive !== undefined) updates.isActive = parseBool(updates.isActive, cat.isActive);
  const updated = updateById('categories', cat._id, updates);
  return ok(res, updated, 'Category updated');
});

router.delete('/categories/:id', authAdmin, (req, res) => {
  if (!assertValidId(res, req.params.id, 'category ID')) return;
  const removed = deleteById('categories', req.params.id);
  if (!removed) return fail(res, 'Category not found', 404);
  return ok(res, null, 'Category deleted');
});

// Subcategories
router.get('/subcategories', authAdmin, (_req, res) => {
  return ok(res, find('subcategories'), 'Subcategories fetched');
});

router.get('/subcategories/:id', authAdmin, (req, res) => {
  if (!assertValidId(res, req.params.id, 'subcategory ID')) return;
  const sub = findById('subcategories', req.params.id);
  if (!sub) return fail(res, 'Subcategory not found', 404);
  return ok(res, sub, 'Subcategory fetched');
});

router.post('/subcategories', authAdmin, parseUpload, (req, res) => {
  const body = req.body || {};
  const categoryId = body.categoryId || body.category;
  if (!body.name || !categoryId) return fail(res, 'name and category are required', 400);
  const img = req.filesByField?.image?.[0];
  const sub = insert('subcategories', {
    name: body.name,
    slug: String(body.name).toLowerCase().replace(/[^a-z0-9]+/g, '-'),
    categoryId: String(categoryId),
    category: String(categoryId),
    description: body.description || '',
    image: img ? buildFileUrl(req, img) : body.image || '',
    isActive: parseBool(body.isActive, true),
  });
  return ok(res, sub, 'Subcategory created', 201);
});

router.patch('/subcategories/:id', authAdmin, parseUpload, (req, res) => {
  if (!assertValidId(res, req.params.id, 'subcategory ID')) return;
  const sub = findById('subcategories', req.params.id);
  if (!sub) return fail(res, 'Subcategory not found', 404);
  const updates = { ...(req.body || {}) };
  const img = req.filesByField?.image?.[0];
  if (img) updates.image = buildFileUrl(req, img);
  const updated = updateById('subcategories', sub._id, updates);
  return ok(res, updated, 'Subcategory updated');
});

router.delete('/subcategories/:id', authAdmin, (req, res) => {
  if (!assertValidId(res, req.params.id, 'subcategory ID')) return;
  const removed = deleteById('subcategories', req.params.id);
  if (!removed) return fail(res, 'Subcategory not found', 404);
  return ok(res, null, 'Subcategory deleted');
});

// ==================== 04 - PRODUCTS, VARIANTS & LUXURY ====================
router.get('/own/products', authAdmin, (req, res) => {
  const list = find('products', (p) => !p.vendorId || p.isAdminOwn).map(hydrateProduct);
  const { items, pagination } = paginate(list, req.query);
  return ok(res, items, 'Admin own products fetched', 200, { pagination });
});

router.get('/own/products/:id', authAdmin, (req, res) => {
  if (!assertValidId(res, req.params.id, 'product ID')) return;
  const prod = findById('products', req.params.id);
  if (!prod) return fail(res, 'Product not found', 404);
  return ok(res, hydrateProduct(prod), 'Admin own product fetched');
});

router.get('/vendor-products', authAdmin, (req, res) => {
  const list = find('products', (p) => Boolean(p.vendorId)).map(hydrateProduct);
  const { items, pagination } = paginate(list, req.query);
  return ok(res, items, 'Vendor products fetched', 200, { pagination });
});

router.get('/vendors/:vendorId/products', authAdmin, (req, res) => {
  if (!assertValidId(res, req.params.vendorId, 'vendor ID')) return;
  const list = find('products', (p) => String(p.vendorId) === req.params.vendorId).map(hydrateProduct);
  const { items, pagination } = paginate(list, req.query);
  return ok(res, items, 'Vendor products fetched', 200, { pagination });
});

router.get('/products/featured', authAdmin, (req, res) => {
  const list = find('products', (p) => Boolean(p.isFeatured)).map(hydrateProduct);
  return ok(res, list, 'Featured products fetched');
});

router.patch('/products/featured', authAdmin, (req, res) => {
  const { productId, isFeatured } = req.body || {};
  if (!assertValidId(res, productId, 'product ID')) return;
  const updated = updateById('products', productId, { isFeatured: Boolean(isFeatured) });
  if (!updated) return fail(res, 'Product not found', 404);
  return ok(res, hydrateProduct(updated), 'Featured status updated');
});

router.get('/products/variants/:productId', authAdmin, (req, res) => {
  if (!assertValidId(res, req.params.productId, 'product ID')) return;
  const vars = find('variants', (v) => String(v.productId) === req.params.productId).map(hydrateVariant);
  return ok(res, vars, 'Product variants fetched');
});

router.post('/products/variants/:productId', authAdmin, parseUpload, (req, res) => {
  if (!assertValidId(res, req.params.productId, 'product ID')) return;
  const prod = findById('products', req.params.productId);
  if (!prod) return fail(res, 'Product not found', 404);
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

router.get('/variants/:id', authAdmin, (req, res) => {
  if (!assertValidId(res, req.params.id, 'variant ID')) return;
  const v = findById('variants', req.params.id);
  if (!v) return fail(res, 'Variant not found', 404);
  return ok(res, hydrateVariant(v), 'Variant fetched');
});

router.patch('/variants/:id', authAdmin, parseUpload, (req, res) => {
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

router.delete('/variants/:id', authAdmin, (req, res) => {
  if (!assertValidId(res, req.params.id, 'variant ID')) return;
  const removed = deleteById('variants', req.params.id);
  if (!removed) return fail(res, 'Variant not found', 404);
  return ok(res, null, 'Variant deleted');
});

router.get('/products', authAdmin, (req, res) => {
  let list = find('products');
  if (req.query.status) list = list.filter((p) => p.status === req.query.status);
  const { items, pagination } = paginate(list.map(hydrateProduct), req.query);
  return ok(res, items, 'All products fetched', 200, { pagination });
});

router.get('/products/:id', authAdmin, (req, res) => {
  if (!assertValidId(res, req.params.id, 'product ID')) return;
  const prod = findById('products', req.params.id);
  if (!prod) return fail(res, 'Product not found', 404);
  return ok(res, hydrateProduct(prod), 'Product fetched');
});

router.post('/products', authAdmin, parseUpload, (req, res) => {
  const body = req.body || {};
  const images = buildFilesUrls(req, req.filesByField?.images || []);
  const sub = body.subCategoryId ? findById('subcategories', body.subCategoryId) : null;
  const categoryId = body.categoryId || sub?.categoryId || sub?.category || null;

  const product = insert('products', {
    vendorId: body.vendorId || null,
    isAdminOwn: !body.vendorId,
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
    luxuryStatus: parseBool(body.isLuxury, false) ? 'approved' : 'none',
    gender: body.gender || 'other',
    keyFeatures: parseJsonField(body.keyFeatures, []),
    specifications: parseJsonField(body.specifications, []),
    images,
    status: body.status || 'approved',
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

router.patch('/products/:id', authAdmin, parseUpload, (req, res) => {
  if (!assertValidId(res, req.params.id, 'product ID')) return;
  const prod = findById('products', req.params.id);
  if (!prod) return fail(res, 'Product not found', 404);
  const body = { ...(req.body || {}) };
  if (body.keyFeatures) body.keyFeatures = parseJsonField(body.keyFeatures, prod.keyFeatures);
  if (body.specifications) body.specifications = parseJsonField(body.specifications, prod.specifications);
  const newImgs = buildFilesUrls(req, req.filesByField?.images || []);
  if (newImgs.length) body.images = [...(prod.images || []), ...newImgs];
  const updated = updateById('products', prod._id, body);
  return ok(res, hydrateProduct(updated), 'Product updated');
});

router.patch('/products/:id/submit', authAdmin, (req, res) => {
  if (!assertValidId(res, req.params.id, 'product ID')) return;
  const updated = updateById('products', req.params.id, { status: 'approved' });
  if (!updated) return fail(res, 'Product not found', 404);
  return ok(res, hydrateProduct(updated), 'Product submitted');
});

router.patch('/products/:id/status', authAdmin, (req, res) => {
  if (!assertValidId(res, req.params.id, 'product ID')) return;
  const { status, rejectionReason } = req.body || {};
  if (!status) return fail(res, 'status is required', 400);
  const updated = updateById('products', req.params.id, { status, rejectionReason: rejectionReason || '' });
  if (!updated) return fail(res, 'Product not found', 404);
  return ok(res, hydrateProduct(updated), 'Product status updated');
});

router.patch('/products/:id/commission', authAdmin, (req, res) => {
  if (!assertValidId(res, req.params.id, 'product ID')) return;
  const { commissionPercent } = req.body || {};
  const updated = updateById('products', req.params.id, { commissionPercent: Number(commissionPercent || 0) });
  if (!updated) return fail(res, 'Product not found', 404);
  return ok(res, hydrateProduct(updated), 'Product commission updated');
});

router.get('/products/:id/influencer-promotion', authAdmin, (req, res) => {
  if (!assertValidId(res, req.params.id, 'product ID')) return;
  const prod = findById('products', req.params.id);
  if (!prod) return fail(res, 'Product not found', 404);
  return ok(
    res,
    {
      productId: prod._id,
      influencerPromotionEnabled: Boolean(prod.influencerPromotionEnabled),
      influencerCommissionPercent: Number(prod.influencerCommissionPercent || 0),
    },
    'Influencer promotion fetched'
  );
});

router.patch('/products/:id/influencer-promotion', authAdmin, (req, res) => {
  if (!assertValidId(res, req.params.id, 'product ID')) return;
  const { enabled, influencerCommissionPercent } = req.body || {};
  const updated = updateById('products', req.params.id, {
    influencerPromotionEnabled: enabled !== undefined ? Boolean(enabled) : true,
    influencerCommissionPercent: Number(influencerCommissionPercent || 0),
  });
  if (!updated) return fail(res, 'Product not found', 404);
  return ok(res, hydrateProduct(updated), 'Influencer promotion updated');
});

router.delete('/products/:id', authAdmin, (req, res) => {
  if (!assertValidId(res, req.params.id, 'product ID')) return;
  const removed = deleteById('products', req.params.id);
  if (!removed) return fail(res, 'Product not found', 404);
  return ok(res, null, 'Product deleted');
});

// Luxury Moderation & Ads
router.get('/luxury/products', authAdmin, (req, res) => {
  const list = find('products', (p) => p.isLuxury || p.luxuryStatus === 'pending').map(hydrateProduct);
  const { items, pagination } = paginate(list, req.query);
  return ok(res, items, 'Admin luxury products fetched', 200, { pagination });
});

router.patch('/products/:id/luxury', authAdmin, (req, res) => {
  if (!assertValidId(res, req.params.id, 'product ID')) return;
  const { action = 'approve', status } = req.body || {};
  const approved = action === 'approve' || status === 'approved';
  const updated = updateById('products', req.params.id, {
    isLuxury: approved,
    luxuryStatus: approved ? 'approved' : 'rejected',
  });
  if (!updated) return fail(res, 'Product not found', 404);
  return ok(res, hydrateProduct(updated), 'Luxury decision saved');
});

router.patch('/products/:id/luxury/remove', authAdmin, (req, res) => {
  if (!assertValidId(res, req.params.id, 'product ID')) return;
  const updated = updateById('products', req.params.id, { isLuxury: false, luxuryStatus: 'none' });
  if (!updated) return fail(res, 'Product not found', 404);
  return ok(res, hydrateProduct(updated), 'Removed from luxury');
});

router.patch('/products/:id/luxury/commission', authAdmin, (req, res) => {
  if (!assertValidId(res, req.params.id, 'product ID')) return;
  const { commissionPercent } = req.body || {};
  const updated = updateById('products', req.params.id, {
    luxuryCommissionPercent: Number(commissionPercent || 0),
  });
  if (!updated) return fail(res, 'Product not found', 404);
  return ok(res, hydrateProduct(updated), 'Luxury commission updated');
});

router.get('/luxury/ads', authAdmin, (_req, res) => {
  return ok(res, find('luxuryAds'), 'Luxury ads fetched');
});

router.get('/luxury/ads/:id', authAdmin, (req, res) => {
  if (!assertValidId(res, req.params.id, 'ad ID')) return;
  const ad = findById('luxuryAds', req.params.id);
  if (!ad) return fail(res, 'Luxury ad not found', 404);
  return ok(res, ad, 'Luxury ad fetched');
});

router.post('/luxury/ads', authAdmin, parseUpload, (req, res) => {
  const body = req.body || {};
  const mediaFile = req.filesByField?.media?.[0] || req.filesByField?.image?.[0] || req.filesByField?.video?.[0];
  const ad = insert('luxuryAds', {
    title: body.title || '',
    subtitle: body.subtitle || '',
    mediaType: body.mediaType || 'image',
    mediaUrl: mediaFile ? buildFileUrl(req, mediaFile) : body.mediaUrl || '',
    link: body.link || '',
    isActive: parseBool(body.isActive, true),
  });
  return ok(res, ad, 'Luxury ad created', 201);
});

router.patch('/luxury/ads/:id', authAdmin, parseUpload, (req, res) => {
  if (!assertValidId(res, req.params.id, 'ad ID')) return;
  const ad = findById('luxuryAds', req.params.id);
  if (!ad) return fail(res, 'Luxury ad not found', 404);
  const updates = { ...(req.body || {}) };
  const mediaFile = req.filesByField?.media?.[0] || req.filesByField?.image?.[0] || req.filesByField?.video?.[0];
  if (mediaFile) updates.mediaUrl = buildFileUrl(req, mediaFile);
  const updated = updateById('luxuryAds', ad._id, updates);
  return ok(res, updated, 'Luxury ad updated');
});

router.delete('/luxury/ads/:id', authAdmin, (req, res) => {
  if (!assertValidId(res, req.params.id, 'ad ID')) return;
  const removed = deleteById('luxuryAds', req.params.id);
  if (!removed) return fail(res, 'Luxury ad not found', 404);
  return ok(res, null, 'Luxury ad deleted');
});

// ==================== 05 - ORDERS, WAREHOUSE, SHIPMENTS, VENDOR-ORDERS ====================
router.get('/orders', authAdmin, (req, res) => {
  let list = find('orders').sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  if (req.query.status) list = list.filter((o) => o.status === req.query.status);
  const { items, pagination } = paginate(list, req.query);
  return ok(res, items, 'Orders fetched', 200, { pagination });
});

router.get('/orders/:id', authAdmin, (req, res) => {
  if (!assertValidId(res, req.params.id, 'order ID')) return;
  const order = findById('orders', req.params.id);
  if (!order) return fail(res, 'Order not found', 404);
  return ok(res, order, 'Order fetched');
});

router.patch('/orders/:id/items/:itemId/status', authAdmin, (req, res) => {
  if (!assertValidId(res, req.params.id, 'order ID')) return;
  const order = findById('orders', req.params.id);
  if (!order) return fail(res, 'Order not found', 404);
  const { status } = req.body || {};
  const items = order.items.map((it) =>
    String(it._id) === String(req.params.itemId) ? { ...it, status } : it
  );
  const updated = updateById('orders', order._id, { items, status });
  return ok(res, updated, 'Order item status updated');
});

router.patch('/orders/:id/receive', authAdmin, (req, res) => {
  if (!assertValidId(res, req.params.id, 'order ID')) return;
  const vo = findOne(
    'vendorOrders',
    (v) => String(v._id) === req.params.id || String(v.orderId) === req.params.id
  );
  if (vo) {
    const updated = updateById('vendorOrders', vo._id, {
      warehouseStatus: 'received_at_warehouse',
      status: 'received_at_warehouse',
    });
    return ok(res, updated, 'Order received at warehouse');
  }
  const order = findById('orders', req.params.id);
  if (!order) return fail(res, 'Order not found', 404);
  const updated = updateById('orders', order._id, { warehouseStatus: 'received_at_warehouse' });
  return ok(res, updated, 'Order received at warehouse');
});

router.get('/warehouse', authAdmin, (req, res) => {
  const list = find('vendorOrders');
  const { items, pagination } = paginate(list, req.query);
  return ok(res, items, 'Warehouse orders fetched', 200, { pagination });
});

router.post('/shipments', authAdmin, (req, res) => {
  const { orderId, itemIds = [], courier, trackingId, trackingUrl, package: pkg } = req.body || {};
  if (!orderId) return fail(res, 'orderId is required', 400);
  const shipment = insert('shipments', {
    orderId,
    itemIds,
    courier: courier || 'Delhivery',
    trackingId: trackingId || `TRK${Date.now()}`,
    trackingUrl: trackingUrl || '',
    package: pkg || {},
    status: 'created',
    events: [{ _id: generateObjectId(), status: 'created', note: 'Shipment created', createdAt: new Date().toISOString() }],
  });
  return ok(res, shipment, 'Shipment created', 201);
});

router.get('/shipments', authAdmin, (req, res) => {
  const list = find('shipments');
  const { items, pagination } = paginate(list, req.query);
  return ok(res, items, 'Shipments fetched', 200, { pagination });
});

router.get('/shipments/:id', authAdmin, (req, res) => {
  if (!assertValidId(res, req.params.id, 'shipment ID')) return;
  const s = findById('shipments', req.params.id);
  if (!s) return fail(res, 'Shipment not found', 404);
  return ok(res, s, 'Shipment fetched');
});

router.patch('/shipments/:id/status', authAdmin, (req, res) => {
  if (!assertValidId(res, req.params.id, 'shipment ID')) return;
  const s = findById('shipments', req.params.id);
  if (!s) return fail(res, 'Shipment not found', 404);
  const { status, location = '', note = '' } = req.body || {};
  const events = [
    ...(s.events || []),
    { _id: generateObjectId(), status, location, note, createdAt: new Date().toISOString() },
  ];
  const updated = updateById('shipments', s._id, { status, events });
  if (status === 'delivered' && s.orderId) {
    const order = findById('orders', s.orderId);
    if (order) {
      const items = order.items.map((it) =>
        !s.itemIds?.length || s.itemIds.includes(String(it._id)) ? { ...it, status: 'delivered' } : it
      );
      updateById('orders', order._id, { items, status: 'delivered' });
    }
  }
  return ok(res, updated, 'Shipment status updated');
});

router.post('/shipments/:id/cancel', authAdmin, (req, res) => {
  if (!assertValidId(res, req.params.id, 'shipment ID')) return;
  const s = findById('shipments', req.params.id);
  if (!s) return fail(res, 'Shipment not found', 404);
  const updated = updateById('shipments', s._id, {
    status: 'cancelled',
    cancelReason: req.body?.reason || 'Cancelled',
  });
  return ok(res, updated, 'Shipment cancelled');
});

// Admin Vendor-Orders
router.get('/vendor-orders', authAdmin, (req, res) => {
  const list = find('vendorOrders');
  const { items, pagination } = paginate(list, req.query);
  return ok(res, items, 'Vendor orders fetched', 200, { pagination });
});

router.get('/vendor-orders/:id', authAdmin, (req, res) => {
  if (!assertValidId(res, req.params.id, 'vendor order ID')) return;
  const vo = findById('vendorOrders', req.params.id);
  if (!vo) return fail(res, 'Vendor order not found', 404);
  return ok(res, vo, 'Vendor order fetched');
});

router.patch('/vendor-orders/:id/status', authAdmin, (req, res) => {
  if (!assertValidId(res, req.params.id, 'vendor order ID')) return;
  const updated = updateById('vendorOrders', req.params.id, { status: req.body?.status });
  if (!updated) return fail(res, 'Vendor order not found', 404);
  return ok(res, updated, 'Vendor order status updated');
});

router.patch('/vendor-orders/:id/tracking', authAdmin, (req, res) => {
  if (!assertValidId(res, req.params.id, 'vendor order ID')) return;
  const { courier, trackingId, trackingUrl } = req.body || {};
  const updated = updateById('vendorOrders', req.params.id, { courier, trackingId, trackingUrl });
  if (!updated) return fail(res, 'Vendor order not found', 404);
  return ok(res, updated, 'Vendor order tracking updated');
});

router.post('/vendor-orders/:id/events', authAdmin, (req, res) => {
  if (!assertValidId(res, req.params.id, 'vendor order ID')) return;
  const vo = findById('vendorOrders', req.params.id);
  if (!vo) return fail(res, 'Vendor order not found', 404);
  const { label, location = '', note = '' } = req.body || {};
  const events = [
    ...(vo.events || []),
    { _id: generateObjectId(), label: label || 'Update', location, note, createdAt: new Date().toISOString() },
  ];
  const updated = updateById('vendorOrders', vo._id, { events });
  return ok(res, updated, 'Event added');
});

// ==================== 06 - REVIEWS, COMMISSIONS, FINANCE ====================
router.get('/reviews', authAdmin, (req, res) => {
  const list = find('reviews');
  const { items, pagination } = paginate(list, req.query);
  return ok(res, items, 'Reviews fetched', 200, { pagination });
});

router.get('/reviews/:id', authAdmin, (req, res) => {
  if (!assertValidId(res, req.params.id, 'review ID')) return;
  const r = findById('reviews', req.params.id);
  if (!r) return fail(res, 'Review not found', 404);
  return ok(res, r, 'Review fetched');
});

router.delete('/delete-reviews/:id', authAdmin, (req, res) => {
  if (!assertValidId(res, req.params.id, 'review ID')) return;
  const removed = deleteById('reviews', req.params.id);
  if (!removed) return fail(res, 'Review not found', 404);
  return ok(res, null, 'Review deleted');
});

router.get('/commission/summary', authAdmin, (_req, res) => {
  const list = find('commissions');
  const totalCommission = list.reduce((s, c) => s + Number(c.amount || 0), 0);
  return ok(res, { totalCommission, count: list.length }, 'Commission summary fetched');
});

router.get('/commission/history', authAdmin, (req, res) => {
  const { items, pagination } = paginate(find('commissions'), req.query);
  return ok(res, items, 'Commission history fetched', 200, { pagination });
});

router.get('/commission/by-product', authAdmin, (_req, res) => {
  const list = find('commissions');
  const grouped = {};
  for (const c of list) {
    const pid = c.productId || 'unknown';
    if (!grouped[pid]) grouped[pid] = { productId: pid, totalCommission: 0, count: 0 };
    grouped[pid].totalCommission += Number(c.amount || 0);
    grouped[pid].count += 1;
  }
  return ok(res, Object.values(grouped), 'Commission by product fetched');
});

router.get('/income', authAdmin, (req, res) => {
  let list = find('walletEntries');
  if (req.query.ownerType) list = list.filter((e) => e.ownerType === req.query.ownerType);
  if (req.query.ownerId) list = list.filter((e) => String(e.ownerId) === String(req.query.ownerId));
  if (req.query.type) list = list.filter((e) => e.type === req.query.type);
  const { items, pagination } = paginate(list, req.query);
  return ok(res, items, 'Income entries fetched', 200, { pagination });
});

router.get('/income/summary', authAdmin, (_req, res) => {
  const orders = find('orders');
  const totalSales = orders.reduce((s, o) => s + Number(o.grandTotal || 0), 0);
  const commissions = find('commissions').reduce((s, c) => s + Number(c.amount || 0), 0);
  return ok(res, { totalSales, totalOrders: orders.length, totalCommissions: commissions }, 'Income summary fetched');
});

router.post('/wallet/credit', authAdmin, (req, res) => {
  const { ownerType, ownerId, type = 'admin_credit', amount, note = '' } = req.body || {};
  if (!ownerType || !ownerId || !amount) {
    return fail(res, 'ownerType, ownerId and amount are required', 400);
  }
  const wallet = creditWallet(ownerType, ownerId, Number(amount), type, note);
  return ok(res, wallet, 'Wallet credited');
});

router.patch('/withdrawals/:id', authAdmin, (req, res) => {
  if (!assertValidId(res, req.params.id, 'withdrawal ID')) return;
  const w = findById('withdrawals', req.params.id);
  if (!w) return fail(res, 'Withdrawal not found', 404);
  const { action } = req.body || {};
  const status = action === 'paid' ? 'paid' : 'rejected';
  if (status === 'rejected' && w.status === 'pending') {
    creditWallet(w.ownerType, w.ownerId, w.amount, 'refund', 'Rejected withdrawal refunded');
  }
  const updated = updateById('withdrawals', w._id, { status, processedAt: new Date().toISOString() });
  return ok(res, updated, `Withdrawal ${status}`);
});

router.post('/payouts/run', authAdmin, (_req, res) => {
  const pending = find('withdrawals', (w) => w.status === 'pending');
  const created = pending.map((w) => {
    updateById('withdrawals', w._id, { status: 'paid', processedAt: new Date().toISOString() });
    return insert('payouts', {
      ownerType: w.ownerType,
      ownerId: w.ownerId,
      amount: w.amount,
      status: 'paid',
      mode: 'auto',
    });
  });
  return ok(res, { processed: created.length, payouts: created }, 'Payouts executed');
});

router.get('/payouts', authAdmin, (req, res) => {
  let list = find('payouts');
  if (req.query.status) list = list.filter((p) => p.status === req.query.status);
  if (req.query.ownerType) list = list.filter((p) => p.ownerType === req.query.ownerType);
  const { items, pagination } = paginate(list, req.query);
  return ok(res, items, 'Payouts fetched', 200, { pagination });
});

router.get('/commission-rates', authAdmin, (_req, res) => {
  const rates = find('commissionRates').sort((a, b) => a.level - b.level);
  return ok(res, rates, 'Commission rates fetched');
});

router.put('/commission-rates', authAdmin, (req, res) => {
  const { rates } = req.body || {};
  if (!Array.isArray(rates)) return fail(res, 'rates array is required', 400);
  const updated = rates.map((r) => ({
    _id: generateObjectId(),
    level: Number(r.level),
    percent: Number(r.percent),
  }));
  replaceCollection('commissionRates', updated);
  return ok(res, updated, 'Commission rates updated');
});

router.put('/commission-rates/:level', authAdmin, (req, res) => {
  const level = Number(req.params.level);
  const percent = Number(req.body?.percent);
  const existing = findOne('commissionRates', (r) => Number(r.level) === level);
  if (existing) {
    const updated = updateById('commissionRates', existing._id, { percent });
    return ok(res, updated, 'Commission rate updated');
  }
  const created = insert('commissionRates', { level, percent });
  return ok(res, created, 'Commission rate created');
});

// ==================== 07 - REFUNDS, SUPPORT, SETTINGS, TOP PRODUCTS, TX ====================
router.get('/refunds', authAdmin, (req, res) => {
  const { items, pagination } = paginate(find('refunds'), req.query);
  return ok(res, items, 'Refunds fetched', 200, { pagination });
});

router.get('/refunds/:id', authAdmin, (req, res) => {
  if (!assertValidId(res, req.params.id, 'refund ID')) return;
  const r = findById('refunds', req.params.id);
  if (!r) return fail(res, 'Refund not found', 404);
  return ok(res, r, 'Refund fetched');
});

router.patch('/refunds/:id/decision', authAdmin, (req, res) => {
  if (!assertValidId(res, req.params.id, 'refund ID')) return;
  const { decision = 'approved', note = '' } = req.body || {};
  const updated = updateById('refunds', req.params.id, { status: decision, adminNote: note });
  if (!updated) return fail(res, 'Refund not found', 404);
  return ok(res, updated, 'Refund decision saved');
});

router.post('/refunds/:id/refund', authAdmin, (req, res) => {
  if (!assertValidId(res, req.params.id, 'refund ID')) return;
  const r = findById('refunds', req.params.id);
  if (!r) return fail(res, 'Refund not found', 404);
  creditWallet('user', r.userId, r.amount, 'refund', `Refund for order ${r.orderNumber || r.orderId}`);
  const updated = updateById('refunds', r._id, { status: 'refunded', refundedAt: new Date().toISOString() });
  return ok(res, updated, 'Refund processed');
});

router.post('/orders/:id/refund-due', authAdmin, (req, res) => {
  if (!assertValidId(res, req.params.id, 'order ID')) return;
  const order = findById('orders', req.params.id);
  if (!order) return fail(res, 'Order not found', 404);
  const updated = updateById('orders', order._id, { refundDue: true });
  return ok(res, updated, 'Order marked refund due');
});

router.get('/support-tickets', authAdmin, (req, res) => {
  const { items, pagination } = paginate(find('supportTickets'), req.query);
  return ok(res, items, 'Support tickets fetched', 200, { pagination });
});

router.get('/support-tickets/:id', authAdmin, (req, res) => {
  if (!assertValidId(res, req.params.id, 'ticket ID')) return;
  const t = findById('supportTickets', req.params.id);
  if (!t) return fail(res, 'Ticket not found', 404);
  return ok(res, t, 'Ticket fetched');
});

router.patch('/support-tickets/:id/status', authAdmin, (req, res) => {
  if (!assertValidId(res, req.params.id, 'ticket ID')) return;
  const updated = updateById('supportTickets', req.params.id, { status: req.body?.status || 'resolved' });
  if (!updated) return fail(res, 'Ticket not found', 404);
  return ok(res, updated, 'Ticket status updated');
});

router.get('/settings', authAdmin, (_req, res) => {
  const settings = find('settings')[0] || {};
  return ok(res, settings, 'Settings fetched');
});

router.patch('/settings', authAdmin, (req, res) => {
  const existing = find('settings')[0];
  const updated = existing
    ? updateById('settings', existing._id, req.body || {})
    : insert('settings', req.body || {});
  return ok(res, updated, 'Settings updated');
});

router.get('/top-products', authAdmin, (_req, res) => {
  const entries = find('topProducts').sort((a, b) => a.order - b.order);
  return ok(res, entries, 'Top products fetched');
});

router.put('/top-products', authAdmin, (req, res) => {
  const { productIds = [] } = req.body || {};
  const entries = productIds.slice(0, 25).map((pid, idx) => ({
    _id: generateObjectId(),
    productId: String(pid),
    order: idx + 1,
  }));
  replaceCollection('topProducts', entries);
  return ok(res, entries, 'Top products updated');
});

router.get('/transactions', authAdmin, (req, res) => {
  const { items, pagination } = paginate(find('transactions'), req.query);
  return ok(res, items, 'Transactions fetched', 200, { pagination });
});

router.get('/transactions/:id', authAdmin, (req, res) => {
  if (!assertValidId(res, req.params.id, 'transaction ID')) return;
  const tx = findById('transactions', req.params.id);
  if (!tx) return fail(res, 'Transaction not found', 404);
  return ok(res, tx, 'Transaction fetched');
});

// ==================== 08 - USERS, VENDORS, INFLUENCERS, SUB-ADMINS, COUPONS ====================
router.get('/users', authAdmin, (req, res) => {
  const list = find('users').map(sanitizeUser);
  const { items, pagination } = paginate(list, req.query);
  return ok(res, items, 'Users fetched', 200, { pagination });
});

router.get('/user-kyc-requests', authAdmin, (req, res) => {
  const list = find('users', (u) => u.kycStatus === 'pending').map(sanitizeUser);
  return ok(res, list, 'User KYC requests fetched');
});

router.get('/users/:id', authAdmin, (req, res) => {
  if (!assertValidId(res, req.params.id, 'user ID')) return;
  const u = findById('users', req.params.id);
  if (!u) return fail(res, 'User not found', 404);
  return ok(res, sanitizeUser(u), 'User fetched');
});

router.patch('/users/:id/kyc', authAdmin, (req, res) => {
  if (!assertValidId(res, req.params.id, 'user ID')) return;
  const { status = 'approved', reason = '' } = req.body || {};
  const updated = updateById('users', req.params.id, { kycStatus: status, kycRejectionReason: reason });
  if (!updated) return fail(res, 'User not found', 404);
  return ok(res, sanitizeUser(updated), 'User KYC reviewed');
});

router.get('/vendors', authAdmin, (req, res) => {
  const list = find('vendors').map(sanitizeUser);
  const { items, pagination } = paginate(list, req.query);
  return ok(res, items, 'Vendors fetched', 200, { pagination });
});

router.get('/kyc-requests', authAdmin, (_req, res) => {
  const list = find('vendors', (v) => v.kycStatus === 'pending').map(sanitizeUser);
  return ok(res, list, 'Vendor KYC requests fetched');
});

router.get('/vendors/:id', authAdmin, (req, res) => {
  if (!assertValidId(res, req.params.id, 'vendor ID')) return;
  const v = findById('vendors', req.params.id);
  if (!v) return fail(res, 'Vendor not found', 404);
  return ok(res, sanitizeUser(v), 'Vendor fetched');
});

function handleVendorKycReview(req, res) {
  if (!assertValidId(res, req.params.id, 'vendor ID')) return;
  const { status = 'approved', action, reason = '' } = req.body || {};
  const finalStatus = action === 'approve' ? 'approved' : action === 'reject' ? 'rejected' : status;
  const updated = updateById('vendors', req.params.id, {
    kycStatus: finalStatus,
    kycRejectionReason: reason,
  });
  if (!updated) return fail(res, 'Vendor not found', 404);
  return ok(res, sanitizeUser(updated), 'Vendor KYC reviewed');
}
router.patch('/vendors/kyc/:id', authAdmin, handleVendorKycReview);
router.patch('/vendors/:id/kyc', authAdmin, handleVendorKycReview);

// Staff-protected Influencer Management
router.get('/influencer-kyc-requests', authStaff, (_req, res) => {
  const list = find('influencers', (i) => i.kycStatus === 'pending').map(sanitizeUser);
  return ok(res, list, 'Influencer KYC requests fetched');
});

router.get('/influencers', authStaff, (req, res) => {
  const list = find('influencers').map(sanitizeUser);
  const { items, pagination } = paginate(list, req.query);
  return ok(res, items, 'Influencers fetched', 200, { pagination });
});

router.get('/influencers/:id', authStaff, (req, res) => {
  if (!assertValidId(res, req.params.id, 'influencer ID')) return;
  const inf = findById('influencers', req.params.id);
  if (!inf) return fail(res, 'Influencer not found', 404);
  return ok(res, sanitizeUser(inf), 'Influencer fetched');
});

router.patch('/influencers/:id/status', authStaff, (req, res) => {
  if (!assertValidId(res, req.params.id, 'influencer ID')) return;
  const updated = updateById('influencers', req.params.id, { status: req.body?.status || 'active' });
  if (!updated) return fail(res, 'Influencer not found', 404);
  return ok(res, sanitizeUser(updated), 'Influencer status updated');
});

router.patch('/influencers/:id/kyc', authStaff, (req, res) => {
  if (!assertValidId(res, req.params.id, 'influencer ID')) return;
  const { status = 'approved', reason = '' } = req.body || {};
  const updated = updateById('influencers', req.params.id, {
    kycStatus: status,
    kycRejectionReason: reason,
  });
  if (!updated) return fail(res, 'Influencer not found', 404);
  return ok(res, sanitizeUser(updated), 'Influencer KYC reviewed');
});

router.delete('/influencers/:id', authStaff, (req, res) => {
  if (!assertValidId(res, req.params.id, 'influencer ID')) return;
  const removed = deleteById('influencers', req.params.id);
  if (!removed) return fail(res, 'Influencer not found', 404);
  return ok(res, null, 'Influencer deleted');
});

router.get('/influencer-sales', authStaff, (req, res) => {
  const { items, pagination } = paginate(find('influencerSales'), req.query);
  return ok(res, items, 'Influencer sales fetched', 200, { pagination });
});

// Sub-Admins Management
router.post('/create-subadmins', authAdmin, async (req, res) => {
  const { name, email, phone, password, permissions = [] } = req.body || {};
  if (!name || !email || !password) return fail(res, 'name, email and password are required', 400);
  const existing = findOne('subadmins', (s) => s.email.toLowerCase() === String(email).toLowerCase());
  if (existing) return fail(res, 'Sub-admin email already exists', 409);
  const hashedPassword = await bcrypt.hash(String(password), 10);
  const sub = insert('subadmins', {
    name,
    email: String(email).toLowerCase(),
    phone: phone || '',
    password: hashedPassword,
    permissions,
    role: 'subadmin',
    status: 'active',
  });
  return ok(res, sanitizeUser(sub), 'Sub-admin created', 201);
});

router.get('/subadmins', authAdmin, (_req, res) => {
  return ok(res, find('subadmins').map(sanitizeUser), 'Sub-admins fetched');
});

router.get('/subadmins/:id', authAdmin, (req, res) => {
  if (!assertValidId(res, req.params.id, 'subadmin ID')) return;
  const s = findById('subadmins', req.params.id);
  if (!s) return fail(res, 'Sub-admin not found', 404);
  return ok(res, sanitizeUser(s), 'Sub-admin fetched');
});

router.patch('/update-subadmins/:id', authAdmin, (req, res) => {
  if (!assertValidId(res, req.params.id, 'subadmin ID')) return;
  const updates = { ...(req.body || {}) };
  delete updates.password;
  const updated = updateById('subadmins', req.params.id, updates);
  if (!updated) return fail(res, 'Sub-admin not found', 404);
  return ok(res, sanitizeUser(updated), 'Sub-admin updated');
});

router.delete('/delete-subadmins/:id', authAdmin, (req, res) => {
  if (!assertValidId(res, req.params.id, 'subadmin ID')) return;
  const removed = deleteById('subadmins', req.params.id);
  if (!removed) return fail(res, 'Sub-admin not found', 404);
  return ok(res, null, 'Sub-admin deleted');
});

router.delete('/subadmins/:id', authAdmin, (req, res) => {
  if (!assertValidId(res, req.params.id, 'subadmin ID')) return;
  const removed = deleteById('subadmins', req.params.id);
  if (!removed) return fail(res, 'Sub-admin not found', 404);
  return ok(res, null, 'Sub-admin deleted');
});

// Coupons Management
router.get('/coupons', authAdmin, (_req, res) => {
  return ok(res, find('coupons'), 'Coupons fetched');
});

router.post('/coupons', authAdmin, (req, res) => {
  const { code, discountType = 'percentage', discountValue = 10 } = req.body || {};
  if (!code) return fail(res, 'Coupon code is required', 400);
  const coupon = insert('coupons', {
    ...(req.body || {}),
    code: String(code).toUpperCase(),
    discountType,
    discountValue: Number(discountValue),
    isActive: true,
    usageCount: 0,
  });
  return ok(res, coupon, 'Coupon created', 201);
});

router.patch('/coupons/:id', authAdmin, (req, res) => {
  if (!assertValidId(res, req.params.id, 'coupon ID')) return;
  const updated = updateById('coupons', req.params.id, req.body || {});
  if (!updated) return fail(res, 'Coupon not found', 404);
  return ok(res, updated, 'Coupon updated');
});

router.get('/coupons/:id/usage', authAdmin, (req, res) => {
  if (!assertValidId(res, req.params.id, 'coupon ID')) return;
  const c = findById('coupons', req.params.id);
  if (!c) return fail(res, 'Coupon not found', 404);
  return ok(res, { coupon: c, usageCount: c.usageCount || 0 }, 'Coupon usage fetched');
});

router.post('/coupons/:id/share', authAdmin, (req, res) => {
  if (!assertValidId(res, req.params.id, 'coupon ID')) return;
  const c = findById('coupons', req.params.id);
  if (!c) return fail(res, 'Coupon not found', 404);
  return ok(res, { shared: true, coupon: c }, 'Coupon shared');
});

export default router;
