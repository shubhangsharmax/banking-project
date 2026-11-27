import { env } from '../config/env.js';
import { asyncHandler } from '../utils/http.js';
import { testConnection } from '../config/database.js';

export const config = asyncHandler(async (_req, res) => {
  res.json({
    success: true,
    data: {
      bankName: 'Bankers',
      currency: 'INR',
      welcomeBonus: env.welcomeBonus,
      environment: env.nodeEnv,
    },
  });
});

export const health = asyncHandler(async (_req, res) => {
  let database = 'connected';
  try {
    await testConnection();
  } catch {
    database = 'unavailable';
  }
  const healthy = database === 'connected';
  res.status(healthy ? 200 : 503).json({
    success: healthy,
    data: {
      status: healthy ? 'ok' : 'degraded',
      database,
      time: new Date().toISOString(),
    },
  });
});
