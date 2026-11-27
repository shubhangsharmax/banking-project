import { query } from '../config/database.js';
import { changePassword, getProfile, updateProfile } from '../services/profileService.js';
import { setAuthCookie, signToken } from '../utils/jwt.js';
import { asyncHandler } from '../utils/http.js';

export const show = asyncHandler(async (req, res) => {
  const data = await getProfile(req.user.id);
  res.json({ success: true, data });
});

export const update = asyncHandler(async (req, res) => {
  const user = await updateProfile(req.user.id, req.body);
  res.json({
    success: true,
    data: { user, message: 'Profile updated successfully.' },
  });
});

export const password = asyncHandler(async (req, res) => {
  const user = await changePassword(req.user.id, req.body);
  // The token version changed, so issue a fresh token for this browser.
  const rows = await query('SELECT token_version FROM customers WHERE id = ?', [req.user.id]);
  setAuthCookie(res, signToken({ ...user, token_version: rows[0]?.token_version || 0 }));
  res.json({
    success: true,
    data: { user, message: 'Password changed successfully.' },
  });
});
