import jwt from 'jsonwebtoken';
import { findById } from '../db/store.js';
import { fail, sanitizeUser } from '../utils/helpers.js';

const JWT_SECRET = () => process.env.JWT_SECRET || 'vendora_super_secret_jwt_key_change_in_prod_2026';

export function signToken(payload) {
  return jwt.sign(payload, JWT_SECRET(), {
    expiresIn: process.env.JWT_EXPIRES_IN || '30d',
  });
}

export function extractToken(req) {
  const auth = req.headers.authorization || req.headers.Authorization;
  if (auth && typeof auth === 'string' && auth.startsWith('Bearer ')) {
    return auth.slice(7).trim();
  }
  if (req.headers['x-access-token']) {
    return String(req.headers['x-access-token']).trim();
  }
  if (req.cookies?.token) {
    return req.cookies.token;
  }
  return null;
}

const ROLE_COLLECTION_MAP = {
  user: 'users',
  customer: 'users',
  promoter: 'users',
  vendor: 'vendors',
  influencer: 'influencers',
  admin: 'admins',
  subadmin: 'subadmins',
};

function resolveActor(decoded) {
  const col = ROLE_COLLECTION_MAP[decoded.role];
  if (!col) return null;
  const actor = findById(col, decoded.id);
  if (!actor) return null;
  return { actor, role: decoded.role, col };
}

function createRoleMiddleware(allowedRoles) {
  return (req, res, next) => {
    try {
      const token = extractToken(req);
      if (!token) {
        return fail(res, 'Authentication token required', 401);
      }
      const decoded = jwt.verify(token, JWT_SECRET());
      if (!allowedRoles.includes(decoded.role)) {
        return fail(res, 'Forbidden: insufficient permissions for this role', 403);
      }
      const resolved = resolveActor(decoded);
      if (!resolved) {
        return fail(res, 'Account not found or session expired', 401);
      }
      if (resolved.actor.isBlocked || resolved.actor.status === 'blocked' || resolved.actor.status === 'suspended') {
        return fail(res, 'Account is suspended or blocked', 403);
      }

      req.auth = { id: String(resolved.actor._id), role: decoded.role, email: resolved.actor.email };
      req.user = sanitizeUser(resolved.actor);
      if (decoded.role === 'vendor') req.vendor = req.user;
      if (decoded.role === 'influencer') req.influencer = req.user;
      if (decoded.role === 'admin') req.admin = req.user;
      if (decoded.role === 'subadmin') req.subadmin = req.user;
      next();
    } catch (err) {
      return fail(res, err.name === 'TokenExpiredError' ? 'Token expired' : 'Invalid token', 401);
    }
  };
}

export const authUser = createRoleMiddleware(['user', 'customer', 'promoter']);
export const authVendor = createRoleMiddleware(['vendor']);
export const authInfluencer = createRoleMiddleware(['influencer']);
export const authAdmin = createRoleMiddleware(['admin']);
export const authSubAdmin = createRoleMiddleware(['subadmin']);
export const authStaff = createRoleMiddleware(['admin', 'subadmin']);
export const authAny = createRoleMiddleware([
  'user',
  'customer',
  'promoter',
  'vendor',
  'influencer',
  'admin',
  'subadmin',
]);

export function optionalAuth(req, _res, next) {
  try {
    const token = extractToken(req);
    if (token) {
      const decoded = jwt.verify(token, JWT_SECRET());
      const resolved = resolveActor(decoded);
      if (resolved) {
        req.auth = { id: String(resolved.actor._id), role: decoded.role, email: resolved.actor.email };
        req.user = sanitizeUser(resolved.actor);
      }
    }
  } catch {
    // ignore invalid optional token
  }
  next();
}
