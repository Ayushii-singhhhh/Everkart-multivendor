import crypto from 'crypto';
import { isValidObjectId } from '../db/store.js';

export function ok(res, data = null, message = 'Success', status = 200, extra = {}) {
  return res.status(status).json({
    success: true,
    message,
    data,
    ...extra,
  });
}

export function fail(res, message = 'Something went wrong', status = 400, errors = undefined) {
  const body = { success: false, message };
  if (errors !== undefined) body.errors = errors;
  return res.status(status).json(body);
}

export function assertValidId(res, id, label = 'ID') {
  if (!isValidObjectId(id)) {
    fail(res, `Invalid ${label}`, 400);
    return false;
  }
  return true;
}

export function parsePagination(query) {
  const page = Math.max(1, parseInt(query.page, 10) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(query.limit, 10) || 20));
  const skip = (page - 1) * limit;
  return { page, limit, skip };
}

export function paginate(items, query) {
  const { page, limit, skip } = parsePagination(query);
  const total = items.length;
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const paged = items.slice(skip, skip + limit);
  return {
    items: paged,
    pagination: {
      total,
      page,
      limit,
      totalPages,
      hasNextPage: page < totalPages,
      hasPrevPage: page > 1,
    },
  };
}

export function parseJsonField(val, fallback = undefined) {
  if (val === undefined || val === null || val === '') return fallback;
  if (typeof val !== 'string') return val;
  try {
    return JSON.parse(val);
  } catch {
    return fallback;
  }
}

export function parseBool(val, fallback = false) {
  if (typeof val === 'boolean') return val;
  if (typeof val === 'string') {
    if (val.toLowerCase() === 'true' || val === '1') return true;
    if (val.toLowerCase() === 'false' || val === '0') return false;
  }
  return fallback;
}

export function sanitizeUser(doc) {
  if (!doc) return null;
  const { password, otp, ...rest } = doc;
  return rest;
}

export function generateCode(prefix = 'REF', len = 6) {
  return `${prefix}${crypto.randomBytes(len).toString('hex').slice(0, len).toUpperCase()}`;
}

export function computeVariantPrice(variant) {
  const mrp = Number(variant.mrp || 0);
  const discountValue = Number(variant.discountValue || 0);
  const discountType = variant.discountType || 'percentage';
  let sellingPrice = mrp;
  if (discountType === 'percentage' && discountValue > 0) {
    sellingPrice = Math.max(0, Math.round(mrp - (mrp * discountValue) / 100));
  } else if (discountType === 'flat' && discountValue > 0) {
    sellingPrice = Math.max(0, mrp - discountValue);
  } else if (variant.sellingPrice !== undefined) {
    sellingPrice = Number(variant.sellingPrice);
  }
  return {
    mrp,
    sellingPrice,
    discountPercentage: mrp > 0 ? Math.round(((mrp - sellingPrice) / mrp) * 100) : 0,
  };
}

export function buildFileUrl(req, file) {
  if (!file) return null;
  if (typeof file === 'string') return file;
  const base = process.env.APP_BASE_URL || `${req.protocol}://${req.get('host')}`;
  return `${base}/uploads/${file.filename}`;
}

export function buildFilesUrls(req, files = []) {
  if (!Array.isArray(files)) return [];
  return files.map((f) => buildFileUrl(req, f)).filter(Boolean);
}
