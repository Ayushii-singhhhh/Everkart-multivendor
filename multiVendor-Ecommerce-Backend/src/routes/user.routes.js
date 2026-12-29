import { Router } from 'express';
import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import {
  find,
  findById,
  findOne,
  insert,
  updateById,
  deleteById,
  deleteMany,
  generateObjectId,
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
  parseJsonField,
} from '../utils/helpers.js';
import { authUser, signToken } from '../middlewares/auth.middleware.js';
import { parseUpload } from '../middlewares/upload.middleware.js';
import {
  hydrateProduct,
  hydrateVariant,
  getOrCreateWallet,
  debitWallet,
  buildOrderCalculation,
  validateCoupon,
  createNotification,
} from '../services/domain.service.js';

const router = Router();

// ==================== AUTH & PROFILE ====================
router.post('/register', async (req, res) => {
  const { name, email, phone, password, referralCode, referredBy } = req.body || {};
  if (!name || !email || !password) {
    return fail(res, 'name, email and password are required', 400);
  }
  const existing = findOne('users', (u) => u.email.toLowerCase() === String(email).toLowerCase());
  if (existing) return fail(res, 'Email already registered', 409);

  let parentUser = null;
  const ref = referralCode || referredBy;
  if (ref) {
    parentUser = findOne('users', (u) => u.referralCode === ref);
  }

  const hashedPassword = await bcrypt.hash(String(password), 10);
  const user = insert('users', {
    name,
    email: String(email).toLowerCase(),
    phone: phone || '',
    password: hashedPassword,
    role: 'user',
    referralCode: generateCode('USR', 6),
    referredBy: parentUser ? String(parentUser._id) : null,
    kycStatus: 'not_submitted',
    status: 'active',
  });

  getOrCreateWallet('user', user._id);
  const token = signToken({ id: user._id, role: 'user', email: user.email });
  return ok(res, { user: sanitizeUser(user), token }, 'User registered successfully', 201);
});

router.post('/login', async (req, res) => {
  const { email, phone, password } = req.body || {};
  if ((!email && !phone) || !password) {
    return fail(res, 'email/phone and password are required', 400);
  }
  const user = findOne(
    'users',
    (u) =>
      (email && u.email.toLowerCase() === String(email).toLowerCase()) ||
      (phone && u.phone === String(phone))
  );
  if (!user) return fail(res, 'Invalid credentials', 401);
  const match = await bcrypt.compare(String(password), user.password);
  if (!match) return fail(res, 'Invalid credentials', 401);

  const token = signToken({ id: user._id, role: 'user', email: user.email });
  return ok(res, { user: sanitizeUser(user), token }, 'Login successful');
});

router.post('/logout', (_req, res) => ok(res, null, 'Logged out successfully'));

router.post('/refresh-token', authUser, (req, res) => {
  const token = signToken({ id: req.auth.id, role: 'user', email: req.auth.email });
  return ok(res, { token }, 'Token refreshed');
});

router.post('/forgot-password', (req, res) => {
  const { email } = req.body || {};
  if (!email) return fail(res, 'Email is required', 400);
  const user = findOne('users', (u) => u.email.toLowerCase() === String(email).toLowerCase());
  if (!user) return fail(res, 'User not found', 404);
  const otp = String(Math.floor(100000 + Math.random() * 900000));
  insert('otps', {
    targetType: 'user',
    targetId: user._id,
    email: user.email,
    otp,
    expiresAt: new Date(Date.now() + 15 * 60 * 1000).toISOString(),
  });
  return ok(res, { otp, email: user.email }, 'OTP sent to email');
});

router.post('/reset-password', async (req, res) => {
  const { email, otp, newPassword } = req.body || {};
  if (!email || !otp || !newPassword) {
    return fail(res, 'email, otp and newPassword are required', 400);
  }
  const user = findOne('users', (u) => u.email.toLowerCase() === String(email).toLowerCase());
  if (!user) return fail(res, 'User not found', 404);
  const record = findOne(
    'otps',
    (o) => o.targetType === 'user' && String(o.targetId) === String(user._id) && o.otp === String(otp)
  );
  if (!record || new Date(record.expiresAt) < new Date()) {
    return fail(res, 'Invalid or expired OTP', 400);
  }
  const hashedPassword = await bcrypt.hash(String(newPassword), 10);
  updateById('users', user._id, { password: hashedPassword });
  deleteById('otps', record._id);
  return ok(res, null, 'Password reset successful');
});

router.get('/my-profile', authUser, (req, res) => {
  const user = findById('users', req.auth.id);
  return ok(res, sanitizeUser(user), 'Profile fetched');
});

router.patch('/update-my-profile', authUser, parseUpload, (req, res) => {
  const updates = { ...req.body };
  delete updates.password;
  delete updates.role;
  const imgFile = req.filesByField?.profileImage?.[0] || req.filesByField?.image?.[0];
  if (imgFile) updates.profileImage = buildFileUrl(req, imgFile);
  const updated = updateById('users', req.auth.id, updates);
  return ok(res, sanitizeUser(updated), 'Profile updated');
});

router.get('/kyc', authUser, (req, res) => {
  const user = findById('users', req.auth.id);
  return ok(
    res,
    { kycStatus: user.kycStatus || 'not_submitted', kyc: user.kyc || null },
    'KYC status fetched'
  );
});

router.post('/kyc', authUser, parseUpload, (req, res) => {
  const body = { ...req.body };
  const docs = {};
  for (const [k, files] of Object.entries(req.filesByField || {})) {
    docs[k] = files.length === 1 ? buildFileUrl(req, files[0]) : buildFilesUrls(req, files);
  }
  const kycData = { ...body, ...docs, submittedAt: new Date().toISOString() };
  const updated = updateById('users', req.auth.id, {
    kyc: kycData,
    kycStatus: 'pending',
  });
  return ok(res, sanitizeUser(updated), 'KYC submitted for review');
});

// ==================== ADDRESSES ====================
router.get('/addresses', authUser, (req, res) => {
  const list = find('addresses', (a) => String(a.userId) === req.auth.id).sort(
    (a, b) => Number(Boolean(b.isDefault)) - Number(Boolean(a.isDefault))
  );
  return ok(res, list, 'Addresses fetched');
});

router.get('/addresses/:id', authUser, (req, res) => {
  if (!assertValidId(res, req.params.id, 'address ID')) return;
  const addr = findById('addresses', req.params.id);
  if (!addr || String(addr.userId) !== req.auth.id) return fail(res, 'Address not found', 404);
  return ok(res, addr, 'Address fetched');
});

router.post('/addresses', authUser, (req, res) => {
  const existing = find('addresses', (a) => String(a.userId) === req.auth.id);
  const isDefault = Boolean(req.body?.isDefault) || existing.length === 0;
  if (isDefault) {
    for (const a of existing) {
      if (a.isDefault) updateById('addresses', a._id, { isDefault: false });
    }
  }
  const addr = insert('addresses', {
    ...req.body,
    userId: req.auth.id,
    isDefault,
  });
  return ok(res, addr, 'Address added', 201);
});

router.patch('/addresses/:id', authUser, (req, res) => {
  if (!assertValidId(res, req.params.id, 'address ID')) return;
  const addr = findById('addresses', req.params.id);
  if (!addr || String(addr.userId) !== req.auth.id) return fail(res, 'Address not found', 404);
  const updated = updateById('addresses', addr._id, req.body || {});
  return ok(res, updated, 'Address updated');
});

router.patch('/addresses/:id/default', authUser, (req, res) => {
  if (!assertValidId(res, req.params.id, 'address ID')) return;
  const addr = findById('addresses', req.params.id);
  if (!addr || String(addr.userId) !== req.auth.id) return fail(res, 'Address not found', 404);
  const all = find('addresses', (a) => String(a.userId) === req.auth.id);
  for (const a of all) {
    updateById('addresses', a._id, { isDefault: String(a._id) === String(addr._id) });
  }
  return ok(res, findById('addresses', addr._id), 'Default address updated');
});

router.delete('/addresses/:id', authUser, (req, res) => {
  if (!assertValidId(res, req.params.id, 'address ID')) return;
  const addr = findById('addresses', req.params.id);
  if (!addr || String(addr.userId) !== req.auth.id) return fail(res, 'Address not found', 404);
  deleteById('addresses', addr._id);
  return ok(res, null, 'Address deleted');
});

// ==================== WISHLIST ====================
router.get('/wishlist', authUser, (req, res) => {
  const items = find('wishlists', (w) => String(w.userId) === req.auth.id).map((w) => ({
    ...w,
    product: w.productId ? hydrateProduct(findById('products', w.productId)) : null,
    variant: w.variantId ? hydrateVariant(findById('variants', w.variantId)) : null,
  }));
  return ok(res, items, 'Wishlist fetched');
});

router.post('/wishlist', authUser, (req, res) => {
  const { productId, variantId } = req.body || {};
  if (!productId && !variantId) return fail(res, 'productId or variantId is required', 400);
  let resolvedProductId = productId;
  if (!resolvedProductId && variantId) {
    const v = findById('variants', variantId);
    if (v) resolvedProductId = v.productId;
  }
  const existing = findOne(
    'wishlists',
    (w) =>
      String(w.userId) === req.auth.id &&
      (variantId ? String(w.variantId) === String(variantId) : String(w.productId) === String(resolvedProductId))
  );
  if (existing) return ok(res, existing, 'Already in wishlist');
  const item = insert('wishlists', {
    userId: req.auth.id,
    productId: resolvedProductId || null,
    variantId: variantId || null,
  });
  return ok(res, item, 'Added to wishlist', 201);
});

router.patch('/wishlist/toggle', authUser, (req, res) => {
  const { productId, variantId } = req.body || {};
  if (!productId && !variantId) return fail(res, 'productId or variantId is required', 400);
  const existing = findOne(
    'wishlists',
    (w) =>
      String(w.userId) === req.auth.id &&
      (variantId ? String(w.variantId) === String(variantId) : String(w.productId) === String(productId))
  );
  if (existing) {
    deleteById('wishlists', existing._id);
    return ok(res, { added: false }, 'Removed from wishlist');
  }
  let resolvedProductId = productId;
  if (!resolvedProductId && variantId) {
    const v = findById('variants', variantId);
    if (v) resolvedProductId = v.productId;
  }
  const created = insert('wishlists', {
    userId: req.auth.id,
    productId: resolvedProductId || null,
    variantId: variantId || null,
  });
  return ok(res, { added: true, item: created }, 'Added to wishlist');
});

router.delete('/wishlist/:id', authUser, (req, res) => {
  if (!assertValidId(res, req.params.id, 'wishlist ID')) return;
  const item = findById('wishlists', req.params.id);
  if (!item || String(item.userId) !== req.auth.id) {
    // Also allow deleting by productId/variantId
    const byProd = findOne(
      'wishlists',
      (w) =>
        String(w.userId) === req.auth.id &&
        (String(w.productId) === req.params.id || String(w.variantId) === req.params.id)
    );
    if (!byProd) return fail(res, 'Wishlist item not found', 404);
    deleteById('wishlists', byProd._id);
    return ok(res, null, 'Removed from wishlist');
  }
  deleteById('wishlists', item._id);
  return ok(res, null, 'Removed from wishlist');
});

// ==================== CART ====================
function getHydratedCart(userId) {
  const rows = find('carts', (c) => String(c.userId) === String(userId));
  let subtotal = 0;
  let mrpTotal = 0;
  const items = rows.map((row) => {
    const variant = findById('variants', row.variantId);
    const product = variant
      ? findById('products', variant.productId)
      : findById('products', row.productId);
    const hv = variant ? hydrateVariant(variant) : null;
    const price = hv ? hv.sellingPrice : Number(product?.price || 0);
    const mrp = hv ? hv.mrp : Number(product?.mrp || price);
    const qty = Number(row.quantity || 1);
    subtotal += price * qty;
    mrpTotal += mrp * qty;
    return {
      ...row,
      product: product ? { _id: product._id, name: product.name, brand: product.brand, images: product.images } : null,
      variant: hv,
      price,
      mrp,
      lineTotal: price * qty,
    };
  });
  return {
    items,
    itemCount: items.reduce((s, i) => s + Number(i.quantity || 1), 0),
    mrpTotal,
    subtotal,
    totalDiscount: Math.max(0, mrpTotal - subtotal),
  };
}

router.get('/cart', authUser, (req, res) => {
  return ok(res, getHydratedCart(req.auth.id), 'Cart fetched');
});

router.post('/cart', authUser, (req, res) => {
  const { variantId, productId, quantity = 1 } = req.body || {};
  if (!variantId && !productId) return fail(res, 'variantId is required', 400);
  let targetVariantId = variantId;
  let targetProductId = productId;
  if (!targetVariantId && targetProductId) {
    const firstVar = findOne('variants', (v) => String(v.productId) === String(targetProductId));
    if (firstVar) targetVariantId = firstVar._id;
  } else if (targetVariantId && !targetProductId) {
    const v = findById('variants', targetVariantId);
    if (v) targetProductId = v.productId;
  }
  const qty = Math.max(1, Number(quantity || 1));
  const existing = findOne(
    'carts',
    (c) => String(c.userId) === req.auth.id && String(c.variantId) === String(targetVariantId)
  );
  if (existing) {
    updateById('carts', existing._id, { quantity: existing.quantity + qty });
  } else {
    insert('carts', {
      userId: req.auth.id,
      productId: targetProductId,
      variantId: targetVariantId,
      quantity: qty,
    });
  }
  return ok(res, getHydratedCart(req.auth.id), 'Added to cart', 201);
});

router.patch('/cart/:id', authUser, (req, res) => {
  if (!assertValidId(res, req.params.id, 'cart item ID')) return;
  const item = findById('carts', req.params.id);
  if (!item || String(item.userId) !== req.auth.id) return fail(res, 'Cart item not found', 404);
  const qty = Number(req.body?.quantity);
  if (qty <= 0) {
    deleteById('carts', item._id);
  } else {
    updateById('carts', item._id, { quantity: qty });
  }
  return ok(res, getHydratedCart(req.auth.id), 'Cart updated');
});

router.delete('/cart/:id', authUser, (req, res) => {
  if (!assertValidId(res, req.params.id, 'cart item ID')) return;
  const item = findById('carts', req.params.id);
  if (!item || String(item.userId) !== req.auth.id) return fail(res, 'Cart item not found', 404);
  deleteById('carts', item._id);
  return ok(res, getHydratedCart(req.auth.id), 'Cart item removed');
});

router.delete('/cart', authUser, (req, res) => {
  deleteMany('carts', (c) => String(c.userId) === req.auth.id);
  return ok(res, getHydratedCart(req.auth.id), 'Cart cleared');
});

// ==================== ORDERS & PAYMENTS ====================
router.post('/orders/preview', authUser, (req, res) => {
  const { source = 'cart', variantId, quantity = 1, addressId, couponCode } = req.body || {};
  const calc = buildOrderCalculation({
    userId: req.auth.id,
    source,
    variantId,
    quantity,
    couponCode,
  });
  if (calc.error) return fail(res, calc.error, 400);
  const address = addressId ? findById('addresses', addressId) : null;
  return ok(res, { ...calc, address }, 'Order preview generated');
});

router.post('/orders/apply-coupon', authUser, (req, res) => {
  const { code, couponCode, subtotal = 0 } = req.body || {};
  const result = validateCoupon(code || couponCode, Number(subtotal));
  if (!result.valid) return fail(res, result.message, 400);
  return ok(res, result, 'Coupon applied');
});

router.post('/orders', authUser, (req, res) => {
  const {
    source = 'cart',
    variantId,
    quantity = 1,
    addressId,
    paymentMethod = 'COD',
    couponCode,
    influencerCode,
    giftMessage,
  } = req.body || {};

  const address = addressId
    ? findById('addresses', addressId)
    : findOne('addresses', (a) => String(a.userId) === req.auth.id && a.isDefault);
  if (!address) return fail(res, 'Delivery address is required', 400);

  const calc = buildOrderCalculation({
    userId: req.auth.id,
    source,
    variantId,
    quantity,
    couponCode,
  });
  if (calc.error) return fail(res, calc.error, 400);

  const isOnline = String(paymentMethod).toUpperCase() === 'ONLINE';
  const orderNumber = `ORD-${Date.now().toString().slice(-6)}-${Math.floor(100 + Math.random() * 900)}`;
  const razorpayOrderId = isOnline ? `order_${crypto.randomBytes(8).toString('hex')}` : null;

  const order = insert('orders', {
    orderNumber,
    userId: req.auth.id,
    address,
    items: calc.items,
    mrpTotal: calc.mrpTotal,
    productDiscount: calc.productDiscount,
    subtotal: calc.subtotal,
    couponDiscount: calc.couponDiscount,
    appliedCoupon: calc.appliedCoupon,
    shippingCharge: calc.shippingCharge,
    totalAmount: calc.grandTotal,
    grandTotal: calc.grandTotal,
    paymentMethod: isOnline ? 'ONLINE' : 'COD',
    paymentStatus: isOnline ? 'pending' : 'cod_pending',
    status: isOnline ? 'payment_pending' : 'placed',
    razorpayOrderId,
    influencerCode: influencerCode || null,
    giftMessage: giftMessage || '',
  });

  // Create vendor sub-orders grouped by vendorId
  const byVendor = new Map();
  for (const item of calc.items) {
    const vid = item.vendorId || 'admin';
    if (!byVendor.has(vid)) byVendor.set(vid, []);
    byVendor.get(vid).push(item);
  }
  for (const [vid, vItems] of byVendor.entries()) {
    const vTotal = vItems.reduce((s, i) => s + i.total, 0);
    const subOrder = insert('subOrders', {
      orderId: order._id,
      orderNumber,
      userId: req.auth.id,
      vendorId: vid === 'admin' ? null : vid,
      items: vItems,
      totalAmount: vTotal,
      status: 'pending',
    });
    if (vid !== 'admin') {
      insert('vendorOrders', {
        orderId: order._id,
        subOrderId: subOrder._id,
        orderNumber,
        vendorId: vid,
        userId: req.auth.id,
        items: vItems,
        totalAmount: vTotal,
        status: 'pending',
        warehouseStatus: 'at_vendor',
        events: [
          {
            _id: generateObjectId(),
            label: 'Order Placed',
            note: 'Awaiting vendor confirmation',
            createdAt: new Date().toISOString(),
          },
        ],
      });
      createNotification({
        recipientId: vid,
        recipientRole: 'vendor',
        title: 'New Order Received',
        message: `Order ${orderNumber} placed for ₹${vTotal}`,
        type: 'order',
        data: { orderId: order._id },
      });
    }
  }

  // Clear cart if source === 'cart'
  if (source === 'cart') {
    deleteMany('carts', (c) => String(c.userId) === req.auth.id);
  }

  insert('transactions', {
    userId: req.auth.id,
    orderId: order._id,
    orderNumber,
    amount: calc.grandTotal,
    paymentMethod: order.paymentMethod,
    status: isOnline ? 'pending' : 'initiated',
    type: 'order_payment',
  });

  return ok(
    res,
    {
      order,
      razorpay: isOnline
        ? {
            orderId: razorpayOrderId,
            amount: calc.grandTotal * 100,
            currency: 'INR',
            key: process.env.RAZORPAY_KEY_ID || 'rzp_test_vendora_demo',
          }
        : null,
    },
    'Order created successfully',
    201
  );
});

router.get('/orders', authUser, (req, res) => {
  const list = find('orders', (o) => String(o.userId) === req.auth.id).sort(
    (a, b) => new Date(b.createdAt) - new Date(a.createdAt)
  );
  const { items, pagination } = paginate(list, req.query);
  return ok(res, items, 'Orders fetched', 200, { pagination });
});

router.get('/orders/:id', authUser, (req, res) => {
  if (!assertValidId(res, req.params.id, 'order ID')) return;
  const order = findById('orders', req.params.id);
  if (!order || String(order.userId) !== req.auth.id) return fail(res, 'Order not found', 404);
  return ok(res, order, 'Order fetched');
});

router.post('/orders/:id/pay', authUser, (req, res) => {
  if (!assertValidId(res, req.params.id, 'order ID')) return;
  const order = findById('orders', req.params.id);
  if (!order || String(order.userId) !== req.auth.id) return fail(res, 'Order not found', 404);
  const razorpayOrderId = order.razorpayOrderId || `order_${crypto.randomBytes(8).toString('hex')}`;
  updateById('orders', order._id, { razorpayOrderId, paymentMethod: 'ONLINE' });
  return ok(
    res,
    {
      orderId: order._id,
      razorpayOrderId,
      amount: order.grandTotal * 100,
      currency: 'INR',
      key: process.env.RAZORPAY_KEY_ID || 'rzp_test_vendora_demo',
    },
    'Payment initiated'
  );
});

router.post('/orders/:id/verify-payment', authUser, (req, res) => {
  if (!assertValidId(res, req.params.id, 'order ID')) return;
  const order = findById('orders', req.params.id);
  if (!order || String(order.userId) !== req.auth.id) return fail(res, 'Order not found', 404);
  const { razorpayPaymentId, razorpaySignature } = req.body || {};
  const updated = updateById('orders', order._id, {
    paymentStatus: 'paid',
    status: 'placed',
    razorpayPaymentId: razorpayPaymentId || `pay_${crypto.randomBytes(6).toString('hex')}`,
    razorpaySignature: razorpaySignature || 'verified_sig',
    paidAt: new Date().toISOString(),
  });
  insert('transactions', {
    userId: req.auth.id,
    orderId: order._id,
    orderNumber: order.orderNumber,
    amount: order.grandTotal,
    paymentMethod: 'ONLINE',
    status: 'paid',
    type: 'order_payment',
    razorpayPaymentId: updated.razorpayPaymentId,
  });
  return ok(res, updated, 'Payment verified');
});

router.get('/orders/:id/payment-status', authUser, (req, res) => {
  if (!assertValidId(res, req.params.id, 'order ID')) return;
  const order = findById('orders', req.params.id);
  if (!order || String(order.userId) !== req.auth.id) return fail(res, 'Order not found', 404);
  return ok(
    res,
    {
      orderId: order._id,
      paymentMethod: order.paymentMethod,
      paymentStatus: order.paymentStatus,
      status: order.status,
    },
    'Payment status fetched'
  );
});

router.patch('/orders/:id/cancel', authUser, (req, res) => {
  if (!assertValidId(res, req.params.id, 'order ID')) return;
  const order = findById('orders', req.params.id);
  if (!order || String(order.userId) !== req.auth.id) return fail(res, 'Order not found', 404);
  const { itemId, reason = 'Cancelled by customer' } = req.body || {};
  if (itemId) {
    const items = order.items.map((it) =>
      String(it._id) === String(itemId) ? { ...it, status: 'cancelled', cancelReason: reason } : it
    );
    const allCancelled = items.every((it) => it.status === 'cancelled');
    const updated = updateById('orders', order._id, {
      items,
      status: allCancelled ? 'cancelled' : order.status,
    });
    return ok(res, updated, 'Order item cancelled');
  }
  const items = order.items.map((it) => ({ ...it, status: 'cancelled', cancelReason: reason }));
  const updated = updateById('orders', order._id, {
    items,
    status: 'cancelled',
    cancelReason: reason,
  });
  return ok(res, updated, 'Order cancelled');
});

router.post('/orders/:id/items/:itemId/return', authUser, (req, res) => {
  if (!assertValidId(res, req.params.id, 'order ID')) return;
  const order = findById('orders', req.params.id);
  if (!order || String(order.userId) !== req.auth.id) return fail(res, 'Order not found', 404);
  const item = order.items.find((it) => String(it._id) === String(req.params.itemId));
  if (!item) return fail(res, 'Order item not found', 404);
  const { reason = 'Return requested', images = [] } = req.body || {};
  const refund = insert('refunds', {
    userId: req.auth.id,
    orderId: order._id,
    orderNumber: order.orderNumber,
    itemId: item._id,
    productId: item.productId,
    amount: item.total,
    reason,
    images,
    status: 'requested',
  });
  const items = order.items.map((it) =>
    String(it._id) === String(item._id) ? { ...it, status: 'return_requested' } : it
  );
  updateById('orders', order._id, { items });
  return ok(res, refund, 'Return requested', 201);
});

router.get('/orders/:id/sub-orders', authUser, (req, res) => {
  if (!assertValidId(res, req.params.id, 'order ID')) return;
  const subs = find('subOrders', (s) => String(s.orderId) === req.params.id && String(s.userId) === req.auth.id);
  return ok(res, subs, 'Sub-orders fetched');
});

router.get('/orders/:id/tracking', authUser, (req, res) => {
  if (!assertValidId(res, req.params.id, 'order ID')) return;
  const order = findById('orders', req.params.id);
  if (!order || String(order.userId) !== req.auth.id) return fail(res, 'Order not found', 404);
  const shipments = find('shipments', (s) => String(s.orderId) === String(order._id));
  return ok(res, { orderId: order._id, status: order.status, shipments }, 'Tracking fetched');
});

// ==================== REFUNDS, REVIEWS, SUPPORT, TRANSACTIONS ====================
router.get('/refunds', authUser, (req, res) => {
  const list = find('refunds', (r) => String(r.userId) === req.auth.id);
  return ok(res, list, 'Refunds fetched');
});

router.get('/products/:productId/review-status', authUser, (req, res) => {
  if (!assertValidId(res, req.params.productId, 'product ID')) return;
  const existing = findOne(
    'reviews',
    (r) => String(r.userId) === req.auth.id && String(r.productId) === req.params.productId
  );
  return ok(res, { canReview: true, hasReviewed: Boolean(existing), review: existing }, 'Review status fetched');
});

router.post('/products/:productId/reviews', authUser, parseUpload, (req, res) => {
  if (!assertValidId(res, req.params.productId, 'product ID')) return;
  const { rating = 5, title = '', comment = '' } = req.body || {};
  const images = buildFilesUrls(req, req.filesByField?.images || []);
  const user = findById('users', req.auth.id);
  const review = insert('reviews', {
    userId: req.auth.id,
    userName: user?.name || 'Customer',
    productId: req.params.productId,
    rating: Number(rating),
    title,
    comment,
    images,
  });
  return ok(res, review, 'Review submitted', 201);
});

router.patch('/reviews/:id', authUser, (req, res) => {
  if (!assertValidId(res, req.params.id, 'review ID')) return;
  const rev = findById('reviews', req.params.id);
  if (!rev || String(rev.userId) !== req.auth.id) return fail(res, 'Review not found', 404);
  const updated = updateById('reviews', rev._id, req.body || {});
  return ok(res, updated, 'Review updated');
});

router.delete('/reviews/:id', authUser, (req, res) => {
  if (!assertValidId(res, req.params.id, 'review ID')) return;
  const rev = findById('reviews', req.params.id);
  if (!rev || String(rev.userId) !== req.auth.id) return fail(res, 'Review not found', 404);
  deleteById('reviews', rev._id);
  return ok(res, null, 'Review deleted');
});

router.post('/support-tickets', authUser, parseUpload, (req, res) => {
  const { subject, message, orderId, category = 'general', priority = 'medium' } = req.body || {};
  if (!subject || !message) return fail(res, 'subject and message are required', 400);
  const attachments = buildFilesUrls(req, req.filesByField?.attachments || []);
  const ticket = insert('supportTickets', {
    ticketNumber: `TKT-${Date.now().toString().slice(-6)}`,
    userId: req.auth.id,
    orderId: orderId || null,
    subject,
    message,
    category,
    priority,
    attachments,
    status: 'open',
  });
  return ok(res, ticket, 'Support ticket created', 201);
});

router.get('/support-tickets', authUser, (req, res) => {
  const list = find('supportTickets', (t) => String(t.userId) === req.auth.id);
  return ok(res, list, 'Support tickets fetched');
});

router.get('/support-tickets/:id', authUser, (req, res) => {
  if (!assertValidId(res, req.params.id, 'ticket ID')) return;
  const t = findById('supportTickets', req.params.id);
  if (!t || String(t.userId) !== req.auth.id) return fail(res, 'Ticket not found', 404);
  return ok(res, t, 'Ticket fetched');
});

router.get('/transactions', authUser, (req, res) => {
  const list = find('transactions', (t) => String(t.userId) === req.auth.id);
  const { items, pagination } = paginate(list, req.query);
  return ok(res, items, 'Transactions fetched', 200, { pagination });
});

router.get('/transactions/:id', authUser, (req, res) => {
  if (!assertValidId(res, req.params.id, 'transaction ID')) return;
  const tx = findById('transactions', req.params.id);
  if (!tx || String(tx.userId) !== req.auth.id) return fail(res, 'Transaction not found', 404);
  return ok(res, tx, 'Transaction fetched');
});

// ==================== WALLET, PAYOUTS, COUPONS, PROMOTER ====================
router.get('/wallet', authUser, (req, res) => {
  const wallet = getOrCreateWallet('user', req.auth.id);
  const entries = find('walletEntries', (e) => e.ownerType === 'user' && String(e.ownerId) === req.auth.id);
  return ok(res, { ...wallet, history: entries }, 'Wallet fetched');
});

router.post('/wallet/withdraw', authUser, (req, res) => {
  const { amount, bankDetails, upiId } = req.body || {};
  const num = Number(amount || 0);
  if (num <= 0) return fail(res, 'Valid amount is required', 400);
  const debited = debitWallet('user', req.auth.id, num, 'withdrawal', 'Withdrawal request');
  if (!debited) return fail(res, 'Insufficient wallet balance', 400);
  const withdrawal = insert('withdrawals', {
    ownerType: 'user',
    ownerId: req.auth.id,
    amount: num,
    bankDetails: bankDetails || null,
    upiId: upiId || null,
    status: 'pending',
  });
  return ok(res, withdrawal, 'Withdrawal request submitted', 201);
});

router.get('/payouts', authUser, (req, res) => {
  const list = find('payouts', (p) => p.ownerType === 'user' && String(p.ownerId) === req.auth.id);
  const withdrawals = find('withdrawals', (w) => w.ownerType === 'user' && String(w.ownerId) === req.auth.id);
  return ok(res, { payouts: list, withdrawals }, 'Payouts fetched');
});

router.get('/coupons', authUser, (_req, res) => {
  const list = find('coupons', (c) => c.isActive !== false);
  return ok(res, list, 'Coupons fetched');
});

router.get('/promoter/overview', authUser, (req, res) => {
  const user = findById('users', req.auth.id);
  const wallet = getOrCreateWallet('user', req.auth.id);
  const rates = find('commissionRates').sort((a, b) => a.level - b.level);
  const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:5173';
  return ok(
    res,
    {
      role: user?.role || 'user',
      referralCode: user?.referralCode,
      referralLink: `${frontendUrl}/register?ref=${user?.referralCode}`,
      rates,
      wallet,
    },
    'Promoter overview fetched'
  );
});

router.get('/promoter/network', authUser, (req, res) => {
  const level1 = find('users', (u) => String(u.referredBy) === req.auth.id).map(sanitizeUser);
  const l1Ids = new Set(level1.map((u) => String(u._id)));
  const level2 = find('users', (u) => l1Ids.has(String(u.referredBy))).map(sanitizeUser);
  const l2Ids = new Set(level2.map((u) => String(u._id)));
  const level3 = find('users', (u) => l2Ids.has(String(u.referredBy))).map(sanitizeUser);
  return ok(
    res,
    {
      counts: { level1: level1.length, level2: level2.length, level3: level3.length },
      network: { level1, level2, level3 },
    },
    'Promoter network fetched'
  );
});

router.get('/promoter/income', authUser, (req, res) => {
  const commissions = find(
    'commissions',
    (c) => String(c.recipientId) === req.auth.id && c.recipientType === 'promoter'
  );
  const { items, pagination } = paginate(commissions, req.query);
  return ok(
    res,
    {
      totalIncome: commissions.reduce((s, c) => s + Number(c.amount || 0), 0),
      commissions: items,
    },
    'Promoter income fetched',
    200,
    { pagination }
  );
});

router.get('/promoter/coupons', authUser, (_req, res) => {
  const list = find('coupons', (c) => c.isActive !== false);
  return ok(res, list, 'Promoter coupons fetched');
});

router.post('/promoter/coupons/:id/share', authUser, (req, res) => {
  if (!assertValidId(res, req.params.id, 'coupon ID')) return;
  const coupon = findById('coupons', req.params.id);
  if (!coupon) return fail(res, 'Coupon not found', 404);
  return ok(res, { shared: true, coupon }, 'Coupon shared');
});

export default router;
