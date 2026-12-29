import { Router } from 'express';
import { find, findById, findOne, insert } from '../db/store.js';
import { ok, fail, assertValidId, paginate, sanitizeUser } from '../utils/helpers.js';

const router = Router();

router.get('/', (req, res) => {
  let list = find('influencers', (i) => i.status === 'active' || i.status === 'approved' || !i.status);
  if (req.query.country) {
    list = list.filter((i) => (i.country || '').toLowerCase() === String(req.query.country).toLowerCase());
  }
  if (req.query.state) {
    list = list.filter((i) => (i.state || '').toLowerCase() === String(req.query.state).toLowerCase());
  }
  if (req.query.city) {
    list = list.filter((i) => (i.city || '').toLowerCase() === String(req.query.city).toLowerCase());
  }
  if (req.query.maxCharge) {
    const max = Number(req.query.maxCharge);
    list = list.filter((i) => Number(i.chargePerReel || i.rate || 0) <= max);
  }
  if (req.query.search) {
    const q = String(req.query.search).toLowerCase();
    list = list.filter(
      (i) =>
        (i.name || '').toLowerCase().includes(q) ||
        (i.handle || '').toLowerCase().includes(q) ||
        (i.niche || '').toLowerCase().includes(q)
    );
  }
  const { items, pagination } = paginate(list.map(sanitizeUser), req.query);
  return ok(res, items, 'Influencers fetched', 200, { pagination });
});

router.post('/track-click', (req, res) => {
  const { code, productId, variantId, visitorId } = req.body || {};
  if (!code || !productId) {
    return fail(res, 'code and productId are required', 400);
  }
  const influencer = findOne('influencers', (i) => i.referralCode === code);
  const click = insert('influencerClicks', {
    code,
    influencerId: influencer?._id || null,
    productId,
    variantId: variantId || null,
    visitorId: visitorId || null,
  });
  return ok(res, click, 'Click tracked');
});

router.get('/:id', (req, res) => {
  if (!assertValidId(res, req.params.id, 'influencer ID')) return;
  const inf = findById('influencers', req.params.id);
  if (!inf) return fail(res, 'Influencer not found', 404);
  const videos = find('influencerVideos', (v) => String(v.influencerId) === String(inf._id));
  return ok(res, { ...sanitizeUser(inf), videos }, 'Influencer fetched');
});

export default router;
