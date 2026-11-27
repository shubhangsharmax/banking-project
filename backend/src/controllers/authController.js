import { authenticateCustomer, registerCustomer, sanitizeUser } from '../services/authService.js';
import { clearAuthCookie, setAuthCookie, signToken } from '../utils/jwt.js';
import { asyncHandler } from '../utils/http.js';

export const register = asyncHandler(async (req, res) => {
  const user = await registerCustomer(req.body);
  setAuthCookie(res, signToken(user));
  res.status(201).json({
    success: true,
    data: {
      user: sanitizeUser(user),
      message: 'Your account is ready.',
    },
  });
});

export const login = asyncHandler(async (req, res) => {
  const user = await authenticateCustomer(req.body);
  setAuthCookie(res, signToken(user));
  res.json({
    success: true,
    data: {
      user: sanitizeUser(user),
      message: `Welcome back, ${user.name}.`,
    },
  });
});

export const me = asyncHandler(async (req, res) => {
  res.json({ success: true, data: { user: sanitizeUser(req.user) } });
});

export const logout = asyncHandler(async (_req, res) => {
  clearAuthCookie(res);
  res.json({ success: true, data: { message: 'Signed out.' } });
});
