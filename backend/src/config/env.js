import dotenv from 'dotenv';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// Allow tests / deployments to point at a different env file.
dotenv.config({
  path: process.env.ENV_FILE || path.resolve(__dirname, '../../.env'),
});

const nodeEnv = process.env.NODE_ENV || 'development';
const isProd = nodeEnv === 'production';
const isTest = nodeEnv === 'test';

if (!process.env.JWT_SECRET && isProd) {
  throw new Error('JWT_SECRET must be set in production.');
}

export const env = {
  nodeEnv,
  isProd,
  isTest,
  port: Number(process.env.PORT || 5000),
  clientOrigin: process.env.CLIENT_ORIGIN || 'http://localhost:5173',
  jwtSecret:
    process.env.JWT_SECRET ||
    'bankers-local-development-secret-change-before-deploying',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  cookieName: process.env.COOKIE_NAME || 'bankers_token',
  welcomeBonus: process.env.WELCOME_BONUS || '10000.00',
  bcryptRounds: Number(process.env.BCRYPT_ROUNDS || 12),
  db: {
    host: process.env.DB_HOST || 'localhost',
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'banking_system',
    connectionLimit: Number(process.env.DB_CONNECTION_LIMIT || 10),
  },
};
