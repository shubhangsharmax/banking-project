import { query } from '../config/database.js';
import { env } from '../config/env.js';
import { verifyToken } from '../utils/jwt.js';
import { ApiError, asyncHandler } from '../utils/http.js';

const USER_COLUMNS = `
  id, name, email, phone, address, balance, account_number,
  role, status, token_version, created_at, last_login_at
`;

function extractToken(req) {
  const header = req.headers.authorization || '';
  if (header.startsWith('Bearer ')) return header.slice(7).trim();
  return req.cookies?.[env.cookieName] || null;
}

export const requireAuth = asyncHandler(async (req, _res, next) => {
  const token = extractToken(req);
  if (!token) {
    throw new ApiError(401, 'AUTH_REQUIRED', 'Please sign in to continue.');
  }

  let payload;
  try {
    payload = verifyToken(token);
  } catch {
    throw new ApiError(401, 'INVALID_SESSION', 'Your session has expired. Please sign in again.');
  }

  const rows = await query(
    `SELECT ${USER_COLUMNS} FROM customers WHERE id = ? LIMIT 1`,
    [Number(payload.sub)],
  );
  const user = rows[0];

  if (!user) {
    throw new ApiError(401, 'ACCOUNT_NOT_FOUND', 'This account no longer exists.');
  }
  if (user.status !== 'active') {
    throw new ApiError(403, 'ACCOUNT_FROZEN', 'This account is currently frozen. Please contact support.');
  }
  if (Number(payload.ver || 0) !== Number(user.token_version || 0)) {
    throw new ApiError(401, 'SESSION_REVOKED', 'Your session is no longer valid. Please sign in again.');
  }

  req.user = user;
  next();
});

export function requireAdmin(req, _res, next) {
  if (req.user?.role !== 'admin') {
    return next(new ApiError(403, 'ADMIN_REQUIRED', 'Administrator access is required.'));
  }
  return next();
}
