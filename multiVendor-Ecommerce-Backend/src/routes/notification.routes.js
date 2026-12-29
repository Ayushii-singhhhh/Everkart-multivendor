import { Router } from 'express';
import {
  find,
  findById,
  insert,
  updateById,
  deleteById,
  deleteMany,
} from '../db/store.js';
import { ok, fail, assertValidId, paginate } from '../utils/helpers.js';
import { authAny } from '../middlewares/auth.middleware.js';

const router = Router();

router.get('/', authAny, (req, res) => {
  let list = find('notifications', (n) => String(n.recipientId) === req.auth.id).sort(
    (a, b) => new Date(b.createdAt) - new Date(a.createdAt)
  );
  if (String(req.query.unread) === 'true') {
    list = list.filter((n) => !n.isRead);
  }
  const { items, pagination } = paginate(list, req.query);
  return ok(res, items, 'Notifications fetched', 200, { pagination });
});

router.get('/unread-count', authAny, (req, res) => {
  const count = find(
    'notifications',
    (n) => String(n.recipientId) === req.auth.id && !n.isRead
  ).length;
  return ok(res, { count, unreadCount: count }, 'Unread count fetched');
});

router.patch('/read-all', authAny, (req, res) => {
  const list = find('notifications', (n) => String(n.recipientId) === req.auth.id && !n.isRead);
  for (const n of list) {
    updateById('notifications', n._id, { isRead: true });
  }
  return ok(res, { marked: list.length }, 'All notifications marked as read');
});

router.post('/token', authAny, (req, res) => {
  const { fcmToken } = req.body || {};
  if (!fcmToken) return fail(res, 'fcmToken is required', 400);
  const existing = find(
    'fcmTokens',
    (t) => String(t.ownerId) === req.auth.id && t.fcmToken === fcmToken
  );
  if (!existing.length) {
    insert('fcmTokens', { ownerId: req.auth.id, role: req.auth.role, fcmToken });
  }
  return ok(res, { registered: true }, 'FCM token saved');
});

router.delete('/token', authAny, (req, res) => {
  const { fcmToken } = req.body || {};
  if (fcmToken) {
    deleteMany('fcmTokens', (t) => String(t.ownerId) === req.auth.id && t.fcmToken === fcmToken);
  } else {
    deleteMany('fcmTokens', (t) => String(t.ownerId) === req.auth.id);
  }
  return ok(res, null, 'FCM token removed');
});

router.patch('/:id/read', authAny, (req, res) => {
  if (!assertValidId(res, req.params.id, 'notification ID')) return;
  const n = findById('notifications', req.params.id);
  if (!n || String(n.recipientId) !== req.auth.id) {
    return fail(res, 'Notification not found', 404);
  }
  const updated = updateById('notifications', n._id, { isRead: true });
  return ok(res, updated, 'Notification marked as read');
});

router.delete('/:id', authAny, (req, res) => {
  if (!assertValidId(res, req.params.id, 'notification ID')) return;
  const n = findById('notifications', req.params.id);
  if (!n || String(n.recipientId) !== req.auth.id) {
    return fail(res, 'Notification not found', 404);
  }
  deleteById('notifications', n._id);
  return ok(res, null, 'Notification deleted');
});

export default router;
