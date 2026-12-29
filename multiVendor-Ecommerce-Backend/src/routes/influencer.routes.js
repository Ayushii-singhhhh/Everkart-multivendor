import { Router } from 'express';
import bcrypt from 'bcryptjs';
import {
  find,
  findById,
  findOne,
  insert,
  updateById,
  deleteById,
} from '../db/store.js';
import {
  ok,
  fail,
  assertValidId,
  paginate,
  sanitizeUser,
  generateCode,
  buildFileUrl,
  buildFilesUrls,
} from '../utils/helpers.js';
import { authInfluencer, signToken } from '../middlewares/auth.middleware.js';
import { parseUpload } from '../middlewares/upload.middleware.js';
import { hydrateProduct, getOrCreateWallet, debitWallet } from '../services/domain.service.js';

const router = Router();

// ==================== AUTH & PROFILE ====================
router.post('/register', async (req, res) => {
  const { name, email, phone, password, handle, niche, country, state, city, chargePerReel } =
    req.body || {};
  if (!name || !email || !password) {
    return fail(res, 'name, email and password are required', 400);
  }
  const existing = findOne(
    'influencers',
    (i) => i.email.toLowerCase() === String(email).toLowerCase()
  );
  if (existing) return fail(res, 'Email already registered', 409);

  const hashedPassword = await bcrypt.hash(String(password), 10);
  const influencer = insert('influencers', {
    name,
    email: String(email).toLowerCase(),
    phone: phone || '',
    password: hashedPassword,
    handle: handle || `@${name.toLowerCase().replace(/\s+/g, '')}`,
    niche: niche || 'Lifestyle',
    country: country || 'India',
    state: state || '',
    city: city || '',
    chargePerReel: Number(chargePerReel || 0),
    referralCode: generateCode('INF', 6),
    role: 'influencer',
    kycStatus: 'not_submitted',
    status: 'active',
  });
  getOrCreateWallet('influencer', influencer._id);
  const token = signToken({ id: influencer._id, role: 'influencer', email: influencer.email });
  return ok(
    res,
    { influencer: sanitizeUser(influencer), token },
    'Influencer registered successfully',
    201
  );
});

router.post('/login', async (req, res) => {
  const { email, phone, password } = req.body || {};
  if ((!email && !phone) || !password) {
    return fail(res, 'email/phone and password are required', 400);
  }
  const inf = findOne(
    'influencers',
    (i) =>
      (email && i.email.toLowerCase() === String(email).toLowerCase()) ||
      (phone && i.phone === String(phone))
  );
  if (!inf) return fail(res, 'Invalid credentials', 401);
  const match = await bcrypt.compare(String(password), inf.password);
  if (!match) return fail(res, 'Invalid credentials', 401);
  const token = signToken({ id: inf._id, role: 'influencer', email: inf.email });
  return ok(res, { influencer: sanitizeUser(inf), token }, 'Login successful');
});

router.get('/my-profile', authInfluencer, (req, res) => {
  const inf = findById('influencers', req.auth.id);
  return ok(res, sanitizeUser(inf), 'Profile fetched');
});

router.patch('/update-my-profile', authInfluencer, parseUpload, (req, res) => {
  const updates = { ...(req.body || {}) };
  delete updates.password;
  delete updates.role;
  const imgFile = req.filesByField?.profileImage?.[0] || req.filesByField?.image?.[0];
  if (imgFile) updates.profileImage = buildFileUrl(req, imgFile);
  const updated = updateById('influencers', req.auth.id, updates);
  return ok(res, sanitizeUser(updated), 'Profile updated');
});

router.post('/sync-youtube', authInfluencer, (req, res) => {
  const { channelUrl, channelId } = req.body || {};
  const updated = updateById('influencers', req.auth.id, {
    youtubeChannelUrl: channelUrl || '',
    youtubeChannelId: channelId || '',
    youtubeSyncedAt: new Date().toISOString(),
  });
  return ok(res, sanitizeUser(updated), 'YouTube channel synced');
});

// ==================== KYC ====================
router.get('/kyc', authInfluencer, (req, res) => {
  const inf = findById('influencers', req.auth.id);
  return ok(res, { kycStatus: inf.kycStatus || 'not_submitted', kyc: inf.kyc || null }, 'KYC fetched');
});

router.post('/kyc', authInfluencer, parseUpload, (req, res) => {
  const inf = findById('influencers', req.auth.id);
  const docs = {};
  for (const [k, files] of Object.entries(req.filesByField || {})) {
    docs[k] = files.length === 1 ? buildFileUrl(req, files[0]) : buildFilesUrls(req, files);
  }
  const updated = updateById('influencers', req.auth.id, {
    kyc: { ...(inf.kyc || {}), ...(req.body || {}), ...docs, submittedAt: new Date().toISOString() },
    kycStatus: 'pending',
  });
  return ok(res, sanitizeUser(updated), 'Influencer KYC submitted');
});

router.patch('/kyc/documents', authInfluencer, parseUpload, (req, res) => {
  const inf = findById('influencers', req.auth.id);
  const docs = {};
  for (const [k, files] of Object.entries(req.filesByField || {})) {
    docs[k] = files.length === 1 ? buildFileUrl(req, files[0]) : buildFilesUrls(req, files);
  }
  const updated = updateById('influencers', req.auth.id, {
    kyc: { ...(inf.kyc || {}), ...(req.body || {}), ...docs, updatedAt: new Date().toISOString() },
  });
  return ok(res, sanitizeUser(updated), 'KYC documents updated');
});

// ==================== VIDEOS ====================
router.get('/videos', authInfluencer, (req, res) => {
  const list = find('influencerVideos', (v) => String(v.influencerId) === req.auth.id);
  return ok(res, list, 'Videos fetched');
});

router.post('/videos', authInfluencer, parseUpload, (req, res) => {
  const body = req.body || {};
  const videoFile = req.filesByField?.video?.[0];
  const thumbFile = req.filesByField?.thumbnail?.[0];
  const video = insert('influencerVideos', {
    influencerId: req.auth.id,
    title: body.title || 'Untitled Reel',
    description: body.description || '',
    videoUrl: videoFile ? buildFileUrl(req, videoFile) : body.videoUrl || '',
    thumbnailUrl: thumbFile ? buildFileUrl(req, thumbFile) : body.thumbnailUrl || '',
    productId: body.productId || null,
    views: 0,
    likes: 0,
  });
  return ok(res, video, 'Video uploaded', 201);
});

router.patch('/videos/:videoId', authInfluencer, parseUpload, (req, res) => {
  if (!assertValidId(res, req.params.videoId, 'video ID')) return;
  const v = findById('influencerVideos', req.params.videoId);
  if (!v || String(v.influencerId) !== req.auth.id) return fail(res, 'Video not found', 404);
  const updated = updateById('influencerVideos', v._id, req.body || {});
  return ok(res, updated, 'Video updated');
});

router.delete('/videos/:videoId', authInfluencer, (req, res) => {
  if (!assertValidId(res, req.params.videoId, 'video ID')) return;
  const v = findById('influencerVideos', req.params.videoId);
  if (!v || String(v.influencerId) !== req.auth.id) return fail(res, 'Video not found', 404);
  deleteById('influencerVideos', v._id);
  return ok(res, null, 'Video deleted');
});

// ==================== PRODUCTS, COMMISSIONS, COUPONS ====================
router.get('/products', authInfluencer, (req, res) => {
  const list = find('products', (p) => p.status === 'approved').map(hydrateProduct);
  const { items, pagination } = paginate(list, req.query);
  return ok(res, items, 'Promotable products fetched', 200, { pagination });
});

router.get('/products/:id', authInfluencer, (req, res) => {
  if (!assertValidId(res, req.params.id, 'product ID')) return;
  const prod = findById('products', req.params.id);
  if (!prod) return fail(res, 'Product not found', 404);
  return ok(res, hydrateProduct(prod), 'Product fetched');
});

router.get('/commission-history', authInfluencer, (req, res) => {
  const list = find(
    'commissions',
    (c) => String(c.recipientId) === req.auth.id && c.recipientType === 'influencer'
  );
  const { items, pagination } = paginate(list, req.query);
  return ok(res, items, 'Commission history fetched', 200, { pagination });
});

router.get('/coupons', authInfluencer, (_req, res) => {
  const list = find('coupons', (c) => c.isActive !== false);
  return ok(res, list, 'Influencer coupons fetched');
});

router.post('/coupons/:id/share', authInfluencer, (req, res) => {
  if (!assertValidId(res, req.params.id, 'coupon ID')) return;
  const coupon = findById('coupons', req.params.id);
  if (!coupon) return fail(res, 'Coupon not found', 404);
  return ok(res, { shared: true, coupon }, 'Coupon shared');
});

router.get('/my-link', authInfluencer, (req, res) => {
  const inf = findById('influencers', req.auth.id);
  const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:5173';
  const clicks = find('influencerClicks', (c) => String(c.influencerId) === req.auth.id).length;
  return ok(
    res,
    {
      referralCode: inf?.referralCode,
      referralLink: `${frontendUrl}/?ref=${inf?.referralCode}`,
      totalClicks: clicks,
    },
    'Referral link fetched'
  );
});

router.get('/sales', authInfluencer, (req, res) => {
  const sales = find('influencerSales', (s) => String(s.influencerId) === req.auth.id);
  const { items, pagination } = paginate(sales, req.query);
  return ok(res, items, 'Influencer sales fetched', 200, { pagination });
});

// ==================== TENDERS ====================
router.get('/tenders', authInfluencer, (req, res) => {
  const list = find(
    'tenders',
    (t) => !t.influencerId || String(t.influencerId) === req.auth.id
  );
  const { items, pagination } = paginate(list, req.query);
  return ok(res, items, 'Tenders fetched', 200, { pagination });
});

router.get('/tenders/:id', authInfluencer, (req, res) => {
  if (!assertValidId(res, req.params.id, 'tender ID')) return;
  const t = findById('tenders', req.params.id);
  if (!t) return fail(res, 'Tender not found', 404);
  return ok(res, t, 'Tender fetched');
});

router.patch('/tenders/:id/respond', authInfluencer, (req, res) => {
  if (!assertValidId(res, req.params.id, 'tender ID')) return;
  const t = findById('tenders', req.params.id);
  if (!t) return fail(res, 'Tender not found', 404);
  const { action = 'accept', note = '' } = req.body || {};
  const updated = updateById('tenders', t._id, {
    influencerId: req.auth.id,
    status: action === 'accept' ? 'accepted' : 'rejected',
    influencerNote: note,
  });
  return ok(res, updated, 'Tender response recorded');
});

router.post('/tenders/:id/reel', authInfluencer, parseUpload, (req, res) => {
  if (!assertValidId(res, req.params.id, 'tender ID')) return;
  const t = findById('tenders', req.params.id);
  if (!t) return fail(res, 'Tender not found', 404);
  const reelFile = req.filesByField?.reel?.[0] || req.filesByField?.video?.[0];
  const reelUrl = reelFile ? buildFileUrl(req, reelFile) : req.body?.reelUrl || '';
  const updated = updateById('tenders', t._id, {
    reelUrl,
    status: 'submitted',
    submittedAt: new Date().toISOString(),
  });
  return ok(res, updated, 'Reel submitted for tender');
});

// ==================== WALLET & PAYOUTS ====================
router.get('/wallet', authInfluencer, (req, res) => {
  const wallet = getOrCreateWallet('influencer', req.auth.id);
  const history = find(
    'walletEntries',
    (e) => e.ownerType === 'influencer' && String(e.ownerId) === req.auth.id
  );
  return ok(res, { ...wallet, history }, 'Influencer wallet fetched');
});

router.post('/wallet/withdraw', authInfluencer, (req, res) => {
  const { amount, bankDetails, upiId } = req.body || {};
  const num = Number(amount || 0);
  if (num <= 0) return fail(res, 'Valid amount is required', 400);
  const debited = debitWallet(
    'influencer',
    req.auth.id,
    num,
    'withdrawal',
    'Influencer withdrawal request'
  );
  if (!debited) return fail(res, 'Insufficient wallet balance', 400);
  const w = insert('withdrawals', {
    ownerType: 'influencer',
    ownerId: req.auth.id,
    amount: num,
    bankDetails: bankDetails || null,
    upiId: upiId || null,
    status: 'pending',
  });
  return ok(res, w, 'Withdrawal requested', 201);
});

router.get('/payouts', authInfluencer, (req, res) => {
  const payouts = find(
    'payouts',
    (p) => p.ownerType === 'influencer' && String(p.ownerId) === req.auth.id
  );
  const withdrawals = find(
    'withdrawals',
    (w) => w.ownerType === 'influencer' && String(w.ownerId) === req.auth.id
  );
  return ok(res, { payouts, withdrawals }, 'Influencer payouts fetched');
});

export default router;
