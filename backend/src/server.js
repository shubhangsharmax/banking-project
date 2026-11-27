import app from './app.js';
import { env } from './config/env.js';
import { pool, testConnection } from './config/database.js';

async function start() {
  try {
    await testConnection();
    console.log(`[database] connected to ${env.db.database} at ${env.db.host}:${env.db.port}`);
  } catch (error) {
    console.error('[database] connection failed:', error.message);
    console.error('Check backend/.env and make sure MySQL is running.');
    process.exit(1);
  }

  const server = app.listen(env.port, () => {
    console.log(`[api] Bankers API listening on http://localhost:${env.port}`);
    if (!env.isProd) console.log(`[api] Frontend dev origin: ${env.clientOrigin}`);
  });

  const shutdown = async (signal) => {
    console.log(`\n[api] ${signal} received, shutting down...`);
    server.close(async () => {
      await pool.end();
      process.exit(0);
    });
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

start();
