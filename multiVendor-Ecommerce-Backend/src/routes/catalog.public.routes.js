import { Router } from 'express';
import { find, findById } from '../db/store.js';
import { ok, fail, assertValidId, paginate } from '../utils/helpers.js';
import { hydrateProduct, hydrateVariant } from '../services/domain.service.js';

const router = Router();

// --- Categories ---
router.get('/categories', (req, res) => {
  const cats = find('categories', (c) => c.isActive !== false);
  return ok(res, cats, 'Categories fetched');
});

router.get('/categories/home', (_req, res) => {
  const cats = find('categories', (c) => c.isActive !== false && c.isHome);
  const result = cats.length ? cats : find('categories', (c) => c.isActive !== false).slice(0, 8);
  return ok(res, result, 'Home categories fetched');
});

router.get('/categories/:id', (req, res) => {
  if (!assertValidId(res, req.params.id, 'category ID')) return;
  const cat = findById('categories', req.params.id);
  if (!cat) return fail(res, 'Category not found', 404);
  const subCategories = find('subcategories', (s) => String(s.categoryId || s.category) === String(cat._id));
  return ok(res, { ...cat, subCategories }, 'Category fetched');
});

router.get('/categories/:categoryId/subcategories', (req, res) => {
  if (!assertValidId(res, req.params.categoryId, 'category ID')) return;
  const subs = find(
    'subcategories',
    (s) => String(s.categoryId || s.category) === String(req.params.categoryId) && s.isActive !== false
  );
  return ok(res, subs, 'Subcategories fetched');
});

router.get('/subcategories/:id', (req, res) => {
  if (!assertValidId(res, req.params.id, 'subcategory ID')) return;
  const sub = findById('subcategories', req.params.id);
  if (!sub) return fail(res, 'Subcategory not found', 404);
  return ok(res, sub, 'Subcategory fetched');
});

// --- Products (Classic & Shared) ---
function filterPublicProducts(query, extraFilter = () => true) {
  let list = find('products', (p) => p.status === 'approved' && p.isActive !== false && extraFilter(p));
  if (query.categoryId) {
    list = list.filter((p) => {
      const sub = p.subCategoryId ? findById('subcategories', p.subCategoryId) : null;
      const cid = p.categoryId || sub?.categoryId || sub?.category;
      return String(cid) === String(query.categoryId);
    });
  }
  if (query.subCategoryId) {
    list = list.filter((p) => String(p.subCategoryId) === String(query.subCategoryId));
  }
  if (query.search) {
    const q = String(query.search).toLowerCase();
    list = list.filter(
      (p) =>
        (p.name || '').toLowerCase().includes(q) ||
        (p.brand || '').toLowerCase().includes(q) ||
        (p.shortDescription || '').toLowerCase().includes(q)
    );
  }
  if (query.brand) {
    const b = String(query.brand).toLowerCase();
    list = list.filter((p) => (p.brand || '').toLowerCase() === b);
  }
  if (query.type && ['male', 'female', 'other', 'unisex'].includes(String(query.type).toLowerCase())) {
    const t = String(query.type).toLowerCase();
    list = list.filter((p) => (p.gender || p.targetGender || '').toLowerCase() === t);
  }
  return list.map(hydrateProduct);
}

router.get('/products/featured', (req, res) => {
  const list = filterPublicProducts(req.query, (p) => Boolean(p.isFeatured));
  const { items, pagination } = paginate(list, req.query);
  return ok(res, items, 'Featured products fetched', 200, { pagination });
});

router.get('/products/best-selling', (req, res) => {
  const type = String(req.query.type || '').toLowerCase();
  const list = filterPublicProducts(req.query, (p) => {
    if (type === 'luxury') return Boolean(p.isLuxury);
    if (type === 'classic') return !p.isLuxury;
    return true;
  }).sort((a, b) => Number(b.soldCount || 0) - Number(a.soldCount || 0));
  const { items, pagination } = paginate(list, req.query);
  return ok(res, items, 'Best selling products fetched', 200, { pagination });
});

router.get('/products/type/:type', (req, res) => {
  const t = String(req.params.type || '').toLowerCase();
  const list = filterPublicProducts(req.query, (p) => {
    const g = String(p.gender || p.targetGender || 'other').toLowerCase();
    return g === t || (t === 'other' && !p.gender);
  });
  const { items, pagination } = paginate(list, req.query);
  return ok(res, items, `Products for ${t} fetched`, 200, { pagination });
});

router.get('/products/gift-guide', (req, res) => {
  const list = filterPublicProducts(req.query, (p) => Boolean(p.isGift || p.isFeatured || p.isLuxury));
  const { items, pagination } = paginate(list, req.query);
  return ok(res, items, 'Gift guide products fetched', 200, { pagination });
});

router.get('/products', (req, res) => {
  const list = filterPublicProducts(req.query);
  const { items, pagination } = paginate(list, req.query);
  return ok(res, items, 'Products fetched', 200, { pagination });
});

router.get('/products/:id', (req, res) => {
  if (!assertValidId(res, req.params.id, 'product ID')) return;
  const prod = findById('products', req.params.id);
  if (!prod) return fail(res, 'Product not found', 404);
  return ok(res, hydrateProduct(prod), 'Product fetched');
});

// --- Store (Admin-uploaded public catalogue) ---
router.get('/store/products', (req, res) => {
  const list = filterPublicProducts(req.query, (p) => !p.vendorId || p.isAdminOwn);
  const { items, pagination } = paginate(list, req.query);
  return ok(res, items, 'Store products fetched', 200, { pagination });
});

router.get('/store/products/:id', (req, res) => {
  if (!assertValidId(res, req.params.id, 'product ID')) return;
  const prod = findById('products', req.params.id);
  if (!prod) return fail(res, 'Store product not found', 404);
  return ok(res, hydrateProduct(prod), 'Store product fetched');
});

// --- Variants ---
router.get('/products/:productId/variants', (req, res) => {
  if (!assertValidId(res, req.params.productId, 'product ID')) return;
  const variants = find('variants', (v) => String(v.productId) === String(req.params.productId)).map(
    hydrateVariant
  );
  return ok(res, variants, 'Variants fetched');
});

router.get('/variants/:id', (req, res) => {
  if (!assertValidId(res, req.params.id, 'variant ID')) return;
  const v = findById('variants', req.params.id);
  if (!v) return fail(res, 'Variant not found', 404);
  return ok(res, hydrateVariant(v), 'Variant fetched');
});

// --- Banners ---
router.get('/banners', (req, res) => {
  const type = String(req.query.type || '').toLowerCase();
  let banners = find('banners', (b) => b.isActive !== false);
  if (type === 'classic' || type === 'luxury') {
    banners = banners.filter((b) => String(b.type || 'classic').toLowerCase() === type);
  }
  banners.sort((a, b) => Number(a.sortOrder || 0) - Number(b.sortOrder || 0));
  return ok(res, banners, 'Banners fetched');
});

// --- Top Products ---
router.get('/top-products', (_req, res) => {
  const entries = find('topProducts').sort((a, b) => Number(a.order || 0) - Number(b.order || 0));
  let products = entries
    .map((e) => findById('products', e.productId))
    .filter((p) => p && p.status === 'approved')
    .map(hydrateProduct);
  if (!products.length) {
    products = find('products', (p) => p.status === 'approved').slice(0, 25).map(hydrateProduct);
  }
  return ok(res, products.slice(0, 25), 'Top products fetched');
});

// --- Public Product Reviews ---
router.get('/products/:productId/reviews', (req, res) => {
  if (!assertValidId(res, req.params.productId, 'product ID')) return;
  let reviews = find('reviews', (r) => String(r.productId) === String(req.params.productId));
  const total = reviews.length;
  const avg = total
    ? Number((reviews.reduce((s, r) => s + Number(r.rating || 0), 0) / total).toFixed(1))
    : 0;
  const breakdown = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
  for (const r of reviews) {
    const k = Math.min(5, Math.max(1, Math.round(Number(r.rating || 5))));
    breakdown[k] += 1;
  }
  if (req.query.rating) {
    const target = Number(req.query.rating);
    reviews = reviews.filter((r) => Math.round(Number(r.rating)) === target);
  }
  const { items, pagination } = paginate(reviews, req.query);
  return ok(
    res,
    {
      summary: { averageRating: avg, totalReviews: total, breakdown },
      reviews: items,
    },
    'Product reviews fetched',
    200,
    { pagination }
  );
});

export default router;
