import crypto from 'node:crypto';

/** Human readable, unique transaction reference: TXN20261127143000A1B2C3D4 */
export function generateReferenceId(prefix = 'TXN') {
  const now = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  const stamp =
    `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}` +
    `${pad(now.getHours())}${pad(now.getMinutes())}${pad(now.getSeconds())}`;
  const random = crypto.randomBytes(4).toString('hex').toUpperCase();
  return `${prefix}${stamp}${random}`;
}

export function generateIdempotencyKey() {
  return crypto.randomUUID();
}
