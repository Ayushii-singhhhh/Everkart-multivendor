import { Router } from 'express';
import { find, findById } from '../db/store.js';
import { ok, fail, assertValidId, paginate } from '../utils/helpers.js';
import { hydrateProduct } from '../services/domain.service.js';

const router = Router();

function getLuxuryProducts(query = {}, extraFilter = () => true) {
  let list = find(
    'products',
    (p) => p.status === 'approved' && p.isActive !== false && Boolean(p.isLuxury) && extraFilter(p)
  );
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
  if (query.isFeatured !== undefined) {
    const want = String(query.isFeatured) === 'true';
    list = list.filter((p) => Boolean(p.isFeatured) === want);
  }
  return list.map(hydrateProduct);
}

router.get('/home', (_req, res) => {
  const banners = find('banners', (b) => b.isActive !== false && b.type === 'luxury');
  const allLux = getLuxuryProducts();
  const catIds = new Set(allLux.map((p) => String(p.categoryId)).filter(Boolean));
  const categories = find('categories', (c) => catIds.has(String(c._id)));
  const featured = allLux.filter((p) => p.isFeatured).slice(0, 12);
  const bestSelling = [...allLux].sort((a, b) => Number(b.soldCount || 0) - Number(a.soldCount || 0)).slice(0, 12);
  const newArrivals = [...allLux]
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
    .slice(0, 12);
  const ads = find('luxuryAds', (a) => a.isActive !== false);

  return ok(
    res,
    { banners, categories, featured, bestSelling, newArrivals, ads },
    'Luxury home fetched'
  );
});

router.get('/best-selling', (req, res) => {
  const list = getLuxuryProducts(req.query).sort(
    (a, b) => Number(b.soldCount || 0) - Number(a.soldCount || 0)
  );
  const { items, pagination } = paginate(list, req.query);
  return ok(res, items, 'Luxury best-selling fetched', 200, { pagination });
});

router.get('/featured', (req, res) => {
  const list = getLuxuryProducts(req.query, (p) => Boolean(p.isFeatured));
  const { items, pagination } = paginate(list, req.query);
  return ok(res, items, 'Luxury featured fetched', 200, { pagination });
});

router.get('/categories', (_req, res) => {
  const allLux = getLuxuryProducts();
  const catIds = new Set(allLux.map((p) => String(p.categoryId)).filter(Boolean));
  const categories = find('categories', (c) => catIds.has(String(c._id)));
  return ok(res, categories, 'Luxury categories fetched');
});

router.get('/categories/:categoryId/subcategories', (req, res) => {
  if (!assertValidId(res, req.params.categoryId, 'category ID')) return;
  const allLux = getLuxuryProducts({ categoryId: req.params.categoryId });
  const subIds = new Set(allLux.map((p) => String(p.subCategoryId)).filter(Boolean));
  const subs = find(
    'subcategories',
    (s) =>
      String(s.categoryId || s.category) === String(req.params.categoryId) &&
      (subIds.size === 0 || subIds.has(String(s._id)))
  );
  return ok(res, subs, 'Luxury subcategories fetched');
});

router.get('/subcategories/:subCategoryId/products', (req, res) => {
  if (!assertValidId(res, req.params.subCategoryId, 'subcategory ID')) return;
  const list = getLuxuryProducts({ ...req.query, subCategoryId: req.params.subCategoryId });
  const { items, pagination } = paginate(list, req.query);
  return ok(res, items, 'Luxury subcategory products fetched', 200, { pagination });
});

router.get('/products', (req, res) => {
  const list = getLuxuryProducts(req.query);
  const { items, pagination } = paginate(list, req.query);
  return ok(res, items, 'Luxury products fetched', 200, { pagination });
});

router.get('/products/:id', (req, res) => {
  if (!assertValidId(res, req.params.id, 'product ID')) return;
  const prod = findById('products', req.params.id);
  if (!prod || !prod.isLuxury) return fail(res, 'Luxury product not found', 404);
  return ok(res, hydrateProduct(prod), 'Luxury product fetched');
});

router.get('/ads', (req, res) => {
  let ads = find('luxuryAds', (a) => a.isActive !== false);
  if (req.query.mediaType) {
    ads = ads.filter((a) => String(a.mediaType).toLowerCase() === String(req.query.mediaType).toLowerCase());
  }
  return ok(res, ads, 'Luxury ads fetched');
});

router.get('/ads/:id', (req, res) => {
  if (!assertValidId(res, req.params.id, 'ad ID')) return;
  const ad = findById('luxuryAds', req.params.id);
  if (!ad) return fail(res, 'Luxury ad not found', 404);
  return ok(res, ad, 'Luxury ad fetched');
});

export default router;
