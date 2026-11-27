import { pool, query } from '../config/database.js';
import { ApiError } from '../utils/http.js';
import { hashPassword, verifyPassword } from '../utils/password.js';
import { money } from '../utils/money.js';
import { findUserById, sanitizeUser } from './authService.js';
import { notifySafely } from './notificationService.js';

export async function getProfile(userId) {
  const user = await findUserById(userId);
  if (!user) throw new ApiError(404, 'ACCOUNT_NOT_FOUND', 'Account not found.');

  const rows = await query(
    `SELECT
       COUNT(*) AS total_transactions,
       COALESCE(SUM(CASE WHEN type='deposit' THEN amount ELSE 0 END), 0) AS total_deposits,
       COALESCE(SUM(CASE WHEN type='withdrawal' THEN ABS(amount) ELSE 0 END), 0) AS total_withdrawals
     FROM transactions WHERE sender_id = ? OR receiver_id = ?`,
    [userId, userId],
  );

  return {
    user: sanitizeUser(user),
    stats: {
      totalTransactions: Number(rows[0]?.total_transactions || 0),
      totalDeposits: money(rows[0]?.total_deposits || 0),
      totalWithdrawals: money(rows[0]?.total_withdrawals || 0),
    },
  };
}

export async function updateProfile(userId, data) {
  const rows = await query('SELECT * FROM customers WHERE id = ? LIMIT 1', [userId]);
  const user = rows[0];
  if (!user) throw new ApiError(404, 'ACCOUNT_NOT_FOUND', 'Account not found.');

  const emailChanged = data.email && data.email !== user.email;
  if (emailChanged) {
    if (!data.currentPassword) {
      throw new ApiError(
        422,
        'PASSWORD_REQUIRED',
        'Enter your current password to change your email address.',
      );
    }
    const valid = await verifyPassword(data.currentPassword, user.password);
    if (!valid) {
      throw new ApiError(401, 'INVALID_PASSWORD', 'Your current password is incorrect.');
    }
    const duplicate = await query('SELECT id FROM customers WHERE email = ? AND id <> ? LIMIT 1', [
      data.email,
      userId,
    ]);
    if (duplicate.length) {
      throw new ApiError(409, 'EMAIL_IN_USE', 'That email address is already registered.');
    }
  }

  const next = {
    name: data.name ?? user.name,
    phone: data.phone !== undefined ? data.phone : user.phone,
    address: data.address !== undefined ? data.address : user.address,
    email: emailChanged ? data.email : user.email,
  };

  await query(
    `UPDATE customers
     SET name = ?, phone = ?, address = ?, email = ?
     WHERE id = ?`,
    [next.name, next.phone || null, next.address || null, next.email, userId],
  );

  await notifySafely(pool, userId, {
    title: 'Profile updated',
    message: emailChanged
      ? 'Your profile and sign-in email were updated successfully.'
      : 'Your personal information was updated successfully.',
    category: 'account',
  });

  const updated = await findUserById(userId);
  return sanitizeUser(updated);
}

export async function changePassword(userId, { currentPassword, newPassword }) {
  const rows = await query('SELECT id, password FROM customers WHERE id = ? LIMIT 1', [userId]);
  const user = rows[0];
  if (!user) throw new ApiError(404, 'ACCOUNT_NOT_FOUND', 'Account not found.');

  const valid = await verifyPassword(currentPassword, user.password);
  if (!valid) {
    throw new ApiError(401, 'INVALID_PASSWORD', 'Your current password is incorrect.');
  }

  const passwordHash = await hashPassword(newPassword);
  await query(
    `UPDATE customers
     SET password = ?, token_version = token_version + 1
     WHERE id = ?`,
    [passwordHash, userId],
  );

  await notifySafely(pool, userId, {
    title: 'Password changed',
    message: 'Your password was changed. If this was not you, contact support immediately.',
    category: 'security',
  });

  const updated = await findUserById(userId);
  return sanitizeUser(updated);
}
