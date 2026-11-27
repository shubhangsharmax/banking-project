import bcrypt from 'bcrypt';
import crypto from 'node:crypto';
import { promisify } from 'node:util';
import { env } from '../config/env.js';

const scrypt = promisify(crypto.scrypt);
const pbkdf2 = promisify(crypto.pbkdf2);

/**
 * Verify a password against either a modern bcrypt hash or a legacy
 * Werkzeug hash (scrypt / pbkdf2). Existing customers must keep working.
 */
export async function verifyPassword(password, storedHash) {
  if (!password || !storedHash) return false;

  if (/^\$2[aby]\$\d{2}\$/.test(storedHash)) {
    return bcrypt.compare(password, storedHash);
  }

  const parts = storedHash.split('$');
  if (parts.length !== 3) return false;

  const [methodPart, salt, hashHex] = parts;
  if (!salt || !hashHex || !/^[a-f0-9]+$/i.test(hashHex)) return false;

  const expected = Buffer.from(hashHex, 'hex');

  try {
    if (methodPart.startsWith('scrypt:')) {
      const [, n, r, p] = methodPart.split(':');
      const derived = await scrypt(password, salt, expected.length, {
        N: Number(n),
        r: Number(r),
        p: Number(p),
        maxmem: 256 * 1024 * 1024,
      });
      return timingSafeEqual(derived, expected);
    }

    if (methodPart.startsWith('pbkdf2:')) {
      const [, digest, iterations] = methodPart.split(':');
      const derived = await pbkdf2(
        password,
        salt,
        Number(iterations),
        expected.length,
        digest,
      );
      return timingSafeEqual(derived, expected);
    }
  } catch {
    return false;
  }

  return false;
}

function timingSafeEqual(a, b) {
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export async function hashPassword(password) {
  return bcrypt.hash(password, env.bcryptRounds);
}

/** True when a stored hash is a legacy Werkzeug hash that should be upgraded. */
export function needsRehash(storedHash) {
  return !/^\$2[aby]\$\d{2}\$/.test(storedHash || '');
}
