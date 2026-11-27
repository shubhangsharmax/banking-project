import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';

export function signToken(user) {
  return jwt.sign(
    {
      sub: String(user.id),
      role: user.role,
      ver: Number(user.token_version || 0),
    },
    env.jwtSecret,
    { expiresIn: env.jwtExpiresIn },
  );
}

export function verifyToken(token) {
  return jwt.verify(token, env.jwtSecret);
}

export function cookieOptions() {
  return {
    httpOnly: true,
    sameSite: 'lax',
    secure: env.isProd,
    maxAge: 7 * 24 * 60 * 60 * 1000,
    path: '/',
  };
}

export function setAuthCookie(res, token) {
  res.cookie(env.cookieName, token, cookieOptions());
}

export function clearAuthCookie(res) {
  res.clearCookie(env.cookieName, { ...cookieOptions(), maxAge: undefined });
}
