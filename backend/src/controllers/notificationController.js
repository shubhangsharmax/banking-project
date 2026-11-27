import {
  listNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from '../services/notificationService.js';
import { asyncHandler } from '../utils/http.js';

export const list = asyncHandler(async (req, res) => {
  const data = await listNotifications(req.user.id, req.query);
  res.json({ success: true, data });
});

export const markRead = asyncHandler(async (req, res) => {
  const updated = await markNotificationRead(req.user.id, Number(req.params.id));
  res.json({ success: true, data: { updated } });
});

export const markAllRead = asyncHandler(async (req, res) => {
  const updated = await markAllNotificationsRead(req.user.id);
  res.json({ success: true, data: { updated } });
});
