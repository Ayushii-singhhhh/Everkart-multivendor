import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { findById, findOne, updateById } from '../db/store.js';
import { ok, fail, sanitizeUser, buildFileUrl } from '../utils/helpers.js';
import { authSubAdmin, signToken } from '../middlewares/auth.middleware.js';
import { parseUpload } from '../middlewares/upload.middleware.js';

const router = Router();

router.post('/login', async (req, res) => {
  const { email, password } = req.body || {};
  if (!email || !password) return fail(res, 'email and password are required', 400);
  const sub = findOne('subadmins', (s) => s.email.toLowerCase() === String(email).toLowerCase());
  if (!sub) return fail(res, 'Invalid credentials', 401);
  const match = await bcrypt.compare(String(password), sub.password);
  if (!match) return fail(res, 'Invalid credentials', 401);
  const token = signToken({ id: sub._id, role: 'subadmin', email: sub.email });
  return ok(res, { subadmin: sanitizeUser(sub), token }, 'Sub-admin login successful');
});

router.get('/my-profile', authSubAdmin, (req, res) => {
  const sub = findById('subadmins', req.auth.id);
  return ok(res, sanitizeUser(sub), 'Sub-admin profile fetched');
});

router.patch('/update-my-profile', authSubAdmin, parseUpload, (req, res) => {
  const updates = { ...(req.body || {}) };
  delete updates.password;
  delete updates.role;
  const imgFile = req.filesByField?.profileImage?.[0] || req.filesByField?.image?.[0];
  if (imgFile) updates.profileImage = buildFileUrl(req, imgFile);
  const updated = updateById('subadmins', req.auth.id, updates);
  return ok(res, sanitizeUser(updated), 'Sub-admin profile updated');
});

router.patch('/change-password', authSubAdmin, async (req, res) => {
  const { currentPassword, newPassword } = req.body || {};
  if (!currentPassword || !newPassword) {
    return fail(res, 'currentPassword and newPassword are required', 400);
  }
  const sub = findById('subadmins', req.auth.id);
  const match = await bcrypt.compare(String(currentPassword), sub.password);
  if (!match) return fail(res, 'Current password is incorrect', 400);
  const hashedPassword = await bcrypt.hash(String(newPassword), 10);
  updateById('subadmins', sub._id, { password: hashedPassword });
  return ok(res, null, 'Password changed successfully');
});

export default router;
