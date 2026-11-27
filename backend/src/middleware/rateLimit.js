import rateLimit from 'express-rate-limit';
import { env } from '../config/env.js';

const disabled = () => env.isTest;

function handler(message) {
  return (_req, res) => {
    res.status(429).json({
      success: false,
      error: { code: 'RATE_LIMITED', message },
    });
  };
}

export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  skip: disabled,
  handler: handler('Too many authentication attempts. Please wait a few minutes and try again.'),
});

export const financialLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 20,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  skip: disabled,
  handler: handler('Too many transaction attempts. Please wait a moment and try again.'),
});
